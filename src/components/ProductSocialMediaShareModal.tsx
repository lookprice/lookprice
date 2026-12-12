import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  X,
  Video,
  FileText,
  Layers,
  Film,
  Sliders,
} from "lucide-react";
import { Product } from "../types";
import {
  PosterConfig,
  ImageFitMode,
  StorySlideItem,
  loadPosterImage,
  renderPosterToCanvas,
  downloadPosterImage,
  recordPosterReel,
} from "../utils/posterCanvasEngine";
import { ProductSocialStagePreview } from "./socialShare/ProductSocialStagePreview";
import { ProductSocialSlidesPanel } from "./socialShare/ProductSocialSlidesPanel";
import {
  ProductSocialDesignPanel,
  ProductSocialCaptionPanel,
  TemplateTheme,
  AspectRatio,
  CaptionTone,
} from "./socialShare/ProductSocialDesignAndCaptionPanels";

interface ProductSocialMediaShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  branding?: any;
}

export const ProductSocialMediaShareModal: React.FC<ProductSocialMediaShareModalProps> = ({
  isOpen,
  onClose,
  product,
  branding
}) => {
  const { slug: urlSlug } = useParams<{ slug?: string }>();

  const formatSlugToTitle = (slugStr: string): string => {
    if (!slugStr) return "";
    const lowerSlug = slugStr.toLowerCase().trim();
    if (lowerSlug === 'gap-bilisim' || lowerSlug === 'gap_bilisim' || lowerSlug === 'gapbilisim') {
      return 'Gap Bilişim';
    }
    if (lowerSlug === 'lookprice') {
      return 'Seçkin Mağaza';
    }
    return slugStr
      .split(/[-_]/)
      .map(word => {
        if (!word) return "";
        let firstChar = word.charAt(0);
        if (firstChar === 'i') firstChar = 'İ';
        else if (firstChar === 'ı') firstChar = 'I';
        else if (firstChar === 'ş') firstChar = 'Ş';
        else if (firstChar === 'ç') firstChar = 'Ç';
        else if (firstChar === 'ğ') firstChar = 'Ğ';
        else if (firstChar === 'ü') firstChar = 'Ü';
        else if (firstChar === 'ö') firstChar = 'Ö';
        else firstChar = firstChar.toUpperCase();
        return firstChar + word.slice(1);
      })
      .join(" ");
  };

  const storeName = useMemo(() => {
    const candidateName = branding?.store_name || branding?.name;
    const activeSlug = urlSlug || branding?.slug || (branding as any)?.parent_slug;

    if (!candidateName || candidateName.toLowerCase().trim() === 'lookprice') {
      if (activeSlug && activeSlug.toLowerCase().trim() !== 'lookprice') {
        return formatSlugToTitle(activeSlug);
      }
      return 'Seçkin Mağaza';
    }
    return candidateName;
  }, [branding, urlSlug]);

  // Core Studio States
  const [outputMode, setOutputMode] = useState<'video' | 'image'>('video');
  const [selectedTheme, setSelectedTheme] = useState<TemplateTheme>('futuristic_studio');
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>('square');
  const [selectedTone, setSelectedTone] = useState<CaptionTone>('promo');
  const [rightTab, setRightTab] = useState<'slides' | 'design' | 'caption'>('slides');

  // Multi-Image Pool States
  const [imageUrlsPool, setImageUrlsPool] = useState<string[]>([]);
  const [loadedImageElements, setLoadedImageElements] = useState<HTMLImageElement[]>([]);
  const [focalZoom, setFocalZoom] = useState<number>(1.0);
  const [imageFitMode] = useState<ImageFitMode>('smart_center');

  // Interactive Slide Studio States
  const [slides, setSlides] = useState<StorySlideItem[]>([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [isGeneratingSlides, setIsGeneratingSlides] = useState<boolean>(false);
  const [customSlidePrompt, setCustomSlidePrompt] = useState<string>("");

  // AI Caption States
  const [captionText, setCaptionText] = useState<string>("");
  const [isGeneratingCaption, setIsGeneratingCaption] = useState<boolean>(false);

  // Video / Storyboard Reel States
  const [isPlayingVideo, setIsPlayingVideo] = useState<boolean>(true);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);

  // Utility States
  const [copySuccess, setCopySuccess] = useState(false);
  const [mobileTab, setMobileTab] = useState<'stage' | 'slides' | 'caption' | 'design'>('stage');
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const animationStartTimeRef = useRef<number | null>(null);

  const formatNumberVal = (val: any) => {
    if (val === undefined || val === null || val === '') return '0';
    const parsed = parseFloat(val);
    if (isNaN(parsed)) return '0';
    return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(parsed));
  };

  const currencySymbol = product?.currency === 'GBP' ? '£' : product?.currency === 'USD' ? '$' : product?.currency === 'EUR' ? '€' : '₺';
  const priceText = `${formatNumberVal(product?.price)} ${currencySymbol}`;
  const oldPriceText = product?.old_price && Number(product.old_price) > Number(product?.price)
    ? `${formatNumberVal(product.old_price)} ${currencySymbol}`
    : null;

  const discountPercentage = useMemo(() => {
    if (product?.price && product?.old_price && Number(product.old_price) > Number(product.price)) {
      return Math.round(((Number(product.old_price) - Number(product.price)) / Number(product.old_price)) * 100);
    }
    return 0;
  }, [product?.price, product?.old_price]);

  // 1. Collect all product images (image_url + images array + gallery)
  useEffect(() => {
    if (!product) return;
    const urls: string[] = [];
    if (product.image_url && typeof product.image_url === 'string') {
      urls.push(product.image_url);
    }
    const rawImages = (product as any)?.images || (product as any)?.gallery || (product as any)?.image_urls;
    if (Array.isArray(rawImages)) {
      for (const item of rawImages) {
        const u = typeof item === 'string' ? item : item?.url || item?.image_url;
        if (u && typeof u === 'string' && !urls.includes(u)) {
          urls.push(u);
        }
      }
    } else if (typeof rawImages === 'string' && rawImages.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(rawImages);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const u = typeof item === 'string' ? item : item?.url;
            if (u && !urls.includes(u)) urls.push(u);
          }
        }
      } catch (e) {}
    }

    setImageUrlsPool(urls);
  }, [product]);

  // 2. Load HTMLImageElements for all collected image URLs
  useEffect(() => {
    let active = true;
    if (imageUrlsPool.length === 0) {
      setLoadedImageElements([]);
      return;
    }

    Promise.all(
      imageUrlsPool.map((url) =>
        loadPosterImage(url).catch(() => null)
      )
    ).then((imgs) => {
      if (!active) return;
      const valid = imgs.filter((i): i is HTMLImageElement => i !== null);
      setLoadedImageElements(valid);
    });

    return () => {
      active = false;
    };
  }, [imageUrlsPool]);

  // 3. Generate AI Story Slides tailored to the product's actual title, category, description, and images
  const handleGenerateStorySlides = useCallback(async (customIdeaStr: string = "") => {
    if (!product) return;
    setIsGeneratingSlides(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/ai-social/generate-story-slides", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: product.name,
          description: product.description || "",
          category: product.category || "Genel",
          brand: product.brand || "",
          price: formatNumberVal(product.price),
          oldPrice: oldPriceText ? formatNumberVal(product.old_price) : null,
          currency: product.currency || 'TRY',
          imagesCount: Math.max(2, imageUrlsPool.length || 4),
          customPrompt: customIdeaStr
        })
      });
      const data = await res.json();
      if (Array.isArray(data.slides) && data.slides.length > 0) {
        setSlides(data.slides);
        setActiveSlideIndex(0);
      }
    } catch (e) {
      console.error("Story slides generation error:", e);
    } finally {
      setIsGeneratingSlides(false);
    }
  }, [product, oldPriceText, imageUrlsPool.length]);

  // Generate AI Social Caption
  const handleGenerateCaption = useCallback(async (toneToUse: CaptionTone = selectedTone) => {
    if (!product) return;
    setIsGeneratingCaption(true);
    try {
      const activeSlide = slides[activeSlideIndex] || slides[0];
      const token = localStorage.getItem("token");
      const res = await fetch("/api/ai-social/generate-caption", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          itemType: "product",
          title: product?.name,
          price: formatNumberVal(product?.price),
          oldPrice: oldPriceText ? formatNumberVal(product?.old_price) : null,
          currency: product?.currency || 'TRY',
          category: product?.category,
          brand: product?.brand,
          storeName: storeName,
          phone: branding?.phone || branding?.whatsapp_number,
          tone: toneToUse,
          campaignBadge: activeSlide?.badge || (discountPercentage > 0 ? `%${discountPercentage} İndirim` : "Özel Fırsat"),
          scenarioTitle: activeSlide?.headline || product?.name,
          scenarioDescription: activeSlide?.subtitle || product?.description
        })
      });

      const data = await res.json();
      if (data.caption) {
        setCaptionText(data.caption);
      }
    } catch (e) {
      console.error("Caption generation error:", e);
    } finally {
      setIsGeneratingCaption(false);
    }
  }, [product, oldPriceText, storeName, branding, selectedTone, slides, activeSlideIndex, discountPercentage]);

  // Initial load when modal opens
  useEffect(() => {
    if (isOpen && product) {
      handleGenerateStorySlides("");
      handleGenerateCaption('promo');
    }
  }, [isOpen, product?.id]);

  // Slide CRUD helpers
  const handleUpdateActiveSlide = (updates: Partial<StorySlideItem>) => {
    setSlides(prev => prev.map((s, idx) => idx === activeSlideIndex ? { ...s, ...updates } : s));
  };

  const handleAddSlide = () => {
    const newIdx = slides.length;
    const newSlide: StorySlideItem = {
      id: `slide-${Date.now()}`,
      imageIndex: newIdx % (imageUrlsPool.length || 1),
      kicker: "ÖZEL DETAY",
      headline: "YENİ AVANTAJ & ÖZELLİK",
      subtitle: "Ürünün öne çıkan pratik kullanım detayları",
      badge: "Sınırlı Stok",
      motion: 'zoom_in'
    };
    setSlides(prev => [...prev, newSlide]);
    setActiveSlideIndex(newIdx);
    setIsPlayingVideo(false);
  };

  const handleDeleteSlide = (indexToDelete: number) => {
    if (slides.length <= 1) return;
    setSlides(prev => prev.filter((_, idx) => idx !== indexToDelete));
    if (activeSlideIndex >= indexToDelete && activeSlideIndex > 0) {
      setActiveSlideIndex(prev => prev - 1);
    }
  };

  const handleMoveSlide = (fromIndex: number, direction: 'left' | 'right') => {
    const toIndex = direction === 'left' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= slides.length) return;
    setSlides(prev => {
      const next = [...prev];
      const temp = next[fromIndex];
      next[fromIndex] = next[toIndex];
      next[toIndex] = temp;
      return next;
    });
    setActiveSlideIndex(toIndex);
  };

  // Handle local extra image upload for multi-image pool
  const handleAddLocalImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (dataUrl) {
          setImageUrlsPool((prev) => [...prev, dataUrl]);
          handleUpdateActiveSlide({
            imageIndex: imageUrlsPool.length
          });
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // Poster Config Builder
  const posterConfig: PosterConfig = useMemo(() => {
    const currentSlide = slides[activeSlideIndex] || slides[0];
    return {
      aspectRatio: selectedRatio,
      template: selectedTheme,
      slides,
      activeSlideIndex,
      focalZoom,
      imageFitMode,
      storeName: storeName || "Seçkin Mağaza",
      kicker: currentSlide?.kicker || "ÖZEL SENARYO",
      headline: currentSlide?.headline || product?.name || "GERÇEK DENEYİM",
      badge: currentSlide?.badge || (discountPercentage > 0 ? `%${discountPercentage} İndirim` : "Orijinal Garanti"),
      title: product?.name || "Seçkin Ürün",
      price: priceText,
      oldPrice: oldPriceText,
      currencySymbol,
      imageElement: loadedImageElements[currentSlide?.imageIndex || 0] || loadedImageElements[0] || null,
      imageElements: loadedImageElements,
      brand: product?.brand || "",
      category: product?.category || "Genel Ürün",
      phone: branding?.phone || branding?.whatsapp_number || ""
    };
  }, [
    selectedRatio,
    selectedTheme,
    slides,
    activeSlideIndex,
    focalZoom,
    imageFitMode,
    storeName,
    product,
    discountPercentage,
    priceText,
    oldPriceText,
    currencySymbol,
    loadedImageElements,
    branding
  ]);

  // Render canvas
  const redrawCanvas = useCallback((progress?: number) => {
    if (canvasRef.current) {
      renderPosterToCanvas(canvasRef.current, {
        ...posterConfig,
        animationProgress: progress
      });
    }
  }, [posterConfig]);

  useEffect(() => {
    if (!isPlayingVideo || outputMode === 'image') {
      redrawCanvas(undefined);
    }
  }, [posterConfig, isPlayingVideo, outputMode, redrawCanvas]);

  // Multi-Slide Story Video Reel Loop (2 seconds per slide)
  useEffect(() => {
    if (isPlayingVideo && outputMode === 'video' && slides.length > 0) {
      const slideDuration = 2000;
      const totalDuration = slides.length * slideDuration;

      const loop = (timestamp: number) => {
        if (!animationStartTimeRef.current) animationStartTimeRef.current = timestamp;
        const elapsed = (timestamp - animationStartTimeRef.current) % totalDuration;
        const progress = Math.max(0.001, elapsed / totalDuration);
        setVideoProgress(progress);
        redrawCanvas(progress);

        const currentIdx = Math.min(slides.length - 1, Math.floor(progress * slides.length));
        setActiveSlideIndex(currentIdx);

        animationFrameRef.current = requestAnimationFrame(loop);
      };

      animationFrameRef.current = requestAnimationFrame(loop);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      animationStartTimeRef.current = null;
      setVideoProgress(0);
      redrawCanvas(undefined);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlayingVideo, outputMode, slides.length, redrawCanvas]);

  // Download Current Active Slide as High-Res 1080p PNG Poster
  const handleDownloadImage = async () => {
    if (!canvasRef.current) return;
    setIsDownloadingImage(true);
    try {
      renderPosterToCanvas(canvasRef.current, {
        ...posterConfig,
        animationProgress: undefined
      });
      const filename = `${storeName.replace(/\s+/g, '_')}_${(product?.name || 'urun').replace(/[^a-zA-Z0-9]/g, '_')}_Slayt_${activeSlideIndex + 1}_1080p.png`;
      await downloadPosterImage(canvasRef.current, filename);
    } catch (err) {
      console.error("Download image error:", err);
    } finally {
      setIsDownloadingImage(false);
    }
  };

  // Download Multi-Slide Storyboard Video Reel (.MP4 — Instagram, WhatsApp & TikTok Ready)
  const handleDownloadVideo = async () => {
    setIsExportingVideo(true);
    setExportProgress(0);
    try {
      const videoBlob = await recordPosterReel(posterConfig, (percent) => {
        setExportProgress(percent);
      });

      const url = URL.createObjectURL(videoBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${storeName.replace(/\s+/g, '_')}_${(product?.name || 'reel').replace(/[^a-zA-Z0-9]/g, '_')}_Instagram_Reels.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Video export error:", err);
    } finally {
      setIsExportingVideo(false);
      setExportProgress(0);
    }
  };

  const handleCopyCaption = () => {
    if (!captionText) return;
    navigator.clipboard.writeText(captionText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  if (!isOpen) return null;

  const activeSlide = slides[activeSlideIndex] || slides[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-xl animate-fade-in overflow-hidden">
      <div className="relative w-full max-w-6xl max-h-[96vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl text-white overflow-hidden">

        {/* COMPACT MODAL HEADER */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
              <Film className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                  AI Slayt & Video Reklam Stüdyosu
                </h3>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 uppercase tracking-wider hidden sm:inline-block">
                  {slides.length} Slaytlı Kurgu
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {product?.name} • {storeName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MOBILE NAVIGATION TABS */}
        <div className="lg:hidden flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-2 py-1.5 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMobileTab('stage')}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileTab === 'stage'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Önizleme</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('slides');
              setRightTab('slides');
            }}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileTab === 'slides'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Slayt Editörü</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('caption');
              setRightTab('caption');
            }}
            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileTab === 'caption'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Metin</span>
          </button>
        </div>

        {/* MAIN DUAL-COLUMN WORKSPACE (SINGLE UNIFIED SCROLL CONTEXT - NO DOUBLE SCROLLBARS) */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 pb-24 sm:pb-4 items-start">

          <ProductSocialStagePreview
            mobileTab={mobileTab}
            outputMode={outputMode}
            setOutputMode={setOutputMode}
            setIsPlayingVideo={setIsPlayingVideo}
            isPlayingVideo={isPlayingVideo}
            selectedRatio={selectedRatio}
            setSelectedRatio={setSelectedRatio}
            canvasRef={canvasRef}
            activeSlideIndex={activeSlideIndex}
            slides={slides}
            videoProgress={videoProgress}
            isExportingVideo={isExportingVideo}
            exportProgress={exportProgress}
            onDownloadVideo={handleDownloadVideo}
            isDownloadingImage={isDownloadingImage}
            onDownloadImage={handleDownloadImage}
            captionText={captionText}
            copySuccess={copySuccess}
            onCopyCaption={handleCopyCaption}
          />

          {/* RIGHT COLUMN: SLIDE TIMELINE & INTERACTIVE SLIDE INSPECTOR (5 COLS - NO NESTED SCROLLBAR) */}
          <div className={`lg:col-span-5 min-w-0 flex flex-col space-y-2.5 bg-slate-950/50 p-3 rounded-2xl border border-slate-800 ${mobileTab === 'stage' ? 'hidden lg:flex' : 'flex'}`}>

            {/* RIGHT PANEL NAVIGATION TABS */}
            <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setRightTab('slides');
                  setMobileTab('slides');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  rightTab === 'slides'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Slayt Editörü ({slides.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRightTab('design');
                  setMobileTab('design');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  rightTab === 'design'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Şablon & Tema</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRightTab('caption');
                  setMobileTab('caption');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  rightTab === 'caption'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Hazır Metin</span>
              </button>
            </div>

            {rightTab === 'slides' && (
              <ProductSocialSlidesPanel
                slides={slides}
                activeSlideIndex={activeSlideIndex}
                activeSlide={activeSlide}
                imageUrlsPool={imageUrlsPool}
                fileInputRef={fileInputRef}
                customSlidePrompt={customSlidePrompt}
                setCustomSlidePrompt={setCustomSlidePrompt}
                isGeneratingSlides={isGeneratingSlides}
                onSelectSlide={(idx) => {
                  setActiveSlideIndex(idx);
                  setIsPlayingVideo(false);
                }}
                onAddSlide={handleAddSlide}
                onMoveSlide={handleMoveSlide}
                onDeleteSlide={handleDeleteSlide}
                onUpdateActiveSlide={handleUpdateActiveSlide}
                onAddLocalImage={handleAddLocalImage}
                onGenerateStorySlides={handleGenerateStorySlides}
              />
            )}

            {rightTab === 'design' && (
              <ProductSocialDesignPanel
                selectedTheme={selectedTheme}
                setSelectedTheme={setSelectedTheme}
                focalZoom={focalZoom}
                setFocalZoom={setFocalZoom}
              />
            )}

            {rightTab === 'caption' && (
              <ProductSocialCaptionPanel
                selectedTone={selectedTone}
                onSelectTone={(t) => {
                  setSelectedTone(t);
                  handleGenerateCaption(t);
                }}
                captionText={captionText}
                setCaptionText={setCaptionText}
                isGeneratingCaption={isGeneratingCaption}
                onRegenerateCaption={() => handleGenerateCaption(selectedTone)}
                copySuccess={copySuccess}
                onCopyCaption={handleCopyCaption}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
