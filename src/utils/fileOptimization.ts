/**
 * Optimizes an uploaded image file (compresses to jpeg, resizes max dimension)
 * Returns a base64 string or original file data safely without reloading or throwing unhandled errors.
 */
export async function optimizeImageFile(file: File, maxDimension = 1200, quality = 0.8): Promise<{ dataUrl: string; sizeKb: number; name: string }> {
  // If it's a PDF, we can't resize with Canvas, so we read as DataURL directly
  if (file.type === 'application/pdf') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          dataUrl: reader.result as string,
          sizeKb: Math.round(file.size / 1024),
          name: file.name
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({
              dataUrl: e.target?.result as string,
              sizeKb: Math.round(file.size / 1024),
              name: file.name
            });
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const approximateBytes = Math.round((dataUrl.length * 3) / 4);

          resolve({
            dataUrl,
            sizeKb: Math.round(approximateBytes / 1024),
            name: file.name.replace(/\.[^/.]+$/, "") + ".jpg"
          });
        } catch {
          // Fallback to original
          resolve({
            dataUrl: e.target?.result as string,
            sizeKb: Math.round(file.size / 1024),
            name: file.name
          });
        }
      };
      img.onerror = () => {
        resolve({
          dataUrl: e.target?.result as string,
          sizeKb: Math.round(file.size / 1024),
          name: file.name
        });
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      resolve({
        dataUrl: '',
        sizeKb: 0,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  });
}

export interface PreparedUpload {
  file: File;
  originalSize: number;
  finalSize: number;
  reductionPercentage: number;
  wasCompressed: boolean;
  mimeType: string;
}

export const MAX_IMAGE_SIZE_BEFORE_COMPRESSION = 15 * 1024 * 1024; // 15MB
export const MAX_PDF_SIZE_BEFORE_COMPRESSION = 20 * 1024 * 1024; // 20MB

export async function prepareFileForUpload(file: File): Promise<PreparedUpload> {
  const originalSize = file.size;
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    return {
      file,
      originalSize,
      finalSize: originalSize,
      reductionPercentage: 0,
      wasCompressed: false,
      mimeType: 'application/pdf'
    };
  }

  try {
    const optimized = await optimizeImageFile(file, 1600, 0.82);
    if (!optimized.dataUrl || optimized.dataUrl.length === 0) {
      return {
        file,
        originalSize,
        finalSize: originalSize,
        reductionPercentage: 0,
        wasCompressed: false,
        mimeType: file.type || 'image/jpeg'
      };
    }

    const res = await fetch(optimized.dataUrl);
    const blob = await res.blob();
    const finalSize = blob.size;
    const cleanName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
    const compressedFile = new File([blob], cleanName, { type: 'image/jpeg' });
    const reductionPercentage = originalSize > finalSize 
      ? Math.round(((originalSize - finalSize) / originalSize) * 100)
      : 0;

    const useCompressed = finalSize < originalSize;
    return {
      file: useCompressed ? compressedFile : file,
      originalSize,
      finalSize: useCompressed ? finalSize : originalSize,
      reductionPercentage: useCompressed ? reductionPercentage : 0,
      wasCompressed: useCompressed,
      mimeType: useCompressed ? 'image/jpeg' : (file.type || 'image/jpeg')
    };
  } catch (err) {
    return {
      file,
      originalSize,
      finalSize: originalSize,
      reductionPercentage: 0,
      wasCompressed: false,
      mimeType: file.type || 'image/jpeg'
    };
  }
}



