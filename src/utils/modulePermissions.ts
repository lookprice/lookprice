export type ModuleAccessLevel = 'none' | 'view' | 'manage' | 'both';

export interface StoredModulePermissionsV2 {
  version: 2;
  full_admin?: boolean;
  modules: Record<string, ModuleAccessLevel>;
}

export interface ParsedUserPermissions {
  isFullAdmin: boolean;
  modules: Record<string, ModuleAccessLevel>;
  isLegacyArray: boolean;
  legacyIds: string[];
}

export const LEGACY_GROUP_TO_TABS: Record<string, string[]> = {
  products: [
    'products',
    'categories',
    'hotel-rooms',
    'real_estate',
    'real_estate_valuation',
    'fleet',
    'warehouse',
    'service',
    'dev_showcase',
    'dev_inventory',
    'dev_compare',
    'dev_events',
  ],
  invoices: [
    'purchase_invoices',
    'sales_invoices',
    'e_waybills',
    'quotations',
    'procurements',
    'stock_transfer',
  ],
  crm: [
    'companies',
    'pharmacy_pool',
    'real_estate_crm',
    'team-crm',
    'authority_transfer',
    'dev_vip_leads',
    'dev_leads',
    'dev_portal',
  ],
  pos: ['pos', 'fast-pos', 'hotel-rooms'],
  reports: [
    'analytics',
    'portfolio_finances',
    'notifications',
    'radar_alerts',
    'audit-logs',
  ],
  settings: [
    'settings',
    'settings_yedekleme',
    'blog',
    'faq',
    'seo',
    'meta',
    'google-merchant',
    'website-generator',
    'corporate-website',
    'dev_web',
  ],
  team: ['hr_personnel', 'team-crm', 'dev_agencies'],
};

const VALID_ACCESS_LEVELS = new Set<ModuleAccessLevel>(['none', 'view', 'manage', 'both']);

export function normalizeAccessLevel(value: unknown): ModuleAccessLevel {
  if (typeof value === 'string' && VALID_ACCESS_LEVELS.has(value as ModuleAccessLevel)) {
    return value as ModuleAccessLevel;
  }
  if (value === true) return 'both';
  return 'none';
}

export function normalizeModuleId(moduleId: string): string {
  if (moduleId === 'settings_yedekleme') return 'settings';
  return moduleId;
}

export function isPrivilegedOwnerRole(role?: string | null): boolean {
  const r = String(role || '').toLowerCase();
  return r === 'superadmin' || r === 'storeadmin' || r === 'admin';
}

export function parseStoredPermissions(
  rawPermissions: unknown,
  role?: string | null
): ParsedUserPermissions {
  const normalizedRole = String(role || '').toLowerCase();

  if (normalizedRole === 'superadmin') {
    return { isFullAdmin: true, modules: {}, isLegacyArray: false, legacyIds: [] };
  }

  let parsed: any = rawPermissions;
  if (typeof rawPermissions === 'string') {
    const trimmed = rawPermissions.trim();
    if (!trimmed) {
      parsed = null;
    } else {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        parsed = null;
      }
    }
  }

  // Case 1: V2 structured permissions object
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const rawModules =
      parsed.modules && typeof parsed.modules === 'object' && !Array.isArray(parsed.modules)
        ? parsed.modules
        : parsed;

    const modules: Record<string, ModuleAccessLevel> = {};
    for (const [key, val] of Object.entries(rawModules)) {
      if (key === 'version' || key === 'full_admin') continue;
      const lvl = normalizeAccessLevel(val);
      if (lvl !== 'none') {
        modules[key] = lvl;
      }
    }

    return {
      isFullAdmin: Boolean(parsed.full_admin),
      modules,
      isLegacyArray: false,
      legacyIds: [],
    };
  }

  // Case 2: Legacy array of module IDs (either legacy groups like 'products' or direct tab IDs)
  if (Array.isArray(parsed)) {
    const legacyIds = parsed.map((item) => String(item).trim()).filter(Boolean);
    const modules: Record<string, ModuleAccessLevel> = {};
    const defaultLevel: ModuleAccessLevel = normalizedRole === 'viewer' ? 'view' : 'both';

    for (const id of legacyIds) {
      const mappedTabs = LEGACY_GROUP_TO_TABS[id];
      if (mappedTabs) {
        mappedTabs.forEach((tabId) => {
          modules[tabId] = defaultLevel;
        });
      } else {
        modules[id] = defaultLevel;
      }
    }

    return {
      isFullAdmin: false,
      modules,
      isLegacyArray: true,
      legacyIds,
    };
  }

  // Case 3: No permissions JSON stored yet — fall back to legacy role semantics
  if (isPrivilegedOwnerRole(normalizedRole)) {
    return { isFullAdmin: true, modules: {}, isLegacyArray: false, legacyIds: [] };
  }

  return { isFullAdmin: false, modules: {}, isLegacyArray: false, legacyIds: [] };
}

export function getModuleAccess(user: any, moduleId: string): ModuleAccessLevel {
  if (!user) return 'none';
  if (String(user.role || '').toLowerCase() === 'superadmin') return 'both';

  const parsed = parseStoredPermissions(user.permissions, user.role);
  if (parsed.isFullAdmin) return 'both';

  const normalizedId = normalizeModuleId(moduleId);

  // If no permissions JSON was stored yet and role is legacy 'viewer' or 'editor'
  if (
    !user.permissions &&
    Object.keys(parsed.modules).length === 0 &&
    !parsed.isLegacyArray
  ) {
    const r = String(user.role || '').toLowerCase();
    if (r === 'viewer') return 'view';
    if (r === 'editor') return 'both';
    return 'none';
  }

  return parsed.modules[normalizedId] || parsed.modules[moduleId] || 'none';
}

export function canViewModule(user: any, moduleId: string): boolean {
  return getModuleAccess(user, moduleId) !== 'none';
}

export function canManageModule(user: any, moduleId: string): boolean {
  const level = getModuleAccess(user, moduleId);
  return level === 'manage' || level === 'both';
}

export function canManageTeamUsers(user: any): boolean {
  if (!user) return false;
  if (String(user.role || '').toLowerCase() === 'superadmin') return true;
  const parsed = parseStoredPermissions(user.permissions, user.role);
  if (parsed.isFullAdmin) return true;
  return (
    canManageModule(user, 'settings') ||
    canManageModule(user, 'dev_agencies') ||
    canManageModule(user, 'team')
  );
}

export function serializeModulePermissionsV2(
  fullAdmin: boolean,
  modules: Record<string, ModuleAccessLevel>
): StoredModulePermissionsV2 {
  const cleaned: Record<string, ModuleAccessLevel> = {};
  for (const [k, v] of Object.entries(modules || {})) {
    const lvl = normalizeAccessLevel(v);
    if (lvl !== 'none') {
      cleaned[k] = lvl;
    }
  }
  return {
    version: 2,
    full_admin: Boolean(fullAdmin),
    modules: cleaned,
  };
}

export function summarizeUserModuleAccess(
  user: any,
  catalogTabIds?: string[]
): {
  isFullAdmin: boolean;
  viewOnlyCount: number;
  manageOnlyCount: number;
  bothCount: number;
  totalAllowed: number;
} {
  const parsed = parseStoredPermissions(user?.permissions, user?.role);
  if (parsed.isFullAdmin) {
    const total = catalogTabIds ? catalogTabIds.length : 0;
    return {
      isFullAdmin: true,
      viewOnlyCount: 0,
      manageOnlyCount: 0,
      bothCount: total,
      totalAllowed: total,
    };
  }

  let viewOnlyCount = 0;
  let manageOnlyCount = 0;
  let bothCount = 0;

  const keys = catalogTabIds && catalogTabIds.length > 0 ? catalogTabIds : Object.keys(parsed.modules);
  for (const id of keys) {
    const lvl = getModuleAccess(user, id);
    if (lvl === 'view') viewOnlyCount++;
    else if (lvl === 'manage') manageOnlyCount++;
    else if (lvl === 'both') bothCount++;
  }

  return {
    isFullAdmin: false,
    viewOnlyCount,
    manageOnlyCount,
    bothCount,
    totalAllowed: viewOnlyCount + manageOnlyCount + bothCount,
  };
}
