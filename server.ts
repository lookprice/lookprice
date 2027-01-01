import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { initDb } from "./models/db";
import { startCronJobs } from "./src/services/cronJobs";
import { aiWorkerService } from "./src/services/ai_worker.js";
import authRoutes from "./routes/auth";
import publicRoutes, { publicApiCache } from "./routes/public";
import adminRoutes, { ensureEnrakipsizTables } from "./routes/admin";
import storeRoutes from "./routes/store";
import { invalidateStoreProductsCache } from "./routes/store/invoiceMatching";
import fleetRoutes, { initFleetSchema } from "./routes/fleet";
import paymentRoutes from "./routes/payment";
import integrationRoutes from "./routes/integrations";
import instagramRoutes from "./routes/instagram";
import einvoiceRoutes, { runGlobalEInvoiceSync, initCargoSchema } from "./routes/einvoice";
import realEstateRoutes, { initRealEstateSchema } from "./routes/real_estate";
import developerProjectsRoutes, { initDeveloperProjectsSchema } from "./routes/developerProjects";
import { initProductSchema } from "./routes/store/products";
import { initPurchaseInvoiceSchema } from "./routes/store/invoices";
import { initTasksNotesSchema } from "./routes/store/tasksNotes";
import aiJobsRoutes from "./routes/ai_jobs.js";
import aiSocialRoutes from "./routes/ai_social.js";
import googleDriveRoutes from "./routes/googleDrive.js";
import posBridgeRoutes, { attachPosBridgeWebSocket } from "./routes/posBridge";
import hrPortalRoutes from "./routes/hrPortal";
import { authenticate } from "./middleware/auth";
import { domainMiddleware, extractDomainFromRequest, resolveStoreSlugForDomain, MAIN_DOMAINS } from "./middleware/domain";
import { pool } from "./models/db";
import multer from "multer";
import fs from "fs";
import { generateMetaTags, generateSeoBodySnapshot, generateDynamicLlmsTxt, generateGoogleMerchantFeed } from "./src/utils/metaTags";
import axios from "axios";
import sharp from "sharp";
import https from "https";
import http from "http";
import { getR2Config, getR2PublicUrl } from "./src/services/backend/r2StorageService";

const FALLBACK_IMAGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="4" fill="#f8fafc"/><path d="m21 8-9-4-9 4v8l9 4 9-4V8z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>`;
const FALLBACK_IMAGE_BUFFER = Buffer.from(FALLBACK_IMAGE_SVG);

const proxyHttpsAgent = new https.Agent({
  rejectUnauthorized: true,
  keepAlive: true,
  timeout: 10000
});
const proxyHttpAgent = new http.Agent({
  keepAlive: true,
  timeout: 10000
});

/**
 * SSRF Protection Helper: Blocks private, loopback, link-local, and cloud metadata addresses
 */
function isPrivateOrInternalIp(hostname: string): boolean {
  if (!hostname) return true;
  const host = hostname.toLowerCase().trim();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan')
  ) {
    return true;
  }

  // IPv4 regex check for private ranges
  const ipMatch = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipMatch) {
    const p1 = parseInt(ipMatch[1], 10);
    const p2 = parseInt(ipMatch[2], 10);

    // 127.0.0.0/8 (Loopback)
    if (p1 === 127) return true;
    // 10.0.0.0/8 (Private)
    if (p1 === 10) return true;
    // 172.16.0.0/12 (Private)
    if (p1 === 172 && p2 >= 16 && p2 <= 31) return true;
    // 192.168.0.0/16 (Private)
    if (p1 === 192 && p2 === 168) return true;
    // 169.254.0.0/16 (Link Local / Cloud Metadata)
    if (p1 === 169 && p2 === 254) return true;
    // 0.0.0.0/8
    if (p1 === 0) return true;
  }

  return false;
}

// Optimize sharp for low-memory container environments (such as Render.com)
// This disables libvips caching and limits image processing threads to avoid memory overhead spikes
sharp.cache(false);

process.on('unhandledRejection', (reason: any) => {
  console.error('[Process Warning] Unhandled Rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err: any) => {
  console.error('[Process Warning] Uncaught Exception:', err?.message || err);
});
sharp.concurrency(1);

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function injectEnrakipsizGtm(template: string, req: any): string {
  const host = req.get('host') || "";
  const normalizedHost = host.startsWith("www.") ? host.substring(4) : host;
  
  if (normalizedHost === "enrakipsiz.com") {
    // 1. Remove lookprice platform tracking & GTM to avoid duplicates or data leakage
    const lookpriceTrackingPattern = /<!-- Platform Tracking \(lookprice\.net\) -->[\s\S]*?<!-- End Platform Google Tag Manager -->/;
    template = template.replace(lookpriceTrackingPattern, "");

    const lookpriceNoscriptPattern = /<!-- Platform GTM \(noscript\) -->[\s\S]*?<!-- End Platform GTM \(noscript\) -->/;
    template = template.replace(lookpriceNoscriptPattern, "");

    // 2. Inject new GTM GTM-5PR778HH at the top of <head>
    const gtmScript = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5PR778HH');</script>
<!-- End Google Tag Manager -->`;

    template = template.replace("<head>", `<head>\n${gtmScript}`);

    // 3. Inject new GTM noscript right after <body>
    const gtmNoscript = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5PR778HH"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;

    template = template.replace("<body>", `<body>\n${gtmNoscript}`);
  }
  
  return template;
}

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
const lookdocuDir = path.join(uploadsDir, "lookdocu");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(lookdocuDir)) {
  fs.mkdirSync(lookdocuDir, { recursive: true });
}

async function startServer() {
  console.log("Starting server process...");
  console.log("Environment Variables Check:", {
    allKeys: Object.keys(process.env),
    nodeEnv: process.env.NODE_ENV,
    hasCloudflareToken: !!process.env.CLOUDFLARE_API_TOKEN,
    hasCloudflareAccount: !!process.env.CLOUDFLARE_ACCOUNT_ID,
    hasGoogleMapsKey: !!process.env.GOOGLE_MAPS_PLATFORM_KEY
  });
  const app = express();
  const PORT = process.env.NODE_ENV === "production" && process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.set("trust proxy", 1);

  // Healthcheck endpoint (must respond instantly for container probes)
  app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Critical Business Invariants & Self-Healing Diagnostic Endpoint
  app.get("/api/health/invariants", async (req, res) => {
    try {
      const { verifyCriticalSystemInvariants } = await import("./src/services/backend/systemGuardService");
      const report = await verifyCriticalSystemInvariants();
      res.status(report.healthy ? 200 : 503).json(report);
    } catch (e: any) {
      res.status(500).json({ healthy: false, error: e.message });
    }
  });

  app.get("/api/debug/check-user/:email", authenticate, async (req: any, res) => {
    if (req.user?.role !== "superadmin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    try {
      const { email } = req.params;
      const userRes = await pool.query("SELECT id, email, role FROM users WHERE LOWER(email) = LOWER($1)", [email]);
      res.json({ exists: userRes.rows.length > 0, user: userRes.rows[0] });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });


  // Security & HSTS Header Middleware (Helmet + Custom Frame / CSP Policy)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
      crossOriginResourcePolicy: false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    })
  );
  app.use((req, res, next) => {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    // Allow embedding in AI Studio / Google Cloud Run preview iframes
    if (process.env.NODE_ENV === "production" && !req.headers.host?.includes("run.app")) {
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
    }
    next();
  });

  // Enable Gzip/Deflate compression for all responses
  app.use(compression());

  // Explicit Dynamic LLMS.txt handlers for AI Search Engines (Google AI/Gemini, Perplexity, ChatGPT, Claude)
  const sendLlmsTxt = async (req: express.Request, res: express.Response) => {
    try {
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=900");
      const dynamicMd = await generateDynamicLlmsTxt(req, req.params.storeSlug);
      res.send(dynamicMd);
    } catch (e) {
      const filePath = path.join(process.cwd(), "public", "llms.txt");
      if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
      } else {
        res.status(200).send("# LookPrice & Enrakipsiz AI Index\n> Doğrulanmış E-Ticaret, Emlak ve Vasıta Portföy Platformu");
      }
    }
  };
  app.get("/llms.txt", sendLlmsTxt);
  app.get("/llms-full.txt", sendLlmsTxt);
  app.get("/.well-known/llms.txt", sendLlmsTxt);
  app.get("/s/:storeSlug/llms.txt", sendLlmsTxt);

  // Google Merchant Center / Google Shopping Automated XML Product Feeds (Strictly for shopLP & bookLP)
  const sendMerchantFeed = async (req: express.Request, res: express.Response) => {
    try {
      const xml = await generateGoogleMerchantFeed(req, req.params.storeSlug);
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.send(xml);
    } catch (e: any) {
      res.status(500).send("Error generating Google Merchant XML feed");
    }
  };
  app.get("/feed/google-merchant.xml", sendMerchantFeed);
  app.get("/google-merchant.xml", sendMerchantFeed);
  app.get("/s/:storeSlug/feed.xml", sendMerchantFeed);
  app.get("/s/:storeSlug/google-merchant.xml", sendMerchantFeed);

  // Helper: Explicit CDN / Cloudflare Edge Cache directives (RFC 9213) so Cloudflare caches immutable media & hashed assets at the edge instead of hitting Render on every request
  const setEdgeCacheHeaders = (res: express.Response, maxAgeSec: number, immutable = false) => {
    const directive = immutable
      ? `public, max-age=${maxAgeSec}, immutable`
      : `public, max-age=${maxAgeSec}`;
    res.setHeader("Cache-Control", immutable
      ? `public, max-age=${maxAgeSec}, s-maxage=${maxAgeSec}, immutable`
      : `public, max-age=${maxAgeSec}, s-maxage=${maxAgeSec}`);
    res.setHeader("CDN-Cache-Control", directive);
    res.setHeader("Cloudflare-CDN-Cache-Control", directive);
    res.setHeader("Surrogate-Control", `max-age=${maxAgeSec}`);
  };

  const setEdgeNoStoreHeaders = (res: express.Response) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("CDN-Cache-Control", "no-store");
    res.setHeader("Cloudflare-CDN-Cache-Control", "no-store");
  };

  // 1. Serve Static Files FIRST (Highest Priority)
  if (process.env.NODE_ENV === "production") {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, { 
      index: false,
      maxAge: "1y",
      immutable: true,
      etag: true,
      setHeaders: (res, filePath) => {
        if (!filePath.endsWith(".html")) {
          setEdgeCacheHeaders(res, 31536000, true);
        }
      }
    }));
  }
  app.use(express.static(path.join(process.cwd(), "public"), {
    maxAge: "1d",
    etag: true,
    setHeaders: (res, filePath) => {
      if (!filePath.endsWith(".html")) {
        setEdgeCacheHeaders(res, 86400, false);
      }
    }
  }));
  app.use("/uploads", express.static(uploadsDir, {
    maxAge: "7d",
    etag: true,
    setHeaders: (res) => {
      setEdgeCacheHeaders(res, 604800, false);
    }
  }));

  // Dynamic Robots.txt Handler (Optimized for Googlebot, Google AI, ChatGPT, Perplexity & Claude)
  app.get("/robots.txt", (req, res) => {
    const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    const host = req.get('host') || "enrakipsiz.com";
    res.type("text/plain");
    res.send([
      "User-agent: *",
      "Allow: /",
      "Allow: /p/",
      "Allow: /s/",
      "Disallow: /admin",
      "Disallow: /dashboard",
      "Disallow: /api/",
      "",
      "User-agent: Googlebot",
      "Allow: /",
      "",
      "User-agent: Googlebot-Image",
      "Allow: /",
      "",
      "User-agent: Google-Extended",
      "Allow: /",
      "",
      "User-agent: OAI-SearchBot",
      "Allow: /",
      "",
      "User-agent: GPTBot",
      "Allow: /",
      "",
      "User-agent: ChatGPT-User",
      "Allow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: ClaudeBot",
      "Allow: /",
      "",
      "User-agent: Bingbot",
      "Allow: /",
      "",
      `Sitemap: ${protocol}://${host}/sitemap.xml`,
      ""
    ].join("\n"));
  });

  // Explicit handlers for manifest and favicons to prevent SPA fallback interception
  app.get("/site.webmanifest", (req, res) => {
    res.setHeader("Content-Type", "application/manifest+json");
    res.sendFile(path.join(process.cwd(), "public", "site.webmanifest"));
  });
  app.get("/favicon-192x192.png", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "favicon-192x192.png"));
  });
  app.get("/favicon-512x512.png", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "favicon-512x512.png"));
  });
  app.get("/favicon-32x32.png", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "favicon-32x32.png"));
  });
  app.get("/favicon-48x48.png", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "favicon-48x48.png"));
  });
  app.get("/apple-touch-icon.png", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "apple-touch-icon.png"));
  });

  // 2. Request Logger
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      if (duration > 2000 || res.statusCode >= 500) {
        console.log(`[SLOW/ERR] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
      }
    });
    next();
  });

  // 3. Database & Self-healing Schemas are initialized right after the HTTP server starts listening
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  app.use(domainMiddleware);

  // API route to annotate images for social sharing (with SSRF protection)
  app.get("/api/annotate-image", async (req, res) => {
    const { imageUrl, status } = req.query;
    if (!imageUrl || typeof imageUrl !== 'string' || !status) {
      return res.status(400).send("Missing or invalid parameters");
    }

    let targetUrl = imageUrl.trim();
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return res.status(400).send("Invalid URL protocol");
      }
      if (isPrivateOrInternalIp(parsedUrl.hostname)) {
        return res.status(403).send("Access forbidden: Internal or private IP address requested");
      }
    } catch {
      return res.status(400).send("Malformed URL");
    }

    try {
      const response = await axios.get(targetUrl, { 
        responseType: 'arraybuffer',
        timeout: 12000,
        maxRedirects: 5,
        httpsAgent: proxyHttpsAgent,
        httpAgent: proxyHttpAgent,
        validateStatus: (s) => s >= 200 && s < 400
      });
      const imageBuffer = Buffer.from(response.data);
      
      // Create ribbon SVG
      const text = status === 'sold' ? 'SATILDI' : 'KİRALANDI';
      const color = status === 'sold' ? '#d32f2f' : '#f57c00'; // Red for sold, Orange for rented
      
      // SVG overlay for diagonal ribbon
      const svgRibbon = `
        <svg width="800" height="800">
          <rect x="-100" y="300" width="1000" height="200" fill="${color}" transform="rotate(-45 400 400)" fill-opacity="0.8"/>
          <text x="400" y="425" font-family="Arial" font-size="80" fill="white" text-anchor="middle" font-weight="bold" transform="rotate(-45 400 400)">${text}</text>
        </svg>
      `;
      
      const annotated = await sharp(imageBuffer)
        .composite([{ input: Buffer.from(svgRibbon), gravity: 'center' }])
        .toBuffer();
      
      res.set('Content-Type', 'image/jpeg');
      res.send(annotated);
    } catch (err) {
      console.error("Image annotation error:", err);
      res.status(500).send("Error annotating image");
    }
  });

  // Generic High-Performance CORS-Safe Image Proxy for Posters, Listings & Product Cards
  app.get("/api/proxy-image", async (req, res) => {
    const { url, format } = req.query;
    if (!url || typeof url !== 'string') {
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Content-Type', 'image/svg+xml');
      return res.send(FALLBACK_IMAGE_BUFFER);
    }

    let targetUrl = url.trim();
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    // Safely decode percent encoding without crashing on malformed strings
    try {
      if (targetUrl.includes('%3A') || targetUrl.includes('%2F') || targetUrl.includes('%20')) {
        targetUrl = decodeURIComponent(targetUrl);
      }
    } catch (_) {}

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Invalid URL protocol');
      }
      if (isPrivateOrInternalIp(parsedUrl.hostname)) {
        res.set('Access-Control-Allow-Origin', '*');
        res.set('Content-Type', 'image/svg+xml');
        return res.status(403).send(FALLBACK_IMAGE_BUFFER);
      }
    } catch {
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Content-Type', 'image/svg+xml');
      return res.send(FALLBACK_IMAGE_BUFFER);
    }

    try {
      const response = await axios.get(targetUrl, {
        responseType: 'arraybuffer',
        timeout: 12000,
        maxRedirects: 5,
        httpsAgent: proxyHttpsAgent,
        httpAgent: proxyHttpAgent,
        validateStatus: (status) => status >= 200 && status < 400,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
          'Referer': `${parsedUrl.origin}/`,
          'Origin': parsedUrl.origin,
          'Sec-Fetch-Dest': 'image',
          'Sec-Fetch-Mode': 'no-cors',
          'Sec-Fetch-Site': 'cross-site'
        }
      });

      const rawContentType = (response.headers['content-type'] || 'image/jpeg').split(';')[0].trim();
      const contentType = rawContentType.toLowerCase().startsWith('image/') ? rawContentType : 'image/jpeg';
      const imageBuffer = Buffer.from(response.data);

      if (imageBuffer.length === 0) {
        throw new Error('Empty image received');
      }

      res.set('Access-Control-Allow-Origin', '*');
      res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.set('Access-Control-Allow-Headers', '*');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');

      if (format === 'dataurl' || format === 'base64' || format === 'json') {
        const base64 = imageBuffer.toString('base64');
        const dataUrl = `data:${contentType};base64,${base64}`;
        return res.json({ dataUrl, contentType });
      }

      res.set('Cache-Control', 'public, max-age=86400');
      res.set('Content-Type', contentType);
      return res.send(imageBuffer);
    } catch (err: any) {
      // Graceful fallback: return a clean SVG placeholder instead of throwing 500
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.set('Access-Control-Allow-Headers', '*');
      res.set('Cache-Control', 'public, max-age=300');

      if (format === 'dataurl' || format === 'base64' || format === 'json') {
        const base64 = FALLBACK_IMAGE_BUFFER.toString('base64');
        const dataUrl = `data:image/svg+xml;base64,${base64}`;
        return res.json({ dataUrl, contentType: 'image/svg+xml' });
      }

      res.set('Content-Type', 'image/svg+xml');
      return res.status(200).send(FALLBACK_IMAGE_BUFFER);
    }
  });

  app.get("/api/instagram/proxy-image", async (req, res) => {
    const { 
      url, overlay, type, title, price, location, storeName,
      ref, status, sub1, sub2, sub3, sub4, agentName, agentPhone
    } = req.query;
    if (!url || typeof url !== 'string') return res.status(400).send("Missing url parameter");

    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return res.status(400).send("Invalid URL protocol");
      }
      if (isPrivateOrInternalIp(parsedUrl.hostname)) {
        return res.status(403).send("Access to private or internal IP address is forbidden");
      }

      const response = await axios.get(url, { 
        responseType: 'arraybuffer',
        timeout: 12000,
        httpsAgent: proxyHttpsAgent,
        httpAgent: proxyHttpAgent
      });
      const imageBuffer = Buffer.from(response.data);
      
      let processedImage = sharp(imageBuffer);

      if (overlay === 'true') {
        // XML Escape helper
        const escapeXml = (str: string) => {
          if (!str) return "";
          return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
        };

        // Truncate helper
        const truncate = (str: string, maxLen: number) => {
          if (!str) return "";
          return str.length > maxLen ? str.substring(0, maxLen) + "..." : str;
        };

        const typeVal = type as string || 'property';
        const rawTitle = title as string || '';
        const rawPrice = price as string || '';
        const rawLocation = location as string || '';
        const rawStoreName = storeName as string || '';
        
        const rawRef = ref as string || '';
        const rawStatus = status as string || '';
        const rawSub1 = sub1 as string || '';
        const rawSub2 = sub2 as string || '';
        const rawSub3 = sub3 as string || '';
        const rawSub4 = sub4 as string || '';
        const rawAgentName = agentName as string || '';
        const rawAgentPhone = agentPhone as string || '';

        const titleText = escapeXml(truncate(rawTitle, 40));
        const priceText = escapeXml(truncate(rawPrice, 20));
        const locationText = escapeXml(truncate(rawLocation, 45));
        const storeText = escapeXml(truncate(rawStoreName, 25));

        const refText = rawRef ? rawRef.toUpperCase() : 'EN-PORTFÖY';
        const agentText = rawAgentName ? rawAgentName.toUpperCase() : (rawStoreName ? rawStoreName.toUpperCase() : 'SEÇKİN AGENT');
        const phoneText = rawAgentPhone || '+90 548 890 23 09';

        const sub1Text = truncate(rawSub1 || (typeVal === 'vehicle' ? 'Otomobil' : 'Gayrimenkul'), 15);
        const sub2Text = truncate(rawSub2 || (typeVal === 'vehicle' ? 'Otomatik' : 'Belirtilmedi'), 15);
        const sub3Text = truncate(rawSub3 || (typeVal === 'vehicle' ? 'Dizel' : 'Belirtilmedi'), 15);
        const sub4Text = truncate(rawSub4 || (typeVal === 'vehicle' ? '0 KM' : 'İletişime Geçin'), 20);

        const isRental = rawPrice.toLowerCase().includes('ay') || rawPrice.toLowerCase().includes('kira') || rawStatus.toLowerCase().includes('kiral');
        const priceLabel = typeVal === 'vehicle' ? 'SATIŞ BEDELİ' : (isRental ? 'AYLIK KİRA BEDELİ' : 'SATIŞ BEDELİ');

        let bannerText = '';
        const sLower = rawStatus.toLowerCase();
        if (sLower === 'kiralandi' || sLower === 'rented' || sLower === 'kiralandı') {
          bannerText = 'KİRALANDI';
        } else if (sLower === 'satildi' || sLower === 'sold' || sLower === 'satıldı') {
          bannerText = 'SATILDI';
        }
        
        // Define SVG overlay
        const svgOverlay = `
          <svg width="1080" height="1080" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <!-- Amber/Yellow-Gold Gradient for bottom bar -->
              <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#d97706" />
              </linearGradient>
            </defs>

            <!-- Outer Double Borders (Warm amber/gold) -->
            <rect x="18" y="18" width="1044" height="1044" fill="none" stroke="#d97706" stroke-width="4" rx="8" />
            <rect x="25" y="25" width="1030" height="1030" fill="none" stroke="#d97706" stroke-width="1.5" />

            <!-- Photo Frame Thin Border -->
            <rect x="48" y="138" width="984" height="644" fill="none" stroke="#4b5563" stroke-width="2" />
            <!-- Inside golden accent on the photo frame -->
            <rect x="45" y="135" width="990" height="650" fill="none" stroke="#d97706" stroke-width="1" />

            <!-- TOP HEADER (Consultant, Reference, Phone) -->
            <!-- Consultant Info (Left) -->
            <g transform="translate(50, 48)">
              <!-- Beautiful user icon -->
              <circle cx="25" cy="25" r="20" fill="#1e293b" stroke="#d97706" stroke-width="2" />
              <!-- User silhouette path -->
              <path d="M15,36 C15,29 19,27 25,27 C31,27 35,29 35,36" stroke="#d97706" stroke-width="2.5" fill="none" />
              <circle cx="25" cy="18" r="6" fill="#d97706" />
              <text x="60" y="32" font-family="'Inter', -apple-system, sans-serif" font-size="22" font-weight="900" fill="#ffffff" letter-spacing="0.5">${escapeXml(agentText)}</text>
            </g>

            <!-- Reference Badge (Center) -->
            <g transform="translate(540, 48)">
              <rect x="-140" y="5" width="280" height="40" fill="#0f172a" stroke="#d97706" stroke-width="2" rx="4" />
              <text x="0" y="31" font-family="'JetBrains Mono', SFMono-Regular, monospace" font-size="16" font-weight="bold" fill="#f59e0b" text-anchor="middle" letter-spacing="1.5">${escapeXml(refText)}</text>
            </g>

            <!-- Phone (Right) -->
            <g transform="translate(1030, 48)">
              <!-- Crisp white phone receiver icon -->
              <g transform="translate(-250, 8) scale(1.4)">
                <path d="M2 3a1 1 0 0 1 .945.681l1.199 3.598a1 1 0 0 1-.242 1.05l-1.393 1.393a11.582 11.582 0 0 0 5.316 5.316l1.393-1.393a1 1 0 0 1 1.05-.242l3.598 1.199a1 1 0 0 1 .681.945V15a2 2 0 0 1-2 2A15 15 0 0 1 2 3z" fill="#d97706" />
              </g>
              <text x="-10" y="32" font-family="'Inter', -apple-system, sans-serif" font-size="22" font-weight="900" fill="#ffffff" text-anchor="end" letter-spacing="0.5">${escapeXml(phoneText)}</text>
            </g>

            <!-- DETAILS ROW (Under Photo Frame) -->
            <!-- Location (Centered) -->
            <g transform="translate(540, 805)">
              <rect x="-320" y="0" width="640" height="42" fill="#0f172a" fill-opacity="0.95" stroke="#374151" stroke-width="1.5" rx="8" />
              <!-- Map pin icon -->
              <g transform="translate(-280, 10) scale(1.2)">
                <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" fill="#ef4444" />
                <circle cx="12" cy="10" r="3" fill="#ffffff" />
              </g>
              <text x="0" y="27" font-family="'Inter', -apple-system, sans-serif" font-size="16" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">${escapeXml(locationText)}</text>
            </g>

            <!-- Badges Row (Centered at y=885) -->
            <g transform="translate(540, 885)" font-family="'Inter', -apple-system, sans-serif" font-size="20" font-weight="900" fill="#cbd5e1" text-anchor="middle" letter-spacing="0.5">
              <text y="0">
                <tspan fill="#f59e0b">${typeVal === 'vehicle' ? '🚗' : '🏠'}</tspan> ${escapeXml(sub1Text)}   •   <tspan fill="#f59e0b">${typeVal === 'vehicle' ? '⚙️' : '📐'}</tspan> ${escapeXml(sub2Text)}   •   <tspan fill="#f59e0b">${typeVal === 'vehicle' ? '⛽' : '📦'}</tspan> ${escapeXml(sub3Text)}   •   <tspan fill="#f59e0b">${typeVal === 'vehicle' ? '⏱' : '💰'}</tspan> ${escapeXml(sub4Text)}
              </text>
            </g>

            <!-- BOTTOM SOLID BAR (Gold background with high-contrast dark text) -->
            <g transform="translate(48, 935)">
              <rect x="0" y="0" width="984" height="110" fill="url(#goldGrad)" rx="6" />

              <!-- Price Label & Value & Store Name (Vertically stacked on the Left) -->
              <text x="35" y="26" font-family="'Inter', -apple-system, sans-serif" font-size="11" font-weight="900" fill="#0f172a" letter-spacing="1.5">${escapeXml(priceLabel.toUpperCase())}</text>
              <text x="35" y="68" font-family="'Inter', -apple-system, sans-serif" font-size="38" font-weight="950" fill="#0f172a" letter-spacing="-1">${escapeXml(priceText)}</text>
              <text x="35" y="98" font-family="'Inter', -apple-system, sans-serif" font-size="16" font-weight="900" fill="#ffffff" letter-spacing="0.5">${escapeXml(storeText.toUpperCase())}</text>

              <!-- Portal Name (Right) -->
              <text x="949" y="64" font-family="'Inter', -apple-system, sans-serif" font-size="26" font-weight="950" fill="#0f172a" text-anchor="end" letter-spacing="0.5">ENRAKİPSİZ<tspan fill="#ffffff">.COM</tspan></text>
            </g>

            <!-- Optional Tilted Red Banner (Sold/Rented) -->
            ${bannerText ? `
            <g transform="rotate(-20, 540, 460)">
              <!-- Red ribbon background with double borders -->
              <rect x="-200" y="405" width="1480" height="110" fill="#dc2626" stroke="#fef08a" stroke-width="4" />
              <!-- Red ribbon text -->
              <text x="540" y="478" font-family="'Inter', -apple-system, sans-serif" font-size="54" font-weight="950" fill="#ffffff" text-anchor="middle" letter-spacing="12">${escapeXml(bannerText)}</text>
            </g>
            ` : ''}
          </svg>
        `;

        // Resize the listing image to fit inside the photo frame
        const listingPhotoBuffer = await processedImage
          .resize(980, 640, { fit: 'cover', position: 'center' })
          .toBuffer();

        // Create deep slate background (color: #0b111e)
        const baseBackground = sharp({
          create: {
            width: 1080,
            height: 1080,
            channels: 4,
            background: { r: 11, g: 17, b: 30, alpha: 1 }
          }
        });

        processedImage = baseBackground.composite([
          { input: listingPhotoBuffer, top: 140, left: 50 },
          { input: Buffer.from(svgOverlay), top: 0, left: 0 }
        ]);
      }

      const converted = await processedImage
        .jpeg({ quality: 90 })
        .toBuffer();
      
      res.set('Content-Type', 'image/jpeg');
      res.send(converted);
    } catch (err: any) {
      console.error("Instagram proxy-image error:", err.message);
      res.status(500).send("Error converting image");
    }
  });


function escapeXml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeFilename(originalName: string): string {
  const turkishMap: { [key: string]: string } = {
    'ç': 'c', 'Ç': 'C',
    'ğ': 'g', 'Ğ': 'G',
    'ı': 'i', 'İ': 'I',
    'ö': 'o', 'Ö': 'O',
    'ş': 's', 'Ş': 'S',
    'ü': 'u', 'Ü': 'U'
  };

  // Convert Turkish characters
  let clean = originalName.split('').map(char => turkishMap[char] || char).join('');

  // Replace spaces and special characters with harmless characters
  clean = clean.replace(/\s+/g, '_');
  
  // Keep only a-z, A-Z, 0-9, dot, underscore, hyphen
  clean = clean.replace(/[^a-zA-Z0-9._-]/g, '');

  return clean || 'file';
}

  // File Upload Route (Hybrid: Local Disk + PostgreSQL Database + Supabase Storage)
  const upload = multer({ storage: multer.memoryStorage() });

  app.post("/api/upload", authenticate, upload.single("file"), async (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Check file size (50MB limit for project PDFs, catalogs, videos & high-resolution uploads)
    if (req.file.size > 50 * 1024 * 1024) {
      return res.status(400).json({ error: "Dosya boyutu 50MB sınırını aşamaz." });
    }

    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const filename = uniqueSuffix + "-" + sanitizeFilename(req.file.originalname);
    let localSaved = false;

    // 1. Always save a copy to local disk first
    try {
      const localFilePath = path.join(lookdocuDir, filename);
      await fs.promises.writeFile(localFilePath, req.file.buffer);
      localSaved = true;
    } catch (localErr) {
      console.warn("Failed to write file locally:", localErr);
    }

    // 2. Persist to Cloudflare R2 (Primary, $0 egress) or PostgreSQL fallback
    let uploadedUrl = `/api/storage/${filename}`;
    try {
      const { saveBufferToDatabase, resolvePublicMediaUrl } = await import("./routes/utils/imageStorage");
      await saveBufferToDatabase(filename, req.file.mimetype || "image/png", req.file.buffer);
      uploadedUrl = resolvePublicMediaUrl(filename);
      localSaved = true;
    } catch (dbErr: any) {
      console.warn("Failed to persist uploaded file:", dbErr?.message || dbErr);
    }

    if (localSaved) {
      return res.json({ url: uploadedUrl });
    }

    res.status(500).json({ error: "Failed to save uploaded file." });
  });

  // Storage Proxy with Multi-Tier PostgreSQL, Local Disk, Byte-Bounded LRU+TTL RAM Cache & Negative/Monogram Caching
  interface StorageCacheEntry {
    buffer: Buffer;
    contentType: string;
    contentLength: number;
    etag: string;
    timestamp: number;
    ttlMs?: number;
  }

  class BoundedStorageCache {
    private cache = new Map<string, StorageCacheEntry>();
    private totalBytes = 0;
    private readonly maxEntries = 80;
    private readonly maxTotalBytes = 12 * 1024 * 1024; // 12 MB hard cap (files are already persisted on local disk)
    private readonly maxItemBytes = 512 * 1024;        // Skip RAM caching blobs > 512 KB (disk serves them directly)
    private readonly ttlMs = 30 * 60 * 1000;           // 30 minutes default TTL

    get(key: string): StorageCacheEntry | undefined {
      const entry = this.cache.get(key);
      if (!entry) return undefined;
      const effectiveTtl = entry.ttlMs ?? this.ttlMs;
      if (Date.now() - entry.timestamp > effectiveTtl) {
        this.totalBytes = Math.max(0, this.totalBytes - entry.buffer.length);
        this.cache.delete(key);
        return undefined;
      }
      // Refresh LRU position
      this.cache.delete(key);
      this.cache.set(key, entry);
      return entry;
    }

    sweepExpired(): void {
      const now = Date.now();
      for (const [k, v] of this.cache.entries()) {
        const effectiveTtl = v.ttlMs ?? this.ttlMs;
        if (now - v.timestamp > effectiveTtl) {
          this.totalBytes = Math.max(0, this.totalBytes - v.buffer.length);
          this.cache.delete(k);
        }
      }
    }

    clear(): void {
      this.cache.clear();
      this.totalBytes = 0;
    }

    set(key: string, entry: StorageCacheEntry): void {
      const itemSize = entry.buffer.length;
      if (itemSize > this.maxItemBytes) return;

      const existing = this.cache.get(key);
      if (existing) {
        this.totalBytes = Math.max(0, this.totalBytes - existing.buffer.length);
        this.cache.delete(key);
      }

      // Lazy sweep expired entries first if approaching limits
      if (this.cache.size >= this.maxEntries || this.totalBytes + itemSize > this.maxTotalBytes) {
        this.sweepExpired();
      }

      while (
        (this.cache.size >= this.maxEntries || this.totalBytes + itemSize > this.maxTotalBytes) &&
        this.cache.size > 0
      ) {
        const oldestKey = this.cache.keys().next().value;
        if (!oldestKey) break;
        const oldest = this.cache.get(oldestKey);
        if (oldest) {
          this.totalBytes = Math.max(0, this.totalBytes - oldest.buffer.length);
        }
        this.cache.delete(oldestKey);
      }

      this.cache.set(key, entry);
      this.totalBytes += itemSize;
    }
  }

  const storageRamCache = new BoundedStorageCache();
  const failedSupabaseStorageSet = new Map<string, number>();
  let supabaseStorageCircuitOpenUntil = 0;

  // Bounded index of filenames confirmed to live in Cloudflare R2 so /api/storage/* can redirect straight
  // to the custom R2 CDN domain (e.g. https://media.lookprice.net) with cf-cache-status: HIT and $0 Render egress.
  const r2EdgeRedirectCache = new Map<string, { url: string; expiry: number }>();
  const R2_REDIRECT_CACHE_MAX = 5000;
  const R2_REDIRECT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

  const getCustomR2EdgeUrl = (filename: string): string | null => {
    const cfg = getR2Config();
    if (!cfg.configured || !cfg.publicUrl) return null;
    if (cfg.publicUrl.includes(".r2.dev") || cfg.publicUrl.includes(".r2.cloudflarestorage.com")) {
      return null;
    }
    return getR2PublicUrl(filename);
  };

  const rememberR2EdgeFile = (requestPath: string, r2Key?: string) => {
    const targetUrl = getCustomR2EdgeUrl(r2Key || requestPath);
    if (!targetUrl) return;
    if (r2EdgeRedirectCache.size >= R2_REDIRECT_CACHE_MAX) {
      const oldestKey = r2EdgeRedirectCache.keys().next().value;
      if (oldestKey) r2EdgeRedirectCache.delete(oldestKey);
    }
    r2EdgeRedirectCache.set(requestPath, {
      url: targetUrl,
      expiry: Date.now() + R2_REDIRECT_CACHE_TTL_MS,
    });
  };

  // Bounded 3-minute SEO meta/snapshot cache for HTML storefront pages (slashes Supabase Disk IO & slow queries by 90%+)
  const seoHtmlCache = new Map<string, { meta: string; body: string; expiry: number }>();
  const SEO_HTML_CACHE_MAX = 80;
  const SEO_HTML_CACHE_TTL_MS = 3 * 60 * 1000;

  // Proactive RSS Memory Pressure Watchdog for 512MB Render Containers
  const memoryWatchdogTimer = setInterval(() => {
    storageRamCache.sweepExpired();
    const now = Date.now();
    for (const [k, v] of seoHtmlCache.entries()) {
      if (now >= v.expiry) seoHtmlCache.delete(k);
    }
    for (const [k, v] of r2EdgeRedirectCache.entries()) {
      if (now >= v.expiry) r2EdgeRedirectCache.delete(k);
    }
    const mem = process.memoryUsage();
    const rssMb = Math.round(mem.rss / (1024 * 1024));
    if (rssMb >= 360) {
      storageRamCache.clear();
      publicApiCache.clear();
      seoHtmlCache.clear();
      failedSupabaseStorageSet.clear();
      invalidateStoreProductsCache();
      console.warn(`[MEMORY-GUARD] High RSS (${rssMb}MB, heapUsed=${Math.round(mem.heapUsed / (1024 * 1024))}MB) — purged RAM caches proactively to prevent OOM.`);
    }
  }, 60 * 1000);
  if (typeof memoryWatchdogTimer.unref === "function") memoryWatchdogTimer.unref();

  const markStorageNegativeMiss = (key: string) => {
    const now = Date.now();
    if (failedSupabaseStorageSet.size > 1000) {
      for (const [k, expiry] of failedSupabaseStorageSet.entries()) {
        if (now >= expiry) failedSupabaseStorageSet.delete(k);
      }
      while (failedSupabaseStorageSet.size >= 1000) {
        const firstKey = failedSupabaseStorageSet.keys().next().value;
        if (!firstKey) break;
        failedSupabaseStorageSet.delete(firstKey);
      }
    }
    failedSupabaseStorageSet.set(key, now + 60 * 60 * 1000);
  };

  const inFlightStorageFetches = new Map<
    string,
    Promise<{
      file: { buffer: Buffer; mimetype: string; etag: string; source: string; filename?: string } | null;
      transientError: boolean;
    }>
  >();

  app.get("/api/storage/*", async (req, res) => {
    // Add CORS headers to prevent cross-origin blocks for custom domains
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Range");

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    const rawFilePath = req.params[0] || '';
    
    // Safely URL-decode path to resolve spaces and Turkish characters stored correctly in database
    let decodedPath = rawFilePath;
    try {
      decodedPath = decodeURIComponent(rawFilePath);
    } catch (e) {
      // Safe fallback if decode fails
    }

    // Path traversal sanitization: normalize and strip any leading or relative traversal patterns
    const safeFilePath = path.normalize(decodedPath).replace(/^(\.\.[\/\\])+/, '').replace(/^[\\\/]+/, '');
    if (!safeFilePath || safeFilePath.includes('..')) {
      return res.status(403).json({ error: "Access forbidden: Invalid file path" });
    }
    const filePath = safeFilePath;
    const isImage = /\.(jpeg|jpg|png|webp|svg|gif|ico|bmp)$/i.test(filePath);
    const allowEdgeRedirect = req.query.proxy !== "1" && (req.method === "GET" || req.method === "HEAD");

    // -1. Fast path: redirect confirmed Cloudflare R2 files straight to custom CDN domain (e.g. media.lookprice.net)
    if (allowEdgeRedirect) {
      const r2Redirect = r2EdgeRedirectCache.get(filePath);
      if (r2Redirect && Date.now() < r2Redirect.expiry) {
        res.setHeader("X-LookPrice-Storage-Source", "R2-EDGE-REDIRECT");
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.redirect(302, r2Redirect.url);
      } else if (r2Redirect) {
        r2EdgeRedirectCache.delete(filePath);
      }
    }

    // 0. Check in-memory RAM cache first (0 disk I/O, 0 network, 0 db query)
    const cachedItem = storageRamCache.get(filePath);
    if (cachedItem) {
      res.setHeader("X-LookPrice-Storage-Source", "RAM-CACHE");
      setEdgeCacheHeaders(res, 31536000, true);
      res.setHeader("ETag", cachedItem.etag);
      if (req.headers["if-none-match"] === cachedItem.etag) {
        return res.status(304).end();
      }
      if (cachedItem.contentType) res.setHeader("Content-Type", cachedItem.contentType);
      if (cachedItem.contentLength) res.setHeader("Content-Length", cachedItem.contentLength);
      return res.send(cachedItem.buffer);
    }

    // 1. Check local file system with strict directory bounds
    const resolvedLookdocuRoot = path.resolve(lookdocuDir);
    const allowedRoots = [resolvedLookdocuRoot, path.resolve(uploadsDir)];
    
    // Generate alternate extension variants (e.g. .jpg <-> .webp <-> .png) for cross-marketplace compatibility
    const fileVariants = [filePath];
    if (/\.(jpe?g|png|webp)$/i.test(filePath)) {
      const baseName = filePath.replace(/\.(jpe?g|png|webp)$/i, '');
      fileVariants.push(`${baseName}.webp`, `${baseName}.jpg`, `${baseName}.png`, `${baseName}.jpeg`);
    }

    const possibleLocalPaths: string[] = [];
    for (const fv of fileVariants) {
      possibleLocalPaths.push(
        path.join(lookdocuDir, fv),
        path.join(uploadsDir, fv),
        path.join(uploadsDir, "stores", fv),
        path.join(uploadsDir, "consultants", fv)
      );
    }

    for (const localPath of possibleLocalPaths) {
      const resolved = path.resolve(localPath);
      const isAllowed = allowedRoots.some(root => resolved === root || resolved.startsWith(root + path.sep));
      if (!isAllowed) continue;

      if (fs.existsSync(resolved)) {
        try {
          const stats = fs.statSync(resolved);
          if (!stats.isFile()) continue;
          const etag = `"${stats.size}-${stats.mtimeMs}"`;
          res.setHeader("X-LookPrice-Storage-Source", "LOCAL-DISK");
          setEdgeCacheHeaders(res, 31536000, true);
          res.setHeader("ETag", etag);
          if (req.headers["if-none-match"] === etag) {
            return res.status(304).end();
          }
          return res.sendFile(resolved);
        } catch (e) {
          // fallback to next
        }
      }
    }

    // 2 & 3. Coalesced remote lookup (R2 -> Legacy PG -> 5TB Drive Vault -> Supabase fallback)
    let fetchPromise = inFlightStorageFetches.get(filePath);
    if (!fetchPromise) {
      fetchPromise = (async () => {
        let transientError = false;

        try {
          const { getFileFromDatabaseDetailed } = await import("./routes/utils/imageStorage");
          const dbRes = await getFileFromDatabaseDetailed(fileVariants);
          if (dbRes.file) {
            const dbFile = dbRes.file;
            const etag = `"${dbFile.buffer.length}-${dbFile.source || 'db'}"`;
            const contentType = dbFile.mimetype || 'image/jpeg';

            storageRamCache.set(filePath, {
              buffer: dbFile.buffer,
              contentType,
              contentLength: dbFile.buffer.length,
              etag,
              timestamp: Date.now(),
            });

            try {
              const destPath = path.resolve(resolvedLookdocuRoot, filePath);
              if (destPath.startsWith(resolvedLookdocuRoot + path.sep)) {
                fs.promises.writeFile(destPath, dbFile.buffer).catch(() => {});
              }
            } catch {}

            if (dbFile.source === "CLOUDFLARE-R2") {
              rememberR2EdgeFile(filePath, dbFile.filename || filePath);
            }

            return {
              file: {
                buffer: dbFile.buffer,
                mimetype: contentType,
                etag,
                source: dbFile.source || "CLOUDFLARE-R2",
                filename: dbFile.filename || filePath,
              },
              transientError: false,
            };
          }
          if (dbRes.transientError) {
            transientError = true;
          }
        } catch {
          transientError = true;
        }

        // 3. Fetch from Supabase as remote fallback ONLY if circuit-breaker is closed and file is not in negative cache
        const sbMissUntil = failedSupabaseStorageSet.get(filePath);
        const sbCircuitOpen = Date.now() < supabaseStorageCircuitOpenUntil;
        if (!sbCircuitOpen && process.env.DISABLE_SUPABASE_STORAGE !== "true" && (!sbMissUntil || Date.now() >= sbMissUntil)) {
          try {
            const supabaseUrl = process.env.SUPABASE_URL || process.env.project_url;
            if (supabaseUrl) {
              const url = `${supabaseUrl}/storage/v1/object/public/lookdocu/${filePath}`;
              const response = await fetch(url, { signal: AbortSignal.timeout(12000) });

              if (response.ok) {
                const contentType = response.headers.get("content-type") || (isImage ? "image/jpeg" : "application/octet-stream");
                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                const etag = `"${buffer.length}-${Date.now()}"`;

                storageRamCache.set(filePath, {
                  buffer,
                  contentType,
                  contentLength: buffer.length,
                  etag,
                  timestamp: Date.now(),
                });

                try {
                  const destPath = path.resolve(resolvedLookdocuRoot, filePath);
                  if (destPath.startsWith(resolvedLookdocuRoot + path.sep)) {
                    fs.promises.writeFile(destPath, buffer).catch(() => {});
                  }
                  const { saveBufferToDatabase } = await import("./routes/utils/imageStorage");
                  saveBufferToDatabase(filePath, contentType, buffer).catch(() => {});
                } catch {}

                return {
                  file: {
                    buffer,
                    mimetype: contentType,
                    etag,
                    source: "SUPABASE-MIGRATED",
                  },
                  transientError: false,
                };
              } else {
                if (response.status === 402 || response.status === 429) {
                  supabaseStorageCircuitOpenUntil = Date.now() + 6 * 60 * 60 * 1000;
                  console.warn(`[STORAGE-SHIELD] Supabase Storage returned HTTP ${response.status} — pausing remote Supabase Storage fallback for 6 hours.`);
                }
                if (response.status >= 500 || response.status === 429) {
                  transientError = true;
                } else {
                  markStorageNegativeMiss(filePath);
                }
              }
            }
          } catch {
            transientError = true;
            failedSupabaseStorageSet.set(filePath, Date.now() + 5 * 60 * 1000);
          }
        }

        return { file: null, transientError };
      })().finally(() => {
        inFlightStorageFetches.delete(filePath);
      });
      inFlightStorageFetches.set(filePath, fetchPromise);
    }

    const remoteResult = await fetchPromise;
    if (remoteResult.file) {
      const f = remoteResult.file;
      res.setHeader("X-LookPrice-Storage-Source", f.source);
      setEdgeCacheHeaders(res, 31536000, true);
      res.setHeader("ETag", f.etag);
      if (req.headers["if-none-match"] === f.etag) {
        return res.status(304).end();
      }
      res.setHeader("Content-Type", f.mimetype);
      res.setHeader("Content-Length", f.buffer.length);
      return res.send(f.buffer);
    }

    const hadTransientError = remoteResult.transientError;

    // 4. Dynamic Store Logo / Brand Monogram Fallback ONLY for actual store logos/favicons (NEVER mask missing product images with "LOGO" SVGs or cache transient failures!)
    if (isImage) {
      const qStoreId = req.query.storeId ? parseInt(String(req.query.storeId), 10) : null;
      const qBrand = req.query.brand ? String(req.query.brand).trim() : '';
      const qColor = req.query.color ? String(req.query.color).trim() : '';
      const isExplicitLogoPath =
        /^store_\d+_/.test(filePath) ||
        /(?:^|[_\-\/])(logo|favicon|brand)(?:[_\-\.]|$)/i.test(filePath) ||
        Boolean(qStoreId && !isNaN(qStoreId)) ||
        Boolean(qBrand);

      let storeInfo: any = null;
      try {
        const storeMatch = filePath.match(/^store_(\d+)_/);
        const targetStoreId = qStoreId && !isNaN(qStoreId) ? qStoreId : (storeMatch && storeMatch[1] ? parseInt(storeMatch[1], 10) : null);

        if (targetStoreId) {
          const sRes = await pool.query(
            "SELECT id, name, primary_color, branding->>'store_name' as store_name FROM stores WHERE id = $1 LIMIT 1",
            [targetStoreId]
          );
          if (sRes.rows.length > 0) storeInfo = sRes.rows[0];
        }

        if (!storeInfo) {
          const sRes = await pool.query(
            "SELECT id, name, primary_color, branding->>'store_name' as store_name FROM stores WHERE logo_url LIKE $1 OR favicon_url LIKE $1 OR branding->>'logo_url' LIKE $1 LIMIT 1",
            [`%${filePath}%`]
          );
          if (sRes.rows.length > 0) storeInfo = sRes.rows[0];
        }
      } catch (genErr) {
        console.warn("Dynamic brand monogram lookup error:", genErr);
      }

      const isLogoRequest = Boolean(storeInfo || qBrand || isExplicitLogoPath);

      // Never serve an SVG placeholder if a transient storage/Drive error occurred OR for non-logo product images
      if (hadTransientError || !isLogoRequest) {
        setEdgeNoStoreHeaders(res);
        return res.status(hadTransientError ? 503 : 404).json({
          error: hadTransientError ? "Storage temporarily unavailable" : "Storage image not found",
        });
      }

      const fallbackCacheKey = `${filePath}__s:${qStoreId || ''}__b:${qBrand || ''}`;
      const cachedFallback = storageRamCache.get(fallbackCacheKey);
      if (cachedFallback) {
        res.setHeader("Content-Type", "image/svg+xml");
        setEdgeCacheHeaders(res, 60, false);
        res.setHeader("ETag", cachedFallback.etag);
        return res.status(200).send(cachedFallback.buffer);
      }

      const brandName = (storeInfo?.store_name || storeInfo?.name || qBrand || "SEÇKİN MAĞAZA").trim();
      const primaryColor = storeInfo?.primary_color || qColor || "#4f46e5";
      const isFavicon = filePath.toLowerCase().includes("favicon");
      const displayBrand = brandName.length > 22 ? brandName.substring(0, 21) + "…" : brandName;

      const svgContent = isFavicon
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${escapeXml(primaryColor)}"/><text x="32" y="41" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="28" fill="#ffffff" text-anchor="middle">${escapeXml(brandName.charAt(0).toUpperCase())}</text></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96"><defs><linearGradient id="brandGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${escapeXml(primaryColor)}"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="360" height="96" rx="14" fill="url(#brandGrad)"/><rect x="2" y="2" width="356" height="92" rx="12" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2"/><circle cx="50" cy="48" r="26" fill="rgba(255,255,255,0.12)"/><text x="50" y="57" font-family="system-ui, -apple-system, sans-serif" font-weight="950" font-size="24" fill="#ffffff" text-anchor="middle">${escapeXml(brandName.charAt(0).toUpperCase())}</text><text x="92" y="55" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="18" fill="#ffffff" letter-spacing="0.5">${escapeXml(displayBrand.toUpperCase())}</text></svg>`;

      const svgBuffer = Buffer.from(svgContent, "utf-8");
      const etag = `"${svgBuffer.length}-svg-fallback"`;
      storageRamCache.set(fallbackCacheKey, {
        buffer: svgBuffer,
        contentType: "image/svg+xml",
        contentLength: svgBuffer.length,
        etag,
        timestamp: Date.now(),
        ttlMs: 60 * 1000, // 1 minute max TTL so re-uploaded or restored files recover rapidly
      });

      res.setHeader("Content-Type", "image/svg+xml");
      setEdgeCacheHeaders(res, 60, false);
      res.setHeader("ETag", etag);
      return res.status(200).send(svgBuffer);
    }

    setEdgeNoStoreHeaders(res);
    res.status(hadTransientError ? 503 : 404).json({ error: "Storage item unavailable" });
  });

  // Root route for debugging
  app.get("/api/health", (req, res) => {
    const keys = {
      GEMINI_API_KEY: !!process.env.GEMINI_API_KEY,
      API_KEY: !!process.env.API_KEY,
      VITE_GEMINI_API_KEY: !!process.env.VITE_GEMINI_API_KEY
    };
    console.log("API Keys available:", keys);
    res.json({ status: "ok", time: new Date().toISOString(), keys });
  });

  // Security Headers (Refined for security and flexibility)
  app.use((req, res, next) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://maps.googleapis.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.iyzipay.com https://*.iyzico.com https://*.payten.com.tr https://*.bkm.com.tr https://*.halkbank.com.tr https://*.garanti.com.tr https://*.isbank.com.tr; " +
      "worker-src 'self' blob:; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.iyzipay.com https://*.iyzico.com; " +
      "img-src 'self' data: blob: https: http: https://maps.googleapis.com https://*.google-analytics.com https://*.analytics.google.com https://stats.g.doubleclick.net https://*.iyzipay.com https://*.iyzico.com https://*.payten.com.tr https://sanalpos.halkbank.com.tr https://*.insales-cdn.com; " +
      "font-src 'self' data: https://fonts.gstatic.com https://*.iyzipay.com https://*.iyzico.com; " +
      "media-src 'self' blob: data: https://assets.mixkit.co https://*.googlevideo.com https://*.youtube.com; " +
      "connect-src 'self' http://127.0.0.1:* http://localhost:* ws://127.0.0.1:* ws://localhost:* wss://*.run.app:* https://media.lookprice.net https://maps.googleapis.com https://analytics.google.com https://*.google-analytics.com https://*.analytics.google.com https://stats.g.doubleclick.net https://*.doubleclick.net https://*.run.app https://*.onrender.com https://generativelanguage.googleapis.com https://*.iyzipay.com https://*.iyzico.com https://*.payten.com.tr https://*.bkm.com.tr https://*.halkbank.com.tr https://*.garanti.com.tr https://*.isbank.com.tr https://*.youtube.com https://*.youtube-nocookie.com https://*.googlevideo.com; " +
      "frame-src 'self' https://*.google.com https://www.google.com https://maps.google.com https://drive.google.com https://*.googletagmanager.com https://www.googletagmanager.com https://*.youtube.com https://www.youtube.com https://*.youtube-nocookie.com https://www.youtube-nocookie.com https://youtube.com https://youtube-nocookie.com https://*.iyzipay.com https://*.iyzico.com https://*.payten.com.tr https://*.bkm.com.tr https://*.halkbank.com.tr https://*.garanti.com.tr https://*.isbank.com.tr https://cdn.pannellum.org; " +
      "form-action 'self' https: http:; " +
      "frame-ancestors 'self' https://*.google.com https://*.google.internal https://ai.studio https://*.run.app;"
    );
    next();
  });

  // Keep-alive logic for Render (pings the app every 5 minutes)
  const rawAppUrl = process.env.RENDER_EXTERNAL_URL || process.env.APP_URL;
  const APP_URL = rawAppUrl ? rawAppUrl.trim().replace(/\/+$/, "") : null;
  if (APP_URL) {
    console.log(`Keep-alive system initialized for: ${APP_URL}`);
    
    // Initial ping after 30 seconds to confirm it's working
    setTimeout(async () => {
      try {
        const response = await fetch(`${APP_URL}/api/health`);
        console.log(`Initial keep-alive check for ${APP_URL}: ${response.status}`);
      } catch (e: any) {
        console.warn(`Initial keep-alive check for ${APP_URL} notice: ${e?.message || e}`);
      }
    }, 30000);

    let isGlobalEInvoiceSyncRunning = false;
    let lastGlobalEInvoiceSyncAt = 0;
    const EINVOICE_SYNC_INTERVAL_MS = 30 * 60 * 1000; // Every 30 minutes (6x lower Supabase DB egress vs 5-min loop)
    setInterval(async () => {
      try {
        const response = await fetch(`${APP_URL}/api/health`);
        if (response.status !== 200) {
          console.warn(`Keep-alive ping returned non-200 status: ${response.status}`);
        }
      } catch (e: any) {
        console.error("Keep-alive ping failed:", e.message);
      }

      if (process.env.DISABLE_BACKGROUND_CRONS === "true") return;

      // Trigger invoice background sync every 30 minutes with overlap protection
      if (!isGlobalEInvoiceSyncRunning && Date.now() - lastGlobalEInvoiceSyncAt >= EINVOICE_SYNC_INTERVAL_MS) {
        isGlobalEInvoiceSyncRunning = true;
        lastGlobalEInvoiceSyncAt = Date.now();
        try {
          await runGlobalEInvoiceSync();
        } catch (e: any) {
          console.error("Global E-Invoice sync failed:", e.message);
        } finally {
          isGlobalEInvoiceSyncRunning = false;
        }
      }
    }, 5 * 60 * 1000); // 5 minutes keep-alive ping
  } else {
    console.warn("KEEP-ALIVE WARNING: APP_URL environment variable is NOT set. The app will go to sleep on Render free tier.");
  }

  console.log("Setting up routes...");

  // Rate Limiters (Brute-Force, AI/Proxy Abuse & API Flood Protection)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Çok fazla kimlik doğrulama denemesi. Lütfen 15 dakika sonra tekrar deneyin." }
  });

  const aiProxyLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Çok fazla AI veya medya isteği gönderildi. Lütfen kısa süre sonra tekrar deneyin." }
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === "/health" || req.path.startsWith("/pos-bridge/agent/") || req.path.startsWith("/storage/"),
    message: { error: "İstek sınırı aşıldı. Lütfen biraz bekleyin." }
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/register", authLimiter);
  app.use("/api/auth/forgot-password", authLimiter);
  app.use("/api/auth/reset-password", authLimiter);
  app.use("/api/ai-social", aiProxyLimiter);
  app.use("/api/ai-jobs", aiProxyLimiter);
  app.use("/api/proxy-image", aiProxyLimiter);
  app.use("/api/instagram/proxy-image", aiProxyLimiter);
  app.use("/api/annotate-image", aiProxyLimiter);

  // Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/public", publicRoutes);
  app.use("/api/admin", authenticate, adminRoutes);
  app.use("/api/store", authenticate, storeRoutes);
  app.use("/api/fleet", authenticate, fleetRoutes);
  app.use("/api/real-estate", authenticate, realEstateRoutes);
  app.use("/api/developer-projects", developerProjectsRoutes);
  app.use("/api/ai-jobs", authenticate, aiJobsRoutes);
  app.use("/api/google-drive", googleDriveRoutes);
  app.use("/api/payment", paymentRoutes);
  app.use("/api/integrations", integrationRoutes);
  app.use("/api/hepsiburada", integrationRoutes);
  app.use("/api/instagram", instagramRoutes);
  app.use("/api/ai-social", authenticate, aiSocialRoutes);
  app.use("/api/pos-bridge", posBridgeRoutes);
  app.use("/api/hr-portal", hrPortalRoutes);
  app.use("/api", einvoiceRoutes);

  // Special case: Single Blog Post getter for dashboard
  app.get("/api/blog-posts/:id", authenticate, async (req: any, res) => {
    const blogId = req.params.id;
    const requestedId = req.query.storeId;
    const currentStoreId = req.user.store_id;
    let storeId = currentStoreId;
    if (req.user.role === "superadmin" && requestedId) {
      storeId = parseInt(requestedId as string);
    }

    try {
      const result = await pool.query(
        "SELECT * FROM blog_posts WHERE id = $1 AND store_id = $2",
        [blogId, storeId]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Yazı bulunamadı." });
      }
      res.json(result.rows[0]);
    } catch (error: any) {
      console.error("Error fetching single blog post:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // CRM: Tickets (Special case, mounted at /api/tickets)
  app.get("/api/tickets", authenticate, async (req: any, res) => {
    try {
      let tickets;
      if (req.user.role === "superadmin") {
        tickets = await pool.query("SELECT t.*, s.name as store_name FROM tickets t JOIN stores s ON t.store_id = s.id");
      } else {
        tickets = await pool.query("SELECT * FROM tickets WHERE store_id = $1", [req.user.store_id]);
      }
      res.json(tickets.rows);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/tickets", authenticate, async (req: any, res) => {
    if (req.user.role !== "storeadmin") return res.status(403).json({ error: "Forbidden" });
    const { subject, message } = req.body;
    try {
      await pool.query("INSERT INTO tickets (store_id, subject, message) VALUES ($1, $2, $3)", [req.user.store_id, subject, message]);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Dynamic Sitemap Generator for SEO & AI Crawlers
  app.get("/sitemap.xml", async (req, res) => {
    try {
      const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const host = req.get('host') || "lookprice.net";
      const baseUrl = `${protocol}://${host}`;

      const escapeXml = (unsafe: string) => {
        return unsafe.replace(/[<>&'"]/g, (c) => {
          switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
          }
        });
      };

      // Portal Sitemap Handling
      if (host === "enrakipsiz.com" || host === "www.enrakipsiz.com") {
        const storeBaseUrl = `${protocol}://${host}`;
        let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(storeBaseUrl)}/</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>\n`;

        // Regional Category Hubs for High Search Rankings
        const regions = ["Lefkoşa", "Girne", "Gazimağusa", "İskele", "Güzelyurt"];
        regions.forEach((reg) => {
          xml += `  <url>
    <loc>${escapeXml(`${storeBaseUrl}/?region=${encodeURIComponent(reg)}`)}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>\n`;
        });

        // Popular Vehicle Brand Hubs for Auto Search Rankings
        const popularVehicleBrands = ["Mercedes-Benz", "BMW", "Audi", "Toyota", "Honda", "Nissan", "Land Rover", "Porsche", "Volkswagen", "Ford", "Hyundai", "Kia"];
        popularVehicleBrands.forEach((b) => {
          xml += `  <url>
    <loc>${escapeXml(`${storeBaseUrl}/?brand=${encodeURIComponent(b)}`)}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>\n`;
        });

        // Vehicles (Strictly exclude demo stores from enrakipsiz portal sitemap)
        const vehiclesRes = await pool.query(`
          SELECT v.id, v.updated_at 
          FROM vehicles v
          JOIN stores s ON v.store_id = s.id
          WHERE v.is_on_enrakipsiz = true AND v.status <> 'sold'
            AND (s.slug NOT ILIKE '%demo%' AND COALESCE(s.branding->>'is_demo', 'false') != 'true')
        `);
        vehiclesRes.rows.forEach((v: any) => {
          xml += `  <url>
    <loc>${escapeXml(`${storeBaseUrl}/p/v_${v.id}`)}</loc>
    <lastmod>${v.updated_at ? new Date(v.updated_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
        });

        // Real estates (Strictly exclude demo stores from enrakipsiz portal sitemap)
        const realEstateRes = await pool.query(`
          SELECT r.id, r.updated_at 
          FROM real_estate_properties r
          JOIN stores s ON r.store_id = s.id
          WHERE r.is_on_enrakipsiz = true AND r.status <> 'sold'
            AND (s.slug NOT ILIKE '%demo%' AND COALESCE(s.branding->>'is_demo', 'false') != 'true')
        `);
        realEstateRes.rows.forEach((r: any) => {
          xml += `  <url>
    <loc>${escapeXml(`${storeBaseUrl}/p/re_${r.id}`)}</loc>
    <lastmod>${r.updated_at ? new Date(r.updated_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>\n`;
        });

        xml += `</urlset>`;
        res.header('Content-Type', 'application/xml; charset=utf-8');
        return res.send(xml);
      }

      // Smart check: If this request comes from a custom store domain (not the main platform domains)
      const isPlatformHost = host === "lookprice.net" || 
                             host === "www.lookprice.net" || 
                             host.includes("localhost") || 
                             host.includes(".run.app") || 
                             host.includes("0.0.0.0");

      if (!isPlatformHost) {
        const cleanHost = host.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '').trim();
        const allStores = await pool.query("SELECT id, name, slug, custom_domain, updated_at FROM stores WHERE custom_domain IS NOT NULL AND custom_domain != ''");
        let storeObj = null;
        for (const row of allStores.rows) {
          const dbDom = (row.custom_domain || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '').trim();
          if (dbDom === cleanHost || dbDom === `www.${cleanHost}` || `www.${dbDom}` === cleanHost) {
            storeObj = row;
            break;
          }
        }
        if (storeObj) {
          const storeBaseUrl = `${protocol}://${storeObj.custom_domain}`;
          const storeLastMod = storeObj.updated_at 
            ? new Date(storeObj.updated_at).toISOString().split('T')[0] 
            : new Date().toISOString().split('T')[0];

          let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${escapeXml(storeBaseUrl)}</loc>
    <lastmod>${storeLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>\n`;

          // Products
          const productsRes = await pool.query(
            "SELECT id, name, barcode, image_url, updated_at FROM products WHERE store_id = $1 AND (is_web_sale = true OR is_web_sale IS NULL) AND COALESCE(type, '') <> 'service'",
            [storeObj.id]
          );
          productsRes.rows.forEach((p: any) => {
            const prodUrl = `${storeBaseUrl}/p/${encodeURIComponent(p.barcode || p.id)}`;
            const prodLastMod = p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : storeLastMod;
            const imgTag = p.image_url && p.image_url.startsWith('http')
              ? `\n    <image:image>\n      <image:loc>${escapeXml(p.image_url)}</image:loc>\n      <image:title>${escapeXml(p.name || '')}</image:title>\n    </image:image>`
              : '';
            xml += `  <url>
    <loc>${escapeXml(prodUrl)}</loc>
    <lastmod>${prodLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>${imgTag}
  </url>\n`;
          });

          // Vehicles
          const vehiclesRes = await pool.query(
            "SELECT id, updated_at FROM vehicles WHERE store_id = $1 AND status = 'for_sale'",
            [storeObj.id]
          );
          vehiclesRes.rows.forEach((v: any) => {
            const vUrl = `${storeBaseUrl}/p/v_${v.id}`;
            const vLastMod = v.updated_at ? new Date(v.updated_at).toISOString().split('T')[0] : storeLastMod;
            xml += `  <url>
    <loc>${escapeXml(vUrl)}</loc>
    <lastmod>${vLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
          });

          // Real estates
          const realEstateRes = await pool.query(
            "SELECT id, updated_at FROM real_estate_properties WHERE store_id = $1 AND status = 'active'",
            [storeObj.id]
          );
          realEstateRes.rows.forEach((r: any) => {
            const rUrl = `${storeBaseUrl}/p/re_${r.id}`;
            const rLastMod = r.updated_at ? new Date(r.updated_at).toISOString().split('T')[0] : storeLastMod;
            xml += `  <url>
    <loc>${escapeXml(rUrl)}</loc>
    <lastmod>${rLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>\n`;
          });

          xml += `</urlset>`;
          res.header('Content-Type', 'application/xml; charset=utf-8');
          return res.send(xml);
        }
      }

      // Default: Generation of sitemap for the entire multi-store platform
      const storesRes = await pool.query("SELECT id, name, slug, custom_domain, updated_at FROM stores");
      const stores = storesRes.rows;

      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Main Platform & Sector Ecosystem Pages -->
  <url>
    <loc>${escapeXml(baseUrl)}/</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${escapeXml(baseUrl)}/shop-landing</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${escapeXml(baseUrl)}/restate-landing</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${escapeXml(baseUrl)}/auto-landing</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${escapeXml(baseUrl)}/horeca-landing</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${escapeXml(baseUrl)}/portal</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>\n`;

      const productsRes = await pool.query(
        "SELECT id, store_id, barcode, updated_at FROM products WHERE (is_web_sale = true OR is_web_sale IS NULL) AND COALESCE(type, '') <> 'service'"
      );
      const products = productsRes.rows;

      const vehiclesRes = await pool.query(
        "SELECT id, store_id, updated_at FROM vehicles WHERE status = 'for_sale'"
      );
      const vehicles = vehiclesRes.rows;

      const realEstateRes = await pool.query(
        "SELECT id, store_id, updated_at FROM real_estate_properties WHERE status = 'active'"
      );
      const realEstates = realEstateRes.rows;

      const productsByStore = products.reduce((acc: any, p: any) => {
        acc[p.store_id] = acc[p.store_id] || [];
        acc[p.store_id].push(p);
        return acc;
      }, {});

      const vehiclesByStore = vehicles.reduce((acc: any, v: any) => {
        acc[v.store_id] = acc[v.store_id] || [];
        acc[v.store_id].push(v);
        return acc;
      }, {});

      const realEstateByStore = realEstates.reduce((acc: any, r: any) => {
        acc[r.store_id] = acc[r.store_id] || [];
        acc[r.store_id].push(r);
        return acc;
      }, {});

      stores.forEach((storeObj) => {
        const storeBaseUrl = storeObj.custom_domain 
          ? `${protocol}://${storeObj.custom_domain}` 
          : `${baseUrl}/s/${storeObj.slug}`;

        const storeLastMod = storeObj.updated_at 
          ? new Date(storeObj.updated_at).toISOString().split('T')[0] 
          : new Date().toISOString().split('T')[0];

        xml += `  <url>
    <loc>${escapeXml(storeBaseUrl)}</loc>
    <lastmod>${storeLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>\n`;

        const storeProds = productsByStore[storeObj.id] || [];
        storeProds.forEach((p: any) => {
          const prodUrl = `${storeBaseUrl}/p/${p.barcode || p.id}`;
          const prodLastMod = p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : storeLastMod;
          xml += `  <url>
    <loc>${escapeXml(prodUrl)}</loc>
    <lastmod>${prodLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>\n`;
        });

        const storeVehicles = vehiclesByStore[storeObj.id] || [];
        storeVehicles.forEach((v: any) => {
          const vUrl = `${storeBaseUrl}/p/v_${v.id}`;
          const vLastMod = v.updated_at ? new Date(v.updated_at).toISOString().split('T')[0] : storeLastMod;
          xml += `  <url>
    <loc>${escapeXml(vUrl)}</loc>
    <lastmod>${vLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>\n`;
        });

        const storeRealEstates = realEstateByStore[storeObj.id] || [];
        storeRealEstates.forEach((r: any) => {
          const rUrl = `${storeBaseUrl}/p/re_${r.id}`;
          const rLastMod = r.updated_at ? new Date(r.updated_at).toISOString().split('T')[0] : storeLastMod;
          xml += `  <url>
    <loc>${escapeXml(rUrl)}</loc>
    <lastmod>${rLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>\n`;
        });
      });

      xml += `</urlset>`;
      res.header('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch (e: any) {
      console.error("Dynamic sitemap generation failed:", e);
      res.status(500).send("Error generating sitemap");
    }
  });

  // Dynamic Individual Store Sitemap Generator
  app.get("/s/:storeSlug/sitemap.xml", async (req, res) => {
    try {
      const { storeSlug } = req.params;
      const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const host = req.get('host') || "lookprice.net";
      const baseUrl = `${protocol}://${host}`;

      const escapeXml = (unsafe: string) => {
        return unsafe.replace(/[<>&'"]/g, (c) => {
          switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
          }
        });
      };

      // Look up store by slug
      const storeRes = await pool.query(
        "SELECT id, name, slug, custom_domain, updated_at FROM stores WHERE LOWER(slug) = LOWER($1) LIMIT 1",
        [storeSlug]
      );
      if (storeRes.rows.length === 0) {
        return res.status(404).send("Store sitemap not found");
      }
      const storeObj = storeRes.rows[0];

      const storeBaseUrl = storeObj.custom_domain 
        ? `${protocol}://${storeObj.custom_domain}` 
        : `${baseUrl}/s/${storeObj.slug}`;

      const storeLastMod = storeObj.updated_at 
        ? new Date(storeObj.updated_at).toISOString().split('T')[0] 
        : new Date().toISOString().split('T')[0];

      let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${escapeXml(storeBaseUrl)}</loc>
    <lastmod>${storeLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>\n`;

      // Products
      const productsRes = await pool.query(
        "SELECT id, name, barcode, image_url, updated_at FROM products WHERE store_id = $1 AND (is_web_sale = true OR is_web_sale IS NULL) AND COALESCE(type, '') <> 'service'",
        [storeObj.id]
      );
      productsRes.rows.forEach((p: any) => {
        const prodUrl = `${storeBaseUrl}/p/${encodeURIComponent(p.barcode || p.id)}`;
        const prodLastMod = p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : storeLastMod;
        const imgTag = p.image_url && p.image_url.startsWith('http')
          ? `\n    <image:image>\n      <image:loc>${escapeXml(p.image_url)}</image:loc>\n      <image:title>${escapeXml(p.name || '')}</image:title>\n    </image:image>`
          : '';
        xml += `  <url>
    <loc>${escapeXml(prodUrl)}</loc>
    <lastmod>${prodLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>${imgTag}
  </url>\n`;
      });

      // Vehicles
      const vehiclesRes = await pool.query(
        "SELECT id, updated_at FROM vehicles WHERE store_id = $1 AND status = 'for_sale'",
        [storeObj.id]
      );
      vehiclesRes.rows.forEach((v: any) => {
        const vUrl = `${storeBaseUrl}/p/v_${v.id}`;
        const vLastMod = v.updated_at ? new Date(v.updated_at).toISOString().split('T')[0] : storeLastMod;
        xml += `  <url>
    <loc>${escapeXml(vUrl)}</loc>
    <lastmod>${vLastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
      });

      // Real Esates
      const realEstateRes = await pool.query(
        "SELECT id, updated_at FROM real_estate_properties WHERE store_id = $1 AND status = 'active'",
        [storeObj.id]
      );
      realEstateRes.rows.forEach((r: any) => {
        const rUrl = `${storeBaseUrl}/p/re_${r.id}`;
        const rLastMod = r.updated_at ? new Date(r.updated_at).toISOString().split('T')[0] : storeLastMod;
        xml += `  <url>
    <loc>${escapeXml(rUrl)}</loc>
    <lastmod>${rLastMod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>\n`;
      });

      xml += `</urlset>`;
      res.header('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch (e: any) {
      console.error("Store sitemap generation failed:", e);
      res.status(500).send("Error generating store sitemap");
    }
  });

  // Vite Integration for Development (Non-blocking port bind for instant startup probe response)
  let viteInstance: any = null;
  let viteReadyPromise: Promise<any> | null = null;

  // Short-circuit missing static asset/image/scanner paths BEFORE SPA catch-all
  // Prevents broken relative thumbnail URLs (e.g. /images/thumbnails/.../*.png) or bot probes
  // from triggering expensive DB queries, SEO snapshots, and index.html generation.
  const STATIC_ASSET_EXT_REGEX = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?|css|js|mjs|cjs|map|woff2?|ttf|eot|otf|mp4|webm|mp3|wav|ogg|pdf|zip|rar|gz|tar|xml|json|php|asp|aspx|env|sql|bak|log)$/i;
  const isMissingStaticAssetRequest = (reqUrl: string): boolean => {
    const pathname = (reqUrl || "").split("?")[0].split("#")[0];
    if (!pathname || pathname === "/") return false;
    if (pathname.startsWith("/images/") || pathname.startsWith("/assets/") || pathname.startsWith("/wp-") || pathname.startsWith("/.well-known/")) {
      return true;
    }
    return STATIC_ASSET_EXT_REGEX.test(pathname);
  };

  if (process.env.NODE_ENV !== "production") {
    console.log("Running in DEVELOPMENT mode");
    viteReadyPromise = createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    }).then((v) => {
      viteInstance = v;
      console.log("Vite middleware server ready.");
      return v;
    });

    app.get("/api/vite-config", async (req, res) => {
      const vite = viteInstance || (await viteReadyPromise);
      res.json({ define: vite?.config?.define || {} });
    });

    app.use(async (req, res, next) => {
      if (req.originalUrl.startsWith("/api") || req.originalUrl.startsWith("/uploads")) return next();
      try {
        const vite = viteInstance || (await viteReadyPromise);
        return vite.middlewares(req, res, next);
      } catch (e) {
        return next(e);
      }
    });

    // Serve index.html with transformed Vite tags and injected metadata
    app.use("*", async (req, res, next) => {
      if (req.originalUrl.startsWith("/api") || req.originalUrl.startsWith("/uploads")) return next();
      if (isMissingStaticAssetRequest(req.originalUrl)) {
        res.setHeader("Cache-Control", "public, max-age=300");
        return res.status(404).end();
      }
      try {
        const vite = viteInstance || (await viteReadyPromise);
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
        
        // Transform HTML first
        template = await vite.transformIndexHtml(url, template);
        
        // Generate dynamic SEO head tags & SSR semantic body snapshot
        const [customMetaTags, seoBodySnapshot] = await Promise.all([
          generateMetaTags(url, req),
          generateSeoBodySnapshot(url, req)
        ]);

        // Strip default static <title> from index.html so the dynamic store/product <title> is the FIRST and ONLY <title>
        if (customMetaTags && customMetaTags.includes("<title>")) {
          template = template.replace(/<title>[\s\S]*?<\/title>/i, "");
        }

        let storeSlugForClient = (req as any).storeSlug || null;
        let isPortalForClient = (req as any).isPortal || false;
        if (!storeSlugForClient && !isPortalForClient) {
          const reqDomain = extractDomainFromRequest(req);
          if (reqDomain === "enrakipsiz.com") {
            isPortalForClient = true;
          } else if (reqDomain && !MAIN_DOMAINS.has(reqDomain)) {
            storeSlugForClient = await resolveStoreSlugForDomain(reqDomain);
          }
        }
        let clientSlugScript = "";
        if (isPortalForClient) {
          clientSlugScript = `<script>window.__CUSTOM_STORE_SLUG__ = "__portal__";</script>`;
        } else if (storeSlugForClient) {
          clientSlugScript = `<script>window.__CUSTOM_STORE_SLUG__ = "${storeSlugForClient}";</script>`;
        }

        const injection = `${clientSlugScript}${customMetaTags}`;
        template = template.replace("</head>", `${injection}</head>`);
        if (seoBodySnapshot) {
          template = template.replace('<div id="root"></div>', `<div id="root">${seoBodySnapshot}</div>`);
        }
        template = injectEnrakipsizGtm(template, req);
        
        if (req.method === "HEAD") {
          return res.status(200).set({ "Content-Type": "text/html" }).end();
        }
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e: any) {
        if (viteInstance) viteInstance.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    console.log("Running in PRODUCTION mode (HTML Handler)");
    const distPath = path.join(process.cwd(), "dist");
    const indexPath = path.join(distPath, "index.html");
    let cachedProdIndexHtml: string | null = null;
    try {
      if (fs.existsSync(indexPath)) {
        cachedProdIndexHtml = fs.readFileSync(indexPath, "utf-8");
      }
    } catch {}
    
    // For all other routes, serve index.html with injected process.env
    app.get("*", async (req, res, next) => {
      if (req.originalUrl.startsWith("/api") || req.originalUrl.startsWith("/uploads")) return next();
      if (isMissingStaticAssetRequest(req.originalUrl)) {
        res.setHeader("Cache-Control", "public, max-age=300");
        return res.status(404).end();
      }
      
      try {
        let template = cachedProdIndexHtml;
        if (!template) {
          if (!fs.existsSync(indexPath)) {
            console.error(`CRITICAL ERROR: index.html not found at ${indexPath}`);
            return res.status(404).send("index.html not found");
          }
          template = fs.readFileSync(indexPath, "utf-8");
          cachedProdIndexHtml = template;
        }

        const seoCacheKey = `${(req.get("host") || "").toLowerCase()}::${req.originalUrl}`;
        const cachedSeo = seoHtmlCache.get(seoCacheKey);
        let customMetaTags = "";
        let seoBodySnapshot = "";
        if (cachedSeo && Date.now() < cachedSeo.expiry) {
          customMetaTags = cachedSeo.meta;
          seoBodySnapshot = cachedSeo.body;
        } else {
          const [metaRes, bodyRes] = await Promise.all([
            generateMetaTags(req.originalUrl, req),
            generateSeoBodySnapshot(req.originalUrl, req)
          ]);
          customMetaTags = metaRes;
          seoBodySnapshot = bodyRes;
          if (seoHtmlCache.size >= SEO_HTML_CACHE_MAX) {
            const oldestKey = seoHtmlCache.keys().next().value;
            if (oldestKey) seoHtmlCache.delete(oldestKey);
          }
          seoHtmlCache.set(seoCacheKey, {
            meta: customMetaTags,
            body: seoBodySnapshot,
            expiry: Date.now() + SEO_HTML_CACHE_TTL_MS,
          });
        }

        if (customMetaTags && customMetaTags.includes("<title>")) {
          template = template.replace(/<title>[\s\S]*?<\/title>/i, "");
        }

        let storeSlugForClient = (req as any).storeSlug || null;
        let isPortalForClient = (req as any).isPortal || false;
        if (!storeSlugForClient && !isPortalForClient) {
          const reqDomain = extractDomainFromRequest(req);
          if (reqDomain === "enrakipsiz.com") {
            isPortalForClient = true;
          } else if (reqDomain && !MAIN_DOMAINS.has(reqDomain)) {
            storeSlugForClient = await resolveStoreSlugForDomain(reqDomain);
          }
        }
        let clientSlugScript = "";
        if (isPortalForClient) {
          clientSlugScript = `<script>window.__CUSTOM_STORE_SLUG__ = "__portal__";</script>`;
        } else if (storeSlugForClient) {
          clientSlugScript = `<script>window.__CUSTOM_STORE_SLUG__ = "${storeSlugForClient}";</script>`;
        }

        const injection = `${clientSlugScript}${customMetaTags}`;
        template = template.replace("</head>", `${injection}</head>`);
        if (seoBodySnapshot) {
          template = template.replace('<div id="root"></div>', `<div id="root">${seoBodySnapshot}</div>`);
        }
        template = injectEnrakipsizGtm(template, req);
        
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        next(e);
      }
    });
  }

  // Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global Error Handler:", err);
    res.status(500).json({ error: "Internal Server Error", message: err.message });
  });

  console.log("Starting server listener...");
  const httpServer = http.createServer(app);
  attachPosBridgeWebSocket(httpServer);
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);

    const startBackgroundServices = async () => {
      try {
        if (viteReadyPromise) {
          await viteReadyPromise.catch(() => {});
        }
        await initDb();
        console.log("initDb finished.");
        // Run SystemGuard store category self-healing immediately after core DB tables exist
        try {
          const { runStartupSystemGuards } = await import("./src/services/backend/systemGuardService");
          await runStartupSystemGuards();
        } catch (err: any) {
          console.warn("[SYSTEM-GUARD] Failed to run startup guards:", err?.message || err);
        }
        console.log("Running self-healing module schemas sequentially in background...");
        try { await initProductSchema(); } catch (e) { console.error("Error in initProductSchema:", e); }
        try {
          const { ensureCoriaStoreSeed } = await import("./routes/coriaSeed");
          await ensureCoriaStoreSeed();
        } catch (e) { console.error("Error in ensureCoriaStoreSeed:", e); }
        try { await initPurchaseInvoiceSchema(); } catch (e) { console.error("Error in initPurchaseInvoiceSchema:", e); }
        try { await initCargoSchema(); } catch (e) { console.error("Error in initCargoSchema:", e); }
        try { await initRealEstateSchema(); } catch (e) { console.error("Error in initRealEstateSchema:", e); }
        try { await initDeveloperProjectsSchema(); } catch (e) { console.error("Error in initDeveloperProjectsSchema:", e); }
        try { await initFleetSchema(); } catch (e) { console.error("Error in initFleetSchema:", e); }
        try { await initTasksNotesSchema(); } catch (e) { console.error("Error in initTasksNotesSchema:", e); }
        try { await ensureEnrakipsizTables(); } catch (e) { console.error("Error in ensureEnrakipsizTables:", e); }
        console.log("Self-healing module schemas completed.");
        if (process.env.DISABLE_BACKGROUND_CRONS === "true") {
          console.log("[EGRESS-SHIELD] Background crons disabled via DISABLE_BACKGROUND_CRONS=true.");
        } else {
          startCronJobs();
          aiWorkerService.startWorker();

          // Initialize GİB / MySoft Background Sync Cron
          try {
            const { initGibSyncScheduler } = await import("./src/services/backend/gibSyncCron");
            initGibSyncScheduler();
          } catch (err: any) {
            console.warn("[GİB-CRON] Failed to start scheduler:", err?.message || err);
          }

          // Initialize Amazon PII Masking Cron (Data Protection Policy)
          try {
            const { initPiiMaskingScheduler } = await import("./src/services/backend/piiMaskingCron");
            initPiiMaskingScheduler();
          } catch (err: any) {
            console.warn("[PII-MASKING-CRON] Failed to start scheduler:", err?.message || err);
          }
        }
      } catch (err) {
        console.error("Error in background database initialization:", err);
      }
    };

    setTimeout(() => {
      startBackgroundServices();
    }, 500);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
