import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { compressImageForUpload } from '../utils/imageCompressor';

// Helper to map DB row to frontend Model object
function mapModelFromDB(m) {
  const itemType = (m.sku && m.sku !== m.name) ? m.sku : (m.item_type || '');
  return {
    id: m.id,
    categoryId: m.category_id || '',
    collectionId: m.collection_id || '',
    name: m.name || '',
    sku: m.sku || '',
    itemType: itemType,
    image: m.image || '',
    stock: m.stock !== undefined ? parseInt(m.stock) : 0,
    originalPrice: m.original_price !== undefined ? parseFloat(m.original_price) : 0,
    salePrice: m.sale_price !== undefined ? parseFloat(m.sale_price) : 0,
    notes: m.notes || ''
  };
}

export const DEFAULT_CHRISTMAS_CATEGORIES = [
  { id: 'xmas-sofas', name: 'دانیشتن و قەنەفە', icon: 'Sofa', color: '#dc2626', sourceCategoryId: 'cat-1789155949761' },
  { id: 'xmas-corners', name: 'کۆڕنەر', icon: 'Maximize2', color: '#ea580c', sourceCategoryId: 'cat-1789142347391' },
  { id: 'xmas-bedrooms', name: 'ژووری نووستن', icon: 'Bed', color: '#e11d48', sourceCategoryId: 'cat-1792925556263' },
  { id: 'xmas-accessories', name: 'سێپایە و ئێکسسوارات', icon: 'Coffee', color: '#059669', sourceCategoryId: 'cat-sehpa' },
  { id: 'xmas-dining', name: 'نانخواردن', icon: 'Utensils', color: '#d97706', sourceCategoryId: 'cat-dining-room' },
  { id: 'xmas-tv', name: 'فاترین و تیڤی', icon: 'Tv', color: '#0284c7', sourceCategoryId: 'cat-tv-vitrine' },
];

export const DEFAULT_CHRISTMAS_CONFIG = {
  categories: DEFAULT_CHRISTMAS_CATEGORIES,
  modelMap: {},
};

// Helper to map DB row to frontend Settings object
function mapSettingsFromDB(s) {
  if (!s) return null;
  let extra = {};
  if (s.logo_url && s.logo_url.includes('#cfg=')) {
    try {
      const cfgStr = decodeURIComponent(s.logo_url.split('#cfg=')[1]);
      extra = JSON.parse(cfgStr);
    } catch (e) {}
  }
  const stage1 = extra.stage1Time !== undefined ? parseFloat(extra.stage1Time) : 3.0;
  const zoomMotion = extra.zoomMotionTime !== undefined ? parseFloat(extra.zoomMotionTime) : 5.0;
  const stage3 = extra.stage3Time !== undefined ? parseFloat(extra.stage3Time) : 4.0;
  const zoomRatio = extra.zoomScaleRatio !== undefined ? parseFloat(extra.zoomScaleRatio) : 1.0;
  const customItemTypes = Array.isArray(extra.customItemTypes) && extra.customItemTypes.length > 0
    ? extra.customItemTypes
    : ['ستۆک', 'یەدەگ', 'ئاوتلێت'];
  const rawColors = (extra.customItemTypeColors && typeof extra.customItemTypeColors === 'object')
    ? extra.customItemTypeColors
    : {};
  const customItemTypeColors = { 'ستۆک': '#9333ea', 'ئاوتلێت': '#dc2626', 'یەدەگ': '#2563eb' };
  Object.keys(rawColors).forEach(k => {
    const val = rawColors[k];
    if (typeof val === 'string' && val) {
      customItemTypeColors[k] = val;
    } else if (val && typeof val === 'object' && val.hex) {
      customItemTypeColors[k] = String(val.hex);
    }
  });
  const computedDwell = stage1 + zoomMotion + stage3;

  return {
    logoUrl: s.logo_url ? s.logo_url.split('#cfg=')[0] : '',
    slideshowDwellTime: s.slideshow_dwell_time !== undefined ? parseFloat(s.slideshow_dwell_time) : computedDwell,
    slideshowTransitionTime: s.slideshow_transition_time !== undefined ? parseFloat(s.slideshow_transition_time) : 1.0,
    slideshowShimmerTime: s.slideshow_shimmer_time !== undefined ? parseFloat(s.slideshow_shimmer_time) : 7.0,
    uiScale: s.ui_scale !== undefined ? parseFloat(s.ui_scale) : 1.0,
    stage1Time: stage1,
    zoomMotionTime: zoomMotion,
    stage3Time: stage3,
    zoomScaleRatio: zoomRatio,
    customItemTypes: customItemTypes,
    customItemTypeColors: customItemTypeColors,
    categoryColors: (extra.categoryColors && typeof extra.categoryColors === 'object') ? extra.categoryColors : {},
    currency: extra.currency || 'USD',
    logoSubtitle: extra.logoSubtitle !== undefined ? extra.logoSubtitle : 'SULAIMANIYAH',
    seasonalTheme: extra.seasonalTheme || 'christmas_velvet',
    christmasConfig: (extra.christmasConfig && typeof extra.christmasConfig === 'object')
      ? {
          categories: Array.isArray(extra.christmasConfig.categories) && extra.christmasConfig.categories.length > 0
            ? extra.christmasConfig.categories
            : DEFAULT_CHRISTMAS_CATEGORIES,
          modelMap: (extra.christmasConfig.modelMap && typeof extra.christmasConfig.modelMap === 'object')
            ? extra.christmasConfig.modelMap
            : {},
        }
      : DEFAULT_CHRISTMAS_CONFIG
  };
}

const CATALOG_SNAPSHOT_KEY = 'ashley_catalog_snapshot_v1';
const REQUEST_TIMEOUT_MS = 10000;

function withTimeout(promise, ms = REQUEST_TIMEOUT_MS, label = 'Request') {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function fetchJsonWithTimeout(url, options = {}, ms = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return await res.json();
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function readLocalCatalogSnapshot() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(CATALOG_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.models) && Array.isArray(parsed.categories)) {
      return parsed;
    }
  } catch (e) {}
  return null;
}

function writeLocalCatalogSnapshot(catalog) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      CATALOG_SNAPSHOT_KEY,
      JSON.stringify({
        categories: catalog.categories || [],
        collections: catalog.collections || [],
        models: catalog.models || [],
        settings: catalog.settings || {}
      })
    );
  } catch (e) {}
}

export const catalogService = {
  // 0. Synchronous cached catalog snapshot for 0ms startup
  getCachedCatalogSnapshot() {
    return readLocalCatalogSnapshot();
  },

  // 1. Fetch entire catalog data (explicit required columns + timeout + offline cache fallback)
  async fetchCatalog() {
    if (isSupabaseConfigured && supabase) {
      try {
        const [catRes, colRes, modRes, setRes] = await withTimeout(
          Promise.all([
            supabase
              .from('categories')
              .select('id, name_ku, name_en, name_ar, icon')
              .order('created_at', { ascending: true }),
            supabase
              .from('collections')
              .select('id, category_id, name')
              .order('created_at', { ascending: true }),
            supabase
              .from('models')
              .select('id, category_id, collection_id, name, sku, image, stock, original_price, sale_price, notes')
              .order('created_at', { ascending: false }),
            supabase
              .from('settings')
              .select('logo_url, slideshow_dwell_time, slideshow_transition_time, slideshow_shimmer_time, ui_scale')
              .eq('id', 'global_settings')
              .maybeSingle()
          ]),
          REQUEST_TIMEOUT_MS,
          'Supabase fetchCatalog'
        );

        if (catRes.error || colRes.error || modRes.error) {
          throw catRes.error || colRes.error || modRes.error;
        }

        const categories = (catRes.data || []).map(c => ({
          id: c.id,
          name_ku: c.name_ku,
          name_en: c.name_en,
          name_ar: c.name_ar,
          icon: c.icon
        }));

        const collections = (colRes.data || []).map(c => ({
          id: c.id,
          categoryId: c.category_id,
          name: c.name
        }));

        const models = (modRes.data || []).map(mapModelFromDB).sort((a, b) => 
          (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' })
        );

        const settings = mapSettingsFromDB(setRes?.data) || {
          logoUrl: '',
          slideshowDwellTime: 4.5,
          slideshowTransitionTime: 1.0,
          slideshowShimmerTime: 7.0,
          uiScale: 0.80
        };

        const payload = { categories, collections, models, settings, source: 'supabase' };
        writeLocalCatalogSnapshot(payload);
        return payload;
      } catch (err) {
        console.warn('Supabase fetch failed, trying local/cache fallback:', err);
      }
    }

    // Fallback: Local Express API (only valid when Content-Type is JSON, never Vercel HTML rewrite)
    const localJson = await fetchJsonWithTimeout('/api/data', {}, 5000);
    if (localJson && Array.isArray(localJson.models)) {
      const payload = { ...localJson, source: 'local' };
      writeLocalCatalogSnapshot(payload);
      return payload;
    }

    // Offline / Outage fallback: serve last known snapshot instead of blank catalog
    const cached = readLocalCatalogSnapshot();
    if (cached) {
      return { ...cached, source: 'cache' };
    }

    return { categories: [], collections: [], models: [], settings: {}, source: 'empty' };
  },

  // 1b. Fetch only a single changed table on Realtime updates (avoids 4x redundant queries)
  async fetchTable(tableName) {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      if (tableName === 'models') {
        const res = await withTimeout(
          supabase
            .from('models')
            .select('id, category_id, collection_id, name, sku, image, stock, original_price, sale_price, notes')
            .order('created_at', { ascending: false }),
          REQUEST_TIMEOUT_MS,
          'Supabase fetch models'
        );
        if (res.error) throw res.error;
        const models = (res.data || []).map(mapModelFromDB).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' })
        );
        return { key: 'models', value: models };
      }
      if (tableName === 'categories') {
        const res = await withTimeout(
          supabase
            .from('categories')
            .select('id, name_ku, name_en, name_ar, icon')
            .order('created_at', { ascending: true }),
          REQUEST_TIMEOUT_MS,
          'Supabase fetch categories'
        );
        if (res.error) throw res.error;
        return {
          key: 'categories',
          value: (res.data || []).map(c => ({
            id: c.id,
            name_ku: c.name_ku,
            name_en: c.name_en,
            name_ar: c.name_ar,
            icon: c.icon
          }))
        };
      }
      if (tableName === 'collections') {
        const res = await withTimeout(
          supabase
            .from('collections')
            .select('id, category_id, name')
            .order('created_at', { ascending: true }),
          REQUEST_TIMEOUT_MS,
          'Supabase fetch collections'
        );
        if (res.error) throw res.error;
        return {
          key: 'collections',
          value: (res.data || []).map(c => ({
            id: c.id,
            categoryId: c.category_id,
            name: c.name
          }))
        };
      }
      if (tableName === 'settings') {
        const res = await withTimeout(
          supabase
            .from('settings')
            .select('logo_url, slideshow_dwell_time, slideshow_transition_time, slideshow_shimmer_time, ui_scale')
            .eq('id', 'global_settings')
            .maybeSingle(),
          REQUEST_TIMEOUT_MS,
          'Supabase fetch settings'
        );
        if (res.error) throw res.error;
        const parsed = mapSettingsFromDB(res.data);
        return parsed ? { key: 'settings', value: parsed } : null;
      }
    } catch (err) {
      console.warn(`Supabase delta fetch for [${tableName}] failed:`, err);
    }
    return null;
  },

  updateSnapshotCache(catalog) {
    writeLocalCatalogSnapshot(catalog);
  },

  // 2. Real-time Subscription (Live sync across iPads & devices)
  subscribeRealtime(onUpdate) {
    if (!isSupabaseConfigured || !supabase) return () => {};

    const channel = supabase
      .channel('ashley_realtime_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'models' }, () => onUpdate('models'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => onUpdate('categories'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'collections' }, () => onUpdate('collections'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => onUpdate('settings'))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('⚡ Supabase Realtime connected successfully!');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  },

  // 3. Upload image directly to Supabase Storage or Local server
  async uploadImage(file) {
    let fileToUpload = file;
    try {
      fileToUpload = await compressImageForUpload(file);
    } catch (compressErr) {
      console.warn('Pre-upload compression skipped, uploading original:', compressErr);
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const fileExt = (fileToUpload.name && fileToUpload.name.split('.').pop()) || 'jpg';
        const fileName = `ashley-${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExt}`;
        
        const { error: uploadError } = await withTimeout(
          supabase.storage
            .from('ashley-catalog')
            .upload(fileName, fileToUpload, {
              cacheControl: '31536000',
              upsert: false
            }),
          20000,
          'Image upload'
        );

        if (uploadError) {
          console.error('Supabase storage upload error:', uploadError);
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage
          .from('ashley-catalog')
          .getPublicUrl(fileName);

        return publicUrlData.publicUrl;
      } catch (err) {
        console.warn('Falling back to local upload endpoint:', err);
      }
    }

    // Local upload fallback
    const formData = new FormData();
    formData.append('image', fileToUpload);
    const data = await fetchJsonWithTimeout('/api/upload', { method: 'POST', body: formData }, 15000);
    return data?.url || '';
  },

  // 4. Save Model (Idempotent Insert / Update via Upsert)
  async saveModel(modelData, editingId = null) {
    const dbPayload = {
      category_id: modelData.categoryId || '',
      collection_id: modelData.collectionId || '',
      name: modelData.name || '',
      sku: (modelData.itemType !== undefined && modelData.itemType !== '') ? modelData.itemType : (modelData.name || modelData.sku || ''),
      image: modelData.image || '',
      stock: parseInt(modelData.stock) || 0,
      original_price: parseFloat(modelData.originalPrice) || 0,
      sale_price: parseFloat(modelData.salePrice) || 0,
      notes: modelData.notes || ''
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const targetId = editingId || modelData.id || ('mod-' + Date.now());
        const { error } = await withTimeout(
          editingId
            ? supabase.from('models').update(dbPayload).eq('id', editingId)
            : supabase.from('models').upsert({ id: targetId, ...dbPayload }),
          REQUEST_TIMEOUT_MS,
          'Supabase saveModel'
        );
        if (!error) return true;
        throw error;
      } catch (err) {
        console.warn('Supabase save model error:', err);
      }
    }

    // Local fallback
    if (editingId) {
      await fetch(`/api/models/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelData)
      });
    } else {
      await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelData)
      });
    }
  },

  // 5. Delete Model
  async deleteModel(modelId) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await withTimeout(
          supabase.from('models').delete().eq('id', modelId),
          REQUEST_TIMEOUT_MS,
          'Supabase deleteModel'
        );
        if (error) throw error;
        return true;
      } catch (err) {
        console.warn('Supabase delete model error:', err);
        const localRes = await fetchJsonWithTimeout(`/api/models/${modelId}`, { method: 'DELETE' }, 5000);
        if (!localRes?.success) {
          throw err;
        }
        return true;
      }
    }

    const res = await fetchJsonWithTimeout(`/api/models/${modelId}`, { method: 'DELETE' }, 5000);
    if (!res?.success) {
      throw new Error('Failed to delete model');
    }
    return true;
  },

  // 6. Bulk Save Models (from Excel / Spreadsheet)
  async saveBulkModels(modelsList) {
    if (isSupabaseConfigured && supabase) {
      try {
        // Fetch current model IDs from DB to detect deletions
        const { data: existingRows } = await supabase.from('models').select('id');
        const existingIds = (existingRows || []).map(r => r.id);
        const keepIds = new Set(modelsList.filter(m => m.id).map(m => m.id));
        const idsToDelete = existingIds.filter(id => !keepIds.has(id));

        // Delete items removed by the user in spreadsheet
        if (idsToDelete.length > 0) {
          await supabase.from('models').delete().in('id', idsToDelete);
        }

        // Upsert the remaining models
        if (modelsList.length > 0) {
          const dbModels = modelsList.map((m, idx) => ({
            id: m.id || ('mod-' + Date.now() + '-' + idx),
            category_id: m.categoryId || '',
            collection_id: m.collectionId || '',
            name: m.name || '',
            sku: (m.itemType !== undefined && m.itemType !== '') ? m.itemType : (m.name || m.sku || ''),
            image: m.image || '',
            stock: parseInt(m.stock) || 0,
            original_price: parseFloat(m.originalPrice) || 0,
            sale_price: parseFloat(m.salePrice) || 0,
            notes: m.notes || ''
          }));

          const { error } = await supabase.from('models').upsert(dbModels);
          if (error) console.error('Supabase bulk save upsert error:', error);
        }
        return true;
      } catch (err) {
        console.warn('Supabase bulk save error:', err);
      }
    }

    try {
      await fetch('/api/models/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ models: modelsList })
      });
    } catch (e) {}
  },

  // Reset prices in catalog: 'salePrice' | 'originalPrice' | 'both'
  async resetPrices(resetType = 'salePrice') {
    if (isSupabaseConfigured && supabase) {
      try {
        const updatePayload = {};
        if (resetType === 'salePrice') {
          updatePayload.sale_price = 0;
        } else if (resetType === 'originalPrice') {
          updatePayload.original_price = 0;
        } else if (resetType === 'both') {
          updatePayload.sale_price = 0;
          updatePayload.original_price = 0;
        }

        const { error } = await supabase
          .from('models')
          .update(updatePayload)
          .neq('id', '__NONE__');

        if (error) console.error('Supabase reset prices error:', error);
        return true;
      } catch (err) {
        console.warn('Supabase reset prices error:', err);
      }
    }
  },

  // Delete Category & its associated models & collections
  async deleteCategory(catId) {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('models').delete().eq('category_id', catId);
        await supabase.from('collections').delete().eq('category_id', catId);
        await supabase.from('categories').delete().eq('id', catId);
        return true;
      } catch (err) {
        console.warn('Supabase delete category error:', err);
      }
    }
    try {
      await fetch(`/api/categories/${catId}`, { method: 'DELETE' });
    } catch (e) {}
  },

  // Delete Collection & its associated models
  async deleteCollection(colId) {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('models').delete().eq('collection_id', colId);
        await supabase.from('collections').delete().eq('id', colId);
        return true;
      } catch (err) {
        console.warn('Supabase delete collection error:', err);
      }
    }
    try {
      await fetch(`/api/collections/${colId}`, { method: 'DELETE' });
    } catch (e) {}
  },

  // Delete All Catalog Data (Fresh Reset)
  async deleteAllData() {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('models').delete().neq('id', '');
        await supabase.from('collections').delete().neq('id', '');
        await supabase.from('categories').delete().neq('id', '');
        return true;
      } catch (err) {
        console.warn('Supabase deleteAllData error:', err);
      }
    }
  },

  // 7. Save Category
  async saveCategory(catData) {
    if (isSupabaseConfigured && supabase) {
      try {
        const id = 'cat-' + Date.now();
        const { error } = await supabase.from('categories').insert({
          id,
          name_ku: catData.name_ku || '',
          name_en: catData.name_en || '',
          name_ar: catData.name_ar || '',
          icon: catData.icon || 'Sofa'
        });
        if (!error) return true;
      } catch (err) {
        console.warn('Supabase category save error:', err);
      }
    }

    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(catData)
    });
  },

  // 8. Save Collection
  async saveCollection(colData) {
    if (isSupabaseConfigured && supabase) {
      try {
        const id = 'col-' + Date.now();
        const { error } = await supabase.from('collections').insert({
          id,
          category_id: colData.categoryId || '',
          name: colData.name || ''
        });
        if (!error) return true;
      } catch (err) {
        console.warn('Supabase collection save error:', err);
      }
    }

    await fetch('/api/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(colData)
    });
  },

  // 9. Save Settings (Timings, UI Zoom, Logo)
  async saveSettings(settingsData) {
    const stage1Time = settingsData.stage1Time !== undefined ? parseFloat(settingsData.stage1Time) : 3.0;
    const zoomMotionTime = settingsData.zoomMotionTime !== undefined ? parseFloat(settingsData.zoomMotionTime) : 5.0;
    const stage3Time = settingsData.stage3Time !== undefined ? parseFloat(settingsData.stage3Time) : 4.0;
    const zoomScaleRatio = settingsData.zoomScaleRatio !== undefined ? parseFloat(settingsData.zoomScaleRatio) : 1.0;
    const totalDwellTime = stage1Time + zoomMotionTime + stage3Time;

    const customItemTypes = Array.isArray(settingsData.customItemTypes) 
      ? settingsData.customItemTypes 
      : ['ستۆک', 'یەدەگ', 'ئاوتلێت'];
    const customItemTypeColors = (settingsData.customItemTypeColors && typeof settingsData.customItemTypeColors === 'object')
      ? settingsData.customItemTypeColors
      : { 'ستۆک': '#9333ea', 'ئاوتلێت': '#dc2626', 'یەدەگ': '#2563eb' };
    const categoryColors = (settingsData.categoryColors && typeof settingsData.categoryColors === 'object')
      ? settingsData.categoryColors
      : {};
    let existingExtra = {};
    let rawLogo = (settingsData.logoUrl || '').split('#cfg=')[0];
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: existingSettings } = await supabase.from('settings').select('logo_url').eq('id', 'global_settings').maybeSingle();
        if (existingSettings?.logo_url) {
          if (!rawLogo) {
            rawLogo = existingSettings.logo_url.split('#cfg=')[0];
          }
          if (existingSettings.logo_url.includes('#cfg=')) {
            existingExtra = JSON.parse(decodeURIComponent(existingSettings.logo_url.split('#cfg=')[1])) || {};
          }
        }
      } catch (e) {}
    }

    const currency = settingsData.currency || existingExtra.currency || 'USD';
    const logoSubtitle = settingsData.logoSubtitle !== undefined ? settingsData.logoSubtitle : (existingExtra.logoSubtitle || 'SULAIMANIYAH');
    const seasonalTheme = settingsData.seasonalTheme || existingExtra.seasonalTheme || 'christmas_velvet';
    const christmasConfig = (settingsData.christmasConfig && typeof settingsData.christmasConfig === 'object')
      ? settingsData.christmasConfig
      : (existingExtra.christmasConfig || DEFAULT_CHRISTMAS_CONFIG);

    const extraCfg = {
      stage1Time,
      zoomMotionTime,
      stage3Time,
      zoomScaleRatio,
      customItemTypes,
      customItemTypeColors,
      categoryColors,
      currency,
      logoSubtitle,
      seasonalTheme,
      christmasConfig,
    };

    const encodedLogo = rawLogo 
      ? `${rawLogo}#cfg=${encodeURIComponent(JSON.stringify(extraCfg))}` 
      : `#cfg=${encodeURIComponent(JSON.stringify(extraCfg))}`;

    if (isSupabaseConfigured && supabase) {
      try {
        const dbSettings = {
          id: 'global_settings',
          logo_url: encodedLogo,
          slideshow_dwell_time: totalDwellTime,
          slideshow_transition_time: settingsData.slideshowTransitionTime !== undefined ? parseFloat(settingsData.slideshowTransitionTime) : 1.0,
          slideshow_shimmer_time: settingsData.slideshowShimmerTime !== undefined ? parseFloat(settingsData.slideshowShimmerTime) : 7.0,
          ui_scale: settingsData.uiScale !== undefined ? parseFloat(settingsData.uiScale) : 1.0,
          updated_at: new Date().toISOString()
        };

        const { error } = await supabase.from('settings').upsert(dbSettings);
        if (!error) return true;
      } catch (err) {
        console.warn('Supabase settings save error:', err);
      }
    }

    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...settingsData, stage1Time, zoomMotionTime, stage3Time, zoomScaleRatio, slideshowDwellTime: totalDwellTime })
    });
  }
};
