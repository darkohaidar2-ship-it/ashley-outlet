/**
 * Image URL Utility
 * Serves direct public object URLs (compatible with all Supabase plans including Free Plan,
 * since Supabase Image Transformations `/render/image/public/` require a Pro Plan and return
 * 403 FeatureNotEnabled on Free Plan). Uploads are already compressed client-side via
 * `compressImageForUpload` before reaching Storage, and cached locally via `CacheStorage`.
 */

export function getOptimizedImageUrl(url, preset = 'card') {
  if (!url || typeof url !== 'string' || !url.trim()) return '';

  // Ensure any previously-stored render transform URL falls back to the direct public object URL
  if (url.includes('/storage/v1/render/image/public/')) {
    return url.split('?')[0].replace('/storage/v1/render/image/public/', '/storage/v1/object/public/');
  }

  return url;
}

/**
 * Returns the untouched original full-resolution URL for ZIP/Excel download
 */
export function getOriginalImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.includes('/storage/v1/render/image/public/')) {
    const clean = url.split('?')[0];
    return clean.replace('/storage/v1/render/image/public/', '/storage/v1/object/public/');
  }
  return url.split('?')[0];
}
