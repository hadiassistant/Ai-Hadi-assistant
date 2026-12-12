import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface DriveAccountRecord {
  id: string;
  gmail: string;
  clientId: string;
  clientSecret: string;
  folderId: string;
  folderInput: string;
  isPreset: boolean;
  enabled: boolean;
  connected: boolean;
  refreshToken: string;
  accessToken: string;
  accessTokenExpiresAt: number;
  usedBytes: number;
  limitBytes: number;
  lastQuotaSyncAt: number | null;
  lastError?: string;
}

export interface R2AccountRecord {
  id: string;
  label: string;
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
  enabled: boolean;
  connected: boolean;
  usedBytes: number;
  limitBytes: number;
  objectCount: number;
  lastSyncAt: number | null;
  lastError?: string;
}

export interface StorageAccountPublicSummary {
  id: string;
  gmail: string;
  clientId: string;
  folderId: string;
  folderInput: string;
  isPreset: boolean;
  enabled: boolean;
  connected: boolean;
  hasClientSecret: boolean;
  hasRefreshToken: boolean;
  usedBytes: number;
  limitBytes: number;
  lastQuotaSyncAt: number | null;
  lastError?: string;
}

export interface R2PublicSummary {
  id: string;
  label: string;
  accountId: string;
  bucketName: string;
  publicUrl: string;
  enabled: boolean;
  connected: boolean;
  hasCredentials: boolean;
  usedBytes: number;
  limitBytes: number;
  objectCount: number;
  lastSyncAt: number | null;
  lastError?: string;
}

export interface PendingOAuthState {
  nonceHash: string;
  accountId: string;
  candidateAccount: DriveAccountRecord;
  origin: string;
  redirectUri: string;
  expiresAt: number;
}

export interface DriveChunkSession {
  id: string;
  accountId: string;
  sessionUri: string;
  fileName: string;
  mimeType: string;
  totalSize: number;
  createdAt: number;
}

export interface R2MultipartSession {
  id: string;
  r2Id: string;
  key: string;
  uploadId: string;
  mimeType: string;
  parts: Array<{ partNumber: number; etag: string }>;
  totalBytes: number;
  createdAt: number;
}

interface VerifiedAdminCacheEntry {
  email: string;
  expiresAt: number;
}

interface StorageVault {
  initialized: boolean;
  driveAccounts: Map<string, DriveAccountRecord>;
  r2Accounts: Map<string, R2AccountRecord>;
}

const TEN_GB = 10 * 1024 * 1024 * 1024;
const FIFTEEN_GB = 15 * 1024 * 1024 * 1024;
const ADMIN_EMAIL = 'mdabhadi2@gmail.com';
const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

const __dirname = dirname(fileURLToPath(import.meta.url));
let cachedFirebaseApiKey = '';

function getFirebaseApiKey(): string {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  if (process.env.FIREBASE_API_KEY) {
    cachedFirebaseApiKey = process.env.FIREBASE_API_KEY;
    return cachedFirebaseApiKey;
  }
  try {
    const raw = readFileSync(resolve(__dirname, '../firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    cachedFirebaseApiKey = parsed.apiKey || '';
    return cachedFirebaseApiKey;
  } catch {
    return '';
  }
}

type GlobalStoreHost = typeof globalThis & {
  __hadiStorageVault?: StorageVault;
  __oauthPendingStates?: Map<string, PendingOAuthState>;
  __verifiedTokenCache?: Map<string, VerifiedAdminCacheEntry>;
  __sseClients?: Set<ServerResponse>;
  __driveChunkSessions?: Map<string, DriveChunkSession>;
  __r2MultipartSessions?: Map<string, R2MultipartSession>;
};

const g = globalThis as GlobalStoreHost;

function getPendingStates(): Map<string, PendingOAuthState> {
  if (!g.__oauthPendingStates) {
    g.__oauthPendingStates = new Map<string, PendingOAuthState>();
  }
  return g.__oauthPendingStates;
}

function getTokenCache(): Map<string, VerifiedAdminCacheEntry> {
  if (!g.__verifiedTokenCache) {
    g.__verifiedTokenCache = new Map<string, VerifiedAdminCacheEntry>();
  }
  return g.__verifiedTokenCache;
}

export function getDriveChunkSessions(): Map<string, DriveChunkSession> {
  if (!g.__driveChunkSessions) {
    g.__driveChunkSessions = new Map<string, DriveChunkSession>();
  }
  return g.__driveChunkSessions;
}

export function getR2MultipartSessions(): Map<string, R2MultipartSession> {
  if (!g.__r2MultipartSessions) {
    g.__r2MultipartSessions = new Map<string, R2MultipartSession>();
  }
  return g.__r2MultipartSessions;
}

export function getSseClients(): Set<ServerResponse> {
  if (!g.__sseClients) {
    g.__sseClients = new Set<ServerResponse>();
  }
  return g.__sseClients;
}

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

export function isValidSafeId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{3,128}$/.test(id);
}

export function createEmptyR2Record(id = 'r2-primary', label = 'Cloudflare R2 Primary'): R2AccountRecord {
  return {
    id,
    label,
    accountId: '',
    accessKeyId: '',
    secretAccessKey: '',
    bucketName: '',
    publicUrl: '',
    enabled: true,
    connected: false,
    usedBytes: 0,
    limitBytes: TEN_GB,
    objectCount: 0,
    lastSyncAt: null,
  };
}

export function getVault(): StorageVault {
  if (!g.__hadiStorageVault) {
    g.__hadiStorageVault = {
      initialized: false,
      driveAccounts: new Map<string, DriveAccountRecord>(),
      r2Accounts: new Map<string, R2AccountRecord>(),
    };
  }

  const vault = g.__hadiStorageVault;
  if (!vault.initialized) {
    vault.initialized = true;
    const acc1Folder = extractDriveFolderId(
      process.env.GDRIVE_ACCOUNT_1_FOLDER_ID || '1Y2QsTdCJSoek9L-TYnlMJQYmS98xZbmp'
    );
    const acc2Folder = extractDriveFolderId(
      process.env.GDRIVE_ACCOUNT_2_FOLDER_ID || '1_O6LUoIfIk_O7UJYhn5x-vh4yFb3ChNp'
    );

    vault.driveAccounts.set('gdrive-acc-1', {
      id: 'gdrive-acc-1',
      gmail: (process.env.GDRIVE_ACCOUNT_1_GMAIL || 'mdabhadi2@gmail.com').trim(),
      clientId: (
        process.env.GDRIVE_ACCOUNT_1_CLIENT_ID ||
        '889698933873-2c5oon8trm54pdl0lhghk9a8n7t5ep3j.apps.googleusercontent.com'
      ).trim(),
      clientSecret: (process.env.GDRIVE_ACCOUNT_1_CLIENT_SECRET || '').trim(),
      folderId: acc1Folder,
      folderInput: acc1Folder,
      isPreset: true,
      enabled: true,
      connected: false,
      refreshToken: '',
      accessToken: '',
      accessTokenExpiresAt: 0,
      usedBytes: 0,
      limitBytes: FIFTEEN_GB,
      lastQuotaSyncAt: null,
    });

    vault.driveAccounts.set('gdrive-acc-2', {
      id: 'gdrive-acc-2',
      gmail: (process.env.GDRIVE_ACCOUNT_2_GMAIL || 'mdabdulhadi416@gmail.com').trim(),
      clientId: (
        process.env.GDRIVE_ACCOUNT_2_CLIENT_ID ||
        '993412347667-r5knp0tbr866abpm1nng3qe5r9d5pucf.apps.googleusercontent.com'
      ).trim(),
      clientSecret: (process.env.GDRIVE_ACCOUNT_2_CLIENT_SECRET || '').trim(),
      folderId: acc2Folder,
      folderInput: acc2Folder,
      isPreset: true,
      enabled: true,
      connected: false,
      refreshToken: '',
      accessToken: '',
      accessTokenExpiresAt: 0,
      usedBytes: 0,
      limitBytes: FIFTEEN_GB,
      lastQuotaSyncAt: null,
    });

    const envR2AccId = (process.env.R2_ACCOUNT_ID || '').trim();
    const envR2KeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
    const envR2Secret = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
    const envR2Bucket = (process.env.R2_BUCKET_NAME || '').trim();
    if (envR2AccId || envR2KeyId || envR2Bucket) {
      vault.r2Accounts.set('r2-primary', {
        id: 'r2-primary',
        label: envR2Bucket || 'Cloudflare R2 Primary',
        accountId: envR2AccId,
        accessKeyId: envR2KeyId,
        secretAccessKey: envR2Secret,
        bucketName: envR2Bucket,
        publicUrl: (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, ''),
        enabled: true,
        connected: false,
        usedBytes: 0,
        limitBytes: TEN_GB,
        objectCount: 0,
        lastSyncAt: null,
      });
    }
  }

  return vault;
}

export function sanitizeDriveSummary(acc: DriveAccountRecord): StorageAccountPublicSummary {
  return {
    id: acc.id,
    gmail: acc.gmail,
    clientId: acc.clientId,
    folderId: acc.folderId,
    folderInput: acc.folderInput,
    isPreset: acc.isPreset,
    enabled: acc.enabled !== false,
    connected: acc.connected && !!acc.refreshToken,
    hasClientSecret: !!acc.clientSecret,
    hasRefreshToken: !!acc.refreshToken,
    usedBytes: acc.usedBytes,
    limitBytes: acc.limitBytes || FIFTEEN_GB,
    lastQuotaSyncAt: acc.lastQuotaSyncAt,
    lastError: acc.lastError,
  };
}

export function sanitizeR2Summary(r2: R2AccountRecord): R2PublicSummary {
  return {
    id: r2.id,
    label: r2.label || r2.bucketName || 'Cloudflare R2',
    accountId: r2.accountId,
    bucketName: r2.bucketName,
    publicUrl: r2.publicUrl,
    enabled: r2.enabled !== false,
    connected: r2.connected,
    hasCredentials: !!(r2.accountId && r2.accessKeyId && r2.secretAccessKey && r2.bucketName),
    usedBytes: r2.usedBytes,
    limitBytes: r2.limitBytes || TEN_GB,
    objectCount: r2.objectCount,
    lastSyncAt: r2.lastSyncAt,
    lastError: r2.lastError,
  };
}

export function getPrimaryR2Summary(vault: StorageVault): R2PublicSummary {
  const first = vault.r2Accounts.get('r2-primary') || Array.from(vault.r2Accounts.values())[0];
  return sanitizeR2Summary(first || createEmptyR2Record());
}

export async function verifyFirebaseAdminBearer(authHeader: string | undefined): Promise<{ ok: boolean; email?: string; reason?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, reason: 'Missing Bearer token' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length < 20) {
    return { ok: false, reason: 'Invalid Bearer token' };
  }

  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cache = getTokenCache();
  const cached = cache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, email: cached.email };
  }

  const apiKey = getFirebaseApiKey();
  if (!apiKey) {
    return { ok: false, reason: 'Firebase API key unavailable on server' };
  }

  try {
    const resp = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!resp.ok) {
      return { ok: false, reason: 'Firebase token rejected' };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || user.disabled || !user.emailVerified || user.email !== ADMIN_EMAIL) {
      return { ok: false, reason: 'Verified admin account required' };
    }

    if (cache.size > 200) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(tokenHash, {
      email: user.email,
      expiresAt: Date.now() + 55_000,
    });
    return { ok: true, email: user.email };
  } catch {
    return { ok: false, reason: 'Token verification request failed' };
  }
}

export function getAppBaseUrl(req: IncomingMessage): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(protoHeader)
    ? protoHeader[0]
    : (protoHeader || 'https').split(',')[0].trim();
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader.split(',')[0].trim();
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function isSameAppOrigin(req: IncomingMessage): boolean {
  const originHeader = req.headers.origin;
  if (!originHeader) return true;
  try {
    const reqOrigin = new URL(originHeader).origin;
    const baseOrigin = new URL(getAppBaseUrl(req)).origin;
    if (reqOrigin === baseOrigin) return true;
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
    if (hostHeader) {
      const h = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader.split(',')[0].trim();
      if (reqOrigin === `https://${h}` || reqOrigin === `http://${h}`) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function createOAuthAuthorizationUrl(
  candidateAccount: DriveAccountRecord,
  req: IncomingMessage
): { authUrl: string; redirectUri: string; nonce: string } {
  const baseUrl = getAppBaseUrl(req);
  const redirectUri = `${baseUrl}/auth/callback`;
  const stateId = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const nonceHash = crypto.createHash('sha256').update(nonce).digest('hex');

  const states = getPendingStates();
  const now = Date.now();
  for (const [k, v] of states.entries()) {
    if (v.expiresAt < now) states.delete(k);
  }
  if (states.size >= 500) {
    const oldest = states.keys().next().value;
    if (oldest) states.delete(oldest);
  }
  states.set(stateId, {
    nonceHash,
    accountId: candidateAccount.id,
    candidateAccount,
    origin: baseUrl,
    redirectUri,
    expiresAt: now + 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: candidateAccount.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DRIVE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state: stateId,
  });
  if (candidateAccount.gmail) {
    params.set('login_hint', candidateAccount.gmail);
  }

  return {
    authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    redirectUri,
    nonce,
  };
}

export function consumeOAuthState(stateId: string, nonceCookie: string | undefined): PendingOAuthState | null {
  if (!stateId || !nonceCookie) return null;
  const states = getPendingStates();
  const pending = states.get(stateId);
  if (!pending) return null;
  states.delete(stateId);
  if (pending.expiresAt < Date.now()) return null;

  const incomingHash = crypto.createHash('sha256').update(nonceCookie).digest('hex');
  const a = Buffer.from(pending.nonceHash, 'utf8');
  const b = Buffer.from(incomingHash, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return pending;
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderOAuthCallbackHtml(options: {
  ok: boolean;
  accountId?: string;
  targetOrigin: string;
  title: string;
  message: string;
}): string {
  const payload = options.ok
    ? { type: 'OAUTH_AUTH_SUCCESS', accountId: options.accountId || '' }
    : { type: 'OAUTH_AUTH_ERROR', error: options.message };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOriginJson = JSON.stringify(options.targetOrigin || '*').replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #07111a; color: #f1f5f9; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
    .card { max-width: 440px; width: 100%; background: #0c1a26; border: 1px solid rgba(245, 158, 11, 0.35); border-radius: 18px; padding: 24px; }
    h1 { font-size: 18px; margin: 0 0 8px; color: ${options.ok ? '#34d399' : '#fb7185'}; }
    p { font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0 0 16px; }
    button { background: #f59e0b; color: #07111a; border: 0; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(options.title)}</h1>
    <p>${escapeHtml(options.message)}</p>
    <button type="button" onclick="window.close()">Close Window</button>
  </div>
  <script>
    (function () {
      var payload = ${safeJson};
      var targetOrigin = ${safeOriginJson};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, targetOrigin);
        }
      } catch (e) {}
      setTimeout(function () {
        try { window.close(); } catch (e) {}
      }, 650);
    })();
  </script>
</body>
</html>`;
}

export async function verifyDriveFolderAccess(account: DriveAccountRecord, token: string): Promise<void> {
  if (!account.folderId) return;
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(account.folderId)}?fields=id,name,mimeType,trashed,capabilities(canAddChildren)&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive Folder অ্যাক্সেস নেই বা ID ভুল (${res.status}): ${errText.slice(0, 140)}`);
  }
  const meta = (await res.json()) as {
    id?: string;
    mimeType?: string;
    trashed?: boolean;
    capabilities?: { canAddChildren?: boolean };
  };
  if (meta.trashed) {
    throw new Error('নির্বাচিত Google Drive ফোল্ডারটি Trash-এ আছে।');
  }
  if (meta.mimeType !== 'application/vnd.google-apps.folder') {
    throw new Error('প্রদত্ত Folder ID-টি কোনো বৈধ Google Drive ফোল্ডার নয়।');
  }
  if (meta.capabilities?.canAddChildren === false) {
    throw new Error('এই Google Drive ফোল্ডারে ফাইল আপলোড করার (write/editor) অনুমতি নেই।');
  }
}

export async function exchangeDriveAuthCode(
  account: DriveAccountRecord,
  code: string,
  redirectUri: string
): Promise<void> {
  if (!account.clientId || !account.clientSecret) {
    throw new Error('OAuth Client ID এবং Client Secret সঠিকভাবে দিতে হবে।');
  }

  const body = new URLSearchParams({
    code,
    client_id: account.clientId,
    client_secret: account.clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'OAuth টোকেন যাচাই ব্যর্থ হয়েছে');
  }

  account.accessToken = tokenData.access_token;
  account.accessTokenExpiresAt = Date.now() + (Number(tokenData.expires_in || 3500) - 90) * 1000;
  if (tokenData.refresh_token) {
    account.refreshToken = tokenData.refresh_token;
  }
  if (!account.refreshToken) {
    throw new Error('Google থেকে Refresh Token পাওয়া যায়নি; অনুগ্রহ করে Consent স্ক্রিনে পুনরায় Allow করুন।');
  }
  account.connected = true;
  account.lastError = undefined;

  await refreshDriveQuota(account);
  await verifyDriveFolderAccess(account, account.accessToken);
}

export async function verifyAndSaveDriveByRefreshToken(account: DriveAccountRecord): Promise<void> {
  if (!account.gmail || !account.clientId || !account.clientSecret || !account.refreshToken) {
    throw new Error('Gmail, Client ID, Client Secret এবং Refresh Token সবগুলো ফিল্ড পূরণ করা জরুরি।');
  }
  const token = await ensureDriveAccessToken(account);
  await refreshDriveQuota(account);
  await verifyDriveFolderAccess(account, token);
  account.connected = true;
  account.lastError = undefined;
}

export async function ensureDriveAccessToken(account: DriveAccountRecord): Promise<string> {
  if (account.accessToken && account.accessTokenExpiresAt > Date.now()) {
    return account.accessToken;
  }
  if (!account.refreshToken || !account.clientId || !account.clientSecret) {
    throw new Error(`Google Drive অ্যাকাউন্ট (${account.gmail}) কানেক্ট করা নেই বা ক্রেডেন্সিয়াল অসম্পূর্ণ।`);
  }

  const body = new URLSearchParams({
    client_id: account.clientId,
    client_secret: account.clientSecret,
    refresh_token: account.refreshToken,
    grant_type: 'refresh_token',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token) {
    account.lastError = data.error_description || data.error || 'Refresh token invalid or expired';
    if (data.error === 'invalid_grant' || data.error === 'invalid_client') {
      account.connected = false;
    }
    throw new Error(account.lastError);
  }

  account.accessToken = data.access_token;
  account.accessTokenExpiresAt = Date.now() + (Number(data.expires_in || 3500) - 90) * 1000;
  account.connected = true;
  account.lastError = undefined;
  return account.accessToken;
}

export async function refreshDriveQuota(account: DriveAccountRecord): Promise<void> {
  const token = await ensureDriveAccessToken(account);
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=storageQuota,user(emailAddress)',
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive কোটা ও পারমিশন চেক ব্যর্থ (${res.status}): ${errText.slice(0, 160)}`);
  }
  const data = (await res.json()) as {
    storageQuota?: { limit?: string; usage?: string; usageInDrive?: string };
    user?: { emailAddress?: string };
  };
  const used = Number(data.storageQuota?.usage || data.storageQuota?.usageInDrive || 0);
  const limit = Number(data.storageQuota?.limit || FIFTEEN_GB);
  account.usedBytes = Number.isFinite(used) ? used : 0;
  account.limitBytes = Number.isFinite(limit) && limit > 0 ? limit : FIFTEEN_GB;
  if (data.user?.emailAddress) {
    account.gmail = data.user.emailAddress;
  }
  account.lastQuotaSyncAt = Date.now();
  account.lastError = undefined;
}

export async function initGoogleDriveResumableSession(params: {
  account: DriveAccountRecord;
  fileName: string;
  mimeType: string;
  totalSize: number;
  folderIdOverride?: string;
}): Promise<string> {
  const { account, fileName, mimeType, totalSize, folderIdOverride } = params;
  const token = await ensureDriveAccessToken(account);
  const targetFolderId = extractDriveFolderId(folderIdOverride || account.folderId);

  const metadata: Record<string, unknown> = { name: fileName };
  if (targetFolderId) {
    metadata.parents = [targetFolderId];
  }

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType || 'application/octet-stream',
        'X-Upload-Content-Length': String(totalSize),
      },
      body: JSON.stringify(metadata),
    }
  );

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Google Drive upload init failed (${initRes.status}): ${errText.slice(0, 220)}`);
  }

  const sessionUri = initRes.headers.get('location');
  if (!sessionUri) {
    throw new Error('Google Drive did not return resumable upload location');
  }
  return sessionUri;
}

export async function finalizeDriveFilePublic(
  account: DriveAccountRecord,
  uploaded: { id: string; name?: string; size?: string; webViewLink?: string },
  fallbackFileName: string,
  fallbackSizeBytes: number
): Promise<{
  fileId: string;
  name: string;
  sizeBytes: number;
  proxyUrl: string;
  drivePublicUrl: string;
  viewUrl: string;
}> {
  const token = await ensureDriveAccessToken(account);
  const permRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(uploaded.id)}/permissions?supportsAllDrives=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    }
  );
  if (!permRes.ok) {
    const permText = await permRes.text();
    throw new Error(`Failed to make Drive file public: ${permText.slice(0, 180)}`);
  }

  try {
    await refreshDriveQuota(account);
  } catch {
    account.usedBytes = (account.usedBytes || 0) + fallbackSizeBytes;
    account.lastQuotaSyncAt = Date.now();
  }

  return {
    fileId: uploaded.id,
    name: uploaded.name || fallbackFileName,
    sizeBytes: Number(uploaded.size || fallbackSizeBytes),
    proxyUrl: `/api/media/gdrive/${encodeURIComponent(account.id)}/${encodeURIComponent(uploaded.id)}`,
    drivePublicUrl: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(uploaded.id)}`,
    viewUrl: uploaded.webViewLink || `https://drive.google.com/file/d/${encodeURIComponent(uploaded.id)}/view`,
  };
}

export async function uploadDriveChunkToSession(params: {
  account: DriveAccountRecord;
  session: DriveChunkSession;
  chunkBuffer: Buffer;
  startByte: number;
  endByte: number;
}): Promise<
  | { done: false }
  | ({
      done: true;
    } & Awaited<ReturnType<typeof finalizeDriveFilePublic>>)
> {
  const { account, session, chunkBuffer, startByte, endByte } = params;
  const resp = await fetch(session.sessionUri, {
    method: 'PUT',
    headers: {
      'Content-Type': session.mimeType || 'application/octet-stream',
      'Content-Length': String(chunkBuffer.byteLength),
      'Content-Range': `bytes ${startByte}-${endByte}/${session.totalSize}`,
    },
    body: new Uint8Array(chunkBuffer),
  });

  if (resp.status === 308) {
    return { done: false };
  }
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Google Drive chunk upload failed (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const uploaded = (await resp.json()) as {
    id: string;
    name?: string;
    size?: string;
    webViewLink?: string;
  };
  const result = await finalizeDriveFilePublic(account, uploaded, session.fileName, session.totalSize);
  return { done: true, ...result };
}

export async function uploadBufferToGoogleDrive(params: {
  account: DriveAccountRecord;
  fileBuffer: Buffer;
  fileName: string;
  mimeType: string;
  folderIdOverride?: string;
}): Promise<{
  fileId: string;
  name: string;
  sizeBytes: number;
  proxyUrl: string;
  drivePublicUrl: string;
  viewUrl: string;
}> {
  const { account, fileBuffer, fileName, mimeType, folderIdOverride } = params;
  const sessionUri = await initGoogleDriveResumableSession({
    account,
    fileName,
    mimeType,
    totalSize: fileBuffer.byteLength,
    folderIdOverride,
  });

  const uploadRes = await fetch(sessionUri, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType || 'application/octet-stream',
      'Content-Length': String(fileBuffer.byteLength),
    },
    body: new Uint8Array(fileBuffer),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Google Drive file upload failed (${uploadRes.status}): ${errText.slice(0, 220)}`);
  }

  const uploaded = (await uploadRes.json()) as {
    id: string;
    name: string;
    size?: string;
    webViewLink?: string;
  };

  return finalizeDriveFilePublic(account, uploaded, fileName, fileBuffer.byteLength);
}

// ============================================================
// Cloudflare R2 AWS Signature v4 Helpers (S3-Compatible API)
// ============================================================

function sha256Hex(data: Buffer | Uint8Array | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function encodeR2Path(rawPath: string): string {
  return rawPath
    .split('/')
    .map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join('/');
}

export function validateR2ConfigFields(accountId: string, bucketName: string): { valid: boolean; reason?: string } {
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(accountId)) {
    return { valid: false, reason: 'Cloudflare Account ID ফরম্যাট সঠিক নয় (অন্তত ৮–৬৪ অক্ষর)' };
  }
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucketName)) {
    return { valid: false, reason: 'R2 Bucket Name ফরম্যাট সঠিক নয় (ছোট হাতের অক্ষর ও হাইফেন)' };
  }
  return { valid: true };
}

function signR2Request(params: {
  method: 'GET' | 'PUT' | 'HEAD' | 'POST' | 'DELETE';
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  objectKey?: string;
  queryParams?: Record<string, string>;
  payloadHash: string;
  extraHeaders?: Record<string, string>;
}): { url: string; headers: Record<string, string> } {
  const host = `${params.accountId}.r2.cloudflarestorage.com`;
  const pathPart = params.objectKey
    ? `/${params.bucketName}/${encodeR2Path(params.objectKey.replace(/^\/+/, ''))}`
    : `/${params.bucketName}`;

  const qEntries = Object.entries(params.queryParams || {}).sort(([a], [b]) => a.localeCompare(b));
  const canonicalQuery = qEntries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  const headerMap: Record<string, string> = {
    host,
    'x-amz-content-sha256': params.payloadHash,
    'x-amz-date': amzDate,
  };
  if (params.extraHeaders) {
    for (const [k, v] of Object.entries(params.extraHeaders)) {
      headerMap[k.toLowerCase()] = v.trim();
    }
  }

  const sortedHeaderKeys = Object.keys(headerMap).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${headerMap[k]}\n`).join('');
  const signedHeaders = sortedHeaderKeys.join(';');

  const canonicalRequest = [
    params.method,
    pathPart,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, 'auto');
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const url = `https://${host}${pathPart}${canonicalQuery ? `?${canonicalQuery}` : ''}`;

  const reqHeaders: Record<string, string> = {
    Authorization: authorization,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': params.payloadHash,
  };
  if (params.extraHeaders) {
    for (const [k, v] of Object.entries(params.extraHeaders)) {
      reqHeaders[k] = v;
    }
  }

  return { url, headers: reqHeaders };
}

export async function verifyAndSyncR2Usage(r2: R2AccountRecord, verifyWritePermission = false): Promise<void> {
  const check = validateR2ConfigFields(r2.accountId, r2.bucketName);
  if (!check.valid) {
    throw new Error(check.reason || 'অকার্যকর Cloudflare R2 সেটিংস');
  }
  if (!r2.accessKeyId || !r2.secretAccessKey) {
    throw new Error('R2 Access Key ID এবং Secret Access Key উভয়ই দিতে হবে');
  }

  let totalBytes = 0;
  let totalCount = 0;
  let continuationToken = '';

  for (let page = 0; page < 10; page++) {
    const queryParams: Record<string, string> = {
      'list-type': '2',
      'max-keys': '1000',
    };
    if (continuationToken) {
      queryParams['continuation-token'] = continuationToken;
    }

    const signed = signR2Request({
      method: 'GET',
      accountId: r2.accountId,
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
      bucketName: r2.bucketName,
      queryParams,
      payloadHash: sha256Hex(''),
    });

    const resp = await fetch(signed.url, { headers: signed.headers });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`R2 কানেকশন বা বাকেট যাচাই ব্যর্থ (${resp.status}): ${txt.slice(0, 140)}`);
    }
    const xml = await resp.text();
    const sizeMatches = [...xml.matchAll(/<Size>(\d+)<\/Size>/g)];
    for (const m of sizeMatches) {
      totalBytes += Number(m[1] || 0);
      totalCount += 1;
    }
    const truncatedMatch = xml.match(/<IsTruncated>(true|false)<\/IsTruncated>/i);
    const nextTokenMatch = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/);
    if (truncatedMatch?.[1]?.toLowerCase() === 'true' && nextTokenMatch?.[1]) {
      continuationToken = nextTokenMatch[1];
    } else {
      break;
    }
  }

  if (verifyWritePermission) {
    const probeKey = `.hadi-verify-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.txt`;
    const probeBuf = Buffer.from('ok', 'utf8');
    const putSigned = signR2Request({
      method: 'PUT',
      accountId: r2.accountId,
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
      bucketName: r2.bucketName,
      objectKey: probeKey,
      payloadHash: sha256Hex(probeBuf),
      extraHeaders: { 'Content-Type': 'text/plain' },
    });
    const putResp = await fetch(putSigned.url, {
      method: 'PUT',
      headers: { ...putSigned.headers, 'Content-Length': String(probeBuf.byteLength) },
      body: new Uint8Array(probeBuf),
    });
    if (!putResp.ok) {
      const errTxt = await putResp.text();
      throw new Error(`R2 বাকেটে আপলোড (Write) পারমিশন নেই (${putResp.status}): ${errTxt.slice(0, 140)}`);
    }

    // Clean up probe file cleanly
    const delSigned = signR2Request({
      method: 'DELETE',
      accountId: r2.accountId,
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
      bucketName: r2.bucketName,
      objectKey: probeKey,
      payloadHash: sha256Hex(''),
    });
    await fetch(delSigned.url, { method: 'DELETE', headers: delSigned.headers }).catch(() => {});
  }

  r2.connected = true;
  r2.usedBytes = totalBytes;
  r2.objectCount = totalCount;
  r2.limitBytes = r2.limitBytes > 0 ? r2.limitBytes : TEN_GB;
  r2.lastSyncAt = Date.now();
  r2.lastError = undefined;
}

export function buildR2AccessibleUrls(r2: R2AccountRecord, key: string): { url: string; proxyUrl: string } {
  const encodedPath = encodeR2Path(key);
  const proxyUrl =
    r2.id && r2.id !== 'r2-primary'
      ? `/api/media/r2-bucket/${encodeURIComponent(r2.id)}/${encodedPath}`
      : `/api/media/r2/${encodedPath}`;
  const publicUrlClean = (r2.publicUrl || '').trim().replace(/\/+$/, '');
  const url = publicUrlClean && /^https?:\/\//i.test(publicUrlClean) ? `${publicUrlClean}/${encodedPath}` : proxyUrl;
  return { url, proxyUrl };
}

export async function initR2MultipartUpload(params: {
  r2: R2AccountRecord;
  key: string;
  mimeType: string;
}): Promise<string> {
  const { r2, key, mimeType } = params;
  const signed = signR2Request({
    method: 'POST',
    accountId: r2.accountId,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    bucketName: r2.bucketName,
    objectKey: key,
    queryParams: { uploads: '' },
    payloadHash: sha256Hex(''),
    extraHeaders: { 'Content-Type': mimeType || 'application/octet-stream' },
  });
  const resp = await fetch(signed.url, { method: 'POST', headers: signed.headers });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`R2 multipart init failed (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const xml = await resp.text();
  const match = xml.match(/<UploadId>([^<]+)<\/UploadId>/);
  if (!match?.[1]) {
    throw new Error('R2 did not return multipart UploadId');
  }
  return match[1];
}

export async function uploadR2MultipartPart(params: {
  r2: R2AccountRecord;
  key: string;
  uploadId: string;
  partNumber: number;
  partBuffer: Buffer;
}): Promise<string> {
  const { r2, key, uploadId, partNumber, partBuffer } = params;
  const signed = signR2Request({
    method: 'PUT',
    accountId: r2.accountId,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    bucketName: r2.bucketName,
    objectKey: key,
    queryParams: { partNumber: String(partNumber), uploadId },
    payloadHash: sha256Hex(partBuffer),
  });
  const resp = await fetch(signed.url, {
    method: 'PUT',
    headers: { ...signed.headers, 'Content-Length': String(partBuffer.byteLength) },
    body: new Uint8Array(partBuffer),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`R2 multipart part ${partNumber} failed (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const etag = resp.headers.get('etag') || resp.headers.get('ETag') || '';
  if (!etag) {
    throw new Error(`R2 part ${partNumber} missing ETag`);
  }
  return etag;
}

export async function completeR2MultipartUpload(params: {
  r2: R2AccountRecord;
  key: string;
  uploadId: string;
  parts: Array<{ partNumber: number; etag: string }>;
  totalBytes: number;
}): Promise<{ key: string; sizeBytes: number; url: string; proxyUrl: string }> {
  const { r2, key, uploadId, parts, totalBytes } = params;
  const sorted = [...parts].sort((a, b) => a.partNumber - b.partNumber);
  const xmlBody = `<CompleteMultipartUpload>${sorted
    .map((p) => `<Part><PartNumber>${p.partNumber}</PartNumber><ETag>${escapeXml(p.etag)}</ETag></Part>`)
    .join('')}</CompleteMultipartUpload>`;
  const payloadHash = sha256Hex(xmlBody);
  const signed = signR2Request({
    method: 'POST',
    accountId: r2.accountId,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    bucketName: r2.bucketName,
    objectKey: key,
    queryParams: { uploadId },
    payloadHash,
    extraHeaders: { 'Content-Type': 'application/xml' },
  });
  const resp = await fetch(signed.url, {
    method: 'POST',
    headers: { ...signed.headers, 'Content-Length': String(Buffer.byteLength(xmlBody, 'utf8')) },
    body: xmlBody,
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`R2 multipart complete failed (${resp.status}): ${errText.slice(0, 180)}`);
  }

  r2.usedBytes = (r2.usedBytes || 0) + totalBytes;
  r2.objectCount = (r2.objectCount || 0) + 1;
  r2.lastSyncAt = Date.now();
  const { url, proxyUrl } = buildR2AccessibleUrls(r2, key);
  return { key, sizeBytes: totalBytes, url, proxyUrl };
}

export async function uploadBufferToR2(params: {
  r2: R2AccountRecord;
  fileBuffer: Buffer;
  key: string;
  mimeType: string;
}): Promise<{
  key: string;
  sizeBytes: number;
  url: string;
  proxyUrl: string;
}> {
  const { r2, fileBuffer, key, mimeType } = params;
  if (!r2.connected || !r2.accountId || !r2.accessKeyId || !r2.secretAccessKey || !r2.bucketName) {
    throw new Error('Cloudflare R2 is not connected.');
  }
  const check = validateR2ConfigFields(r2.accountId, r2.bucketName);
  if (!check.valid) throw new Error(check.reason || 'Invalid R2 settings');

  const payloadHash = sha256Hex(fileBuffer);
  const signed = signR2Request({
    method: 'PUT',
    accountId: r2.accountId,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    bucketName: r2.bucketName,
    objectKey: key,
    payloadHash,
    extraHeaders: {
      'Content-Type': mimeType || 'application/octet-stream',
    },
  });

  const resp = await fetch(signed.url, {
    method: 'PUT',
    headers: {
      ...signed.headers,
      'Content-Length': String(fileBuffer.byteLength),
    },
    body: new Uint8Array(fileBuffer),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Cloudflare R2 upload failed (${resp.status}): ${errText.slice(0, 200)}`);
  }

  r2.usedBytes = (r2.usedBytes || 0) + fileBuffer.byteLength;
  r2.objectCount = (r2.objectCount || 0) + 1;
  r2.lastSyncAt = Date.now();

  const { url, proxyUrl } = buildR2AccessibleUrls(r2, key);

  return {
    key,
    sizeBytes: fileBuffer.byteLength,
    url,
    proxyUrl,
  };
}

export async function fetchR2ObjectResponse(r2: R2AccountRecord, objectKey: string, rangeHeader?: string): Promise<Response> {
  const check = validateR2ConfigFields(r2.accountId, r2.bucketName);
  if (!check.valid) {
    throw new Error(check.reason || 'Invalid R2 configuration');
  }
  const extraHeaders: Record<string, string> = {};
  if (rangeHeader) {
    extraHeaders.range = rangeHeader;
  }
  const signed = signR2Request({
    method: 'GET',
    accountId: r2.accountId,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    bucketName: r2.bucketName,
    objectKey,
    payloadHash: sha256Hex(''),
    extraHeaders,
  });

  return fetch(signed.url, { headers: signed.headers });
}

export function broadcastRealtimeEvent(reason: string): void {
  const clients = getSseClients();
  if (clients.size === 0) return;
  const payload = `event: sync\ndata: ${JSON.stringify({ type: 'SYNC_NOW', reason, ts: Date.now() })}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}
