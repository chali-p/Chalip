export interface PasskeySummary {
  id: string;
  label: string;
  rpId: string;
  createdAt: string;
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
}

function base64UrlToUint8Array(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
  const binary = window.atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function mapWebAuthnError(err: unknown): Error {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') {
      return new Error('ยกเลิกการสแกน หรือหน้าต่างย่อยไม่อนุญาตใช้ Passkey (ลองเปิดในแท็บเบราว์เซอร์เต็ม หรือใช้ PIN แทนนะคะ)');
    }
    if (err.name === 'SecurityError') {
      return new Error('เบราว์เซอร์จำกัดการใช้ Passkey ในหน้าต่างย่อย กรุณาเปิดแอปในแท็บเต็มหรือใช้ PIN 4 หลักแทนค่ะ');
    }
    if (err.name === 'InvalidStateError') {
      return new Error('อุปกรณ์นี้ได้ลงทะเบียน Passkey ไว้เรียบร้อยแล้วค่ะ');
    }
  }
  return err instanceof Error ? err : new Error('ไม่สามารถใช้งาน Passkey ได้ในขณะนี้ค่ะ');
}

export async function registerDevicePasskey(
  adminToken: string,
  deviceLabel?: string
): Promise<PasskeySummary[]> {
  if (!isWebAuthnSupported()) {
    throw new Error('เบราว์เซอร์นี้ยังไม่รองรับ Passkey / สแกนนิ้วค่ะ');
  }

  const optRes = await fetch('/api/admin/passkey/register/options', {
    method: 'POST',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'X-Requested-With': 'ChalipRadar',
    },
  });
  const optData = await optRes.json();
  if (!optRes.ok || !optData?.options) {
    throw new Error(optData?.error || 'เริ่มลงทะเบียน Passkey ไม่สำเร็จค่ะ');
  }

  const serverOpts = optData.options;
  const publicKey: PublicKeyCredentialCreationOptions = {
    challenge: base64UrlToUint8Array(serverOpts.challenge) as BufferSource,
    rp: serverOpts.rp,
    user: {
      id: base64UrlToUint8Array(serverOpts.user.id) as BufferSource,
      name: serverOpts.user.name,
      displayName: serverOpts.user.displayName,
    },
    pubKeyCredParams: serverOpts.pubKeyCredParams,
    excludeCredentials: Array.isArray(serverOpts.excludeCredentials)
      ? serverOpts.excludeCredentials.map((c: { id: string; type: PublicKeyCredentialType }) => ({
          id: base64UrlToUint8Array(c.id) as BufferSource,
          type: c.type,
        }))
      : [],
    authenticatorSelection: serverOpts.authenticatorSelection,
    timeout: serverOpts.timeout || 60000,
    attestation: 'none',
  };

  let credential: Credential | null = null;
  try {
    credential = await navigator.credentials.create({ publicKey });
  } catch (err) {
    throw mapWebAuthnError(err);
  }

  if (!credential || credential.type !== 'public-key') {
    throw new Error('ไม่ได้รับข้อมูลยืนยันจากอุปกรณ์ค่ะ');
  }

  const pkCred = credential as PublicKeyCredential;
  const attResp = pkCred.response as AuthenticatorAttestationResponse & {
    getPublicKey?: () => ArrayBuffer | null;
    getPublicKeyAlgorithm?: () => number;
  };

  const spkiBuffer = typeof attResp.getPublicKey === 'function' ? attResp.getPublicKey() : null;
  if (!spkiBuffer) {
    throw new Error('เบราว์เซอร์รุ่นนี้ยังไม่รองรับการอ่าน Public Key โดยตรง กรุณาใช้ PIN แทนนะคะ');
  }
  const algorithm = typeof attResp.getPublicKeyAlgorithm === 'function' ? attResp.getPublicKeyAlgorithm() : -7;

  const verifyRes = await fetch('/api/admin/passkey/register/verify', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-Requested-With': 'ChalipRadar',
    },
    body: JSON.stringify({
      challengeId: optData.challengeId,
      id: pkCred.id,
      clientDataJSON: arrayBufferToBase64Url(attResp.clientDataJSON),
      publicKeySpkiBase64: arrayBufferToBase64(spkiBuffer),
      algorithm,
      label: deviceLabel || detectFriendlyDeviceLabel(),
    }),
  });
  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    throw new Error(verifyData?.error || 'บันทึก Passkey ไม่สำเร็จค่ะ');
  }
  return Array.isArray(verifyData.passkeys) ? verifyData.passkeys : [];
}

export async function loginWithDevicePasskey(): Promise<Record<string, unknown>> {
  if (!isWebAuthnSupported()) {
    throw new Error('เบราว์เซอร์นี้ยังไม่รองรับ Passkey ค่ะ');
  }

  const optRes = await fetch('/api/admin/passkey/login/options', {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'ChalipRadar' },
  });
  const optData = await optRes.json();
  if (!optRes.ok || !optData?.options) {
    throw new Error(optData?.error || 'ยังไม่มี Passkey ในระบบค่ะ');
  }

  const serverOpts = optData.options;
  const publicKey: PublicKeyCredentialRequestOptions = {
    challenge: base64UrlToUint8Array(serverOpts.challenge) as BufferSource,
    rpId: serverOpts.rpId,
    allowCredentials: Array.isArray(serverOpts.allowCredentials)
      ? serverOpts.allowCredentials.map((c: { id: string; type: PublicKeyCredentialType }) => ({
          id: base64UrlToUint8Array(c.id) as BufferSource,
          type: c.type,
        }))
      : [],
    userVerification: 'preferred',
    timeout: serverOpts.timeout || 60000,
  };

  let credential: Credential | null = null;
  try {
    credential = await navigator.credentials.get({ publicKey });
  } catch (err) {
    throw mapWebAuthnError(err);
  }

  if (!credential || credential.type !== 'public-key') {
    throw new Error('การยืนยันตัวตนถูกยกเลิกค่ะ');
  }

  const pkCred = credential as PublicKeyCredential;
  const assertResp = pkCred.response as AuthenticatorAssertionResponse;

  const verifyRes = await fetch('/api/admin/passkey/login/verify', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'ChalipRadar',
    },
    body: JSON.stringify({
      challengeId: optData.challengeId,
      id: pkCred.id,
      clientDataJSON: arrayBufferToBase64Url(assertResp.clientDataJSON),
      authenticatorData: arrayBufferToBase64Url(assertResp.authenticatorData),
      signature: arrayBufferToBase64Url(assertResp.signature),
    }),
  });
  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) {
    throw new Error(verifyData?.error || 'ปลดล็อกด้วย Passkey ไม่สำเร็จค่ะ');
  }
  return verifyData;
}

function detectFriendlyDeviceLabel(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone/i.test(ua)) return 'iPhone (Face ID / Touch ID)';
  if (/iPad/i.test(ua)) return 'iPad (Face ID / Touch ID)';
  if (/Android/i.test(ua)) return 'มือถือ Android';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac (Touch ID)';
  if (/Windows/i.test(ua)) return 'Windows PC (Windows Hello)';
  return 'อุปกรณ์ส่วนตัวของฉัน';
}
