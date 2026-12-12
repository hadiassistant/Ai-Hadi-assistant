export const BROADCAST_BANNER_WIDTH = 1280;
export const BROADCAST_BANNER_HEIGHT = 720;
export const BROADCAST_BANNER_RATIO = BROADCAST_BANNER_WIDTH / BROADCAST_BANNER_HEIGHT; // Exact 16:9

export interface FormattedBroadcastImage {
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}

export interface BroadcastVideoMeta {
  width: number;
  height: number;
  durationSec: number;
}

/**
 * Automatically converts any uploaded image (portrait, square, 4:3, or widescreen)
 * into a crisp 16:9 (1280x720) Broadcast Banner frame.
 * Near-16:9 images fill edge-to-edge; other ratios preserve full image height/width
 * centered over a softly blurred ambient fill so nothing important gets cropped off.
 */
export async function formatBroadcastImageToBanner(
  sourceFile: File,
  maxBytesForInlineFallback = 550_000
): Promise<FormattedBroadcastImage> {
  const objectUrl = URL.createObjectURL(sourceFile);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid broadcast image file'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || BROADCAST_BANNER_WIDTH;
    const srcH = img.naturalHeight || img.height || BROADCAST_BANNER_HEIGHT;
    const srcRatio = srcW / Math.max(1, srcH);

    const canvas = document.createElement('canvas');
    canvas.width = BROADCAST_BANNER_WIDTH;
    canvas.height = BROADCAST_BANNER_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D unavailable');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#07111a';
    ctx.fillRect(0, 0, BROADCAST_BANNER_WIDTH, BROADCAST_BANNER_HEIGHT);

    const isNearWidescreen = srcRatio >= 1.56 && srcRatio <= 1.98;
    if (isNearWidescreen) {
      // Nearly 16:9 already -> clean full-bleed cover
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcRatio > BROADCAST_BANNER_RATIO) {
        sw = srcH * BROADCAST_BANNER_RATIO;
        sx = (srcW - sw) / 2;
      } else {
        sh = srcW / BROADCAST_BANNER_RATIO;
        sy = (srcH - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, BROADCAST_BANNER_WIDTH, BROADCAST_BANNER_HEIGHT);
    } else {
      // Portrait / Square / 4:3 -> blurred ambient 16:9 backdrop + full uncropped centered subject
      ctx.save();
      ctx.filter = 'blur(26px) brightness(0.52) saturate(1.15)';
      const bgScale = Math.max(BROADCAST_BANNER_WIDTH / srcW, BROADCAST_BANNER_HEIGHT / srcH) * 1.1;
      const bgW = srcW * bgScale;
      const bgH = srcH * bgScale;
      ctx.drawImage(img, (BROADCAST_BANNER_WIDTH - bgW) / 2, (BROADCAST_BANNER_HEIGHT - bgH) / 2, bgW, bgH);
      ctx.restore();

      const fgScale = Math.min(BROADCAST_BANNER_WIDTH / srcW, BROADCAST_BANNER_HEIGHT / srcH);
      const fgW = srcW * fgScale;
      const fgH = srcH * fgScale;
      const fgX = (BROADCAST_BANNER_WIDTH - fgW) / 2;
      const fgY = (BROADCAST_BANNER_HEIGHT - fgH) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 24;
      ctx.drawImage(img, fgX, fgY, fgW, fgH);
      ctx.restore();
    }

    // Encode high-quality JPEG, stepping down quality if needed so Firestore inline fallback stays under limit
    let quality = 0.86;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxBytesForInlineFallback && quality > 0.45) {
      quality = Number((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to export cropped broadcast banner image'));
        },
        'image/jpeg',
        quality
      );
    });

    const baseName = sourceFile.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'broadcast_banner';
    const croppedFile = new File([blob], `${baseName}_1280x720.jpg`, { type: 'image/jpeg' });

    return {
      file: croppedFile,
      dataUrl,
      width: BROADCAST_BANNER_WIDTH,
      height: BROADCAST_BANNER_HEIGHT,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Reads natural video dimensions and duration for live 16:9 aspect-ratio previewing.
 */
export async function inspectBroadcastVideoMeta(file: File): Promise<BroadcastVideoMeta> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<BroadcastVideoMeta>((resolve) => {
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.onloadedmetadata = () => {
        resolve({
          width: vid.videoWidth || BROADCAST_BANNER_WIDTH,
          height: vid.videoHeight || BROADCAST_BANNER_HEIGHT,
          durationSec: Math.round(vid.duration || 0),
        });
      };
      vid.onerror = () => {
        resolve({ width: BROADCAST_BANNER_WIDTH, height: BROADCAST_BANNER_HEIGHT, durationSec: 0 });
      };
      vid.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
