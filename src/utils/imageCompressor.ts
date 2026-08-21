/**
 * Automatically crops an image file to a 1:1 square (centered crop)
 * and compresses it to JPEG with max dimension (default 512x512 px) and quality 0.82.
 */
export async function cropAndCompressAvatar(
  file: File,
  maxDimension: number = 512,
  quality: number = 0.82
): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;

          // 1. Calculate 1:1 Square Crop (Center Crop)
          const edge = Math.min(width, height);
          const startX = (width - edge) / 2;
          const startY = (height - edge) / 2;

          // Target output size: capped at maxDimension
          const targetSize = Math.min(edge, maxDimension);

          // 2. Draw onto HTML5 Canvas
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            resolve(file); // fallback to original file if 2d context unavailable
            return;
          }

          // Use high quality image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Fill white background (protect against PNG alpha transparency)
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetSize, targetSize);

          // Draw cropped & resized square
          ctx.drawImage(
            img,
            startX,
            startY,
            edge,
            edge,
            0,
            0,
            targetSize,
            targetSize
          );

          // 3. Export to Blob / File (JPEG format)
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const baseName = file.name.replace(/\.[^/.]+$/, '');
              const compressedFile = new File(
                [blob],
                `${baseName}-avatar.jpg`,
                {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                }
              );
              resolve(compressedFile);
            },
            'image/jpeg',
            quality
          );
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar untuk diproses'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
}
