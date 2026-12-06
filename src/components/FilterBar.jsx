import React from 'react';
import { ArrowUpDown, Tag, Search, Flame, X, Check } from 'lucide-react';
import { getStatusColor, getStatusBadgeStyle } from '../utils/statusColors';

export default function FilterBar({
  t,
  lang,
  categories = [],
  collections = [],
  selectedCategory,
  setSelectedCategory,
  selectedCollection,
  setSelectedCollection,
  selectedStatus = 'all',
  setSelectedStatus,
  customStatuses = ['ستۆک', 'یەدەگ', 'ئاوتلێت'],
  statusColors = {},
  models = [],
  totalCount = 0,
  filteredCount = 0,
  sortBy = 'name-asc',
  setSortBy,
  searchQuery = '',
  setSearchQuery,
  campaign = 'all',
  setCampaign,
  bfCount = 0,
  outletCount = 0,
  christmasCount = 0,
  christmasCategories = [],
  seasonalTheme = 'christmas_velvet',
  isAdmin = false,
  onOpenCurator,
  embedded = false
}) {
  // Collections that belong to current category (maps xmas-* categories via sourceCategoryId when available)
  const resolvedCatId = React.useMemo(() => {
    if (selectedCategory === 'all') return 'all';
    if (campaign === 'christmas') {
      const xCat = (christmasCategories || []).find((c) => c.id === selectedCategory);
      return xCat?.sourceCategoryId || 'all';
    }
    return selectedCategory;
  }, [selectedCategory, campaign, christmasCategories]);

  const relevantCollections = resolvedCatId === 'all'
    ? collections
    : collections.filter(c => c.categoryId === resolvedCatId);

  const getCategoryName = (cat) => {
    if (lang === 'ku') return cat.name_ku || cat.name;
    if (lang === 'ar') return cat.name_ar || cat.name;
    return cat.name_en || cat.name;
  };

  const isVelvetStore = !embedded && seasonalTheme === 'christmas_velvet';

  return (
    <div className={`no-print ${embedded ? 'py-1 space-y-3' : 'w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-3'}`}>
      <div className={`${isVelvetStore ? 'bg-black/25 backdrop-blur-md border border-amber-300/20 rounded-3xl p-3.5 sm:p-4 text-white space-y-2.5 shadow-lg' : 'space-y-2.5'}`}>
      
      {/* Admin-only Top Toolbar inside AdminShell (Search & Switcher removed on public Storefront so Navbar handles them cleanly without duplication!) */}
      {embedded && (
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          {setCampaign && (
            <div className="flex items-center p-0.5 bg-slate-100 rounded-2xl border border-slate-200/80 shadow-2xs shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setCampaign('christmas');
                  if (setSelectedCategory) setSelectedCategory('all');
                  if (setSelectedCollection) setSelectedCollection('all');
                  if (setSelectedStatus) setSelectedStatus('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  campaign === 'christmas'
                    ? 'bg-gradient-to-r from-[#7a0e19] to-rose-700 text-amber-200 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🎄 کریسمس</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  campaign === 'christmas' ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-600'
                }`}>
                  {christmasCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCampaign('outlet');
                  if (setSelectedCategory) setSelectedCategory('all');
                  if (setSelectedCollection) setSelectedCollection('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  campaign === 'outlet'
                    ? 'bg-blue-600 text-white shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🏷️ ئاوتلێت</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  campaign === 'outlet' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  {outletCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCampaign('black_friday');
                  if (setSelectedCategory) setSelectedCategory('all');
                  if (setSelectedCollection) setSelectedCollection('all');
                  if (setSelectedStatus) setSelectedStatus('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  campaign === 'black_friday'
                    ? 'bg-neutral-950 text-orange-400 shadow-sm ring-1 ring-orange-500/50'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="ئەرشیفی بلاک فرایدەی (تەنها بۆ ئەدمین)"
              >
                <Flame className={`w-3.5 h-3.5 ${campaign === 'black_friday' ? 'text-orange-500 fill-orange-500' : 'text-slate-400'}`} />
                <span>📦 ئەرشیفی بلاک فرایدەی</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  campaign === 'black_friday' ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  {bfCount}
                </span>
              </button>
            </div>
          )}

          {setSortBy && (
            <div className="shrink-0 flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl ps-3 pe-2 py-1.5 shadow-2xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label={t.sortBy || 'سۆرت'}
                className="bg-transparent text-xs font-normal text-slate-700 outline-none cursor-pointer pe-1 py-0.5"
              >
                <option value="name-asc">{t.sortAZ || 'A ➔ Z (ئەلفوبێ)'}</option>
                <option value="name-desc">{t.sortZA || 'Z ➔ A (پێچەوانە)'}</option>
                <option value="price-asc">{t.sortPriceLow || 'نرخ: کەم بۆ زۆر'}</option>
                <option value="price-desc">{t.sortPriceHigh || 'نرخ: زۆر بۆ کەم'}</option>
                <option value="discount-desc">{t.sortDiscount || 'بەرزترین داشکاندن'}</option>
                <option value="stock-desc">{t.sortStock || 'زۆرترین عدد'}</option>
                <option value="newest">{t.sortNewest || 'نوێترین'}</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* 2. DEDICATED CATEGORY FILTER CHIPS + STOREFRONT SORT */}
      {setSelectedCategory && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 flex-1 min-w-0">
            <span className={`text-[11px] font-normal shrink-0 flex items-center gap-1 px-1 ${isVelvetStore ? 'text-amber-200/80' : 'text-slate-500'}`}>
              <span>
                {campaign === 'christmas'
                  ? 'بەشەکانی کریسمس:'
                  : campaign === 'black_friday'
                    ? 'ئەرشیفی بلاک فرایدەی:'
                    : 'بەشەکانی ئاوتلێت:'}
              </span>
            </span>

            {/* All button */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                if (setSelectedCollection) setSelectedCollection('all');
              }}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-normal transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedCategory === 'all'
                  ? (campaign === 'black_friday'
                      ? 'bg-amber-400 text-black shadow-xs font-normal'
                      : isVelvetStore
                        ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                        : campaign === 'christmas'
                          ? 'bg-[#7a0e19] text-amber-200 shadow-xs font-normal'
                          : 'bg-slate-900 text-white shadow-xs font-normal')
                  : isVelvetStore
                    ? 'bg-white/10 text-white/90 hover:bg-white/20 border border-white/15'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>
                {campaign === 'christmas'
                  ? 'هەموو کریسمس'
                  : campaign === 'black_friday'
                    ? 'هەموو ئەرشیف'
                    : 'هەموو ئاوتلێت'}
              </span>
            </button>

            {/* Categories tailored to campaign */}
            {(campaign === 'christmas'
              ? christmasCategories
              : campaign === 'black_friday'
                ? [
                    { id: 'cat-1789155949761', name: 'سێتی دانیشتن' },
                    { id: 'cat-1789142347391', name: 'سێتی کۆڕنەر' },
                    { id: 'cat-1792925556263', name: 'سێتی نووستن' },
                    { id: 'cat-dining-room', name: 'سێتی نانخواردن' },
                    { id: 'cat-sehpa', name: 'سێتی تەپڵەک و سێپایە' },
                    { id: 'cat-tv-vitrine', name: 'سێتی فاترین و تیڤی' }
                  ]
                : [
                    { id: 'cat-1789155949761', name: 'دانیشتن / قەنەفە' },
                    { id: 'cat-1789142347391', name: 'کۆڕنەر' },
                    { id: 'cat-1792925556263', name: 'ژووری نووستن' },
                    { id: 'cat-sehpa', name: 'سێپایە' },
                    { id: 'cat-tv-vitrine', name: 'فاترین و تیڤی' }
                  ]
            ).map((c) => {
              const isCatSelected = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(isCatSelected ? 'all' : c.id);
                    if (setSelectedCollection) setSelectedCollection('all');
                  }}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-normal transition-all cursor-pointer flex items-center gap-1.5 ${
                    isCatSelected
                      ? (campaign === 'black_friday'
                          ? 'bg-amber-400 text-black shadow-xs ring-1 ring-amber-500'
                          : isVelvetStore
                            ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                            : campaign === 'christmas'
                              ? 'bg-rose-700 text-white shadow-xs ring-1 ring-amber-400'
                              : 'bg-red-600 text-white shadow-xs')
                      : isVelvetStore
                        ? 'bg-white/10 text-white/90 hover:bg-white/20 border border-white/15'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <span>{c.name}</span>
                </button>
              );
            })}

            {isAdmin && campaign === 'christmas' && onOpenCurator && (
              <button
                type="button"
                onClick={onOpenCurator}
                className="shrink-0 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 cursor-pointer transition-colors"
              >
                ⚙️ دیاریکردنی مۆدێل و بەشەکان
              </button>
            )}
          </div>

          {!embedded && setSortBy && (
            <div className={`shrink-0 flex items-center gap-1.5 rounded-2xl ps-3 pe-2 py-1.5 shadow-2xs transition-colors ${
              isVelvetStore ? 'bg-black/35 border border-amber-300/25 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}>
              <ArrowUpDown className={`w-3.5 h-3.5 shrink-0 ${isVelvetStore ? 'text-amber-300' : 'text-slate-500'}`} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label={t.sortBy || 'سۆرت'}
                style={isVelvetStore ? { color: '#fef3c7', colorScheme: 'dark' } : undefined}
                className={`bg-transparent text-xs font-normal outline-none cursor-pointer pe-1 py-0.5 ${isVelvetStore ? 'velvet-dark-field text-amber-100 [&>option]:bg-[#2b0409] [&>option]:text-white' : 'text-slate-700'}`}
              >
                <option value="name-asc">{t.sortAZ || 'A ➔ Z (ئەلفوبێ)'}</option>
                <option value="name-desc">{t.sortZA || 'Z ➔ A (پێچەوانە)'}</option>
                <option value="price-asc">{t.sortPriceLow || 'نرخ: کەم بۆ زۆر'}</option>
                <option value="price-desc">{t.sortPriceHigh || 'نرخ: زۆر بۆ کەم'}</option>
                <option value="discount-desc">{t.sortDiscount || 'بەرزترین داشکاندن'}</option>
                <option value="stock-desc">{t.sortStock || 'زۆرترین عدد'}</option>
                <option value="newest">{t.sortNewest || 'نوێترین'}</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* 3. SUB-BAR: Active Collections (if category selected) & Status Filter Chips */}
      <div className={`flex items-center justify-between gap-2 flex-wrap pt-1.5 border-t ${isVelvetStore ? 'border-white/10' : 'border-slate-200/60'}`}>
        
        {/* Status Filters Strip (دۆخی کاڵا: ستۆک، ئاوتلێت، یەدەگ...) - ONLY for Outlet / All, hides BF status from public storefront */}
        {campaign !== 'black_friday' && campaign !== 'christmas' && setSelectedStatus && customStatuses && customStatuses.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-wrap">
            <span className={`text-[11px] font-black shrink-0 flex items-center gap-1 px-1 ${isVelvetStore ? 'text-amber-200/80' : 'text-slate-500'}`}>
              <Tag className={`w-3.5 h-3.5 ${isVelvetStore ? 'text-amber-300' : 'text-slate-400'}`} />
              <span>دۆخی کاڵا:</span>
            </span>

            {/* All Statuses Button */}
            <button
              type="button"
              onClick={() => setSelectedStatus('all')}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                selectedStatus === 'all'
                  ? (isVelvetStore ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white')
                  : (isVelvetStore ? 'bg-white/10 text-white hover:bg-white/20 border border-white/15' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200')
              }`}
            >
              <span>هەموو</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                selectedStatus === 'all'
                  ? (isVelvetStore ? 'bg-slate-950/15 text-slate-950' : 'bg-white/20 text-white')
                  : (isVelvetStore ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500')
              }`}>
                {campaign === 'outlet' ? outletCount : totalCount}
              </span>
            </button>

            {/* Each Status Pill (excludes retired Black Friday status for non-admins) */}
            {customStatuses
              .filter((st) => {
                if (isAdmin || campaign === 'black_friday') return true;
                const low = (st || '').toLowerCase();
                return !low.includes('بلاک فرایدەی') && !low.includes('black friday');
              })
              .map((st) => {
              const isSelected = selectedStatus === st;
              const count = models.filter(m => {
                const isBFItem = (m.itemType || m.sku || '').toLowerCase().includes('بلاک فرایدەی') || (m.itemType || m.sku || '').toLowerCase().includes('black friday');
                if (campaign === 'outlet' && isBFItem) return false;
                return (m.itemType || (m.sku && m.sku !== m.name ? m.sku : '')) === st;
              }).length;
              if (count === 0 && !isAdmin) return null;
              const color = getStatusColor(st, statusColors);

              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStatus(isSelected ? 'all' : st)}
                  style={isSelected ? getStatusBadgeStyle(st, statusColors) : {}}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'shadow-xs ring-2 ring-black/10'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <span 
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs" 
                    style={{ backgroundColor: color }} 
                  />
                  <span>{st}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSelected ? 'bg-black/10 text-inherit' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Collections in the SAME row if a category is selected */}
        {relevantCollections.length > 0 && selectedCategory !== 'all' && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-slate-400 text-xs font-semibold">سێتەکان:</span>
            {relevantCollections.map((col) => {
              const isColSelected = selectedCollection === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => setSelectedCollection(isColSelected ? 'all' : col.id)}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    isColSelected
                      ? 'bg-blue-600 text-white font-bold shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filtered Count Indicator */}
        <div className={`text-[11px] font-bold ms-auto ${isVelvetStore ? 'text-amber-100/80' : 'text-slate-500'}`}>
          <span>دەرئەنجام:</span>{' '}
          <span className={`font-mono px-2 py-0.5 rounded-md font-black ${isVelvetStore ? 'text-slate-950 bg-amber-400' : 'text-slate-900 bg-slate-100'}`}>
            {filteredCount}
          </span>{' '}
          <span>مۆدێل</span>
        </div>

      </div>
      </div>
    </div>
  );
}
