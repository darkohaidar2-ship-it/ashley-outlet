import React, { useState, useEffect, useRef } from 'react';
import { getOptimizedImageUrl, getOriginalImageUrl } from '../utils/imageUrl';
import { useCachedImage } from '../utils/imageLocalCache';
import { ImageOff } from 'lucide-react';

/**
 * ProgressiveImage Component
 * Defers off-screen network/CacheStorage image fetches via IntersectionObserver,
 * displays a smooth shimmer placeholder while loading, and caches rendered blobs locally.
 */
export default function ProgressiveImage({
  src,
  alt = '',
  preset = 'card',
  className = '',
  containerClassName = '',
  objectFit = 'cover',
  loading = 'lazy',
  onClick,
  fallbackText = 'بێ وێنە'
}) {
  const containerRef = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(() => {
    if (loading === 'eager') return true;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return true;
    return false;
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [useOriginalFallback, setUseOriginalFallback] = useState(false);

  useEffect(() => {
    if (isNearViewport) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport, src]);

  const placeholderSrc = getOptimizedImageUrl(src, 'placeholder');
  const targetSrc = useOriginalFallback ? getOriginalImageUrl(src) : getOptimizedImageUrl(src, preset);
  const { src: cachedTargetSrc, isLoaded: isTargetCached } = useCachedImage(targetSrc, isNearViewport);
  const finalSrc = cachedTargetSrc || (isNearViewport ? targetSrc : '');

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    setUseOriginalFallback(false);
  }, [src, preset]);

  // If already loaded from memory cache, mark loaded immediately
  useEffect(() => {
    if (isTargetCached && cachedTargetSrc && cachedTargetSrc.startsWith('blob:')) {
      setIsLoaded(true);
    }
  }, [isTargetCached, cachedTargetSrc]);

  const handleImageError = () => {
    const rawOriginal = getOriginalImageUrl(src);
    if (!useOriginalFallback && rawOriginal && rawOriginal !== targetSrc) {
      setUseOriginalFallback(true);
      setIsLoaded(false);
      return;
    }
    setHasError(true);
  };

  if (!src || hasError) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-400 p-2 text-center select-none ${containerClassName}`}>
        <ImageOff className="w-5 h-5 mb-1 text-slate-400" />
        <span className="text-[10px] font-semibold text-slate-500">{fallbackText}</span>
      </div>
    );
  }

  const fitClass = objectFit === 'contain' ? 'object-contain' : 'object-cover';
  const showBlurredPlaceholder = !isLoaded && isNearViewport && placeholderSrc && placeholderSrc !== targetSrc;

  return (
    <div 
      ref={containerRef}
      className={`relative overflow-hidden w-full h-full flex items-center justify-center bg-slate-100/80 ${containerClassName}`}
      onClick={onClick}
    >
      {/* 1. Shimmer Skeleton or Distinct Low-Res Placeholder */}
      {!isLoaded && !showBlurredPlaceholder && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100 animate-pulse pointer-events-none"
        />
      )}
      {showBlurredPlaceholder && (
        <img
          src={placeholderSrc}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full ${fitClass} object-center filter blur-md scale-105 opacity-80 pointer-events-none transition-opacity duration-300`}
        />
      )}

      {/* 2. Target Image (Only mounted/fetched once near viewport) */}
      {finalSrc && (
        <img
          src={finalSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={handleImageError}
          className={`w-full h-full ${fitClass} object-center transition-all duration-500 ease-out ${
            isLoaded 
              ? 'opacity-100 filter-none' 
              : 'opacity-0 filter blur-xs'
          } ${className}`}
        />
      )}
    </div>
  );
}
