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
const ADMIN_COOKIE_NAME = 'chalip_admin_session';
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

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
  currentPe?: number | null;
  targetPe?: number | null;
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
  sessionSecret: string;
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
    referencePrice: 243.37,
    targetPrice: 135.0,
    currentPrice: 149.3,
    currentPe: 16.04,
    targetPe: 25,
    timeframeLabel: '1Y',
    active: true,
    note: 'P/E ลดลงต่ำกว่าเป้า 25 แล้ว รอจังหวะสะสม',
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'sample-pltr-15',
    ticker: 'PLTR',
    companyName: 'Palantir Technologies Inc.',
    currency: 'USD',
    mode: 'near_low',
    percent: 15,
    referencePrice: 106.38,
    targetPrice: 122.34,
    currentPrice: 163.59,
    currentPe: 115.2,
    targetPe: 40,
    timeframeLabel: '1Y',
    active: true,
    note: 'รอ P/E ย่อลงใกล้โซนเป้าหมาย',
    createdAt: '2026-11-22T10:30:00.000Z',
  },
  {
    id: 'sample-bdms-th',
    ticker: 'BDMS.BK',
    companyName: 'Bangkok Dusit Medical Services PCL',
    currency: 'THB',
    mode: 'drop_from_high',
    percent: 10,
    referencePrice: 24.5,
    targetPrice: 19.5,
    currentPrice: 20.6,
    currentPe: 21.24,
    targetPe: 18,
    timeframeLabel: '1Y',
    active: true,
    note: 'หุ้นโรงพยาบาลไทย (BKK:BDMS)',
    createdAt: '2026-11-24T08:00:00.000Z',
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
          sessionSecret:
            typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
              ? parsed.sessionSecret
              : crypto.randomBytes(32).toString('hex'),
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
        if (!parsed.dailyQrSeed || !parsed.sessionSecret) saveConfig(config);
        return config;
      }
    }
  } catch {
    // Fall through to clean initial state
  }
  const initial: StoredConfig = {
    passcodeSalt: '',
    passcodeHash: '',
    sessionSecret: crypto.randomBytes(32).toString('hex'),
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

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || appConfig.sessionSecret;
}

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
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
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

function readCookie(req: Request, name: string): string {
  const raw = req.headers.cookie;
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

function extractAdminToken(req: Request): string {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer) return bearer;
  }
  return readCookie(req, ADMIN_COOKIE_NAME);
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https') return true;
  return Boolean(req.secure);
}

function setAdminSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(ADMIN_SESSION_TTL_MS / 1000);
  const attrs = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearAdminSessionCookie(req: Request, res: Response): void {
  const attrs = [`${ADMIN_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttpsRequest(req)) {
    attrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractAdminToken(req);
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

interface LiveQuoteSummary {
  ticker: string;
  googleSymbol: string;
  companyName: string;
  currency: string;
  currentPrice: number;
  currentPe: number | null;
  source: string;
}

const KNOWN_COMPANY_NAMES: Record<string, string> = {
  NVDA: 'NVIDIA Corporation',
  PLTR: 'Palantir Technologies Inc.',
  AAPL: 'Apple Inc.',
  MSFT: 'Microsoft Corporation',
  TSLA: 'Tesla, Inc.',
  AMZN: 'Amazon.com, Inc.',
  GOOGL: 'Alphabet Inc.',
  META: 'Meta Platforms, Inc.',
  ONDS: 'Ondas Holdings Inc.',
  EOSE: 'Eos Energy Enterprises, Inc.',
  'BDMS.BK': 'Bangkok Dusit Medical Services PCL',
  'BTS.BK': 'BTS Group Holdings PCL',
  'PTT.BK': 'PTT Public Company Limited',
  'AOT.BK': 'Airports of Thailand PCL',
  'CPALL.BK': 'CP ALL Public Company Limited',
  'ADVANC.BK': 'Advanced Info Service PCL',
  'KBANK.BK': 'Kasikornbank PCL',
  'SCB.BK': 'SCB X Public Company Limited',
  'DELTA.BK': 'Delta Electronics (Thailand) PCL',
};

function normalizeTickerSymbol(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return '';

  // Support Google Finance style prefixes e.g. BKK:BDMS, SET:BDMS, NASDAQ:NVDA, NYSE:PLTR
  if (cleaned.includes(':')) {
    const [left, right] = cleaned.split(':');
    if (left === 'BKK' || left === 'SET') {
      const sym = right.replace(/\.BK$/i, '');
      return sym ? `${sym}.BK` : '';
    }
    if (right === 'BKK' || right === 'SET') {
      const sym = left.replace(/\.BK$/i, '');
      return sym ? `${sym}.BK` : '';
    }
    if (right && ['NASDAQ', 'NYSE', 'NYSEARCA', 'BATS', 'AMEX'].includes(left)) {
      return right;
    }
    if (left && ['NASDAQ', 'NYSE', 'NYSEARCA', 'BATS', 'AMEX'].includes(right)) {
      return left;
    }
    return right || left;
  }

  // Support BKK/BDMS
  if (cleaned.startsWith('BKK/') || cleaned.startsWith('SET/')) {
    const sym = cleaned.slice(4).replace(/\.BK$/i, '');
    return sym ? `${sym}.BK` : '';
  }

  return cleaned;
}

function toGoogleFinanceSymbol(ticker: string): string {
  const norm = normalizeTickerSymbol(ticker);
  if (norm.endsWith('.BK')) {
    return `BKK:${norm.slice(0, -3)}`;
  }
  return norm;
}

function cleanCompanyName(rawName: string | undefined, ticker: string): string {
  const norm = normalizeTickerSymbol(ticker);
  if (KNOWN_COMPANY_NAMES[norm] && (!rawName || rawName.includes('_'))) {
    return KNOWN_COMPANY_NAMES[norm];
  }
  const trimmed = (rawName || '').trim();
  if (!trimmed) return KNOWN_COMPANY_NAMES[norm] || norm;

  // Yahoo Finance Thai tickers often format names like "BDMS_BANGKOK DUSIT MEDICAL"
  const thaiPrefixMatch = trimmed.match(/^[A-Z0-9]{1,10}_(.+)$/);
  if (thaiPrefixMatch) {
    const base = thaiPrefixMatch[1]
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return KNOWN_COMPANY_NAMES[norm] || base;
  }

  return trimmed.slice(0, 80);
}

let yahooSessionCache: { cookie: string; crumb: string; expiresAt: number } | null = null;

async function getYahooSession(forceRefresh = false): Promise<{ cookie: string; crumb: string } | null> {
  if (!forceRefresh && yahooSessionCache && Date.now() < yahooSessionCache.expiresAt) {
    return { cookie: yahooSessionCache.cookie, crumb: yahooSessionCache.crumb };
  }

  try {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
    const c1 = new AbortController();
    const t1 = setTimeout(() => c1.abort(), 5000);
    const seedRes = await fetch('https://fc.yahoo.com', {
      headers: { 'User-Agent': ua },
      redirect: 'manual',
      signal: c1.signal,
    });
    clearTimeout(t1);

    const headersAny = seedRes.headers as unknown as { getSetCookie?: () => string[] };
    const setCookies: string[] =
      typeof headersAny.getSetCookie === 'function'
        ? headersAny.getSetCookie()
        : seedRes.headers.get('set-cookie')
        ? [seedRes.headers.get('set-cookie') as string]
        : [];

    const cookiePairs = setCookies
      .map((entry) => entry.split(';')[0]?.trim())
      .filter((pair): pair is string => Boolean(pair && pair.includes('=')));

    const cookie = cookiePairs.join('; ');
    if (!cookie) return null;

    const c2 = new AbortController();
    const t2 = setTimeout(() => c2.abort(), 5000);
    const crumbRes = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', {
      headers: {
        'User-Agent': ua,
        Cookie: cookie,
      },
      signal: c2.signal,
    });
    clearTimeout(t2);

    if (!crumbRes.ok) return null;
    const crumb = (await crumbRes.text()).trim();
    if (!crumb || crumb.startsWith('<')) return null;

    yahooSessionCache = {
      cookie,
      crumb,
      expiresAt: Date.now() + 25 * 60 * 1000,
    };
    return { cookie, crumb };
  } catch {
    return null;
  }
}

async function fetchYahooQuotes(tickers: string[]): Promise<Map<string, LiveQuoteSummary>> {
  const out = new Map<string, LiveQuoteSummary>();
  if (tickers.length === 0) return out;

  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  for (let attempt = 0; attempt < 2; attempt++) {
    const session = await getYahooSession(attempt > 0);
    if (!session) continue;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const url = `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
        tickers.join(',')
      )}&crumb=${encodeURIComponent(session.crumb)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': ua,
          Cookie: session.cookie,
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.status === 401 || res.status === 403) {
        yahooSessionCache = null;
        continue;
      }
      if (!res.ok) break;

      const json = (await res.json()) as {
        quoteResponse?: {
          result?: Array<{
            symbol?: string;
            shortName?: string;
            longName?: string;
            currency?: string;
            regularMarketPrice?: number;
            trailingPE?: number;
          }>;
        };
      };

      const rows = json?.quoteResponse?.result || [];
      for (const row of rows) {
        if (!row.symbol || typeof row.regularMarketPrice !== 'number' || !Number.isFinite(row.regularMarketPrice) || row.regularMarketPrice <= 0) {
          continue;
        }
        const norm = normalizeTickerSymbol(row.symbol);
        const peRaw = row.trailingPE;
        const currentPe =
          typeof peRaw === 'number' && Number.isFinite(peRaw) && peRaw > 0
            ? Number(peRaw.toFixed(2))
            : null;
        out.set(norm, {
          ticker: norm,
          googleSymbol: toGoogleFinanceSymbol(norm),
          companyName: cleanCompanyName(row.longName || row.shortName, norm),
          currency: (row.currency || (norm.endsWith('.BK') ? 'THB' : 'USD')).toUpperCase(),
          currentPrice: Number(row.regularMarketPrice.toFixed(2)),
          currentPe,
          source: 'Yahoo Finance',
        });
      }
      break;
    } catch {
      // Retry once or fall through
    }
  }

  return out;
}

async function fetchYahooChartQuote(ticker: string): Promise<LiveQuoteSummary | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChalipRadar/1.0)' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            symbol?: string;
            currency?: string;
            shortName?: string;
            longName?: string;
            regularMarketPrice?: number;
          };
        }>;
      };
    };

    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number' || !Number.isFinite(meta.regularMarketPrice) || meta.regularMarketPrice <= 0) {
      return null;
    }

    const norm = normalizeTickerSymbol(meta.symbol || ticker);
    return {
      ticker: norm,
      googleSymbol: toGoogleFinanceSymbol(norm),
      companyName: cleanCompanyName(meta.longName || meta.shortName, norm),
      currency: (meta.currency || (norm.endsWith('.BK') ? 'THB' : 'USD')).toUpperCase(),
      currentPrice: Number(meta.regularMarketPrice.toFixed(2)),
      currentPe: null,
      source: 'Yahoo Chart',
    };
  } catch {
    return null;
  }
}

async function fetchGoogleFinanceQuote(ticker: string): Promise<Partial<LiveQuoteSummary> | null> {
  const norm = normalizeTickerSymbol(ticker);
  const candidates = norm.endsWith('.BK')
    ? [`${norm.slice(0, -3)}:BKK`]
    : [`${norm}:NASDAQ`, `${norm}:NYSE`, `${norm}:NYSEARCA`];

  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  for (const sym of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`https://www.google.com/finance/quote/${encodeURIComponent(sym)}?hl=en`, {
        headers: { 'User-Agent': ua },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;

      const html = await res.text();
      const priceMatch = html.match(/data-last-price="([\d.,]+)"/);
      if (!priceMatch) continue;

      const price = Number(priceMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(price) || price <= 0) continue;

      const currencyMatch = html.match(/data-currency-code="([A-Z]{3})"/);
      const peMatch = html.match(/P\/E ratio[\s\S]{0,600}?class="P6K39c">([^<]+)</i);
      const nameMatch = html.match(/class="zzDege">([^<]+)</);

      let currentPe: number | null = null;
      if (peMatch && peMatch[1]) {
        const parsedPe = Number(peMatch[1].replace(/,/g, '').trim());
        if (Number.isFinite(parsedPe) && parsedPe > 0) {
          currentPe = Number(parsedPe.toFixed(2));
        }
      }

      return {
        ticker: norm,
        googleSymbol: toGoogleFinanceSymbol(norm),
        companyName: nameMatch?.[1] ? cleanCompanyName(nameMatch[1], norm) : cleanCompanyName(undefined, norm),
        currency: currencyMatch?.[1] || (norm.endsWith('.BK') ? 'THB' : 'USD'),
        currentPrice: Number(price.toFixed(2)),
        currentPe,
        source: 'Google Finance',
      };
    } catch {
      // Try next exchange candidate
    }
  }
  return null;
}

async function fetchQuotesFromGoogleSheet(tickers: string[]): Promise<Map<string, LiveQuoteSummary>> {
  const out = new Map<string, LiveQuoteSummary>();
  const { url, isConfigured } = getEffectiveSheetWebhookUrl();
  if (!isConfigured || tickers.length === 0) return out;
  const check = validateGoogleSheetWebhookUrl(url);
  if (!check.valid) return out;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'fetch_watchlist_quotes',
        type: 'fetch_watchlist_quotes',
        tickers,
        googleSymbols: tickers.map(toGoogleFinanceSymbol),
      }),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return out;

    const rawText = await response.text();
    const parsed = JSON.parse(rawText) as {
      quotes?:
        | Record<string, { price?: unknown; currentPrice?: unknown; pe?: unknown; currentPe?: unknown; name?: unknown; companyName?: unknown; currency?: unknown }>
        | Array<{ symbol?: unknown; ticker?: unknown; price?: unknown; currentPrice?: unknown; pe?: unknown; currentPe?: unknown; name?: unknown; companyName?: unknown; currency?: unknown }>;
    };

    const rawQuotes = parsed?.quotes;
    if (!rawQuotes) return out;

    const entries: Array<[string, Record<string, unknown>]> = Array.isArray(rawQuotes)
      ? rawQuotes
          .filter((item) => item && (typeof item.ticker === 'string' || typeof item.symbol === 'string'))
          .map((item) => [String(item.ticker || item.symbol), item as Record<string, unknown>])
      : Object.entries(rawQuotes).map(([k, v]) => [k, (v || {}) as Record<string, unknown>]);

    for (const [sym, item] of entries) {
      const norm = normalizeTickerSymbol(sym);
      if (!norm) continue;
      const priceVal = Number(item.currentPrice ?? item.price);
      if (!Number.isFinite(priceVal) || priceVal <= 0) continue;
      const peRaw = item.currentPe ?? item.pe;
      const peNum = peRaw === null || peRaw === undefined || peRaw === '' || peRaw === 'N/A' ? NaN : Number(peRaw);
      const currentPe = Number.isFinite(peNum) && peNum > 0 ? Number(peNum.toFixed(2)) : null;

      out.set(norm, {
        ticker: norm,
        googleSymbol: toGoogleFinanceSymbol(norm),
        companyName: cleanCompanyName(
          typeof (item.companyName || item.name) === 'string' ? String(item.companyName || item.name) : undefined,
          norm
        ),
        currency:
          typeof item.currency === 'string' && item.currency.trim()
            ? item.currency.trim().toUpperCase().slice(0, 8)
            : norm.endsWith('.BK')
            ? 'THB'
            : 'USD',
        currentPrice: Number(priceVal.toFixed(2)),
        currentPe,
        source: 'Google Sheets (=GOOGLEFINANCE)',
      });
    }
  } catch {
    // Graceful fallback to Yahoo Finance / Google Finance if Sheet does not implement fetch_watchlist_quotes
  }

  return out;
}

async function lookupLiveStockSummaries(rawTickers: string[]): Promise<Map<string, LiveQuoteSummary>> {
  const uniqueTickers = Array.from(
    new Set(
      rawTickers
        .map((t) => normalizeTickerSymbol(t))
        .filter((t) => /^[A-Z0-9.\-^]{1,18}$/.test(t))
    )
  );
  const result = new Map<string, LiveQuoteSummary>();
  if (uniqueTickers.length === 0) return result;

  // 1) Optional Google Sheets (=GOOGLEFINANCE) takes priority when configured & responsive
  const sheetQuotes = await fetchQuotesFromGoogleSheet(uniqueTickers);
  for (const [k, v] of sheetQuotes.entries()) {
    result.set(k, v);
  }

  // 2) Batch-fetch remaining tickers from Yahoo Finance (with crumb session)
  const missingForYahoo = uniqueTickers.filter((t) => !result.has(t));
  if (missingForYahoo.length > 0) {
    const yahooQuotes = await fetchYahooQuotes(missingForYahoo);
    for (const [k, v] of yahooQuotes.entries()) {
      result.set(k, v);
    }
  }

  // 3) Fallback per ticker for any missing price OR missing P/E (Yahoo Chart + Google Finance)
  await Promise.all(
    uniqueTickers.map(async (ticker) => {
      const existing = result.get(ticker);
      if (existing && existing.currentPrice > 0 && existing.currentPe !== null) {
        return;
      }

      let current = existing ?? null;
      if (!current) {
        current = await fetchYahooChartQuote(ticker);
      }

      // If still missing price or missing P/E, try Google Finance HTML quote page
      if (!current || current.currentPe === null) {
        const gf = await fetchGoogleFinanceQuote(ticker);
        if (gf && typeof gf.currentPrice === 'number' && gf.currentPrice > 0) {
          if (!current) {
            current = {
              ticker,
              googleSymbol: toGoogleFinanceSymbol(ticker),
              companyName: gf.companyName || cleanCompanyName(undefined, ticker),
              currency: gf.currency || (ticker.endsWith('.BK') ? 'THB' : 'USD'),
              currentPrice: gf.currentPrice,
              currentPe: gf.currentPe ?? null,
              source: 'Google Finance',
            };
          } else if (current.currentPe === null && gf.currentPe !== undefined && gf.currentPe !== null) {
            current = {
              ...current,
              currentPe: gf.currentPe,
              source: `${current.source} + Google Finance`,
            };
          }
        }
      }

      if (current) {
        result.set(ticker, current);
      }
    })
  );

  return result;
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
    setAdminSessionCookie(req, res, token);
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

  // Restore existing admin session across page refreshes & dev-server restarts
  app.get('/api/admin/session', (req: Request, res: Response) => {
    const token = extractAdminToken(req);
    if (!token || !verifyAdminToken(token)) {
      res.json({ authenticated: false });
      return;
    }
    const refreshedToken = signAdminToken();
    setAdminSessionCookie(req, res, refreshedToken);
    const line = getEffectiveLineCredentials();
    const sheet = getEffectiveSheetWebhookUrl();
    const dailyQrDate = getBangkokDateString();
    res.json({
      authenticated: true,
      token: refreshedToken,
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

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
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
    setAdminSessionCookie(req, res, token);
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
  const sanitizeOptionalPe = (raw: unknown): number | null => {
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Number(Math.min(9999, n).toFixed(2));
  };

  app.get('/api/admin/stock-lookup/:ticker', requireAdmin, async (req: Request, res: Response) => {
    const raw = String(req.params.ticker || '');
    const ticker = normalizeTickerSymbol(raw);
    if (!ticker || !/^[A-Z0-9.\-^]{1,18}$/.test(ticker)) {
      res.status(400).json({ error: 'รูปแบบชื่อย่อหุ้นไม่ถูกต้องค่ะ (ตัวอย่าง: NVDA, PLTR, BKK:BDMS)' });
      return;
    }

    const found = await lookupLiveStockSummaries([ticker]);
    const quote = found.get(ticker);
    if (!quote) {
      res.status(404).json({
        error: `ไม่พบข้อมูลหุ้น "${raw.trim().toUpperCase()}" ค่ะ ลองตรวจสอบชื่อย่ออีกครั้ง (หุ้นไทยใช้ เช่น BKK:BDMS หรือ BDMS.BK)`,
      });
      return;
    }

    res.json({ ok: true, quote });
  });

  app.post('/api/admin/alerts/refresh-all', requireAdmin, async (_req: Request, res: Response) => {
    if (appConfig.alerts.length === 0) {
      res.json({ ok: true, updatedCount: 0, alerts: appConfig.alerts, sources: [] });
      return;
    }

    const tickers = appConfig.alerts.map((a) => normalizeTickerSymbol(a.ticker));
    const quoteMap = await lookupLiveStockSummaries(tickers);
    let updatedCount = 0;
    const sources = new Set<string>();

    appConfig.alerts = appConfig.alerts.map((rule) => {
      const norm = normalizeTickerSymbol(rule.ticker);
      const quote = quoteMap.get(norm);
      if (!quote) return rule;
      updatedCount += 1;
      sources.add(quote.source);
      const shouldReplaceName =
        !rule.companyName ||
        rule.companyName.toUpperCase() === rule.ticker.toUpperCase() ||
        rule.companyName.toUpperCase().startsWith(`${norm.replace(/\.BK$/i, '')}_`);
      return {
        ...rule,
        ticker: norm,
        companyName: shouldReplaceName ? quote.companyName : rule.companyName,
        currency: quote.currency || rule.currency,
        currentPrice: quote.currentPrice,
        currentPe: quote.currentPe,
      };
    });

    saveConfig(appConfig);
    res.json({
      ok: true,
      updatedCount,
      alerts: appConfig.alerts,
      sources: Array.from(sources),
    });
  });

  app.post('/api/alerts', requireAdmin, (req: Request, res: Response) => {
    const ticker = normalizeTickerSymbol(typeof req.body?.ticker === 'string' ? req.body.ticker : '');
    const companyName = typeof req.body?.companyName === 'string' ? req.body.companyName.trim().slice(0, 80) : ticker;
    const currency = typeof req.body?.currency === 'string' ? req.body.currency.trim().slice(0, 8) : ticker.endsWith('.BK') ? 'THB' : 'USD';
    const mode = req.body?.mode === 'near_low' ? 'near_low' : 'drop_from_high';
    const percent = Number(req.body?.percent);
    const referencePrice = Number(req.body?.referencePrice);
    const targetPrice = Number(req.body?.targetPrice);
    const currentPrice = Number(req.body?.currentPrice);
    const currentPe = sanitizeOptionalPe(req.body?.currentPe);
    const targetPe = sanitizeOptionalPe(req.body?.targetPe);
    const timeframeLabel = typeof req.body?.timeframeLabel === 'string' ? req.body.timeframeLabel.trim().slice(0, 20) : '1Y';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

    if (!/^[A-Z0-9.\-^]{1,18}$/.test(ticker)) {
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
      currentPe,
      targetPe,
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
    const nextCurrentPe =
      req.body?.currentPe !== undefined ? sanitizeOptionalPe(req.body.currentPe) : existing.currentPe;
    const nextTargetPe =
      req.body?.targetPe !== undefined ? sanitizeOptionalPe(req.body.targetPe) : existing.targetPe;

    if (!Number.isFinite(nextPercent) || nextPercent <= 0 || nextPercent >= 100 || !Number.isFinite(nextTarget) || nextTarget <= 0) {
      res.status(400).json({ error: 'ค่าเป้าหมายไม่ถูกต้องค่ะ' });
      return;
    }

    appConfig.alerts[idx] = {
      ...existing,
      percent: Number(nextPercent.toFixed(2)),
      targetPrice: Number(nextTarget.toFixed(2)),
      currentPe: nextCurrentPe,
      targetPe: nextTargetPe,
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
    const peReached =
      typeof rule.currentPe === 'number' &&
      rule.currentPe > 0 &&
      typeof rule.targetPe === 'number' &&
      rule.targetPe > 0 &&
      rule.currentPe <= rule.targetPe;
    const modeText =
      rule.mode === 'drop_from_high'
        ? `ย่อตัวลง ${rule.percent}% จากจุดสูงสุด (${sym}${rule.referencePrice.toFixed(2)})`
        : `ลงมาใกล้จุดต่ำสุดในระยะ ${rule.percent}% (ฐาน ${sym}${rule.referencePrice.toFixed(2)})`;
    const peText =
      typeof rule.currentPe === 'number' && rule.currentPe > 0
        ? `\n📊 ค่า P/E ปัจจุบัน: ${rule.currentPe} เท่า (คืนทุน ~${rule.currentPe} ปี)${
            typeof rule.targetPe === 'number' && rule.targetPe > 0
              ? peReached
                ? ` ✅ ลดลงต่ำกว่าเป้า P/E ${rule.targetPe} แล้วค่ะ!`
                : ` · เป้าหมาย P/E ≤ ${rule.targetPe}`
              : ''
          }`
        : '';
    const msg = `📡 แจ้งเตือน Watchlist Radar (บอท chalip)\nหุ้น: ${rule.ticker} (${rule.companyName})\nเงื่อนไข: ${modeText}\n🎯 ราคาเป้าหมาย: ${sym}${rule.targetPrice.toFixed(2)}\n📍 ราคาล่าสุด: ${sym}${currentPrice.toFixed(2)}${peText}${rule.note ? `\n📝 โน้ต: ${rule.note}` : ''}`;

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
      title: peReached ? `แจ้งเตือน P/E หุ้น ${rule.ticker} เข้า LINE` : `แจ้งเตือนหุ้น ${rule.ticker} เข้า LINE`,
      message: peReached
        ? `P/E ${rule.currentPe} ≤ เป้า ${rule.targetPe} · คืนทุน ~${rule.currentPe} ปี`
        : `${modeText} · เป้า ${sym}${rule.targetPrice.toFixed(2)}`,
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

  // Live stock quote + 5Y daily OHLCV proxy + live P/E with graceful fallback signal
  app.get('/api/stock/:ticker', async (req: Request, res: Response) => {
    const ticker = normalizeTickerSymbol(String(req.params.ticker || ''));
    if (!/^[A-Z0-9.\-^]{1,18}$/.test(ticker)) {
      res.status(400).json({ error: 'Invalid ticker format' });
      return;
    }

    const pePromise = lookupLiveStockSummaries([ticker])
      .then((m) => m.get(ticker) ?? null)
      .catch(() => null);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5y&interval=1d`;
      const [upstream, liveQuote] = await Promise.all([
        fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; ChalipRadar/1.0)',
          },
          signal: controller.signal,
        }).catch(() => null),
        pePromise,
      ]);
      clearTimeout(timeout);

      if (!upstream || !upstream.ok) {
        res.json({
          live: false,
          ticker,
          currentPe: liveQuote?.currentPe ?? null,
          peSource: liveQuote?.source ?? null,
        });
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
        res.json({
          live: false,
          ticker,
          currentPe: liveQuote?.currentPe ?? null,
          peSource: liveQuote?.source ?? null,
        });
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
        res.json({
          live: false,
          ticker,
          currentPe: liveQuote?.currentPe ?? null,
          peSource: liveQuote?.source ?? null,
        });
        return;
      }

      const latest = history[history.length - 1];
      const prev = history[history.length - 2] || latest;
      const currentPrice = result.meta?.regularMarketPrice || latest.close;
      const changePct = prev.close > 0 ? ((currentPrice - prev.close) / prev.close) * 100 : 0;

      res.json({
        live: true,
        ticker: result.meta?.symbol || ticker,
        name: cleanCompanyName(result.meta?.longName || result.meta?.shortName, ticker),
        currency: result.meta?.currency || (ticker.endsWith('.BK') ? 'THB' : 'USD'),
        currentPrice: Number(currentPrice.toFixed(2)),
        latestVolume: result.meta?.regularMarketVolume || latest.volume,
        changePct: Number(changePct.toFixed(2)),
        currentPe: liveQuote?.currentPe ?? null,
        peSource: liveQuote?.source ?? null,
        history,
      });
    } catch {
      const liveQuote = await pePromise;
      res.json({
        live: false,
        ticker,
        currentPe: liveQuote?.currentPe ?? null,
        peSource: liveQuote?.source ?? null,
      });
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
