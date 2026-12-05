import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import * as XLSX from 'xlsx';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  Plus, 
  Trash2, 
  Save, 
  Image as ImageIcon, 
  ImageOff,
  Check, 
  CheckCheck,
  AlertCircle,
  FolderPlus,
  FolderArchive,
  ArrowUpDown,
  ArrowDownAZ,
  ArrowUpZA,
  Tag,
  Edit3,
  RotateCcw,
  Palette,
  Printer,
  Ticket,
  Search,
  X,
  Copy,
  ExternalLink,
  Share2,
  Filter,
  FilterX,
  DollarSign,
  Sparkles,
  ShieldAlert,
  ChevronDown
} from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { downloadAllImagesAsZip, downloadModelImage } from '../services/imageExportService';
import StickerSheet from './StickerSheet';
import PriceMatcherModal from './PriceMatcherModal';
import { 
  STATUS_COLOR_PALETTE, 
  DEFAULT_STATUS_COLORS, 
  getStatusColor, 
  getStatusBadgeStyle, 
  getStatusDotStyle,
  normalizeHex 
} from '../utils/statusColors';
import { getCategoryColor } from '../utils/categoryColors';
import { getOptimizedImageUrl } from '../utils/imageUrl';
import ProgressiveImage from './ProgressiveImage';
import { 
  extractSmartModel, 
  cleanNumericPrice, 
  inferCategoryFromText, 
  getCategoryGroup 
} from '../utils/modelExtractor';

export default function AdminSpreadsheet({
  models,
  categories,
  collections,
  settings,
  onSaveSettings,
  t,
  lang,
  onSaveBulk,
  onClose,
  onBatchPrint
}) {
  const [customStatuses, setCustomStatuses] = useState(() => {
    if (settings?.customItemTypes && settings.customItemTypes.length > 0) {
      return settings.customItemTypes;
    }
    return ['ستۆک', 'یەدەگ', 'ئاوتلێت'];
  });
  const [statusColors, setStatusColors] = useState(() => {
    return settings?.customItemTypeColors || DEFAULT_STATUS_COLORS;
  });
  const [newStatusColor, setNewStatusColor] = useState('#9333ea');
  const [activeColorPickerFor, setActiveColorPickerFor] = useState(null); // status name or '__NEW__'
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatusInput, setNewStatusInput] = useState('');
  const [editingStatus, setEditingStatus] = useState(null); // { oldName: '', newName: '' }

  const [tableData, setTableData] = useState(() => {
    const list = (models || []).map(m => ({
      ...m,
      itemType: m.itemType || (m.sku && m.sku !== m.name ? m.sku : '')
    }));
    return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' }));
  });
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [tableSearch, setTableSearch] = useState('');
  const searchInputRef = useRef(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [dragOverRowId, setDragOverRowId] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null); // 2-Factor deletion state
  const [isExportingImages, setIsExportingImages] = useState(false);
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0, text: '' });
  const [stickerModal, setStickerModal] = useState({ isOpen: false, items: [] });
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isPriceMatcherOpen, setIsPriceMatcherOpen] = useState(false);
  const fileInputRef = useRef(null);

  // Apply price updates from PriceMatcherModal
  const handleApplyMatchedPrices = async (updatedCatalog) => {
    setTableData(updatedCatalog);
    if (onSaveBulk) {
      await onSaveBulk(updatedCatalog);
    }
  };

  // Import new models from PriceMatcherModal
  const handleImportNewModelsFromMatcher = async (newModels) => {
    const combined = [...newModels, ...tableData];
    setTableData(combined);
    if (onSaveBulk) {
      await onSaveBulk(combined);
    }
  };

  // 2-Factor Price Reset States (سفرکردنەوەی نرخەکان بە ٢ فاکتەر)
  const [priceResetCandidate, setPriceResetCandidate] = useState(null);
  const [priceResetConfirmed, setPriceResetConfirmed] = useState(false);
  const [isResettingPrice, setIsResettingPrice] = useState(false);
  const [isPriceResetDropdownOpen, setIsPriceResetDropdownOpen] = useState(false);
  const priceResetDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (priceResetDropdownRef.current && !priceResetDropdownRef.current.contains(e.target)) {
        setIsPriceResetDropdownOpen(false);
      }
    };
    if (isPriceResetDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPriceResetDropdownOpen]);

  const handleExecutePriceReset = async () => {
    if (!priceResetCandidate) return;
    setIsResettingPrice(true);
    const { target } = priceResetCandidate; // 'salePrice' | 'originalPrice' | 'both'

    const updated = tableData.map(m => {
      if (target === 'salePrice') {
        return { ...m, salePrice: 0 };
      }
      if (target === 'originalPrice') {
        return { ...m, originalPrice: 0 };
      }
      return { ...m, salePrice: 0, originalPrice: 0 };
    });

    try {
      setTableData(updated);
      if (onSaveBulk) {
        await onSaveBulk(updated);
      }
      await catalogService.resetPrices(target);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2500);
      setPriceResetCandidate(null);
      setPriceResetConfirmed(false);
    } catch (err) {
      alert('هەڵە لە سفرکردنەوەی نرخەکان: ' + err.message);
    } finally {
      setIsResettingPrice(false);
    }
  };

  // Column header filter states (Google Sheets / Excel style)
  const [columnFilters, setColumnFilters] = useState({});
  const [activeFilterColumn, setActiveFilterColumn] = useState(null);
  const [filterPopoverPos, setFilterPopoverPos] = useState({ top: 0, left: 0 });
  const [filterSearchQuery, setFilterSearchQuery] = useState('');
  const [tempFilterSelection, setTempFilterSelection] = useState(new Set());
  const filterPopoverRef = useRef(null);

  const getColumnTitle = (colKey) => {
    switch (colKey) {
      case 'name': return t.modelName || 'ناوی مۆدێل';
      case 'categoryId': return t.category || 'کەتەگۆری';
      case 'collectionId': return t.collection || 'سێت';
      case 'itemType': return t.itemStatus || 'دۆخی کاڵا';
      case 'stock': return t.stockCount || 'عدد';
      case 'originalPrice': return t.oldPriceLabel || 'نرخی پێشوو';
      case 'salePrice': return t.newPriceLabel || 'نرخی ئاوت لێت';
      case 'notes': return t.notes || 'تێبینی';
      default: return colKey;
    }
  };

  const isColumnFiltered = (colKey) => {
    const f = columnFilters[colKey];
    return Array.isArray(f) ? f.length > 0 : Boolean(f);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    for (const k of Object.keys(columnFilters)) {
      if (isColumnFiltered(k)) count++;
    }
    if (selectedCategory && selectedCategory !== 'all') count++;
    return count;
  }, [columnFilters, selectedCategory]);

  const handleClearAllFilters = () => {
    setColumnFilters({});
    setSelectedCategory('all');
    setTableSearch('');
  };

  const getDistinctColumnValues = (colKey) => {
    const map = new Map();

    tableData.forEach(row => {
      let rawVal = row[colKey];
      let displayVal = '';
      let color = null;

      if (colKey === 'categoryId') {
        const cat = categories.find(c => c.id === rawVal);
        displayVal = cat ? (lang === 'ku' ? (cat.name_ku || cat.name) : (cat.name_en || cat.name)) : '(بێ کەتەگۆری)';
        color = cat ? getCategoryColor(cat, settings?.categoryColors) : null;
        rawVal = rawVal || '__EMPTY__';
      } else if (colKey === 'collectionId') {
        const col = collections.find(c => c.id === rawVal);
        displayVal = col ? col.name : '(بێ سێت)';
        rawVal = rawVal || '__EMPTY__';
      } else if (colKey === 'itemType') {
        displayVal = rawVal || '(بێ دۆخ)';
        color = rawVal ? getStatusColor(rawVal, statusColors) : null;
        rawVal = rawVal || '__EMPTY__';
      } else if (colKey === 'stock') {
        rawVal = row.stock !== undefined && row.stock !== '' ? Number(row.stock) : 0;
        displayVal = `${rawVal} دانە`;
      } else if (colKey === 'originalPrice' || colKey === 'salePrice') {
        rawVal = Number(row[colKey]) || 0;
        displayVal = rawVal > 0 ? `${rawVal.toLocaleString()} ${t.currency || '$'}` : '0';
      } else {
        displayVal = String(rawVal || '(بەتاڵ)');
        rawVal = rawVal || '__EMPTY__';
      }

      if (!map.has(rawVal)) {
        map.set(rawVal, {
          key: rawVal,
          label: displayVal,
          count: 1,
          color
        });
      } else {
        map.get(rawVal).count += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) => (a.label || '').localeCompare(b.label || '', undefined, { numeric: true }));
  };

  // Popover open handler
  const handleOpenFilterPopover = (e, colKey) => {
    e.stopPropagation();
    if (activeFilterColumn === colKey) {
      setActiveFilterColumn(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const popoverWidth = 270;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    let left = rect.left;
    if (left + popoverWidth > windowWidth - 12) {
      left = Math.max(12, windowWidth - popoverWidth - 12);
    }

    let top = rect.bottom + 4;
    if (top + 340 > windowHeight) {
      top = Math.max(12, rect.top - 340);
    }

    setFilterPopoverPos({ top, left });
    setActiveFilterColumn(colKey);
    setFilterSearchQuery('');

    const distinct = getDistinctColumnValues(colKey);
    const current = columnFilters[colKey];
    if (Array.isArray(current) && current.length > 0) {
      setTempFilterSelection(new Set(current));
    } else {
      setTempFilterSelection(new Set(distinct.map(d => d.key)));
    }
  };

  // Click outside / Escape effect
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (activeFilterColumn && filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        if (!e.target.closest(`[data-filter-trigger="${activeFilterColumn}"]`)) {
          setActiveFilterColumn(null);
        }
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape' && activeFilterColumn) {
        setActiveFilterColumn(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [activeFilterColumn]);

  const handleToggleValue = (key) => {
    const next = new Set(tempFilterSelection);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setTempFilterSelection(next);
  };

  const handleSelectAllValues = () => {
    const distinct = getDistinctColumnValues(activeFilterColumn);
    setTempFilterSelection(new Set(distinct.map(d => d.key)));
  };

  const handleClearAllValues = () => {
    setTempFilterSelection(new Set());
  };

  const handleApplyColumnFilter = () => {
    const distinct = getDistinctColumnValues(activeFilterColumn);
    if (tempFilterSelection.size >= distinct.length) {
      const next = { ...columnFilters };
      delete next[activeFilterColumn];
      setColumnFilters(next);
    } else {
      setColumnFilters({
        ...columnFilters,
        [activeFilterColumn]: Array.from(tempFilterSelection)
      });
    }
    setActiveFilterColumn(null);
  };

  const handleResetColumnFilter = () => {
    const next = { ...columnFilters };
    delete next[activeFilterColumn];
    setColumnFilters(next);
    setActiveFilterColumn(null);
  };

  const distinctValuesForActiveColumn = useMemo(() => {
    if (!activeFilterColumn) return [];
    return getDistinctColumnValues(activeFilterColumn);
  }, [activeFilterColumn, tableData, categories, collections, statusColors]);

  const searchedValuesForActiveColumn = useMemo(() => {
    const q = filterSearchQuery.trim().toLowerCase();
    if (!q) return distinctValuesForActiveColumn;
    return distinctValuesForActiveColumn.filter(v => 
      (v.label || '').toLowerCase().includes(q) || String(v.key || '').toLowerCase().includes(q)
    );
  }, [distinctValuesForActiveColumn, filterSearchQuery]);

  // Category counts across entire table
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const m of tableData) {
      if (m.categoryId) {
        counts[m.categoryId] = (counts[m.categoryId] || 0) + 1;
      }
    }
    return counts;
  }, [tableData]);

  // In-table real-time filtered dataset (filters by Selected Category + Column Filters + Search Query)
  const filteredTableData = useMemo(() => {
    let list = tableData;

    // 1. Filter by category strip
    if (selectedCategory && selectedCategory !== 'all') {
      list = list.filter(row => row.categoryId === selectedCategory);
    }

    // 2. Filter by Column-level filters (Google Sheets / Excel style)
    const activeFilterKeys = Object.keys(columnFilters).filter(k => {
      const f = columnFilters[k];
      return Array.isArray(f) ? f.length > 0 : Boolean(f);
    });

    if (activeFilterKeys.length > 0) {
      list = list.filter(row => {
        for (const colKey of activeFilterKeys) {
          const filterVal = columnFilters[colKey];
          if (!filterVal) continue;

          if (Array.isArray(filterVal)) {
            let rowVal = row[colKey];
            if (colKey === 'categoryId' || colKey === 'collectionId' || colKey === 'itemType') {
              rowVal = rowVal || '__EMPTY__';
            } else if (colKey === 'stock' || colKey === 'salePrice' || colKey === 'originalPrice') {
              rowVal = Number(rowVal) || 0;
            } else {
              rowVal = rowVal || '__EMPTY__';
            }
            if (!filterVal.includes(rowVal)) {
              return false;
            }
          } else if (typeof filterVal === 'string') {
            const q = filterVal.toLowerCase();
            const rowVal = String(row[colKey] || '').toLowerCase();
            if (!rowVal.includes(q)) {
              return false;
            }
          }
        }
        return true;
      });
    }

    // 3. Filter by search query (Ctrl+F)
    const q = tableSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter((row) => {
      if ((row.name || '').toLowerCase().includes(q)) return true;
      if ((row.itemType || '').toLowerCase().includes(q)) return true;
      if ((row.sku || '').toLowerCase().includes(q)) return true;

      const cat = categories.find(c => c.id === row.categoryId);
      if (cat) {
        if ((cat.name_ku || '').toLowerCase().includes(q)) return true;
        if ((cat.name_en || '').toLowerCase().includes(q)) return true;
        if ((cat.name_ar || '').toLowerCase().includes(q)) return true;
      }

      const col = collections.find(c => c.id === row.collectionId);
      if (col && (col.name || '').toLowerCase().includes(q)) return true;

      if ((row.notes || '').toLowerCase().includes(q)) return true;
      if (String(row.stock ?? '').toLowerCase().includes(q)) return true;
      if (String(row.salePrice ?? '').toLowerCase().includes(q)) return true;
      if (String(row.originalPrice ?? '').toLowerCase().includes(q)) return true;

      return false;
    });
  }, [tableData, selectedCategory, columnFilters, tableSearch, categories, collections]);

  // Bulk apply status to items (either only those with empty status, or all items)
  const handleBulkApplyStatus = (statusName, onlyEmpty = true) => {
    if (!statusName) return;
    let count = 0;
    setTableData(prev => {
      return prev.map(row => {
        if (onlyEmpty) {
          if (!row.itemType || !row.itemType.trim()) {
            count++;
            return { ...row, itemType: statusName };
          }
          return row;
        } else {
          count++;
          return { ...row, itemType: statusName };
        }
      });
    });
    alert(
      onlyEmpty 
        ? `دۆخی "${statusName}" بۆ ${count} مۆدێلی بێ دۆخ دیاری کرا.` 
        : `دۆخی "${statusName}" بۆ هەموو ${count} مۆدێل دیاری کرا.`
    );
  };

  // Open sticker modal for a single model
  const handlePrintSingleSticker = (row) => {
    setStickerModal({ isOpen: true, items: [row] });
  };

  // Open sticker modal for all items in the current view (filtered or all)
  const handleOpenStickerBulkModal = () => {
    const targetItems = filteredTableData.length > 0 ? filteredTableData : tableData;
    if (!targetItems || targetItems.length === 0) {
      alert('هیچ مۆدێلێک نەدۆزرایەوە بۆ دروستکردنی لەزگە');
      return;
    }
    setStickerModal({ isOpen: true, items: targetItems });
  };

  // Trigger batch print for all items in current view (filtered or all)
  const handleTriggerBatchPrint = () => {
    const targetItems = filteredTableData.length > 0 ? filteredTableData : tableData;
    if (onBatchPrint) {
      onBatchPrint(targetItems);
    } else {
      window.print();
    }
  };

  // Keep print-stickers mode active on body whenever sticker modal is open
  useEffect(() => {
    if (stickerModal.isOpen) {
      document.body.classList.add('print-stickers');
    } else {
      document.body.classList.remove('print-stickers');
    }
    return () => {
      document.body.classList.remove('print-stickers');
    };
  }, [stickerModal.isOpen]);

  // Trigger browser print for stickers
  const handleExecuteStickerPrint = () => {
    document.body.classList.add('print-stickers');
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // Sync customStatuses & colors with settings
  useEffect(() => {
    if (settings?.customItemTypes && settings.customItemTypes.length > 0) {
      setCustomStatuses(settings.customItemTypes);
    }
    if (settings?.customItemTypeColors) {
      setStatusColors(prev => ({
        ...prev,
        ...settings.customItemTypeColors
      }));
    }
  }, [settings?.customItemTypes, settings?.customItemTypeColors]);

  // Update a single status's custom color
  const handleUpdateStatusColor = async (statusName, newColor) => {
    const cleanColor = normalizeHex(newColor);
    const updatedColors = {
      ...statusColors,
      [statusName]: cleanColor
    };
    setStatusColors(updatedColors);
    setActiveColorPickerFor(null);
    if (onSaveSettings) {
      await onSaveSettings({
        ...settings,
        customItemTypes: customStatuses,
        customItemTypeColors: updatedColors
      });
    }
  };

  // Manage custom item statuses (Add / Delete / Rename / Restore)
  const handleAddStatus = async (statusToAdd = null, colorToUse = null) => {
    const trimmed = (statusToAdd !== null && typeof statusToAdd === 'string' ? statusToAdd : newStatusInput).trim();
    if (!trimmed) return null;
    if (customStatuses.includes(trimmed)) {
      alert(`دەستەواژەی "${trimmed}" پێشتر بوونی هەیە!`);
      return trimmed;
    }
    const color = normalizeHex(colorToUse || newStatusColor || '#9333ea');
    const updated = [...customStatuses, trimmed];
    const updatedColors = {
      ...statusColors,
      [trimmed]: color
    };
    setCustomStatuses(updated);
    setStatusColors(updatedColors);
    setNewStatusInput('');
    if (onSaveSettings) {
      await onSaveSettings({
        ...settings,
        customItemTypes: updated,
        customItemTypeColors: updatedColors
      });
    }
    return trimmed;
  };

  const handleDeleteStatus = async (statusToDelete) => {
    if (!window.confirm(`دڵنیایت لە سڕینەوە و کەمکردنی "${statusToDelete}" لە لیستی دۆخەکان؟`)) return;
    const updated = customStatuses.filter(s => s !== statusToDelete);
    const updatedColors = { ...statusColors };
    delete updatedColors[statusToDelete];
    setCustomStatuses(updated);
    setStatusColors(updatedColors);
    if (onSaveSettings) {
      await onSaveSettings({
        ...settings,
        customItemTypes: updated,
        customItemTypeColors: updatedColors
      });
    }
  };

  const handleRenameStatus = async (oldName, newName) => {
    const trimmed = (newName || '').trim();
    if (!trimmed || trimmed === oldName) {
      setEditingStatus(null);
      return;
    }
    if (customStatuses.includes(trimmed)) {
      alert(`دەستەواژەی "${trimmed}" پێشتر لە لیستەکەدا هەیە!`);
      setEditingStatus(null);
      return;
    }
    const updated = customStatuses.map(s => s === oldName ? trimmed : s);
    const updatedColors = { ...statusColors };
    if (updatedColors[oldName]) {
      updatedColors[trimmed] = updatedColors[oldName];
      delete updatedColors[oldName];
    }
    setCustomStatuses(updated);
    setStatusColors(updatedColors);
    setTableData(prev => prev.map(r => r.itemType === oldName ? { ...r, itemType: trimmed } : r));
    setEditingStatus(null);
    if (onSaveSettings) {
      await onSaveSettings({
        ...settings,
        customItemTypes: updated,
        customItemTypeColors: updatedColors
      });
    }
  };

  const handleRestoreDefaultStatuses = async () => {
    const defaults = ['ستۆک', 'یەدەگ', 'ئاوتلێت'];
    const merged = Array.from(new Set([...customStatuses, ...defaults]));
    const updatedColors = {
      ...statusColors,
      ...DEFAULT_STATUS_COLORS
    };
    setCustomStatuses(merged);
    setStatusColors(updatedColors);
    if (onSaveSettings) {
      await onSaveSettings({
        ...settings,
        customItemTypes: merged,
        customItemTypeColors: updatedColors
      });
    }
  };

  // Download all images in a ZIP named after models
  const handleDownloadAllImages = async () => {
    setIsExportingImages(true);
    setExportProgress({ current: 0, total: 0, text: 'ئامادەکاری...' });
    try {
      const count = await downloadAllImagesAsZip(tableData, (current, total, modelName) => {
        setExportProgress({
          current,
          total,
          text: `${current} / ${total}`
        });
      });
      alert(`بە سەرکەوتوویی ${count} وێنە لە فایلی ZIP بە ناوی مۆدێلەکان خەزن کران!`);
    } catch (err) {
      alert(err.message || 'کێشەیەک لە کاتی داگرتنی وێنەکان دروستبوو');
    } finally {
      setIsExportingImages(false);
    }
  };

  // Interactive Column Sorting
  const handleSortColumn = (key, explicitDirection) => {
    let direction = explicitDirection || 'asc';
    if (!explicitDirection && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });

    setTableData(prev => {
      const sorted = [...prev].sort((a, b) => {
        let valA = a[key] ?? '';
        let valB = b[key] ?? '';

        if (key === 'categoryId') {
          const catA = categories.find(c => c.id === a.categoryId);
          const catB = categories.find(c => c.id === b.categoryId);
          valA = catA?.name_ku || catA?.name || '';
          valB = catB?.name_ku || catB?.name || '';
        } else if (key === 'collectionId') {
          const colA = collections.find(c => c.id === a.collectionId);
          const colB = collections.find(c => c.id === b.collectionId);
          valA = colA?.name || '';
          valB = colB?.name || '';
        } else if (key === 'itemType') {
          valA = a.itemType || '';
          valB = b.itemType || '';
        } else if (key === 'stock' || key === 'originalPrice' || key === 'salePrice') {
          const numA = parseFloat(valA) || 0;
          const numB = parseFloat(valB) || 0;
          return direction === 'asc' ? numA - numB : numB - numA;
        }

        const comp = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? comp : -comp;
      });
      return sorted;
    });
  };

  // Quick alphabetical sort for toolbar buttons
  const handleQuickSort = (direction) => {
    setSortConfig({ key: 'name', direction });
    setTableData(prev => {
      const sorted = [...prev].sort((a, b) => {
        const comp = (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? comp : -comp;
      });
      return sorted;
    });
  };

  const renderSortIndicator = (colKey) => {
    if (sortConfig.key !== colKey) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 group-hover:text-slate-600 inline-block ms-1 opacity-50 transition-opacity" />;
    }
    return sortConfig.direction === 'asc' 
      ? <span className="text-red-600 font-black ms-1 text-[12px]">▲</span> 
      : <span className="text-red-600 font-black ms-1 text-[12px]">▼</span>;
  };

  // Handle cell text edits by unique row ID (immune to filtering & sorting)
  const handleCellChange = (rowId, field, value) => {
    setTableData(prev => prev.map(r => r.id === rowId ? { ...r, [field]: value } : r));
  };

  // Add new empty row (automatically assigns the currently selected category)
  const handleAddRow = () => {
    const defaultCatId = (selectedCategory && selectedCategory !== 'all')
      ? selectedCategory
      : (categories[0]?.id || '');

    const newRow = {
      id: 'mod-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      categoryId: defaultCatId,
      collectionId: '',
      itemType: '',
      name: '',
      sku: '',
      image: '',
      stock: '',
      originalPrice: '',
      salePrice: '',
      notes: ''
    };
    setTableData(prev => [newRow, ...prev]);
  };

  // 2-Factor / 2-Step delete row request
  const handleDeleteRow = (row) => {
    setDeleteCandidate({ model: row });
  };

  // Image Drag & Drop onto specific row by row ID
  const handleDropImage = async (e, rowId) => {
    e.preventDefault();
    setDragOverRowId(null);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      try {
        const uploadedUrl = await catalogService.uploadImage(files[0]);
        if (uploadedUrl) {
          handleCellChange(rowId, 'image', uploadedUrl);
        }
      } catch (err) {
        alert('کێشەیەک ڕوویدا لە بارکردنی وێنە / Error uploading image');
      }
    }
  };

  // Direct File Input for row image by row ID
  const handleFileInputChange = async (e, rowId) => {
    const files = e.target.files;
    if (files && files[0]) {
      try {
        const uploadedUrl = await catalogService.uploadImage(files[0]);
        if (uploadedUrl) {
          handleCellChange(rowId, 'image', uploadedUrl);
        }
      } catch (err) {
        alert('کێشەیەک ڕوویدا لە بارکردنی وێنە / Error uploading image');
      }
    }
  };

  // Import Excel File (.xlsx, .xls, .csv)
  const handleImportExcel = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        
        // Find best sheet that contains data
        let ws = null;
        for (const name of wb.SheetNames) {
          const testSheet = wb.Sheets[name];
          const testData = XLSX.utils.sheet_to_json(testSheet, { defval: '' });
          if (testData && testData.length > 0) {
            ws = testSheet;
            break;
          }
        }
        if (!ws) ws = wb.Sheets[wb.SheetNames[0]];

        const rawData = XLSX.utils.sheet_to_json(ws, { defval: '' });
        if (!rawData || rawData.length === 0) {
          alert('فایلی ئێکسڵ بەتاڵە یان داتای تێدا نییە.');
          return;
        }

        // Map imported rows tolerance: leave missing fields completely empty
        const importedRows = rawData.map((row, idx) => {
          // Normalize keys to lowercase and stripped
          const r = {};
          Object.keys(row).forEach(k => {
            const cleanKey = k.trim().toLowerCase();
            r[cleanKey] = row[k];
            r[cleanKey.replace(/[_\s-]+/g, '')] = row[k];
          });

          // Helper to find value from possible column aliases
          const findVal = (keys) => {
            for (const k of keys) {
              const cleanK = k.toLowerCase();
              if (r[cleanK] !== undefined && r[cleanK] !== '') return r[cleanK];
              const noSpaceK = cleanK.replace(/[_\s-]+/g, '');
              if (r[noSpaceK] !== undefined && r[noSpaceK] !== '') return r[noSpaceK];
            }
            return '';
          };

          const rawModel = findVal([
            'model_name_en', 'model name en', 'model_name', 'model name', 'model', 'مۆدێل', 'ناوی مۆدێل', 'الموديل', 'item_name'
          ]);
          const rawDesc = findVal([
            'name_en', 'name en', 'description', 'desc', 'وەسف', 'name', 'ناو', 'item_desc'
          ]);
          const rawCode = findVal([
            'code', 'item code', 'item no', 'item_code', 'item', 'کۆد', 'کۆدی کاڵا', 'کۆدی مۆدێل', 'بارکۆد', 'رمز', 'sku', 'barcode'
          ]);

          let finalModelName = rawModel || rawDesc || rawCode || `Model ${idx + 1}`;
          let finalSku = rawCode || rawModel || '';

          if (rawModel || rawDesc) {
            const extracted = extractSmartModel(rawDesc, rawModel, rawCode);
            if (extracted.model) finalModelName = extracted.model;
            if (extracted.code) finalSku = extracted.code;
          }

          const itemStatus = findVal([
            'status', 'item status', 'item_status', 'condition', 'type', 'item type', 'item_type',
            'دۆخ', 'دۆخی کاڵا', 'جۆر', 'جۆری کاڵا', 'پۆلێن', 'حالة'
          ]) || 'ئاوتلێت';

          const stock = findVal(['stock', 'quantity', 'qty', 'count', 'عدد', 'ژمارە', 'العدد', 'الكمية']) || 1;

          // Price aliases: prioritize price_usa, price_usd, price, sale_price
          const rawPriceUsa = findVal([
            'price_usa', 'price_usd', 'priceusa', 'priceusd', 'usd_price', 'usa_price', 'usd',
            'original price', 'old price', 'before discount', 'کۆن', 'نرخی پێشوو', 'السعر الأصلي'
          ]);
          const rawSalePrice = findVal([
            'sale_price_usa', 'outlet_price_usa', 'sale price', 'outlet price', 'sale_price', 'price', 'نرخ', 'نرخی نوێ', 'السعر'
          ]);

          const originalPrice = rawPriceUsa !== '' ? cleanNumericPrice(rawPriceUsa) : (rawSalePrice !== '' ? cleanNumericPrice(rawSalePrice) : '');
          const salePrice = (rawSalePrice !== '' && rawPriceUsa !== '' && String(rawSalePrice).trim() !== String(rawPriceUsa).trim()) ? cleanNumericPrice(rawSalePrice) : 0;

          const notes = findVal(['notes', 'dimensions', 'desc', 'description', 'تێبینی', 'قیاس', 'ملاحظات']) || (rawDesc !== finalModelName ? rawDesc : '');
          const image = findVal(['image', 'photo', 'img', 'وێنە', 'صورة']);
          const catName = findVal([
            'category_name_en', 'category_name', 'major_category', 'sub_category',
            'category', 'cat', 'کەتەگۆری', 'بەش', 'قسم', 'department', 'dept'
          ]) || inferCategoryFromText(rawDesc || finalModelName);

          // Find category ID matching name or leave empty
          const matchedCat = categories.find(c => 
            (c.name_ku && c.name_ku.toLowerCase() === catName.toString().toLowerCase()) ||
            (c.name_en && c.name_en.toLowerCase() === catName.toString().toLowerCase()) ||
            (c.name_ar && c.name_ar.toLowerCase() === catName.toString().toLowerCase()) ||
            (c.id === catName)
          ) || categories.find(c => {
            const g1 = getCategoryGroup(c.name_ku || c.name_en || c.name);
            const g2 = getCategoryGroup(catName);
            return g1 !== 'unknown' && g1 === g2;
          });

          // Find collection ID
          const matchedCol = collections.find(col => 
            col.name.toLowerCase() === colName.toString().toLowerCase() || col.id === colName
          );

          return {
            id: 'mod-' + Date.now() + '-' + idx,
            name: finalModelName,
            sku: finalSku || itemStatus,
            itemType: itemStatus,
            categoryId: matchedCat ? matchedCat.id : (categories[0]?.id || ''),
            collectionId: matchedCol ? matchedCol.id : '',
            stock: stock !== '' ? stock : 1,
            originalPrice: originalPrice !== '' ? originalPrice : '',
            salePrice: salePrice !== '' ? salePrice : 0,
            notes: notes || '',
            image: image || ''
          };
        });

        // Prepend table data & reset category filter to 'all' so new items are visible
        setTableData(prev => [...importedRows, ...prev]);
        setSelectedCategory('all');
        if (fileInputRef.current) fileInputRef.current.value = '';
        alert(`✅ ${importedRows.length} کاڵا بە سەرکەوتوویی لە فایلی ئێکسڵەوە هاوردەکران!`);
      } catch (error) {
        console.error('Failed to parse Excel file', error);
        alert('کێشەیەک ڕوویدا لە خوێندنەوەی ئێکسڵ: ' + error.message);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Export Table Data to Excel (exports filtered subset if active)
  const handleExportExcel = () => {
    const rowsToExport = filteredTableData.length > 0 ? filteredTableData : tableData;
    const exportRows = rowsToExport.map(row => {
      const cat = categories.find(c => c.id === row.categoryId);
      const col = collections.find(c => c.id === row.collectionId);
      return {
        'Model (مۆدێل)': row.name,
        'Category (کەتەگۆری)': cat ? (lang === 'ku' ? cat.name_ku : cat.name_en) : '',
        'Collection (سێت)': col ? col.name : '',
        'Status (دۆخی کاڵا)': row.itemType || '',
        'Stock (عدد)': row.stock,
        'Original Price ($)': row.originalPrice,
        'Outlet Price ($)': row.salePrice,
        'Notes (تێبینی)': row.notes,
        'Image URL (بەستەری وێنە)': row.image
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ashley Models');
    XLSX.writeFile(wb, `Ashley_Outlet_Models_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Export to Excel specifically formatted for Google Sheets with =IMAGE() formulas
  const handleExportGoogleSheetsExcel = () => {
    const rowsToExport = filteredTableData.length > 0 ? filteredTableData : tableData;
    const activeCategory = selectedCategory !== 'all' ? categories.find(c => c.id === selectedCategory) : null;
    const catSuffix = activeCategory ? `_${activeCategory.name_en || activeCategory.name_ku || 'category'}` : '';

    const headers = [
      'Image (وێنە - Google Sheets)',
      'Model Name (ناوی مۆدێل)',
      'Category (کەتەگۆری)',
      'Collection (سێت)',
      'Status (دۆخی کاڵا)',
      'Stock (عدد)',
      'Original Price (نرخی پێش داشکاندن $)',
      'Outlet Price (نرخی ئاوتلێت $)',
      'Notes (تێبینی)',
      'Direct Image URL (لینکی هەمیشەیی وێنە)'
    ];

    const aoaData = [headers];

    rowsToExport.forEach(row => {
      const cat = categories.find(c => c.id === row.categoryId);
      const col = collections.find(c => c.id === row.collectionId);
      const catName = cat ? (lang === 'ku' ? (cat.name_ku || cat.name) : (cat.name_en || cat.name)) : '';
      const colName = col ? col.name : '';

      const imageCell = row.image
        ? { f: `IMAGE("${row.image}")` }
        : '';

      aoaData.push([
        imageCell,
        row.name || '',
        catName,
        colName,
        row.itemType || '',
        row.stock ?? '',
        row.originalPrice ?? '',
        row.salePrice ?? '',
        row.notes || '',
        row.image || ''
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoaData);

    // Format row heights so images are clearly visible in Google Sheets
    const rowHeights = [{ hpt: 28 }]; // Header height
    for (let i = 0; i < rowsToExport.length; i++) {
      rowHeights.push({ hpt: 70 }); // 70pt height per row
    }
    ws['!rows'] = rowHeights;

    // Format column widths
    ws['!cols'] = [
      { wch: 18 }, // Image
      { wch: 22 }, // Model
      { wch: 20 }, // Category
      { wch: 16 }, // Collection
      { wch: 14 }, // Status
      { wch: 10 }, // Stock
      { wch: 18 }, // Original Price
      { wch: 18 }, // Outlet Price
      { wch: 30 }, // Notes
      { wch: 50 }  // Image URL
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ashley Products');
    XLSX.writeFile(wb, `Ashley_Google_Sheets${catSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Copy TSV formatted for 1-click paste into Google Sheets with =IMAGE() formulas
  const handleCopyForGoogleSheets = async () => {
    const rowsToExport = filteredTableData.length > 0 ? filteredTableData : tableData;

    const headers = [
      'وێنە (Image)',
      'ناوی مۆدێل (Model)',
      'کەتەگۆری (Category)',
      'سێت (Collection)',
      'دۆخی کاڵا (Status)',
      'عدد (Stock)',
      'نرخی کۆن (Original Price)',
      'نرخی ئاوتلێت (Outlet Price)',
      'تێبینی (Notes)',
      'لینکی وێنە (Image URL)'
    ];

    const tsvLines = [headers.join('\t')];

    rowsToExport.forEach(row => {
      const cat = categories.find(c => c.id === row.categoryId);
      const col = collections.find(c => c.id === row.collectionId);
      const catName = cat ? (lang === 'ku' ? (cat.name_ku || cat.name) : (cat.name_en || cat.name)) : '';
      const colName = col ? col.name : '';
      const cleanNotes = (row.notes || '').replace(/[\t\n\r]+/g, ' ');

      const imageFormula = row.image ? `=IMAGE("${row.image}")` : '';

      tsvLines.push([
        imageFormula,
        row.name || '',
        catName,
        colName,
        row.itemType || '',
        row.stock ?? '',
        row.originalPrice ?? '',
        row.salePrice ?? '',
        cleanNotes,
        row.image || ''
      ].join('\t'));
    });

    try {
      await navigator.clipboard.writeText(tsvLines.join('\n'));
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 3000);
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
      alert('نەتوانرا لە کلیپبۆرد کۆپی بکرێت / Failed to copy');
    }
  };

  // Save All Changes to Server (idempotent double-save guard)
  const handleSaveAll = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onSaveBulk(tableData);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Failed to bulk save', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Keyboard Shortcuts: Ctrl+S (Save), Ctrl+P (Print), Ctrl+F (Search), Esc (Clear Search)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+S or Cmd+S -> Save all
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        handleSaveAll();
        return;
      }

      // Ctrl+P or Cmd+P -> Batch Print
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        handleTriggerBatchPrint();
        return;
      }

      // Ctrl+F or Cmd+F -> Focus Search
      if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // Escape -> Clear search if has query
      if (e.key === 'Escape') {
        if (tableSearch) {
          e.preventDefault();
          setTableSearch('');
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tableSearch, tableData, filteredTableData, onBatchPrint]);

  return (
    <div className="flex-1 flex flex-col bg-slate-100 p-2 sm:p-4 overflow-hidden select-none no-print h-[calc(100vh-68px)]">
      
      {/* Top Toolbar (Compact, Modern, Icon-Centric + In-Table Quick Search) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 sm:p-2.5 mb-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        
        {/* Title, Row Count Badge & In-Table Quick Search (Ctrl+F) */}
        <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-lg">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-black text-slate-900 text-sm leading-tight hidden sm:block">
              {t.spreadsheetView}
            </h3>
            <span 
              className={`text-xs px-2 py-0.5 rounded-full font-bold border font-mono transition-colors ${
                filteredTableData.length !== tableData.length
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title={filteredTableData.length !== tableData.length ? `فلتەرکراو: ${filteredTableData.length} لە کۆی ${tableData.length}` : `کۆی گشتی: ${tableData.length}`}
            >
              {filteredTableData.length !== tableData.length ? `${filteredTableData.length} / ${tableData.length}` : tableData.length}
            </span>

            {/* Quick Clear All Active Filters Button */}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 flex items-center gap-1 transition-all cursor-pointer shadow-2xs active:scale-95"
                title="لابردنی هەموو فلتەرەکانی کۆڵۆمەکان و کەتەگۆری"
              >
                <FilterX className="w-3 h-3 text-amber-700" />
                <span>لابردنی فلتەرەکان ({activeFilterCount})</span>
              </button>
            )}
          </div>

          {/* Real-time search box (Ctrl+F) */}
          <div className="relative flex-1 min-w-[130px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder="گەڕان... (Ctrl+F)"
              className="w-full ps-8 pe-7 py-1.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs font-bold text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200 focus:border-red-500 focus:outline-none transition-all shadow-2xs"
            />
            {tableSearch && (
              <button
                type="button"
                onClick={() => setTableSearch('')}
                className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer"
                title="پاککردنەوەی گەڕان (Esc)"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons: Add Row, Print, Import, Export, Sort, Statuses, Save */}
        <div className="flex items-center gap-1.5 flex-wrap">
          
          {/* Add Row */}
          <button
            onClick={handleAddRow}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-emerald-700 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="زیادکردنی ڕیز (Add Row)"
          >
            <Plus className="w-4 h-4" />
          </button>

          {/* Batch Print A4 Album (PRINT / Ctrl+P) */}
          <button
            type="button"
            onClick={handleTriggerBatchPrint}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-red-600 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
            title={`چاپکردنی ئەلبوم (PRINT / Ctrl+P) - ${filteredTableData.length} مۆدێل`}
          >
            <Printer className="w-4 h-4" />
          </button>

          {/* Import Excel */}
          <label 
            className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
            title="هاوردەکردنی ئێکسڵ (Import Excel)"
          >
            <Upload className="w-4 h-4" />
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleImportExcel}
              className="hidden"
            />
          </label>

          {/* Export Excel */}
          <button
            onClick={handleExportExcel}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
            title={`داگرتنی ئێکسڵ (${filteredTableData.length} مۆدێل)`}
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Google Sheets Export with Images */}
          <button
            type="button"
            onClick={() => setIsGoogleSheetsModalOpen(true)}
            className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center gap-1.5"
            title={`خەزنکردن لە Google Sheets بە وێنەوە (${filteredTableData.length} مۆدێل)`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="text-[11px] font-bold font-sans hidden xl:inline text-emerald-950">Google Sheets</span>
          </button>

          {/* Smart Price Matcher Modal Trigger (هاوتاکردنی نرخ بە دۆلار) */}
          <button
            type="button"
            onClick={() => setIsPriceMatcherOpen(true)}
            className="p-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1.5"
            title="هاوتاکردنی نرخ لەگەڵ ئێکسڵ بە دۆلار ($) - Smart Price Matcher"
          >
            <DollarSign className="w-4 h-4 text-emerald-100" />
            <span className="text-[11px] font-black hidden xl:inline">هاوتاکردنی نرخ ($)</span>
          </button>

          {/* 2-Factor Price Reset Dropdown Button (سفرکردنەوەی نرخەکان بە ٢ فاکتەر) */}
          <div className="relative" ref={priceResetDropdownRef}>
            <button
              type="button"
              onClick={() => setIsPriceResetDropdownOpen(!isPriceResetDropdownOpen)}
              className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center gap-1.5"
              title="سفرکردنەوەی نرخەکان بە ٢ فاکتەر (2-Factor Price Reset)"
            >
              <RotateCcw className="w-4 h-4 text-rose-600" />
              <span className="text-[11px] font-black hidden xl:inline text-rose-800">سفرکردنەوەی نرخ (2F)</span>
              <ChevronDown className={`w-3 h-3 text-rose-500 transition-transform ${isPriceResetDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isPriceResetDropdownOpen && (
              <div className="absolute top-full end-0 mt-1.5 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-40 animate-fadeIn text-start select-none">
                <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400">
                  فەرمانەکانی سفرکردنەوە (٢ فاکتەر)
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsPriceResetDropdownOpen(false);
                    setPriceResetCandidate({
                      target: 'salePrice',
                      title: 'سفرکردنەوەی نرخی دوای داشکاندن',
                      targetLabel: 'نرخی دوای داشکاندن (Sale Price)',
                      itemCount: tableData.length,
                      description: 'هەموو نرخەکانی دوای داشکاندن لە شیتەکە دەکرێن بە $0. نرخی پێش داشکاندن وەک خۆی پارێزراو دەبێت.'
                    });
                    setPriceResetConfirmed(false);
                  }}
                  className="w-full px-3 py-2 text-start text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="flex-1">سفرکردنەوەی نرخی دوای داشکاندن</span>
                  <span className="text-[10px] text-slate-400 font-mono">$0</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPriceResetDropdownOpen(false);
                    setPriceResetCandidate({
                      target: 'originalPrice',
                      title: 'سفرکردنەوەی نرخی پێش داشکاندن',
                      targetLabel: 'نرخی پێش داشکاندن (Original Price)',
                      itemCount: tableData.length,
                      description: 'هەموو نرخەکانی پێش داشکاندن لە شیتەکە دەکرێن بە $0. نرخی دوای داشکاندن وەک خۆی دەمێنێتەوە.'
                    });
                    setPriceResetConfirmed(false);
                  }}
                  className="w-full px-3 py-2 text-start text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-800 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="flex-1">سفرکردنەوەی نرخی پێش داشکاندن</span>
                  <span className="text-[10px] text-slate-400 font-mono">$0</span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={() => {
                    setIsPriceResetDropdownOpen(false);
                    setPriceResetCandidate({
                      target: 'both',
                      title: 'سفرکردنەوەی گشت نرخەکان (هەردوو نرخەکە)',
                      targetLabel: 'نرخی پێش و دوای داشکاندن',
                      itemCount: tableData.length,
                      description: 'هەردوو نرخی پێش داشکاندن و دوای داشکاندن بۆ گشت مۆدێلەکان سفر دەکرێنەوە.'
                    });
                    setPriceResetConfirmed(false);
                  }}
                  className="w-full px-3 py-2 text-start text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex-1">سفرکردنەوەی هەردوو نرخەکە</span>
                  <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-mono font-black">2F</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick A-Z / Z-A Sorting */}
          <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => handleQuickSort('asc')}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                sortConfig.key === 'name' && sortConfig.direction === 'asc'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
              title="سۆرتی ئەلفوبێ (A ➔ Z)"
            >
              <ArrowDownAZ className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleQuickSort('desc')}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                sortConfig.key === 'name' && sortConfig.direction === 'desc'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
              title="سۆرتی پێچەوانە (Z ➔ A)"
            >
              <ArrowUpZA className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Export All Images (ZIP) */}
          <button
            onClick={handleDownloadAllImages}
            disabled={isExportingImages}
            className="p-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl transition-all shadow-2xs cursor-pointer active:scale-95"
            title="خەزنکردنی هەموو وێنەکان (ZIP)"
          >
            {isExportingImages ? (
              <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <FolderArchive className="w-4 h-4 text-purple-600" />
            )}
          </button>

          {/* Print Stickers (ئامادەکردنی لەزگە) */}
          <button
            type="button"
            onClick={handleOpenStickerBulkModal}
            className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl transition-all shadow-2xs cursor-pointer active:scale-95 flex items-center gap-1"
            title={`ئامادەکردن و چاپکردنی لەزگە (${filteredTableData.length})`}
          >
            <Ticket className="w-4 h-4" />
            <span className="text-[11px] font-bold text-rose-800">{filteredTableData.length}</span>
          </button>

          {/* Manage Item Statuses (دۆخی کاڵا) */}
          <button
            type="button"
            onClick={() => setIsStatusModalOpen(true)}
            className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl transition-all shadow-2xs cursor-pointer active:scale-95 flex items-center gap-1"
            title="ڕێکخستنی دۆخی کاڵا (ستۆک، ئاوتلێت، یەدەگ)"
          >
            <Tag className="w-4 h-4 text-amber-600" />
            <span className="bg-amber-200 text-amber-950 text-[10px] px-1.5 py-0.2 rounded-full font-black">
              {customStatuses.length}
            </span>
          </button>

          {/* Save All (Ctrl+S) */}
          <button
            onClick={handleSaveAll}
            disabled={isSaving}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer ${
              saveSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
            title="سەیڤکردنی هەموو گۆڕانکارییەکان (Ctrl+S)"
          >
            {saveSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? '...' : (saveSuccess ? 'سەیڤ کرا!' : 'سەیڤ')}</span>
          </button>

          {/* Close Spreadsheet View */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl transition-all cursor-pointer"
              title="داخستنی خشتە و گەڕانەوە بۆ پێشاندانی وێنەیی"
            >
              <X className="w-4 h-4" />
            </button>
          )}

        </div>

      </div>

      {/* Category Filter Strip (فلتەری کەتەگۆری لە بەشی شیت) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 mb-2 flex items-center gap-1.5 overflow-x-auto shadow-2xs select-none">
        <div className="text-xs font-bold text-slate-500 ps-1.5 pe-2.5 border-e border-slate-200 shrink-0 flex items-center gap-1.5">
          <FolderPlus className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden sm:inline">کەتەگۆری:</span>
        </div>

        {/* All Categories Button */}
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
            selectedCategory === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <span>هەموو بەشەکان</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold font-mono ${selectedCategory === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
            {tableData.length}
          </span>
        </button>

        {/* Category Pills */}
        {categories.map((cat) => {
          const count = categoryCounts[cat.id] || 0;
          const isSelected = selectedCategory === cat.id;
          const catColor = getCategoryColor(cat, settings?.categoryColors);
          const catName = lang === 'ku' ? (cat.name_ku || cat.name) : lang === 'ar' ? (cat.name_ar || cat.name) : (cat.name_en || cat.name);

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-2 border ${
                isSelected
                  ? 'shadow-xs text-white'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              style={isSelected ? { backgroundColor: catColor, borderColor: catColor } : {}}
            >
              <span 
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs" 
                style={{ backgroundColor: isSelected ? '#ffffff' : catColor }} 
              />
              <span>{catName}</span>
              <span 
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold font-mono ${
                  isSelected ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Spreadsheet Table Container with Clear TABLE BORDER */}
      <div className="flex-1 bg-white rounded-xl border-2 border-slate-300 overflow-auto shadow-xs">
        <table className="w-full text-xs text-slate-800 border-collapse border border-slate-300 select-text">
          
          {/* Header Row (Google Sheets Style with Sort & Filter on Each Column) */}
          <thead className="sticky top-0 z-10 bg-slate-100 text-slate-800 text-[11px] font-bold border-b-2 border-slate-400 shadow-2xs">
            <tr>
              <th className="p-2 w-10 text-center border border-slate-300 bg-slate-100 font-bold">#</th>
              <th className="p-2 w-24 text-center border border-slate-300 bg-slate-100 font-bold">{t.uploadImage}</th>
              
              {/* Model Name */}
              <th className="p-2 min-w-[200px] text-start border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-between gap-1">
                  <span 
                    onClick={() => handleSortColumn('name')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1 flex-1 truncate"
                    title="کلیک بکە بۆ سۆرت (A بۆ Z / پێچەوانە)"
                  >
                    <span>{t.modelName} *</span>
                    {renderSortIndicator('name')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="name"
                    onClick={(e) => handleOpenFilterPopover(e, 'name')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('name')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی مۆدێلەکان"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Category */}
              <th className="p-2 min-w-[130px] text-start border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-between gap-1">
                  <span 
                    onClick={() => handleSortColumn('categoryId')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1 flex-1 truncate"
                    title="کلیک بکە بۆ سۆرت بەپێی کەتەگۆری"
                  >
                    <span>{t.category}</span>
                    {renderSortIndicator('categoryId')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="categoryId"
                    onClick={(e) => handleOpenFilterPopover(e, 'categoryId')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('categoryId')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی کەتەگۆرییەکان"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Collection */}
              <th className="p-2 min-w-[130px] text-start border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-between gap-1">
                  <span 
                    onClick={() => handleSortColumn('collectionId')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1 flex-1 truncate"
                    title="کلیک بکە بۆ سۆرت بەپێی سێت"
                  >
                    <span>{t.collection}</span>
                    {renderSortIndicator('collectionId')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="collectionId"
                    onClick={(e) => handleOpenFilterPopover(e, 'collectionId')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('collectionId')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی سێتەکان"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Item Status */}
              <th className="p-2 min-w-[150px] text-start border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-between gap-1">
                  <span 
                    onClick={() => handleSortColumn('itemType')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1 flex-1 truncate"
                    title="کلیک بکە بۆ سۆرت بەپێی دۆخی کاڵا"
                  >
                    <span>{t.itemStatus || 'دۆخی کاڵا'}</span>
                    {renderSortIndicator('itemType')}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      data-filter-trigger="itemType"
                      onClick={(e) => handleOpenFilterPopover(e, 'itemType')}
                      className={`p-1 rounded-md transition-all cursor-pointer ${
                        isColumnFiltered('itemType')
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                      }`}
                      title="فلتەرکردنی دۆخی کاڵا"
                    >
                      <Filter className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsStatusModalOpen(true);
                      }}
                      className="p-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-md border border-amber-300 shadow-2xs cursor-pointer"
                      title="ڕێکخستنی دۆخەکان (ستۆک، ئاوتلێت، یەدەگ...)"
                    >
                      <Tag className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </th>

              {/* Stock */}
              <th className="p-2 w-24 text-center border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-center gap-1">
                  <span 
                    onClick={() => handleSortColumn('stock')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1"
                    title="کلیک بکە بۆ سۆرت بەپێی عدد"
                  >
                    <span>{t.stockCount}</span>
                    {renderSortIndicator('stock')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="stock"
                    onClick={(e) => handleOpenFilterPopover(e, 'stock')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('stock')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی عدد"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Original Price */}
              <th className="p-2 w-28 text-center border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-center gap-1">
                  <span 
                    onClick={() => handleSortColumn('originalPrice')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1"
                    title="کلیک بکە بۆ سۆرت بەپێی نرخی پێشوو"
                  >
                    <span>{t.oldPriceLabel}</span>
                    {renderSortIndicator('originalPrice')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="originalPrice"
                    onClick={(e) => handleOpenFilterPopover(e, 'originalPrice')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('originalPrice')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی نرخی پێشوو"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Sale Price (Outlet Price) */}
              <th className="p-2 w-32 text-center border border-slate-300 bg-slate-100 text-red-600 select-none group font-bold">
                <div className="flex items-center justify-center gap-1">
                  <span 
                    onClick={() => handleSortColumn('salePrice')}
                    className="cursor-pointer hover:text-red-700 transition-colors flex items-center gap-1"
                    title="کلیک بکە بۆ سۆرت بەپێی نرخی ئاوت لێت"
                  >
                    <span>{t.newPriceLabel} *</span>
                    {renderSortIndicator('salePrice')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="salePrice"
                    onClick={(e) => handleOpenFilterPopover(e, 'salePrice')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('salePrice')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی نرخی ئاوت لێت"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              {/* Notes */}
              <th className="p-2 min-w-[200px] text-start border border-slate-300 bg-slate-100 select-none group font-bold">
                <div className="flex items-center justify-between gap-1">
                  <span 
                    onClick={() => handleSortColumn('notes')}
                    className="cursor-pointer hover:text-red-600 transition-colors flex items-center gap-1 flex-1 truncate"
                    title="کلیک بکە بۆ سۆرت بەپێی تێبینی"
                  >
                    <span>{t.notes}</span>
                    {renderSortIndicator('notes')}
                  </span>
                  <button
                    type="button"
                    data-filter-trigger="notes"
                    onClick={(e) => handleOpenFilterPopover(e, 'notes')}
                    className={`p-1 rounded-md transition-all cursor-pointer ${
                      isColumnFiltered('notes')
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title="فلتەرکردنی تێبینییەکان"
                  >
                    <Filter className="w-3.5 h-3.5" />
                  </button>
                </div>
              </th>

              <th className="p-2 w-16 text-center border border-slate-300 bg-slate-100"></th>
            </tr>
          </thead>

          {/* Table Body (Inline Editable Rows with Clear Gridlines) */}
          <tbody className="font-medium">
            {filteredTableData.map((row, idx) => {
              const isDragOver = dragOverRowId === row.id;

              return (
                <tr 
                  key={row.id || idx}
                  className={`border-b border-slate-300 transition-colors ${
                    isDragOver 
                      ? 'bg-red-50 border-2 border-red-500' 
                      : (idx % 2 === 1 ? 'bg-slate-50/70 hover:bg-amber-50/50' : 'bg-white hover:bg-amber-50/50')
                  }`}
                >
                  
                  {/* Row Number */}
                  <td className="p-1.5 text-center text-slate-500 font-mono font-bold border border-slate-300 text-[11px] bg-slate-100/50 select-none">
                    {idx + 1}
                  </td>

                  {/* Image Drag & Drop Cell with Progressive Thumbnail */}
                  <td 
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverRowId(row.id);
                    }}
                    onDragLeave={() => setDragOverRowId(null)}
                    onDrop={(e) => handleDropImage(e, row.id)}
                    className="p-1 border border-slate-300 text-center bg-white"
                  >
                    <div className="relative group flex items-center justify-center">
                      {row.image ? (
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shadow-2xs">
                          <ProgressiveImage
                            src={row.image}
                            alt={row.name}
                            preset="thumb"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[8px] text-slate-400">
                          <ImageOff className="w-3.5 h-3.5 mb-0.5 text-slate-400" />
                          <span className="font-semibold text-[8px] leading-none">بێ وێنە</span>
                        </div>
                      )}

                      {/* Drop/Upload overlay & direct image download */}
                      <div className="absolute inset-0 bg-black/65 text-white text-[9px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 p-1">
                        <label className="bg-white/20 hover:bg-white/30 px-1.5 py-0.5 rounded cursor-pointer font-bold leading-tight">
                          <span>{row.image ? 'گۆڕین' : 'دانان'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileInputChange(e, row.id)}
                            className="hidden"
                          />
                        </label>
                        {row.image && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadModelImage(row);
                            }}
                            className="p-1 bg-white/20 hover:bg-white/40 rounded text-white cursor-pointer transition-colors"
                            title="داگرتنی ئەم وێنەیە بە ناوی مۆدێل"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Model */}
                  <td className="p-0.5 border border-slate-300">
                    <input
                      type="text"
                      value={row.name || ''}
                      onChange={(e) => {
                        handleCellChange(row.id, 'name', e.target.value);
                        handleCellChange(row.id, 'sku', e.target.value);
                      }}
                      placeholder="مۆدێل..."
                      className="w-full px-2 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 focus:bg-white bg-transparent text-xs font-bold text-slate-900"
                    />
                  </td>

                  {/* Category */}
                  <td className="p-0.5 border border-slate-300">
                    <select
                      value={row.categoryId || ''}
                      onChange={(e) => handleCellChange(row.id, 'categoryId', e.target.value)}
                      className="w-full px-1.5 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 bg-transparent text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <option value="">-- دیاری بکە --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'ku' ? c.name_ku || c.name : lang === 'ar' ? c.name_ar || c.name : c.name_en || c.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Collection */}
                  <td className="p-0.5 border border-slate-300">
                    <select
                      value={row.collectionId || ''}
                      onChange={(e) => handleCellChange(row.id, 'collectionId', e.target.value)}
                      className="w-full px-1.5 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 bg-transparent text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <option value="">-- سێت --</option>
                      {collections
                        .filter(col => !row.categoryId || col.categoryId === row.categoryId)
                        .map((col) => (
                          <option key={col.id} value={col.id}>
                            {col.name}
                          </option>
                        ))}
                    </select>
                  </td>

                  {/* Item Status (دۆخی کاڵا) */}
                  <td className="p-1 border border-slate-300 text-center">
                    <select
                      value={row.itemType || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        if (val === '__ADD_NEW__') {
                          const newName = window.prompt('ناوی دۆخی نوێ بنووسە بۆ زیادکردن (وەک: ستۆک، ئاوتلێت، یەدەگ، تێکچوو، پێشانگا، هتد):');
                          if (newName && newName.trim()) {
                            const added = await handleAddStatus(newName.trim());
                            if (added) {
                              handleCellChange(row.id, 'itemType', added);
                            }
                          }
                          return;
                        }
                        if (val === '__MANAGE__') {
                          setIsStatusModalOpen(true);
                          return;
                        }
                        handleCellChange(row.id, 'itemType', val);
                      }}
                      style={row.itemType ? getStatusBadgeStyle(row.itemType, statusColors) : {}}
                      className={`w-full px-2 py-1.5 rounded-lg border border-transparent hover:border-slate-300 focus:border-red-500 text-xs font-black transition-all cursor-pointer text-center ${
                        !row.itemType ? 'bg-slate-50 text-slate-400 font-normal' : 'shadow-2xs'
                      }`}
                    >
                      <option value="" className="text-slate-400 font-normal bg-white">-- {t.noStatus || 'دیاری نەکراوە'} --</option>
                      {customStatuses.map((st) => (
                        <option key={st} value={st} className="text-slate-800 font-bold bg-white">
                          {st}
                        </option>
                      ))}
                      <option disabled className="text-slate-300 font-bold">──────────</option>
                      <option value="__ADD_NEW__" className="text-emerald-700 font-black bg-emerald-50">
                        ➕ زیادکردنی دۆخی نوێ...
                      </option>
                      <option value="__MANAGE__" className="text-amber-800 font-bold bg-amber-50">
                        ⚙️ سڕینەوە و کەمکردن (بەڕێوەبردن)...
                      </option>
                    </select>
                  </td>

                  {/* Stock */}
                  <td className="p-0.5 border border-slate-300 text-center">
                    <input
                      type="number"
                      value={row.stock !== undefined ? row.stock : ''}
                      onChange={(e) => handleCellChange(row.id, 'stock', e.target.value)}
                      placeholder="0"
                      className="w-full text-center px-1 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 focus:bg-white bg-transparent text-xs font-bold text-slate-800 font-mono"
                    />
                  </td>

                  {/* Old Price */}
                  <td className="p-0.5 border border-slate-300 text-center">
                    <input
                      type="number"
                      value={row.originalPrice !== undefined ? row.originalPrice : ''}
                      onChange={(e) => handleCellChange(row.id, 'originalPrice', e.target.value)}
                      placeholder="0"
                      className="w-full text-center px-1 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 focus:bg-white bg-transparent text-xs text-slate-400 font-semibold font-mono"
                    />
                  </td>

                  {/* Outlet Price */}
                  <td className="p-0.5 border border-slate-300 text-center">
                    <input
                      type="number"
                      value={row.salePrice !== undefined ? row.salePrice : ''}
                      onChange={(e) => handleCellChange(row.id, 'salePrice', e.target.value)}
                      placeholder="0"
                      className="w-full text-center px-1 py-1.5 rounded border border-transparent hover:border-red-300 focus:border-red-500 focus:bg-white bg-transparent text-xs font-black text-red-600 font-mono"
                    />
                  </td>

                  {/* Notes */}
                  <td className="p-0.5 border border-slate-300">
                    <input
                      type="text"
                      value={row.notes || ''}
                      onChange={(e) => handleCellChange(row.id, 'notes', e.target.value)}
                      placeholder="تێبینی، قیاسات..."
                      className="w-full px-2 py-1.5 rounded border border-transparent hover:border-slate-300 focus:border-red-500 focus:bg-white bg-transparent text-[11px] text-slate-600"
                    />
                  </td>

                  {/* Actions (Sticker & Delete) */}
                  <td className="p-1 border border-slate-300 text-center bg-slate-50/50">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => handlePrintSingleSticker(row)}
                        className="p-1.5 text-rose-500 hover:text-white hover:bg-rose-600 rounded-lg transition-all cursor-pointer shadow-2xs"
                        title="ئامادەکردن و چاپکردنی لەزگەی ئەم مۆدێلە (Print Sticker)"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title={t.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>

                </tr>
              );
            })}

            {/* Empty Search State */}
            {filteredTableData.length === 0 && (
              <tr>
                <td colSpan={10} className="p-12 text-center text-slate-400 bg-slate-50/50">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Search className="w-8 h-8 text-slate-300" />
                    <span className="text-sm font-bold text-slate-700">
                      هیچ مۆدێلێک نەدۆزرایەوە بە گەڕانی "{tableSearch}"
                    </span>
                    <button
                      type="button"
                      onClick={() => setTableSearch('')}
                      className="mt-1 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 rounded-xl shadow-2xs cursor-pointer"
                    >
                      پاککردنەوەی گەڕان
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>

        </table>
      </div>

      {/* 2-Factor / 2-Step Item Deletion Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 text-center animate-scaleUp">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Trash2 className="w-7 h-7" />
            </div>
            
            <h3 className="font-black text-base text-slate-900 leading-snug">
              دڵنیایت لە سڕینەوەی ئەم مۆدێلە؟
            </h3>
            
            <div className="mt-3 p-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-start space-y-1.5">
              <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>مۆدێل:</span>
                <span className="text-red-600 font-black">{deleteCandidate.model?.name || 'بێ ناو'}</span>
              </div>
              {deleteCandidate.model?.stock !== '' && deleteCandidate.model?.stock !== undefined && (
                <div className="text-[11px] text-slate-600 flex items-center justify-between">
                  <span>عدد:</span>
                  <span className="font-bold text-slate-800">{deleteCandidate.model.stock} دانە</span>
                </div>
              )}
              {deleteCandidate.model?.salePrice && (
                <div className="text-[11px] text-slate-600 flex items-center justify-between">
                  <span>نرخ:</span>
                  <span className="font-bold text-slate-800">{Number(deleteCandidate.model.salePrice).toLocaleString()} {t.currency}</span>
                </div>
              )}
            </div>

            <p className="text-[10.5px] text-rose-600 font-bold mt-2.5">
              ⚠️ ئەم هەنگاوە (2F) بۆ پاراستنی کاڵاکانە و پاشگەزبوونەوەی نییە!
            </p>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="button"
                onClick={() => {
                  setTableData(prev => prev.filter(r => r.id !== deleteCandidate.model?.id));
                  setDeleteCandidate(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-lg shadow-rose-500/25 transition-all cursor-pointer active:scale-98"
              >
                بەڵێ، بسڕەوە
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Factor Price Reset Modal (سفرکردنەوەی نرخەکان بە ٢ فاکتەر) */}
      {priceResetCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 text-center animate-scaleUp">
            
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <RotateCcw className="w-7 h-7" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-full text-[11px] font-black mb-2.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>پشتڕاستکردنەوەی ٢ فاکتەر (2-Factor Confirmation)</span>
            </div>

            <h3 className="font-black text-base text-slate-900 leading-snug">
              {priceResetCandidate.title}
            </h3>

            <div className="mt-3.5 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-start space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700 font-bold">
                <span>مەودای جێبەجێکردن:</span>
                <span className="text-slate-900 font-black">{priceResetCandidate.itemCount} مۆدێلی ناو خشتەکە</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 font-bold">
                <span>کۆڵۆمی ئامانج:</span>
                <span className="text-red-600 font-black">{priceResetCandidate.targetLabel}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 font-bold">
                <span>نرخی نوێ دەبێتە:</span>
                <span className="text-emerald-700 font-black font-mono">$0 (سفر دۆلار)</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200/80 leading-relaxed">
                {priceResetCandidate.description}
              </p>
            </div>

            <p className="text-[11px] text-rose-600 font-bold mt-3">
              ⚠️ ئەم هەنگاوە (2F) بۆ پاراستنی نرخەکانە و پاشگەزبوونەوەی نییە!
            </p>

            {/* 2nd Factor Checkbox */}
            <label className="mt-3.5 p-2.5 bg-rose-50/70 border border-rose-200 rounded-xl flex items-center gap-2.5 cursor-pointer text-start select-none">
              <input
                type="checkbox"
                checked={priceResetConfirmed}
                onChange={(e) => setPriceResetConfirmed(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
              />
              <span className="text-xs font-bold text-rose-900 leading-tight">
                دڵنیام لە سفرکردنەوەی ئەم نرخە بۆ تەواوی مۆدێلەکان
              </span>
            </label>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPriceResetCandidate(null);
                  setPriceResetConfirmed(false);
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                پاشگەزبوونەوە
              </button>
              <button
                type="button"
                disabled={!priceResetConfirmed || isResettingPrice}
                onClick={handleExecutePriceReset}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-xs rounded-xl shadow-lg shadow-rose-500/25 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-1.5"
              >
                {isResettingPrice ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>سفر بکەرەوە (2F)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Item Statuses Management Modal */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm sm:text-base leading-tight">
                    زیادکردن و کەمکردنی دۆخی کاڵا
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    بەڕێوەبردنی دەستەواژەکان (ستۆک، ئاوتلێت، یەدەگ...)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsStatusModalOpen(false);
                  setEditingStatus(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Add New Status Input */}
            <div className="mb-4 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
              <label className="block text-[11px] font-black text-slate-700 mb-1.5">
                ➕ زیادکردنی دۆخی نوێ لەگەڵ ڕەنگ:
              </label>
              <div className="flex items-center gap-2">
                <label
                  className="relative w-9 h-9 rounded-xl border-2 border-white shadow-md cursor-pointer flex items-center justify-center transition-transform hover:scale-105 shrink-0"
                  style={{ backgroundColor: newStatusColor }}
                  title="هەڵبژاردنی ڕەنگ بە دڵی خۆت"
                >
                  <Palette className="w-4 h-4 text-white drop-shadow-sm" />
                  <input
                    type="color"
                    value={newStatusColor}
                    onChange={(e) => setNewStatusColor(e.target.value)}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
                <input
                  type="text"
                  value={newStatusInput}
                  onChange={(e) => setNewStatusInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddStatus(newStatusInput.trim(), newStatusColor);
                    }
                  }}
                  placeholder="بۆ نموونە: ستۆک، ئاوتلێت، یەدەگ..."
                  className="flex-1 px-3 py-2 text-xs font-bold border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                />
                <button
                  type="button"
                  onClick={() => handleAddStatus(newStatusInput.trim(), newStatusColor)}
                  disabled={!newStatusInput.trim() || customStatuses.includes(newStatusInput.trim())}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-black rounded-xl transition-all shadow-sm cursor-pointer active:scale-95 flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>زیادکردن</span>
                </button>
              </div>

              {/* Color Presets */}
              <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                <span className="text-[10px] text-slate-400 font-bold">پێشنیاری ڕەنگ:</span>
                {STATUS_COLOR_PALETTE.map((c) => {
                  const hexStr = normalizeHex(c);
                  const isSelected = normalizeHex(newStatusColor).toLowerCase() === hexStr.toLowerCase();
                  return (
                    <button
                      key={hexStr}
                      type="button"
                      onClick={() => setNewStatusColor(hexStr)}
                      className={`w-4 h-4 rounded-full border border-white shadow-xs transition-transform cursor-pointer ${
                        isSelected ? 'scale-125 ring-2 ring-amber-500 ring-offset-1' : 'hover:scale-115'
                      }`}
                      style={{ backgroundColor: hexStr }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Current Statuses List */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                <span>لیستی دۆخەکان و ڕەنگەکانیان ({customStatuses.length}):</span>
                <span className="text-[10px] text-slate-400">کلیک لە ڕەنگ بکە بۆ گۆڕینی</span>
              </div>

              {/* Notice for unassigned items if any */}
              {(() => {
                const unassignedCount = tableData.filter(r => !r.itemType || !r.itemType.trim()).length;
                if (unassignedCount === 0) return null;
                return (
                  <div className="mb-2 p-2.5 bg-amber-50/90 border border-amber-200/90 rounded-2xl flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-amber-900 font-bold">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{unassignedCount} مۆدێل دۆخیان دیاری نەکراوە</span>
                    </div>
                    <span className="text-[10.5px] text-amber-800 font-medium">
                      کلیک لە <CheckCheck className="w-3.5 h-3.5 inline text-emerald-700" /> بکە بۆ پڕکردنەوە
                    </span>
                  </div>
                );
              })()}

              {customStatuses.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  هیچ دۆخێک بوونی نییە. دەستەواژەیەک لە سەرەوە زیاد بکە!
                </div>
              ) : (
                customStatuses.map((st) => {
                  const isEditing = editingStatus?.oldName === st;
                  const count = tableData.filter(r => r.itemType === st).length;
                  const unassignedCount = tableData.filter(r => !r.itemType || !r.itemType.trim()).length;
                  const currentColor = getStatusColor(st, statusColors);

                  return (
                    <div
                      key={st}
                      className="relative flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-300 transition-colors gap-2"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            value={editingStatus.newName}
                            onChange={(e) => setEditingStatus({ ...editingStatus, newName: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleRenameStatus(st, editingStatus.newName);
                              }
                            }}
                            autoFocus
                            className="flex-1 px-2 py-1 text-xs font-bold border border-amber-400 rounded-lg focus:outline-none bg-white text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameStatus(st, editingStatus.newName)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors font-bold text-[11px]"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStatus(null)}
                            className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors font-bold text-[11px]"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            {/* Color Swatch / Trigger */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setActiveColorPickerFor(activeColorPickerFor === st ? null : st)}
                                className="w-5 h-5 rounded-full shrink-0 border-2 border-white shadow-xs hover:scale-125 transition-transform cursor-pointer flex items-center justify-center"
                                style={{ backgroundColor: currentColor }}
                                title="کلیک بکە بۆ گۆڕینی ڕەنگ"
                              >
                                <Palette className="w-2.5 h-2.5 text-white/90 drop-shadow-xs" />
                              </button>

                              {/* Color Picker Popover */}
                              {activeColorPickerFor === st && (
                                <div className="absolute top-7 right-0 z-40 bg-white p-2.5 rounded-2xl shadow-2xl border border-slate-200 flex flex-col gap-2 min-w-[200px] animate-fadeIn">
                                  <div className="flex items-center justify-between text-[11px] font-black text-slate-700 pb-1 border-b border-slate-100">
                                    <span>ڕەنگی دۆخ: {st}</span>
                                    <button
                                      type="button"
                                      onClick={() => setActiveColorPickerFor(null)}
                                      className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-5 gap-1.5">
                                    {STATUS_COLOR_PALETTE.map((palColor) => {
                                      const hexStr = normalizeHex(palColor);
                                      const isSelected = normalizeHex(currentColor).toLowerCase() === hexStr.toLowerCase();
                                      return (
                                        <button
                                          key={hexStr}
                                          type="button"
                                          onClick={() => handleUpdateStatusColor(st, hexStr)}
                                          className={`w-6 h-6 rounded-full border border-white shadow-xs transition-transform cursor-pointer ${
                                            isSelected ? 'scale-125 ring-2 ring-amber-500' : 'hover:scale-115'
                                          }`}
                                          style={{ backgroundColor: hexStr }}
                                        />
                                      );
                                    })}
                                  </div>
                                  <label className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer border border-slate-200 transition-colors">
                                    <input
                                      type="color"
                                      value={currentColor}
                                      onChange={(e) => handleUpdateStatusColor(st, e.target.value)}
                                      className="w-4 h-4 rounded cursor-pointer"
                                    />
                                    <span>ڕەنگی تر (دەستی)...</span>
                                  </label>
                                </div>
                              )}
                            </div>

                            {/* Status Label with its styled badge preview */}
                            <span 
                              className="text-xs font-black px-2 py-0.5 rounded-md truncate shadow-xs"
                              style={getStatusBadgeStyle(st, statusColors)}
                            >
                              {st}
                            </span>

                            {count > 0 && (
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-200/70 px-1.5 py-0.2 rounded-full">
                                {count} کاڵا
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Bulk Apply to all Unassigned items */}
                            <button
                              type="button"
                              onClick={() => handleBulkApplyStatus(st, true)}
                              className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              title={`دانانی "${st}" بۆ ئەو مۆدێلانەی دۆخیان دیاری نەکراوە (${unassignedCount})`}
                            >
                              <CheckCheck className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStatus({ oldName: st, newName: st })}
                              className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="دەستکاری ناوی دۆخ"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStatus(st)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="سڕینەوە و کەمکردن"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Restore Defaults / Pre-fill */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleRestoreDefaultStatuses}
                className="inline-flex items-center gap-1 text-[11px] text-amber-700 hover:text-amber-900 hover:bg-amber-50 px-2 py-1 rounded-lg transition-colors font-bold cursor-pointer"
                title="گەڕاندنەوەی دەستەواژە سەرەکییەکان ئەگەر سڕابوونەوە"
              >
                <RotateCcw className="w-3 h-3" />
                <span>گەڕاندنەوەی (ستۆک، ئاوتلێت، یەدەگ)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsStatusModalOpen(false);
                  setEditingStatus(null);
                }}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black rounded-xl transition-colors cursor-pointer"
              >
                داخستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. STICKER / LABEL PREVIEW & PRINT MODAL */}
      {stickerModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fadeIn no-print">
          <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-2xs">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base leading-tight">
                    ئامادەکردن و پێشبینینی لەزگە (Sticker / Label Preview)
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {stickerModal.items.length} لەزگە ئامادەیە بۆ چاپکردن بە ڕەنگی دۆخەکە
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExecuteStickerPrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                  title="چاپکردن یان خەزنکردن وەک فایلی PDF"
                >
                  <Printer className="w-4 h-4 text-white" />
                  <span className="font-black tracking-wider">PRINT</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStickerModal({ isOpen: false, items: [] })}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Scrollable Preview of the Stickers */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70 space-y-6">
              <div id="sticker-preview-wrapper" className="max-w-2xl mx-auto space-y-6">
                {stickerModal.items.map((item, idx) => (
                  <div key={item.id || idx} className="shadow-lg rounded-2xl overflow-hidden">
                    <StickerSheet
                      stickersToPrint={[item]}
                      categories={categories}
                      collections={collections}
                      logoUrl={settings?.logoUrl || ''}
                      statusColors={statusColors}
                      t={t}
                      lang={lang}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 border-t border-slate-200 bg-white flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-slate-600 font-bold">
                  بۆ خەزنکردن بە PDF: لە پەنجەرەی چاپەکەدا بژاردەی <span className="text-rose-600 font-black">Save as PDF</span> هەڵبژێرە.
                </span>
              </div>
              <button
                type="button"
                onClick={handleExecuteStickerPrint}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                title="دەستپێکردنی چاپ"
              >
                <Printer className="w-4 h-4" />
                <span className="font-black tracking-wider">PRINT ({stickerModal.items.length})</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 5. Active Container for Sticker Printing (Rendered at Body level to escape #screen-root display:none) */}
      {stickerModal.items.length > 0 && typeof document !== 'undefined' && createPortal(
        <StickerSheet
          id="sticker-print-container"
          stickersToPrint={stickerModal.items}
          categories={categories}
          collections={collections}
          logoUrl={settings?.logoUrl || ''}
          statusColors={statusColors}
          t={t}
          lang={lang}
        />,
        document.body
      )}

      {/* 6. Google Sheets Export & Storage Modal */}
      {isGoogleSheetsModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn select-text no-print">
          <div className="bg-white w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200 p-6 max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs shrink-0">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base leading-tight">
                    خەزنکردن لە Google Sheets (بە تەواوی وێنەکانەوە)
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {selectedCategory !== 'all' 
                      ? `بەشی هەڵبژێردراو: ${categories.find(c => c.id === selectedCategory)?.name_ku || 'کەتەگۆری'} (${filteredTableData.length} مۆدێل)`
                      : `کۆی گشتی هەموو مۆدێلەکان (${filteredTableData.length} مۆدێل)`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGoogleSheetsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full cursor-pointer transition-colors"
                title="داخستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="py-4 space-y-4">
              
              {/* Permanent Cloud Storage Verification */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200/90 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-900 shadow-2xs">
                <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">هەموو وێنەکان بەستەری هەمیشەیی CDN یان هەیە: </span>
                  <span>وێنەکان لە سێرڤەری گشتی هەمیشەیی Supabase هەڵگیراون، بە فۆرمولای فەرمی <code className="bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-900 font-mono font-bold text-[11px]">=IMAGE("url")</code> ڕاستەوخۆ لە ناو خانەکانی Google Sheets دادەنیشن و وێنەی گەورە نیشان دەدەن.</span>
                </div>
              </div>

              {/* Option 1: 1-Click Copy */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-black">١</span>
                    <span>کۆپیکردنی خێرا بۆ چەسپاندن (Ctrl+C ➔ Ctrl+V)</span>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    پێشنیارکراو (زۆر خێرا)
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  کلیک لە دوگمەی کۆپیکردن بکە، پاشان پەڕەیەکی بەتاڵی نوێ لە Google Sheets بکەرەوە و کلیکی <strong>Ctrl + V</strong> بکە. دەستبەجێ هەموو وێنەکان بە قەبارەی ڕێکخراو لەگەڵ ناو، کۆد، کەتەگۆری و نرخەکان لە ناو شیتەکە دەردەکەون.
                </p>

                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyForGoogleSheets}
                    className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      copySuccess 
                        ? 'bg-emerald-600 text-white' 
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98'
                    }`}
                  >
                    {copySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copySuccess ? 'کۆپی کرا! ئێستا لە Google Sheets تەنها Ctrl+V بکە' : `کۆپیکردنی (${filteredTableData.length}) مۆدێل بە وێنەوە`}</span>
                  </button>

                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    title="کردنەوەی پەڕەیەکی بەتاڵی نوێ لە Google Sheets"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>کردنەوەی شیت (sheets.new)</span>
                  </a>
                </div>
              </div>

              {/* Option 2: Download .xlsx for Google Sheets */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-black">٢</span>
                  <span>داگرتنی فایلی ئێکسڵ بۆ Google Sheets (.xlsx)</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  پەڕگەیەکی ئێکسڵ دابگرە کە کۆڵۆمی فۆرمولای <code className="bg-slate-200 px-1 py-0.5 rounded font-mono font-bold text-[11px]">=IMAGE()</code> ی تێدایە و بەرزی خانەکانی 70pt دانراوە تا وێنەکان بە گەورەیی لە ناو خانەکان دەرکەون. دەتوانیت فایلی داگیراو ڕاستەوخۆ لە Google Drive دابنێیت یان لە Google Sheets هاوردەی (Import) بکەیت.
                </p>

                <button
                  type="button"
                  onClick={handleExportGoogleSheetsExcel}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Download className="w-4 h-4" />
                  <span>داگرتنی فایلی ئێکسڵی تایبەت بە Google Sheets ({filteredTableData.length} مۆدێل)</span>
                </button>
              </div>

            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsGoogleSheetsModalOpen(false)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                {t.close || 'داخستن'}
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

      {/* 7. Column Filter Popover (Google Sheets / Excel Style Checklist & Sort) */}
      {activeFilterColumn && typeof document !== 'undefined' && createPortal(
        <div 
          ref={filterPopoverRef}
          className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 w-68 overflow-hidden animate-fadeIn select-text text-xs font-sans no-print"
          style={{
            top: `${filterPopoverPos.top}px`,
            left: `${filterPopoverPos.left}px`,
            maxHeight: '400px'
          }}
        >
          {/* Header */}
          <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Filter className="w-3.5 h-3.5 text-emerald-600" />
              <span>فلتەری {getColumnTitle(activeFilterColumn)}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveFilterColumn(null)}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
              title="داخستن"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Sort Options */}
          <div className="p-1.5 border-b border-slate-100 space-y-0.5 bg-white">
            <button
              type="button"
              onClick={() => {
                handleSortColumn(activeFilterColumn, 'asc');
                setActiveFilterColumn(null);
              }}
              className="w-full text-start px-2 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-between transition-colors cursor-pointer text-xs"
            >
              <span className="flex items-center gap-1.5">
                <ArrowDownAZ className="w-3.5 h-3.5 text-slate-500" />
                <span>سۆرت: A ➔ Z (کەم بۆ زۆر)</span>
              </span>
              {sortConfig.key === activeFilterColumn && sortConfig.direction === 'asc' && (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                handleSortColumn(activeFilterColumn, 'desc');
                setActiveFilterColumn(null);
              }}
              className="w-full text-start px-2 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-between transition-colors cursor-pointer text-xs"
            >
              <span className="flex items-center gap-1.5">
                <ArrowUpZA className="w-3.5 h-3.5 text-slate-500" />
                <span>سۆرت: Z ➔ A (زۆر بۆ کەم)</span>
              </span>
              {sortConfig.key === activeFilterColumn && sortConfig.direction === 'desc' && (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>
          </div>

          {/* Value Search & Quick Select */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/60">
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute start-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterSearchQuery}
                onChange={(e) => setFilterSearchQuery(e.target.value)}
                placeholder="گەڕان لە بەهاکان..."
                className="w-full ps-7 pe-2 py-1 bg-white rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500 shadow-2xs"
              />
            </div>

            {/* Select All / Clear All */}
            <div className="flex items-center justify-between pt-1.5 px-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={handleSelectAllValues}
                className="text-emerald-700 hover:underline cursor-pointer"
              >
                دیاریکردنی هەمووی
              </button>
              <button
                type="button"
                onClick={handleClearAllValues}
                className="text-slate-500 hover:underline cursor-pointer"
              >
                لابردنی هەمووی
              </button>
            </div>
          </div>

          {/* Value Checklist */}
          <div className="max-h-44 overflow-y-auto p-2 space-y-1 bg-white">
            {searchedValuesForActiveColumn.map((valObj) => {
              const isChecked = tempFilterSelection.has(valObj.key);
              return (
                <label
                  key={String(valObj.key)}
                  className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer text-xs select-none"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleValue(valObj.key)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    {valObj.color && (
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs" style={{ backgroundColor: valObj.color }} />
                    )}
                    <span className="truncate font-medium text-slate-800">{valObj.label}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono ms-2 shrink-0">({valObj.count})</span>
                </label>
              );
            })}
            {searchedValuesForActiveColumn.length === 0 && (
              <div className="py-3 text-center text-slate-400 text-xs font-medium">
                هیچ بەهایەک نەدۆزرایەوە
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handleResetColumnFilter}
              className="px-2.5 py-1 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg font-bold text-xs transition-colors cursor-pointer"
            >
              لابردنی فلتەر
            </button>

            <button
              type="button"
              onClick={handleApplyColumnFilter}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
            >
              جێبەجێکردن (OK)
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Smart Excel Price Matcher Modal */}
      <PriceMatcherModal
        isOpen={isPriceMatcherOpen}
        onClose={() => setIsPriceMatcherOpen(false)}
        models={tableData}
        categories={categories}
        collections={collections}
        onApplyPriceUpdates={handleApplyMatchedPrices}
        onImportNewModels={handleImportNewModelsFromMatcher}
        t={t}
        lang={lang}
      />

    </div>
  );
}
