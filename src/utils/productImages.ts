import React from 'react';

export const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600';

function isValidCandidateUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'p1' || trimmed.startsWith('RIFF') || trimmed.includes('/uploads/dead')) {
    return false;
  }
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('data:image/')
  );
}

function normalizeLocalAssetExt(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/') && trimmed.endsWith('.jpg')) {
    return `${trimmed.slice(0, -4)}.webp`;
  }
  return trimmed;
}

/**
 * Safely extracts the first valid product image URL across all schema shapes:
 * - product.macro_photos (array or JSON string)
 * - product.macroPhotos
 * - product.macro_photo_urls
 * - product.images (array or string)
 * - product.image_url
 * - product.image
 * - product.anglePhotos (object)
 *
 * If none or invalid, returns FALLBACK_PRODUCT_IMAGE.
 */
export function getProductImage(product?: any): string {
  if (!product) return FALLBACK_PRODUCT_IMAGE;

  // 1. Check qc_photos / qcPhotos / macro_photos / macroPhotos
  const rawMacro = product.qc_photos || product.qcPhotos || product.macro_photos || product.macroPhotos;
  if (rawMacro) {
    if (Array.isArray(rawMacro) && rawMacro.length > 0) {
      const match = rawMacro.find(isValidCandidateUrl);
      if (match) return normalizeLocalAssetExt(match);
    } else if (typeof rawMacro === 'string') {
      try {
        const parsed = JSON.parse(rawMacro);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const match = parsed.find(isValidCandidateUrl);
          if (match) return normalizeLocalAssetExt(match);
        }
      } catch {
        if (isValidCandidateUrl(rawMacro)) return normalizeLocalAssetExt(rawMacro);
      }
    }
  }

  // 2. Check macro_photo_urls
  if (Array.isArray(product.macro_photo_urls) && product.macro_photo_urls.length > 0) {
    const match = product.macro_photo_urls.find(isValidCandidateUrl);
    if (match) return normalizeLocalAssetExt(match);
  }

  // 3. Check images array
  if (Array.isArray(product.images) && product.images.length > 0) {
    const match = product.images.find(isValidCandidateUrl);
    if (match) return normalizeLocalAssetExt(match);
  } else if (typeof product.images === 'string') {
    try {
      const parsed = JSON.parse(product.images);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const match = parsed.find(isValidCandidateUrl);
        if (match) return normalizeLocalAssetExt(match);
      }
    } catch {
      if (isValidCandidateUrl(product.images)) return normalizeLocalAssetExt(product.images);
    }
  }

  // 4. Check image_url
  if (isValidCandidateUrl(product.image_url)) {
    return normalizeLocalAssetExt(product.image_url);
  }

  // 5. Check image
  if (isValidCandidateUrl(product.image)) {
    return normalizeLocalAssetExt(product.image);
  }

  // 6. Check anglePhotos object
  if (product.anglePhotos && typeof product.anglePhotos === 'object') {
    const firstVal = Object.values(product.anglePhotos).find(isValidCandidateUrl);
    if (firstVal && typeof firstVal === 'string') return normalizeLocalAssetExt(firstVal);
  }

  return FALLBACK_PRODUCT_IMAGE;
}

/**
 * Standard synthetic image error handler: swaps to high-res luxury fallback
 * if image fails to load or returns 404.
 */
export const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
  if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
  }
};

