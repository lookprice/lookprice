export type HrSubTab = "attendance" | "employees" | "payroll" | "leaves" | "dossier";

export const PAYROLL_LABELS: Record<string, string> = {
  salary: "Maaş",
  advance: "Avans",
  bonus: "Prim",
  sgk: "SGK",
  meal_transport: "Yol / Yemek",
  overtime: "Mesai",
  deduction: "Kesinti",
};

export const LEAVE_LABELS: Record<string, string> = {
  annual: "Yıllık İzin",
  sick: "Hastalık / Rapor",
  excuse: "Mazeret İzni",
  unpaid: "Ücretsiz İzin",
  parental: "Doğum / Babalık",
};

export const ASSET_CATEGORIES: Record<string, string> = {
  phone: "Telefon / Hat",
  pos: "POS / El Terminali",
  key: "Anahtar / Kart",
  vehicle: "Araç / Motor",
  computer: "Bilgisayar / Tablet",
  uniform: "Üniforma / Ekipman",
  other: "Diğer",
};

export function getAuthHeaders(extra?: Record<string, string>) {
  const token = localStorage.getItem("token");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra || {}),
  };
}

export function fmtTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

export function fmtDate(val?: string | null) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toLocaleDateString("tr-TR");
}

export function fmtHours(mins?: number | null) {
  const m = Math.max(0, Number(mins || 0));
  if (m === 0) return "—";
  return `${Math.floor(m / 60)} sa ${m % 60} dk`;
}
