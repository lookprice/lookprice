import { FixturePhotoItem } from "@/types";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export const FIXTURE_ROOM_CATEGORIES = [
  "Salon",
  "Mutfak",
  "Yatak Odası",
  "Banyo",
  "Balkon / Genel",
] as const;

export type FixtureRoomCategory = (typeof FIXTURE_ROOM_CATEGORIES)[number];

export const PRESET_FIXTURE_NAMES = [
  "Salon - Klima",
  "Salon - Koltuk Takımı",
  "Salon - Akıllı TV & Ünite",
  "Salon - Yemek Masası & Sandalye",
  "Salon - Halı & Perdeler",
  "Mutfak - Buzdolabı",
  "Mutfak - Bulaşık Makinesi",
  "Mutfak - Ankastre Fırın & Ocak",
  "Mutfak - Davlumbaz",
  "Mutfak - Mikrodalga / Küçük Ev Aleti",
  "Yatak Odası - Çift Kişilik Baza & Başlık",
  "Yatak Odası - Gardırop",
  "Yatak Odası - Klima",
  "Yatak Odası - Komodin & Şifonyer",
  "Banyo - Çamaşır Makinesi",
  "Banyo - Termosifon / Şofben",
  "Balkon / Teras - Masa & Sandalye Seti",
  "Genel - Elektrik & Su Sayacı",
  "Genel - Giriş Çelik Kapı & Anahtarlar",
];

export const FIXTURE_CONDITIONS = [
  "Sağlam / Çalışır",
  "Yeni / Sıfır",
  "Az Kullanılmış",
  "Mevcut Çizik / Notlu",
];

// Normalize base fixture name (strip trailing "(#1)" etc. for grouping)
export function getBaseFixtureName(name: string): string {
  const base = (name || "").replace(/\s*\(#\d+\)\s*$/, "").trim();
  if (base === "Genel - Elektrik & Su Sayacı Başlangıç Endeksi") {
    return "Genel - Elektrik & Su Sayacı";
  }
  return base;
}

export function getFixtureRoomCategory(fullName: string): FixtureRoomCategory {
  const normalized = getBaseFixtureName(fullName).toLowerCase();
  if (normalized.startsWith("salon")) return "Salon";
  if (normalized.startsWith("mutfak")) return "Mutfak";
  if (
    normalized.startsWith("yatak odası") ||
    normalized.startsWith("yatak odasi") ||
    normalized.startsWith("çocuk odası")
  ) {
    return "Yatak Odası";
  }
  if (
    normalized.startsWith("banyo") ||
    normalized.startsWith("wc") ||
    normalized.startsWith("tuvalet")
  ) {
    return "Banyo";
  }
  return "Balkon / Genel";
}

export function getShortFixtureLabel(fullName: string): string {
  const base = getBaseFixtureName(fullName);
  const dashIndex = base.indexOf(" - ");
  if (dashIndex !== -1) {
    return base.slice(dashIndex + 3).trim();
  }
  return base;
}

// Canvas-based Timestamp Burn-in Engine
export async function stampImageWithDateAndMetadata(
  dataUrl: string,
  itemName: string,
  propertyRef: string,
  itemCondition?: string
): Promise<{ stampedDataUrl: string; timestampStr: string; isoDate: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context is not available"));
          return;
        }

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        canvas.width = width;
        canvas.height = height;

        // Draw original photo
        ctx.drawImage(img, 0, 0, width, height);

        // Generate current timestamp
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        const day = pad(now.getDate());
        const month = pad(now.getMonth() + 1);
        const year = now.getFullYear();
        const hours = pad(now.getHours());
        const minutes = pad(now.getMinutes());
        const seconds = pad(now.getSeconds());

        const dateStr = `${day}.${month}.${year}`;
        const timeStr = `${hours}:${minutes}:${seconds}`;
        const timestampStr = `${dateStr} ${timeStr}`;
        const isoDate = now.toISOString();

        // Calculate dynamic banner height based on image size
        const bannerHeight = Math.max(54, Math.floor(height * 0.085));
        const bannerY = height - bannerHeight;

        // Draw semi-transparent dark background banner
        ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
        ctx.fillRect(0, bannerY, width, bannerHeight);

        // Top accent line
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(0, bannerY, width, Math.max(3, Math.floor(bannerHeight * 0.05)));

        // Text styling
        const primaryFontSize = Math.max(14, Math.floor(bannerHeight * 0.28));
        const secondaryFontSize = Math.max(11, Math.floor(bannerHeight * 0.22));

        // Left Side: Item Name and Ref Code ONLY
        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${primaryFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";

        const textLeftMargin = Math.max(16, Math.floor(width * 0.02));
        const line1Y = bannerY + bannerHeight * 0.38;
        const line2Y = bannerY + bannerHeight * 0.72;

        const cleanItemName = (itemName || "Eşya").toUpperCase();
        const condSuffix = itemCondition ? ` • ${itemCondition.toUpperCase()}` : "";
        ctx.fillText(`${cleanItemName}${condSuffix}`, textLeftMargin, line1Y);

        ctx.fillStyle = "#cbd5e1";
        ctx.font = `600 ${secondaryFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(`REF: ${propertyRef || "LP-PORTFOY"}`, textLeftMargin, line2Y);

        // Right Side: Date/Time and ONLY "hukuki delil"
        const textRightMargin = width - Math.max(16, Math.floor(width * 0.02));
        ctx.textAlign = "right";

        ctx.fillStyle = "#38bdf8";
        ctx.font = `bold ${primaryFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace`;
        ctx.fillText(`${dateStr} ${timeStr}`, textRightMargin, line1Y);

        ctx.fillStyle = "#fbbf24";
        ctx.font = `bold ${secondaryFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(`hukuki delil`, textRightMargin, line2Y);

        const stampedDataUrl = canvas.toDataURL("image/jpeg", 0.88);
        resolve({ stampedDataUrl, timestampStr, isoDate });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (e) => reject(new Error("Image failed to load for stamping: " + e));
    img.src = dataUrl;
  });
}

// Group fixture photos by base item name for compact row-by-row table rendering
export function groupFixturesByItem(photos: FixturePhotoItem[]) {
  const map = new Map<
    string,
    { name: string; condition: string; latestTimestamp: string; photos: FixturePhotoItem[] }
  >();
  photos.forEach((p) => {
    const baseName = getBaseFixtureName(p.name || "Eşya");
    const existing = map.get(baseName);
    if (existing) {
      existing.photos.push(p);
      if (p.condition && !existing.condition) existing.condition = p.condition;
    } else {
      map.set(baseName, {
        name: baseName,
        condition: p.condition || "Sağlam / Çalışır",
        latestTimestamp: p.timestamp_str || "",
        photos: [p],
      });
    }
  });
  return Array.from(map.values());
}

// Build compact row-by-row A4 HTML for PDF / Print / Contract Annex
export function buildCompactFixtureReportHtml(
  propertyRef: string,
  photos: FixturePhotoItem[],
  approvalStatus?: string,
  approvalBy?: string,
  approvalDate?: string
): string {
  const nowStr = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const grouped = groupFixturesByItem(photos);

  const rowsHtml = grouped
    .map(
      (group, idx) => `
      <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
        <td style="padding: 6px 8px; font-weight: 800; color: #0f172a; font-size: 11px; text-align: center; width: 36px;">
          ${idx + 1}
        </td>
        <td style="padding: 6px 8px; font-weight: 800; color: #0f172a; font-size: 11px;">
          ${group.name}
          <div style="font-size: 9px; font-weight: 600; color: #475569; margin-top: 2px;">
            ${group.photos.length} Adet Mühürlü Fotoğraf
          </div>
        </td>
        <td style="padding: 6px 8px; font-weight: 700; color: #0369a1; font-size: 10px; width: 120px;">
          ${group.condition || "Sağlam / Çalışır"}
        </td>
        <td style="padding: 6px 8px; font-family: monospace; font-weight: 700; color: #334155; font-size: 10px; width: 115px;">
          ${group.latestTimestamp}
        </td>
        <td style="padding: 5px 8px;">
          <div style="display: flex; flex-wrap: wrap; gap: 4px; align-items: center;">
            ${group.photos
              .map(
                (ph) => `
              <img 
                src="${ph.url}" 
                alt="${ph.name}" 
                style="width: 64px; height: 46px; object-fit: cover; border-radius: 4px; border: 1px solid #94a3b8; background: #0f172a;" 
              />
            `
              )
              .join("")}
          </div>
        </td>
      </tr>
    `
    )
    .join("");

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #ffffff; color: #0f172a; padding: 16px; line-height: 1.4;">
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end;">
        <div>
          <h1 style="font-size: 15px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.02em;">
            EŞYALI KİRALIK MÜLK EŞYA & DEMİRBAŞ TESLİM LİSTESİ
          </h1>
          <div style="font-size: 11px; color: #334155; margin-top: 2px; font-weight: 700;">
            Ref: <strong>${propertyRef}</strong>
          </div>
        </div>
        <div style="text-align: right; font-size: 10px; color: #334155; font-weight: 700;">
          Tarih: <strong>${nowStr}</strong><br/>
          Toplam Kalem: <strong>${grouped.length} Eşya (${photos.length} Fotoğraf)</strong>
        </div>
      </div>

      <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #0f172a; margin-bottom: 12px;">
        <thead>
          <tr style="background-color: #f1f5f9; border-bottom: 1.5px solid #0f172a;">
            <th style="padding: 6px 8px; font-size: 10px; font-weight: 900; color: #0f172a; text-align: center; text-transform: uppercase;">No</th>
            <th style="padding: 6px 8px; font-size: 10px; font-weight: 900; color: #0f172a; text-align: left; text-transform: uppercase;">Eşya / Demirbaş Adı</th>
            <th style="padding: 6px 8px; font-size: 10px; font-weight: 900; color: #0f172a; text-align: left; text-transform: uppercase;">Nitelik / Durum</th>
            <th style="padding: 6px 8px; font-size: 10px; font-weight: 900; color: #0f172a; text-align: left; text-transform: uppercase;">Mühür Zamanı</th>
            <th style="padding: 6px 8px; font-size: 10px; font-weight: 900; color: #0f172a; text-align: left; text-transform: uppercase;">Hukuki Delil Fotoğrafları</th>
          </tr>
        </thead>
        <tbody>
          ${
            rowsHtml ||
            `<tr><td colspan="5" style="padding: 16px; text-align: center; color: #64748b; font-size: 11px;">Kayıtlı eşya fotoğrafı bulunmamaktadır.</td></tr>`
          }
        </tbody>
      </table>

      <div style="background-color: #f8fafc; border: 1px solid #94a3b8; border-radius: 6px; padding: 8px 10px; margin-bottom: 12px; font-size: 10px; color: #0f172a;">
        <strong>KİRACI TESLİM & TAHLİYE DEPOZİTO GÜVENCE ŞARTI:</strong>
        <em>"Mülk'ü kiralarken içerisinde bulunan Eşya / demirbaşları inceledim, gördüm. Eşyalara ait resimleri de inceledim, gördüm. Onaylıyorum, kabulümdür."</em>
        Tahliye esnasında mülkteki eşyalar işbu zaman damgalı fotoğraflar ve durum listesi ile birebir karşılaştırılır; olağan kullanım dışı hasar veya eksiklik olması halinde onarım/ikame bedeli depozitodan mahsup edilir.
      </div>

      ${
        approvalStatus === "approved"
          ? `<div style="background-color: #ecfdf5; border: 1.5px solid #059669; border-radius: 6px; padding: 6px 10px; margin-bottom: 12px; font-size: 10px; color: #065f46; font-weight: 800;">
              ✔ DİJİTAL ONAYLI: Bu eşya listesi ve fotoğrafları ${approvalBy || "Kiracı"} tarafından ${approvalDate || nowStr} tarihinde incelenerek onaylanmıştır.
            </div>`
          : ""
      }

      <div style="display: flex; justify-content: space-between; gap: 24px; page-break-inside: avoid; margin-top: 10px;">
        <div style="flex: 1; border: 1px solid #94a3b8; border-radius: 6px; padding: 8px; text-align: center; min-height: 68px;">
          <strong style="font-size: 10px; color: #0f172a;">KİRAYA VEREN / YETKİLİ ARACI</strong>
          <div style="font-size: 9px; color: #64748b; margin-top: 26px;">İmza / Kaşe</div>
        </div>
        <div style="flex: 1; border: 1px solid #94a3b8; border-radius: 6px; padding: 8px; text-align: center; min-height: 68px;">
          <strong style="font-size: 10px; color: #0f172a;">KİRACI / TESLİM ALAN</strong>
          <div style="font-size: 9px; color: #64748b; margin-top: 26px;">${
            approvalStatus === "approved" ? `Dijital Onaylı: ${approvalBy || ""}` : "İmza / Tarih"
          }</div>
        </div>
      </div>
    </div>
  `;
}

export function printFixtureInspectionReport(
  propertyRef: string,
  photos: FixturePhotoItem[],
  approvalStatus?: string,
  approvalBy?: string,
  approvalDate?: string
): void {
  const iframe = document.createElement("iframe");
  iframe.style.position = "absolute";
  iframe.style.width = "0px";
  iframe.style.height = "0px";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    const reportBody = buildCompactFixtureReportHtml(
      propertyRef,
      photos,
      approvalStatus,
      approvalBy,
      approvalDate
    );
    doc.write(`
      <html>
        <head>
          <title>Eşya Tespit Tutanağı - ${propertyRef}</title>
          <style>
            body { font-family: sans-serif; background: white; margin: 12mm; color: #0f172a; }
            @media print {
              body { margin: 8mm; }
            }
          </style>
        </head>
        <body>${reportBody}</body>
      </html>
    `);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1500);
    }, 400);
  }
}

export async function downloadFixturePdfReport(
  propertyRef: string,
  photos: FixturePhotoItem[],
  approvalStatus?: string,
  approvalBy?: string,
  approvalDate?: string
): Promise<boolean> {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.style.top = "0";
  container.style.width = "794px";
  container.style.background = "#ffffff";
  container.innerHTML = buildCompactFixtureReportHtml(
    propertyRef,
    photos,
    approvalStatus,
    approvalBy,
    approvalDate
  );
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });
    const imgData = canvas.toDataURL("image/jpeg", 0.92);
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgProps = pdf.getImageProperties(imgData);
    const renderedHeight = (imgProps.height * pdfWidth) / imgProps.width;

    let heightLeft = renderedHeight;
    let position = 0;

    pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, renderedHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 5) {
      position = heightLeft - renderedHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, renderedHeight);
      heightLeft -= pdfHeight;
    }

    pdf.save(`Esya-Teslim-Tutanagi-${propertyRef}.pdf`);
    return true;
  } catch (err) {
    console.error("PDF generation failed, falling back to print:", err);
    printFixtureInspectionReport(propertyRef, photos, approvalStatus, approvalBy, approvalDate);
    return false;
  } finally {
    document.body.removeChild(container);
  }
}
