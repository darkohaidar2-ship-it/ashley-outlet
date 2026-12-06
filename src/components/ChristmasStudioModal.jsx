import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Download,
  Sparkles,
  Wand2,
  SlidersHorizontal,
  Image as ImageIcon,
  Upload,
  Check,
  Palette,
  RefreshCw,
  AlertTriangle,
  KeyRound,
  Sofa,
  Coffee,
  Layers
} from 'lucide-react';
import {
  FORMAT_DIMENSIONS,
  POSTER_TEMPLATES,
  loadRenderableImage,
  renderChristmasPoster,
  imageToCompressedBase64,
} from '../utils/christmasPosterRenderer';

const AI_SCENES = [
  {
    id: 'ai_podium',
    labelKu: 'لەسەر سەکۆی کریسمس (ئێکسسوارات و سێپایە)',
    stageImage: '/christmas/podium-stage.jpg',
    buildPrompt: (name) =>
      `Take the exact furniture/accessory product "${name || 'item'}" from the first image and place it naturally on top of the white circular 3D Christmas podium in the second reference image. Preserve the product's exact design, texture, wood grain, fabric color, and proportions 100% faithfully. Add realistic studio contact shadows and soft reflection beneath the product on the podium surface, matching the cool light studio ambiance and festive green pine foliage. Clean bottom edges with no placeholder website text watermark.`,
  },
  {
    id: 'ai_velvet',
    labelKu: 'هۆڵی مەخمەڵی سوور و ئاڵتونی (قەنەفە و ژوور)',
    stageImage: '/christmas/velvet-luxury.jpg',
    buildPrompt: (name) =>
      `Place the exact luxury furniture piece "${name || 'sofa/furniture'}" from the first image seamlessly into an ultra-luxury deep velvet crimson and metallic gold Christmas showroom inspired by the aesthetic, warm golden lighting, wreath, velvet floor, and golden ornaments of the second reference image. Keep the furniture's exact shape, upholstery, and color 100% intact. Photorealistic architectural digest interior photography, soft natural shadows, no placeholder lorem ipsum text.`,
  },
  {
    id: 'ai_winter_room',
    labelKu: 'نماییشگای لوکسی زستانە و سنەوبەری سەری ساڵ',
    stageImage: null,
    buildPrompt: (name) =>
      `Place the exact furniture item "${name || 'furniture'}" from the provided image inside a warm high-end luxury showroom during Christmas & New Year season: softly lit decorated pine tree in the background bokeh, warm architectural wood floor, subtle snow outside large floor-to-ceiling windows, realistic contact shadow and warm ambient golden highlights on the furniture. Do not alter the furniture design or color.`,
  },
];

export default function ChristmasStudioModal({
  isOpen,
  onClose,
  initialModel = null,
  models = [],
  categories = [],
  collections = [],
  logoUrl = '',
  currency = '$',
  lang = 'ku',
  seasonalTheme = 'classic',
  setSeasonalTheme,
}) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [engineMode, setEngineMode] = useState('canvas'); // 'canvas' | 'ai'
  const [selectedModelId, setSelectedModelId] = useState(() => initialModel?.id || models[0]?.id || '');
  const [modelSearch, setModelSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('all'); // 'all' | 'furniture' | 'accessory'
  const [customUploadUrl, setCustomUploadUrl] = useState('');

  // Canvas Studio Controls
  const [templateId, setTemplateId] = useState('podium');
  const [format, setFormat] = useState('story');
  const [blendMode, setBlendMode] = useState('cutout');
  const [cutoutTolerance, setCutoutTolerance] = useState(28);
  const [productScale, setProductScale] = useState(0.78);
  const [offsetY, setOffsetY] = useState(0.06);
  const [headline, setHeadline] = useState('CHRISTMAS SALE');
  const [subHeadline, setSubHeadline] = useState('ئۆفەری تایبەتی کریسمس و سەری ساڵ');
  const [showPrice, setShowPrice] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
  const [isRendering, setIsRendering] = useState(false);

  // AI Stage Controls (Idea 1 - Gemini API)
  const [aiSceneId, setAiSceneId] = useState('ai_podium');
  const [aiCustomPrompt, setAiCustomPrompt] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('ashley_gemini_api_key') || '' : ''
  );
  const [serverKeyReady, setServerKeyReady] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResultDataUrl, setAiResultDataUrl] = useState('');

  // Sync selectedModelId whenever modal opens on a new product
  useEffect(() => {
    if (isOpen && initialModel?.id) {
      setSelectedModelId(initialModel.id);
      setCustomUploadUrl('');
      setAiResultDataUrl('');
      setAiError('');
    } else if (isOpen && !selectedModelId && models.length > 0) {
      setSelectedModelId(models[0].id);
    }
  }, [isOpen, initialModel?.id]);

  // Check if Vercel server already has GEMINI_API_KEY configured
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/ai-stage')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res && typeof res.configured === 'boolean') {
          setServerKeyReady(res.configured);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const activeModel = useMemo(() => {
    if (customUploadUrl) {
      const base = models.find((m) => m.id === selectedModelId) || initialModel || {};
      return { ...base, image: customUploadUrl };
    }
    return models.find((m) => m.id === selectedModelId) || initialModel || models[0] || {};
  }, [models, selectedModelId, initialModel, customUploadUrl]);

  const filteredModels = useMemo(() => {
    return (models || []).filter((m) => {
      if (kindFilter === 'accessory') {
        const isSmall =
          m.categoryId === 'cat-sehpa' ||
          m.categoryId === 'cat-tv-vitrine' ||
          /sehpa|table|سێپایە|تەپڵەک|فاترین|تیڤی|lamp|decor/i.test(`${m.name} ${m.notes || ''}`);
        if (!isSmall) return false;
      } else if (kindFilter === 'furniture') {
        const isLarge =
          m.categoryId === 'cat-1789155949761' ||
          m.categoryId === 'cat-1789142347391' ||
          m.categoryId === 'cat-1792925556263' ||
          m.categoryId === 'cat-dining-room';
        if (!isLarge) return false;
      }
      if (modelSearch.trim()) {
        const q = modelSearch.toLowerCase();
        return (
          (m.name || '').toLowerCase().includes(q) ||
          (m.sku || '').toLowerCase().includes(q) ||
          (m.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [models, kindFilter, modelSearch]);

  const categoryName = useMemo(() => {
    const cat = categories.find((c) => c.id === activeModel?.categoryId);
    if (!cat) return '';
    return lang === 'ar' ? cat.name_ar || cat.name : lang === 'en' ? cat.name_en || cat.name : cat.name_ku || cat.name;
  }, [categories, activeModel?.categoryId, lang]);

  const collectionName = useMemo(() => {
    const col = collections.find((c) => c.id === activeModel?.collectionId);
    return col?.name || '';
  }, [collections, activeModel?.collectionId]);

  // Keep editable AI prompt updated cleanly when user changes AI scene or product
  useEffect(() => {
    const scene = AI_SCENES.find((s) => s.id === aiSceneId) || AI_SCENES[0];
    setAiCustomPrompt(scene.buildPrompt(activeModel?.name));
  }, [aiSceneId, activeModel?.name]);

  // Auto-render Canvas whenever any visual control changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const runRender = async () => {
      setIsRendering(true);
      try {
        const tpl = POSTER_TEMPLATES.find((t) => t.id === templateId) || POSTER_TEMPLATES[0];
        const productSrc = activeModel?.image || '';
        const [productImg, stageImg, logoImg, aiBackgroundImg] = await Promise.all([
          !aiResultDataUrl && productSrc ? loadRenderableImage(productSrc) : Promise.resolve(null),
          !aiResultDataUrl && tpl.stageImage ? loadRenderableImage(tpl.stageImage) : Promise.resolve(null),
          logoUrl ? loadRenderableImage(logoUrl) : loadRenderableImage('/app-logo.jpg'),
          engineMode === 'ai' && aiResultDataUrl ? loadRenderableImage(aiResultDataUrl) : Promise.resolve(null),
        ]);

        if (cancelled || !canvasRef.current) return;

        await renderChristmasPoster({
          canvas: canvasRef.current,
          templateId,
          format,
          productImg,
          stageImg,
          logoImg,
          model: activeModel,
          categoryName,
          collectionName,
          headline,
          subHeadline,
          blendMode,
          cutoutTolerance,
          productScale,
          offsetY,
          showPrice,
          showFooter,
          currency,
          aiBackgroundImg,
        });
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    };

    const timer = setTimeout(runRender, 35);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    isOpen,
    engineMode,
    aiResultDataUrl,
    templateId,
    format,
    activeModel,
    categoryName,
    collectionName,
    logoUrl,
    headline,
    subHeadline,
    blendMode,
    cutoutTolerance,
    productScale,
    offsetY,
    showPrice,
    showFooter,
    currency,
  ]);

  if (!isOpen) return null;

  const handleSelectTemplate = (tpl) => {
    setTemplateId(tpl.id);
    setBlendMode(tpl.defaultBlend);
    setProductScale(tpl.defaultScale);
    setOffsetY(tpl.defaultOffsetY);
    if (engineMode === 'ai' && !aiResultDataUrl) {
      setEngineMode('canvas');
    }
  };

  const applyCategoryFitPreset = (presetType) => {
    setEngineMode('canvas');
    if (presetType === 'accessory') {
      setTemplateId('podium');
      setBlendMode('cutout');
      setProductScale(0.72);
      setOffsetY(0.08);
    } else {
      setTemplateId('velvet');
      setBlendMode('frame');
      setProductScale(0.90);
      setOffsetY(0.0);
    }
  };

  const handleCustomPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomUploadUrl(url);
    setAiResultDataUrl('');
  };

  const handleSaveApiKey = (val) => {
    setGeminiApiKey(val);
    if (typeof window !== 'undefined') {
      if (val.trim()) {
        localStorage.setItem('ashley_gemini_api_key', val.trim());
      } else {
        localStorage.removeItem('ashley_gemini_api_key');
      }
    }
  };

  const handleGenerateAI = async () => {
    if (!activeModel?.image) {
      setAiError('ئەم مۆدێلە وێنەی نییە — تکایە مۆدێلێک هەڵبژێرە یان وێنە بار بکە.');
      return;
    }

    setAiGenerating(true);
    setAiError('');
    try {
      const scene = AI_SCENES.find((s) => s.id === aiSceneId) || AI_SCENES[0];
      const dims = FORMAT_DIMENSIONS[format] || FORMAT_DIMENSIONS.story;
      const productPayload = await imageToCompressedBase64(activeModel.image, 1200);
      const stagePayload = scene.stageImage ? await imageToCompressedBase64(scene.stageImage, 1200) : null;

      const reqPayload = {
        prompt: aiCustomPrompt,
        productImageBase64: productPayload.base64,
        productMimeType: productPayload.mimeType,
        stageImageBase64: stagePayload?.base64 || null,
        stageMimeType: stagePayload?.mimeType || 'image/jpeg',
        aspectRatio: dims.ratio,
        apiKey: geminiApiKey.trim() || undefined,
      };

      const resp = await fetch('/api/ai-stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqPayload),
      });

      // If running plain Vite dev server (/api returns 404) & user entered a local key, call Gemini REST directly
      if (resp.status === 404 && geminiApiKey.trim()) {
        const directRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {
            'x-goog-api-key': geminiApiKey.trim(),
            'Content-Type': 'application/json',
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model: 'gemini-nano-banana-2.1',
            input: [
              { type: 'text', text: aiCustomPrompt },
              { type: 'image', mime_type: productPayload.mimeType, data: productPayload.base64 },
              ...(stagePayload ? [{ type: 'image', mime_type: stagePayload.mimeType, data: stagePayload.base64 }] : []),
            ],
            response_format: { type: 'image', aspect_ratio: dims.ratio, image_size: '2K' },
          }),
        });
        const directJson = await directRes.json();
        if (!directRes.ok) {
          throw new Error(directJson?.error?.message || `Gemini HTTP ${directRes.status}`);
        }
        let imgOut = null;
        for (const step of directJson?.steps || []) {
          if (step?.type === 'model_output') {
            for (const part of step.content || []) {
              if (part?.type === 'image' && part?.data) {
                imgOut = `data:${part.mime_type || 'image/png'};base64,${part.data}`;
              }
            }
          }
        }
        if (!imgOut) throw new Error('Gemini وێنەی نەگەڕاندەوە.');
        setAiResultDataUrl(imgOut);
        return;
      }

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.message || data?.error || `HTTP ${resp.status}`);
      }

      setAiResultDataUrl(`data:${data.mimeType || 'image/png'};base64,${data.imageData}`);
    } catch (err) {
      setAiError(err.message || 'هەڵە لە پەیوەندیکردن بە Gemini API');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleDownload = (ext = 'png') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = ext === 'webp' ? 'image/webp' : 'image/png';
    const dataUrl = canvas.toDataURL(mime, 0.94);
    const link = document.createElement('a');
    const cleanName = (activeModel?.name || 'ashley-christmas').replace(/[^\w\-\u0600-\u06FF]+/g, '-');
    link.download = `${cleanName}-christmas-${format}.${ext}`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1380px] bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-l from-[#5c0a12] via-[#7a0e19] to-[#111827] text-white flex items-center justify-between gap-3 flex-wrap shrink-0 border-b border-amber-400/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2">
                <span>ستۆدیۆی پۆستەر و دانانی سەری ساڵ (مۆبلیات و ئێکسسوارات)</span>
              </h2>
              <p className="text-[11px] text-amber-100/80">
                تاقیکردنەوەی هەموو بیرۆکەکان بەیەکەوە: دیزاینی خێرای Canvas + دانانی AI + گۆڕینی تێمی ماڵپەڕ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Idea 3 Quick Switcher right inside Studio too */}
            {setSeasonalTheme && (
              <div className="flex items-center bg-black/35 p-1 rounded-xl border border-white/15 text-[11px] font-bold">
                <span className="px-2 text-amber-300 hidden sm:inline">تێمی ماڵپەڕ:</span>
                {[
                  { id: 'classic', label: 'ئاسایی' },
                  { id: 'christmas_velvet', label: '🎄 مەخمەڵی' },
                  { id: 'christmas_frost', label: '❄️ بەفراوی' },
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setSeasonalTheme(th.id)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      seasonalTheme === th.id
                        ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white transition-colors cursor-pointer"
              title="داخستن"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Split: Controls & Live Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Right Panel (RTL First Column): Product + Engine + Controls */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-e border-slate-200 bg-slate-50/70 overflow-y-auto p-4 space-y-4">
            {/* 1. Product Picker with Quick Furniture vs Accessory Filter */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-rose-700" />
                  <span>١. هەڵبژاردنی کاڵا ({filteredModels.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>وێنەی تایبەت</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomPhotoUpload}
                  className="hidden"
                />
              </div>

              {/* Filter Furniture vs Accessories for Easy Comparison */}
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                {[
                  { id: 'all', label: 'هەموو' },
                  { id: 'furniture', label: '🛋️ مۆبلیات' },
                  { id: 'accessory', label: '☕ ئێکسسوارات' },
                ].map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKindFilter(k.id)}
                    className={`py-1.5 px-2 rounded-xl border transition-all cursor-pointer ${
                      kindFilter === k.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="search"
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder="گەڕان بۆ مۆدێل..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-rose-500 outline-none"
                />
                <select
                  value={activeModel?.id || ''}
                  onChange={(e) => {
                    setSelectedModelId(e.target.value);
                    setCustomUploadUrl('');
                    setAiResultDataUrl('');
                  }}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:border-rose-500 outline-none"
                >
                  {filteredModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.salePrice ? `($${m.salePrice})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick 1-click presets comparing Furniture vs Accessories */}
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => applyCategoryFitPreset('accessory')}
                  className="flex-1 text-[11px] font-bold py-1.5 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>ڕێکخستنی ئێکسسوارات (لەسەر سەکۆ)</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyCategoryFitPreset('furniture')}
                  className="flex-1 text-[11px] font-bold py-1.5 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sofa className="w-3.5 h-3.5" />
                  <span>ڕێکخستنی مۆبلیاتی گەورە</span>
                </button>
              </div>
            </div>

            {/* 2. Engine Selector: Free Canvas Studio (Idea 2) vs Gemini AI Stage (Idea 1) */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-200/75 rounded-2xl">
              <button
                type="button"
                onClick={() => setEngineMode('canvas')}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  engineMode === 'canvas'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-4 h-4 text-emerald-600" />
                <span>بیرۆکەی ٢: ستۆدیۆی خۆڕایی</span>
              </button>
              <button
                type="button"
                onClick={() => setEngineMode('ai')}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  engineMode === 'ai'
                    ? 'bg-gradient-to-r from-[#7a0e19] to-amber-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wand2 className="w-4 h-4 text-amber-300" />
                <span>بیرۆکەی ١: AI وەک Flow</span>
              </button>
            </div>

            {/* Format Picker (shared by both modes) */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-2.5">
              <div className="text-xs font-black text-slate-800">٢. قەبارەی پۆستەر (Instagram / Catalog)</div>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(FORMAT_DIMENSIONS).map(([key, info]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFormat(key)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      format === key
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {info.labelKu}
                  </button>
                ))}
              </div>
            </div>

            {/* MODE A: FREE INSTANT CANVAS CONTROLS */}
            {engineMode === 'canvas' ? (
              <div className="space-y-3">
                {/* 4 Visual Templates */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-2.5">
                  <div className="text-xs font-black text-slate-800">٣. هەڵبژاردنی قاڵب (٤ شێوازی جیاواز)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {POSTER_TEMPLATES.map((tpl) => {
                      const active = templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tpl)}
                          className={`p-2.5 rounded-2xl border text-start transition-all cursor-pointer relative ${
                            active
                              ? 'border-rose-700 bg-rose-50/70 ring-2 ring-rose-500/20'
                              : 'border-slate-200 bg-slate-50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-black text-slate-900">{tpl.nameKu}</span>
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: tpl.accent }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{tpl.bestForKu}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Product Cutout / Blend & Position Controls */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <SlidersHorizontal className="w-4 h-4 text-rose-700" />
                    <span>٤. شێوازی بڕینی باگراوند و دانان</span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'cutout', label: 'بڕینی سپی (Cutout)' },
                      { id: 'multiply', label: 'تێکەڵکردن (Multiply)' },
                      { id: 'frame', label: 'چوارچێوەی لوکس' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBlendMode(b.id)}
                        className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          blendMode === b.id
                            ? 'bg-rose-700 text-white border-rose-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {blendMode === 'cutout' && (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                        <span>هەستیاری لابردنی سپی باگراوند</span>
                        <span>{cutoutTolerance}</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="55"
                        value={cutoutTolerance}
                        onChange={(e) => setCutoutTolerance(Number(e.target.value))}
                        className="w-full accent-rose-700"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                        <span>قەبارەی کاڵا</span>
                        <span>{Math.round(productScale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="45"
                        max="115"
                        value={Math.round(productScale * 100)}
                        onChange={(e) => setProductScale(Number(e.target.value) / 100)}
                        className="w-full accent-rose-700"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                        <span>بەرزی / نزمی</span>
                        <span>{Math.round(offsetY * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="-20"
                        max="20"
                        value={Math.round(offsetY * 100)}
                        onChange={(e) => setOffsetY(Number(e.target.value) / 100)}
                        className="w-full accent-rose-700"
                      />
                    </div>
                  </div>
                </div>

                {/* Headlines & Price Toggles */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs space-y-2.5">
                  <div className="text-xs font-black text-slate-800">٥. دەق و نرخ و لۆگۆ</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="ناونیشانی ئینگلیزی"
                      dir="ltr"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white outline-none"
                    />
                    <input
                      type="text"
                      value={subHeadline}
                      onChange={(e) => setSubHeadline(e.target.value)}
                      placeholder="تایتڵی کوردی"
                      className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-4 pt-1 text-xs font-bold text-slate-700">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPrice}
                        onChange={(e) => setShowPrice(e.target.checked)}
                        className="accent-rose-700 w-4 h-4"
                      />
                      <span>نیشاندانی نرخ و داشکاندن</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showFooter}
                        onChange={(e) => setShowFooter(e.target.checked)}
                        className="accent-rose-700 w-4 h-4"
                      />
                      <span>شریتی ناونیشانی ئاشڵی</span>
                    </label>
                  </div>
                </div>
              </div>
            ) : (
              /* MODE B: OFFICIAL GEMINI API SMART COMPOSITING (IDEA 1) */
              <div className="space-y-3">
                <div className="bg-white rounded-2xl p-3.5 border border-amber-200 shadow-2xs space-y-3">
                  <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Wand2 className="w-4 h-4 text-amber-600" />
                    <span>٣. هەڵبژاردنی دیمەنی AI (Gemini Nano Banana 2.1)</span>
                  </div>

                  <div className="space-y-1.5">
                    {AI_SCENES.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setAiSceneId(sc.id)}
                        className={`w-full p-2.5 rounded-xl border text-start text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                          aiSceneId === sc.id
                            ? 'bg-amber-50 border-amber-500 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                        }`}
                      >
                        <span>{sc.labelKu}</span>
                        {aiSceneId === sc.id && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      ڕێنمایی AI (Prompt - دەتوانیت دەستکاری بکەیت):
                    </label>
                    <textarea
                      rows={4}
                      dir="ltr"
                      value={aiCustomPrompt}
                      onChange={(e) => setAiCustomPrompt(e.target.value)}
                      className="w-full p-2.5 text-[11px] font-mono rounded-xl border border-slate-200 bg-slate-50 focus:bg-white outline-none"
                    />
                  </div>

                  {/* Optional BYOK key input if GEMINI_API_KEY isn't set on Vercel yet */}
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                      <span className="flex items-center gap-1">
                        <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                        <span>کلیلی Gemini API</span>
                      </span>
                      <span className={serverKeyReady ? 'text-emerald-600' : 'text-amber-600'}>
                        {serverKeyReady ? 'سێرڤەر ئامادەیە' : 'تاقیکردنەوەی ڕاستەوخۆ'}
                      </span>
                    </div>
                    <input
                      type="password"
                      dir="ltr"
                      value={geminiApiKey}
                      onChange={(e) => handleSaveApiKey(e.target.value)}
                      placeholder={
                        serverKeyReady
                          ? 'پێویست نییە (لە سێرڤەر کارایە) — یان کلیلی خۆت بنووسە'
                          : 'AIza... (لە Google AI Studio وەریبگرە، تەنها لەم براوزەرە هەڵدەگیرێت)'
                      }
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPrice}
                        onChange={(e) => setShowPrice(e.target.checked)}
                        className="accent-rose-700 w-4 h-4"
                      />
                      <span>لکاندنی نرخ و لۆگۆ بەسەر وێنەی AI</span>
                    </label>
                  </div>

                  {aiError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={aiGenerating}
                      onClick={handleGenerateAI}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#7a0e19] to-amber-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {aiGenerating ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>چاوەڕێ بە... AI تێکەڵی دەکات</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4" />
                          <span>دروستکردن بە Gemini AI</span>
                        </>
                      )}
                    </button>

                    {aiResultDataUrl && (
                      <button
                        type="button"
                        onClick={() => setAiResultDataUrl('')}
                        className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        پاککردنەوە
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Left Panel (RTL Second Column): Live High-Res Canvas Preview & Downloads */}
          <div className="lg:col-span-7 bg-slate-900 flex flex-col items-center justify-between p-4 sm:p-6 overflow-hidden">
            <div className="w-full flex items-center justify-between gap-2 text-xs text-slate-300 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                <span className="font-bold">
                  {engineMode === 'ai' && aiResultDataUrl
                    ? 'ئەنجامی تێکەڵکردنی Gemini AI + ئامادە بۆ ستۆری'
                    : 'پیشاندانی ڕاستەوخۆ (Live HD Preview)'}
                </span>
              </div>
              {isRendering && <span className="text-[11px] text-amber-300 animate-pulse">نوێکردنەوە...</span>}
            </div>

            <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                className="max-h-full max-w-full w-auto h-auto rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-white/10 object-contain"
              />
            </div>

            <div className="w-full pt-4 flex items-center justify-center sm:justify-end gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleDownload('webp')}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>داگرتنی WebP (قەبارە بچووک)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('png')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-105 text-slate-950 text-xs font-black shadow-lg flex items-center gap-2 cursor-pointer transition-all"
              >
                <Download className="w-4 h-4" />
                <span>داگرتنی پۆستەری HD (PNG)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
