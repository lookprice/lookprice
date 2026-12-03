import { pool } from "../../../models/db";

export type HorecaStation = "kitchen" | "bar" | "both" | "none";
export type StationKey = "kitchen" | "bar";
export type PrinterConnectionType = "usb" | "lan";
export type TicketType = "NEW_ORDER" | "ADDITION" | "CANCELLATION" | "BILL" | "TEST";
export type OrderSourceType = "pos" | "waiter" | "qr_menu" | "test";

export interface StationPrinterConfig {
  enabled: boolean;
  label: string;
  connectionType: PrinterConnectionType;
  usbPrinterName: string;
  ip: string;
  port: number;
  paperWidthMm: 80 | 58;
  copies: 1 | 2;
  cutPaper: boolean;
  buzzer: boolean;
}

export interface HorecaPrinterSystemConfig {
  enabled: boolean;
  auto_print_qr_orders: boolean;
  print_delta_only: boolean;
  print_cancel_slips: boolean;
  bill_printer_station: "bar" | "kitchen" | "browser";
  default_unmapped_station: "auto" | "kitchen" | "bar";
  printers: {
    kitchen: StationPrinterConfig;
    bar: StationPrinterConfig;
  };
  category_stations: Record<string, HorecaStation>;
  product_stations: Record<string, HorecaStation>;
}

export interface HorecaTicketItem {
  productId?: number | null;
  name: string;
  quantity: number;
  unitPrice?: number;
  note?: string;
  category?: string;
}

export interface BridgeDispatchPayload {
  jobId: number;
  station: StationKey;
  printerLabel: string;
  connectionType: PrinterConnectionType;
  usbPrinterName: string;
  ip: string;
  port: number;
  paperWidthMm: 80 | 58;
  copies: number;
  escposBase64: string;
  previewText: string;
  ticketType: TicketType;
  tableLabel: string;
}

export type BridgeCommandDispatcherFn = (
  storeId: number,
  command: string,
  payload: Record<string, any>
) => Promise<{ commandId: number; delivered: boolean; transport: string }>;

let bridgeCommandDispatcher: BridgeCommandDispatcherFn | null = null;

export function registerBridgeCommandDispatcher(fn: BridgeCommandDispatcherFn) {
  bridgeCommandDispatcher = fn;
}

export const DEFAULT_HORECA_PRINTER_CONFIG: HorecaPrinterSystemConfig = {
  enabled: false,
  auto_print_qr_orders: true,
  print_delta_only: true,
  print_cancel_slips: true,
  bill_printer_station: "bar",
  default_unmapped_station: "auto",
  printers: {
    kitchen: {
      enabled: true,
      label: "MUTFAK",
      connectionType: "usb",
      usbPrinterName: "MUTFAK",
      ip: "192.168.1.201",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: true,
    },
    bar: {
      enabled: true,
      label: "BAR",
      connectionType: "usb",
      usbPrinterName: "BAR",
      ip: "192.168.1.202",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: false,
    },
  },
  category_stations: {},
  product_stations: {},
};

export function normalizeHorecaPrinterConfig(raw: any): HorecaPrinterSystemConfig {
  const src = raw && typeof raw === "object" ? raw : {};
  const rawPrinters = src.printers && typeof src.printers === "object" ? src.printers : {};
  const normalizeStation = (
    input: any,
    fallback: StationPrinterConfig
  ): StationPrinterConfig => {
    const p = input && typeof input === "object" ? input : {};
    return {
      enabled: p.enabled !== undefined ? Boolean(p.enabled) : fallback.enabled,
      label: String(p.label || fallback.label).trim().slice(0, 24) || fallback.label,
      connectionType: p.connectionType === "lan" ? "lan" : "usb",
      usbPrinterName: String(p.usbPrinterName ?? fallback.usbPrinterName).trim().slice(0, 120),
      ip: String(p.ip ?? fallback.ip).trim().slice(0, 64),
      port: Math.min(65535, Math.max(1, Number(p.port) || 9100)),
      paperWidthMm: Number(p.paperWidthMm) === 58 ? 58 : 80,
      copies: Number(p.copies) === 2 ? 2 : 1,
      cutPaper: p.cutPaper !== undefined ? Boolean(p.cutPaper) : fallback.cutPaper,
      buzzer: p.buzzer !== undefined ? Boolean(p.buzzer) : fallback.buzzer,
    };
  };

  const billStation =
    src.bill_printer_station === "kitchen" || src.bill_printer_station === "browser"
      ? src.bill_printer_station
      : "bar";
  const defaultUnmapped =
    src.default_unmapped_station === "kitchen" || src.default_unmapped_station === "bar"
      ? src.default_unmapped_station
      : "auto";

  return {
    enabled: Boolean(src.enabled),
    auto_print_qr_orders: src.auto_print_qr_orders !== false,
    print_delta_only: src.print_delta_only !== false,
    print_cancel_slips: src.print_cancel_slips !== false,
    bill_printer_station: billStation,
    default_unmapped_station: defaultUnmapped,
    printers: {
      kitchen: normalizeStation(rawPrinters.kitchen, DEFAULT_HORECA_PRINTER_CONFIG.printers.kitchen),
      bar: normalizeStation(rawPrinters.bar, DEFAULT_HORECA_PRINTER_CONFIG.printers.bar),
    },
    category_stations:
      src.category_stations && typeof src.category_stations === "object"
        ? { ...src.category_stations }
        : {},
    product_stations:
      src.product_stations && typeof src.product_stations === "object"
        ? { ...src.product_stations }
        : {},
  };
}

export function isStoreHoreca(storeRow: any): boolean {
  if (!storeRow) return false;
  const st = String(storeRow.store_type || "").toLowerCase();
  const sector = String(storeRow.page_layout_settings?.sector || "").toLowerCase();
  return (
    st === "cafe_restaurant" ||
    st === "horeca" ||
    st === "horecalp" ||
    sector === "cafe_restaurant" ||
    sector === "horeca" ||
    Boolean(storeRow.hotel_module_enabled)
  );
}

let tableEnsured = false;

export async function ensureHorecaPrintJobsTable(): Promise<void> {
  if (tableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS horeca_print_jobs (
      id SERIAL PRIMARY KEY,
      store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      sale_id INTEGER,
      table_label VARCHAR(120) DEFAULT '',
      source VARCHAR(32) DEFAULT 'pos',
      ticket_type VARCHAR(32) DEFAULT 'NEW_ORDER',
      station VARCHAR(16) NOT NULL,
      printer_label VARCHAR(64) DEFAULT '',
      connection_type VARCHAR(16) DEFAULT 'usb',
      target_printer VARCHAR(120) DEFAULT '',
      items_json JSONB DEFAULT '[]'::jsonb,
      escpos_base64 TEXT NOT NULL,
      preview_text TEXT DEFAULT '',
      status VARCHAR(32) DEFAULT 'pending',
      error_message TEXT,
      command_id INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query(
    `CREATE INDEX IF NOT EXISTS idx_horeca_print_jobs_store_created ON horeca_print_jobs (store_id, created_at DESC)`
  );
  await pool.query(
    `CREATE INDEX IF NOT EXISTS idx_horeca_print_jobs_command_id ON horeca_print_jobs (command_id)`
  );
  tableEnsured = true;
}

// ============================================================================
// SMART TURKISH CATEGORY / PRODUCT -> STATION CLASSIFIER
// ============================================================================

const BAR_KEYWORDS = [
  "içecek",
  "icecek",
  "drink",
  "beverage",
  "bar",
  "alkol",
  "kokteyl",
  "cocktail",
  "bira",
  "beer",
  "şarap",
  "sarap",
  "wine",
  "rakı",
  "raki",
  "viski",
  "whisky",
  "whiskey",
  "vodka",
  "votka",
  "gin",
  "cin",
  "tekila",
  "tequila",
  "likör",
  "likor",
  "shot",
  "kahve",
  "coffee",
  "çay",
  "cay",
  "tea",
  "espresso",
  "latte",
  "cappuccino",
  "americano",
  "mocha",
  "macchiato",
  "frappe",
  "milkshake",
  "smoothie",
  "limonata",
  "lemonade",
  "meşrubat",
  "mesrubat",
  "kola",
  "cola",
  "fanta",
  "sprite",
  "gazoz",
  "soda",
  "maden suyu",
  "su ",
  " su",
  "ayran",
  "şalgam",
  "salgam",
  "meyve suyu",
  "juice",
  "red bull",
  "enerji",
  "ice tea",
  "fuse tea",
  "soğuk içecek",
  "soguk icecek",
  "sıcak içecek",
  "sicak icecek",
  "nargile",
  "shisha",
  "frozen",
  "mocktail",
  "mojito",
];

export function guessStationForCategoryOrName(category?: string, productName?: string): StationKey {
  const haystack = ` ${String(category || "").toLowerCase()} ${String(productName || "").toLowerCase()} `;
  for (const kw of BAR_KEYWORDS) {
    if (haystack.includes(kw)) {
      return "bar";
    }
  }
  // Exact single-word match for "su" / "water"
  if (/\b(su|water|çay|cay|kola|soda|bira|şarap|rakı|viski|kahve)\b/i.test(haystack)) {
    return "bar";
  }
  return "kitchen";
}

export function resolveItemStations(
  item: HorecaTicketItem,
  config: HorecaPrinterSystemConfig
): StationKey[] {
  let mapped: HorecaStation | undefined;

  if (item.productId && config.product_stations[String(item.productId)]) {
    mapped = config.product_stations[String(item.productId)];
  }
  if (!mapped && item.category) {
    const exactKey = item.category.trim();
    const lowerKey = exactKey.toLowerCase();
    mapped =
      config.category_stations[exactKey] ||
      Object.entries(config.category_stations).find(
        ([k]) => k.trim().toLowerCase() === lowerKey
      )?.[1];
  }

  if (!mapped) {
    if (config.default_unmapped_station === "kitchen") mapped = "kitchen";
    else if (config.default_unmapped_station === "bar") mapped = "bar";
    else mapped = guessStationForCategoryOrName(item.category, item.name);
  }

  if (mapped === "none") return [];
  if (mapped === "both") return ["kitchen", "bar"];
  return [mapped];
}

// ============================================================================
// ESC/POS TURKISH (CP857) BINARY TICKET GENERATOR
// ============================================================================

const CP857_MAP: Record<string, number> = {
  "Ç": 0x80,
  "ü": 0x81,
  "é": 0x82,
  "â": 0x83,
  "ä": 0x84,
  "à": 0x85,
  "ç": 0x87,
  "ê": 0x88,
  "ë": 0x89,
  "è": 0x8a,
  "ï": 0x8b,
  "î": 0x8c,
  "ı": 0x8d,
  "Ä": 0x8e,
  "É": 0x90,
  "ö": 0x94,
  "ò": 0x95,
  "û": 0x96,
  "ù": 0x97,
  "İ": 0x98,
  "Ö": 0x99,
  "Ü": 0x9a,
  "Ğ": 0xa6,
  "ğ": 0xa7,
  "Ş": 0x9e,
  "ş": 0x9f,
};

function encodeCp857(text: string): Buffer {
  const normalized = text
    .replace(/₺/g, "TL")
    .replace(/€/g, "EUR")
    .replace(/£/g, "GBP")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
  const bytes: number[] = [];
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const code = ch.charCodeAt(0);
    if (code >= 0x20 && code <= 0x7e) {
      bytes.push(code);
    } else if (code === 0x0a || code === 0x0d || code === 0x09) {
      bytes.push(code);
    } else if (CP857_MAP[ch] !== undefined) {
      bytes.push(CP857_MAP[ch]);
    } else {
      bytes.push(0x3f); // '?'
    }
  }
  return Buffer.from(bytes);
}

function wrapText(text: string, maxCols: number): string[] {
  const words = String(text || "").trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxCols) {
      current += " " + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function padTwoColumns(left: string, right: string, cols: number): string {
  const cleanLeft = String(left || "");
  const cleanRight = String(right || "");
  const gap = Math.max(1, cols - cleanLeft.length - cleanRight.length);
  if (cleanLeft.length + cleanRight.length + 1 > cols) {
    const trimmedLeft = cleanLeft.slice(0, Math.max(4, cols - cleanRight.length - 1));
    return trimmedLeft + " " + cleanRight;
  }
  return cleanLeft + " ".repeat(gap) + cleanRight;
}

function formatDateTimeTR(date = new Date()): string {
  try {
    return date.toLocaleString("tr-TR", {
      timeZone: "Europe/Istanbul",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}

export interface BuildTicketOptions {
  storeName: string;
  storePhone?: string;
  stationLabel: string;
  ticketType: TicketType;
  tableLabel: string;
  saleId?: number | null;
  source?: OrderSourceType;
  waiterName?: string;
  orderNote?: string;
  items: HorecaTicketItem[];
  totalAmount?: number;
  currency?: string;
  paymentMethod?: string;
  paperWidthMm: 80 | 58;
  cutPaper?: boolean;
  buzzer?: boolean;
  copies?: number;
}

export function buildEscPosTicket(opts: BuildTicketOptions): {
  escposBase64: string;
  previewText: string;
} {
  const cols = opts.paperWidthMm === 58 ? 32 : 42;
  const divider = "-".repeat(cols);
  const thickDivider = "=".repeat(cols);

  const chunks: Buffer[] = [];
  const previewLines: string[] = [];

  const ESC_INIT = Buffer.from([0x1b, 0x40]);
  const ESC_CP857 = Buffer.from([0x1b, 0x74, 0x12]); // PC857 Turkish
  const ALIGN_LEFT = Buffer.from([0x1b, 0x61, 0x00]);
  const ALIGN_CENTER = Buffer.from([0x1b, 0x61, 0x01]);
  const BOLD_ON = Buffer.from([0x1b, 0x45, 0x01]);
  const BOLD_OFF = Buffer.from([0x1b, 0x45, 0x00]);
  const SIZE_NORMAL = Buffer.from([0x1d, 0x21, 0x00]);
  const SIZE_DOUBLE_H = Buffer.from([0x1d, 0x21, 0x01]);
  const SIZE_DOUBLE_WH = Buffer.from([0x1d, 0x21, 0x11]);
  const INVERT_ON = Buffer.from([0x1d, 0x42, 0x01]);
  const INVERT_OFF = Buffer.from([0x1d, 0x42, 0x00]);
  const FEED_LINES = Buffer.from([0x1b, 0x64, 0x04]);
  const CUT_PARTIAL = Buffer.from([0x1d, 0x56, 0x42, 0x00]);
  const BUZZER_BEEP = Buffer.from([0x1b, 0x42, 0x02, 0x02]);

  const pushLine = (text = "", optsLine?: { previewOnly?: boolean }) => {
    previewLines.push(text);
    if (!optsLine?.previewOnly) {
      chunks.push(encodeCp857(text + "\n"));
    }
  };

  const buildSingleCopy = () => {
    chunks.push(ESC_INIT, ESC_CP857);
    if (opts.buzzer) {
      chunks.push(BUZZER_BEEP);
    }

    // Header banner
    chunks.push(ALIGN_CENTER, BOLD_ON);
    if (opts.ticketType === "CANCELLATION") {
      chunks.push(INVERT_ON, SIZE_DOUBLE_WH);
      pushLine("  IPTAL FISI  ");
      chunks.push(INVERT_OFF, SIZE_DOUBLE_H);
      pushLine(`${opts.stationLabel.toUpperCase()} - IPTAL`);
    } else if (opts.ticketType === "ADDITION") {
      chunks.push(INVERT_ON, SIZE_DOUBLE_WH);
      pushLine(" ILAVE SIPARIS ");
      chunks.push(INVERT_OFF, SIZE_DOUBLE_H);
      pushLine(opts.stationLabel.toUpperCase());
    } else if (opts.ticketType === "BILL") {
      chunks.push(SIZE_DOUBLE_H);
      pushLine((opts.storeName || "ADISYON").toUpperCase().slice(0, cols));
      chunks.push(SIZE_NORMAL);
      if (opts.storePhone) pushLine(`Tel: ${opts.storePhone}`);
      pushLine("ADISYON / HESAP FISI");
    } else if (opts.ticketType === "TEST") {
      chunks.push(INVERT_ON, SIZE_DOUBLE_WH);
      pushLine(" TEST FISI ");
      chunks.push(INVERT_OFF, SIZE_DOUBLE_H);
      pushLine(opts.stationLabel.toUpperCase());
    } else {
      chunks.push(SIZE_DOUBLE_WH);
      pushLine(opts.stationLabel.toUpperCase());
      chunks.push(SIZE_NORMAL);
      pushLine("YENI SIPARIS FISI");
    }

    chunks.push(SIZE_NORMAL, BOLD_OFF);
    pushLine(thickDivider);

    // Table & Metadata
    chunks.push(ALIGN_LEFT, BOLD_ON, SIZE_DOUBLE_H);
    pushLine(`MASA: ${opts.tableLabel || "Hizli Satis"}`);
    chunks.push(SIZE_NORMAL, BOLD_OFF);

    const sourceLabel =
      opts.source === "qr_menu"
        ? "QR Dijital Menu"
        : opts.source === "waiter"
        ? "Garson Terminali"
        : opts.source === "test"
        ? "Baglanti Testi"
        : "Kasa POS";

    pushLine(padTwoColumns(`Tarih: ${formatDateTimeTR()}`, opts.saleId ? `#${opts.saleId}` : "", cols));
    pushLine(
      padTwoColumns(
        `Kaynak: ${sourceLabel}`,
        opts.waiterName ? `Garson: ${opts.waiterName}` : "",
        cols
      )
    );
    pushLine(divider);

    // Items Section
    if (opts.ticketType === "BILL") {
      chunks.push(BOLD_ON);
      pushLine(padTwoColumns("URUN", "TUTAR", cols));
      chunks.push(BOLD_OFF);
      pushLine(divider);

      const curr = opts.currency === "USD" ? "$" : opts.currency === "EUR" ? "EUR" : opts.currency === "GBP" ? "GBP" : "TL";
      for (const item of opts.items) {
        const qty = Number(item.quantity) || 1;
        const unit = Number(item.unitPrice) || 0;
        const lineTotal = (qty * unit).toFixed(2);
        const leftLabel = `${qty}x ${item.name}`;
        pushLine(padTwoColumns(leftLabel, `${lineTotal} ${curr}`, cols));
        if (item.note) {
          for (const nl of wrapText(`  Not: ${item.note}`, cols)) {
            pushLine(nl);
          }
        }
      }

      pushLine(thickDivider);
      chunks.push(BOLD_ON, SIZE_DOUBLE_H);
      const grand = Number(opts.totalAmount ?? 0).toFixed(2);
      pushLine(padTwoColumns("TOPLAM:", `${grand} ${curr}`, cols));
      chunks.push(SIZE_NORMAL, BOLD_OFF);

      if (opts.paymentMethod) {
        pushLine(`Durum: ${opts.paymentMethod}`);
      }
      if (opts.orderNote) {
        pushLine(divider);
        for (const nl of wrapText(`Not: ${opts.orderNote}`, cols)) {
          pushLine(nl);
        }
      }
      pushLine(divider);
      chunks.push(ALIGN_CENTER);
      pushLine("Afiyet Olsun! Mali Degeri Yoktur.");
    } else {
      // Kitchen / Bar / Cancellation / Test Ticket
      for (const item of opts.items) {
        const qty = Number(item.quantity) || 1;
        const prefix = opts.ticketType === "CANCELLATION" ? `IPTAL ${qty}x ` : `${qty}x `;
        chunks.push(BOLD_ON, SIZE_DOUBLE_H);
        const itemLines = wrapText(`${prefix}${item.name}`, cols);
        for (const l of itemLines) {
          pushLine(l);
        }
        chunks.push(SIZE_NORMAL, BOLD_OFF);

        if (item.note && item.note.trim()) {
          chunks.push(BOLD_ON);
          for (const nl of wrapText(`  >> NOT: ${item.note.trim()}`, cols)) {
            pushLine(nl);
          }
          chunks.push(BOLD_OFF);
        }
      }

      if (opts.orderNote && opts.orderNote.trim()) {
        pushLine(divider);
        chunks.push(BOLD_ON);
        for (const nl of wrapText(`SIPARIS NOTU: ${opts.orderNote.trim()}`, cols)) {
          pushLine(nl);
        }
        chunks.push(BOLD_OFF);
      }

      if (opts.ticketType === "TEST") {
        pushLine(divider);
        pushLine("Turkce Karakter Testi:");
        pushLine("CGIOSU cgiosu -> ÇĞİÖŞÜ çğıöşü");
        pushLine("Baglanti: BASARILI");
      }

      pushLine(thickDivider);
      chunks.push(ALIGN_CENTER);
      pushLine(`${opts.storeName || "horecaLP"} - ${opts.stationLabel.toUpperCase()}`);
    }

    chunks.push(ALIGN_LEFT, FEED_LINES);
    if (opts.cutPaper !== false) {
      chunks.push(CUT_PARTIAL);
    }
  };

  const totalCopies = Math.min(2, Math.max(1, Number(opts.copies) || 1));
  for (let c = 0; c < totalCopies; c++) {
    buildSingleCopy();
  }

  return {
    escposBase64: Buffer.concat(chunks).toString("base64"),
    previewText: previewLines.join("\n"),
  };
}

// ============================================================================
// DELTA CALCULATOR FOR INCREMENTAL & CANCELLATION TICKETS
// ============================================================================

export function parseNameAndNote(rawName: string, explicitNote?: string): { name: string; note: string } {
  if (explicitNote && explicitNote.trim()) {
    return { name: String(rawName || "Ürün").trim(), note: explicitNote.trim() };
  }
  const str = String(rawName || "Ürün").trim();
  const match = str.match(/^(.+?)\s*\((.+?)\)$/);
  if (match) {
    return { name: match[1].trim(), note: match[2].trim() };
  }
  return { name: str, note: "" };
}

function makeItemKey(item: { productId?: number | null; name: string; note?: string }): string {
  const idPart = item.productId ? `id:${item.productId}` : `name:${item.name.trim().toLowerCase()}`;
  const notePart = (item.note || "").trim().toLowerCase();
  return `${idPart}::${notePart}`;
}

export function computeSaleItemDeltas(
  previousItems: HorecaTicketItem[],
  nextItems: HorecaTicketItem[]
): { added: HorecaTicketItem[]; removed: HorecaTicketItem[] } {
  const prevMap = new Map<string, HorecaTicketItem>();
  for (const it of previousItems) {
    const parsed = parseNameAndNote(it.name, it.note);
    const normalized: HorecaTicketItem = { ...it, name: parsed.name, note: parsed.note };
    const key = makeItemKey(normalized);
    const existing = prevMap.get(key);
    if (existing) {
      existing.quantity += Number(it.quantity) || 0;
    } else {
      prevMap.set(key, { ...normalized, quantity: Number(it.quantity) || 0 });
    }
  }

  const nextMap = new Map<string, HorecaTicketItem>();
  for (const it of nextItems) {
    const parsed = parseNameAndNote(it.name, it.note);
    const normalized: HorecaTicketItem = { ...it, name: parsed.name, note: parsed.note };
    const key = makeItemKey(normalized);
    const existing = nextMap.get(key);
    if (existing) {
      existing.quantity += Number(it.quantity) || 0;
    } else {
      nextMap.set(key, { ...normalized, quantity: Number(it.quantity) || 0 });
    }
  }

  const added: HorecaTicketItem[] = [];
  const removed: HorecaTicketItem[] = [];

  for (const [key, nextItem] of nextMap.entries()) {
    const prevQty = prevMap.get(key)?.quantity || 0;
    const diff = nextItem.quantity - prevQty;
    if (diff > 0) {
      added.push({ ...nextItem, quantity: diff });
    }
  }

  for (const [key, prevItem] of prevMap.entries()) {
    const nextQty = nextMap.get(key)?.quantity || 0;
    const diff = prevItem.quantity - nextQty;
    if (diff > 0) {
      removed.push({ ...prevItem, quantity: diff });
    }
  }

  return { added, removed };
}

// ============================================================================
// CORE DISPATCH PIPELINE
// ============================================================================

async function enrichItemsWithCategories(
  storeId: number,
  items: HorecaTicketItem[]
): Promise<HorecaTicketItem[]> {
  const missingCatIds = Array.from(
    new Set(
      items
        .filter((i) => !i.category && i.productId)
        .map((i) => Number(i.productId))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );
  if (missingCatIds.length === 0) return items;

  const prodRes = await pool.query(
    `SELECT id, category, name FROM products WHERE store_id = $1 AND id = ANY($2::int[])`,
    [storeId, missingCatIds]
  );
  const map = new Map<number, { category: string; name: string }>();
  for (const row of prodRes.rows) {
    map.set(Number(row.id), { category: row.category || "", name: row.name || "" });
  }

  return items.map((it) => {
    const parsed = parseNameAndNote(it.name, it.note);
    const found = it.productId ? map.get(Number(it.productId)) : undefined;
    return {
      ...it,
      name: parsed.name || found?.name || "Ürün",
      note: parsed.note,
      category: it.category || found?.category || "",
    };
  });
}

export async function dispatchSingleThermalJob(params: {
  storeId: number;
  saleId?: number | null;
  tableLabel: string;
  source: OrderSourceType;
  ticketType: TicketType;
  station: StationKey;
  printer: StationPrinterConfig;
  items: HorecaTicketItem[];
  escposBase64: string;
  previewText: string;
  holdForApproval?: boolean;
}): Promise<{ jobId: number; status: string; delivered: boolean }> {
  await ensureHorecaPrintJobsTable();

  const targetPrinter =
    params.printer.connectionType === "lan"
      ? `${params.printer.ip}:${params.printer.port}`
      : params.printer.usbPrinterName || params.printer.label;

  const initialStatus = params.holdForApproval ? "awaiting_approval" : "pending";

  const ins = await pool.query(
    `INSERT INTO horeca_print_jobs
      (store_id, sale_id, table_label, source, ticket_type, station, printer_label, connection_type, target_printer, items_json, escpos_base64, preview_text, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING id`,
    [
      params.storeId,
      params.saleId || null,
      params.tableLabel || "",
      params.source,
      params.ticketType,
      params.station,
      params.printer.label,
      params.printer.connectionType,
      targetPrinter,
      JSON.stringify(params.items),
      params.escposBase64,
      params.previewText,
      initialStatus,
    ]
  );

  const jobId = Number(ins.rows[0].id);

  if (params.holdForApproval) {
    return { jobId, status: "awaiting_approval", delivered: false };
  }

  if (!bridgeCommandDispatcher) {
    await pool.query(
      `UPDATE horeca_print_jobs SET status = 'failed', error_message = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      ["POS Bridge servisi henüz başlatılmadı.", jobId]
    );
    return { jobId, status: "failed", delivered: false };
  }

  const payload: BridgeDispatchPayload = {
    jobId,
    station: params.station,
    printerLabel: params.printer.label,
    connectionType: params.printer.connectionType,
    usbPrinterName: params.printer.usbPrinterName || params.printer.label,
    ip: params.printer.ip,
    port: params.printer.port || 9100,
    paperWidthMm: params.printer.paperWidthMm,
    copies: params.printer.copies,
    escposBase64: params.escposBase64,
    previewText: params.previewText,
    ticketType: params.ticketType,
    tableLabel: params.tableLabel,
  };

  try {
    const dispatched = await bridgeCommandDispatcher(
      params.storeId,
      "PRINT_THERMAL_TICKET",
      payload
    );
    const nextStatus = dispatched.delivered ? "sent" : "pending";
    await pool.query(
      `UPDATE horeca_print_jobs SET command_id = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [dispatched.commandId, nextStatus, jobId]
    );
    return { jobId, status: nextStatus, delivered: dispatched.delivered };
  } catch (err: any) {
    await pool.query(
      `UPDATE horeca_print_jobs SET status = 'failed', error_message = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [String(err?.message || "Bridge gönderim hatası"), jobId]
    );
    return { jobId, status: "failed", delivered: false };
  }
}

export async function dispatchHorecaOrderTickets(params: {
  storeId: number;
  saleId?: number | null;
  tableLabel: string;
  source: OrderSourceType;
  ticketType: "NEW_ORDER" | "ADDITION" | "CANCELLATION";
  waiterName?: string;
  orderNote?: string;
  items: HorecaTicketItem[];
  forceImmediate?: boolean;
}): Promise<{ dispatched: number; skipped?: boolean; reason?: string; jobs: any[] }> {
  if (!params.items || params.items.length === 0) {
    return { dispatched: 0, skipped: true, reason: "no_items", jobs: [] };
  }

  const storeRes = await pool.query(
    `SELECT id, store_name, name, store_type, phone, hotel_module_enabled, page_layout_settings, pos_bridge_settings
     FROM stores WHERE id = $1`,
    [params.storeId]
  );
  if (storeRes.rows.length === 0) {
    return { dispatched: 0, skipped: true, reason: "store_not_found", jobs: [] };
  }

  const store = storeRes.rows[0];
  if (!isStoreHoreca(store)) {
    return { dispatched: 0, skipped: true, reason: "not_horeca", jobs: [] };
  }

  const config = normalizeHorecaPrinterConfig(store.pos_bridge_settings?.horeca_printers);
  if (!config.enabled) {
    return { dispatched: 0, skipped: true, reason: "disabled", jobs: [] };
  }

  if (params.ticketType === "CANCELLATION" && !config.print_cancel_slips) {
    return { dispatched: 0, skipped: true, reason: "cancel_slips_disabled", jobs: [] };
  }

  const holdForApproval =
    !params.forceImmediate &&
    params.source === "qr_menu" &&
    !config.auto_print_qr_orders;

  const enrichedItems = await enrichItemsWithCategories(params.storeId, params.items);

  const grouped: Record<StationKey, HorecaTicketItem[]> = {
    kitchen: [],
    bar: [],
  };

  for (const item of enrichedItems) {
    if ((Number(item.quantity) || 0) <= 0) continue;
    const stations = resolveItemStations(item, config);
    for (const st of stations) {
      grouped[st].push(item);
    }
  }

  const storeName = store.store_name || store.name || "Restoran";
  const jobs: any[] = [];

  for (const station of ["kitchen", "bar"] as StationKey[]) {
    const stItems = grouped[station];
    const printerCfg = config.printers[station];
    if (stItems.length === 0 || !printerCfg.enabled) continue;

    const { escposBase64, previewText } = buildEscPosTicket({
      storeName,
      storePhone: store.phone || "",
      stationLabel: printerCfg.label || (station === "kitchen" ? "MUTFAK" : "BAR"),
      ticketType: params.ticketType,
      tableLabel: params.tableLabel,
      saleId: params.saleId,
      source: params.source,
      waiterName: params.waiterName,
      orderNote: params.orderNote,
      items: stItems,
      paperWidthMm: printerCfg.paperWidthMm,
      cutPaper: printerCfg.cutPaper,
      buzzer: printerCfg.buzzer,
      copies: printerCfg.copies,
    });

    const jobResult = await dispatchSingleThermalJob({
      storeId: params.storeId,
      saleId: params.saleId,
      tableLabel: params.tableLabel,
      source: params.source,
      ticketType: params.ticketType,
      station,
      printer: printerCfg,
      items: stItems,
      escposBase64,
      previewText,
      holdForApproval,
    });
    jobs.push({ station, ...jobResult });
  }

  return { dispatched: jobs.length, jobs };
}

export async function dispatchHorecaBillReceipt(params: {
  storeId: number;
  saleId?: number | null;
  tableLabel: string;
  items: HorecaTicketItem[];
  totalAmount: number;
  currency?: string;
  paymentMethod?: string;
  orderNote?: string;
  overrideStation?: StationKey;
}): Promise<{ success: boolean; jobId?: number; status?: string; delivered?: boolean; fallbackBrowser?: boolean; error?: string }> {
  const storeRes = await pool.query(
    `SELECT id, store_name, name, store_type, phone, hotel_module_enabled, page_layout_settings, pos_bridge_settings
     FROM stores WHERE id = $1`,
    [params.storeId]
  );
  if (storeRes.rows.length === 0) {
    return { success: false, fallbackBrowser: true, error: "Mağaza bulunamadı." };
  }
  const store = storeRes.rows[0];
  if (!isStoreHoreca(store)) {
    return { success: false, fallbackBrowser: true, error: "Sadece horecaLP mağazaları içindir." };
  }

  const config = normalizeHorecaPrinterConfig(store.pos_bridge_settings?.horeca_printers);
  const targetStation: "bar" | "kitchen" | "browser" =
    params.overrideStation || config.bill_printer_station;

  if (!config.enabled || targetStation === "browser") {
    return { success: false, fallbackBrowser: true, error: "Tarayıcı yazdırması seçili." };
  }

  const printerCfg = config.printers[targetStation];
  if (!printerCfg || !printerCfg.enabled) {
    return { success: false, fallbackBrowser: true, error: "Seçili adisyon yazıcısı pasif." };
  }

  const { escposBase64, previewText } = buildEscPosTicket({
    storeName: store.store_name || store.name || "Restoran",
    storePhone: store.phone || "",
    stationLabel: printerCfg.label || targetStation.toUpperCase(),
    ticketType: "BILL",
    tableLabel: params.tableLabel,
    saleId: params.saleId,
    source: "pos",
    orderNote: params.orderNote,
    items: params.items,
    totalAmount: params.totalAmount,
    currency: params.currency || "TRY",
    paymentMethod: params.paymentMethod || "ADISYON",
    paperWidthMm: printerCfg.paperWidthMm,
    cutPaper: printerCfg.cutPaper,
    buzzer: false,
    copies: 1,
  });

  const jobRes = await dispatchSingleThermalJob({
    storeId: params.storeId,
    saleId: params.saleId,
    tableLabel: params.tableLabel,
    source: "pos",
    ticketType: "BILL",
    station: targetStation,
    printer: printerCfg,
    items: params.items,
    escposBase64,
    previewText,
  });

  return {
    success: jobRes.status !== "failed",
    jobId: jobRes.jobId,
    status: jobRes.status,
    delivered: jobRes.delivered,
  };
}

export async function retryOrApprovePrintJob(
  storeId: number,
  jobId: number
): Promise<{ success: boolean; status: string; delivered: boolean; error?: string }> {
  await ensureHorecaPrintJobsTable();

  const jobRes = await pool.query(
    `SELECT * FROM horeca_print_jobs WHERE id = $1 AND store_id = $2`,
    [jobId, storeId]
  );
  if (jobRes.rows.length === 0) {
    return { success: false, status: "not_found", delivered: false, error: "Yazdırma işi bulunamadı." };
  }
  const job = jobRes.rows[0];

  const storeRes = await pool.query(
    `SELECT pos_bridge_settings FROM stores WHERE id = $1`,
    [storeId]
  );
  const config = normalizeHorecaPrinterConfig(storeRes.rows[0]?.pos_bridge_settings?.horeca_printers);
  const stationKey: StationKey = job.station === "bar" ? "bar" : "kitchen";
  const printerCfg = config.printers[stationKey];

  if (!bridgeCommandDispatcher) {
    return { success: false, status: "failed", delivered: false, error: "POS Bridge servisi aktif değil." };
  }

  const payload: BridgeDispatchPayload = {
    jobId: Number(job.id),
    station: stationKey,
    printerLabel: printerCfg.label || job.printer_label || stationKey.toUpperCase(),
    connectionType: printerCfg.connectionType,
    usbPrinterName: printerCfg.usbPrinterName || printerCfg.label,
    ip: printerCfg.ip,
    port: printerCfg.port || 9100,
    paperWidthMm: printerCfg.paperWidthMm,
    copies: printerCfg.copies,
    escposBase64: job.escpos_base64,
    previewText: job.preview_text || "",
    ticketType: job.ticket_type as TicketType,
    tableLabel: job.table_label || "",
  };

  try {
    const dispatched = await bridgeCommandDispatcher(storeId, "PRINT_THERMAL_TICKET", payload);
    const nextStatus = dispatched.delivered ? "sent" : "pending";
    await pool.query(
      `UPDATE horeca_print_jobs
       SET command_id = $1, status = $2, error_message = NULL,
           connection_type = $3, target_printer = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5`,
      [
        dispatched.commandId,
        nextStatus,
        printerCfg.connectionType,
        printerCfg.connectionType === "lan"
          ? `${printerCfg.ip}:${printerCfg.port}`
          : printerCfg.usbPrinterName || printerCfg.label,
        jobId,
      ]
    );
    return { success: true, status: nextStatus, delivered: dispatched.delivered };
  } catch (err: any) {
    const msg = String(err?.message || "Tekrar gönderim hatası");
    await pool.query(
      `UPDATE horeca_print_jobs SET status = 'failed', error_message = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [msg, jobId]
    );
    return { success: false, status: "failed", delivered: false, error: msg };
  }
}

export async function syncHorecaPrintJobFromCommandResult(
  commandId: number,
  status: string,
  responsePayload?: any,
  errorMessage?: string | null
): Promise<void> {
  try {
    await ensureHorecaPrintJobsTable();
    const mappedStatus = status === "completed" ? "completed" : "failed";
    const resolvedErr =
      mappedStatus === "failed"
        ? errorMessage || responsePayload?.error || "Yazıcıya ulaşılamadı"
        : null;
    await pool.query(
      `UPDATE horeca_print_jobs
       SET status = $1, error_message = $2, updated_at = CURRENT_TIMESTAMP
       WHERE command_id = $3`,
      [mappedStatus, resolvedErr, commandId]
    );
  } catch (err) {
    console.error("[HorecaPrinter] Failed to sync command result:", err);
  }
}
