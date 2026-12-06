import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Check,
  Plus,
  Trash2,
  Search,
  Sparkles,
  Save,
  RotateCcw,
  FolderPlus,
  CheckSquare,
  Square
} from 'lucide-react';
import { DEFAULT_CHRISTMAS_CATEGORIES } from '../services/catalogService';
import { getOptimizedImageUrl } from '../utils/imageUrl';

const ICON_OPTIONS = [
  { id: 'Sofa', label: 'قەنەفە' },
  { id: 'Maximize2', label: 'کۆڕنەر' },
  { id: 'Bed', label: 'نووستن' },
  { id: 'Coffee', label: 'سێپایە / ئێکسسوارات' },
  { id: 'Utensils', label: 'نانخواردن' },
  { id: 'Tv', label: 'تیڤی و فاترین' },
  { id: 'Gift', label: 'دیاری کریسمس' },
  { id: 'Crown', label: 'شاهانە / VIP' },
  { id: 'TreePine', label: 'داری کریسمس' },
  { id: 'Sparkles', label: 'ئۆفەری تایبەت' },
];

const COLOR_OPTIONS = [
  '#dc2626',
  '#ea580c',
  '#d97706',
  '#059669',
  '#0284c7',
  '#9333ea',
  '#e11d48',
  '#be123c',
];

function inferDefaultXmasCatId(model, xmasCats) {
  const match = xmasCats.find((c) => c.sourceCategoryId && c.sourceCategoryId === model.categoryId);
  return match ? match.id : (xmasCats[0]?.id || 'xmas-sofas');
}

export default function ChristmasCuratorModal({
  isOpen,
  onClose,
  models = [],
  storeCategories = [],
  christmasConfig,
  onSaveChristmasConfig,
  lang = 'ku',
}) {
  const [tab, setTab] = useState('models'); // 'models' | 'categories'
  const [xmasCategories, setXmasCategories] = useState(
    () => christmasConfig?.categories || DEFAULT_CHRISTMAS_CATEGORIES
  );
  const [modelMap, setModelMap] = useState(() => christmasConfig?.modelMap || {});

  const [search, setSearch] = useState('');
  const [sourceCatFilter, setSourceCatFilter] = useState('all');
  const [sourceCampaignFilter, setSourceCampaignFilter] = useState('all'); // 'all' | 'outlet' | 'bf_archive'
  const [onlySelected, setOnlySelected] = useState(false);
  const [bulkTargetCatId, setBulkTargetCatId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Add category form state
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Gift');
  const [newCatColor, setNewCatColor] = useState('#dc2626');

  useEffect(() => {
    if (isOpen) {
      const cats =
        christmasConfig?.categories && christmasConfig.categories.length > 0
          ? christmasConfig.categories
          : DEFAULT_CHRISTMAS_CATEGORIES;
      setXmasCategories(cats);
      setModelMap(christmasConfig?.modelMap || {});
      setBulkTargetCatId(cats[0]?.id || '');
    }
  }, [isOpen, christmasConfig]);

  const selectedCount = useMemo(() => Object.keys(modelMap || {}).length, [modelMap]);

  const isBfArchivedModel = (m) => {
    const st = (m?.itemType || m?.sku || '').toLowerCase();
    return st.includes('بلاک فرایدەی') || st.includes('black friday');
  };

  const bfArchiveCount = useMemo(
    () => (models || []).filter((m) => isBfArchivedModel(m)).length,
    [models]
  );
  const outletSourceCount = useMemo(
    () => (models || []).filter((m) => !isBfArchivedModel(m)).length,
    [models]
  );

  const filteredModels = useMemo(() => {
    return (models || []).filter((m) => {
      const isSelected = Boolean(modelMap[m.id]);
      const isBF = isBfArchivedModel(m);
      if (onlySelected && !isSelected) return false;
      if (sourceCampaignFilter === 'bf_archive' && !isBF) return false;
      if (sourceCampaignFilter === 'outlet' && isBF) return false;
      if (sourceCatFilter !== 'all' && m.categoryId !== sourceCatFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (m.name || '').toLowerCase().includes(q) ||
          (m.sku || '').toLowerCase().includes(q) ||
          (m.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [models, modelMap, onlySelected, sourceCampaignFilter, sourceCatFilter, search]);

  if (!isOpen) return null;

  const toggleModel = (model) => {
    setModelMap((prev) => {
      const next = { ...prev };
      if (next[model.id]) {
        delete next[model.id];
      } else {
        next[model.id] = bulkTargetCatId || inferDefaultXmasCatId(model, xmasCategories);
      }
      return next;
    });
  };

  const assignModelCategory = (modelId, catId) => {
    setModelMap((prev) => ({
      ...prev,
      [modelId]: catId,
    }));
  };

  const handleSelectAllFiltered = () => {
    setModelMap((prev) => {
      const next = { ...prev };
      filteredModels.forEach((m) => {
        if (!next[m.id]) {
          next[m.id] = bulkTargetCatId || inferDefaultXmasCatId(m, xmasCategories);
        }
      });
      return next;
    });
  };

  const handleClearFiltered = () => {
    setModelMap((prev) => {
      const next = { ...prev };
      filteredModels.forEach((m) => {
        delete next[m.id];
      });
      return next;
    });
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const newId = `xmas-${Date.now()}`;
    setXmasCategories((prev) => [
      ...prev,
      { id: newId, name: trimmed, icon: newCatIcon, color: newCatColor },
    ]);
    setNewCatName('');
  };

  const handleUpdateCategory = (id, patch) => {
    setXmasCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleDeleteCategory = (id) => {
    if (xmasCategories.length <= 1) return;
    const remaining = xmasCategories.filter((c) => c.id !== id);
    const fallbackId = remaining[0].id;
    setXmasCategories(remaining);
    setModelMap((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((mId) => {
        if (next[mId] === id) next[mId] = fallbackId;
      });
      return next;
    });
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onSaveChristmasConfig({
        categories: xmasCategories,
        modelMap,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-l from-[#5c0a12] via-[#7a0e19] to-[#111827] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold">
                بەڕێوەبردنی مۆدێل و کەتەگۆرییەکانی جەرخی کریسمس
              </h2>
              <p className="text-[11px] text-amber-100/80">
                دیاریبکە کام مۆدێلانە بچنە بەشی سەرەوەی کریسمس و سەر بە چ کەتەگۆرییەکی کریسمس بن (لە ئاوتلێتیش دەمێننەوە)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('models')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tab === 'models' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              ١. هەڵبژاردنی مۆدێلەکان ({selectedCount} دیاریکراو)
            </button>
            <button
              type="button"
              onClick={() => setTab('categories')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                tab === 'categories' ? 'bg-rose-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              ٢. کەتەگۆری و بەشەکانی جەرخی کریسمس ({xmasCategories.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:brightness-105 disabled:opacity-60 text-white text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'خەزن دەکرێت...' : 'پاشەکەوتکردن و نیشاندان لە سایت'}</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-slate-50/70">
          {tab === 'models' ? (
            <div className="space-y-3">
              {/* Filter & Bulk Assign Bar */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="گەڕان بە ناوی مۆدێل یان کۆد..."
                    className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white outline-none"
                  />
                </div>

                <select
                  value={sourceCatFilter}
                  onChange={(e) => setSourceCatFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none"
                >
                  <option value="all">هەموو کەتەگۆرییەکانی سایت</option>
                  {storeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.name_ar || c.name : c.name_ku || c.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setOnlySelected((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    onlySelected
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  تەنها دیاریکراوەکان ({selectedCount})
                </button>
              </div>

              {/* Source Campaign Quick Tabs: All / Outlet / Black Friday Archive */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', label: `هەموو کاڵاکان (${models.length})` },
                  { id: 'outlet', label: `🏷️ ئاوتلێت (${outletSourceCount})` },
                  { id: 'bf_archive', label: `📦 ئەرشیفی بلاک فرایدەی (${bfArchiveCount})` },
                ].map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSourceCampaignFilter(sc.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      sourceCampaignFilter === sc.id
                        ? sc.id === 'bf_archive'
                          ? 'bg-slate-900 text-amber-300 border-amber-400/60'
                          : 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {/* Bulk Controls */}
              <div className="flex items-center justify-between gap-2 flex-wrap bg-amber-50/80 border border-amber-200 rounded-2xl px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-amber-950">بۆ زیادکردنی خێرا بیانخە ناو بەشی:</span>
                  <select
                    value={bulkTargetCatId}
                    onChange={(e) => setBulkTargetCatId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-amber-300 bg-white font-bold text-slate-800 outline-none"
                  >
                    <option value="">خۆکارانە بەپێی جۆری کاڵا</option>
                    {xmasCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer flex items-center gap-1"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>هەموو ئەمانە دیاری بکە ({filteredModels.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFiltered}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>لابردنی ئەمانە</span>
                  </button>
                </div>
              </div>

              {/* Models Checklist Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredModels.map((model) => {
                  const assignedCatId = modelMap[model.id];
                  const isChecked = Boolean(assignedCatId);
                  return (
                    <div
                      key={model.id}
                      className={`p-2.5 rounded-2xl border transition-all flex items-center gap-3 ${
                        isChecked
                          ? 'bg-rose-50/70 border-rose-400 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleModel(model)}
                        className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-rose-700 border-rose-700 text-white'
                            : 'bg-slate-50 border-slate-300 text-transparent hover:border-rose-400'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      <img
                        src={getOptimizedImageUrl(model.image, 'thumb') || '/app-logo.jpg'}
                        alt={model.name}
                        className="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-200/70 cursor-pointer"
                        loading="lazy"
                        onClick={() => toggleModel(model)}
                      />

                      <div className="flex-1 min-w-0">
                        <div
                          className="text-xs font-bold text-slate-900 truncate cursor-pointer"
                          dir="ltr"
                          onClick={() => toggleModel(model)}
                        >
                          {model.name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{model.salePrice ? `$${model.salePrice}` : ''}</span>
                          {model.stock > 0 && <span>• {model.stock} دانە</span>}
                        </div>
                      </div>

                      {isChecked && (
                        <select
                          value={assignedCatId}
                          onChange={(e) => assignModelCategory(model.id, e.target.value)}
                          className="px-2 py-1.5 rounded-xl border border-rose-300 bg-white text-[11px] font-bold text-rose-900 outline-none max-w-[145px]"
                        >
                          {xmasCategories.map((xc) => (
                            <option key={xc.id} value={xc.id}>
                              {xc.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* TAB 2: CUSTOM CHRISTMAS CATEGORIES FOR THE TOP WHEEL */
            <div className="space-y-4">
              {/* Add New Christmas Category */}
              <form
                onSubmit={handleAddCategory}
                className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <FolderPlus className="w-4 h-4 text-rose-700" />
                  <span>زیادکردنی بەشێکی نوێ تەنها بۆ جەرخی کریسمس</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="ناوی بەش (وەک: دیاری سەری ساڵ)..."
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                  <select
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic.id} value={ic.id}>
                        ئایکۆن: {ic.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>زیادکردن</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-500">ڕەنگ:</span>
                  {COLOR_OPTIONS.map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => setNewCatColor(clr)}
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        newCatColor === clr ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                      }`}
                      style={{ backgroundColor: clr }}
                    />
                  ))}
                </div>
              </form>

              {/* Existing Christmas Categories Editor */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    بەشەکانی ناو جەرخی کریسمس ({xmasCategories.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setXmasCategories(DEFAULT_CHRISTMAS_CATEGORIES)}
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>گەڕاندنەوە بۆ بنەڕەت</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {xmasCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="color"
                        value={cat.color || '#dc2626'}
                        onChange={(e) => handleUpdateCategory(cat.id, { color: e.target.value })}
                        className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) => handleUpdateCategory(cat.id, { name: e.target.value })}
                        className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none"
                      />
                      <select
                        value={cat.icon || 'Gift'}
                        onChange={(e) => handleUpdateCategory(cat.id, { icon: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none"
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                      {xmasCategories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="سڕینەوە"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
