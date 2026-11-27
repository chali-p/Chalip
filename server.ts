import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_FILE = path.join(__dirname, '.chalip-data.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AlertRule {
  id: string;
  ticker: string;
  companyName: string;
  currency: string;
  mode: 'drop_from_high' | 'near_low';
  percent: number;
  referencePrice: number;
  targetPrice: number;
  currentPrice?: number;
  timeframeLabel: string;
  active: boolean;
  note?: string;
  createdAt: string;
}

interface TaskRadarItem {
  id: string;
  title: string;
  category: string;
  dueDateTime: string;
  remindBeforeMinutes: number;
  active: boolean;
  completed: boolean;
  note?: string;
  createdAt: string;
}

interface NotificationHistoryItem {
  id: string;
  category: 'watchlist' | 'task' | 'system';
  title: string;
  message: string;
  channel: 'LINE' | 'Local';
  status: 'sent' | 'logged' | 'failed';
  createdAt: string;
}

interface GuestbookNote {
  id: string;
  senderName: string;
  message: string;
  sentAt: string;
  savedToSheet: boolean;
}

interface StoredConfig {
  passcodeSalt: string;
  passcodeHash: string;
  dailyQrSeed: string;
  dailyQrNonce: number;
  lastDailyCodeNotifiedDate: string;
  lineChannelAccessToken: string;
  lineUserId: string;
  googleSheetWebhookUrl: string;
  avatarDataUrl: string | null;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  notificationHistory: NotificationHistoryItem[];
  recentNotes: GuestbookNote[];
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyPasscodeHash(passcode: string, salt: string, expectedHash: string): boolean {
  if (!salt || !expectedHash) return false;
  const actual = Buffer.from(hashPasscode(passcode, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

const DEFAULT_ALERTS: AlertRule[] = [
  {
    id: 'sample-nvda-10',
    ticker: 'NVDA',
    companyName: 'NVIDIA Corporation',
    currency: 'USD',
    mode: 'drop_from_high',
    percent: 10,
    referencePrice: 152.8,
    targetPrice: 137.52,
    currentPrice: 146.2,
    timeframeLabel: '1Y',
    active: true,
    note: 'รอย่อตัวเข้าโซนสะสมรอบใหม่',
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'sample-pltr-15',
    ticker: 'PLTR',
    companyName: 'Palantir Technologies',
    currency: 'USD',
    mode: 'near_low',
    percent: 15,
    referencePrice: 36.4,
    targetPrice: 41.86,
    currentPrice: 66.4,
    timeframeLabel: '1Y',
    active: true,
    note: 'เฝ้าดูแนวรับระยะกลาง',
    createdAt: '2026-11-22T10:30:00.000Z',
  },
];

const DEFAULT_TASKS: TaskRadarItem[] = [
  {
    id: 'task-review-portfolio',
    title: 'สรุปพอร์ตลงทุนรายสัปดาห์ & เช็กงบ Q4',
    category: 'การเงิน / ลงทุน',
    dueDateTime: '2026-11-28T10:00',
    remindBeforeMinutes: 60,
    active: true,
    completed: false,
    note: 'ตรวจดูหุ้น Watchlist กลุ่ม AI และหุ้นไทยปันผล',
    createdAt: '2026-11-25T08:30:00.000Z',
  },
  {
    id: 'task-tax-planning',
    title: 'ตรวจเช็กสิทธิ์ลดหย่อนภาษีปลายปี',
    category: 'งานสำคัญ',
    dueDateTime: '2026-12-05T14:00',
    remindBeforeMinutes: 1440,
    active: true,
    completed: false,
    note: 'เตรียมเอกสารกองทุนและประกันให้เรียบร้อยก่อนสิ้นปี',
    createdAt: '2026-11-24T11:00:00.000Z',
  },
];

function loadConfig(): StoredConfig {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredConfig>;
      if (parsed && typeof parsed === 'object') {
        const config: StoredConfig = {
          passcodeSalt: typeof parsed.passcodeSalt === 'string' ? parsed.passcodeSalt : '',
          passcodeHash: typeof parsed.passcodeHash === 'string' ? parsed.passcodeHash : '',
          dailyQrSeed:
            typeof parsed.dailyQrSeed === 'string' && parsed.dailyQrSeed.length >= 32
              ? parsed.dailyQrSeed
              : crypto.randomBytes(32).toString('hex'),
          dailyQrNonce: typeof parsed.dailyQrNonce === 'number' && Number.isFinite(parsed.dailyQrNonce) ? parsed.dailyQrNonce : 0,
          lastDailyCodeNotifiedDate: typeof parsed.lastDailyCodeNotifiedDate === 'string' ? parsed.lastDailyCodeNotifiedDate : '',
          lineChannelAccessToken: typeof parsed.lineChannelAccessToken === 'string' ? parsed.lineChannelAccessToken : '',
          lineUserId: typeof parsed.lineUserId === 'string' ? parsed.lineUserId : '',
          googleSheetWebhookUrl: typeof parsed.googleSheetWebhookUrl === 'string' ? parsed.googleSheetWebhookUrl : '',
          avatarDataUrl: typeof parsed.avatarDataUrl === 'string' ? parsed.avatarDataUrl : null,
          alerts: Array.isArray(parsed.alerts)
            ? parsed.alerts.map((a) => ({ ...a, active: a.active !== false }))
            : DEFAULT_ALERTS,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_TASKS,
          notificationHistory: Array.isArray(parsed.notificationHistory) ? parsed.notificationHistory : [],
          recentNotes: Array.isArray(parsed.recentNotes) ? parsed.recentNotes : [],
        };
        if (!parsed.dailyQrSeed) saveConfig(config);
        return config;
      }
    }
  } catch {
    // Fall through to clean initial state
  }
  const initial: StoredConfig = {
    passcodeSalt: '',
    passcodeHash: '',
    dailyQrSeed: crypto.randomBytes(32).toString('hex'),
    dailyQrNonce: 0,
    lastDailyCodeNotifiedDate: '',
    lineChannelAccessToken: '',
    lineUserId: '',
    googleSheetWebhookUrl: '',
    avatarDataUrl: null,
    alerts: DEFAULT_ALERTS,
    tasks: DEFAULT_TASKS,
    notificationHistory: [],
    recentNotes: [],
  };
  saveConfig(initial);
  return initial;
}

function saveConfig(config: StoredConfig): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(config, null, 2), { encoding: 'utf8', mode: 0o600 });
}

let appConfig = loadConfig();

function needsPasscodeSetup(): boolean {
  return !process.env.ADMIN_PASSCODE?.trim() && (!appConfig.passcodeSalt || !appConfig.passcodeHash);
}

function getBangkokDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getDailyQrCode(config: StoredConfig, dateStr = getBangkokDateString()): string {
  const digest = crypto
    .createHmac('sha256', config.dailyQrSeed)
    .update(`${dateStr}:${config.dailyQrNonce}`)
    .digest();
  const num = digest.readUInt32BE(0) % 1_000_000;
  return String(num).padStart(6, '0');
}

function getEffectiveLineCredentials() {
  const token = (process.env.LINE_CHANNEL_ACCESS_TOKEN || appConfig.lineChannelAccessToken || '').trim();
  const userId = (process.env.LINE_USER_ID || appConfig.lineUserId || '').trim();
  return { token, userId, isConfigured: Boolean(token && userId) };
}

function getEffectiveSheetWebhookUrl() {
  const url = (process.env.GOOGLE_SHEET_WEBHOOK_URL || appConfig.googleSheetWebhookUrl || '').trim();
  return { url, isConfigured: Boolean(url) };
}

function validateGoogleSheetWebhookUrl(rawUrl: string): { valid: boolean; error?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, error: 'รูปแบบ URL ไม่ถูกต้องค่ะ' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'ลิงก์ Google Apps Script Web App ต้องขึ้นต้นด้วย https:// เท่านั้นค่ะ' };
  }
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = ['script.google.com', 'script.googleusercontent.com'];
  if (!allowedHosts.includes(host)) {
    return {
      valid: false,
      error: 'อนุญาตเฉพาะลิงก์ Google Apps Script Web App (script.google.com) เท่านั้นค่ะ',
    };
  }
  return { valid: true };
}

function maskId(id: string): string {
  if (!id) return '';
  if (id.length <= 8) return '••••••••';
  return `${id.slice(0, 4)}••••${id.slice(-4)}`;
}

function maskWebhookUrl(url: string): string {
  if (!url) return '';
  if (url.length <= 36) return 'https://script.google.com/••••';
  return `${url.slice(0, 32)}••••${url.slice(-10)}`;
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string; exp?: number };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'กรุณาปลดล็อกโหมดเจ้าของแอปก่อนทำรายการนี้ค่ะ' });
    return;
  }
  next();
}

function appendHistory(entry: Omit<NotificationHistoryItem, 'id' | 'createdAt'>): NotificationHistoryItem {
  const item: NotificationHistoryItem = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...entry,
  };
  appConfig.notificationHistory = [item, ...appConfig.notificationHistory].slice(0, 40);
  saveConfig(appConfig);
  return item;
}

async function sendLinePushMessage(text: string): Promise<{ ok: boolean; reason?: string }> {
  const { token, userId, isConfigured } = getEffectiveLineCredentials();
  if (!isConfigured) {
    return { ok: false, reason: 'not_configured' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: userId,
        messages: [{ type: 'text', text }],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      const errBody = await response.text();
      return { ok: false, reason: `LINE API (${response.status}): ${errBody.slice(0, 140)}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Network error' };
  }
}

async function sendToGoogleSheet(payload: Record<string, unknown>): Promise<{ ok: boolean; reason?: string }> {
  const { url, isConfigured } = getEffectiveSheetWebhookUrl();
  if (!isConfigured) {
    return { ok: false, reason: 'not_configured' };
  }
  const check = validateGoogleSheetWebhookUrl(url);
  if (!check.valid) {
    return { ok: false, reason: check.error || 'Invalid URL' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      return { ok: false, reason: `Google Sheets Webhook (${response.status})` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Network error' };
  }
}

// Per-IP 30-second cooldown map for guestbook messages
const visitorCooldownMap = new Map<string, number>();

// Per-IP brute-force protection for daily QR passcode verification
const dailyQrAttemptMap = new Map<string, { fails: number; lockUntil: number }>();

async function notifyDailyQrCodeIfNewDay(): Promise<void> {
  const today = getBangkokDateString();
  if (appConfig.lastDailyCodeNotifiedDate === today) return;
  const line = getEffectiveLineCredentials();
  if (!line.isConfigured) return;

  const code = getDailyQrCode(appConfig, today);
  const msg = `🔐 รหัสลับเปิด QR LINE ประจำวันที่ ${today}\nรหัสวันนี้คือ: ${code}\n(ระบบเปลี่ยนรหัสใหม่ให้อัตโนมัติทุกวันเวลา 00:00 น. ค่ะ)`;
  const res = await sendLinePushMessage(msg);
  if (res.ok) {
    appConfig.lastDailyCodeNotifiedDate = today;
    appendHistory({
      category: 'system',
      title: `ส่งรหัสเปิด QR LINE ประจำวัน (${today})`,
      message: 'ระบบส่งรหัสลับประจำวันใหม่เข้า LINE ของคุณ Chali อัตโนมัติแล้วค่ะ',
      channel: 'LINE',
      status: 'sent',
    });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '3mb' }));

  // Check once at boot & every 15 minutes whether a new Thailand calendar day needs automatic LINE notification
  void notifyDailyQrCodeIfNewDay();
  setInterval(() => {
    void notifyDailyQrCodeIfNewDay();
  }, 15 * 60 * 1000);

  // Bootstrap non-sensitive public state (private LINE config & private radar items stay Admin-gated)
  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const sheet = getEffectiveSheetWebhookUrl();
    const line = getEffectiveLineCredentials();
    res.json({
      avatarDataUrl: appConfig.avatarDataUrl,
      sheetConfigured: sheet.isConfigured,
      lineConfigured: line.isConfigured,
      needsPasscodeSetup: needsPasscodeSetup(),
    });
  });

  // Public rate-limited verification for Daily QR Code (serves protected private-assets/line-qr.jpg ONLY on match)
  app.post('/api/public/verify-daily-qr', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const record = dailyQrAttemptMap.get(clientIp);
    if (record && record.lockUntil > now) {
      const waitMin = Math.max(1, Math.ceil((record.lockUntil - now) / 60000));
      res.status(429).json({
        error: `กรอกรหัสผิดหลายครั้ง กรุณารออีกประมาณ ${waitMin} นาทีแล้วลองใหม่นะคะ`,
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || passcode.length > 16) {
      res.status(400).json({ error: 'กรุณากรอกรหัสลับประจำวันค่ะ' });
      return;
    }

    const today = getBangkokDateString();
    const expected = getDailyQrCode(appConfig, today);
    const a = Buffer.from(passcode);
    const b = Buffer.from(expected);
    const matched = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matched) {
      const nextFails = (record && record.lockUntil <= now ? 0 : record?.fails || 0) + 1;
      const lockUntil = nextFails >= 5 ? now + 10 * 60 * 1000 : 0;
      dailyQrAttemptMap.set(clientIp, { fails: nextFails, lockUntil });
      res.status(401).json({
        error:
          nextFails >= 5
            ? 'กรอกรหัสผิดครบ 5 ครั้ง กรุณารอ 10 นาทีก่อนลองใหม่นะคะ'
            : `รหัสลับประจำวันนี้ไม่ถูกต้องค่ะ (เหลือโอกาสอีก ${5 - nextFails} ครั้ง)`,
      });
      return;
    }

    dailyQrAttemptMap.delete(clientIp);
    const qrPath = path.resolve(__dirname, 'private-assets', 'line-qr.jpg');
    const privateDir = path.resolve(__dirname, 'private-assets');
    if (!qrPath.startsWith(privateDir + path.sep) || !fs.existsSync(qrPath)) {
      res.status(404).json({ error: 'ยังไม่พบไฟล์ QR Code บนเซิร์ฟเวอร์ค่ะ' });
      return;
    }

    const base64 = fs.readFileSync(qrPath).toString('base64');
    res.json({
      ok: true,
      validDate: today,
      qrImageDataUrl: `data:image/jpeg;base64,${base64}`,
    });
  });

  // One-time first-run admin setup when ADMIN_PASSCODE env var and stored hash are both unset
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (!needsPasscodeSetup()) {
      res.status(409).json({ error: 'ระบบได้ตั้งรหัสผ่านเจ้าของแอปไว้เรียบร้อยแล้วค่ะ' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 32) {
      res.status(400).json({ error: 'รหัสผ่านต้องมี 4–32 ตัวอักษรค่ะ' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    appConfig.passcodeSalt = salt;
    appConfig.passcodeHash = hashPasscode(passcode, salt);
    saveConfig(appConfig);

    const token = signAdminToken();
    const line = getEffectiveLineCredentials();
    const sheet = getEffectiveSheetWebhookUrl();
    const dailyQrDate = getBangkokDateString();
    res.json({
      token,
      lineConfigured: line.isConfigured,
      maskedUserId: maskId(line.userId),
      sheetConfigured: sheet.isConfigured,
      maskedSheetUrl: maskWebhookUrl(sheet.url),
      hasEnvPasscode: false,
      dailyQrPasscode: getDailyQrCode(appConfig, dailyQrDate),
      dailyQrDate,
      alerts: appConfig.alerts,
      tasks: appConfig.tasks,
      notificationHistory: appConfig.notificationHistory,
    });
  });

  // Admin unlock via server-side passcode verification
  app.post('/api/admin/unlock', (req: Request, res: Response) => {
    if (needsPasscodeSetup()) {
      res.status(409).json({ error: 'กรุณาตั้งรหัสผ่านเจ้าของแอปครั้งแรกก่อนเข้าสู่ระบบค่ะ' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'กรุณากรอกรหัสลับค่ะ' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else {
      valid = verifyPasscodeHash(passcode, appConfig.passcodeSalt, appConfig.passcodeHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'รหัสลับไม่ถูกต้อง ลองใหม่อีกครั้งนะคะ' });
      return;
    }

    const token = signAdminToken();
    const line = getEffectiveLineCredentials();
    const sheet = getEffectiveSheetWebhookUrl();
    const dailyQrDate = getBangkokDateString();
    res.json({
      token,
      lineConfigured: line.isConfigured,
      maskedUserId: maskId(line.userId),
      sheetConfigured: sheet.isConfigured,
      maskedSheetUrl: maskWebhookUrl(sheet.url),
      hasEnvPasscode: Boolean(envPasscode),
      dailyQrPasscode: getDailyQrCode(appConfig, dailyQrDate),
      dailyQrDate,
      alerts: appConfig.alerts,
      tasks: appConfig.tasks,
      notificationHistory: appConfig.notificationHistory,
    });
  });

  app.get('/api/admin/settings', requireAdmin, (_req: Request, res: Response) => {
    const line = getEffectiveLineCredentials();
    const sheet = getEffectiveSheetWebhookUrl();
    const dailyQrDate = getBangkokDateString();
    res.json({
      lineConfigured: line.isConfigured,
      maskedUserId: maskId(line.userId),
      sheetConfigured: sheet.isConfigured,
      maskedSheetUrl: maskWebhookUrl(sheet.url),
      hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      dailyQrPasscode: getDailyQrCode(appConfig, dailyQrDate),
      dailyQrDate,
      alerts: appConfig.alerts,
      tasks: appConfig.tasks,
      notificationHistory: appConfig.notificationHistory,
      recentNotes: appConfig.recentNotes.slice(0, 10),
    });
  });

  app.post('/api/admin/daily-qr/rotate', requireAdmin, (_req: Request, res: Response) => {
    appConfig.dailyQrNonce = (appConfig.dailyQrNonce || 0) + 1;
    saveConfig(appConfig);
    const dailyQrDate = getBangkokDateString();
    res.json({
      ok: true,
      dailyQrPasscode: getDailyQrCode(appConfig, dailyQrDate),
      dailyQrDate,
    });
  });

  app.post('/api/admin/daily-qr/notify', requireAdmin, async (_req: Request, res: Response) => {
    const dailyQrDate = getBangkokDateString();
    const code = getDailyQrCode(appConfig, dailyQrDate);
    const msg = `🔐 รหัสลับเปิด QR LINE ประจำวันที่ ${dailyQrDate}\nรหัสวันนี้คือ: ${code}\n(เปลี่ยนอัตโนมัติทุกวันเวลา 00:00 น. ค่ะ)`;
    const result = await sendLinePushMessage(msg);
    if (!result.ok) {
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'กรุณาตั้งค่า LINE Token และ User ID ในหน้าตั้งค่าก่อนนะคะ'
            : `ส่งเข้า LINE ไม่สำเร็จ: ${result.reason}`,
      });
      return;
    }
    appConfig.lastDailyCodeNotifiedDate = dailyQrDate;
    appendHistory({
      category: 'system',
      title: `ส่งรหัสเปิด QR LINE ประจำวัน (${dailyQrDate})`,
      message: 'ส่งรหัสลับประจำวันนี้เข้า LINE ส่วนตัวของ Chali แล้วค่ะ',
      channel: 'LINE',
      status: 'sent',
    });
    res.json({ ok: true, notificationHistory: appConfig.notificationHistory });
  });

  app.post('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const channelToken = typeof req.body?.lineChannelAccessToken === 'string' ? req.body.lineChannelAccessToken.trim() : '';
    const userId = typeof req.body?.lineUserId === 'string' ? req.body.lineUserId.trim() : '';
    const sheetWebhookUrl =
      typeof req.body?.googleSheetWebhookUrl === 'string' ? req.body.googleSheetWebhookUrl.trim() : '';
    const clearLine = req.body?.clearLine === true;
    const clearSheet = req.body?.clearSheet === true;

    if (sheetWebhookUrl) {
      const check = validateGoogleSheetWebhookUrl(sheetWebhookUrl);
      if (!check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }
      appConfig.googleSheetWebhookUrl = sheetWebhookUrl;
    } else if (clearSheet) {
      appConfig.googleSheetWebhookUrl = '';
    }

    if (clearLine) {
      appConfig.lineChannelAccessToken = '';
      appConfig.lineUserId = '';
    } else {
      if (channelToken) appConfig.lineChannelAccessToken = channelToken;
      if (userId) appConfig.lineUserId = userId;
    }
    saveConfig(appConfig);
    const line = getEffectiveLineCredentials();
    const sheet = getEffectiveSheetWebhookUrl();
    res.json({
      ok: true,
      lineConfigured: line.isConfigured,
      maskedUserId: maskId(line.userId),
      sheetConfigured: sheet.isConfigured,
      maskedSheetUrl: maskWebhookUrl(sheet.url),
    });
  });

  app.post('/api/admin/passcode', requireAdmin, (req: Request, res: Response) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(400).json({ error: 'ระบบกำลังใช้รหัสลับจากตัวแปรสภาพแวดล้อม (ADMIN_PASSCODE) อยู่ค่ะ' });
      return;
    }
    const currentPasscode = typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
    const newPasscode = typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';

    if (!verifyPasscodeHash(currentPasscode, appConfig.passcodeSalt, appConfig.passcodeHash)) {
      res.status(401).json({ error: 'รหัสลับปัจจุบันไม่ถูกต้องค่ะ' });
      return;
    }
    if (newPasscode.length < 4 || newPasscode.length > 32) {
      res.status(400).json({ error: 'รหัสลับใหม่ต้องมี 4–32 ตัวอักษรค่ะ' });
      return;
    }
    const newSalt = crypto.randomBytes(16).toString('hex');
    appConfig.passcodeSalt = newSalt;
    appConfig.passcodeHash = hashPasscode(newPasscode, newSalt);
    saveConfig(appConfig);
    res.json({ ok: true });
  });

  app.post('/api/admin/avatar', requireAdmin, (req: Request, res: Response) => {
    const avatarDataUrl = req.body?.avatarDataUrl;
    if (avatarDataUrl === null) {
      appConfig.avatarDataUrl = null;
      saveConfig(appConfig);
      res.json({ ok: true, avatarDataUrl: null });
      return;
    }
    if (
      typeof avatarDataUrl !== 'string' ||
      avatarDataUrl.length > 2_500_000 ||
      !/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(avatarDataUrl)
    ) {
      res.status(400).json({ error: 'รองรับไฟล์รูปภาพ PNG, JPG, WEBP ขนาดไม่เกิน 2 MB ค่ะ' });
      return;
    }
    appConfig.avatarDataUrl = avatarDataUrl;
    saveConfig(appConfig);
    res.json({ ok: true, avatarDataUrl });
  });

  // Test LINE Notification via bot chalip (Admin-only)
  app.post('/api/admin/test-line', requireAdmin, async (_req: Request, res: Response) => {
    const message = 'สวัสดี! ระบบ Chalip Radar เชื่อมต่อกับบอท chalip สำเร็จแล้ว 🚀';
    const result = await sendLinePushMessage(message);
    if (!result.ok) {
      appendHistory({
        category: 'system',
        title: 'ทดสอบเชื่อมต่อบอท chalip',
        message: result.reason === 'not_configured' ? 'ยังไม่ได้ตั้งค่า Token / User ID' : String(result.reason),
        channel: 'LINE',
        status: 'failed',
      });
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'กรุณากรอก Channel Access Token และ User ID แล้วกดบันทึกในหน้าตั้งค่าก่อนทดสอบนะคะ'
            : `ส่งไม่สำเร็จ: ${result.reason}`,
        notificationHistory: appConfig.notificationHistory,
      });
      return;
    }

    appendHistory({
      category: 'system',
      title: 'ทดสอบส่งแจ้งเตือนเข้า LINE (บอท chalip)',
      message,
      channel: 'LINE',
      status: 'sent',
    });

    res.json({ ok: true, message, notificationHistory: appConfig.notificationHistory });
  });

  app.post('/api/admin/test-sheet', requireAdmin, async (_req: Request, res: Response) => {
    const result = await sendToGoogleSheet({
      senderName: 'Chalip Radar (ทดสอบ)',
      message: 'ทดสอบการเชื่อมต่อ Google Sheets จากหน้าตั้งค่าเจ้าของแอปค่ะ',
      sentAt: new Date().toISOString(),
      source: 'Chalip Radar',
      type: 'test',
    });
    if (!result.ok) {
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'กรุณาวางลิงก์ GOOGLE_SHEET_WEBHOOK_URL แล้วกดบันทึกก่อนทดสอบนะคะ'
            : `ส่งลง Google Sheets ไม่สำเร็จ: ${result.reason}`,
      });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/sync-sheets', requireAdmin, async (_req: Request, res: Response) => {
    const result = await sendToGoogleSheet({
      type: 'radar_sync',
      source: 'Chalip Radar',
      sentAt: new Date().toISOString(),
      watchlistCount: appConfig.alerts.length,
      taskCount: appConfig.tasks.length,
      alerts: appConfig.alerts,
      tasks: appConfig.tasks,
      notificationHistory: appConfig.notificationHistory.slice(0, 20),
    });
    if (!result.ok) {
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'กรุณาวางลิงก์ GOOGLE_SHEET_WEBHOOK_URL ในหน้าตั้งค่าก่อนซิงก์ข้อมูลนะคะ'
            : `ซิงก์ลง Google Sheets ไม่สำเร็จ: ${result.reason}`,
      });
      return;
    }
    res.json({ ok: true });
  });

  // Watchlist Radar CRUD (Admin protected)
  app.post('/api/alerts', requireAdmin, (req: Request, res: Response) => {
    const ticker = typeof req.body?.ticker === 'string' ? req.body.ticker.trim().toUpperCase() : '';
    const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim().slice(0, 80) : ticker;
    const currency = typeof req.body?.currency === 'string' ? req.body.currency.trim().slice(0, 8) : 'USD';
    const mode = req.body?.mode === 'near_low' ? 'near_low' : 'drop_from_high';
    const percent = Number(req.body?.percent);
    const referencePrice = Number(req.body?.referencePrice);
    const targetPrice = Number(req.body?.targetPrice);
    const currentPrice = Number(req.body?.currentPrice);
    const timeframeLabel = typeof req.body?.timeframeLabel === 'string' ? req.body.timeframeLabel.trim().slice(0, 20) : '1Y';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

    if (!/^[A-Z0-9.\-^]{1,15}$/.test(ticker)) {
      res.status(400).json({ error: 'ชื่อย่อหุ้นไม่ถูกต้องค่ะ' });
      return;
    }
    if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) {
      res.status(400).json({ error: 'เปอร์เซ็นต์แจ้งเตือนต้องอยู่ระหว่าง 0.1% ถึง 99.9% ค่ะ' });
      return;
    }
    if (!Number.isFinite(targetPrice) || targetPrice <= 0 || !Number.isFinite(referencePrice) || referencePrice <= 0) {
      res.status(400).json({ error: 'ราคาเป้าหมายไม่ถูกต้องค่ะ' });
      return;
    }

    const rule: AlertRule = {
      id: crypto.randomUUID(),
      ticker,
      companyName,
      currency,
      mode,
      percent: Number(percent.toFixed(2)),
      referencePrice: Number(referencePrice.toFixed(2)),
      targetPrice: Number(targetPrice.toFixed(2)),
      currentPrice: Number.isFinite(currentPrice) && currentPrice > 0 ? Number(currentPrice.toFixed(2)) : undefined,
      timeframeLabel,
      active: true,
      note,
      createdAt: new Date().toISOString(),
    };
    appConfig.alerts = [rule, ...appConfig.alerts].slice(0, 40);
    saveConfig(appConfig);
    res.json({ ok: true, rule, alerts: appConfig.alerts });
  });

  app.patch('/api/alerts/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = appConfig.alerts.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'ไม่พบรายการนี้ค่ะ' });
      return;
    }
    const existing = appConfig.alerts[idx];
    const nextPercent = req.body?.percent !== undefined ? Number(req.body.percent) : existing.percent;
    const nextTarget = req.body?.targetPrice !== undefined ? Number(req.body.targetPrice) : existing.targetPrice;
    const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : existing.active;
    const nextNote = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : existing.note;

    if (!Number.isFinite(nextPercent) || nextPercent <= 0 || nextPercent >= 100 || !Number.isFinite(nextTarget) || nextTarget <= 0) {
      res.status(400).json({ error: 'ค่าเป้าหมายไม่ถูกต้องค่ะ' });
      return;
    }

    appConfig.alerts[idx] = {
      ...existing,
      percent: Number(nextPercent.toFixed(2)),
      targetPrice: Number(nextTarget.toFixed(2)),
      active: nextActive,
      note: nextNote,
    };
    saveConfig(appConfig);
    res.json({ ok: true, alerts: appConfig.alerts });
  });

  app.delete('/api/alerts/:id', requireAdmin, (req: Request, res: Response) => {
    appConfig.alerts = appConfig.alerts.filter((a) => a.id !== req.params.id);
    saveConfig(appConfig);
    res.json({ ok: true, alerts: appConfig.alerts });
  });

  app.post('/api/alerts/:id/notify', requireAdmin, async (req: Request, res: Response) => {
    const rule = appConfig.alerts.find((a) => a.id === req.params.id);
    if (!rule) {
      res.status(404).json({ error: 'ไม่พบรายการแจ้งเตือนนี้ค่ะ' });
      return;
    }
    const currentPrice = Number(req.body?.currentPrice) || rule.currentPrice || rule.targetPrice;
    const sym = rule.currency === 'THB' ? '฿' : '$';
    const modeText =
      rule.mode === 'drop_from_high'
        ? `ย่อตัวลง ${rule.percent}% จากจุดสูงสุด (${sym}${rule.referencePrice.toFixed(2)})`
        : `ลงมาใกล้จุดต่ำสุดในระยะ ${rule.percent}% (ฐาน ${sym}${rule.referencePrice.toFixed(2)})`;
    const msg = `📡 แจ้งเตือน Watchlist Radar (บอท chalip)\nหุ้น: ${rule.ticker} (${rule.companyName})\nเงื่อนไข: ${modeText}\n🎯 ราคาเป้าหมาย: ${sym}${rule.targetPrice.toFixed(2)}\n📍 ราคาล่าสุด: ${sym}${currentPrice.toFixed(2)}${rule.note ? `\n📝 โน้ต: ${rule.note}` : ''}`;

    const result = await sendLinePushMessage(msg);
    if (!result.ok) {
      appendHistory({
        category: 'watchlist',
        title: `แจ้งเตือน ${rule.ticker}`,
        message: result.reason === 'not_configured' ? 'ยังไม่ได้ตั้งค่า LINE Token' : String(result.reason),
        channel: 'LINE',
        status: 'failed',
      });
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'ยังไม่ได้ตั้งค่า LINE Token ในหน้าตั้งค่าเจ้าของแอปค่ะ'
            : `ส่งเข้า LINE ไม่สำเร็จ: ${result.reason}`,
        notificationHistory: appConfig.notificationHistory,
      });
      return;
    }

    appendHistory({
      category: 'watchlist',
      title: `แจ้งเตือนหุ้น ${rule.ticker} เข้า LINE`,
      message: `${modeText} · เป้า ${sym}${rule.targetPrice.toFixed(2)}`,
      channel: 'LINE',
      status: 'sent',
    });

    res.json({ ok: true, notificationHistory: appConfig.notificationHistory });
  });

  // Task & Schedule Radar CRUD + Immediate LINE Trigger (Admin protected)
  app.post('/api/tasks', requireAdmin, (req: Request, res: Response) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 40) : 'งานสำคัญ';
    const dueDateTime = typeof req.body?.dueDateTime === 'string' ? req.body.dueDateTime.trim().slice(0, 32) : '';
    const remindBeforeMinutes = Number(req.body?.remindBeforeMinutes) || 60;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : '';

    if (!title || !dueDateTime) {
      res.status(400).json({ error: 'กรุณาระบุชื่องานและวันเวลาที่กำหนดค่ะ' });
      return;
    }

    const task: TaskRadarItem = {
      id: crypto.randomUUID(),
      title,
      category: category || 'งานสำคัญ',
      dueDateTime,
      remindBeforeMinutes: Math.max(5, Math.min(10080, Math.round(remindBeforeMinutes))),
      active: true,
      completed: false,
      note,
      createdAt: new Date().toISOString(),
    };
    appConfig.tasks = [task, ...appConfig.tasks].slice(0, 50);
    saveConfig(appConfig);
    res.json({ ok: true, task, tasks: appConfig.tasks });
  });

  app.patch('/api/tasks/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = appConfig.tasks.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'ไม่พบรายการงานนี้ค่ะ' });
      return;
    }
    const existing = appConfig.tasks[idx];
    appConfig.tasks[idx] = {
      ...existing,
      title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 120) : existing.title,
      category: typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim().slice(0, 40) : existing.category,
      dueDateTime: typeof req.body?.dueDateTime === 'string' && req.body.dueDateTime.trim() ? req.body.dueDateTime.trim().slice(0, 32) : existing.dueDateTime,
      remindBeforeMinutes: req.body?.remindBeforeMinutes !== undefined ? Math.max(5, Math.min(10080, Number(req.body.remindBeforeMinutes) || 60)) : existing.remindBeforeMinutes,
      active: typeof req.body?.active === 'boolean' ? req.body.active : existing.active,
      completed: typeof req.body?.completed === 'boolean' ? req.body.completed : existing.completed,
      note: typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : existing.note,
    };
    saveConfig(appConfig);
    res.json({ ok: true, tasks: appConfig.tasks });
  });

  app.delete('/api/tasks/:id', requireAdmin, (req: Request, res: Response) => {
    appConfig.tasks = appConfig.tasks.filter((t) => t.id !== req.params.id);
    saveConfig(appConfig);
    res.json({ ok: true, tasks: appConfig.tasks });
  });

  app.post('/api/tasks/:id/notify', requireAdmin, async (req: Request, res: Response) => {
    const task = appConfig.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'ไม่พบรายการตารางงานนี้ค่ะ' });
      return;
    }
    const formattedTime = task.dueDateTime.replace('T', ' ');
    const msg = `⏰ แจ้งเตือน Task & Schedule Radar (บอท chalip)\nรายการ: ${task.title}\nหมวด: ${task.category}\n📅 กำหนดเวลา: ${formattedTime}\n🔔 เตือนล่วงหน้า: ${task.remindBeforeMinutes} นาที${task.note ? `\n📝 รายละเอียด: ${task.note}` : ''}`;

    const result = await sendLinePushMessage(msg);
    if (!result.ok) {
      appendHistory({
        category: 'task',
        title: `แจ้งเตือนงาน: ${task.title}`,
        message: result.reason === 'not_configured' ? 'ยังไม่ได้ตั้งค่า LINE Token' : String(result.reason),
        channel: 'LINE',
        status: 'failed',
      });
      res.status(400).json({
        error:
          result.reason === 'not_configured'
            ? 'ยังไม่ได้ตั้งค่า LINE Token ในหน้าตั้งค่าเจ้าของแอปค่ะ'
            : `ส่งเข้า LINE ไม่สำเร็จ: ${result.reason}`,
        notificationHistory: appConfig.notificationHistory,
      });
      return;
    }

    appendHistory({
      category: 'task',
      title: `แจ้งเตือนตารางงาน: ${task.title}`,
      message: `กำหนดเวลา ${formattedTime} · เตือนล่วงหน้า ${task.remindBeforeMinutes} นาที`,
      channel: 'LINE',
      status: 'sent',
    });

    res.json({ ok: true, notificationHistory: appConfig.notificationHistory });
  });

  // Public Guestbook -> Google Sheets Webhook ONLY (never triggers LINE Messaging API)
  app.post('/api/guestbook', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const lastSentAt = visitorCooldownMap.get(clientIp) || 0;
    const elapsedSec = Math.floor((now - lastSentAt) / 1000);
    if (elapsedSec < 30) {
      res.status(429).json({
        error: `กรุณารออีก ${30 - elapsedSec} วินาทีก่อนส่งข้อความถัดไปนะคะ`,
        retryAfter: 30 - elapsedSec,
      });
      return;
    }

    const rawName = typeof req.body?.senderName === 'string' ? req.body.senderName.trim() : '';
    const rawMsg = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMsg || rawMsg.length > 500) {
      res.status(400).json({ error: 'กรุณาพิมพ์ข้อความ 1–500 ตัวอักษรค่ะ' });
      return;
    }

    const senderName = rawName ? rawName.slice(0, 60) : 'ผู้เข้าชมที่ไม่ระบุชื่อ';
    const cleanMsg = rawMsg.slice(0, 500);
    const sentAt = new Date().toISOString();
    visitorCooldownMap.set(clientIp, now);

    const sheetRes = await sendToGoogleSheet({
      senderName,
      message: cleanMsg,
      sentAt,
      source: 'Chalip Radar',
      type: 'guestbook',
    });

    const note: GuestbookNote = {
      id: crypto.randomUUID(),
      senderName,
      message: cleanMsg,
      sentAt,
      savedToSheet: sheetRes.ok,
    };
    appConfig.recentNotes = [note, ...appConfig.recentNotes].slice(0, 20);
    saveConfig(appConfig);

    if (sheetRes.ok) {
      res.json({ ok: true, savedToSheet: true });
      return;
    }

    if (sheetRes.reason === 'not_configured') {
      res.json({
        ok: true,
        savedToSheet: false,
        note: 'บันทึกข้อความลงสมุดเยี่ยมเรียบร้อยแล้วค่ะ (รอเจ้าของแอปวางลิงก์ Google Sheets Webhook เพื่อซิงก์ลง Sheet อัตโนมัติ)',
      });
      return;
    }

    res.status(502).json({ error: `ไม่สามารถบันทึกลง Google Sheets ได้ในขณะนี้ (${sheetRes.reason})` });
  });

  // Live stock quote + 5Y daily OHLCV proxy with graceful fallback signal
  app.get('/api/stock/:ticker', async (req: Request, res: Response) => {
    const ticker = String(req.params.ticker || '').trim().toUpperCase();
    if (!/^[A-Z0-9.\-^]{1,15}$/.test(ticker)) {
      res.status(400).json({ error: 'Invalid ticker format' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5y&interval=1d`;
      const upstream = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChalipRadar/1.0)',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.json({ live: false });
        return;
      }

      const data = (await upstream.json()) as {
        chart?: {
          result?: Array<{
            meta?: {
              symbol?: string;
              currency?: string;
              shortName?: string;
              longName?: string;
              regularMarketPrice?: number;
              regularMarketVolume?: number;
              chartPreviousClose?: number;
            };
            timestamp?: number[];
            indicators?: {
              quote?: Array<{
                close?: Array<number | null>;
                high?: Array<number | null>;
                low?: Array<number | null>;
                volume?: Array<number | null>;
              }>;
            };
          }>;
        };
      };

      const result = data?.chart?.result?.[0];
      const timestamps = result?.timestamp;
      const quote = result?.indicators?.quote?.[0];
      if (!result || !timestamps || !quote?.close || timestamps.length < 20) {
        res.json({ live: false });
        return;
      }

      const history: Array<{ date: string; close: number; high: number; low: number; volume: number }> = [];
      for (let i = 0; i < timestamps.length; i++) {
        const close = quote.close[i];
        if (typeof close !== 'number' || !Number.isFinite(close) || close <= 0) continue;
        const high = typeof quote.high?.[i] === 'number' && Number.isFinite(quote.high[i]!) ? quote.high[i]! : close;
        const low = typeof quote.low?.[i] === 'number' && Number.isFinite(quote.low[i]!) ? quote.low[i]! : close;
        const volume = typeof quote.volume?.[i] === 'number' && Number.isFinite(quote.volume[i]!) ? quote.volume[i]! : 0;
        const d = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
        history.push({
          date: d,
          close: Number(close.toFixed(2)),
          high: Number(high.toFixed(2)),
          low: Number(low.toFixed(2)),
          volume: Math.round(volume),
        });
      }

      if (history.length < 20) {
        res.json({ live: false });
        return;
      }

      const latest = history[history.length - 1];
      const prev = history[history.length - 2] || latest;
      const currentPrice = result.meta?.regularMarketPrice || latest.close;
      const changePct = prev.close > 0 ? ((currentPrice - prev.close) / prev.close) * 100 : 0;

      res.json({
        live: true,
        ticker: result.meta?.symbol || ticker,
        name: result.meta?.longName || result.meta?.shortName || ticker,
        currency: result.meta?.currency || (ticker.endsWith('.BK') ? 'THB' : 'USD'),
        currentPrice: Number(currentPrice.toFixed(2)),
        latestVolume: result.meta?.regularMarketVolume || latest.volume,
        changePct: Number(changePct.toFixed(2)),
        history,
      });
    } catch {
      res.json({ live: false });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chalip Radar server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
