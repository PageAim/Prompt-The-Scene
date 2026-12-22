/**
 * Converts a File object to a Base64 encoded data URL string.
 * @param file The file to convert.
 * @returns A promise that resolves with the Base64 data URL string.
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as Base64 string.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

export interface OptimizedImageResult {
  base64: string;
  mimeType: string;
}

/**
 * Normalizes and downscales an image data URL on a canvas to keep API payloads
 * well under reverse-proxy limits while preserving portrait detail.
 */
export const optimizeDataUrl = (
  dataUrl: string,
  maxDimension = 1440,
  quality = 0.9
): Promise<OptimizedImageResult> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        reject(new Error('Image has invalid dimensions.'));
        return;
      }

      const scale = Math.min(1, maxDimension / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
        resolve({
          base64: dataUrl,
          mimeType: mimeMatch?.[1] || 'image/jpeg',
        });
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const outputMime = 'image/jpeg';
      const compressedDataUrl = canvas.toDataURL(outputMime, quality);
      resolve({
        base64: compressedDataUrl,
        mimeType: outputMime,
      });
    };
    img.onerror = () => reject(new Error('Could not decode the selected image file.'));
    img.src = dataUrl;
  });
};

/**
 * Reads an uploaded File and optimizes its dimensions and encoding for reliable API uploads.
 */
export const optimizeImageFile = async (
  file: File,
  maxDimension = 1440,
  quality = 0.9
): Promise<OptimizedImageResult> => {
  const rawDataUrl = await fileToBase64(file);
  try {
    return await optimizeDataUrl(rawDataUrl, maxDimension, quality);
  } catch {
    if (file.size <= 3 * 1024 * 1024) {
      return {
        base64: rawDataUrl,
        mimeType: file.type || 'image/jpeg',
      };
    }
    throw new Error('Could not process this image file. Please try a standard PNG or JPG photo.');
  }
};
