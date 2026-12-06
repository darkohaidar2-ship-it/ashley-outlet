import React, { useRef, useEffect } from 'react';
import { 
  Printer, 
  LogIn, 
  LogOut, 
  PlusCircle, 
  FolderPlus, 
  Layers, 
  LayoutGrid, 
  Tv, 
  FileSpreadsheet, 
  Image as ImageIcon,
  Sliders,
  Download,
  Search,
  X,
  DollarSign,
  Flame,
  Sparkles
} from 'lucide-react';

export default function Navbar({ 
  t, 
  lang, 
  setLang, 
  viewMode,
  setViewMode,
  isAdmin, 
  setIsAdmin, 
  logoUrl,
  searchQuery,
  setSearchQuery,
  campaign = 'outlet',
  setCampaign,
  bfCount = 0,
  outletCount = 0,
  christmasCount = 0,
  openLoginModal, 
  openNewModelModal,
  openNewCategoryModal,
  openNewCollectionModal,
  openLogoModal,
  openSettingsModal,
  openPriceMatcherModal,
  openInstallModal,
  openStudioModal,
  openCuratorModal,
  seasonalTheme = 'classic',
  setSeasonalTheme,
  onBatchPrint,
  filteredCount
}) {
  const searchInputRef = useRef(null);

  // Auto-dismiss virtual keyboard when user scrolls on iPad / tablet / mobile
  useEffect(() => {
    const handleScroll = () => {
      if (document.activeElement === searchInputRef.current) {
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-30 backdrop-blur-xl no-print transition-colors duration-300 ${
      seasonalTheme === 'christmas_velvet'
        ? 'bg-rose-50/95 border-t-2 border-t-amber-400 border-b border-rose-200/90'
        : seasonalTheme === 'christmas_frost'
          ? 'bg-sky-50/95 border-t-2 border-t-rose-500 border-b border-sky-200/90'
          : 'bg-white/95 border-b border-slate-200/70'
    }`}>
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[54px] sm:h-[60px] md:h-[68px] gap-2">
          
          {/* Logo & Outlet Branding */}
          <div className="flex items-center space-x-2 rtl:space-x-reverse shrink-0">
            <img
              src={logoUrl || '/app-logo.jpg'}
              alt="Ashley Outlet"
              className="h-8 sm:h-9 max-w-[130px] object-contain rounded-lg"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />

            <div className="hidden sm:flex items-center space-x-1.5 rtl:space-x-reverse">
              <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
                ASHLEY
              </span>
              <span className="bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                OUTLET
              </span>
            </div>
          </div>

          {/* Section / Campaign Switcher (کریسمس / هەمووی / ئاوتلێت / بلاک فرایدەی) */}
          <div className="flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200/80 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => setCampaign && setCampaign('christmas')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                campaign === 'christmas'
                  ? 'bg-gradient-to-r from-[#7a0e19] to-rose-700 text-amber-200 shadow-sm font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="بەشی کریسمس"
            >
              <span>🎄 کریسمس</span>
              <span className={`text-[10px] px-1.5 py-0.1 rounded-full font-bold ${
                campaign === 'christmas' ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-600'
              }`}>
                {christmasCount || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCampaign && setCampaign('all')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                campaign === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="هەموو کاڵاکان"
            >
              <span>هەمووی</span>
              <span className={`text-[10px] px-1.5 py-0.1 rounded-full font-bold ${
                campaign === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {(bfCount || 0) + (outletCount || 0)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCampaign && setCampaign('outlet')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                campaign === 'outlet'
                  ? 'bg-blue-600 text-white shadow-sm font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="بەشی ئاوتلێت"
            >
              <span>ئاوتلێت</span>
              <span className={`text-[10px] px-1.5 py-0.1 rounded-full font-bold ${
                campaign === 'outlet' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {outletCount || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCampaign && setCampaign('black_friday')}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                campaign === 'black_friday'
                  ? 'bg-gradient-to-r from-neutral-950 to-black text-orange-400 shadow-sm ring-1 ring-orange-500/50'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="کەمپەینی بلاک فرایدەی"
            >
              <Flame className={`w-3.5 h-3.5 ${campaign === 'black_friday' ? 'text-orange-500 fill-orange-500 animate-pulse' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">بلاک فرایدەی</span>
              <span className={`text-[10px] px-1.5 py-0.1 rounded-full font-bold ${
                campaign === 'black_friday' ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {bfCount || 0}
              </span>
            </button>
          </div>

          {/* Integrated Clean Search Box */}
          <div className="flex-1 max-w-xs sm:max-w-sm md:max-w-md relative mx-2 sm:mx-4">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              ref={searchInputRef}
              type="search"
              enterKeyHint="search"
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  searchInputRef.current?.blur();
                }
              }}
              placeholder={t.searchPlaceholder || 'گەڕان...'}
              className="w-full ps-8.5 pe-8 py-2 bg-slate-100 hover:bg-slate-200/60 focus:bg-white border border-transparent focus:border-blue-500 rounded-full text-xs font-medium text-slate-800 placeholder-slate-400 outline-none transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery && setSearchQuery('');
                  searchInputRef.current?.blur();
                }}
                className="absolute inset-y-0 end-0 flex items-center pe-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center space-x-1 sm:space-x-1.5 rtl:space-x-reverse shrink-0">
            
            {/* View Mode Switcher: Single Smart Button */}
            {viewMode === 'slideshow' ? (
              <button
                onClick={() => setViewMode('grid')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all shadow-xs shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t.gridView}</span>
              </button>
            ) : (
              <button
                onClick={() => setViewMode('slideshow')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-all shrink-0 shadow-2xs"
                title={t.slideshowView}
              >
                <Tv className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">{t.slideshowView}</span>
              </button>
            )}

            {/* Admin Spreadsheet Table View Button */}
            {isAdmin && (
              <button
                onClick={() => setViewMode(viewMode === 'sheet' ? 'grid' : 'sheet')}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 inline-flex items-center gap-1 text-xs font-bold rounded-xl border transition-all ${
                  viewMode === 'sheet'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                }`}
                title={t.spreadsheetView}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.spreadsheetView}</span>
              </button>
            )}

            {/* Batch Print Button (In Grid View) */}
            {filteredCount > 0 && viewMode !== 'sheet' && (
              <button
                onClick={onBatchPrint}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-full transition-all shadow-2xs shrink-0"
                title={t.batchPrint}
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                  {filteredCount}
                </span>
              </button>
            )}

            {/* Admin Action Buttons (When Logged In) */}
            {isAdmin && (
              <div className="flex items-center space-x-1 rtl:space-x-reverse">
                {openCuratorModal && (
                  <button
                    type="button"
                    onClick={openCuratorModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-950 bg-amber-300 hover:bg-amber-400 rounded-xl shadow-2xs transition-all cursor-pointer"
                    title="دیاریکردنی مۆدێل و کەتەگۆری کریسمس"
                  >
                    <span>🎄 مۆدێلەکانی کریسمس</span>
                  </button>
                )}
                <button
                  onClick={openNewModelModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">{t.addNewModel}</span>
                </button>

                <button
                  onClick={openNewCategoryModal}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all"
                  title={t.addNewCategory}
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={openNewCollectionModal}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all"
                  title={t.addNewCollection}
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>

                {/* Slideshow & System Settings Button */}
                <button
                  onClick={openSettingsModal || openLogoModal}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all"
                  title={t.slideshowSettings}
                >
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                </button>

                {/* Smart Price Matcher Modal Trigger */}
                <button
                  onClick={openPriceMatcherModal}
                  className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-300 transition-all shadow-2xs"
                  title="هاوتاکردنی نرخ لەگەڵ فایلی ئێکسڵ بە دۆلار ($) - Price Matcher"
                >
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                </button>
              </div>
            )}

            {/* Holiday Studio & Theme Switcher */}
            {openStudioModal && (
              <button
                type="button"
                onClick={openStudioModal}
                className="p-1.5 sm:px-2.5 sm:py-1.5 inline-flex items-center gap-1 text-white bg-gradient-to-r from-[#7a0e19] to-rose-700 hover:brightness-110 rounded-xl transition-all shrink-0 shadow-2xs cursor-pointer"
                title="ستۆدیۆی پۆستەری کریسمس و AI"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden xl:inline text-xs font-bold">ستۆدیۆی 🎄</span>
              </button>
            )}

            {setSeasonalTheme && (
              <button
                type="button"
                onClick={() => {
                  const order = ['classic', 'christmas_velvet', 'christmas_frost'];
                  const next = order[(order.indexOf(seasonalTheme) + 1) % order.length];
                  setSeasonalTheme(next);
                }}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 inline-flex items-center gap-1 rounded-xl border text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  seasonalTheme === 'christmas_velvet'
                    ? 'bg-[#660b14] text-amber-200 border-amber-400/50'
                    : seasonalTheme === 'christmas_frost'
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
                title="گۆڕینی تێمی ماڵپەڕ: ئاسایی / کریسمس مەخمەڵی / بەفراوی"
              >
                <span>{seasonalTheme === 'christmas_velvet' ? '🎄 مەخمەڵی' : seasonalTheme === 'christmas_frost' ? '❄️ بەفراوی' : '🎄 تێم'}</span>
              </button>
            )}

            {/* Install App Icon Button */}
            <button
              onClick={openInstallModal}
              className="p-1.5 sm:px-2.5 sm:py-1.5 inline-flex items-center text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all shrink-0"
              title={lang === 'ar' ? 'تثبيت التطبيق' : lang === 'en' ? 'Install App' : 'دابەزاندنی ئەپ'}
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden lg:inline text-xs font-bold ms-1">
                {lang === 'ar' ? 'تثبيت' : lang === 'en' ? 'App' : 'ئەپ'}
              </span>
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-semibold">
              <button
                onClick={() => setLang('ku')}
                className={`px-1.5 py-0.5 rounded-lg transition-all ${
                  lang === 'ku' 
                    ? 'bg-white text-blue-600 shadow-2xs font-bold' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                کورد
              </button>
              <button
                onClick={() => setLang('ar')}
                className={`px-1.5 py-0.5 rounded-lg transition-all ${
                  lang === 'ar' 
                    ? 'bg-white text-blue-600 shadow-2xs font-bold' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                عرب
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 rounded-lg transition-all ${
                  lang === 'en' 
                    ? 'bg-white text-blue-600 shadow-2xs font-bold' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            {/* Admin Login / Logout */}
            {isAdmin ? (
              <button
                onClick={() => setIsAdmin(false)}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2 sm:py-1 text-xs text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl font-medium transition-all"
                title={t.logout}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.logout}</span>
              </button>
            ) : (
              <button
                onClick={openLoginModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                title={t.login}
              >
                <LogIn className="w-3.5 h-3.5" />
              </button>
            )}

          </div>

        </div>
      </div>
    </header>
  );
}
