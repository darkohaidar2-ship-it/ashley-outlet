import React, { useState, useEffect } from 'react';
import { X, Printer, CheckCircle2, AlertCircle, Tag, Layers, FileText, ImageOff, Share2, Check, Download, ChevronLeft, ChevronRight, Maximize2, Sparkles, Heart } from 'lucide-react';
import { downloadModelImage } from '../services/imageExportService';
import { getStatusBadgeStyle } from '../utils/statusColors';
import { getOptimizedImageUrl } from '../utils/imageUrl';
import { useCachedImage } from '../utils/imageLocalCache';
import ProgressiveImage from './ProgressiveImage';

export default function ProductModal({
  model,
  models = [],
  onSelectModel,
  t,
  categoryName,
  collectionName,
  logoUrl,
  statusColors = {},
  isAdmin = false,
  hideBlackFridayStyle = true,
  isWishlisted = false,
  onToggleWishlist,
  onClose,
  onPrint,
  onOpenSlideshow,
  onOpenStudio
}) {
  const [copied, setCopied] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const heroUrl = getOptimizedImageUrl(model?.image, 'hero');
  const thumbUrl = getOptimizedImageUrl(model?.image, 'thumb');
  const { src: cachedHeroSrc } = useCachedImage(heroUrl);
  const { src: cachedThumbSrc } = useCachedImage(thumbUrl);

  const currentIndex = models.findIndex(m => m.id === model?.id);
  const hasMultiple = models.length > 1 && currentIndex !== -1 && Boolean(onSelectModel);

  const handlePrev = () => {
    if (!hasMultiple) return;
    const prevIdx = (currentIndex - 1 + models.length) % models.length;
    onSelectModel(models[prevIdx]);
  };

  const handleNext = () => {
    if (!hasMultiple) return;
    const nextIdx = (currentIndex + 1) % models.length;
    onSelectModel(models[nextIdx]);
  };

  // Keyboard Arrow navigation for Album browsing & Escape key handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        if (hasMultiple) {
          if (t?.dir === 'rtl') handlePrev();
          else handleNext();
        }
      } else if (e.key === 'ArrowLeft') {
        if (hasMultiple) {
          if (t?.dir === 'rtl') handleNext();
          else handlePrev();
        }
      } else if (e.key === 'Escape') {
        if (isLightboxOpen) {
          setIsLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasMultiple, currentIndex, models, t?.dir, isLightboxOpen]);

  if (!model) return null;

  const isBF = !hideBlackFridayStyle && Boolean(
    (model?.itemType || model?.sku || '').toLowerCase().includes('بلاک فرایدەی') ||
    (model?.itemType || model?.sku || '').toLowerCase().includes('black friday')
  );

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/?model=${model.id}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (e) {
      console.warn('Copy link error:', e);
    }
  };

  const hasDiscount = Boolean(
    model.originalPrice && 
    model.salePrice && 
    Number(model.salePrice) > 0 && 
    Number(model.originalPrice) > Number(model.salePrice)
  );
  const discountPercent = hasDiscount
    ? Math.round(((Number(model.originalPrice) - Number(model.salePrice)) / Number(model.originalPrice)) * 100)
    : 0;

  const isOutOfStock = !model.stock || model.stock <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-5 bg-black/75 backdrop-blur-sm animate-fadeIn no-print">
      <div className={`w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[94vh] sm:max-h-[92vh] ${
        isBF 
          ? 'bg-[#121217] border-2 border-orange-500/50 ring-1 ring-amber-400/30 text-white shadow-orange-950/40' 
          : 'bg-white text-slate-900 border border-slate-200'
      }`}>
        
        {/* Left Side: Large Uncropped Image with Ambient Glow & Full View Capability */}
        <div className={`relative md:w-7/12 lg:w-3/5 min-h-[300px] sm:min-h-[420px] md:min-h-[580px] flex items-center justify-center overflow-hidden p-3 sm:p-5 group ${
          isBF ? 'bg-black/90' : 'bg-slate-900/5'
        }`}>
          {model.image ? (
            <>
              {/* Soft luxury ambient background glow */}
              <div 
                className={`absolute inset-0 bg-cover bg-center filter blur-3xl scale-125 pointer-events-none -z-0 ${
                  isBF ? 'opacity-30' : 'opacity-20'
                }`}
                style={{ backgroundImage: `url(${cachedThumbSrc || thumbUrl})` }}
              />
              {isBF && (
                <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/20 via-amber-500/10 to-transparent blur-2xl pointer-events-none -z-0" />
              )}

              <div 
                className="max-h-[50vh] sm:max-h-[60vh] md:max-h-[78vh] w-full h-full flex items-center justify-center z-10 cursor-zoom-in drop-shadow-md select-none"
                onClick={() => setIsLightboxOpen(true)}
                title="کرتە بکە بۆ گەورەکردنی تەواوی وێنەکە لەسەر هەموو شاشە"
              >
                <ProgressiveImage
                  src={model.image}
                  alt={model.name}
                  preset="hero"
                  objectFit="contain"
                  className="max-h-[50vh] sm:max-h-[60vh] md:max-h-[78vh] max-w-full w-auto h-auto transition-transform duration-300 hover:scale-[1.015]"
                  containerClassName="bg-transparent"
                />
              </div>

              {/* Floating Fullscreen / Maximize button */}
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="absolute bottom-3 end-3 z-20 bg-black/60 hover:bg-black/85 text-white px-2.5 py-1.5 rounded-xl backdrop-blur-md transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                title="گەورەکردنی تەواوی وێنەکە"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">گەورەکردن</span>
              </button>
            </>
          ) : (
            <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-6 text-center select-none bg-slate-50">
              <div className="w-16 h-16 rounded-2xl bg-slate-200/80 flex items-center justify-center mb-3 text-slate-400">
                <ImageOff className="w-8 h-8" />
              </div>
              <span className="text-base font-bold text-slate-700 leading-snug">
                {t.noImage || 'ئەم مۆدێلە وێنەی نییە'}
              </span>
            </div>
          )}

          {discountPercent > 0 && (
            <div className="absolute top-4 start-4 bg-red-600 text-white font-black text-sm px-3 py-1.5 rounded-xl shadow-lg z-20">
              {discountPercent}% {t.saveDiscount}
            </div>
          )}

          {/* Previous / Next Navigation Chevrons for Album Browsing */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer z-20"
                title={t.previous || 'پێشوو'}
              >
                <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-md active:scale-95 cursor-pointer z-20"
                title={t.next || 'دواتر'}
              >
                <ChevronRight className="w-5 h-5 rtl:rotate-180" />
              </button>

              {/* Album Position Indicator */}
              <div className="absolute bottom-3 start-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md text-white/90 text-[10px] font-bold px-2.5 py-0.5 rounded-full z-20 select-none font-mono">
                {currentIndex + 1} / {models.length}
              </div>
            </>
          )}

          <button
            onClick={onClose}
            className="md:hidden absolute top-4 end-4 p-2 bg-white/80 backdrop-blur-md rounded-full text-slate-700 shadow-md z-20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Right Side: Details */}
        <div className={`md:w-5/12 lg:w-2/5 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto ${
          isBF ? 'bg-[#121217] text-white' : 'bg-white text-slate-900'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              {/* Ashley Brand Header */}
              <div className="flex items-center gap-2">
                {isBF ? (
                  <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-black border border-orange-500/50">
                    <span className="text-xs">👑</span>
                    <span className="font-extrabold text-xs tracking-tight text-white">ASHLEY</span>
                    <span className="animate-gold-shimmer text-black text-[9px] font-black px-1.5 py-0.2 rounded uppercase tracking-wider">
                      VIP BLACK FRIDAY
                    </span>
                  </div>
                ) : (
                  <>
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="h-6 max-w-[100px] object-contain rounded" />
                    ) : (
                      <div className="w-6 h-6 bg-red-600 rounded-md flex items-center justify-center text-white font-black text-xs">
                        A
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <span className="font-extrabold text-xs tracking-tight text-slate-900">
                        ASHLEY
                      </span>
                      <span className="bg-red-600 text-white text-[8px] font-bold px-1 py-0.2 rounded-xs uppercase">
                        OUTLET
                      </span>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={onClose}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  isBF ? 'text-neutral-400 hover:text-white hover:bg-neutral-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Breadcrumb */}
            <div className={`flex items-center gap-1.5 text-xs font-semibold mb-2 flex-wrap ${
              isBF ? 'text-neutral-400' : 'text-slate-400'
            }`}>
              <span className={isBF ? 'text-orange-400 font-bold' : ''}>{categoryName}</span>
              {collectionName && (
                <>
                  <span className={isBF ? 'text-neutral-600' : 'text-slate-300'}>•</span>
                  <span className={isBF ? 'text-amber-400 font-bold' : 'text-red-600 font-bold'}>{collectionName}</span>
                </>
              )}
              {model.itemType && !isBF && !(model.itemType || '').toLowerCase().includes('بلاک فرایدەی') && !(model.itemType || '').toLowerCase().includes('black friday') && (
                <>
                  <span>•</span>
                  <span 
                    className="px-2 py-0.5 rounded-lg font-bold text-xs shadow-2xs"
                    style={getStatusBadgeStyle(model.itemType, statusColors)}
                  >
                    {model.itemType}
                  </span>
                </>
              )}
            </div>

            {/* Model Name */}
            <h2 className={`text-xl font-bold leading-snug ${
              isBF ? 'text-white' : 'text-slate-900'
            }`}>
              {model.name}
            </h2>

            {/* Price Box */}
            <div className={`mt-5 p-4 rounded-2xl shadow-2xs ${
              isBF 
                ? 'bg-gradient-to-r from-[#171722] via-[#121218] to-[#0c0c10] border-2 border-orange-500/60 text-white shadow-lg' 
                : 'bg-slate-50 border border-slate-200/90'
            }`}>
              {hasDiscount ? (
                <>
                  {/* 1. Old Price */}
                  <div className={`flex items-center gap-2 text-xs font-bold mb-1 ${
                    isBF ? 'text-neutral-300' : 'text-slate-900'
                  }`}>
                    <span className={`text-[11px] font-medium ${isBF ? 'text-neutral-400' : 'text-slate-400'}`}>کۆن:</span>
                    <span className="font-mono font-bold text-rose-500 line-through decoration-rose-500">
                      {Number(model.originalPrice).toLocaleString()} {t.currency}
                    </span>
                    {discountPercent > 0 && (
                      <span className="text-[10px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded-md font-mono">
                        %{discountPercent}-
                      </span>
                    )}
                  </div>

                  {/* 2. New Sale Price */}
                  <div className="flex items-baseline gap-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${
                      isBF ? 'text-orange-400' : 'text-emerald-700'
                    }`}>
                      {isBF ? 'نرخی VIP:' : (t.outletPrice || 'نرخی نوێ:')}
                    </span>
                    <span className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${
                      isBF 
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-400' 
                        : 'text-emerald-600'
                    }`}>
                      {Number(model.salePrice).toLocaleString()}
                    </span>
                    <span className={`text-sm font-bold ${isBF ? 'text-amber-400' : 'text-emerald-700'}`}>{t.currency}</span>
                  </div>
                </>
              ) : (
                /* Single Active Price */
                <div>
                  <div className={`text-[11px] font-medium mb-1 ${isBF ? 'text-orange-400 font-bold' : 'text-slate-400'}`}>
                    {isBF ? '👑 نرخی تایبەتی VIP:' : (t.price || 'نرخ:')}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${
                      isBF 
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-400' 
                        : 'text-slate-900'
                    }`}>
                      {model.originalPrice && Number(model.originalPrice) > 0 
                        ? Number(model.originalPrice).toLocaleString() 
                        : (model.salePrice && Number(model.salePrice) > 0 ? Number(model.salePrice).toLocaleString() : '0')}
                    </span>
                    <span className={`text-sm font-bold ${isBF ? 'text-amber-400' : 'text-slate-500'}`}>{t.currency}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Stock Count & Item Status */}
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-medium ${isBF ? 'text-neutral-400' : 'text-slate-500'}`}>{t.stock}:</span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                  isOutOfStock
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : (isBF ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40' : 'bg-emerald-100 text-emerald-800')
                }`}>
                  {isOutOfStock ? (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      {t.outOfStock}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {model.stock} {t.piece}
                    </>
                  )}
                </span>
              </div>

              {model.itemType && !isBF && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500 font-medium">{t.itemStatus || 'دۆخی کاڵا'}:</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                    model.itemType === 'ستۆک'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : model.itemType === 'یەدەگ'
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : model.itemType === 'ئاوتلێت'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-purple-50 text-purple-800 border-purple-200'
                  }`}>
                    {model.itemType}
                  </span>
                </div>
              )}
            </div>

            {/* Notes & Dimensions */}
            {model.notes && (
              <div className="mt-4">
                <div className={`text-xs font-semibold mb-1 flex items-center gap-1 ${
                  isBF ? 'text-orange-400' : 'text-slate-500'
                }`}>
                  <FileText className="w-3.5 h-3.5" />
                  {t.notes}
                </div>
                <div className={`p-3 rounded-xl text-xs sm:text-sm leading-relaxed border whitespace-pre-line ${
                  isBF ? 'bg-neutral-900/90 border-orange-500/30 text-neutral-200' : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}>
                  {model.notes}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons: Print, Download Image & Share Link */}
          <div className={`mt-6 pt-4 border-t flex items-center gap-2 ${
            isBF ? 'border-neutral-800' : 'border-slate-100'
          }`}>
            <button
              onClick={() => onPrint(model)}
              className={`flex-1 py-3 px-4 font-bold rounded-2xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer ${
                isBF 
                  ? 'bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-500 text-black font-black hover:brightness-110 shadow-orange-950/40' 
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
              title="چاپکردن (PRINT)"
            >
              <Printer className={`w-5 h-5 ${isBF ? 'text-black' : ''}`} />
              <span className="text-sm font-black tracking-wide">PRINT</span>
            </button>
            {onToggleWishlist && (
              <button
                type="button"
                onClick={() => onToggleWishlist(model)}
                className={`p-3 rounded-2xl flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer border ${
                  isWishlisted
                    ? 'bg-rose-600 text-white border-amber-300 shadow-md'
                    : isBF
                      ? 'bg-neutral-900 hover:bg-neutral-800 text-rose-400 border-neutral-800'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200'
                }`}
                title={isWishlisted ? (t.removeFromWishlist || 'لابردن لە سەبەتەی دڵخواز') : (t.addToWishlist || 'زیادکردن بۆ سەبەتەی دڵخواز')}
                aria-label={t.wishlist || 'Wishlist'}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            )}
            {isAdmin && onOpenStudio && (
              <button
                type="button"
                onClick={() => onOpenStudio(model)}
                className={`py-3 px-3.5 rounded-2xl flex items-center justify-center gap-1.5 transition-all active:scale-98 shadow-2xs cursor-pointer font-bold text-xs ${
                  isBF
                    ? 'bg-gradient-to-r from-rose-700 to-amber-600 text-white hover:brightness-110'
                    : 'bg-gradient-to-r from-[#7a0e19] to-rose-700 hover:brightness-110 text-white'
                }`}
                title="دروستکردنی پۆستەری کریسمس و سەری ساڵ"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">پۆستەر 🎄</span>
              </button>
            )}
            {model.image && (
              <button
                onClick={() => downloadModelImage(model)}
                className={`p-3 rounded-2xl flex items-center justify-center transition-all active:scale-98 shadow-2xs cursor-pointer ${
                  isBF ? 'bg-neutral-900 hover:bg-neutral-800 text-amber-400 border border-neutral-800' : 'bg-slate-100 hover:bg-slate-200 text-purple-600'
                }`}
                title="داگرتنی وێنەکە بە ناوی مۆدێل"
              >
                <Download className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={handleCopyLink}
              className={`p-3 rounded-2xl flex items-center justify-center transition-all active:scale-98 shadow-2xs cursor-pointer ${
                isBF ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
              title="کۆپیکردنی بەستەری مۆدێل"
            >
              {copied ? (
                <Check className="w-5 h-5 text-emerald-500" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </button>
          </div>

        </div>

      </div>

      {/* FULLSCREEN LIGHTBOX (کە وێنەکە کرتەی لەسەر کرا بە تەواوی گەورە بکرێت بێ هیچ کەتکردنێک) */}
      {isLightboxOpen && model.image && (
        <div 
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-2 sm:p-4 animate-fadeIn select-none"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Lightbox Top Bar */}
          <div className="absolute top-3 inset-x-3 sm:top-5 sm:inset-x-6 z-20 flex items-center justify-between pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-2.5 bg-black/75 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/20 text-white shadow-xl">
              <span className="text-xs sm:text-sm font-black">{model.name}</span>
              {hasMultiple && (
                <span className="text-[11px] text-slate-400 font-mono">
                  ({currentIndex + 1} / {models.length})
                </span>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  downloadModelImage(model);
                }}
                className="p-2.5 bg-black/75 hover:bg-black/90 text-white rounded-2xl border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xl flex items-center gap-1.5 text-xs font-bold"
                title="داگرتنی وێنەی کامێرای ئەسڵی (٤-٥ مێگابایت)"
              >
                <Download className="w-4 h-4 text-purple-400" />
                <span className="hidden sm:inline">داگرتن (Full Res)</span>
              </button>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                className="p-2.5 bg-black/75 hover:bg-rose-600 text-white rounded-2xl border border-white/20 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-xl"
                title="داخستن (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Centered Giant Image (100% Uncropped with object-contain) */}
          <div 
            className="w-full h-full flex items-center justify-center p-2 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={cachedHeroSrc || heroUrl}
              alt={model.name}
              className="max-h-[88vh] max-w-[95vw] w-auto h-auto object-contain drop-shadow-2xl select-none"
              decoding="async"
            />
          </div>

          {/* Next / Prev Chevrons in Lightbox */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute start-3 sm:start-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/25 backdrop-blur-md flex items-center justify-center transition-all shadow-2xl active:scale-90 cursor-pointer z-20"
                title={t.previous || 'پێشوو'}
              >
                <ChevronLeft className="w-6 h-6 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute end-3 sm:end-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/25 backdrop-blur-md flex items-center justify-center transition-all shadow-2xl active:scale-90 cursor-pointer z-20"
                title={t.next || 'دواتر'}
              >
                <ChevronRight className="w-6 h-6 rtl:rotate-180" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
