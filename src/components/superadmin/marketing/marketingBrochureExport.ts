import { SECTOR_CONFIGS } from './marketingSectorConfigs';
import { formatBrochureDisplayUrl } from './marketingCopyGenerator';
import type { BrochureRenderParams } from './marketingTypes';

// Helper for single-line clamped canvas text (guarantees zero horizontal overflow/overlap)
const drawClampedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) => {
  if (!text) return;
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(truncated + '...').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  ctx.fillText(truncated.trim() + '...', x, y);
};

// Helper for Canvas text wrapping with strict line count and width clamping
const wrapCanvasText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number => {
  const words = text.trim().split(/\s+/);
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      linesDrawn++;
      if (linesDrawn >= maxLines) {
        drawClampedText(ctx, `${line}...`, x, currentY, maxWidth);
        return currentY + lineHeight;
      }
      drawClampedText(ctx, line, x, currentY, maxWidth);
      line = words[n];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    drawClampedText(ctx, line, x, currentY, maxWidth);
    currentY += lineHeight;
  }
  return currentY;
};

const drawRoundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// High-Resolution 1080x1350 Executive Corporate Brochure PNG Generator (Aligned with lookprice.net theme, Zero Emojis, Zero Overlap)
export async function downloadMarketingBrochurePng(params: BrochureRenderParams): Promise<void> {
  const {
    selectedSector,
    businessName,
    customWebDemoUrl,
    customSectorDemoUrl,
    baseOrigin,
    includeCredentials,
    demoLoginEmail,
    demoLoginPass,
    senderName,
    senderPhone
  } = params;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cfg = SECTOR_CONFIGS[selectedSector];
  const cleanBiz = businessName.trim() || 'DEĞERLİ İŞLETMEMİZ';

  // 1. Deep Obsidian Slate Background (lookprice.net aesthetic)
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
  bgGrad.addColorStop(0, '#020617');
  bgGrad.addColorStop(0.5, '#0f172a');
  bgGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
  ctx.lineWidth = 1;
  for (let gx = 60; gx < 1080; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 1350);
    ctx.stroke();
  }
  for (let gy = 60; gy < 1350; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(1080, gy);
    ctx.stroke();
  }

  // Top Corporate Accent Bar
  const topBarGrad = ctx.createLinearGradient(0, 0, 1080, 0);
  topBarGrad.addColorStop(0, '#2563eb');
  topBarGrad.addColorStop(0.5, '#38bdf8');
  topBarGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(0, 0, 1080, 8);

  // 2. Top Header Bar — Two-column isolated layout (Left: Brand + Sector, Right: Target Company Box)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px Inter, system-ui, sans-serif';
  ctx.fillText('LOOKPRICE', 60, 52);
  const lpWidth = ctx.measureText('LOOKPRICE').width;

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 26px Inter, system-ui, sans-serif';
  ctx.fillText('.NET', 60 + lpWidth + 2, 52);

  // Sector sub-label placed cleanly on second line under LOOKPRICE.NET (max width 520px)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  drawClampedText(ctx, cfg.productBrand.toUpperCase(), 60, 76, 520);

  // Right-aligned target company reference inside a dedicated executive badge box (x: 600..1020)
  drawRoundRect(ctx, 600, 24, 420, 62, 10);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 11px Inter, system-ui, sans-serif';
  ctx.fillText('KURUMSAL SUNUM DOSYASI', 1002, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  drawClampedText(ctx, cleanBiz.toUpperCase(), 1002, 70, 384);
  ctx.textAlign = 'left';

  // Divider line under header
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 102);
  ctx.lineTo(1020, 102);
  ctx.stroke();

  // 3. Stage 1: Hero Hook ("Kurumsal Web Siteniz Hazır")
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  drawClampedText(ctx, cfg.heroKicker.toUpperCase(), 60, 132, 960);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 31px Inter, system-ui, sans-serif';
  const afterHeadlineY = wrapCanvasText(ctx, cfg.heroHeadline, 60, 168, 960, 38, 2);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 16.5px Inter, system-ui, sans-serif';
  wrapCanvasText(ctx, cfg.heroSubheadline, 60, afterHeadlineY + 4, 960, 24, 2);

  // 4. Stage 2: "Web Sitenizi Nasıl Kişiselleştirirsiniz?" 3-Column Strip (Fixed Y: 308..506)
  const custSectionY = 308;
  const custBoxH = 198;
  drawRoundRect(ctx, 60, custSectionY, 960, custBoxH, 14);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Section Header inside Customization Box
  ctx.fillStyle = '#60a5fa';
  ctx.font = '700 12.5px Inter, system-ui, sans-serif';
  drawClampedText(
    ctx,
    'KENDİ YÖNETİM PANELİNİZDEN DAKİKALAR İÇİNDE KİŞİSELLEŞTİRME ADIMLARI',
    84,
    custSectionY + 26,
    912
  );

  const colW = 296;
  cfg.customizationSteps.forEach((step, idx) => {
    const colX = 84 + idx * (colW + 14);
    const stepTop = custSectionY + 42;

    // Vertical divider between columns
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(colX - 8, stepTop);
      ctx.lineTo(colX - 8, custSectionY + custBoxH - 16);
      ctx.stroke();
    }

    // Step number badge next to title
    drawRoundRect(ctx, colX, stepTop, 32, 22, 6);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
    ctx.fill();
    ctx.fillStyle = '#60a5fa';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText(step.stepNumber, colX + 8, stepTop + 15);

    // Step title (2 lines max, beside/aligned with badge)
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, system-ui, sans-serif';
    wrapCanvasText(ctx, step.title, colX + 40, stepTop + 15, colW - 48, 19, 2);

    // Step desc (starts cleanly below the 2-line title zone)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 13px Inter, system-ui, sans-serif';
    wrapCanvasText(ctx, step.desc, colX, stepTop + 54, colW - 10, 18.5, 4);
  });

  // 5. Stage 3: The Big Picture Header ("Web Sitenizin Arkasındaki Bulut Gücü")
  const bigPicHeaderY = 534;
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 12.5px Inter, system-ui, sans-serif';
  drawClampedText(ctx, 'SADECE WEB SİTESİ DEĞİL — BÜYÜK RESMİ KEŞFEDİN', 60, bigPicHeaderY, 960);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 18.5px Inter, system-ui, sans-serif';
  wrapCanvasText(ctx, cfg.sweetenerLead, 60, bigPicHeaderY + 26, 960, 25, 2);

  // 6. 6 Value Pillar Cards (2 columns x 3 rows, Y: 614..1098)
  const gridStartY = 614;
  const cardW = 470;
  const cardH = 152;
  const gapX = 20;
  const gapY = 14;

  cfg.valuePillars.slice(0, 6).forEach((pillar, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 60 + col * (cardW + gapX);
    const cy = gridStartY + row * (cardH + gapY);

    drawRoundRect(ctx, cx, cy, cardW, cardH, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Left accent stripe
    drawRoundRect(ctx, cx, cy, 5, cardH, 3);
    ctx.fillStyle = '#2563eb';
    ctx.fill();

    // Number badge pill
    drawRoundRect(ctx, cx + 18, cy + 16, 30, 22, 5);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText(pillar.code, cx + 25, cy + 31);

    // Pillar Title (2 lines max, strictly bounded)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15.5px Inter, system-ui, sans-serif';
    wrapCanvasText(ctx, pillar.title, cx + 56, cy + 31, cardW - 72, 20, 2);

    // Pillar Description (starts at fixed offset cy + 74 so it never overlaps 2-line title)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 13.5px Inter, system-ui, sans-serif';
    wrapCanvasText(ctx, pillar.desc, cx + 18, cy + 74, cardW - 34, 19, 4);
  });

  // 7. Bottom Footer: Live Demo Links & Contact Credentials (Y: 1122..1302)
  const footerY = 1122;
  const footerH = 178;
  drawRoundRect(ctx, 60, footerY, 960, footerH, 14);
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const displayWebUrl = formatBrochureDisplayUrl(customWebDemoUrl);
  const displaySectorUrl = formatBrochureDisplayUrl(customSectorDemoUrl);
  const displayLoginUrl = formatBrochureDisplayUrl(`${baseOrigin}/login`);
  const leftFooterMaxW = 600;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  drawClampedText(
    ctx,
    'CANLI VİTRİN VE YÖNETİM PANELİ TEST BAĞLANTILARI',
    84,
    footerY + 30,
    leftFooterMaxW
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 14.5px Inter, system-ui, sans-serif';
  drawClampedText(ctx, `Kurumsal Web Vitrini:  ${displayWebUrl}`, 84, footerY + 58, leftFooterMaxW);
  drawClampedText(ctx, `${cfg.shortLabel} Vitrini:  ${displaySectorUrl}`, 84, footerY + 84, leftFooterMaxW);

  if (includeCredentials) {
    ctx.fillStyle = '#93c5fd';
    ctx.font = '500 13.5px Inter, system-ui, sans-serif';
    drawClampedText(ctx, `Yönetim Paneli Girişi: ${displayLoginUrl}`, 84, footerY + 116, leftFooterMaxW);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    drawClampedText(
      ctx,
      `Kullanıcı E-Posta: ${demoLoginEmail}   |   Şifre: ${demoLoginPass}`,
      84,
      footerY + 142,
      leftFooterMaxW
    );
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13.5px Inter, system-ui, sans-serif';
    wrapCanvasText(ctx, cfg.brochureTagline, 84, footerY + 118, leftFooterMaxW, 20, 2);
  }

  // Vertical separator between links and contact column
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(706, footerY + 22);
  ctx.lineTo(706, footerY + footerH - 22);
  ctx.stroke();

  // Right side contact box inside footer (strictly bounded to 272px width)
  const rightFooterMaxW = 272;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '700 11px Inter, system-ui, sans-serif';
  ctx.fillText('KURUMSAL İLETİŞİM', 996, footerY + 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15.5px Inter, system-ui, sans-serif';
  drawClampedText(ctx, senderName, 996, footerY + 74, rightFooterMaxW);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 18px Inter, system-ui, sans-serif';
  drawClampedText(ctx, senderPhone, 996, footerY + 106, rightFooterMaxW);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13.5px Inter, system-ui, sans-serif';
  drawClampedText(ctx, 'www.lookprice.net', 996, footerY + 138, rightFooterMaxW);
  ctx.textAlign = 'left';

  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  const safeName = (cleanBiz || cfg.key).toLowerCase().replace(/[^a-z0-9]/gi, '-');
  link.download = `lookprice-kurumsal-brosur-${safeName}.png`;
  link.href = dataUrl;
  link.click();
}

// A4 Executive Print Brochure (Zero external CDN, pure inline CSS, lookprice.net aesthetic, zero emojis, zero overlap)
export function printMarketingA4Brochure(params: BrochureRenderParams): void {
  const {
    selectedSector,
    businessName,
    customWebDemoUrl,
    customSectorDemoUrl,
    baseOrigin,
    includeCredentials,
    demoLoginEmail,
    demoLoginPass,
    senderName,
    senderPhone
  } = params;

  const cfg = SECTOR_CONFIGS[selectedSector];
  const cleanBiz = businessName.trim() || 'Değerli İşletmemiz';
  const displayWebUrl = formatBrochureDisplayUrl(customWebDemoUrl);
  const displaySectorUrl = formatBrochureDisplayUrl(customSectorDemoUrl);
  const displayLoginUrl = formatBrochureDisplayUrl(`${baseOrigin}/login`);
  const printWin = window.open('', '_blank', 'width=960,height=1080');
  if (!printWin) return;

  const custStepsHtml = cfg.customizationSteps
    .map(
      (step) => `
      <div class="cust-step">
        <div class="cust-num">${step.stepNumber}</div>
        <div class="cust-title">${step.title}</div>
        <div class="cust-desc">${step.desc}</div>
      </div>
    `
    )
    .join('');

  const pillarsHtml = cfg.valuePillars
    .slice(0, 6)
    .map(
      (p) => `
      <div class="pillar-card">
        <div class="pillar-top">
          <span class="pillar-code">${p.code}</span>
          <span class="pillar-title">${p.title}</span>
        </div>
        <div class="pillar-desc">${p.desc}</div>
      </div>
    `
    )
    .join('');

  const htmlContent = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>LookPrice Kurumsal Tanıtım Broşürü - ${cleanBiz}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #020617;
      color: #f8fafc;
      width: 210mm;
      height: 297mm;
      margin: 0 auto;
      padding: 12mm 14mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6mm;
      border-bottom: 1px solid #1e293b;
      padding-bottom: 3.5mm;
    }
    .brand-col {
      display: flex;
      flex-direction: column;
      gap: 1mm;
      max-width: 58%;
    }
    .brand {
      font-size: 16pt;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #ffffff;
      line-height: 1.1;
    }
    .brand span { color: #38bdf8; }
    .brand-sub {
      font-size: 8.2pt;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .target-badge {
      max-width: 40%;
      text-align: right;
      background: #0f172a;
      border: 1px solid #334155;
      padding: 2.2mm 3.5mm;
      border-radius: 6px;
      flex-shrink: 0;
    }
    .target-kicker {
      font-size: 6.8pt;
      font-weight: 700;
      color: #38bdf8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 0.8mm;
    }
    .target-name {
      font-size: 9pt;
      font-weight: 700;
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .hero-block {
      margin-top: 4mm;
    }
    .kicker {
      font-size: 8.5pt;
      font-weight: 700;
      color: #38bdf8;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-bottom: 2mm;
    }
    .headline {
      font-size: 17.5pt;
      font-weight: 800;
      line-height: 1.22;
      color: #ffffff;
      letter-spacing: -0.4px;
      margin-bottom: 2.2mm;
    }
    .subheadline {
      font-size: 9.5pt;
      line-height: 1.45;
      color: #94a3b8;
    }
    .cust-container {
      background: #0f172a;
      border: 1px solid #1d4ed8;
      border-radius: 8px;
      padding: 4.2mm;
      margin-top: 3.8mm;
    }
    .cust-header {
      font-size: 8pt;
      font-weight: 700;
      color: #60a5fa;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-bottom: 2.8mm;
    }
    .cust-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4mm;
    }
    .cust-step {
      border-left: 2px solid #2563eb;
      padding-left: 3mm;
    }
    .cust-num {
      font-size: 8pt;
      font-weight: 800;
      color: #38bdf8;
      margin-bottom: 1mm;
    }
    .cust-title {
      font-size: 9.2pt;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.25;
      margin-bottom: 1.2mm;
    }
    .cust-desc {
      font-size: 7.9pt;
      line-height: 1.38;
      color: #94a3b8;
    }
    .big-picture-header {
      margin-top: 4mm;
    }
    .big-picture-kicker {
      font-size: 8pt;
      font-weight: 700;
      color: #38bdf8;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 1mm;
    }
    .big-picture-lead {
      font-size: 9.8pt;
      font-weight: 600;
      color: #e2e8f0;
      line-height: 1.38;
    }
    .pillars-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 3.2mm;
      margin-top: 3.2mm;
    }
    .pillar-card {
      background: #0f172a;
      border: 1px solid #1e293b;
      border-left: 3px solid #2563eb;
      border-radius: 6px;
      padding: 3.2mm 3.8mm;
    }
    .pillar-top {
      display: flex;
      align-items: baseline;
      gap: 6px;
      margin-bottom: 1.2mm;
    }
    .pillar-code {
      font-size: 8.5pt;
      font-weight: 800;
      color: #38bdf8;
      flex-shrink: 0;
    }
    .pillar-title {
      font-size: 9.5pt;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.25;
    }
    .pillar-desc {
      font-size: 8pt;
      line-height: 1.4;
      color: #94a3b8;
    }
    .footer-box {
      background: #090d16;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 3.8mm 4.8mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 5mm;
      margin-top: 3.5mm;
    }
    .footer-links {
      display: flex;
      flex-direction: column;
      gap: 1.2mm;
      max-width: 65%;
      overflow: hidden;
    }
    .footer-label {
      font-size: 7.5pt;
      font-weight: 700;
      color: #38bdf8;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }
    .footer-url {
      font-size: 8.5pt;
      font-weight: 600;
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .footer-cred {
      font-size: 7.8pt;
      color: #93c5fd;
      margin-top: 0.8mm;
      line-height: 1.35;
    }
    .footer-contact {
      text-align: right;
      border-left: 1px solid #1e293b;
      padding-left: 4.5mm;
      flex-shrink: 0;
      max-width: 33%;
    }
    .footer-sender {
      font-size: 9pt;
      font-weight: 700;
      color: #ffffff;
    }
    .footer-phone {
      font-size: 10.5pt;
      font-weight: 800;
      color: #38bdf8;
      margin-top: 1mm;
    }
    .footer-domain {
      font-size: 7.8pt;
      color: #94a3b8;
      margin-top: 1mm;
    }
  </style>
</head>
<body>
  <div>
    <div class="top-bar">
      <div class="brand-col">
        <div class="brand">LOOKPRICE<span>.NET</span></div>
        <div class="brand-sub">${cfg.productBrand}</div>
      </div>
      <div class="target-badge">
        <div class="target-kicker">KURUMSAL SUNUM DOSYASI</div>
        <div class="target-name">${cleanBiz}</div>
      </div>
    </div>

    <div class="hero-block">
      <div class="kicker">${cfg.heroKicker}</div>
      <div class="headline">${cfg.heroHeadline}</div>
      <div class="subheadline">${cfg.heroSubheadline}</div>
    </div>

    <div class="cust-container">
      <div class="cust-header">1. Aşama: Hazır Web Sitenizi Kendi Panelinizden Nasıl Kişiselleştirirsiniz?</div>
      <div class="cust-grid">
        ${custStepsHtml}
      </div>
    </div>

    <div class="big-picture-header">
      <div class="big-picture-kicker">2. Aşama: Büyük Resim &amp; Çok Şubeli Bulut Yönetim Gücü</div>
      <div class="big-picture-lead">${cfg.sweetenerLead}</div>
    </div>

    <div class="pillars-grid">
      ${pillarsHtml}
    </div>
  </div>

  <div class="footer-box">
    <div class="footer-links">
      <div class="footer-label">Canlı Kurumsal Web &amp; Sektörel Vitrin Bağlantıları</div>
      <div class="footer-url">Kurumsal Web Vitrini: ${displayWebUrl}</div>
      <div class="footer-url">${cfg.shortLabel} Vitrini: ${displaySectorUrl}</div>
      ${
        includeCredentials
          ? `<div class="footer-cred">Yönetim Paneli Girişi (${displayLoginUrl})<br/>Kullanıcı E-Posta: <strong>${demoLoginEmail}</strong> &nbsp;|&nbsp; Şifre: <strong>${demoLoginPass}</strong></div>`
          : `<div class="footer-cred">${cfg.brochureTagline}</div>`
      }
    </div>
    <div class="footer-contact">
      <div class="footer-sender">${senderName}</div>
      <div class="footer-phone">${senderPhone}</div>
      <div class="footer-domain">www.lookprice.net</div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

  printWin.document.open();
  printWin.document.write(htmlContent);
  printWin.document.close();
}
