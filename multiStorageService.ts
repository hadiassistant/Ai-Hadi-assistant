import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DriveStorageAccountSummary, R2StorageAccountSummary, StorageDestination } from '../types';
import { uploadMediaToCloudStorage } from './cloudStorageService';

export type UploadFolder = 'broadcast' | 'movies' | 'books' | 'docs' | 'photo_edits' | 'services';

export interface StorageOverviewResponse {
  driveAccounts: DriveStorageAccountSummary[];
  r2: R2StorageAccountSummary;
  r2Accounts: R2StorageAccountSummary[];
  redirectUri: string;
}

export interface UnifiedUploadResult {
  url: string;
  provider: 'gdrive' | 'r2' | 'firebase';
  accountId?: string;
}

const ADMIN_STORAGE_COL = 'admin_storage';
const CHUNK_SIZE_BYTES = 6 * 1024 * 1024; // 6 MB (exact multiple of 256 KB for Drive, > 5 MB S3 minimum for R2)
const LARGE_FILE_THRESHOLD = 10 * 1024 * 1024; // 10 MB

export function extractDriveFolderId(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const foldersMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{8,128})/);
  if (foldersMatch) return foldersMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{8,128})/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{8,128}$/.test(trimmed)) return trimmed;
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function formatStorageBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe >= 1024 * 1024 * 1024) {
    return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (safe >= 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (safe >= 1024) {
    return `${(safe / 1024).toFixed(0)} KB`;
  }
  return `${safe} B`;
}

async function getAdminIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Admin Google Sign-In required');
  return user.getIdToken();
}

async function adminApiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = await getAdminIdToken();
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  const resp = await fetch(url, { ...init, headers });
  const text = await resp.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = { error: text || `HTTP ${resp.status}` };
  }
  if (!resp.ok) {
    throw new Error(String(parsed.error || `Request failed (${resp.status})`));
  }
  return parsed as T;
}

function sendBinaryWithProgress(params: {
  method: 'POST' | 'PUT';
  url: string;
  token: string;
  headers: Record<string, string>;
  body: Blob | ArrayBuffer;
  onProgress?: (loadedRatio: number) => void;
}): Promise<Record<string, unknown>> {
  const { method, url, token, headers, body, onProgress } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    for (const [k, v] of Object.entries(headers)) {
      if (v !== undefined && v !== null) {
        xhr.setRequestHeader(k, v);
      }
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0 && onProgress) {
        onProgress(Math.min(1, Math.max(0, ev.loaded / ev.total)));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading file'));
    xhr.onload = () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
      } catch {
        parsed = { error: xhr.responseText || `HTTP ${xhr.status}` };
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(String(parsed.error || `Upload failed (${xhr.status})`)));
      }
    };
    xhr.send(body);
  });
}

export async function fetchStorageOverview(): Promise<StorageOverviewResponse> {
  return adminApiFetch<StorageOverviewResponse>('/api/storage/accounts');
}

export async function persistStorageRecordToFirestore(accountId: string): Promise<void> {
  try {
    const exported = await adminApiFetch<{
      id: string;
      kind: 'gdrive' | 'r2';
      payload: Record<string, unknown>;
    }>(`/api/storage/export-record/${encodeURIComponent(accountId)}`);

    await setDoc(doc(db, ADMIN_STORAGE_COL, exported.id), {
      id: exported.id,
      kind: exported.kind,
      payload: exported.payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${ADMIN_STORAGE_COL}/${accountId}`);
  }
}

export async function hydrateServerStorageFromFirestore(): Promise<StorageOverviewResponse> {
  const records: Array<{ id: string; kind: string; payload: Record<string, unknown> }> = [];
  try {
    const snap = await getDocs(collection(db, ADMIN_STORAGE_COL));
    snap.forEach((d) => {
      const data = d.data();
      if (data && typeof data.kind === 'string' && data.payload && typeof data.payload === 'object') {
        records.push({
          id: String(data.id || d.id),
          kind: data.kind,
          payload: data.payload as Record<string, unknown>,
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, ADMIN_STORAGE_COL);
  }

  return adminApiFetch<StorageOverviewResponse>('/api/storage/hydrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records }),
  });
}

export async function saveDriveAccountConfig(input: {
  id: string;
  gmail: string;
  clientId: string;
  clientSecret?: string;
  folderInput: string;
}): Promise<{ account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>('/api/storage/gdrive/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.account.id);
  return res;
}

export async function verifyAndAddDriveByToken(input: {
  id?: string;
  gmail: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  folderInput: string;
}): Promise<{ message: string; account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    message: string;
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>('/api/storage/gdrive/verify-add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.account.id);
  return { message: res.message, account: res.account, driveAccounts: res.driveAccounts };
}

export async function toggleDriveAccountEnabled(
  id: string,
  enabled: boolean
): Promise<{ account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>(`/api/storage/gdrive/${encodeURIComponent(id)}/toggle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  await persistStorageRecordToFirestore(id);
  return { account: res.account, driveAccounts: res.driveAccounts };
}

export async function deleteDriveAccountConfig(id: string): Promise<DriveStorageAccountSummary[]> {
  const res = await adminApiFetch<{ ok: boolean; driveAccounts: DriveStorageAccountSummary[] }>(
    `/api/storage/gdrive/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  try {
    const existing = res.driveAccounts.find((a) => a.id === id);
    if (existing) {
      await persistStorageRecordToFirestore(id);
    } else {
      await deleteDoc(doc(db, ADMIN_STORAGE_COL, id));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_STORAGE_COL}/${id}`);
  }
  return res.driveAccounts;
}

export async function refreshDriveAccountQuota(id: string): Promise<DriveStorageAccountSummary> {
  const res = await adminApiFetch<{ account: DriveStorageAccountSummary }>(
    `/api/storage/gdrive/${encodeURIComponent(id)}/quota`,
    { method: 'POST' }
  );
  await persistStorageRecordToFirestore(id);
  return res.account;
}

export async function connectDriveAccountWithPopup(input: {
  id?: string;
  gmail: string;
  clientId: string;
  clientSecret?: string;
  folderInput: string;
}): Promise<StorageOverviewResponse> {
  // Never saves an unverified new account before Google OAuth verification succeeds!
  const { authUrl, accountId } = await adminApiFetch<{ authUrl: string; redirectUri: string; accountId: string }>(
    '/api/gdrive/oauth/url',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: input.id || 'new',
        gmail: input.gmail,
        clientId: input.clientId,
        clientSecret: input.clientSecret,
        folderInput: input.folderInput,
      }),
    }
  );

  const width = 520;
  const height = 660;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const popup = window.open(
    authUrl,
    'hadi_gdrive_oauth',
    `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
  if (!popup) {
    throw new Error('অ্যাড হয় নাই, সমস্যা আছে: ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ Allow করে আবার চেষ্টা করুন।');
  }

  const verifiedAccountId = await new Promise<string>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearInterval(closedTimer);
      clearTimeout(timeoutTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== popup) return;
      const data = event.data as { type?: string; error?: string; accountId?: string } | null;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        settled = true;
        cleanup();
        resolve(data.accountId || accountId);
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        settled = true;
        cleanup();
        reject(new Error(`অ্যাড হয় নাই, সমস্যা আছে: ${data.error || 'Google Drive OAuth অনুমোদিত হয়নি'}`));
      }
    };

    const closedTimer = setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('অ্যাড হয় নাই, সমস্যা আছে: অনুমোদন সম্পূর্ণ হওয়ার আগেই উইন্ডো বন্ধ হয়ে গেছে'));
      }
    }, 500);

    const timeoutTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        try {
          popup.close();
        } catch {
          // Ignore
        }
        reject(new Error('অ্যাড হয় নাই, সমস্যা আছে: Google OAuth অনুমোদনের সময় শেষ হয়েছে'));
      }
    }, 5 * 60 * 1000);

    window.addEventListener('message', onMessage);
  });

  await persistStorageRecordToFirestore(verifiedAccountId);
  return fetchStorageOverview();
}

export async function connectR2StorageConfig(input: {
  id?: string;
  label?: string;
  limitGb?: number;
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
}): Promise<{ message: string; r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    message: string;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>('/api/storage/r2/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.r2.id);
  return { message: res.message, r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function toggleR2AccountEnabled(
  id: string,
  enabled: boolean
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}/toggle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  await persistStorageRecordToFirestore(id);
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function refreshR2BucketUsage(
  id: string
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}/sync`, {
    method: 'POST',
  });
  await persistStorageRecordToFirestore(id);
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function disconnectR2StorageConfig(
  id = 'r2-primary'
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  try {
    await deleteDoc(doc(db, ADMIN_STORAGE_COL, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_STORAGE_COL}/${id}`);
  }
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export function selectAutoStorageDestination(
  driveAccounts: DriveStorageAccountSummary[],
  r2OrList: R2StorageAccountSummary | R2StorageAccountSummary[]
): StorageDestination {
  const candidates: Array<{ dest: StorageDestination; ratio: number; freeBytes: number }> = [];
  const r2List = Array.isArray(r2OrList) ? r2OrList : [r2OrList];

  for (const acc of driveAccounts) {
    if (acc.connected && acc.enabled !== false && acc.hasRefreshToken) {
      const limit = Math.max(1, acc.limitBytes || 15 * 1024 * 1024 * 1024);
      const free = Math.max(0, limit - (acc.usedBytes || 0));
      if (free > 10 * 1024 * 1024) {
        candidates.push({
          dest: `gdrive:${acc.id}`,
          ratio: (acc.usedBytes || 0) / limit,
          freeBytes: free,
        });
      }
    }
  }

  for (const r2 of r2List) {
    if (r2.connected && r2.enabled !== false && r2.hasCredentials) {
      const limit = Math.max(1, r2.limitBytes || 10 * 1024 * 1024 * 1024);
      const free = Math.max(0, limit - (r2.usedBytes || 0));
      if (free > 10 * 1024 * 1024) {
        candidates.push({
          dest: `r2:${r2.id}`,
          ratio: (r2.usedBytes || 0) / limit,
          freeBytes: free,
        });
      }
    }
  }

  if (candidates.length === 0) return 'firebase';
  candidates.sort((a, b) => a.ratio - b.ratio || b.freeBytes - a.freeBytes);
  return candidates[0].dest;
}

export async function uploadFileViaMultiStorage(params: {
  file: File;
  folder: UploadFolder;
  destination: StorageDestination;
  driveAccounts: DriveStorageAccountSummary[];
  r2: R2StorageAccountSummary;
  r2Accounts?: R2StorageAccountSummary[];
  onProgress?: (percent: number) => void;
  onStorageUpdated?: () => Promise<void> | void;
}): Promise<UnifiedUploadResult> {
  const { file, folder, destination, driveAccounts, r2, r2Accounts, onProgress, onStorageUpdated } = params;
  const allR2 = r2Accounts && r2Accounts.length > 0 ? r2Accounts : r2.connected ? [r2] : [];
  const resolvedDest =
    destination === 'auto' ? selectAutoStorageDestination(driveAccounts, allR2) : destination;

  onProgress?.(2);

  if (resolvedDest.startsWith('gdrive:')) {
    const accountId = resolvedDest.slice('gdrive:'.length);
    const acc = driveAccounts.find((a) => a.id === accountId);
    if (!acc || !acc.connected) {
      throw new Error('নির্বাচিত Google Drive অ্যাকাউন্টটি কানেক্ট করা নেই। প্রথমে Storage Settings থেকে কানেক্ট করুন।');
    }
    if (acc.enabled === false) {
      throw new Error(`"${acc.gmail}" বর্তমানে OFF করা আছে — আপলোড করতে আগে Storage Settings থেকে ON করুন।`);
    }

    const token = await getAdminIdToken();
    let finalUrl = '';

    if (file.size > LARGE_FILE_THRESHOLD) {
      const initRes = await adminApiFetch<{ ok: boolean; sessionId: string }>('/api/gdrive/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          totalSize: file.size,
          folderId: acc.folderId || '',
        }),
      });

      let offset = 0;
      while (offset < file.size) {
        const nextEnd = Math.min(file.size, offset + CHUNK_SIZE_BYTES);
        const slice = file.slice(offset, nextEnd);
        const endByte = nextEnd - 1;
        const basePct = offset / file.size;
        const chunkWeight = (nextEnd - offset) / file.size;

        const chunkResp = await sendBinaryWithProgress({
          method: 'PUT',
          url: '/api/gdrive/upload/chunk',
          token,
          headers: {
            'x-session-id': initRes.sessionId,
            'x-start-byte': String(offset),
            'x-end-byte': String(endByte),
          },
          body: slice,
          onProgress: (ratio) => {
            const pct = Math.min(99, Math.round((basePct + chunkWeight * ratio) * 100));
            onProgress?.(Math.max(3, pct));
          },
        });

        if (chunkResp.done && typeof chunkResp.url === 'string') {
          finalUrl = chunkResp.url;
        }
        offset = nextEnd;
      }
    } else {
      const resp = await sendBinaryWithProgress({
        method: 'POST',
        url: '/api/gdrive/upload',
        token,
        headers: {
          'x-account-id': accountId,
          'x-file-name': encodeURIComponent(file.name),
          'x-mime-type': file.type || 'application/octet-stream',
          'x-folder-id': acc.folderId || '',
        },
        body: file,
        onProgress: (ratio) => onProgress?.(Math.min(99, Math.max(5, Math.round(ratio * 100)))),
      });
      finalUrl = String(resp.url || '');
    }

    if (!finalUrl) {
      throw new Error('Google Drive আপলোড সম্পন্ন হয়নি');
    }
    onProgress?.(100);
    await persistStorageRecordToFirestore(accountId);
    if (onStorageUpdated) await onStorageUpdated();
    return { url: finalUrl, provider: 'gdrive', accountId };
  }

  if (resolvedDest === 'r2' || resolvedDest.startsWith('r2:')) {
    const requestedR2Id = resolvedDest.startsWith('r2:') ? resolvedDest.slice('r2:'.length) : r2.id || 'r2-primary';
    const targetR2 = allR2.find((item) => item.id === requestedR2Id) || allR2.find((item) => item.connected);
    if (!targetR2 || !targetR2.connected) {
      throw new Error('নির্বাচিত Cloudflare R2 স্টোরেজটি কানেক্ট করা নেই। প্রথমে Storage Settings থেকে কানেক্ট করুন।');
    }
    if (targetR2.enabled === false) {
      throw new Error(`"${targetR2.label || targetR2.bucketName}" বর্তমানে OFF করা আছে — আপলোড করতে আগে ON করুন।`);
    }

    const token = await getAdminIdToken();
    let finalUrl = '';

    if (file.size > LARGE_FILE_THRESHOLD) {
      const initRes = await adminApiFetch<{ ok: boolean; sessionId: string; r2Id: string }>('/api/r2/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          r2Id: targetR2.id,
          folder,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
        }),
      });

      let offset = 0;
      let partNumber = 1;
      while (offset < file.size) {
        const nextEnd = Math.min(file.size, offset + CHUNK_SIZE_BYTES);
        const slice = file.slice(offset, nextEnd);
        const basePct = offset / file.size;
        const chunkWeight = (nextEnd - offset) / file.size;

        await sendBinaryWithProgress({
          method: 'PUT',
          url: '/api/r2/upload/part',
          token,
          headers: {
            'x-session-id': initRes.sessionId,
            'x-part-number': String(partNumber),
          },
          body: slice,
          onProgress: (ratio) => {
            const pct = Math.min(97, Math.round((basePct + chunkWeight * ratio) * 100));
            onProgress?.(Math.max(3, pct));
          },
        });

        offset = nextEnd;
        partNumber += 1;
      }

      const doneRes = await adminApiFetch<{ ok: boolean; url: string }>('/api/r2/upload/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: initRes.sessionId }),
      });
      finalUrl = doneRes.url;
    } else {
      const resp = await sendBinaryWithProgress({
        method: 'POST',
        url: '/api/r2/upload',
        token,
        headers: {
          'x-r2-id': targetR2.id,
          'x-folder': folder,
          'x-file-name': encodeURIComponent(file.name),
          'x-mime-type': file.type || 'application/octet-stream',
        },
        body: file,
        onProgress: (ratio) => onProgress?.(Math.min(99, Math.max(5, Math.round(ratio * 100)))),
      });
      finalUrl = String(resp.url || '');
    }

    if (!finalUrl) {
      throw new Error('Cloudflare R2 আপলোড সম্পন্ন হয়নি');
    }
    onProgress?.(100);
    await persistStorageRecordToFirestore(targetR2.id);
    if (onStorageUpdated) await onStorageUpdated();
    return { url: finalUrl, provider: 'r2', accountId: targetR2.id };
  }

  const fbFolder = folder === 'services' ? 'docs' : folder;
  onProgress?.(35);
  const fbRes = await uploadMediaToCloudStorage(file, fbFolder);
  onProgress?.(100);
  return { url: fbRes.url, provider: 'firebase' };
}

export async function notifyRealtimeSync(reason: string): Promise<void> {
  try {
    if (!auth.currentUser) return;
    await adminApiFetch<{ ok: boolean }>('/api/realtime/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
  } catch {
    // Non-blocking fallback when offline or static build
  }
}
