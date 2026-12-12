import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'node:url';
import {
  broadcastRealtimeEvent,
  consumeOAuthState,
  createEmptyR2Record,
  createOAuthAuthorizationUrl,
  ensureDriveAccessToken,
  exchangeDriveAuthCode,
  extractDriveFolderId,
  fetchR2ObjectResponse,
  getAppBaseUrl,
  getDriveChunkSessions,
  getPrimaryR2Summary,
  getR2MultipartSessions,
  getSseClients,
  getVault,
  initGoogleDriveResumableSession,
  initR2MultipartUpload,
  isSameAppOrigin,
  isValidSafeId,
  refreshDriveQuota,
  renderOAuthCallbackHtml,
  sanitizeDriveSummary,
  sanitizeR2Summary,
  uploadBufferToGoogleDrive,
  uploadBufferToR2,
  uploadDriveChunkToSession,
  uploadR2MultipartPart,
  completeR2MultipartUpload,
  verifyAndSaveDriveByRefreshToken,
  verifyAndSyncR2Usage,
  verifyFirebaseAdminBearer,
  type DriveAccountRecord,
  type R2AccountRecord,
} from './server/storageBackend.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const TEN_GB = 10 * 1024 * 1024 * 1024;
const FIFTEEN_GB = 15 * 1024 * 1024 * 1024;

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.method !== 'GET' && !isSameAppOrigin(req)) {
    res.status(403).json({ error: 'Cross-origin mutation blocked' });
    return;
  }
  const authResult = await verifyFirebaseAdminBearer(req.headers.authorization);
  if (!authResult.ok) {
    res.status(401).json({ error: authResult.reason || 'Admin authorization required' });
    return;
  }
  next();
}

function safeFileName(raw: string): string {
  const decoded = (() => {
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  })();
  return (decoded || 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

function listR2Summaries() {
  const vault = getVault();
  return Array.from(vault.r2Accounts.values()).map(sanitizeR2Summary);
}

function resolveR2Target(requestedId?: string): { record?: R2AccountRecord; error?: string } {
  const vault = getVault();
  const cleanId = (requestedId || '').trim();
  const record = cleanId
    ? vault.r2Accounts.get(cleanId)
    : vault.r2Accounts.get('r2-primary') || Array.from(vault.r2Accounts.values()).find((r) => r.connected && r.enabled) || Array.from(vault.r2Accounts.values())[0];

  if (!record || !record.connected) {
    return { error: 'নির্বাচিত Cloudflare R2 স্টোরেজটি কানেক্ট করা নেই।' };
  }
  if (record.enabled === false) {
    return { error: `"${record.label || record.bucketName}" স্টোরেজটি বর্তমানে OFF করা আছে — আপলোড করতে আগে ON করুন।` };
  }
  return { record };
}

async function pipeWebResponse(upstream: globalThis.Response, res: Response, fallbackContentType = 'application/octet-stream'): Promise<void> {
  res.status(upstream.status);
  const passHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified'];
  for (const h of passHeaders) {
    const val = upstream.headers.get(h);
    if (val) res.setHeader(h, val);
  }
  if (!upstream.headers.get('content-type')) {
    res.setHeader('Content-Type', fallbackContentType);
  }
  if (!upstream.headers.get('accept-ranges')) {
    res.setHeader('Accept-Ranges', 'bytes');
  }
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  if (!upstream.body) {
    res.end();
    return;
  }
  const nodeStream = Readable.fromWeb(upstream.body as unknown as NodeWebReadableStream);
  nodeStream.on('error', () => {
    if (!res.headersSent) res.status(502);
    res.end();
  });
  nodeStream.pipe(res);
}

async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cookieParser());

  const jsonParser = express.json({ limit: '2mb' });
  const rawUploadParser = express.raw({ limit: '150mb', type: '*/*' });

  // ============================================================
  // 1. Real-Time SSE Channel (All Public Devices)
  // ============================================================
  app.get('/api/realtime/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
    const clients = getSseClients();
    clients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        clients.delete(res);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      clients.delete(res);
    });
  });

  app.post('/api/realtime/notify', jsonParser, requireAdmin, (req: Request, res: Response) => {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.slice(0, 80) : 'admin_update';
    broadcastRealtimeEvent(reason);
    res.json({ ok: true, listeners: getSseClients().size });
  });

  // ============================================================
  // 2. Google Drive OAuth Callback (Only Commits Verified Accounts)
  // ============================================================
  const handleOAuthCallback = async (req: Request, res: Response) => {
    const baseUrl = getAppBaseUrl(req);
    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const nonceCookie = typeof req.cookies?.oauth_state_nonce === 'string' ? req.cookies.oauth_state_nonce : '';

    res.clearCookie('oauth_state_nonce', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
    });

    if (errorParam) {
      res.status(200).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          targetOrigin: baseUrl,
          title: 'অ্যাড হয় নাই, সমস্যা আছে',
          message: `Google অনুমোদন বাতিল করা হয়েছে (${errorParam})।`,
        })
      );
      return;
    }

    if (!code || !state) {
      res.status(400).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          targetOrigin: baseUrl,
          title: 'অ্যাড হয় নাই, সমস্যা আছে',
          message: 'OAuth authorization code বা state পাওয়া যায়নি।',
        })
      );
      return;
    }

    const pending = consumeOAuthState(state, nonceCookie);
    if (!pending) {
      res.status(403).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          targetOrigin: baseUrl,
          title: 'অ্যাড হয় নাই, সমস্যা আছে',
          message: 'OAuth সেশন মেয়াদোত্তীর্ণ বা নিরাপত্তা যাচাই ব্যর্থ হয়েছে। আবার Approve & Connect দিন।',
        })
      );
      return;
    }

    const vault = getVault();
    const candidate: DriveAccountRecord = { ...pending.candidateAccount };

    try {
      await exchangeDriveAuthCode(candidate, code, pending.redirectUri);
      vault.driveAccounts.set(candidate.id, candidate);
      res.status(200).type('html').send(
        renderOAuthCallbackHtml({
          ok: true,
          accountId: candidate.id,
          targetOrigin: pending.origin,
          title: 'সঠিকভাবে অ্যাড হয়েছে!',
          message: `${candidate.gmail} সফলভাবে যাচাই ও কানেক্ট হয়েছে।`,
        })
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'OAuth token exchange failed';
      res.status(200).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          targetOrigin: pending.origin,
          title: 'অ্যাড হয় নাই, সমস্যা আছে',
          message: msg,
        })
      );
    }
  };

  app.get(['/auth/callback', '/auth/callback/'], (req, res) => {
    void handleOAuthCallback(req, res);
  });

  // ============================================================
  // 3. Admin Storage Management APIs (Strict Firebase Admin Auth)
  // ============================================================
  app.get('/api/storage/accounts', requireAdmin, (req: Request, res: Response) => {
    const vault = getVault();
    const accounts = Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary);
    const r2Accounts = listR2Summaries();
    const redirectUri = `${getAppBaseUrl(req)}/auth/callback`;
    res.json({
      driveAccounts: accounts,
      r2: getPrimaryR2Summary(vault),
      r2Accounts,
      redirectUri,
    });
  });

  app.post('/api/storage/hydrate', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const vault = getVault();
    const items = Array.isArray(req.body?.records) ? req.body.records : [];

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const kind = rawItem.kind;
      const payload = rawItem.payload && typeof rawItem.payload === 'object' ? rawItem.payload : null;
      if (!payload) continue;

      if (kind === 'gdrive' && typeof payload.id === 'string' && isValidSafeId(payload.id)) {
        const existing = vault.driveAccounts.get(payload.id);
        const folderId = extractDriveFolderId(String(payload.folderId || payload.folderInput || existing?.folderId || ''));
        const nextRecord: DriveAccountRecord = {
          id: payload.id,
          gmail: String(payload.gmail || existing?.gmail || '').trim(),
          clientId: String(payload.clientId || existing?.clientId || '').trim(),
          clientSecret: String(payload.clientSecret || '').trim() || existing?.clientSecret || '',
          folderId,
          folderInput: String(payload.folderInput || folderId || existing?.folderInput || '').trim(),
          isPreset: Boolean(existing?.isPreset || payload.isPreset),
          enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : existing?.enabled !== false,
          refreshToken: String(payload.refreshToken || '').trim() || existing?.refreshToken || '',
          accessToken: existing?.accessToken || '',
          accessTokenExpiresAt: existing?.accessTokenExpiresAt || 0,
          connected: Boolean(payload.refreshToken || existing?.refreshToken),
          usedBytes: Number(payload.usedBytes ?? existing?.usedBytes ?? 0),
          limitBytes: Number(payload.limitBytes ?? existing?.limitBytes ?? FIFTEEN_GB) || FIFTEEN_GB,
          lastQuotaSyncAt: Number(payload.lastQuotaSyncAt ?? existing?.lastQuotaSyncAt ?? 0) || null,
        };
        vault.driveAccounts.set(nextRecord.id, nextRecord);
      } else if (kind === 'r2') {
        const rawId = String(payload.id || rawItem.id || 'r2-primary').trim();
        const targetId = isValidSafeId(rawId) ? rawId : 'r2-primary';
        const existingR2 = vault.r2Accounts.get(targetId);
        const accId = String(payload.accountId || existingR2?.accountId || '').trim();
        const keyId = String(payload.accessKeyId || existingR2?.accessKeyId || '').trim();
        const secret = String(payload.secretAccessKey || '').trim() || existingR2?.secretAccessKey || '';
        const bucket = String(payload.bucketName || existingR2?.bucketName || '').trim();
        if (!accId || !keyId || !secret || !bucket) continue;

        const nextR2: R2AccountRecord = {
          id: targetId,
          label: String(payload.label || existingR2?.label || bucket || 'Cloudflare R2').trim(),
          accountId: accId,
          accessKeyId: keyId,
          secretAccessKey: secret,
          bucketName: bucket,
          publicUrl: String(payload.publicUrl || existingR2?.publicUrl || '').trim().replace(/\/+$/, ''),
          enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : existingR2?.enabled !== false,
          connected: Boolean(payload.connected ?? existingR2?.connected ?? true),
          usedBytes: Number(payload.usedBytes ?? existingR2?.usedBytes ?? 0),
          limitBytes: Number(payload.limitBytes ?? existingR2?.limitBytes ?? TEN_GB) || TEN_GB,
          objectCount: Number(payload.objectCount ?? existingR2?.objectCount ?? 0),
          lastSyncAt: Number(payload.lastSyncAt ?? existingR2?.lastSyncAt ?? 0) || null,
        };
        vault.r2Accounts.set(targetId, nextR2);
      }
    }

    // Refresh connected Drive and R2 quotas best-effort
    await Promise.allSettled([
      ...Array.from(vault.driveAccounts.values())
        .filter((acc) => acc.connected && acc.refreshToken && acc.clientSecret)
        .map((acc) => refreshDriveQuota(acc)),
      ...Array.from(vault.r2Accounts.values())
        .filter((r2) => r2.connected && r2.secretAccessKey)
        .map((r2) => verifyAndSyncR2Usage(r2, false)),
    ]);

    res.json({
      driveAccounts: Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary),
      r2: getPrimaryR2Summary(vault),
      r2Accounts: listR2Summaries(),
      redirectUri: `${getAppBaseUrl(req)}/auth/callback`,
    });
  });

  app.get('/api/storage/export-record/:accountId', requireAdmin, (req: Request, res: Response) => {
    const accountId = String(req.params.accountId || '');
    const vault = getVault();
    if (accountId === 'r2-primary' || accountId.startsWith('r2-')) {
      const r2 = vault.r2Accounts.get(accountId);
      if (!r2) {
        res.status(404).json({ error: 'R2 storage record not found' });
        return;
      }
      res.json({
        id: r2.id,
        kind: 'r2',
        payload: r2,
      });
      return;
    }
    if (!isValidSafeId(accountId)) {
      res.status(400).json({ error: 'Invalid account ID' });
      return;
    }
    const acc = vault.driveAccounts.get(accountId);
    if (!acc) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    res.json({
      id: acc.id,
      kind: 'gdrive',
      payload: {
        id: acc.id,
        gmail: acc.gmail,
        clientId: acc.clientId,
        clientSecret: acc.clientSecret,
        folderId: acc.folderId,
        folderInput: acc.folderInput,
        isPreset: acc.isPreset,
        enabled: acc.enabled !== false,
        connected: acc.connected,
        refreshToken: acc.refreshToken,
        usedBytes: acc.usedBytes,
        limitBytes: acc.limitBytes,
        lastQuotaSyncAt: acc.lastQuotaSyncAt,
      },
    });
  });

  // Update an existing Drive slot (presets or already connected drives)
  app.post('/api/storage/gdrive/save', jsonParser, requireAdmin, (req: Request, res: Response) => {
    const vault = getVault();
    const rawId = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : '';
    if (!rawId || !isValidSafeId(rawId)) {
      res.status(400).json({ error: 'নতুন ড্রাইভ যোগ করতে প্রথমে Approve & Connect অথবা Refresh Token যাচাই ব্যবহার করুন।' });
      return;
    }
    const existing = vault.driveAccounts.get(rawId);
    if (!existing) {
      res.status(404).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি; নতুন অ্যাকাউন্ট সরাসরি যাচাই করে অ্যাড করুন।' });
      return;
    }

    const gmail = String(req.body?.gmail || existing.gmail || '').trim();
    const clientId = String(req.body?.clientId || existing.clientId || '').trim();
    const clientSecretInput = String(req.body?.clientSecret || '').trim();
    const folderInput = String(req.body?.folderInput || req.body?.folderId || '').trim();
    const folderId = extractDriveFolderId(folderInput);

    if (!gmail || !clientId) {
      res.status(400).json({ error: 'Gmail address and OAuth Client ID are required' });
      return;
    }

    const nextRecord: DriveAccountRecord = {
      ...existing,
      gmail,
      clientId,
      clientSecret: clientSecretInput || existing.clientSecret,
      folderId,
      folderInput: folderInput || folderId,
    };

    vault.driveAccounts.set(rawId, nextRecord);
    res.json({
      account: sanitizeDriveSummary(nextRecord),
      driveAccounts: Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary),
    });
  });

  // Strict Direct Credential + Refresh Token Validation before Adding/Updating Drive
  app.post('/api/storage/gdrive/verify-add', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const vault = getVault();
    const rawId = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : `gdrive-${Date.now()}`;
    if (!isValidSafeId(rawId)) {
      res.status(400).json({ error: 'অ্যাড হয় নাই, সমস্যা আছে: অবৈধ অ্যাকাউন্ট ID' });
      return;
    }
    const existing = vault.driveAccounts.get(rawId);
    const gmail = String(req.body?.gmail || existing?.gmail || '').trim();
    const clientId = String(req.body?.clientId || existing?.clientId || '').trim();
    const clientSecret = String(req.body?.clientSecret || '').trim() || existing?.clientSecret || '';
    const refreshToken = String(req.body?.refreshToken || '').trim() || existing?.refreshToken || '';
    const folderInput = String(req.body?.folderInput || req.body?.folderId || existing?.folderInput || '').trim();
    const folderId = extractDriveFolderId(folderInput);

    const candidate: DriveAccountRecord = {
      id: rawId,
      gmail,
      clientId,
      clientSecret,
      folderId,
      folderInput: folderInput || folderId,
      isPreset: existing?.isPreset || false,
      enabled: existing ? existing.enabled : true,
      connected: false,
      refreshToken,
      accessToken: '',
      accessTokenExpiresAt: 0,
      usedBytes: existing?.usedBytes || 0,
      limitBytes: existing?.limitBytes || FIFTEEN_GB,
      lastQuotaSyncAt: existing?.lastQuotaSyncAt || null,
    };

    try {
      await verifyAndSaveDriveByRefreshToken(candidate);
      vault.driveAccounts.set(candidate.id, candidate);
      res.json({
        ok: true,
        message: 'সঠিকভাবে অ্যাড হয়েছে',
        account: sanitizeDriveSummary(candidate),
        driveAccounts: Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary),
      });
    } catch (err: unknown) {
      const reason = err instanceof Error ? err.message : 'Google Drive যাচাই ব্যর্থ হয়েছে';
      res.status(400).json({
        ok: false,
        error: `অ্যাড হয় নাই, সমস্যা আছে: ${reason}`,
      });
    }
  });

  app.post('/api/storage/gdrive/:id/toggle', jsonParser, requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidSafeId(id)) {
      res.status(400).json({ error: 'Invalid ID' });
      return;
    }
    const vault = getVault();
    const acc = vault.driveAccounts.get(id);
    if (!acc) {
      res.status(404).json({ error: 'Drive account not found' });
      return;
    }
    acc.enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : !acc.enabled;
    res.json({
      ok: true,
      account: sanitizeDriveSummary(acc),
      driveAccounts: Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary),
    });
  });

  app.delete('/api/storage/gdrive/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!isValidSafeId(id)) {
      res.status(400).json({ error: 'Invalid ID' });
      return;
    }
    const vault = getVault();
    const existing = vault.driveAccounts.get(id);
    if (!existing) {
      res.status(404).json({ error: 'Drive account not found' });
      return;
    }
    if (existing.isPreset) {
      existing.connected = false;
      existing.refreshToken = '';
      existing.accessToken = '';
      existing.accessTokenExpiresAt = 0;
      existing.usedBytes = 0;
      existing.lastQuotaSyncAt = null;
      existing.lastError = undefined;
    } else {
      vault.driveAccounts.delete(id);
    }
    res.json({
      ok: true,
      driveAccounts: Array.from(vault.driveAccounts.values()).map(sanitizeDriveSummary),
    });
  });

  app.post('/api/gdrive/oauth/url', jsonParser, requireAdmin, (req: Request, res: Response) => {
    const vault = getVault();
    const requestedId = String(req.body?.accountId || '').trim();
    const targetId = requestedId && requestedId !== 'new' ? requestedId : `gdrive-${Date.now()}`;
    if (!isValidSafeId(targetId)) {
      res.status(400).json({ error: 'Invalid account ID' });
      return;
    }

    const existing = vault.driveAccounts.get(targetId);
    const gmail = String(req.body?.gmail || existing?.gmail || '').trim();
    const clientId = String(req.body?.clientId || existing?.clientId || '').trim();
    const clientSecret = String(req.body?.clientSecret || '').trim() || existing?.clientSecret || '';
    const folderInput = String(req.body?.folderInput || req.body?.folderId || existing?.folderInput || '').trim();
    const folderId = extractDriveFolderId(folderInput);

    if (!gmail || !clientId || !clientSecret) {
      res.status(400).json({
        error: 'অ্যাড হয় নাই, সমস্যা আছে: Gmail, OAuth Client ID এবং Client Secret সবগুলো দিতে হবে।',
      });
      return;
    }

    // Build an isolated candidate record (only written to vault.driveAccounts if OAuth callback succeeds!)
    const candidate: DriveAccountRecord = {
      id: targetId,
      gmail,
      clientId,
      clientSecret,
      folderId,
      folderInput: folderInput || folderId,
      isPreset: existing?.isPreset || false,
      enabled: existing ? existing.enabled : true,
      connected: existing?.connected || false,
      refreshToken: existing?.refreshToken || '',
      accessToken: '',
      accessTokenExpiresAt: 0,
      usedBytes: existing?.usedBytes || 0,
      limitBytes: existing?.limitBytes || FIFTEEN_GB,
      lastQuotaSyncAt: existing?.lastQuotaSyncAt || null,
    };

    const { authUrl, redirectUri, nonce } = createOAuthAuthorizationUrl(candidate, req);
    res.cookie('oauth_state_nonce', nonce, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 10 * 60 * 1000,
      path: '/',
    });
    res.json({ authUrl, redirectUri, accountId: candidate.id });
  });

  app.post('/api/storage/gdrive/:id/quota', requireAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const vault = getVault();
    const acc = vault.driveAccounts.get(id);
    if (!acc) {
      res.status(404).json({ error: 'Drive account not found' });
      return;
    }
    try {
      await refreshDriveQuota(acc);
      res.json({ account: sanitizeDriveSummary(acc) });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Quota refresh failed' });
    }
  });

  // Google Drive Single-Shot Upload (<= 10 MB)
  app.post('/api/gdrive/upload', requireAdmin, rawUploadParser, async (req: Request, res: Response) => {
    const vault = getVault();
    const accountId = String(req.headers['x-account-id'] || '').trim();
    const rawName = String(req.headers['x-file-name'] || 'file.bin');
    const mimeType = String(req.headers['x-mime-type'] || req.headers['content-type'] || 'application/octet-stream');
    const folderOverride = typeof req.headers['x-folder-id'] === 'string' ? req.headers['x-folder-id'] : undefined;

    if (!isValidSafeId(accountId)) {
      res.status(400).json({ error: 'Valid x-account-id header required' });
      return;
    }
    const account = vault.driveAccounts.get(accountId);
    if (!account || !account.connected || !account.refreshToken) {
      res.status(400).json({ error: 'Selected Google Drive account is not connected' });
      return;
    }
    if (account.enabled === false) {
      res.status(400).json({ error: `"${account.gmail}" বর্তমানে OFF করা আছে — আপলোড করতে আগে ON করুন।` });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
      res.status(400).json({ error: 'Empty upload payload' });
      return;
    }

    try {
      const uploaded = await uploadBufferToGoogleDrive({
        account,
        fileBuffer: req.body,
        fileName: safeFileName(rawName),
        mimeType,
        folderIdOverride: folderOverride,
      });
      broadcastRealtimeEvent('media_uploaded_gdrive');
      res.json({
        ok: true,
        provider: 'gdrive',
        accountId: account.id,
        url: uploaded.proxyUrl,
        drivePublicUrl: uploaded.drivePublicUrl,
        viewUrl: uploaded.viewUrl,
        fileId: uploaded.fileId,
        sizeBytes: uploaded.sizeBytes,
        accountSummary: sanitizeDriveSummary(account),
      });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Google Drive upload failed' });
    }
  });

  // Google Drive Resumable Chunked Upload (Large Videos / Movies)
  app.post('/api/gdrive/upload/init', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const vault = getVault();
    const accountId = String(req.body?.accountId || '').trim();
    const fileName = safeFileName(String(req.body?.fileName || 'video.mp4'));
    const mimeType = String(req.body?.mimeType || 'application/octet-stream').trim();
    const totalSize = Number(req.body?.totalSize || 0);
    const folderOverride = typeof req.body?.folderId === 'string' ? req.body.folderId : undefined;

    if (!isValidSafeId(accountId)) {
      res.status(400).json({ error: 'Valid accountId required' });
      return;
    }
    const account = vault.driveAccounts.get(accountId);
    if (!account || !account.connected || !account.refreshToken) {
      res.status(400).json({ error: 'Selected Google Drive account is not connected' });
      return;
    }
    if (account.enabled === false) {
      res.status(400).json({ error: `"${account.gmail}" বর্তমানে OFF করা আছে — আপলোড করতে আগে ON করুন।` });
      return;
    }
    if (!Number.isFinite(totalSize) || totalSize <= 0) {
      res.status(400).json({ error: 'Valid file totalSize required' });
      return;
    }

    try {
      const sessionUri = await initGoogleDriveResumableSession({
        account,
        fileName,
        mimeType,
        totalSize,
        folderIdOverride: folderOverride,
      });
      const sessions = getDriveChunkSessions();
      const now = Date.now();
      for (const [k, s] of sessions.entries()) {
        if (now - s.createdAt > 2 * 60 * 60 * 1000) sessions.delete(k);
      }
      const sessionId = crypto.randomBytes(16).toString('hex');
      sessions.set(sessionId, {
        id: sessionId,
        accountId: account.id,
        sessionUri,
        fileName,
        mimeType,
        totalSize,
        createdAt: now,
      });
      res.json({ ok: true, sessionId });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to initialize Drive upload' });
    }
  });

  app.put('/api/gdrive/upload/chunk', requireAdmin, rawUploadParser, async (req: Request, res: Response) => {
    const sessionId = String(req.headers['x-session-id'] || '').trim();
    const startByte = Number(req.headers['x-start-byte']);
    const endByte = Number(req.headers['x-end-byte']);

    const sessions = getDriveChunkSessions();
    const session = sessions.get(sessionId);
    if (!session) {
      res.status(404).json({ error: 'Upload session expired or not found' });
      return;
    }
    if (!Number.isFinite(startByte) || !Number.isFinite(endByte) || endByte < startByte) {
      res.status(400).json({ error: 'Invalid byte range headers' });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
      res.status(400).json({ error: 'Empty chunk payload' });
      return;
    }

    const vault = getVault();
    const account = vault.driveAccounts.get(session.accountId);
    if (!account || !account.connected || account.enabled === false) {
      sessions.delete(sessionId);
      res.status(400).json({ error: 'Target Google Drive account is unavailable or OFF' });
      return;
    }

    try {
      const result = await uploadDriveChunkToSession({
        account,
        session,
        chunkBuffer: req.body,
        startByte,
        endByte,
      });
      if (!result.done) {
        res.json({ ok: true, done: false });
        return;
      }
      sessions.delete(sessionId);
      broadcastRealtimeEvent('media_uploaded_gdrive');
      res.json({
        ok: true,
        done: true,
        provider: 'gdrive',
        accountId: account.id,
        url: result.proxyUrl,
        drivePublicUrl: result.drivePublicUrl,
        viewUrl: result.viewUrl,
        fileId: result.fileId,
        sizeBytes: result.sizeBytes,
        accountSummary: sanitizeDriveSummary(account),
      });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Drive chunk upload failed' });
    }
  });

  // ============================================================
  // 4. Multi-Cloudflare R2 Connection, Toggle, Validation & Multipart Upload APIs
  // ============================================================
  app.post('/api/storage/r2/connect', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const vault = getVault();
    const rawId = typeof req.body?.id === 'string' && req.body.id.trim() ? req.body.id.trim() : '';
    const isUpdateExisting = !!rawId && vault.r2Accounts.has(rawId);
    const targetId = rawId
      ? isValidSafeId(rawId)
        ? rawId
        : ''
      : `r2-${Date.now()}`;

    if (!targetId) {
      res.status(400).json({ ok: false, error: 'অ্যাড হয় নাই, সমস্যা আছে: অবৈধ R2 Bucket ID' });
      return;
    }

    const existing = isUpdateExisting ? vault.r2Accounts.get(targetId) : undefined;
    const limitGbNum = Number(req.body?.limitGb);
    const limitBytes =
      Number.isFinite(limitGbNum) && limitGbNum > 0
        ? Math.round(limitGbNum * 1024 * 1024 * 1024)
        : existing?.limitBytes || TEN_GB;

    const candidate: R2AccountRecord = {
      id: targetId,
      label: String(req.body?.label || req.body?.bucketName || existing?.label || 'Cloudflare R2').trim(),
      accountId: String(req.body?.accountId || existing?.accountId || '').trim(),
      accessKeyId: String(req.body?.accessKeyId || existing?.accessKeyId || '').trim(),
      secretAccessKey: String(req.body?.secretAccessKey || '').trim() || existing?.secretAccessKey || '',
      bucketName: String(req.body?.bucketName || existing?.bucketName || '').trim(),
      publicUrl: String(req.body?.publicUrl ?? existing?.publicUrl ?? '').trim().replace(/\/+$/, ''),
      enabled: existing ? existing.enabled : true,
      connected: false,
      usedBytes: existing?.usedBytes || 0,
      limitBytes,
      objectCount: existing?.objectCount || 0,
      lastSyncAt: existing?.lastSyncAt || null,
    };

    try {
      // Strictly validates credentials + bucket list + real PUT/DELETE write test before saving!
      await verifyAndSyncR2Usage(candidate, true);
      vault.r2Accounts.set(targetId, candidate);
      res.json({
        ok: true,
        message: 'সঠিকভাবে অ্যাড হয়েছে',
        r2: sanitizeR2Summary(candidate),
        r2Accounts: listR2Summaries(),
      });
    } catch (err: unknown) {
      const reason = err instanceof Error ? err.message : 'R2 যাচাই ব্যর্থ হয়েছে';
      res.status(400).json({
        ok: false,
        error: `অ্যাড হয় নাই, সমস্যা আছে: ${reason}`,
      });
    }
  });

  app.post('/api/storage/r2/:id/toggle', jsonParser, requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const vault = getVault();
    const r2 = vault.r2Accounts.get(id);
    if (!r2) {
      res.status(404).json({ error: 'R2 storage not found' });
      return;
    }
    r2.enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : !r2.enabled;
    res.json({
      ok: true,
      r2: sanitizeR2Summary(r2),
      r2Accounts: listR2Summaries(),
    });
  });

  app.post('/api/storage/r2/:id/sync', requireAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const vault = getVault();
    const r2 = vault.r2Accounts.get(id);
    if (!r2) {
      res.status(404).json({ error: 'R2 storage not found' });
      return;
    }
    try {
      await verifyAndSyncR2Usage(r2, false);
      res.json({ ok: true, r2: sanitizeR2Summary(r2), r2Accounts: listR2Summaries() });
    } catch (err: unknown) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'R2 sync failed' });
    }
  });

  app.delete('/api/storage/r2/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const vault = getVault();
    vault.r2Accounts.delete(id);
    res.json({
      ok: true,
      r2: getPrimaryR2Summary(vault),
      r2Accounts: listR2Summaries(),
    });
  });

  app.delete('/api/storage/r2', requireAdmin, (_req: Request, res: Response) => {
    const vault = getVault();
    vault.r2Accounts.delete('r2-primary');
    res.json({
      ok: true,
      r2: getPrimaryR2Summary(vault),
      r2Accounts: listR2Summaries(),
    });
  });

  // R2 Single-Shot Upload (<= 10 MB)
  app.post('/api/r2/upload', requireAdmin, rawUploadParser, async (req: Request, res: Response) => {
    const requestedR2Id = String(req.headers['x-r2-id'] || '').trim();
    const resolved = resolveR2Target(requestedR2Id);
    if (!resolved.record) {
      res.status(400).json({ error: resolved.error || 'Cloudflare R2 unavailable' });
      return;
    }
    const r2 = resolved.record;
    const folder = String(req.headers['x-folder'] || 'media').replace(/[^a-zA-Z0-9_-]/g, '') || 'media';
    const rawName = String(req.headers['x-file-name'] || 'file.bin');
    const mimeType = String(req.headers['x-mime-type'] || req.headers['content-type'] || 'application/octet-stream');

    if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
      res.status(400).json({ error: 'Empty upload payload' });
      return;
    }

    const key = `hadi_assistant/${folder}/${Date.now()}_${safeFileName(rawName)}`;
    try {
      const uploaded = await uploadBufferToR2({
        r2,
        fileBuffer: req.body,
        key,
        mimeType,
      });
      broadcastRealtimeEvent('media_uploaded_r2');
      res.json({
        ok: true,
        provider: 'r2',
        accountId: r2.id,
        url: uploaded.url,
        proxyUrl: uploaded.proxyUrl,
        key: uploaded.key,
        sizeBytes: uploaded.sizeBytes,
        r2: sanitizeR2Summary(r2),
        r2Accounts: listR2Summaries(),
      });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Cloudflare R2 upload failed' });
    }
  });

  // R2 Multipart Upload (Large Videos / Movies)
  app.post('/api/r2/upload/init', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const requestedR2Id = String(req.body?.r2Id || '').trim();
    const resolved = resolveR2Target(requestedR2Id);
    if (!resolved.record) {
      res.status(400).json({ error: resolved.error || 'Cloudflare R2 unavailable' });
      return;
    }
    const r2 = resolved.record;
    const folder = String(req.body?.folder || 'media').replace(/[^a-zA-Z0-9_-]/g, '') || 'media';
    const rawName = String(req.body?.fileName || 'video.mp4');
    const mimeType = String(req.body?.mimeType || 'application/octet-stream').trim();
    const key = `hadi_assistant/${folder}/${Date.now()}_${safeFileName(rawName)}`;

    try {
      const uploadId = await initR2MultipartUpload({ r2, key, mimeType });
      const sessions = getR2MultipartSessions();
      const now = Date.now();
      for (const [k, s] of sessions.entries()) {
        if (now - s.createdAt > 2 * 60 * 60 * 1000) sessions.delete(k);
      }
      const sessionId = crypto.randomBytes(16).toString('hex');
      sessions.set(sessionId, {
        id: sessionId,
        r2Id: r2.id,
        key,
        uploadId,
        mimeType,
        parts: [],
        totalBytes: 0,
        createdAt: now,
      });
      res.json({ ok: true, sessionId, r2Id: r2.id, key });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to initialize R2 multipart upload' });
    }
  });

  app.put('/api/r2/upload/part', requireAdmin, rawUploadParser, async (req: Request, res: Response) => {
    const sessionId = String(req.headers['x-session-id'] || '').trim();
    const partNumber = Number(req.headers['x-part-number']);
    const sessions = getR2MultipartSessions();
    const session = sessions.get(sessionId);
    if (!session) {
      res.status(404).json({ error: 'R2 upload session expired or not found' });
      return;
    }
    if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
      res.status(400).json({ error: 'Invalid part number' });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
      res.status(400).json({ error: 'Empty multipart chunk' });
      return;
    }

    const resolved = resolveR2Target(session.r2Id);
    if (!resolved.record) {
      sessions.delete(sessionId);
      res.status(400).json({ error: resolved.error || 'Target R2 bucket unavailable or OFF' });
      return;
    }

    try {
      const etag = await uploadR2MultipartPart({
        r2: resolved.record,
        key: session.key,
        uploadId: session.uploadId,
        partNumber,
        partBuffer: req.body,
      });
      session.parts.push({ partNumber, etag });
      session.totalBytes += req.body.byteLength;
      res.json({ ok: true, partNumber, etag });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'R2 part upload failed' });
    }
  });

  app.post('/api/r2/upload/complete', jsonParser, requireAdmin, async (req: Request, res: Response) => {
    const sessionId = String(req.body?.sessionId || '').trim();
    const sessions = getR2MultipartSessions();
    const session = sessions.get(sessionId);
    if (!session) {
      res.status(404).json({ error: 'R2 upload session not found' });
      return;
    }
    const vault = getVault();
    const r2 = vault.r2Accounts.get(session.r2Id);
    if (!r2 || !r2.connected) {
      sessions.delete(sessionId);
      res.status(400).json({ error: 'Target R2 bucket unavailable' });
      return;
    }

    try {
      const done = await completeR2MultipartUpload({
        r2,
        key: session.key,
        uploadId: session.uploadId,
        parts: session.parts,
        totalBytes: session.totalBytes,
      });
      sessions.delete(sessionId);
      broadcastRealtimeEvent('media_uploaded_r2');
      res.json({
        ok: true,
        provider: 'r2',
        accountId: r2.id,
        url: done.url,
        proxyUrl: done.proxyUrl,
        key: done.key,
        sizeBytes: done.sizeBytes,
        r2: sanitizeR2Summary(r2),
        r2Accounts: listR2Summaries(),
      });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to complete R2 multipart upload' });
    }
  });

  // ============================================================
  // 5. Public Media Streaming Proxies (Works Even When Uploads Are Toggled OFF)
  // ============================================================
  app.get('/api/media/gdrive/:accountId/:fileId', async (req: Request, res: Response) => {
    const accountId = String(req.params.accountId || '');
    const fileId = String(req.params.fileId || '');
    if (!isValidSafeId(accountId) || !isValidSafeId(fileId)) {
      res.status(400).send('Invalid file reference');
      return;
    }

    const vault = getVault();
    const account = vault.driveAccounts.get(accountId);
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;

    if (account && account.connected && account.refreshToken && account.clientSecret) {
      try {
        const token = await ensureDriveAccessToken(account);
        const headers: Record<string, string> = {
          Authorization: `Bearer ${token}`,
        };
        if (rangeHeader) headers.Range = rangeHeader;

        const upstream = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
          { headers }
        );
        if (upstream.ok || upstream.status === 206) {
          await pipeWebResponse(upstream, res);
          return;
        }
      } catch {
        // Fallback to public Drive URL below if token unavailable
      }
    }

    try {
      const fallbackHeaders: Record<string, string> = {};
      if (rangeHeader) fallbackHeaders.Range = rangeHeader;
      const upstream = await fetch(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`, {
        headers: fallbackHeaders,
        redirect: 'follow',
      });
      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).send('Drive media unavailable');
        return;
      }
      await pipeWebResponse(upstream, res);
    } catch {
      res.status(502).send('Failed to stream Google Drive media');
    }
  });

  app.get('/api/media/r2-bucket/:r2Id/*', async (req: Request, res: Response) => {
    const r2Id = String(req.params.r2Id || '').trim();
    const rawKey = String((req.params as Record<string, string>)[0] || '').replace(/^\/+/, '');
    if (!isValidSafeId(r2Id) || !rawKey || rawKey.includes('..') || rawKey.length > 512) {
      res.status(400).send('Invalid R2 object reference');
      return;
    }
    const vault = getVault();
    const r2 = vault.r2Accounts.get(r2Id);
    if (!r2 || !r2.accountId || !r2.accessKeyId || !r2.secretAccessKey || !r2.bucketName) {
      res.status(503).send('Requested R2 bucket is not initialized');
      return;
    }
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;
    try {
      const upstream = await fetchR2ObjectResponse(r2, decodeURIComponent(rawKey), rangeHeader);
      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).send('R2 object not found');
        return;
      }
      await pipeWebResponse(upstream, res);
    } catch {
      res.status(502).send('Failed to stream R2 object');
    }
  });

  app.get('/api/media/r2/*', async (req: Request, res: Response) => {
    const vault = getVault();
    const rawKey = String((req.params as Record<string, string>)[0] || '').replace(/^\/+/, '');
    if (!rawKey || rawKey.includes('..') || rawKey.length > 512) {
      res.status(400).send('Invalid R2 object key');
      return;
    }
    const r2 = vault.r2Accounts.get('r2-primary') || Array.from(vault.r2Accounts.values())[0];
    if (!r2 || !r2.accountId || !r2.accessKeyId || !r2.secretAccessKey || !r2.bucketName) {
      res.status(503).send('R2 storage not initialized');
      return;
    }
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;
    try {
      const upstream = await fetchR2ObjectResponse(r2, decodeURIComponent(rawKey), rangeHeader);
      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).send('R2 object not found');
        return;
      }
      await pipeWebResponse(upstream, res);
    } catch {
      res.status(502).send('Failed to stream R2 object');
    }
  });

  // ============================================================
  // 6. Vite Dev Middleware OR Production Static Serving
  // ============================================================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = resolve(__dirname, 'dist');
    const publicDir = resolve(__dirname, 'public');
    if (existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    if (existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    app.get(/.*/, (_req: Request, res: Response) => {
      const indexFile = resolve(distDir, 'index.html');
      if (existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hadi Assistant server listening on http://0.0.0.0:${PORT}`);
  });

  return app;
}

void createApp();
