/**
 * Turkey (Europe/Istanbul, permanent UTC+3) date & time utilities.
 *
 * All Turkish marketplaces (N11, Hepsiburada, Pazarama, Trendyol) either send
 * wall-clock timestamps in Turkey local time (without timezone offset) or UTC
 * epoch/ISO values. Parsing naive timestamps on a UTC server with `new Date(...)`
 * shifts them +3 hours into the future, causing late-evening orders (21:00–23:59 TR)
 * to roll over into the next day/month and disappear from Sales Invoices filters.
 */

export const TURKEY_TIMEZONE = "Europe/Istanbul";
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;

/**
 * Safely parses any marketplace or database date input into an exact UTC Date instant,
 * interpreting naive Turkish strings (DD/MM/YYYY HH:mm, DD.MM.YYYY HH:mm) and naive
 * ISO strings (YYYY-MM-DDTHH:mm:ss without timezone offset) as Turkey time (UTC+3).
 */
export function parseTurkeyMarketplaceDate(raw: any): Date {
  const parsed = parseTurkeyMarketplaceDateOrNull(raw);
  return parsed || new Date();
}

export function parseTurkeyMarketplaceDateOrNull(raw: any): Date | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) {
    return isNaN(raw.getTime()) ? null : raw;
  }
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    const ms = raw < 10_000_000_000 ? raw * 1000 : raw;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }

  const str = String(raw).trim();
  if (!str) return null;

  // 1. Pure numeric epoch (10-digit seconds or 13-digit milliseconds)
  if (/^\d{10,13}$/.test(str)) {
    const num = Number(str);
    const ms = str.length <= 10 ? num * 1000 : num;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }

  // 2. Turkish DD/MM/YYYY, DD.MM.YYYY, DD-MM-YYYY (with optional HH:mm(:ss)?) -> interpret as UTC+3
  const trMatch = str.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (trMatch) {
    const day = parseInt(trMatch[1], 10);
    const month = parseInt(trMatch[2], 10);
    const year = parseInt(trMatch[3], 10);
    const hour = trMatch[4] !== undefined ? parseInt(trMatch[4], 10) : 0;
    const min = trMatch[5] !== undefined ? parseInt(trMatch[5], 10) : 0;
    const sec = trMatch[6] !== undefined ? parseInt(trMatch[6], 10) : 0;
    const utcMs = Date.UTC(year, month - 1, day, hour, min, sec) - TURKEY_OFFSET_MS;
    const d = new Date(utcMs);
    if (!isNaN(d.getTime())) return d;
  }

  // 3. Date-only YYYY-MM-DD -> interpret as Turkey midnight (00:00:00+03:00)
  const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateOnly) {
    const year = parseInt(isoDateOnly[1], 10);
    const month = parseInt(isoDateOnly[2], 10);
    const day = parseInt(isoDateOnly[3], 10);
    const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - TURKEY_OFFSET_MS;
    const d = new Date(utcMs);
    if (!isNaN(d.getTime())) return d;
  }

  // 4. Naive ISO datetime YYYY-MM-DD[T ]HH:mm(:ss(.sss)?)? WITHOUT timezone suffix -> interpret as UTC+3
  const naiveIso = str.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/
  );
  if (naiveIso) {
    const year = parseInt(naiveIso[1], 10);
    const month = parseInt(naiveIso[2], 10);
    const day = parseInt(naiveIso[3], 10);
    const hour = parseInt(naiveIso[4], 10);
    const min = parseInt(naiveIso[5], 10);
    const sec = naiveIso[6] ? parseInt(naiveIso[6], 10) : 0;
    const msPart = naiveIso[7] ? parseInt(naiveIso[7].slice(0, 3).padEnd(3, "0"), 10) : 0;
    const utcMs = Date.UTC(year, month - 1, day, hour, min, sec, msPart) - TURKEY_OFFSET_MS;
    const d = new Date(utcMs);
    if (!isNaN(d.getTime())) return d;
  }

  // 5. ISO string with explicit timezone (Z or +/-HH:MM) or RFC date string
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a date/timestamp into Turkey calendar YYYY-MM-DD (Europe/Istanbul, UTC+3).
 * Preserves date-only YYYY-MM-DD inputs directly without shifting.
 */
export function formatTurkeyDateYMD(input?: Date | string | number | null): string {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    // Midnight UTC ISO from PostgreSQL DATE columns (e.g. "2026-12-31T00:00:00.000Z")
    // represents that exact calendar day; in UTC+3 it is 03:00 on the same day.
  }
  const d = parseTurkeyMarketplaceDateOrNull(input) || new Date();
  const trDate = new Date(d.getTime() + TURKEY_OFFSET_MS);
  const yyyy = trDate.getUTCFullYear();
  const mm = String(trDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(trDate.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Formats a date/timestamp into Turkey wall-clock HH:mm:ss (Europe/Istanbul, UTC+3).
 */
export function formatTurkeyTimeHMS(input?: Date | string | number | null): string {
  const d = parseTurkeyMarketplaceDateOrNull(input) || new Date();
  const trDate = new Date(d.getTime() + TURKEY_OFFSET_MS);
  const hh = String(trDate.getUTCHours()).padStart(2, "0");
  const mm = String(trDate.getUTCMinutes()).padStart(2, "0");
  const ss = String(trDate.getUTCSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

/**
 * Returns default invoice date range (1st of previous TR month .. last day of current TR month)
 * anchored strictly to Turkey's current calendar date so operators in other timezones
 * (e.g. Cyprus UTC+2, Europe UTC+1) never miss orders arriving after Turkey midnight.
 */
export function getTurkeyDefaultMonthRange(refDate: Date = new Date()): {
  startDate: string;
  endDate: string;
} {
  const trNow = new Date(refDate.getTime() + TURKEY_OFFSET_MS);
  const year = trNow.getUTCFullYear();
  const month = trNow.getUTCMonth(); // 0-indexed

  const prevStart = new Date(Date.UTC(year, month - 1, 1));
  const currEnd = new Date(Date.UTC(year, month + 1, 0));

  const fmt = (dt: Date) =>
    `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;

  return {
    startDate: fmt(prevStart),
    endDate: fmt(currEnd),
  };
}
