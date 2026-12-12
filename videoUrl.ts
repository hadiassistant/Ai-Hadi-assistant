export type ResolvedVideoSource =
  | {
      kind: 'gdrive-iframe';
      src: string;
      fileId: string;
      label: string;
    }
  | {
      kind: 'video';
      src: string;
      isHls: boolean;
      label: string;
    };

/**
 * Extracts a Google Drive File ID from any shareable/public Drive link format:
 * - https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing
 * - https://drive.google.com/file/d/<FILE_ID>/preview
 * - https://drive.google.com/open?id=<FILE_ID>
 * - https://drive.google.com/uc?id=<FILE_ID>&export=download
 * - https://docs.google.com/file/d/<FILE_ID>/edit
 *
 * Returns null for internal backend proxy routes (`/api/media/gdrive/...`) so Range streaming stays intact.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) {
      return null;
    }

    // /file/d/<ID>/...
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fileMatch?.[1]) return fileMatch[1];

    // ?id=<ID> (open?id=..., uc?id=...)
    const qId = parsed.searchParams.get('id');
    if (qId && /^[a-zA-Z0-9_-]{10,}$/.test(qId)) return qId;
  } catch {
    // Fallback regex in case user pasted partial drive.google.com URL
    const fallbackMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fallbackMatch?.[1]) return fallbackMatch[1];
  }

  return null;
}

export function isHlsStreamUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  const withoutHash = trimmed.split('#')[0] || '';
  const withoutQuery = withoutHash.split('?')[0] || '';
  return withoutQuery.toLowerCase().endsWith('.m3u8');
}

/**
 * Converts any entered video URL (external Google Drive share links, Cloudflare R2 URLs,
 * direct .mp4/.webm links, internal /api/media/* proxies, or .m3u8 HLS streams)
 * into a directly playable format.
 */
export function parsePlayableVideoSource(rawUrl: string): ResolvedVideoSource {
  const trimmed = rawUrl.trim();
  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    return {
      kind: 'gdrive-iframe',
      src: `https://drive.google.com/file/d/${driveFileId}/preview`,
      fileId: driveFileId,
      label: 'Google Drive Embed (/preview)',
    };
  }

  const hls = isHlsStreamUrl(trimmed);
  const lower = trimmed.toLowerCase();
  const isR2 =
    lower.includes('/api/media/r2/') ||
    lower.includes('/api/media/r2-bucket/') ||
    lower.includes('.r2.dev') ||
    lower.includes('r2.cloudflarestorage');
  const isGdriveProxy = lower.includes('/api/media/gdrive/');

  return {
    kind: 'video',
    src: trimmed,
    isHls: hls,
    label: hls
      ? 'HLS (.m3u8)'
      : isR2
        ? 'Cloudflare R2'
        : isGdriveProxy
          ? 'Drive Stream Proxy'
          : 'Direct Video',
  };
}
