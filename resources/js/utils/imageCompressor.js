function formatSizeLabel(kb) {
    if (kb >= 1024) {
        return `${(kb / 1024).toFixed(1)} MB`;
    }
    return `${kb} KB`;
}

/**
 * Compress large phone camera photos client-side via HTML5 Canvas before upload.
 *
 * @param {File} file
 * @param {{ maxWidth?: number, quality?: number, thresholdBytes?: number }} [options]
 * @returns {Promise<{ file: File, originalSizeKb: number, compressedSizeKb: number, optimized: boolean, label: string | null }>}
 */
export async function compressImageFile(file, options = {}) {
    if (!file || !(file instanceof File)) {
        return { file, originalSizeKb: 0, compressedSizeKb: 0, optimized: false, label: null };
    }

    const originalSizeKb = Math.max(1, Math.round(file.size / 1024));
    const thresholdBytes = options.thresholdBytes ?? 250 * 1024;
    const maxWidth = options.maxWidth ?? 1000;
    const quality = options.quality ?? 0.82;

    const isCompressibleImage =
        file.type.startsWith('image/') &&
        !file.type.includes('svg') &&
        !file.type.includes('gif');

    if (!isCompressibleImage || file.size < thresholdBytes) {
        return {
            file,
            originalSizeKb,
            compressedSizeKb: originalSizeKb,
            optimized: false,
            label: null,
        };
    }

    try {
        const objectUrl = URL.createObjectURL(file);
        const img = await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = objectUrl;
        });
        URL.revokeObjectURL(objectUrl);

        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth > maxWidth && targetWidth > 0) {
            targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
            targetWidth = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return { file, originalSizeKb, compressedSizeKb: originalSizeKb, optimized: false, label: null };
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const webpBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
        const useWebp = Boolean(webpBlob && webpBlob.size > 0);
        const blob = useWebp
            ? webpBlob
            : await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob || blob.size >= file.size) {
            return {
                file,
                originalSizeKb,
                compressedSizeKb: originalSizeKb,
                optimized: false,
                label: null,
            };
        }

        const baseName = file.name.replace(/\.[^/.]+$/, '') || 'photo';
        const compressedFile = new File([blob], `${baseName}.${useWebp ? 'webp' : 'jpg'}`, {
            type: useWebp ? 'image/webp' : 'image/jpeg',
            lastModified: Date.now(),
        });
        const compressedSizeKb = Math.max(1, Math.round(compressedFile.size / 1024));

        return {
            file: compressedFile,
            originalSizeKb,
            compressedSizeKb,
            optimized: true,
            label: `Optimized: ${formatSizeLabel(originalSizeKb)} → ${formatSizeLabel(compressedSizeKb)}`,
        };
    } catch {
        // Fallback gracefully for unsupported formats (e.g., HEIC on non-Safari browsers)
        return {
            file,
            originalSizeKb,
            compressedSizeKb: originalSizeKb,
            optimized: false,
            label: null,
        };
    }
}
