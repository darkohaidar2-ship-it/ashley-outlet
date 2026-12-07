import React, { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef, Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import FilterBar from './components/FilterBar';
import ProductCard from './components/ProductCard';
import Footer from './components/Footer';
import RadialCategoryWheel from './components/RadialCategoryWheel';
import ChristmasHeroWheel from './components/ChristmasHeroWheel';
import { translations } from './locales';
import { PackageOpen, ChevronDown, Sparkles, Heart } from 'lucide-react';
import { catalogService, DEFAULT_CHRISTMAS_CATEGORIES } from './services/catalogService';

const ProductModal = lazy(() => import('./components/ProductModal'));
const SlideshowView = lazy(() => import('./components/SlideshowView'));
const AdminSpreadsheet = lazy(() => import('./components/AdminSpreadsheet'));
const AdminShell = lazy(() => import('./components/AdminShell'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const PrintSheet = lazy(() => import('./components/PrintSheet'));
const AdminModal = lazy(() => import('./components/AdminModal'));
const InstallModal = lazy(() => import('./components/InstallModal'));
const PriceMatcherModal = lazy(() => import('./components/PriceMatcherModal'));
const ChristmasStudioModal = lazy(() => import('./components/ChristmasStudioModal'));
const ChristmasSnowfall = lazy(() => import('./components/ChristmasSnowfall'));
const ChristmasCuratorModal = lazy(() => import('./components/ChristmasCuratorModal'));
const WishlistDrawer = lazy(() => import('./components/WishlistDrawer'));

const WISHLIST_STORAGE_KEY = 'ashley_wishlist_ids_v1';

const PAGE_SIZE = 24;

function CatalogSkeletonGrid() {
  return (
    <div className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid gap-3 sm:gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div key={idx} className="bg-white rounded-3xl p-2 border border-slate-200/80 shadow-xs animate-pulse">
            <div className="aspect-square w-full rounded-[20px] bg-slate-200/70" />
            <div className="px-2.5 pt-3 pb-2 space-y-2.5">
              <div className="h-3 w-24 rounded-full bg-slate-200/80" />
              <div className="h-4 w-3/4 rounded-full bg-slate-200" />
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="h-5 w-20 rounded-lg bg-slate-200" />
                <div className="h-8 w-8 rounded-xl bg-slate-200/80" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('ashley_lang') || 'ku');
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('ashley_isAdmin') === 'true');
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (path.startsWith('/slideshow') || path.startsWith('/slide') || viewParam === 'slideshow') return 'slideshow';
      if (path.startsWith('/sheet') || path.startsWith('/spreadsheet') || viewParam === 'sheet') return 'sheet';
      if (path.startsWith('/grid') || viewParam === 'grid') return 'grid';
    }
    return localStorage.getItem('ashley_viewMode') || 'grid';
  });
  
  const initialSnapshotRef = useRef(catalogService.getCachedCatalogSnapshot());
  const [data, setData] = useState(
    () => initialSnapshotRef.current || { categories: [], collections: [], models: [], settings: { logoUrl: '' } }
  );
  const [isLoading, setIsLoading] = useState(() => !initialSnapshotRef.current);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const lastLocalMutationRef = useRef(0);

  const [campaign, setCampaign] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramC = params.get('campaign');
      if (paramC) return paramC;
      const saved = localStorage.getItem('ashley_campaign');
      if (saved && saved !== 'black_friday') return saved;
    }
    return 'outlet';
  });

  const [seasonalThemeOverride, setSeasonalThemeOverride] = useState(null);
  const seasonalTheme = seasonalThemeOverride || data.settings?.seasonalTheme || 'christmas_velvet';

  const handleSetSeasonalTheme = useCallback(async (nextTheme) => {
    setSeasonalThemeOverride(nextTheme);
    if (isAdmin) {
      lastLocalMutationRef.current = Date.now();
      const updatedSettings = { ...(data.settings || {}), seasonalTheme: nextTheme };
      setData((prev) => {
        const updated = { ...prev, settings: updatedSettings };
        catalogService.updateSnapshotCache(updated);
        return updated;
      });
      await catalogService.saveSettings(updatedSettings);
    }
  }, [isAdmin, data.settings]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ashley_campaign', campaign);
    }
  }, [campaign]);

  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('category') || 'all';
    }
    return 'all';
  });

  const [selectedCollection, setSelectedCollection] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('collection') || 'all';
    }
    return 'all';
  });

  const [selectedStatus, setSelectedStatus] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('status') || 'all';
    }
    return 'all';
  });

  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'stats'

  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('search') || '';
    }
    return '';
  });

  const [sortBy, setSortBy] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('sort') || 'name-asc';
    }
    return 'name-asc';
  });

  // Modals & Slideshow state
  const [detailModel, setDetailModel] = useState(null);
  const [slideshowIndex, setSlideshowIndex] = useState(0);
  const [modelsToPrint, setModelsToPrint] = useState([]);
  const [adminModal, setAdminModal] = useState({
    isOpen: false,
    type: 'login', // 'login' | 'model' | 'category' | 'collection' | 'logo'
    editingModel: null
  });

  const [isPriceMatcherOpen, setIsPriceMatcherOpen] = useState(false);
  const [studioModal, setStudioModal] = useState({ isOpen: false, model: null });
  const [isCuratorOpen, setIsCuratorOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [printAlbumMeta, setPrintAlbumMeta] = useState({ isWishlistAlbum: false });
  const pendingCuratorAfterLoginRef = useRef(false);
  const userPickedCampaignRef = useRef(false);

  const handleOpenStudio = useCallback((model = null) => {
    setStudioModal({ isOpen: true, model: model && model.id ? model : null });
  }, []);

  const handleOpenCurator = useCallback(() => {
    if (!isAdmin) {
      pendingCuratorAfterLoginRef.current = true;
      setAdminModal({ isOpen: true, type: 'login', editingModel: null });
      return;
    }
    setIsCuratorOpen(true);
  }, [isAdmin]);

  // Apply price updates from PriceMatcherModal at App level
  const handleApplyMatchedPricesFromApp = async (updatedList) => {
    setData(prev => ({
      ...prev,
      models: updatedList
    }));
    await catalogService.saveBulkModels(updatedList);
  };

  // Import new models from PriceMatcherModal at App level
  const handleImportNewModelsFromApp = async (newList) => {
    const combined = [...newList, ...(data.models || [])];
    setData(prev => ({
      ...prev,
      models: combined
    }));
    await catalogService.saveBulkModels(combined);
  };

  // PWA App Installation States (iPad / Tablet / Mobile)
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    }
    return false;
  });

  const isIOSDevice = useMemo(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return isIOS || isIPadOS;
  }, []);

  const t = useMemo(() => {
    const base = translations[lang] || translations.ku;
    const activeCurrency = data.settings?.currency === 'IQD' ? (lang === 'en' ? 'IQD' : 'د.ع') : '$';
    return {
      ...base,
      currency: activeCurrency
    };
  }, [lang, data.settings?.currency]);

  // Listen for PWA beforeinstallprompt & appinstalled events
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleNativeInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsAppInstalled(true);
      }
      setDeferredPrompt(null);
      setIsInstallModalOpen(false);
    }
  };

  // Set HTML dir and lang
  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = lang;
    localStorage.setItem('ashley_lang', lang);
  }, [lang, t.dir]);

  // Clean responsive viewport without browser zoom distortion
  useEffect(() => {
    document.documentElement.style.removeProperty('zoom');
    document.documentElement.style.setProperty('--ui-scale', '1');
  }, []);

  // Persist admin & view mode
  useEffect(() => {
    localStorage.setItem('ashley_isAdmin', isAdmin);
  }, [isAdmin]);

  useEffect(() => {
    localStorage.setItem('ashley_viewMode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    }
  }, [wishlistIds]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const wishlistModels = useMemo(() => {
    const modelById = new Map((data.models || []).map((m) => [m.id, m]));
    return wishlistIds.map((id) => modelById.get(id)).filter(Boolean);
  }, [wishlistIds, data.models]);

  const wishlistTotalPrice = useMemo(() => {
    return wishlistModels.reduce((sum, m) => {
      const orig = Number(m?.originalPrice) || 0;
      const sale = Number(m?.salePrice) || 0;
      const active = sale > 0 && orig > sale ? sale : (orig > 0 ? orig : sale);
      return sum + active;
    }, 0);
  }, [wishlistModels]);

  const toggleWishlistModel = useCallback((modelOrId) => {
    const id = typeof modelOrId === 'string' ? modelOrId : modelOrId?.id;
    if (!id) return;
    setWishlistIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  }, []);

  const removeFromWishlist = useCallback((id) => {
    setWishlistIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
  }, []);

  // Open login modal if accessing /sheet directly without admin privileges
  useEffect(() => {
    if (viewMode === 'sheet' && !isAdmin) {
      setAdminModal({ isOpen: true, type: 'login', editingModel: null });
    }
  }, [viewMode, isAdmin]);

  // URL Deep Link: automatically open model modal when catalog data is ready
  useEffect(() => {
    if (!data.models || data.models.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const modelParam = params.get('model') || params.get('sku');
    if (modelParam) {
      const found = data.models.find(
        m => String(m.id) === modelParam || String(m.sku || '').toLowerCase() === modelParam.toLowerCase()
      );
      if (found) {
        setDetailModel(found);
      }
    }
  }, [data.models]);

  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Synchronize browser URL with current viewMode, selected model, and filters (debounced for search)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncUrl = () => {
      let path = '/';
      if (viewMode === 'slideshow') path = '/slideshow';
      else if (viewMode === 'sheet') path = '/sheet';

      const params = new URLSearchParams();
      if (detailModel?.id) {
        params.set('model', detailModel.id);
      }
      if (selectedCategory && selectedCategory !== 'all') {
        params.set('category', selectedCategory);
      }
      if (selectedCollection && selectedCollection !== 'all') {
        params.set('collection', selectedCollection);
      }
      if (searchQuery && searchQuery.trim() !== '') {
        params.set('search', searchQuery.trim());
      }
      if (sortBy && sortBy !== 'name-asc') {
        params.set('sort', sortBy);
      }
      if (campaign && campaign !== 'all') {
        params.set('campaign', campaign);
      }

      const qs = params.toString();
      const targetUrl = qs ? `${path}?${qs}` : path;
      const currentUrl = window.location.pathname + window.location.search;

      if (targetUrl !== currentUrl) {
        const isSearchOnly = targetUrl.replace(/search=[^&]*/, '') === currentUrl.replace(/search=[^&]*/, '');
        if (isSearchOnly && currentUrl.includes('search=')) {
          window.history.replaceState({ viewMode, modelId: detailModel?.id }, '', targetUrl);
        } else {
          window.history.pushState({ viewMode, modelId: detailModel?.id }, '', targetUrl);
        }
      }
    };

    const timer = setTimeout(syncUrl, searchQuery ? 250 : 0);
    return () => clearTimeout(timer);
  }, [viewMode, detailModel?.id, selectedCategory, selectedCollection, searchQuery, sortBy, campaign]);

  // Browser Back/Forward navigation support
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');

      if (path.startsWith('/slideshow') || path.startsWith('/slide') || viewParam === 'slideshow') {
        setViewMode('slideshow');
      } else if (path.startsWith('/sheet') || path.startsWith('/spreadsheet') || viewParam === 'sheet') {
        setViewMode('sheet');
      } else {
        setViewMode('grid');
      }

      const modelParam = params.get('model') || params.get('sku');
      if (modelParam && data.models && data.models.length > 0) {
        const found = data.models.find(
          m => String(m.id) === modelParam || String(m.sku || '').toLowerCase() === modelParam.toLowerCase()
        );
        setDetailModel(found || null);
      } else {
        setDetailModel(null);
      }

      setSelectedCategory(params.get('category') || 'all');
      setSelectedCollection(params.get('collection') || 'all');
      setSearchQuery(params.get('search') || '');
      setSortBy(params.get('sort') || 'name-asc');
      setCampaign(params.get('campaign') || 'outlet');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [data.models]);

  // Dynamic App Icon, Favicon & Apple Touch Icon Synchronization
  useEffect(() => {
    const activeLogo = data.settings?.logoUrl || '/app-logo.jpg';
    if (!activeLogo) return;

    // 1. Browser Tab Favicon links
    const favicons = document.querySelectorAll("link[rel*='icon']");
    if (favicons.length > 0) {
      favicons.forEach(el => {
        el.href = activeLogo;
      });
    } else {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = activeLogo;
      document.head.appendChild(link);
    }

    // 2. Apple Touch Icon links (Safari on iPad / iPhone Home Screen)
    const appleIcons = document.querySelectorAll("link[rel*='apple-touch-icon']");
    if (appleIcons.length > 0) {
      appleIcons.forEach(el => {
        el.href = activeLogo;
      });
    } else {
      const link = document.createElement('link');
      link.rel = 'apple-touch-icon';
      link.href = activeLogo;
      document.head.appendChild(link);
    }

    // 3. PWA Dynamic Manifest
    try {
      const dynamicManifest = {
        name: "Ashley Furniture Outlet | ئاوت لێتی ئاشڵی",
        short_name: "Ashley Outlet",
        description: "ئەلبوومی مۆبلیاتی ئاشڵی بۆ پیشاندانی کاڵاکان لەسەر ئایپاد و تابلێت",
        start_url: "/",
        id: "/",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "fullscreen", "minimal-ui"],
        background_color: "#ffffff",
        theme_color: "#dc2626",
        orientation: "any",
        categories: ["shopping", "business", "lifestyle"],
        icons: [
          {
            src: activeLogo,
            sizes: "192x192 512x512",
            type: activeLogo.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
            purpose: "any maskable"
          },
          {
            src: "/pwa-icon.svg",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "maskable"
          }
        ]
      };
      const blob = new Blob([JSON.stringify(dynamicManifest)], { type: 'application/manifest+json' });
      const manifestUrl = URL.createObjectURL(blob);
      let manifestLink = document.querySelector("link[rel='manifest']");
      if (manifestLink) {
        manifestLink.href = manifestUrl;
      }
    } catch (e) {
      console.warn('Dynamic manifest sync error:', e);
    }
  }, [data.settings?.logoUrl]);

  // Fetch catalog data (Supabase or Local/Cache fallback)
  const fetchData = useCallback(async () => {
    try {
      const result = await catalogService.fetchCatalog();
      if (result) {
        setData(result);
      }
    } catch (err) {
      console.error('Failed to load catalog data', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // ⚡ Debounced delta real-time sync across connected iPads and browsers
    const pendingTimers = new Map();
    const unsubscribe = catalogService.subscribeRealtime((tableName) => {
      // Skip redundant full/delta refetch triggered by this same tab's own mutation
      if (Date.now() - lastLocalMutationRef.current < 1500) {
        return;
      }
      if (pendingTimers.has(tableName)) {
        clearTimeout(pendingTimers.get(tableName));
      }
      const timer = setTimeout(async () => {
        pendingTimers.delete(tableName);
        console.log(`⚡ Real-time delta sync on [${tableName}]`);
        const delta = await catalogService.fetchTable(tableName);
        if (delta) {
          setData(prev => {
            const updated = { ...prev, [delta.key]: delta.value };
            catalogService.updateSnapshotCache(updated);
            return updated;
          });
        } else {
          fetchData();
        }
      }, 350);
      pendingTimers.set(tableName, timer);
    });

    return () => {
      pendingTimers.forEach(t => clearTimeout(t));
      pendingTimers.clear();
      unsubscribe();
    };
  }, [fetchData]);

  // Campaign Counts & Christmas Curation Config
  const christmasConfig = useMemo(() => {
    const raw = data.settings?.christmasConfig;
    return {
      categories:
        Array.isArray(raw?.categories) && raw.categories.length > 0
          ? raw.categories
          : DEFAULT_CHRISTMAS_CATEGORIES,
      modelMap: raw?.modelMap && typeof raw.modelMap === 'object' ? raw.modelMap : {},
    };
  }, [data.settings?.christmasConfig]);

  const christmasCategories = christmasConfig.categories;
  const christmasModelMap = christmasConfig.modelMap;

  const inferXmasCategoryId = useCallback(
    (model) => {
      const explicit = christmasModelMap[model.id];
      if (explicit && christmasCategories.some((c) => c.id === explicit)) return explicit;
      const bySource = christmasCategories.find(
        (c) => c.sourceCategoryId && c.sourceCategoryId === model.categoryId
      );
      return bySource ? bySource.id : christmasCategories[0]?.id || 'xmas-sofas';
    },
    [christmasModelMap, christmasCategories]
  );

  const isModelInChristmas = useCallback(
    (model) => {
      if (!model) return false;
      if (christmasModelMap[model.id]) return true;
      const st = (model.itemType || model.sku || '').toLowerCase();
      return st.includes('کریسمس') || st.includes('christmas');
    },
    [christmasModelMap]
  );

  const { christmasCount, christmasModelsCountMap } = useMemo(() => {
    const map = {};
    let total = 0;
    (data.models || []).forEach((m) => {
      if (isModelInChristmas(m)) {
        total += 1;
        const cId = inferXmasCategoryId(m);
        map[cId] = (map[cId] || 0) + 1;
      }
    });
    return { christmasCount: total, christmasModelsCountMap: map };
  }, [data.models, isModelInChristmas, inferXmasCategoryId]);

  const handleSelectCampaign = useCallback((nextCampaign) => {
    userPickedCampaignRef.current = true;
    setCampaign(nextCampaign);
    if (nextCampaign === 'black_friday' || nextCampaign === 'christmas') {
      setSelectedStatus('all');
    }
    if (nextCampaign === 'christmas') {
      setSelectedCategory((prev) => (prev && prev.startsWith('xmas-') ? prev : 'all'));
    } else {
      setSelectedCategory((prev) => (prev && prev.startsWith('xmas-') ? 'all' : prev));
    }
  }, []);

  // Automatically showcase curated Christmas campaign when items exist & no URL param overrides it
  useEffect(() => {
    if (typeof window === 'undefined' || userPickedCampaignRef.current) return;
    const urlCampaign = new URLSearchParams(window.location.search).get('campaign');
    if (urlCampaign) return;
    if (christmasCount > 0 && campaign !== 'christmas') {
      setCampaign('christmas');
    }
  }, [christmasCount]);

  // Campaign Counts
  const bfCount = useMemo(() => {
    return (data.models || []).filter(m => {
      const st = (m.itemType || m.sku || '').toLowerCase();
      return st.includes('بلاک فرایدەی') || st.includes('black friday');
    }).length;
  }, [data.models]);

  const outletCount = useMemo(() => {
    return (data.models || []).filter(m => {
      const st = (m.itemType || m.sku || '').toLowerCase();
      return !st.includes('بلاک فرایدەی') && !st.includes('black friday');
    }).length;
  }, [data.models]);

  // Protect archived Black Friday items from showing to public shoppers/salespeople;
  // fallback automatically to Christmas (or Outlet) when logged out.
  useEffect(() => {
    if (!isAdmin && campaign === 'black_friday') {
      setCampaign(christmasCount > 0 ? 'christmas' : 'outlet');
    } else if (bfCount === 0 && campaign === 'black_friday' && !isLoading) {
      setCampaign('outlet');
    }
  }, [isAdmin, bfCount, christmasCount, campaign, isLoading]);

  // All categories are always accessible and visible
  const activeCategories = data.categories || [];

  // Storefront-visible models exclude retired Black Friday items (unless explicitly curated into Christmas)
  const storefrontVisibleModels = useMemo(() => {
    return (data.models || []).filter((m) => {
      if (isAdmin) return true;
      const isBFItem = (m.itemType || m.sku || '').toLowerCase().includes('بلاک فرایدەی') ||
                       (m.itemType || m.sku || '').toLowerCase().includes('black friday');
      return !isBFItem || isModelInChristmas(m);
    });
  }, [data.models, isAdmin, isModelInChristmas]);

  // Filter & Sort Models for Grid View
  const filteredModels = useMemo(() => {
    const list = (data.models || []).filter((model) => {
      // 0. Campaign Filter (کریسمس vs ئاوتلێت vs ئەرشیفی بلاک فرایدەی بۆ ئەدمین)
      const isBFItem = (model.itemType || model.sku || '').toLowerCase().includes('بلاک فرایدەی') || 
                       (model.itemType || model.sku || '').toLowerCase().includes('black friday');
      if (campaign === 'christmas') {
        if (!isModelInChristmas(model)) return false;
      } else if (campaign === 'black_friday') {
        if (!isAdmin || !isBFItem) return false;
      } else if (campaign === 'outlet') {
        if (isBFItem) return false;
      } else {
        // 'all' — hide un-curated retired Black Friday items from non-admin storefront
        if (!isAdmin && isBFItem && !isModelInChristmas(model)) return false;
      }

      // 1. Category Filter
      if (selectedCategory !== 'all') {
        if (campaign === 'christmas') {
          if (inferXmasCategoryId(model) !== selectedCategory) return false;
        } else if (model.categoryId !== selectedCategory) {
          return false;
        }
      }

      // 2. Collection Filter
      if (selectedCollection !== 'all' && model.collectionId !== selectedCollection) {
        return false;
      }

      // 3. Status Filter (دۆخی کاڵا: ستۆک، ئاوتلێت، یەدەگ...) - ONLY for Outlet / All
      if (campaign !== 'black_friday' && campaign !== 'christmas' && selectedStatus !== 'all') {
        const itemType = model.itemType || (model.sku && model.sku !== model.name ? model.sku : '');
        if (itemType !== selectedStatus) {
          return false;
        }
      }

      // 4. Search Query (deferred to keep typing smooth)
      if (deferredSearchQuery.trim() !== '') {
        const q = deferredSearchQuery.toLowerCase();
        const nameMatch = (model.name || '').toLowerCase().includes(q);
        const skuMatch = (model.sku || '').toLowerCase().includes(q);
        const notesMatch = (model.notes || '').toLowerCase().includes(q);
        return nameMatch || skuMatch || notesMatch;
      }

      return true;
    });

    // Natural alphanumeric sorting
    return [...list].sort((a, b) => {
      if (sortBy === 'name-desc') {
        return (b.name || '').localeCompare(a.name || '', undefined, { numeric: true, sensitivity: 'base' });
      }
      if (sortBy === 'price-asc') {
        const pA = a.salePrice || a.originalPrice || 0;
        const pB = b.salePrice || b.originalPrice || 0;
        return pA - pB;
      }
      if (sortBy === 'price-desc') {
        const pA = a.salePrice || a.originalPrice || 0;
        const pB = b.salePrice || b.originalPrice || 0;
        return pB - pA;
      }
      if (sortBy === 'discount-desc') {
        const dA = a.originalPrice && a.salePrice && Number(a.salePrice) > 0 && a.originalPrice > a.salePrice ? ((a.originalPrice - a.salePrice) / a.originalPrice) : 0;
        const dB = b.originalPrice && b.salePrice && Number(b.salePrice) > 0 && b.originalPrice > b.salePrice ? ((b.originalPrice - b.salePrice) / b.originalPrice) : 0;
        return dB - dA;
      }
      if (sortBy === 'stock-desc') {
        return (b.stock || 0) - (a.stock || 0);
      }
      if (sortBy === 'newest') {
        return (b.id || '').localeCompare(a.id || '');
      }
      // Default: 'name-asc' (A to Z)
      return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [data.models, selectedCategory, selectedCollection, selectedStatus, deferredSearchQuery, sortBy, campaign, isModelInChristmas, inferXmasCategoryId]);

  // Reset pagination slice when active filters/search/sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategory, selectedCollection, selectedStatus, deferredSearchQuery, sortBy, campaign]);

  const visibleModels = useMemo(() => {
    return filteredModels.slice(0, visibleCount);
  }, [filteredModels, visibleCount]);

  // Unmount print container once printing completes so DOM stays lightweight
  useEffect(() => {
    const handleAfterPrint = () => {
      setModelsToPrint([]);
      setPrintAlbumMeta({ isWishlistAlbum: false });
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const triggerLazyPrint = useCallback(async (list, meta = { isWishlistAlbum: false }) => {
    if (!list || list.length === 0) return;
    await import('./components/PrintSheet');
    setPrintAlbumMeta(meta);
    setModelsToPrint(list);
    // Allow React to mount PrintSheet & start loading print images before opening dialog
    setTimeout(() => {
      window.print();
    }, 350);
  }, []);

  const handlePrintWishlist = useCallback((list) => {
    const target = list && list.length > 0 ? list : wishlistModels;
    if (!target.length) return;
    setIsWishlistOpen(false);
    triggerLazyPrint(target, { isWishlistAlbum: true });
  }, [wishlistModels, triggerLazyPrint]);

  // Robust Print Handlers
  const handlePrintSingle = useCallback((model) => {
    if (!model) return;
    triggerLazyPrint([model]);
  }, [triggerLazyPrint]);

  const handleBatchPrint = useCallback((customList = null) => {
    const list = (customList && Array.isArray(customList) && customList.length > 0)
      ? customList
      : (viewMode === 'grid' ? filteredModels : (data.models || []));
    if (!list || list.length === 0) return;
    triggerLazyPrint(list);
  }, [triggerLazyPrint, viewMode, filteredModels, data.models]);

  // Fast O(1) category & collection lookup maps
  const categoryMap = useMemo(() => {
    const map = new Map();
    (data.categories || []).forEach(c => map.set(c.id, c));
    return map;
  }, [data.categories]);

  const collectionMap = useMemo(() => {
    const map = new Map();
    (data.collections || []).forEach(c => map.set(c.id, c));
    return map;
  }, [data.collections]);

  // Dedicated Category Names for Black Friday Sets vs Outlet Items
  const getCategoryName = useCallback((catId, isBF = false) => {
    if (isBF) {
      if (catId === 'cat-1789155949761') return lang === 'ku' ? 'سێتی دانیشتن' : lang === 'ar' ? 'طقم جلوس' : 'Living Set';
      if (catId === 'cat-1789142347391') return lang === 'ku' ? 'سێتی کۆڕنەر' : lang === 'ar' ? 'طقم زاوية' : 'Corner Set';
      if (catId === 'cat-1792925556263') return lang === 'ku' ? 'سێتی نووستن' : lang === 'ar' ? 'طقم غرفة نوم' : 'Bedroom Set';
      if (catId === 'cat-dining-room') return lang === 'ku' ? 'سێتی نانخواردن' : lang === 'ar' ? 'طقم طعام' : 'Dining Set';
      if (catId === 'cat-sehpa') return lang === 'ku' ? 'سێتی تەپڵەک و سێپایە' : lang === 'ar' ? 'طقم طاولات' : 'Table Set';
      if (catId === 'cat-tv-vitrine') return lang === 'ku' ? 'سێتی فاترین و تیڤی' : lang === 'ar' ? 'طقم فاترينة وتلفزيون' : 'TV & Vitrine Set';
    }

    const cat = categoryMap.get(catId);
    if (!cat) return '';
    return lang === 'ku' ? (cat.name_ku || cat.name) : lang === 'ar' ? (cat.name_ar || cat.name) : (cat.name_en || cat.name);
  }, [categoryMap, lang]);

  const getCollectionName = useCallback((colId) => {
    const col = collectionMap.get(colId);
    return col ? col.name : '';
  }, [collectionMap]);

  // Open slideshow on a specific model
  const openSlideshowOnModel = (model) => {
    const list = filteredModels.length > 0 ? filteredModels : (data.models || []);
    const idx = list.findIndex(m => m.id === model.id);
    if (idx !== -1) {
      setSlideshowIndex(idx);
    }
    setViewMode('slideshow');
  };

  // Admin Actions
  const handleLogin = (password) => {
    if (password === 'ashley123ewq') {
      setIsAdmin(true);
      if (pendingCuratorAfterLoginRef.current) {
        pendingCuratorAfterLoginRef.current = false;
        setTimeout(() => setIsCuratorOpen(true), 80);
      }
      return true;
    }
    return false;
  };

  const handleSaveModel = async (modelData) => {
    lastLocalMutationRef.current = Date.now();
    await catalogService.saveModel(modelData, adminModal.editingModel?.id);
    await fetchData();
  };

  const handleDeleteModel = useCallback(async (model) => {
    if (!window.confirm(t.confirmDelete)) return;
    lastLocalMutationRef.current = Date.now();
    const prevModels = data.models;
    // Optimistic UI removal
    setData(prev => {
      const updated = { ...prev, models: (prev.models || []).filter(m => m.id !== model.id) };
      catalogService.updateSnapshotCache(updated);
      return updated;
    });
    setDetailModel(prev => (prev?.id === model.id ? null : prev));
    try {
      await catalogService.deleteModel(model.id);
    } catch (err) {
      // Revert on failure
      setData(prev => ({ ...prev, models: prevModels }));
    }
  }, [t.confirmDelete, data.models]);

  const handleSaveCategory = async (catData) => {
    lastLocalMutationRef.current = Date.now();
    await catalogService.saveCategory(catData);
    await fetchData();
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm(lang === 'ku' ? 'دڵنیایت لە سڕینەوەی ئەم کەتەگۆرییە؟' : 'Are you sure you want to delete this category?')) return;
    lastLocalMutationRef.current = Date.now();
    await catalogService.deleteCategory(catId);
    await fetchData();
  };

  const handleSaveCollection = async (colData) => {
    lastLocalMutationRef.current = Date.now();
    await catalogService.saveCollection(colData);
    await fetchData();
  };

  const handleDeleteCollection = async (colId) => {
    if (!window.confirm(lang === 'ku' ? 'دڵنیایت لە سڕینەوەی ئەم سێتە؟' : 'Are you sure you want to delete this collection?')) return;
    lastLocalMutationRef.current = Date.now();
    await catalogService.deleteCollection(colId);
    await fetchData();
  };

  const handleClearAllData = async () => {
    if (!window.confirm(lang === 'ku' ? 'ئاگاداری: هەموو مۆدێلەکان و کەتەگۆرییەکان بە تەواوی دەسڕدرێنەوە. ئایا دڵنیایت؟' : 'Warning: All models, collections, and categories will be permanently deleted. Are you sure?')) return;
    lastLocalMutationRef.current = Date.now();
    await catalogService.deleteAllData();
    await fetchData();
  };

  // Bulk save from Spreadsheet (Optimistic update)
  const handleSaveBulk = async (updatedModels) => {
    lastLocalMutationRef.current = Date.now();
    setData(prev => {
      const updated = { ...prev, models: updatedModels };
      catalogService.updateSnapshotCache(updated);
      return updated;
    });
    await catalogService.saveBulkModels(updatedModels);
    await fetchData();
  };

  // Save settings (logo, slideshow timings, ui scale, etc.)
  const handleSaveSettings = async (settingsPayload) => {
    lastLocalMutationRef.current = Date.now();
    await catalogService.saveSettings(settingsPayload);
    await fetchData();
  };

  // Save website logo
  const handleSaveLogo = async (logoUrl) => {
    await handleSaveSettings({ logoUrl });
  };

  // Save curated Christmas models & categories
  const handleSaveChristmasConfig = async (nextConfig) => {
    lastLocalMutationRef.current = Date.now();
    const updatedSettings = { ...(data.settings || {}), christmasConfig: nextConfig };
    setData((prev) => {
      const updated = { ...prev, settings: updatedSettings };
      catalogService.updateSnapshotCache(updated);
      return updated;
    });
    await catalogService.saveSettings(updatedSettings);
    const selectedCount = Object.keys(nextConfig?.modelMap || {}).length;
    if (selectedCount > 0) {
      userPickedCampaignRef.current = true;
      setCampaign('christmas');
      setSelectedCategory('all');
    }
    await fetchData();
  };

  const handleToggleChristmasModel = useCallback(
    async (model) => {
      if (!isAdmin || !model?.id) return;
      const nextMap = { ...christmasModelMap };
      if (nextMap[model.id]) {
        delete nextMap[model.id];
      } else {
        nextMap[model.id] = inferXmasCategoryId(model);
      }
      await handleSaveChristmasConfig({
        categories: christmasCategories,
        modelMap: nextMap,
      });
    },
    [isAdmin, christmasModelMap, christmasCategories, inferXmasCategoryId]
  );

  // ---------------------------------------------------------------
  // LAYOUT: storefront (viewer) vs full-screen admin shell.
  // Only presentation lives here - every prop / handler below is the same one the old layout used.
  // ---------------------------------------------------------------
  const useAdminShell = isAdmin && viewMode !== 'slideshow';

  const navProps = {
    t,
    lang,
    setLang,
    viewMode,
    setViewMode,
    isAdmin,
    setIsAdmin,
    logoUrl: data.settings?.logoUrl || '',
    searchQuery,
    setSearchQuery,
    campaign,
    setCampaign: handleSelectCampaign,
    bfCount,
    outletCount,
    christmasCount,
    openLoginModal: () => setAdminModal({ isOpen: true, type: 'login', editingModel: null }),
    openNewModelModal: () => setAdminModal({ isOpen: true, type: 'model', editingModel: null }),
    openNewCategoryModal: () => setAdminModal({ isOpen: true, type: 'category', editingModel: null }),
    openNewCollectionModal: () => setAdminModal({ isOpen: true, type: 'collection', editingModel: null }),
    openLogoModal: () => setAdminModal({ isOpen: true, type: 'settings', editingModel: null }),
    openSettingsModal: () => setAdminModal({ isOpen: true, type: 'settings', editingModel: null }),
    openPriceMatcherModal: () => setIsPriceMatcherOpen(true),
    openInstallModal: () => setIsInstallModalOpen(true),
    openStudioModal: () => handleOpenStudio(null),
    openCuratorModal: handleOpenCurator,
    openBfArchive: () => {
      handleSelectCampaign('black_friday');
      setViewMode('grid');
    },
    seasonalTheme,
    setSeasonalTheme: handleSetSeasonalTheme,
    wishlistCount: wishlistModels.length,
    onOpenWishlist: () => setIsWishlistOpen(true),
    onBatchPrint: handleBatchPrint,
    filteredCount: filteredModels.length
  };

  const customStatuses = data.settings?.customItemTypes || ['ستۆک', 'یەدەگ', 'ئاوتلێت'];
  const statusColors = data.settings?.customItemTypeColors || {};

  const filterBar = (
    <FilterBar
      t={t}
      lang={lang}
      categories={activeCategories}
      collections={data.collections || []}
      selectedCategory={selectedCategory}
      setSelectedCategory={setSelectedCategory}
      selectedCollection={selectedCollection}
      setSelectedCollection={setSelectedCollection}
      selectedStatus={selectedStatus}
      setSelectedStatus={setSelectedStatus}
      customStatuses={customStatuses}
      statusColors={statusColors}
      models={data.models || []}
      totalCount={data.models?.length || 0}
      filteredCount={filteredModels.length}
      sortBy={sortBy}
      setSortBy={setSortBy}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      campaign={campaign}
      setCampaign={handleSelectCampaign}
      bfCount={bfCount}
      outletCount={outletCount}
      christmasCount={christmasCount}
      christmasCategories={christmasCategories}
      seasonalTheme={seasonalTheme}
      isAdmin={isAdmin}
      onOpenCurator={handleOpenCurator}
      embedded={useAdminShell}
    />
  );

  const handleOpenDetails = useCallback((m) => setDetailModel(m), []);
  const handleEditModel = useCallback((m) => setAdminModal({ isOpen: true, type: 'model', editingModel: m }), []);

  const productGrid = filteredModels.length === 0 ? (
    <div className={`text-center py-20 rounded-3xl border max-w-md mx-auto p-8 ${
      campaign === 'black_friday'
        ? 'bg-[#121217] border-orange-500/20 text-white'
        : seasonalTheme === 'christmas_velvet' && !useAdminShell
          ? 'bg-black/30 backdrop-blur-md border-amber-300/25 text-white'
          : 'bg-white border-slate-200 text-slate-900'
    }`}>
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
        campaign === 'black_friday'
          ? 'bg-orange-500/10 text-orange-400'
          : campaign === 'christmas'
            ? 'bg-amber-400/15 text-amber-300'
            : 'bg-blue-50 text-blue-600'
      }`}>
        {campaign === 'christmas' ? <Sparkles className="w-8 h-8" /> : <PackageOpen className="w-8 h-8" />}
      </div>
      <h4 className="font-bold text-lg">
        {campaign === 'christmas' && christmasCount === 0
          ? 'هێشتا مۆدێل بۆ کەمپەینی کریسمس دیاری نەکراوە'
          : t.noResultsFound}
      </h4>
      <p className={`text-xs mt-1 ${seasonalTheme === 'christmas_velvet' && !useAdminShell ? 'text-amber-100/75' : 'text-slate-400'}`}>
        {campaign === 'christmas' && christmasCount === 0
          ? isAdmin
            ? 'مۆدێل و کەتەگۆرییە تایبەتەکانت بۆ کریسمس هەڵبژێرە (دەتوانیت لە ئاوتلێت یان ئەرشیفی بلاک فرایدەی وەریانبگریت)'
            : 'تکایە لە سەرەوە یان خوارەوە سەردانی بەشی «ئاوتلێت» بکە تا مۆدێلەکان بەم زووانە بڵاو دەبنەوە'
          : 'تکایە گەڕانەکەت بگۆڕە یان فلتەرەکان لابدە'}
      </p>
      {campaign === 'christmas' && isAdmin && (
        <button
          type="button"
          onClick={handleOpenCurator}
          className="mt-4 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#7a0e19] to-amber-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
        >
          🎄 دیاریکردنی مۆدێل و کەتەگۆرییەکانی کریسمس
        </button>
      )}
    </div>
  ) : (
    <>
      <div className={`grid gap-3 sm:gap-4 ${
        useAdminShell
          ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1900px]:grid-cols-6'
          : 'grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
      }`}>
        {visibleModels.map((model) => {
          const isBFSource = (model.itemType || model.sku || '').toLowerCase().includes('بلاک فرایدەی') ||
                             (model.itemType || model.sku || '').toLowerCase().includes('black friday');
          const isBFModel = campaign === 'black_friday' && isBFSource;
          return (
            <ProductCard
              key={model.id}
              model={model}
              t={t}
              categoryName={getCategoryName(model.categoryId, isBFSource)}
              collectionName={getCollectionName(model.collectionId)}
              isAdmin={isAdmin}
              statusColors={statusColors}
              isBlackFriday={isBFModel}
              isChristmasModel={isModelInChristmas(model)}
              isWishlisted={wishlistSet.has(model.id)}
              seasonalTheme={seasonalTheme}
              onOpenDetails={handleOpenDetails}
              onOpenStudio={handleOpenStudio}
              onToggleChristmas={handleToggleChristmasModel}
              onToggleWishlist={toggleWishlistModel}
              onPrintSingle={handlePrintSingle}
              onEdit={handleEditModel}
              onDelete={handleDeleteModel}
            />
          );
        })}
      </div>

      {/* Pagination Controls (loads remaining batches only on demand) */}
      {filteredModels.length > visibleCount && (
        <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}
            className={`px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer flex items-center gap-2 ${
              campaign === 'black_friday'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black hover:brightness-105'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <ChevronDown className="w-4 h-4" />
            <span>بینینی زیاتر</span>
            <span className="font-mono text-xs opacity-80">
              ({visibleCount} / {filteredModels.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setVisibleCount(filteredModels.length)}
            className={`px-4 py-3 rounded-2xl font-bold text-xs border transition-all cursor-pointer ${
              campaign === 'black_friday'
                ? 'border-orange-500/40 text-orange-300 hover:bg-orange-500/10'
                : seasonalTheme === 'christmas_velvet' && !useAdminShell
                  ? 'border-amber-300/35 bg-black/35 text-amber-100 hover:bg-black/50'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            هەمووی نیشان بدە ({filteredModels.length})
          </button>
        </div>
      )}
    </>
  );

  const dualWheelsSection = (
    <div className="w-full relative z-10 mt-10">
      <RadialCategoryWheel
        categories={activeCategories}
        models={data.models || []}
        selectedCategory={selectedCategory}
        onSelectCategory={(catId) => {
          setSelectedCategory(catId);
          setSelectedCollection('all');
        }}
        campaign={campaign}
        setCampaign={handleSelectCampaign}
        logoUrl={data.settings?.logoUrl || ''}
        totalCount={data.models?.length || 0}
        bfCount={bfCount}
        outletCount={outletCount}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lang={lang}
        seasonalTheme={seasonalTheme}
        setSeasonalTheme={handleSetSeasonalTheme}
        onOpenStudio={() => handleOpenStudio(null)}
      />
    </div>
  );

  let pageContent;
  if (isLoading) {
    pageContent = <CatalogSkeletonGrid />;
  } else if (viewMode === 'sheet' && isAdmin) {
    /* SPREADSHEET VIEW: Google Sheets / Excel style editable table */
    pageContent = (
      <Suspense fallback={<CatalogSkeletonGrid />}>
        <AdminSpreadsheet
          models={data.models || []}
          categories={data.categories || []}
          collections={data.collections || []}
          settings={data.settings || {}}
          onSaveSettings={handleSaveSettings}
          t={t}
          lang={lang}
          onSaveBulk={handleSaveBulk}
          onClose={() => setViewMode('grid')}
          onBatchPrint={handleBatchPrint}
        />
      </Suspense>
    );
  } else if (viewMode === 'slideshow') {
    /* SLIDESHOW VIEW: Left Mini-window + Fullscreen Hero Showcase */
    pageContent = (
      <Suspense fallback={<CatalogSkeletonGrid />}>
        <SlideshowView
          models={filteredModels.length > 0 ? filteredModels : storefrontVisibleModels}
          allModels={storefrontVisibleModels}
          categories={data.categories || []}
          collections={data.collections || []}
          t={t}
          lang={lang}
          isAdmin={isAdmin}
          logoUrl={data.settings?.logoUrl || ''}
          settings={data.settings || {}}
          statusColors={statusColors}
          customStatuses={customStatuses}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onPrintSingle={handlePrintSingle}
          onEditModel={(m) => setAdminModal({ isOpen: true, type: 'model', editingModel: m })}
          onOpenSettings={() => setAdminModal({ isOpen: true, type: 'settings', editingModel: null })}
          seasonalTheme={seasonalTheme}
          isBlackFridayCampaign={campaign === 'black_friday'}
          wishlistSet={wishlistSet}
          wishlistCount={wishlistModels.length}
          onToggleWishlist={toggleWishlistModel}
          onOpenWishlist={() => setIsWishlistOpen(true)}
          onExitSlideshow={() => setViewMode('grid')}
          initialIndex={slideshowIndex}
        />
        <Footer seasonalTheme={seasonalTheme} />
      </Suspense>
    );
  } else if (isAdmin) {
    /* ADMIN CATALOG: overview + filters + cards with edit controls + bottom dual wheels */
    pageContent = (
      <div className="flex flex-col">
        <div className="px-4 sm:px-6 pb-8 space-y-4">
          <div id="catalog-content-anchor" className="scroll-mt-6">
            {activeTab === 'stats' ? (
              <Suspense fallback={<CatalogSkeletonGrid />}>
                <AdminDashboard
                  lang={lang}
                  t={t}
                  models={data.models || []}
                  categories={data.categories || []}
                  collections={data.collections || []}
                  customStatuses={customStatuses}
                  statusColors={statusColors}
                />
              </Suspense>
            ) : (
              <div>
                <div>
                  <h2 className="text-[18px] font-black text-slate-900 flex items-center gap-2.5">
                    <span>{lang === 'ar' ? 'الكتالوج' : lang === 'en' ? 'Catalog' : 'کاتەلۆگ'}</span>
                    <span className="text-[12px] font-extrabold font-mono bg-white text-slate-600 rounded-full px-2.5 py-0.5 border border-slate-200">
                      {filteredModels.length}
                    </span>
                  </h2>
                  {filterBar}
                </div>
                {productGrid}
              </div>
            )}
          </div>
        </div>
        {dualWheelsSection}
        <Footer seasonalTheme={seasonalTheme} />
      </div>
    );
  } else {
    /* STOREFRONT (salesperson browsing): Curated Models -> Outlet Wheel -> Footer Details */
    pageContent = (
      <>
        <div id="catalog-content-anchor" className="scroll-mt-6">
          {activeTab === 'stats' ? (
            <div className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
              <Suspense fallback={<CatalogSkeletonGrid />}>
                <AdminDashboard
                  lang={lang}
                  t={t}
                  models={storefrontVisibleModels}
                  categories={data.categories || []}
                  collections={data.collections || []}
                  customStatuses={customStatuses}
                  statusColors={statusColors}
                />
              </Suspense>
            </div>
          ) : (
            <>
              {filterBar}
              <main className="flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 pb-8">
                {productGrid}
              </main>
            </>
          )}
        </div>
        {dualWheelsSection}
        <Footer seasonalTheme={seasonalTheme} />
      </>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 selection:bg-orange-500 selection:text-white ${
      seasonalTheme !== 'classic' ? 'christmas-cursor-theme' : ''
    } ${
      campaign === 'black_friday'
        ? 'bg-[#0b0b0e] text-slate-100'
        : seasonalTheme === 'christmas_velvet'
          ? 'bg-gradient-to-b from-[#330409] via-[#220307] to-[#120204] text-white'
          : seasonalTheme === 'christmas_frost'
            ? 'bg-sky-50/70 text-slate-900'
            : 'bg-slate-50 text-slate-900'
    }`}>

      {/* Seasonal Snowfall Overlay (only mounted when Christmas theme is active) */}
      {seasonalTheme !== 'classic' && (
        <Suspense fallback={null}>
          <ChristmasSnowfall theme={seasonalTheme} />
        </Suspense>
      )}
      
      {/* SCREEN INTERFACE: Hidden entirely on @media print */}
      <div id="screen-root" className="flex-1 flex flex-col no-print">
        
        {/* 1. VERY TOP OF THE ENTIRE PAGE: ANIMATED CHRISTMAS HERO WHEEL (SLEIGH + REINDEER + GIANT BLURRED TREE) */}
        {viewMode !== 'slideshow' && (
          <div className="w-full relative z-20">
            <ChristmasHeroWheel
              christmasCategories={christmasCategories}
              christmasModelsCountMap={christmasModelsCountMap}
              totalChristmasModels={christmasCount}
              selectedCategory={selectedCategory}
              campaign={campaign}
              isAdmin={isAdmin}
              onSelectChristmasCategory={(catId) => {
                userPickedCampaignRef.current = true;
                setCampaign('christmas');
                setSelectedCategory(catId);
                setSelectedCollection('all');
                setSelectedStatus('all');
                setActiveTab('categories');
              }}
              onOpenCurator={handleOpenCurator}
              onOpenStudio={() => handleOpenStudio(null)}
              seasonalTheme={seasonalTheme}
              logoUrl={data.settings?.logoUrl || ''}
            />

            {/* Subtle Divider Line (هێڵی خەیاڵی جیاکەرەوە) */}
            <div className="w-full relative h-[1px] bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
          </div>
        )}

        {/* 2. BELOW CHRISTMAS WHEEL: Admin Shell OR Top Navigation Bar + Selected Models + Bottom Dual Wheels + Footer */}
        {useAdminShell ? (
          <Suspense fallback={<CatalogSkeletonGrid />}>
            <AdminShell {...navProps}>{pageContent}</AdminShell>
          </Suspense>
        ) : (
          <>
            {/* Top Navigation Bar with "بەڕێوەبەر" now sits BELOW the wheel! */}
            {viewMode !== 'slideshow' && <Navbar {...navProps} />}
            {pageContent}
          </>
        )}

        {/* Lazy-loaded Modals (mounted only when opened) */}
        {detailModel && (
          <Suspense fallback={null}>
            <ProductModal
              model={detailModel}
              models={filteredModels.length > 0 ? filteredModels : storefrontVisibleModels}
              onSelectModel={(m) => setDetailModel(m)}
              t={t}
              categoryName={getCategoryName(detailModel.categoryId, (detailModel.itemType || detailModel.sku || '').toLowerCase().includes('بلاک فرایدەی') || (detailModel.itemType || detailModel.sku || '').toLowerCase().includes('black friday'))}
              collectionName={getCollectionName(detailModel.collectionId)}
              logoUrl={data.settings?.logoUrl || ''}
              statusColors={data.settings?.customItemTypeColors || {}}
              isAdmin={isAdmin}
              hideBlackFridayStyle={campaign !== 'black_friday'}
              isWishlisted={wishlistSet.has(detailModel.id)}
              onToggleWishlist={toggleWishlistModel}
              onClose={() => setDetailModel(null)}
              onPrint={handlePrintSingle}
              onOpenStudio={(m) => handleOpenStudio(m)}
              onOpenSlideshow={() => {
                if (detailModel) openSlideshowOnModel(detailModel);
                setDetailModel(null);
              }}
            />
          </Suspense>
        )}

        {adminModal.isOpen && (
          <Suspense fallback={null}>
            <AdminModal
              type={adminModal.type}
              isOpen={adminModal.isOpen}
              onClose={() => setAdminModal({ ...adminModal, isOpen: false })}
              t={t}
              lang={lang}
              categories={data.categories || []}
              collections={data.collections || []}
              editingModel={adminModal.editingModel}
              currentLogo={data.settings?.logoUrl || ''}
              settings={data.settings || {}}
              onLogin={handleLogin}
              onSaveModel={handleSaveModel}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onSaveCollection={handleSaveCollection}
              onDeleteCollection={handleDeleteCollection}
              onSaveLogo={handleSaveLogo}
              onSaveSettings={handleSaveSettings}
              onClearAllData={handleClearAllData}
            />
          </Suspense>
        )}

        {isInstallModalOpen && (
          <Suspense fallback={null}>
            <InstallModal
              isOpen={isInstallModalOpen}
              onClose={() => setIsInstallModalOpen(false)}
              isInstalled={isAppInstalled}
              isIOS={isIOSDevice}
              hasNativePrompt={!!deferredPrompt}
              onNativeInstall={handleNativeInstall}
              lang={lang}
              logoUrl={data.settings?.logoUrl || '/app-logo.jpg'}
            />
          </Suspense>
        )}

        {isPriceMatcherOpen && (
          <Suspense fallback={null}>
            <PriceMatcherModal
              isOpen={isPriceMatcherOpen}
              onClose={() => setIsPriceMatcherOpen(false)}
              models={data.models || []}
              categories={data.categories || []}
              collections={data.collections || []}
              onApplyPriceUpdates={handleApplyMatchedPricesFromApp}
              onImportNewModels={handleImportNewModelsFromApp}
              t={t}
              lang={lang}
            />
          </Suspense>
        )}

        {studioModal.isOpen && (
          <Suspense fallback={null}>
            <ChristmasStudioModal
              isOpen={studioModal.isOpen}
              onClose={() => setStudioModal({ isOpen: false, model: null })}
              initialModel={studioModal.model}
              models={data.models || []}
              categories={data.categories || []}
              collections={data.collections || []}
              logoUrl={data.settings?.logoUrl || ''}
              currency={t.currency}
              lang={lang}
              seasonalTheme={seasonalTheme}
              setSeasonalTheme={handleSetSeasonalTheme}
            />
          </Suspense>
        )}

        {isCuratorOpen && (
          <Suspense fallback={null}>
            <ChristmasCuratorModal
              isOpen={isCuratorOpen}
              onClose={() => setIsCuratorOpen(false)}
              models={data.models || []}
              storeCategories={data.categories || []}
              christmasConfig={christmasConfig}
              onSaveChristmasConfig={handleSaveChristmasConfig}
              lang={lang}
            />
          </Suspense>
        )}

        {isWishlistOpen && (
          <Suspense fallback={null}>
            <WishlistDrawer
              isOpen={isWishlistOpen}
              onClose={() => setIsWishlistOpen(false)}
              wishlistModels={wishlistModels}
              categories={data.categories || []}
              collections={data.collections || []}
              t={t}
              lang={lang}
              seasonalTheme={seasonalTheme}
              onRemove={removeFromWishlist}
              onClear={clearWishlist}
              onOpenDetails={(m) => {
                setIsWishlistOpen(false);
                setDetailModel(m);
              }}
              onPrintWishlist={handlePrintWishlist}
            />
          </Suspense>
        )}

        {/* Floating Luxury Wishlist Quick Pill */}
        {wishlistModels.length > 0 && !isWishlistOpen && viewMode !== 'slideshow' && !detailModel && !studioModal.isOpen && !isCuratorOpen && (
          <button
            type="button"
            onClick={() => setIsWishlistOpen(true)}
            className={`fixed bottom-5 end-5 z-30 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-2xl border transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
              seasonalTheme === 'christmas_velvet'
                ? 'bg-gradient-to-r from-[#7a0e19] via-[#5c0912] to-[#3a040a] text-white border-amber-300/65 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.7)]'
                : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700'
            }`}
            title={t.wishlist || 'سەبەتەی دڵخواز'}
          >
            <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-rose-600 border border-amber-300/70">
              <Heart className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
            </span>
            <div className="text-start leading-tight">
              <div className="text-[11px] font-black text-amber-200 flex items-center gap-1.5">
                <span>{t.wishlist || 'سەبەتەی دڵخواز'}</span>
                <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-full font-mono text-[10px] font-black">
                  {wishlistModels.length}
                </span>
              </div>
              {wishlistTotalPrice > 0 && (
                <div className="text-[10.5px] font-mono font-bold text-white/90">
                  {wishlistTotalPrice.toLocaleString()} {t.currency}
                </div>
              )}
            </div>
          </button>
        )}

      </div>

      {/* PRINT ENGINE: Mounted strictly on demand when printing so 139 print images never download on page load */}
      {modelsToPrint.length > 0 && (
        <Suspense fallback={null}>
          <PrintSheet
            modelsToPrint={modelsToPrint}
            categories={data.categories || []}
            collections={data.collections || []}
            logoUrl={data.settings?.logoUrl || ''}
            logoSubtitle={data.settings?.logoSubtitle || 'SULAIMANIYAH'}
            statusColors={data.settings?.customItemTypeColors || {}}
            categoryColors={data.settings?.categoryColors || {}}
            seasonalTheme={seasonalTheme}
            isWishlistAlbum={printAlbumMeta.isWishlistAlbum}
            t={t}
            lang={lang}
          />
        </Suspense>
      )}

    </div>
  );
}
