import React, { useState, useMemo } from 'react';
import {
  Sofa,
  Maximize2,
  Coffee,
  Bed,
  Utensils,
  Tv,
  Sparkles,
  Gift,
  Crown,
  ChevronDown,
  SlidersHorizontal,
  TreePine
} from 'lucide-react';

const ICON_MAP = {
  Sofa,
  Maximize2,
  Coffee,
  Bed,
  Utensils,
  Tv,
  Sparkles,
  Gift,
  Crown,
  TreePine,
};

function createWedgePath(startAngleDeg, endAngleDeg, innerR, outerR) {
  const startRad = (startAngleDeg * Math.PI) / 180;
  const endRad = (endAngleDeg * Math.PI) / 180;

  const x1 = outerR * Math.cos(startRad);
  const y1 = outerR * Math.sin(startRad);
  const x2 = outerR * Math.cos(endRad);
  const y2 = outerR * Math.sin(endRad);

  const x3 = innerR * Math.cos(endRad);
  const y3 = innerR * Math.sin(endRad);
  const x4 = innerR * Math.cos(startRad);
  const y4 = innerR * Math.sin(startRad);

  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;

  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;
}

/**
 * Hero Christmas Category Wheel cradled inside an animated golden Santa Sleigh
 * pulled by prancing Reindeer, set in front of a gigantic softly-blurred glowing Christmas Tree.
 */
export default function ChristmasHeroWheel({
  christmasCategories = [],
  christmasModelsCountMap = {},
  totalChristmasModels = 0,
  selectedCategory = 'all',
  campaign = 'christmas',
  onSelectChristmasCategory,
  onOpenCurator,
  onOpenStudio,
  seasonalTheme = 'classic',
  setSeasonalTheme,
  logoUrl = '',
}) {
  const [hoveredId, setHoveredId] = useState(null);

  const innerR = 92;
  const outerR = 228;
  const gap = 3;

  const safeCategories = useMemo(() => {
    if (christmasCategories && christmasCategories.length > 0) return christmasCategories;
    return [
      { id: 'xmas-sofas', name: 'دانیشتن و قەنەفە', icon: 'Sofa', color: '#dc2626' },
      { id: 'xmas-accessories', name: 'سێپایە و ئێکسسوارات', icon: 'Coffee', color: '#059669' },
    ];
  }, [christmasCategories]);

  const slices = useMemo(() => {
    const n = safeCategories.length;
    const span = 360 / n;
    let cur = -90;
    return safeCategories.map((cat) => {
      const startAngle = cur + gap / 2;
      const endAngle = cur + span - gap / 2;
      const midAngle = cur + span / 2;
      cur += span;
      return {
        ...cat,
        startAngle,
        endAngle,
        midAngle,
        count: christmasModelsCountMap[cat.id] || 0,
      };
    });
  }, [safeCategories, christmasModelsCountMap]);

  const fairyLights = useMemo(
    () => [
      { x: 50, y: 8, c: '#fbbf24', r: 28, d: '0s' },
      { x: 46, y: 21, c: '#f59e0b', r: 18, d: '0.4s' },
      { x: 54, y: 24, c: '#ef4444', r: 18, d: '0.9s' },
      { x: 42, y: 34, c: '#34d399', r: 20, d: '1.2s' },
      { x: 58, y: 37, c: '#fbbf24', r: 22, d: '0.3s' },
      { x: 49, y: 41, c: '#f87171', r: 16, d: '1.7s' },
      { x: 37, y: 50, c: '#fbbf24', r: 24, d: '0.8s' },
      { x: 64, y: 53, c: '#34d399', r: 24, d: '1.4s' },
      { x: 51, y: 57, c: '#f59e0b', r: 20, d: '0.2s' },
      { x: 31, y: 67, c: '#ef4444', r: 26, d: '1.1s' },
      { x: 69, y: 69, c: '#fbbf24', r: 26, d: '0.6s' },
      { x: 43, y: 72, c: '#34d399', r: 22, d: '1.9s' },
      { x: 58, y: 74, c: '#f59e0b', r: 22, d: '0.5s' },
      { x: 25, y: 84, c: '#fbbf24', r: 30, d: '1.3s' },
      { x: 76, y: 85, c: '#ef4444', r: 30, d: '0.7s' },
      { x: 48, y: 88, c: '#fbbf24', r: 24, d: '1.6s' },
    ],
    []
  );

  const handleSliceClick = (catId) => {
    if (onSelectChristmasCategory) {
      onSelectChristmasCategory(catId);
    }
    setTimeout(() => {
      const el = document.getElementById('catalog-content-anchor');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 140);
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('catalog-content-anchor');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isFrost = seasonalTheme === 'christmas_frost';

  return (
    <section
      className={`no-print w-full min-h-[92vh] lg:min-h-screen py-4 sm:py-6 px-2 sm:px-6 relative flex flex-col justify-between overflow-hidden text-white select-none transition-colors duration-500 ${
        isFrost
          ? 'bg-gradient-to-b from-[#0b2b46] via-[#0e2038] to-[#081220]'
          : 'bg-gradient-to-b from-[#4a0810] via-[#2b0409] to-[#120205]'
      }`}
    >
      {/* 1. MONUMENTAL SOFTLY-BLURRED CHRISTMAS TREE BACKDROP (داری کریسمسی زۆر گەورە و تەڵخ) */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 flex items-center justify-center">
        {/* Top Star Halo */}
        <div
          className="absolute top-[-4%] left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full opacity-55 blur-[45px]"
          style={{
            background: 'radial-gradient(circle, rgba(251,191,36,0.75) 0%, rgba(245,158,11,0.18) 55%, transparent 75%)',
          }}
        />

        {/* Giant Silhouetted Evergreen Pine Tree (Softly Blurred Luxury Bokeh) */}
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid slice"
          className="w-[125%] h-[112%] min-w-[900px] opacity-80 filter blur-[13px] scale-105"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="xmas-tree-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14532d" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#064e3b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#022c22" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="xmas-tree-trunk" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#451a03" />
              <stop offset="50%" stopColor="#78350f" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
          </defs>

          {/* Trunk */}
          <rect x="458" y="835" width="84" height="165" rx="14" fill="url(#xmas-tree-trunk)" opacity="0.85" />

          {/* Tier 5 (Bottom Giant Boughs) */}
          <path d="M500 370 L895 855 Q500 915 105 855 Z" fill="url(#xmas-tree-grad)" />
          {/* Tier 4 */}
          <path d="M500 285 L825 715 Q500 768 175 715 Z" fill="#065f46" opacity="0.92" />
          {/* Tier 3 */}
          <path d="M500 205 L750 565 Q500 612 250 565 Z" fill="#047857" opacity="0.88" />
          {/* Tier 2 */}
          <path d="M500 130 L675 415 Q500 452 325 415 Z" fill="#065f46" opacity="0.92" />
          {/* Tier 1 (Crown) */}
          <path d="M500 55 L602 275 Q500 302 398 275 Z" fill="#059669" opacity="0.9" />

          {/* Blurred Top Star */}
          <circle cx="500" cy="52" r="46" fill="#fde047" opacity="0.92" />
        </svg>

        {/* Soft Glowing Bokeh Fairy Lights across the Giant Tree */}
        <div className="absolute inset-0 max-w-[1100px] mx-auto filter blur-[7px]">
          {fairyLights.map((light, idx) => (
            <div
              key={idx}
              className="animate-tree-twinkle absolute rounded-full -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${light.x}%`,
                top: `${light.y}%`,
                width: `${light.r * 2}px`,
                height: `${light.r * 2}px`,
                animationDelay: light.d,
                background: `radial-gradient(circle, ${light.c} 0%, transparent 72%)`,
              }}
            />
          ))}
        </div>

        {/* Soft Atmospheric Vignette for Foreground Contrast */}
        <div
          className={`absolute inset-0 bg-gradient-to-b via-transparent ${
            isFrost ? 'from-[#071f33]/70 to-[#06111e]/92' : 'from-[#330409]/70 to-[#110104]/92'
          }`}
        />
      </div>

      {/* 2. TOP BAR: TITLE, CURATOR & THEME CONTROLS */}
      <div className="relative z-20 max-w-[1500px] w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-1">
        <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-black/35 backdrop-blur-md border border-amber-300/30 shadow-lg">
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-normal text-amber-100 tracking-wide">
            ئۆفەر و کەمپەینی تایبەتی کریسمس و سەری ساڵ
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[11px] font-bold">
            {totalChristmasModels} مۆدێل
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          {onOpenCurator && (
            <button
              type="button"
              onClick={onOpenCurator}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-105 text-slate-950 text-xs font-bold shadow-lg flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>دیاریکردنی مۆدێل و کەتەگۆری کریسمس</span>
            </button>
          )}

          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 text-amber-200 border border-amber-300/35 text-xs font-normal flex items-center gap-1.5 backdrop-blur-md cursor-pointer transition-all"
            >
              <Gift className="w-3.5 h-3.5 text-rose-400" />
              <span>ستۆدیۆی پۆستەر & AI</span>
            </button>
          )}

          {setSeasonalTheme && (
            <div className="flex items-center p-0.5 rounded-full bg-black/40 border border-white/15 text-[11px]">
              {[
                { id: 'classic', label: 'ستاندارد' },
                { id: 'christmas_velvet', label: '🎄 مەخمەڵی' },
                { id: 'christmas_frost', label: '❄️ بەفراوی' },
              ].map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setSeasonalTheme(th.id)}
                  className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                    seasonalTheme === th.id ? 'bg-white text-slate-950 font-bold' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {th.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. CENTER HERO: CHRISTMAS WHEEL INSIDE ANIMATED SANTA SLEIGH & PRANCING REINDEER */}
      <div className="relative z-10 flex-1 w-full max-w-[1060px] mx-auto flex items-center justify-center my-1">
        <div className="relative w-full flex items-center justify-center">
          <svg
            viewBox="-560 -320 1120 670"
            className="w-full max-h-[68vh] sm:max-h-[72vh] overflow-visible drop-shadow-[0_28px_60px_rgba(0,0,0,0.65)]"
          >
            <defs>
              <linearGradient id="gold-sleigh-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="crimson-sleigh-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dc2626" />
                <stop offset="60%" stopColor="#991b1b" />
                <stop offset="100%" stopColor="#450a0a" />
              </linearGradient>
              <linearGradient id="reindeer-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>
              <linearGradient id="stardust-trail" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0" />
                <stop offset="50%" stopColor="#fef08a" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.1" />
              </linearGradient>
              <filter id="xmas-wheel-glow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow dx="0" dy="14" stdDeviation="20" floodColor="#000000" floodOpacity="0.55" />
              </filter>
            </defs>

            {/* Glowing Golden Stardust Sleigh Track Behind Sleigh & Reindeer */}
            <path
              d="M -520 265 Q -180 315 20 278 T 510 210"
              fill="none"
              stroke="url(#stardust-trail)"
              strokeWidth="4"
              strokeDasharray="10 10"
            />
            <path
              d="M -500 282 Q -120 335 90 292 T 530 226"
              fill="none"
              stroke="#fde047"
              strokeOpacity="0.25"
              strokeWidth="2"
            />

            {/* ANIMATED SLEIGH & WHEEL ASSEMBLY (جەرخەکە لە ناو عەرەبانەدایە و هێواش دەجووڵێتەوە) */}
            <g className="animate-sleigh-float">
              {/* Ornate Sleigh Back Wing & Red Velvet Cushion Behind Wheel */}
              <path
                d="M 218 -145 C 292 -125 322 10 272 178 C 232 252 100 268 0 268 C -130 268 -245 225 -272 125 L -225 110 C -195 215 190 218 228 115 C 258 32 246 -80 198 -118 Z"
                fill="url(#crimson-sleigh-body)"
                stroke="url(#gold-sleigh-grad)"
                strokeWidth="5"
              />

              {/* Curved Golden Sleigh Rail Left-Front Prow (پێشەوەی عەرەبانە) */}
              <path
                d="M -275 118 C -300 42 -275 -38 -232 -42 C -255 -8 -245 45 -218 98"
                fill="none"
                stroke="url(#gold-sleigh-grad)"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {/* Golden Orbiting Stardust Ring around the Wheel */}
              <g className="animate-magic-orbit">
                <circle
                  cx="0"
                  cy="0"
                  r={outerR + 20}
                  fill="none"
                  stroke="#fbbf24"
                  strokeOpacity="0.45"
                  strokeWidth="2.5"
                  strokeDasharray="4 18"
                />
                {[-90, -30, 30, 90, 150, 210].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const sx = (outerR + 20) * Math.cos(rad);
                  const sy = (outerR + 20) * Math.sin(rad);
                  return <circle key={deg} cx={sx} cy={sy} r="4.5" fill="#fef08a" />;
                })}
              </g>

              {/* THE CHRISTMAS FILTER WHEEL ITSELF */}
              <g filter="url(#xmas-wheel-glow)">
                <circle
                  cx="0"
                  cy="0"
                  r={outerR + 8}
                  fill="none"
                  stroke="url(#gold-sleigh-grad)"
                  strokeWidth="4"
                  strokeOpacity="0.85"
                />

                {slices.map((mod) => {
                  const isSelected = campaign === 'christmas' && selectedCategory === mod.id;
                  const isHovered = hoveredId === mod.id;
                  const rMid = (innerR + outerR) / 2;
                  const midRad = (mod.midAngle * Math.PI) / 180;
                  const labelX = rMid * Math.cos(midRad);
                  const labelY = rMid * Math.sin(midRad);
                  const IconComponent = ICON_MAP[mod.icon] || Gift;
                  const sliceColor = mod.color || '#dc2626';

                  return (
                    <g
                      key={mod.id}
                      onMouseEnter={() => setHoveredId(mod.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => handleSliceClick(mod.id)}
                      className="cursor-pointer transition-transform duration-300"
                      style={{
                        transform: isSelected || isHovered ? 'scale(1.035)' : 'scale(1)',
                        transformOrigin: '0px 0px',
                      }}
                    >
                      <path
                        d={createWedgePath(mod.startAngle, mod.endAngle, innerR, outerR)}
                        fill={
                          isSelected
                            ? 'rgba(255, 251, 235, 0.99)'
                            : isHovered
                              ? 'rgba(255, 255, 255, 0.96)'
                              : 'rgba(255, 255, 255, 0.88)'
                        }
                        stroke={isSelected ? '#fbbf24' : sliceColor}
                        strokeWidth={isSelected ? 4 : isHovered ? 2.5 : 1.5}
                      />

                      <foreignObject
                        x={labelX - 58}
                        y={labelY - 46}
                        width="116"
                        height="92"
                        className="pointer-events-none overflow-visible"
                      >
                        <div className="w-full h-full flex flex-col items-center justify-center text-center select-none font-sans">
                          <div className="mb-0.5 transition-transform" style={{ color: sliceColor }}>
                            <IconComponent className="w-6 h-6 stroke-[2.2]" />
                          </div>
                          <div className="text-slate-950 font-normal text-[12.5px] sm:text-[13.5px] leading-tight px-1 tracking-tight">
                            {mod.name}
                          </div>
                          <div
                            className="text-[10px] font-mono font-normal px-2 py-0.2 rounded-full mt-0.5 text-white shadow-2xs"
                            style={{ backgroundColor: sliceColor }}
                          >
                            {mod.count} مۆدێل
                          </div>
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}

                {/* Center Velvet & Gold Medallion Hub */}
                <g
                  onClick={() => handleSliceClick('all')}
                  className="cursor-pointer group"
                >
                  <circle
                    cx="0"
                    cy="0"
                    r={innerR - 5}
                    fill="#3a050b"
                    stroke="url(#gold-sleigh-grad)"
                    strokeWidth="4"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r={innerR - 12}
                    fill="none"
                    stroke="#fef08a"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  <foreignObject
                    x={-(innerR - 14)}
                    y={-(innerR - 14)}
                    width={(innerR - 14) * 2}
                    height={(innerR - 14) * 2}
                    className="pointer-events-none"
                  >
                    <div className="w-full h-full flex flex-col items-center justify-center text-center p-2 select-none font-sans">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Ashley Christmas"
                          className="h-7 sm:h-8 max-w-[90px] object-contain rounded bg-white/95 px-1.5 py-0.5 mb-1 shadow-xs"
                        />
                      ) : (
                        <div className="text-sm font-black text-amber-300 tracking-wider leading-none mb-1">
                          ASHLEY
                        </div>
                      )}
                      <div className="text-[11px] font-normal text-amber-200 leading-none">
                        CHRISTMAS 2026
                      </div>
                      <div className="text-[9.5px] font-mono text-white/90 bg-rose-700/80 border border-amber-300/40 px-2 py-0.5 rounded-full mt-1">
                        {totalChristmasModels} مۆدێل
                      </div>
                    </div>
                  </foreignObject>
                </g>
              </g>

              {/* Ornate Sleigh Golden Runners Hugging Bottom of Wheel (پایەکانی عەرەبانە) */}
              <path
                d="M -292 260 C -205 292 175 292 288 242 C 335 220 342 185 314 176 C 296 172 288 192 296 205"
                fill="none"
                stroke="url(#gold-sleigh-grad)"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M -185 245 L -185 278 M 145 242 L 152 276"
                stroke="url(#gold-sleigh-grad)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Front Curled Gold Runner Tip */}
              <path
                d="M -292 260 C -348 242 -362 195 -328 182 C -305 174 -290 198 -310 212"
                fill="none"
                stroke="url(#gold-sleigh-grad)"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </g>

            {/* GOLDEN MAGIC REINS CONNECTING SLEIGH WHEEL TO FLYING REINDEER */}
            <path
              d="M -265 88 Q -345 110 -415 58"
              fill="none"
              stroke="#fde047"
              strokeOpacity="0.7"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
            <path
              d="M 278 48 Q 355 58 408 18"
              fill="none"
              stroke="#fde047"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />

            {/* LEFT LEAD PRANCING CHRISTMAS REINDEER TEAM (ئاسکی کریسمس - لای چەپ، جوڵاو) */}
            <g transform="translate(-435, 35)">
              <g className="animate-reindeer-prance">
                {/* Graceful leaping golden reindeer silhouette */}
                <path
                  d="M -42 22 C -30 6 -10 2 8 6 C 22 9 34 -4 38 -20 C 40 -28 45 -32 54 -34 L 58 -31 C 50 -27 48 -22 50 -16 C 48 -6 40 10 24 22 C 30 34 36 48 44 58 L 36 60 C 26 48 18 36 12 28 C -2 30 -18 28 -26 42 L -36 58 L -44 54 L -32 32 L -56 46 L -60 39 Z"
                  fill="url(#reindeer-gold)"
                  stroke="#fef08a"
                  strokeWidth="1.5"
                />
                {/* Ornate Antlers */}
                <path
                  d="M 42 -30 L 34 -56 M 38 -42 L 24 -48 M 36 -50 L 45 -62 M 46 -32 L 54 -54 M 50 -44 L 64 -48"
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                {/* Glowing Red Nose Accent */}
                <circle cx="59" cy="-31" r="4" fill="#ef4444" />
                <circle cx="59" cy="-31" r="9" fill="#ef4444" opacity="0.35" />
                {/* Crimson Festive Collar */}
                <path d="M 32 -6 L 44 2" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
              </g>
            </g>

            {/* RIGHT PRANCING GOLDEN REINDEER ESCORT (ئاسکی کریسمس - لای ڕاست، جوڵاو) */}
            <g transform="translate(425, 10) scale(-1, 1)">
              <g className="animate-reindeer-prance-alt">
                <path
                  d="M -40 20 C -28 5 -10 2 7 6 C 20 8 32 -4 36 -18 C 38 -25 43 -29 51 -31 L 55 -28 C 48 -24 46 -20 48 -14 C 46 -5 38 9 23 20 C 28 32 34 45 41 54 L 33 56 C 24 45 17 34 11 26 C -2 28 -17 26 -24 39 L -33 54 L -41 50 L -30 30 L -52 43 L -56 36 Z"
                  fill="url(#reindeer-gold)"
                  stroke="#fef08a"
                  strokeWidth="1.5"
                />
                <path
                  d="M 40 -28 L 32 -52 M 36 -39 L 23 -45 M 34 -46 L 43 -58 M 44 -30 L 51 -50 M 48 -41 L 60 -45"
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <circle cx="56" cy="-28" r="3.5" fill="#fbbf24" />
                <path d="M 30 -5 L 41 2" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* 4. BOTTOM SCROLL INDICATOR TO CHRISTMAS MODELS */}
      <div className="relative z-20 mt-2 flex flex-col items-center justify-center">
        <button
          type="button"
          onClick={scrollToCatalog}
          className="group flex flex-col items-center gap-1.5 cursor-pointer text-white/90 hover:text-white transition-all transform hover:scale-105 active:scale-95"
        >
          <div className="flex items-center gap-2.5 px-6 py-2 rounded-full backdrop-blur-xl border border-amber-300/40 bg-black/35 hover:bg-black/50 text-xs font-normal shadow-xl transition-all">
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>
              {campaign === 'christmas' && selectedCategory && selectedCategory !== 'all'
                ? `بەشی ${safeCategories.find((c) => c.id === selectedCategory)?.name || ''} لە خوارەوە کرایەوە`
                : 'بینینی مۆدێلە هەڵبژێردراوەکانی کریسمس لە خوارەوە'}
            </span>
            <ChevronDown className="w-4 h-4 text-amber-200 group-hover:translate-y-1 transition-transform animate-bounce" />
          </div>
        </button>
      </div>
    </section>
  );
}
