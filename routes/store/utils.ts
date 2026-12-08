import { pool } from "../../models/db";

export const getAuthorizedStoreId = async (req: any, requestedStoreId: any) => {
  const currentStoreId = Number(req.user?.store_id || 0);
  if (req.user?.role === "superadmin") {
    const parsed = Number(requestedStoreId || currentStoreId);
    return !isNaN(parsed) && parsed > 0 ? parsed : currentStoreId;
  }
  if (!requestedStoreId || Number(requestedStoreId) === currentStoreId) return currentStoreId;

  // Check if requestedStoreId is a valid authorized branch of currentStoreId
  try {
    const relationRes = await pool.query("SELECT id FROM stores WHERE id = $1 AND parent_id = $2", [Number(requestedStoreId), currentStoreId]);
    if (relationRes.rows.length > 0) return Number(requestedStoreId);
  } catch (err) {
    console.error("[getAuthorizedStoreId] Branch check error:", err);
  }

  return currentStoreId;
};

export const getAuthorizedStoreIdWithBranch = getAuthorizedStoreId;

/**
 * Normalizes a string for Turkish & diacritic-friendly case-insensitive search in SQL
 */
export const getTurkishSearchSnippet = (field: string, paramIndex: number) => {
  const srcChars = 'İIıÇçĞğÖöŞşÜüÁÀÂÄáàâäÉÈÊËéèêëÍÎÏíîïÓÒÔÕóòôõÚÙÛúùûÑñ’‘ʼ';
  const dstChars = 'iiiccggoossuuaaaaaaaaeeeeeeeeiiiiioooooooouuuuuunn\'\'\'';
  const normalizedField = `REPLACE(LOWER(translate(${field}::text, '${srcChars.replace(/'/g, "''")}', '${dstChars.replace(/'/g, "''")}')), chr(775), '')`;
  return `${normalizedField} LIKE $${paramIndex}`;
};

export const normalizeTurkishParam = (term: string) => {
  if (!term) return '%%';
  const norm = term
    .toLocaleLowerCase('tr-TR')
    .replace(/\u0307/g, '')
    .replace(/ı/g, 'i')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘ʼ`´]/g, "'");
  return `%${norm}%`;
};

export const getGeminiApiKey = (): string => {
  const key = process.env.GEMINI_API_KEY || 
         process.env.Gemini_API_Key || 
         process.env.Gemini_API_KEY || 
         process.env.GOOGLE_API_KEY || 
         process.env.VITE_GEMINI_API_KEY || 
         process.env.API_KEY || 
         '';
         
  return String(key).trim();
};

export const API_KEY_ERROR = "AI API anahtarı bulunamadı. Lütfen 'Secrets' sekmesine (sol alt) 'GEMINI_API_KEY' adıyla anahtarınızı eklediğinizden ve sunucuyu yeniden başlattığınızdan emin olun. (AI API key not found. Please ensure you have added 'GEMINI_API_KEY' in the Secrets tab and restarted the server).";

export const PLAN_LIMITS: Record<string, number> = {
  'free': 50,
  'basic': 100,
  'pro': 500,
  'enterprise': 1000000000 // Unlimited
};

export async function getEffectiveProductLimit(storeId: number): Promise<number> {
  const storeRes = await pool.query("SELECT plan, max_products FROM stores WHERE id = $1", [storeId]);
  const store = storeRes.rows[0];
  const rawPlan = String(store?.plan || 'free').trim().toLowerCase();
  const plan = rawPlan === 'enterprice' ? 'enterprise' : rawPlan;
  const planLimit = PLAN_LIMITS[plan] || 50;
  const rawMax = store?.max_products;
  const explicitMax = (rawMax !== null && rawMax !== undefined && String(rawMax).trim() !== '' && Number(rawMax) > 0)
    ? Number(rawMax)
    : null;

  if (plan === 'enterprise') {
    return Math.max(planLimit, explicitMax ?? 0);
  }
  return explicitMax !== null ? explicitMax : planLimit;
}

export async function checkProductLimit(storeId: number, additionalCount: number = 1) {
  const limit = await getEffectiveProductLimit(storeId);
  const currentCountRes = await pool.query("SELECT COUNT(*)::INT as count FROM products WHERE store_id = $1", [storeId]);
  const currentCount = currentCountRes.rows[0]?.count || 0;
  
  return currentCount + additionalCount <= limit;
}

