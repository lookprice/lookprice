import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Building2,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  ArrowLeft,
  Search,
  SlidersHorizontal,
  Download,
  Globe,
  Eye,
  AlertTriangle,
  FileCheck2,
  Image as ImageIcon,
  Layers,
  MapPin,
  Percent,
  RefreshCw,
  Edit3,
  X,
  Lock,
  Check,
  Wand2,
  ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ContractedDeveloper,
  B2BProject,
  B2BUnit,
  CategorizedWhiteLabelPhoto,
  extractForbiddenBrandTerms,
  stripDeveloperBrandText,
  detectBrandLeaks,
  collectUnitWhiteLabelMedia,
  buildWhiteLabelPropertyPayload,
  normalizeKKTCRegion,
  generateAgencyReferenceCode,
  inferPropertyTypeAndRooms
} from './b2bWhiteLabelHelper';

interface RealEstateB2BProjectHubProps {
  storeId?: number;
  storeSlug?: string;
  branding?: any;
  user?: any;
  safeProperties: any[];
  onBackToPortfolio: () => void;
  onOpenInEditor: (payload: any) => void;
  onDirectImportAndPublish: (payload: any) => Promise<any>;
  onEditExisting: (existingProperty: any) => void;
}

const formatPrice = (val: number, currency = 'GBP') => {
  const sym = currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : currency === 'USD' ? '$' : '₺';
  return `${sym}${Number(val || 0).toLocaleString('tr-TR')}`;
};

export const RealEstateB2BProjectHub: React.FC<RealEstateB2BProjectHubProps> = ({
  storeId,
  storeSlug,
  branding,
  user,
  safeProperties,
  onBackToPortfolio,
  onOpenInEditor,
  onDirectImportAndPublish,
  onEditExisting
}) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [agencyInfo, setAgencyInfo] = useState<any>(null);
  const [developers, setDevelopers] = useState<ContractedDeveloper[]>([]);

  const [selectedDevId, setSelectedDevId] = useState<number | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | 'all'>('all');
  const [unitTypeFilter, setUnitTypeFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'available' | 'all' | 'imported'>('available');
  const [searchQuery, setSearchQuery] = useState('');

  // White-Label Import Studio Modal state
  const [studioTarget, setStudioTarget] = useState<{
    developer: ContractedDeveloper;
    project: B2BProject;
    unit: B2BUnit;
  } | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftPrice, setDraftPrice] = useState<number>(0);
  const [draftCurrency, setDraftCurrency] = useState('GBP');
  const [draftRefNo, setDraftRefNo] = useState('');
  const [draftRegion, setDraftRegion] = useState('Girne');
  const [draftSubRegion, setDraftSubRegion] = useState('');
  const [draftRoomCount, setDraftRoomCount] = useState('1+1');
  const [draftPropType, setDraftPropType] = useState('Daire');
  const [draftNetSqm, setDraftNetSqm] = useState<number>(65);
  const [draftGrossSqm, setDraftGrossSqm] = useState<number>(75);
  const [availablePhotos, setAvailablePhotos] = useState<CategorizedWhiteLabelPhoto[]>([]);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [quickPullingUnitId, setQuickPullingUnitId] = useState<number | null>(null);

  // Last published confirmation banner
  const [lastPublished, setLastPublished] = useState<{
    propertyId?: number | string;
    title: string;
    referenceNo: string;
    developerName: string;
    commissionRate: number;
  } | null>(null);

  const resolvedAgencyName = useMemo(() => {
    const raw = String(
      branding?.store_name || branding?.name || agencyInfo?.name || 'Seçkin Emlak'
    ).trim();
    return /lookprice/i.test(raw) ? 'Seçkin Emlak' : raw;
  }, [branding, agencyInfo]);

  const resolvedStoreSlug = useMemo(() => {
    return (
      storeSlug ||
      agencyInfo?.slug ||
      branding?.parent_slug ||
      branding?.slug ||
      (typeof window !== 'undefined'
        ? window.location.pathname.match(/\/(?:dashboard|store|s)\/([^/?#]+)/)?.[1] || ''
        : '')
    );
  }, [storeSlug, agencyInfo, branding]);

  const fetchHub = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = localStorage.getItem('token') || '';
      const sid = storeId || user?.store_id || '';
      const res = await fetch(`/api/developer-projects/agency-hub?store_id=${encodeURIComponent(String(sid))}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Sözleşmeli proje ağı yüklenemedi.');
      }
      const devs: ContractedDeveloper[] = Array.isArray(data.developers) ? data.developers : [];
      setAgencyInfo(data.agency || null);
      setDevelopers(devs);
      if (devs.length > 0) {
        setSelectedDevId((prev) => (prev && devs.some((d) => d.store_id === prev) ? prev : devs[0].store_id));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  }, [storeId, user?.store_id]);

  useEffect(() => {
    fetchHub();
  }, [fetchHub]);

  // Index already-imported B2B units in the agency's own RealEstateLP portfolio
  const importedUnitMap = useMemo(() => {
    const byUnitId = new Map<string, any>();
    for (const prop of safeProperties) {
      const src = prop?.sector_data?.b2b_source;
      if (src?.developer_store_id && src?.unit_id) {
        byUnitId.set(`${src.developer_store_id}_${src.unit_id}`, prop);
      }
      if (src?.developer_store_id && src?.project_id && src?.unit_number) {
        byUnitId.set(`${src.developer_store_id}_${src.project_id}_${String(src.unit_number).toLowerCase()}`, prop);
      }
    }
    return byUnitId;
  }, [safeProperties]);

  const findImportedProperty = useCallback(
    (devStoreId: number, unit: B2BUnit) => {
      return (
        importedUnitMap.get(`${devStoreId}_${unit.id}`) ||
        importedUnitMap.get(`${devStoreId}_${unit.project_id}_${String(unit.unit_number).toLowerCase()}`) ||
        null
      );
    },
    [importedUnitMap]
  );

  const countImportedForDev = useCallback(
    (devStoreId: number) => {
      return safeProperties.filter((p) => Number(p?.sector_data?.b2b_source?.developer_store_id) === Number(devStoreId)).length;
    },
    [safeProperties]
  );

  const totalImportedB2BCount = useMemo(
    () => safeProperties.filter((p) => Boolean(p?.sector_data?.b2b_source?.developer_store_id)).length,
    [safeProperties]
  );

  const activeDeveloper = useMemo(
    () => developers.find((d) => d.store_id === selectedDevId) || developers[0] || null,
    [developers, selectedDevId]
  );

  // Reset project & type filters when switching developer
  useEffect(() => {
    setSelectedProjectId('all');
    setUnitTypeFilter('all');
    setSearchQuery('');
  }, [activeDeveloper?.store_id]);

  const projectById = useMemo(() => {
    const map = new Map<number, B2BProject>();
    if (activeDeveloper) {
      for (const p of activeDeveloper.projects) {
        map.set(p.id, p);
      }
    }
    return map;
  }, [activeDeveloper]);

  const uniqueUnitTypes = useMemo(() => {
    if (!activeDeveloper) return [];
    const set = new Set<string>();
    for (const u of activeDeveloper.units) {
      if (selectedProjectId !== 'all' && u.project_id !== selectedProjectId) continue;
      if (u.unit_type) set.add(u.unit_type);
    }
    return Array.from(set);
  }, [activeDeveloper, selectedProjectId]);

  const filteredUnits = useMemo(() => {
    if (!activeDeveloper) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeDeveloper.units.filter((u) => {
      if (selectedProjectId !== 'all' && u.project_id !== selectedProjectId) return false;
      if (unitTypeFilter !== 'all' && u.unit_type !== unitTypeFilter) return false;
      const importedProp = findImportedProperty(activeDeveloper.store_id, u);
      if (availabilityFilter === 'available' && u.status !== 'available') return false;
      if (availabilityFilter === 'imported' && !importedProp) return false;
      if (q) {
        const hay = `${u.unit_number} ${u.project_name} ${u.unit_type} ${u.block_name} ${u.view_direction || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeDeveloper, selectedProjectId, unitTypeFilter, availabilityFilter, searchQuery, findImportedProperty]);

  const activeProjectDetail = useMemo(() => {
    if (!activeDeveloper || selectedProjectId === 'all') return null;
    return activeDeveloper.projects.find((p) => p.id === selectedProjectId) || null;
  }, [activeDeveloper, selectedProjectId]);

  // Open White-Label Import Studio Modal
  const openWhiteLabelStudio = (developer: ContractedDeveloper, unit: B2BUnit) => {
    const project = developer.projects.find((p) => p.id === unit.project_id) || developer.projects[0];
    if (!project) return;

    const forbiddenTerms = extractForbiddenBrandTerms(developer, project);
    const photos = collectUnitWhiteLabelMedia(project, unit, forbiddenTerms);
    const initialPayload = buildWhiteLabelPropertyPayload({
      developer,
      project,
      unit,
      agencyName: resolvedAgencyName,
      selectedImages: photos.slice(0, 8).map((p) => p.url)
    });

    setStudioTarget({ developer, project, unit });
    setDraftTitle(initialPayload.title);
    setDraftDescription(initialPayload.description);
    setDraftPrice(Number(initialPayload.price || 0));
    setDraftCurrency(initialPayload.currency || 'GBP');
    setDraftRefNo(initialPayload.reference_no || generateAgencyReferenceCode(project.region, unit.id));
    setDraftRegion(initialPayload.kktc_region || normalizeKKTCRegion(project.region));
    setDraftSubRegion(initialPayload.kktc_sub_region || '');
    setDraftRoomCount(initialPayload.room_count || inferPropertyTypeAndRooms(unit.unit_type).roomCount);
    setDraftPropType(initialPayload.type || inferPropertyTypeAndRooms(unit.unit_type).propertyType);
    setDraftNetSqm(Number(initialPayload.square_meters || unit.net_sqm || 65));
    setDraftGrossSqm(Number(initialPayload.sqm_gross || unit.gross_sqm || 75));
    setAvailablePhotos(photos);
    setSelectedPhotos(photos.slice(0, 8).map((p) => p.url));
  };

  const studioForbiddenTerms = useMemo(() => {
    if (!studioTarget) return [];
    return extractForbiddenBrandTerms(studioTarget.developer, studioTarget.project);
  }, [studioTarget]);

  const activeBrandLeaks = useMemo(() => {
    if (!studioTarget) return [];
    return detectBrandLeaks([draftTitle, draftDescription, draftRefNo], studioForbiddenTerms);
  }, [studioTarget, draftTitle, draftDescription, draftRefNo, studioForbiddenTerms]);

  const handleAutoCleanBrandLeaks = () => {
    if (!studioTarget) return;
    setDraftTitle((prev) => stripDeveloperBrandText(prev, studioForbiddenTerms));
    setDraftDescription((prev) => stripDeveloperBrandText(prev, studioForbiddenTerms));
    setDraftRefNo((prev) => {
      const cleaned = stripDeveloperBrandText(prev, studioForbiddenTerms);
      return cleaned || generateAgencyReferenceCode(draftRegion, studioTarget.unit.id);
    });
    toast.success('Geliştirici ve proje marka ifadeleri tamamen temizlendi.');
  };

  const logImportToDeveloperAudit = async (
    developer: ContractedDeveloper,
    project: B2BProject,
    unit: B2BUnit,
    referenceNo: string,
    publishedToWeb: boolean
  ) => {
    try {
      const token = localStorage.getItem('token') || '';
      await fetch('/api/developer-projects/agency-hub/log-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          agency_store_id: storeId || user?.store_id,
          developer_store_id: developer.store_id,
          agency_id: developer.contract?.id || null,
          agency_name: resolvedAgencyName,
          project_name: project.name,
          unit_label: `${unit.unit_number} (${unit.unit_type})`,
          reference_no: referenceNo,
          published_to_web: publishedToWeb
        })
      });
    } catch {
      // Non-blocking audit log
    }
  };

  const handlePublishFromStudio = async (openInFullEditor = false) => {
    if (!studioTarget) return;
    const { developer, project, unit } = studioTarget;

    // Enforce zero brand leakage before saving
    const safeTitle = stripDeveloperBrandText(draftTitle, studioForbiddenTerms) || draftTitle;
    const safeDesc = stripDeveloperBrandText(draftDescription, studioForbiddenTerms) || draftDescription;
    const safeRef = stripDeveloperBrandText(draftRefNo, studioForbiddenTerms) || generateAgencyReferenceCode(draftRegion, unit.id);

    const payload = buildWhiteLabelPropertyPayload({
      developer,
      project,
      unit,
      agencyName: resolvedAgencyName,
      selectedImages: selectedPhotos,
      overrides: {
        title: safeTitle,
        description: safeDesc,
        price: Number(draftPrice || 0),
        currency: draftCurrency,
        reference_no: safeRef,
        kktc_region: draftRegion,
        kktc_sub_region: draftSubRegion,
        room_count: draftRoomCount,
        type: draftPropType,
        square_meters: Number(draftNetSqm || 0),
        sqm_gross: Number(draftGrossSqm || 0),
        status: 'available'
      }
    });

    if (openInFullEditor) {
      setStudioTarget(null);
      onOpenInEditor(payload);
      toast.info('Markasız mülk verisi ilan düzenleme formuna aktarıldı.');
      return;
    }

    setIsPublishing(true);
    try {
      const saved = await onDirectImportAndPublish(payload);
      await logImportToDeveloperAudit(developer, project, unit, payload.reference_no, true);
      setLastPublished({
        propertyId: saved?.id,
        title: payload.title,
        referenceNo: payload.reference_no,
        developerName: developer.company_name,
        commissionRate: Number(developer.contract?.commission_rate ?? developer.default_commission_rate ?? 8)
      });
      setStudioTarget(null);
      toast.success('Mülk geliştirici markası olmadan portföyünüze çekildi ve web sitenizde yayına alındı!');
    } catch (err: any) {
      toast.error(err?.message || 'Portföye aktarım sırasında hata oluştu.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleQuickPullUnit = async (developer: ContractedDeveloper, unit: B2BUnit) => {
    const project = developer.projects.find((p) => p.id === unit.project_id) || developer.projects[0];
    if (!project) return;
    setQuickPullingUnitId(unit.id);
    try {
      const payload = buildWhiteLabelPropertyPayload({
        developer,
        project,
        unit,
        agencyName: resolvedAgencyName
      });
      const saved = await onDirectImportAndPublish(payload);
      await logImportToDeveloperAudit(developer, project, unit, payload.reference_no, true);
      setLastPublished({
        propertyId: saved?.id,
        title: payload.title,
        referenceNo: payload.reference_no,
        developerName: developer.company_name,
        commissionRate: Number(developer.contract?.commission_rate ?? developer.default_commission_rate ?? 8)
      });
      toast.success(`Markasız olarak portföyünüze eklendi ve web sitenizde yayına alındı (${payload.reference_no}).`);
    } catch (err: any) {
      toast.error(err?.message || 'Hızlı aktarım başarısız oldu.');
    } finally {
      setQuickPullingUnitId(null);
    }
  };

  const buildPublicPropertyUrl = (propId?: number | string) => {
    if (!propId) return resolvedStoreSlug ? `/s/${resolvedStoreSlug}` : '/';
    const cleanId = String(propId).replace(/^re_/, '');
    return resolvedStoreSlug
      ? `/s/${resolvedStoreSlug}/p/re_${cleanId}?product=re_${cleanId}`
      : `/p/re_${cleanId}?product=re_${cleanId}`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-600">Sözleşmeli ProjeLP Geliştiricileri & Canlı Stoklar Yükleniyor...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="text-sm font-bold text-slate-900">{errorMsg}</p>
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={fetchHub}
            className="px-3.5 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            Tekrar Dene
          </button>
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="px-3.5 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-200 cursor-pointer"
          >
            Portföye Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Top Hero Strip — Dark High-Contrast Header (AGENTS.md §11) */}
      <div className="bg-slate-900 text-white rounded-xl p-3.5 sm:p-4 border border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onBackToPortfolio}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold transition-colors cursor-pointer"
                title="Kendi Portföyüme Dön"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Portföyüm</span>
              </button>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                White-Label B2B Ağı · {developers.length} Sözleşmeli Geliştirici
              </span>
              {totalImportedB2BCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  Portföyümde {totalImportedB2BCount} Çekilmiş Proje Ünitesi
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
              Proje &amp; B2B Acente Merkezi — {resolvedAgencyName}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 max-w-3xl">
              Sözleşmeli olduğunuz ProjeLP inşaat firmalarının canlı müsait ünitelerini seçin; geliştirici markası ve proje adı tamamen temizlenerek kendi emlak portföyünüze çekin ve doğrudan web sitenizde yayına alın.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {resolvedStoreSlug && (
              <a
                href={`/s/${resolvedStoreSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Web Sitemi Gör</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              type="button"
              onClick={fetchHub}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              title="Canlı Stokları Yenile"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-Step End-to-End Lifecycle Strip */}
        <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[
            { step: '1', title: 'Sözleşmeli Geliştirici', sub: 'Atoll & Cyprus Constructions', done: Boolean(activeDeveloper) },
            { step: '2', title: 'Canlı Ünite & Medya', sub: 'Müsait kapı no & görseller', done: filteredUnits.length > 0 },
            { step: '3', title: 'Markasız (White-Label)', sub: 'Geliştirici adı otomatik silinir', done: Boolean(studioTarget || totalImportedB2BCount > 0) },
            { step: '4', title: 'Web Sitemde Yayında', sub: `${resolvedAgencyName} vitrininde`, done: totalImportedB2BCount > 0 }
          ].map((s) => (
            <div
              key={s.step}
              className={`rounded-lg px-2.5 py-2 border flex items-center gap-2 ${
                s.done
                  ? 'bg-slate-800/90 border-emerald-500/40 text-white'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                  s.done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {s.step}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">{s.title}</div>
                <div className="text-[10px] text-slate-400 truncate">{s.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Success Banner immediately after publishing a unit */}
      {lastPublished && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-black text-emerald-950">
                Markasız İlan Portföyünüze Eklendi &amp; Web Sitenizde Yayına Alındı!
              </div>
              <div className="text-[11px] text-emerald-800 truncate">
                <span className="font-mono font-bold">{lastPublished.referenceNo}</span> · {lastPublished.title}
              </div>
              <div className="text-[10px] text-emerald-700 mt-0.5">
                Gizli Ofis Kaynağı: {lastPublished.developerName} · Sözleşmeli Acente Komisyonu %{lastPublished.commissionRate}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <a
              href={buildPublicPropertyUrl(lastPublished.propertyId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Web Sitemde Görüntüle</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 text-[11px] font-bold cursor-pointer"
            >
              <span>Portföyüme Git</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setLastPublished(null)}
              className="p-1.5 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
              title="Kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Contracted Developer Switcher (Mobile Collapsible Select + Desktop Cards) */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-slate-900" />
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide">
              1. Sözleşmeli ProjeLP Geliştirici Firmalarım ({developers.length})
            </h3>
          </div>
          <span className="text-[10px] font-semibold text-slate-500 hidden sm:inline">
            Hangi inşaat firmasının portföyünden mülk çekmek istiyorsanız seçin
          </span>
        </div>

        {/* Mobile Collapsible Selector */}
        <div className="md:hidden">
          <select
            value={activeDeveloper?.store_id || ''}
            onChange={(e) => setSelectedDevId(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {developers.map((dev) => (
              <option key={dev.store_id} value={dev.store_id}>
                {dev.company_name} · {dev.stats.available_units} Müsait Ünite · %{dev.default_commission_rate} Komisyon
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Developer Cards */}
        <div className="hidden md:grid grid-cols-2 xl:grid-cols-3 gap-2.5">
          {developers.map((dev) => {
            const isSelected = activeDeveloper?.store_id === dev.store_id;
            const pulledCount = countImportedForDev(dev.store_id);
            const isAtoll = dev.slug === 'atoll-construction';
            return (
              <button
                key={dev.store_id}
                type="button"
                onClick={() => setSelectedDevId(dev.store_id)}
                className={`text-left rounded-xl p-3 border-2 transition-all cursor-pointer relative ${
                  isSelected
                    ? isAtoll
                      ? 'border-[#173A2C] bg-[#173A2C]/[0.04] shadow-sm'
                      : 'border-slate-900 bg-slate-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          isAtoll ? 'bg-[#173A2C]' : 'bg-indigo-600'
                        }`}
                      />
                      <span className="text-sm font-black text-slate-900 truncate">{dev.company_name}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">{dev.headquarters}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold shrink-0">
                    <FileCheck2 className="w-3 h-3" />
                    Sözleşmeli
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                    <div className="text-xs font-black text-slate-900">{dev.stats.projects_count}</div>
                    <div className="text-[9.5px] text-slate-500 font-semibold">Proje</div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                    <div className="text-xs font-black text-emerald-700">{dev.stats.available_units}</div>
                    <div className="text-[9.5px] text-slate-500 font-semibold">Müsait Ünite</div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                    <div className="text-xs font-black text-indigo-700">
                      %{dev.default_commission_rate}
                      {dev.bonus_commission_rate > 0 ? `+${dev.bonus_commission_rate}` : ''}
                    </div>
                    <div className="text-[9.5px] text-slate-500 font-semibold">Komisyon</div>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-slate-500 truncate">
                    {dev.contract?.contract_number || 'B2B-AKTIF'} · {dev.contract?.contract_language_pair || 'TR-EN'}
                  </span>
                  {pulledCount > 0 ? (
                    <span className="font-bold text-emerald-700 shrink-0">{pulledCount} Çekildi</span>
                  ) : (
                    <span className="font-semibold text-slate-400 shrink-0">Seç &amp; İncele</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Developer Live Inventory & Filters */}
      {activeDeveloper && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {/* Active Developer Contract Bar + Filters */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-slate-900">
                  2. {activeDeveloper.company_name} — Canlı Proje &amp; Ünite Havuzu
                </span>
                {activeDeveloper.contract && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                    <Percent className="w-3 h-3 text-emerald-600" />
                    Yetkili Komisyon: %{activeDeveloper.contract.commission_rate} (+%{activeDeveloper.contract.bonus_commission_rate} Bonus) · Müşteri Koruma: {activeDeveloper.lead_protection_days} Gün
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold text-slate-600">
                Gösterilen: <span className="text-slate-950">{filteredUnits.length}</span> ünite
              </span>
            </div>

            {/* Filter Row (Collapsible Selects for Mobile + Compact Grid for Desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedProjectId(val === 'all' ? 'all' : Number(val));
                  setUnitTypeFilter('all');
                }}
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">Tüm Projeler ({activeDeveloper.projects.length} Proje)</option>
                {activeDeveloper.projects.map((p) => {
                  const avail = activeDeveloper.units.filter((u) => u.project_id === p.id && u.status === 'available').length;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.region} ({avail} Müsait)
                    </option>
                  );
                })}
              </select>

              <select
                value={unitTypeFilter}
                onChange={(e) => setUnitTypeFilter(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">Tüm Daire / Villa Tipleri</option>
                {uniqueUnitTypes.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </select>

              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as any)}
                className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="available">Sadece Müsait Üniteler</option>
                <option value="imported">Portföyüme Çektiklerim</option>
                <option value="all">Tüm Üniteler (Opsiyon/Satıldı Dahil)</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Kapı no, tip veya manzara ara..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            {/* Active Project Quick Info Strip */}
            {activeProjectDetail && (
              <div className="rounded-lg bg-white border border-slate-200 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {activeProjectDetail.cover_image && (
                    <img
                      src={activeProjectDetail.cover_image}
                      alt={activeProjectDetail.name}
                      className="w-12 h-9 rounded-md object-cover shrink-0 border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {activeProjectDetail.name} <span className="font-normal text-slate-500">({activeProjectDetail.region}{activeProjectDetail.sub_region ? ` · ${activeProjectDetail.sub_region}` : ''})</span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 truncate">
                      Teslimat: {activeProjectDetail.completion_date || 'Esnek'} · İlerleme: %{activeProjectDetail.construction_progress || 0} · Medya Havuzu: {activeProjectDetail.media_vault?.length || 0} dosya
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold shrink-0">
                  <Lock className="w-3 h-3" />
                  Çekim sırasında "{activeProjectDetail.name}" ve "{activeDeveloper.company_name}" adı otomatik gizlenir
                </span>
              </div>
            )}
          </div>

          {/* Units Grid */}
          {filteredUnits.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <Layers className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">Seçilen filtrelere uygun bağımsız ünite bulunamadı.</p>
              <p className="text-[11px] text-slate-400">Farklı bir proje seçebilir veya müsaitlik filtresini değiştirebilirsiniz.</p>
            </div>
          ) : (
            <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {filteredUnits.map((unit) => {
                const project = projectById.get(unit.project_id) || activeDeveloper.projects[0];
                const importedProp = findImportedProperty(activeDeveloper.store_id, unit);
                const forbidden = extractForbiddenBrandTerms(activeDeveloper, project);
                const photos = project ? collectUnitWhiteLabelMedia(project, unit, forbidden) : [];
                const previewImg = photos[0]?.url || project?.cover_image || '';
                const isAvailable = unit.status === 'available';

                return (
                  <div
                    key={unit.id}
                    className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2.5 transition-all ${
                      importedProp
                        ? 'border-emerald-300 bg-emerald-50/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Top Row: Thumbnail + Unit Details */}
                      <div className="flex gap-2.5">
                        <div className="w-24 h-20 rounded-lg bg-slate-100 overflow-hidden shrink-0 relative border border-slate-200">
                          {previewImg ? (
                            <img
                              src={previewImg}
                              alt={unit.unit_type}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <ImageIcon className="w-6 h-6" />
                            </div>
                          )}
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-bold">
                            {photos.length} Foto
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[10.5px] font-black text-slate-900 truncate">
                              {unit.unit_number}
                            </span>
                            {importedProp ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold shrink-0">
                                <Check className="w-2.5 h-2.5" />
                                Portföyümde
                              </span>
                            ) : isAvailable ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold shrink-0">
                                Müsait
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                                {unit.status === 'optioned' ? 'Opsiyonlu' : 'Satıldı'}
                              </span>
                            )}
                          </div>

                          <div className="text-xs font-bold text-slate-900 truncate" title={unit.unit_type}>
                            {unit.unit_type}
                          </div>

                          <div className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                            <span>
                              {project?.region || 'Girne'}
                              {project?.sub_region ? ` · ${project.sub_region}` : ''}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-0.5">
                            <span className="text-xs font-black text-slate-950 font-mono">
                              {formatPrice(unit.price, unit.currency)}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500">
                              {unit.gross_sqm} m² Brüt · {unit.net_sqm} m² Net
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Metadata Strip (Internal Developer Context) */}
                      <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/70 text-[10px] text-slate-600">
                        <span className="truncate">
                          <span className="font-bold text-slate-800">{project?.name}</span> · {unit.block_name} / {unit.floor_level}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-500 truncate max-w-[120px]">
                          {unit.view_direction || 'Deniz & Peyzaj'}
                        </span>
                      </div>
                    </div>

                    {/* Action Row */}
                    {importedProp ? (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-emerald-200/70">
                        <button
                          type="button"
                          onClick={() => onEditExisting(importedProp)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-[11px] font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>İlanımı Düzenle</span>
                        </button>
                        <a
                          href={buildPublicPropertyUrl(importedProp.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Web'de Gör</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => openWhiteLabelStudio(activeDeveloper, unit)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Wand2 className="w-3 h-3" />
                          <span>Markasız İncele &amp; Çek</span>
                        </button>
                        <button
                          type="button"
                          disabled={!isAvailable || quickPullingUnitId === unit.id}
                          onClick={() => handleQuickPullUnit(activeDeveloper, unit)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                          title="Markasız olarak 1 tıkla portföye ekle ve web sitende yayına al"
                        >
                          {quickPullingUnitId === unit.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Download className="w-3 h-3" />
                          )}
                          <span>Hızlı Yayınla</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WHITE-LABEL IMPORT & PUBLISH STUDIO MODAL (Viewport-Fit per AGENTS.md §15) */}
      {studioTarget && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          onClick={() => !isPublishing && setStudioTarget(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Modal Header — High Contrast Dark Slate */}
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" />
                    White-Label Portföy Çekim Stüdyosu
                  </span>
                  <span className="text-[10px] font-mono text-slate-300">
                    Hedef Vitrin: {resolvedAgencyName}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-white mt-0.5 truncate">
                  Geliştirici Markasını Gizle &amp; Kendi Web Sitemde Yayına Al
                </h3>
              </div>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setStudioTarget(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-3.5">
              {/* Internal Source Comparison Strip (Hidden from Public Website) */}
              <div className="rounded-xl bg-slate-900 text-white p-3 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Lock className="w-3 h-3" />
                    Sadece Ofis İçi Kaynak (Web Sitesinde Gizlenir)
                  </div>
                  <div className="text-xs font-bold text-white">
                    {studioTarget.developer.company_name} · {studioTarget.project.name}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Kapı No: <span className="font-mono font-bold text-white">{studioTarget.unit.unit_number}</span> · {studioTarget.unit.block_name} / {studioTarget.unit.floor_level} · Sözleşme: {studioTarget.developer.contract?.contract_number || 'AKTİF'}
                  </div>
                </div>
                <div className="space-y-1 md:border-l md:border-slate-700 md:pl-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    <Sparkles className="w-3 h-3" />
                    Acente Hakediş &amp; Koruma
                  </div>
                  <div className="text-xs font-bold text-white">
                    Komisyon: %{studioTarget.developer.contract?.commission_rate ?? studioTarget.developer.default_commission_rate}
                    {(studioTarget.developer.contract?.bonus_commission_rate ?? studioTarget.developer.bonus_commission_rate) > 0
                      ? ` + %${studioTarget.developer.contract?.bonus_commission_rate ?? studioTarget.developer.bonus_commission_rate} Hacim Bonusu`
                      : ''}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Bu kaynak bilgisi yalnızca emlak ofisi CRM kartınızda saklanır; müşteri ilanında görünmez.
                  </div>
                </div>
              </div>

              {/* Live Brand Leak Guard */}
              {activeBrandLeaks.length === 0 ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Marka Sızıntısı Yok — "{studioTarget.developer.company_name}" ve "{studioTarget.project.name}" ifadeleri tamamen temizlendi.
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                    %100 White-Label
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Dikkat: İlan metninde geliştirici/proje markası tespit edildi ({activeBrandLeaks.join(', ')}).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoCleanBrandLeaks}
                    className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Otomatik Temizle
                  </button>
                </div>
              )}

              {/* Editable Agency Public Listing Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Web Sitenizde Görünecek Markasız İlan Başlığı
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                {/* Bounded Compact Inputs Row (AGENTS.md §13) */}
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="w-44">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Satış Fiyatı &amp; Kur</label>
                    <div className="flex">
                      <input
                        type="number"
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(Number(e.target.value))}
                        className="w-28 px-2.5 py-1.5 rounded-l-lg border border-r-0 border-slate-300 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                      <select
                        value={draftCurrency}
                        onChange={(e) => setDraftCurrency(e.target.value)}
                        className="w-16 px-1.5 py-1.5 rounded-r-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900"
                      >
                        <option value="GBP">GBP</option>
                        <option value="EUR">EUR</option>
                        <option value="USD">USD</option>
                        <option value="TRY">TRY</option>
                      </select>
                    </div>
                  </div>

                  <div className="w-36">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Acente Ref No</label>
                    <input
                      type="text"
                      value={draftRefNo}
                      onChange={(e) => setDraftRefNo(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900"
                    />
                  </div>

                  <div className="w-28">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Bölge</label>
                    <select
                      value={draftRegion}
                      onChange={(e) => setDraftRegion(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900"
                    >
                      <option value="Girne">Girne</option>
                      <option value="İskele">İskele</option>
                      <option value="Lefkoşa">Lefkoşa</option>
                      <option value="Gazimağusa">Gazimağusa</option>
                      <option value="Lefke">Lefke</option>
                      <option value="Güzelyurt">Güzelyurt</option>
                    </select>
                  </div>

                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Alt Bölge / Semt</label>
                    <input
                      type="text"
                      value={draftSubRegion}
                      onChange={(e) => setDraftSubRegion(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
                    />
                  </div>

                  <div className="w-24">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Oda</label>
                    <input
                      type="text"
                      value={draftRoomCount}
                      onChange={(e) => setDraftRoomCount(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
                    />
                  </div>

                  <div className="w-24">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Brüt m²</label>
                    <input
                      type="number"
                      value={draftGrossSqm}
                      onChange={(e) => setDraftGrossSqm(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900"
                    />
                  </div>

                  <div className="w-24">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Net m²</label>
                    <input
                      type="number"
                      value={draftNetSqm}
                      onChange={(e) => setDraftNetSqm(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Markasız İlan Açıklaması ({resolvedAgencyName} İmzalı)
                  </label>
                  <textarea
                    rows={6}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                {/* White-Label Media Picker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
                      Web Sitenize Aktarılacak Temiz Görseller ({selectedPhotos.length}/{availablePhotos.length} Seçili)
                    </label>
                    {availablePhotos.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPhotos(
                            selectedPhotos.length === availablePhotos.length
                              ? []
                              : availablePhotos.map((p) => p.url)
                          )
                        }
                        className="text-[10.5px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {selectedPhotos.length === availablePhotos.length ? 'Seçimi Temizle' : 'Tümünü Seç'}
                      </button>
                    )}
                  </div>

                  {availablePhotos.length === 0 ? (
                    <div className="p-3 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-[11px] text-slate-500 text-center">
                      Bu ünite için ek görsel bulunamadı; ilan kaydedildikten sonra kendi görsellerinizi ekleyebilirsiniz.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                      {availablePhotos.map((photo, idx) => {
                        const isChecked = selectedPhotos.includes(photo.url);
                        return (
                          <button
                            key={`${photo.url}_${idx}`}
                            type="button"
                            onClick={() =>
                              setSelectedPhotos((prev) =>
                                prev.includes(photo.url)
                                  ? prev.filter((u) => u !== photo.url)
                                  : [...prev, photo.url]
                              )
                            }
                            className={`relative rounded-lg overflow-hidden border-2 aspect-[4/3] group cursor-pointer transition-all ${
                              isChecked ? 'border-emerald-600 ring-2 ring-emerald-500/20' : 'border-slate-200 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt={photo.label}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-slate-950/80 text-white text-[8.5px] font-bold">
                              {photo.sourceTag}
                            </span>
                            <span
                              className={`absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center ${
                                isChecked ? 'bg-emerald-600 text-white' : 'bg-white/90 text-slate-400 border border-slate-300'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Modal Footer */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
              <div className="text-[10.5px] text-slate-500 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Yayınlandığında ilan doğrudan <strong className="text-slate-800">{resolvedAgencyName}</strong> web sitesinde görünür.</span>
              </div>
              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => setStudioTarget(null)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => handlePublishFromStudio(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-900 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>İlan Formunda Özelleştir</span>
                </button>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => handlePublishFromStudio(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-sm cursor-pointer"
                >
                  {isPublishing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>Markasız Çek &amp; Web'de Yayınla</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RealEstateB2BProjectHub;
