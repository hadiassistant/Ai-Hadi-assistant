// WebAuthn Biometric + Local PIN Verification

function randomChallenge(): Uint8Array {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str);
}

function base64ToBuffer(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function isBiometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerBiometricCredential(uid: string): Promise<string | null> {
  if (!window.PublicKeyCredential) return null;
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        rp: {
          name: 'Hadi Assistant',
          id: window.location.hostname || 'localhost',
        },
        user: {
          id: new TextEncoder().encode(uid) as unknown as BufferSource,
          name: uid,
          displayName: 'Hadi Assistant User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (credential) {
      return bufferToBase64(credential.rawId);
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyBiometricCredential(credentialId?: string): Promise<{ ok: boolean; reason?: string }> {
  if (!window.PublicKeyCredential) {
    return { ok: false, reason: 'WebAuthn unsupported on this device/browser' };
  }
  try {
    const allowCredentials: PublicKeyCredentialDescriptor[] | undefined = credentialId
      ? [
          {
            type: 'public-key',
            id: base64ToBuffer(credentialId) as unknown as BufferSource,
            transports: ['internal'],
          },
        ]
      : undefined;

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        allowCredentials,
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return { ok: !!assertion };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Biometric cancelled' };
  }
}
