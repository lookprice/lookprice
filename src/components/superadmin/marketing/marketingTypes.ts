export type MarketingSectorKey = 'shoplp' | 'horecalp' | 'restatelp' | 'autolp' | 'booklp' | 'weblp';
export type MarketingToneKey = 'direct_hook' | 'consultative' | 'executive' | 'transformation';
export type MarketingChannelKey = 'whatsapp' | 'instagram' | 'email';

export interface SectorCustomizationStep {
  stepNumber: string;
  title: string;
  desc: string;
}

export interface SectorValuePillar {
  code: string;
  title: string;
  desc: string;
}

export interface SectorMarketingConfig {
  key: MarketingSectorKey;
  name: string;
  productBrand: string;
  shortLabel: string;
  demoSlug: string;
  webLpDemoSlug: string;
  demoStoreTitle: string;
  heroKicker: string;
  heroHeadline: string;
  heroSubheadline: string;
  websiteHookTitle: string;
  websiteHookDescription: string;
  customizationSteps: SectorCustomizationStep[];
  sweetenerLead: string;
  painPointSummary: string;
  valuePillars: SectorValuePillar[];
  brochureTagline: string;
  accentHex: string;
  secondaryHex: string;
  defaultLoginEmail: string;
  defaultLoginPass: string;
}

export interface SavedProspectCampaign {
  id: string;
  businessName: string;
  contactPerson: string;
  branchCount: number;
  city: string;
  sector: MarketingSectorKey;
  phone: string;
  email: string;
  instagramHandle: string;
  currentSystemNote: string;
  customWebDemoUrl: string;
  customSectorDemoUrl: string;
  demoLoginEmail: string;
  demoLoginPass: string;
  includeCredentials: boolean;
  status: 'draft' | 'sent_whatsapp' | 'sent_instagram' | 'sent_email' | 'replied' | 'converted';
  createdAt: string;
}

export interface SuperAdminMarketingHubProps {
  lang?: string;
  stores?: Array<{ id: string | number; name: string; slug: string }>;
}

export interface MarketingCopyParams {
  selectedSector: MarketingSectorKey;
  selectedTone: MarketingToneKey;
  activeChannel: MarketingChannelKey;
  businessName: string;
  contactPerson: string;
  branchCount: number;
  city: string;
  customWebDemoUrl: string;
  customSectorDemoUrl: string;
  demoLoginEmail: string;
  demoLoginPass: string;
  includeCredentials: boolean;
  senderName: string;
  senderPhone: string;
  baseOrigin: string;
}

export interface BrochureRenderParams {
  selectedSector: MarketingSectorKey;
  businessName: string;
  customWebDemoUrl: string;
  customSectorDemoUrl: string;
  baseOrigin: string;
  includeCredentials: boolean;
  demoLoginEmail: string;
  demoLoginPass: string;
  senderName: string;
  senderPhone: string;
}
