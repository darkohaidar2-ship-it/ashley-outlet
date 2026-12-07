import React, { memo, useState, useRef } from 'react';
import { Printer, Edit3, Trash2, ImageOff, Sparkles, Gift, Heart } from 'lucide-react';
import { getStatusBadgeStyle } from '../utils/statusColors';
import { getOptimizedImageUrl } from '../utils/imageUrl';
import { preloadAndCacheImage } from '../utils/imageLocalCache';
import ProgressiveImage from './ProgressiveImage';

function ProductCard({
  model,
  t,
  categoryName,
  collectionName,
  isAdmin,
  statusColors = {},
  isBlackFriday = false,
  isChristmasModel = false,
  isWishlisted = false,
  seasonalTheme = 'christmas_velvet',
  onOpenDetails,
  onOpenSlideshow,
  onOpenStudio,
  onToggleChristmas,
  onToggleWishlist,
  onPrintSingle,
  onEdit,
  onDelete
}) {
  const isBF = isBlackFriday;
  const cardRef = useRef(null);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [isLeafHovered, setIsLeafHovered] = useState(false);
  const showChristmasLeaf = !isBF && seasonalTheme !== 'classic';

  // Pre-cache full image on hover/touch so modal opens instantaneously with 0ms delay
  const handlePreloadHero = () => {
    if (model.image) {
      preloadAndCacheImage(getOptimizedImageUrl(model.image, 'hero'));
    }
  };

  // GPU-smooth 3D mouse tilt without React re-renders
  const handleCardMouseMove = (e) => {
    if (!showChristmasLeaf || !cardRef.current) return;
    if (typeof window !== 'undefined' && !window.matchMedia?.('(pointer: fine)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    cardRef.current.style.setProperty('--rx', `${(-py * 8).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--ry', `${(px * 8).toFixed(2)}deg`);
  };

  const handleCardMouseEnter = () => {
    handlePreloadHero();
    setIsCardHovered(true);
  };

  const handleCardMouseLeave = () => {
    setIsCardHovered(false);
    setIsLeafHovered(false);
    if (cardRef.current) {
      cardRef.current.style.setProperty('--rx', '0deg');
      cardRef.current.style.setProperty('--ry', '0deg');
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

  // Dynamic 3D Pop-Out transform (extra dramatic when hovering the Pine Leaf itself)
  const cardTransformStyle = showChristmasLeaf
    ? {
        transform: isLeafHovered
          ? 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(-10px) scale(1.075)'
          : isCardHovered
            ? 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) translateY(-6px) scale(1.045)'
            : 'rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)',
      }
    : undefined;

  return (
    <div className={`christmas-card-stage relative ${isCardHovered || isLeafHovered ? 'z-30' : 'z-0'}`}>
      <div
        ref={cardRef}
        onMouseEnter={handleCardMouseEnter}
        onMouseMove={handleCardMouseMove}
        onMouseLeave={handleCardMouseLeave}
        onTouchStart={handlePreloadHero}
        style={cardTransformStyle}
        className={`christmas-card-3d group relative flex flex-col rounded-3xl p-2 ${
          isBF
            ? 'bg-gradient-to-b from-[#191922] via-[#14141b] to-[#0c0c10] border-2 border-orange-500/40 hover:border-amber-400 shadow-[0_8px_30px_rgba(0,0,0,0.6)] hover:shadow-[0_20px_50px_-10px_rgba(255,107,0,0.45)] text-white ring-1 ring-amber-400/20'
            : seasonalTheme === 'christmas_velvet'
              ? isLeafHovered
                ? 'bg-white border-2 border-amber-400 ring-2 ring-amber-300/60 shadow-[0_32px_68px_-14px_rgba(0,0,0,0.82),0_0_28px_rgba(251,191,36,0.38)] text-slate-900'
                : 'bg-white border border-rose-300/80 shadow-[0_8px_28px_-12px_rgba(0,0,0,0.5)] hover:border-amber-400 hover:shadow-[0_24px_52px_-14px_rgba(0,0,0,0.75),0_0_20px_rgba(251,191,36,0.25)] text-slate-900 ring-1 ring-amber-400/20'
              : seasonalTheme === 'christmas_frost'
                ? 'bg-white border border-sky-300/80 shadow-[0_6px_22px_-12px_rgba(2,132,199,0.24)] hover:border-rose-400 hover:shadow-[0_18px_40px_-16px_rgba(220,38,38,0.28)] text-slate-900'
                : 'bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-blue-200 hover:shadow-[0_20px_40px_-20px_rgba(37,99,235,0.35)] text-slate-900'
        }`}
      >
        {/* Interactive 3D Christmas Pine & Holly Leaf Ornament on Card Corner */}
        {showChristmasLeaf && (
          <div
            role="button"
            tabIndex={-1}
            aria-label="گەڵای کریسمس - پیشاندانی ٣ دووری"
            onMouseEnter={() => setIsLeafHovered(true)}
            onMouseLeave={() => setIsLeafHovered(false)}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(model);
            }}
            style={{
              transform: isLeafHovered
                ? 'translateZ(56px) scale(1.36) rotate(-12deg) translateY(-5px)'
                : isCardHovered
                  ? 'translateZ(40px) scale(1.18) rotate(-6deg) translateY(-2px)'
                  : 'translateZ(18px) scale(1) rotate(0deg)',
            }}
            className="christmas-leaf-ornament absolute -top-2.5 -end-2.5 z-30 cursor-pointer select-none pointer-events-auto drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)]"
            title="ماوس بخەرە سەر گەڵاکە بۆ گەورەبوونی ٣ دووری"
          >
            <svg width="46" height="46" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id={`leaf-a-${model.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#22c55e" />
                  <stop offset="55%" stopColor="#15803d" />
                  <stop offset="100%" stopColor="#064e3b" />
                </linearGradient>
                <linearGradient id={`leaf-b-${model.id}`} x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="60%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#022c22" />
                </linearGradient>
              </defs>
              {/* Back Pine Sprig */}
              <path
                d="M46 12 C34 10 22 18 16 30 C24 26 36 25 46 12 Z"
                fill={`url(#leaf-b-${model.id})`}
                stroke="#fde68a"
                strokeWidth="0.9"
                strokeOpacity="0.6"
              />
              {/* Main Sculpted Holly Leaf */}
              <path
                d="M52 24 C42 20 38 15 32 10 C31 18 25 22 18 24 C23 29 22 36 16 42 C24 41 31 44 36 52 C40 43 45 38 54 36 C49 32 49 28 52 24 Z"
                fill={`url(#leaf-a-${model.id})`}
                stroke="#14532d"
                strokeWidth="1.2"
              />
              {/* Leaf Vein Highlight */}
              <path d="M21 38 Q34 29 49 26" stroke="#86efac" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
              {/* Three 3D Crimson Glossy Berries */}
              <circle cx="38" cy="30" r="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
              <circle cx="36.5" cy="28.3" r="1.5" fill="#fecaca" />
              <circle cx="45.5" cy="35.5" r="4.5" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="0.8" />
              <circle cx="44.2" cy="34" r="1.3" fill="#fecaca" />
              <circle cx="34" cy="37.5" r="4.2" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
              <circle cx="32.8" cy="36.1" r="1.2" fill="#fee2e2" />
              {/* Subtle Gold Sparkle */}
              <path d="M51 12 L52.3 15 L55.3 16.3 L52.3 17.6 L51 20.6 L49.7 17.6 L46.7 16.3 L49.7 15 Z" fill="#fde047" />
            </svg>
          </div>
        )}

      {/* Image with badges */}
      <div
        onClick={() => onOpenDetails(model)}
        style={
          showChristmasLeaf
            ? {
                transform: isLeafHovered
                  ? 'translateZ(26px) scale(1.035)'
                  : isCardHovered
                    ? 'translateZ(18px) scale(1.02)'
                    : 'translateZ(0px) scale(1)',
              }
            : undefined
        }
        className={`christmas-card-layer-img relative aspect-square w-full rounded-[20px] overflow-hidden cursor-pointer flex items-center justify-center ${
          isBF ? 'bg-black/80 border border-orange-500/20' : 'bg-slate-100'
        }`}
      >
        {model.image ? (
          <ProgressiveImage
            src={model.image}
            alt={model.name}
            preset="card"
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            fallbackText={t.noImage || 'ئەم مۆدێلە وێنەی نییە'}
          />
        ) : (
          <div className={`w-full h-full flex flex-col items-center justify-center p-4 text-center select-none ${
            isBF ? 'bg-neutral-900/90 text-neutral-400' : 'bg-slate-50 text-slate-400'
          }`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 ${
              isBF ? 'bg-orange-500/10 text-orange-400' : 'bg-slate-200/70 text-slate-400'
            }`}>
              <ImageOff className="w-6 h-6" />
            </div>
            <span className={`text-xs font-bold leading-snug px-2 ${isBF ? 'text-neutral-300' : 'text-slate-600'}`}>
              {t.noImage || 'ئەم مۆدێلە وێنەی نییە'}
            </span>
          </div>
        )}

        {/* Black Friday VIP Animated Gold Shimmer Badge */}
        {isBF && (
          <>
            <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5 px-3 py-1 rounded-full shadow-lg border border-amber-300/60 animate-gold-shimmer text-black font-black text-[10px] tracking-wider uppercase">
              <span className="text-xs">👑</span>
              <span className="font-black tracking-wider text-[9.5px] drop-shadow-2xs">سێتی تەواو • FULL SET</span>
            </div>
            <div className="absolute top-2.5 end-2.5 bg-neutral-950/85 backdrop-blur-md border border-orange-500/50 text-orange-400 px-2 py-0.5 rounded-full text-[9px] font-black flex items-center gap-1 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping" />
              <span>بلاک فرایدەی VIP</span>
            </div>
          </>
        )}

        {/* Discount badge */}
        {!isBF && discountPercent > 0 && (
          <div className="absolute top-2.5 start-2.5 bg-amber-400 text-slate-900 font-black text-xs px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
            <span className="font-mono">{discountPercent}%-</span>
            <span className="text-[10px] font-bold opacity-80">داشکاندن</span>
          </div>
        )}

        {/* Christmas Badge when curated into Christmas section */}
        {isChristmasModel && (
          <div className="absolute bottom-2.5 end-2.5 bg-[#7a0e19]/90 backdrop-blur-md border border-amber-300/60 text-amber-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-sm">
            <span>🎄 کریسمس</span>
          </div>
        )}

        {/* Stock badge */}
        <div className={`absolute bottom-2.5 start-2.5 text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-md flex items-center gap-1.5 ${
          isOutOfStock
            ? 'bg-rose-600 text-white'
            : (isBF ? 'bg-black/80 text-white border border-white/20 shadow-sm' : 'bg-white/90 text-slate-800 shadow-sm')
        }`}>
          {isOutOfStock ? (
            <span>{t.outOfStock || 'تەواوبووە'}</span>
          ) : (
            <>
              <span className={`w-1.5 h-1.5 rounded-full ${isBF ? 'bg-orange-500' : 'bg-emerald-500'}`} />
              <span className={`font-medium text-[10px] ${isBF ? 'text-neutral-400' : 'text-slate-500'}`}>عدد</span>
              <span className="font-extrabold font-mono">{model.stock}</span>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-2.5 pt-3 pb-1.5 flex-1 flex flex-col justify-between">
        <div>
          <div className={`flex items-center gap-1.5 text-[11px] font-semibold mb-1 flex-wrap ${
            isBF ? 'text-neutral-400' : 'text-slate-400'
          }`}>
            <span className={isBF ? 'text-orange-400/90 font-bold' : ''}>{categoryName}</span>
            {collectionName && (
              <>
                <span className="text-slate-500">/</span>
                <span className={isBF ? 'text-amber-400' : 'text-blue-600'}>{collectionName}</span>
              </>
            )}
            {model.itemType && !isBF && !(model.itemType || '').toLowerCase().includes('بلاک فرایدەی') && !(model.itemType || '').toLowerCase().includes('black friday') && (
              <span
                className="px-2 py-0.5 rounded-full font-bold text-[10px]"
                style={getStatusBadgeStyle(model.itemType, statusColors)}
              >
                {model.itemType}
              </span>
            )}
          </div>

          <h3
            onClick={() => onOpenDetails(model)}
            className={`font-black text-[15px] leading-snug line-clamp-2 transition-colors cursor-pointer tracking-tight ${
              isBF ? 'text-white hover:text-orange-400' : 'text-slate-900 hover:text-blue-600'
            }`}
          >
            {model.name}
          </h3>

          {model.notes && (
            <p className={`mt-1 text-[11px] line-clamp-2 leading-relaxed ${isBF ? 'text-neutral-400' : 'text-slate-500'}`}>
              {model.notes}
            </p>
          )}
        </div>

        {/* Price & actions (wraps cleanly when 5 admin buttons are present so price never overlaps) */}
        <div className={`mt-3 pt-2.5 border-t flex flex-wrap items-end justify-between gap-2 ${
          isBF ? 'border-neutral-800' : 'border-slate-100'
        }`}>
          <div className="shrink-0">
            {hasDiscount ? (
              <>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={`text-[10px] font-medium ${isBF ? 'text-neutral-400' : 'text-slate-400'}`}>کۆن:</span>
                  <span className="text-xs font-bold text-rose-500 line-through font-mono decoration-rose-500">
                    {Number(model.originalPrice).toLocaleString()} {t.currency}
                  </span>
                </div>
                <div className={`text-lg sm:text-xl font-black leading-none flex items-baseline gap-1 tracking-tight font-mono ${
                  isBF ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-400' : 'text-emerald-600'
                }`}>
                  <span>{Number(model.salePrice).toLocaleString()}</span>
                  <span className={`text-[10px] font-bold ${isBF ? 'text-amber-400' : 'opacity-80'}`}>{t.currency}</span>
                </div>
              </>
            ) : (
              <div>
                <div className={`text-[10px] font-medium mb-0.5 ${isBF ? 'text-orange-400 font-bold flex items-center gap-1' : 'text-slate-400'}`}>
                  {isBF ? (
                    <>
                      <span>👑</span>
                      <span>نرخی VIP</span>
                    </>
                  ) : (t.price || 'نرخ')}
                </div>
                <div className={`text-lg sm:text-xl font-black leading-none flex items-baseline gap-1 tracking-tight font-mono ${
                  isBF ? 'text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-400' : 'text-slate-900'
                }`}>
                  <span>
                    {model.originalPrice && Number(model.originalPrice) > 0
                      ? Number(model.originalPrice).toLocaleString()
                      : (model.salePrice && Number(model.salePrice) > 0 ? Number(model.salePrice).toLocaleString() : '—')}
                  </span>
                  {(Number(model.originalPrice) > 0 || Number(model.salePrice) > 0) && (
                    <span className={`text-[10px] font-bold ${isBF ? 'text-amber-400' : 'text-slate-500'}`}>{t.currency}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 ms-auto">
            {onToggleWishlist && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist(model);
                }}
                className={`p-1.5 active:scale-95 rounded-xl transition-all cursor-pointer border ${
                  isWishlisted
                    ? 'bg-rose-600 text-white border-amber-300 shadow-sm'
                    : isBF
                      ? 'text-neutral-300 hover:text-rose-400 bg-neutral-900 hover:bg-neutral-800 border-neutral-800'
                      : 'text-slate-500 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 border-slate-200/70'
                }`}
                title={isWishlisted ? (t.removeFromWishlist || 'لابردن لە سەبەتەی دڵخواز') : (t.addToWishlist || 'زیادکردن بۆ سەبەتەی دڵخواز ❤️')}
                aria-label={isWishlisted ? (t.removeFromWishlist || 'Remove from wishlist') : (t.addToWishlist || 'Add to wishlist')}
              >
                <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            )}
            {isAdmin && onToggleChristmas && (
              <button
                type="button"
                onClick={() => onToggleChristmas(model)}
                className={`p-1.5 active:scale-95 rounded-xl transition-colors cursor-pointer border ${
                  isChristmasModel
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                    : isBF
                      ? 'text-neutral-300 hover:text-amber-300 bg-neutral-900 hover:bg-neutral-800 border-neutral-800'
                      : 'text-slate-500 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 border-slate-200/70'
                }`}
                title={isChristmasModel ? 'لابردن لە کریسمس' : 'زیادکردن بۆ کریسمس 🎄'}
              >
                <Gift className="w-3.5 h-3.5" />
              </button>
            )}
            {isAdmin && onOpenStudio && (
              <button
                type="button"
                onClick={() => onOpenStudio(model)}
                className={`p-1.5 active:scale-95 rounded-xl transition-colors cursor-pointer ${
                  isBF
                    ? 'text-amber-300 hover:text-amber-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800'
                    : 'text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200/60'
                }`}
                title="ستۆدیۆی پۆستەری کریسمس و AI"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => onPrintSingle(model)}
              className={`p-1.5 active:scale-95 rounded-xl transition-colors cursor-pointer ${
                isBF 
                  ? 'text-neutral-300 hover:text-orange-400 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800' 
                  : 'text-slate-500 hover:text-blue-600 bg-slate-100 hover:bg-blue-50'
              }`}
              title={t.print}
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {isAdmin && (
              <>
                <button
                  onClick={() => onEdit(model)}
                  className={`p-1.5 rounded-xl transition-colors ${
                    isBF 
                      ? 'text-amber-400 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800' 
                      : 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                  }`}
                  title={t.edit}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDelete(model)}
                  className="p-1.5 text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl transition-colors"
                  title={t.delete}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer closed above */}
      </div>
    </div>
  );
}

export default memo(ProductCard);
