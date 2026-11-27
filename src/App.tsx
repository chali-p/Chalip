import { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { DashboardOverview } from './components/DashboardOverview';
import {
  MarketSelector,
  getInitialDrawerWidth,
  MIN_DRAWER_WIDTH,
  type MarketTab,
} from './components/MarketSelector';
import { PriceAnalysisSection } from './components/PriceAnalysisSection';
import { LineAlertsPanel } from './components/LineAlertsPanel';
import { ManageRadarView } from './components/ManageRadarView';
import { AdminSettingsContent, AdminSettingsModal, UnlockModal, type RecentNote } from './components/AdminModals';
import { LiveNotificationBanner } from './components/LiveNotificationBanner';
import { PublicGuestbookView } from './components/PublicGuestbookView';
import {
  GLOBAL_TOP_50,
  US_TOP_50,
  buildFallbackStockData,
  getOrBuildStockMeta,
} from './data/stocksData';
import type {
  AlertRule,
  AppView,
  LiveNotificationItem,
  LiveQuoteSummary,
  NotificationHistoryItem,
  StockSeriesData,
  TaskRadarItem,
  TimeframePreset,
} from './types';
import {
  computePeriodSummary,
  formatPrice,
  isAlertTriggered,
  presetToDays,
  sliceHistoryByDays,
} from './utils/stockCalculations';

export default function App() {
  // Primary 4-view navigation (opens automatically on Stock Analysis + Top 50)
  const [activeView, setActiveView] = useState<AppView>('stocks');

  // Stock Radar Selection State
  const [activeTab, setActiveTab] = useState<MarketTab>('us');
  const [marketDrawerOpen, setMarketDrawerOpen] = useState<boolean>(false);
  const [drawerWidth, setDrawerWidth] = useState<number>(getInitialDrawerWidth);
  const [drawerCollapsed, setDrawerCollapsed] = useState<boolean>(false);
  const [isResizingDrawer, setIsResizingDrawer] = useState<boolean>(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [selectedTicker, setSelectedTicker] = useState<string>('NVDA');
  const [stockData, setStockData] = useState<StockSeriesData>(() => buildFallbackStockData('NVDA'));
  const [loadingTicker, setLoadingTicker] = useState<boolean>(false);

  // Timeframe State
  const [preset, setPreset] = useState<TimeframePreset | null>('1Y');
  const [customDays, setCustomDays] = useState<number | null>(null);
  const [customLabel, setCustomLabel] = useState<string>('1Y');

  // Admin & Config State (HttpOnly cookie + in-memory token so edits/reloads never log you out)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [tasks, setTasks] = useState<TaskRadarItem[]>([]);
  const [notificationHistory, setNotificationHistory] = useState<NotificationHistoryItem[]>([]);
  const [lineConfigured, setLineConfigured] = useState(false);
  const [maskedUserId, setMaskedUserId] = useState('');
  const [sheetConfigured, setSheetConfigured] = useState(false);
  const [maskedSheetUrl, setMaskedSheetUrl] = useState('');
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [needsPasscodeSetup, setNeedsPasscodeSetup] = useState(false);
  const [dailyQrPasscode, setDailyQrPasscode] = useState('');
  const [dailyQrDate, setDailyQrDate] = useState('');
  const [recentNotes, setRecentNotes] = useState<RecentNote[]>([]);
  const [notifications, setNotifications] = useState<LiveNotificationItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const isAdmin = Boolean(adminToken);

  // Track viewport width for side-by-side drawer docking
  useEffect(() => {
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Bootstrap public state and silently restore active owner session across reloads/restarts
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/bootstrap', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch('/api/admin/session', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([boot, session]) => {
        if (!active) return;
        if (boot) {
          setAvatarDataUrl(boot.avatarDataUrl ?? null);
          setSheetConfigured(Boolean(boot.sheetConfigured));
          setLineConfigured(Boolean(boot.lineConfigured));
          setNeedsPasscodeSetup(Boolean(boot.needsPasscodeSetup));
        }
        if (session?.authenticated && session.token) {
          setAdminToken(session.token);
          setLineConfigured(Boolean(session.lineConfigured));
          setMaskedUserId(session.maskedUserId || '');
          setSheetConfigured(Boolean(session.sheetConfigured));
          setMaskedSheetUrl(session.maskedSheetUrl || '');
          setHasEnvPasscode(Boolean(session.hasEnvPasscode));
          setDailyQrPasscode(session.dailyQrPasscode || '');
          setDailyQrDate(session.dailyQrDate || '');
          if (Array.isArray(session.alerts)) setAlerts(session.alerts);
          if (Array.isArray(session.tasks)) setTasks(session.tasks);
          if (Array.isArray(session.notificationHistory)) setNotificationHistory(session.notificationHistory);
          if (Array.isArray(session.recentNotes)) setRecentNotes(session.recentNotes);
        }
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load stock series (live Yahoo Finance via backend proxy with 5Y deterministic fallback)
  const loadTicker = useCallback(async (tickerInput: string) => {
    const ticker = tickerInput.trim().toUpperCase();
    if (!ticker) return;
    setSelectedTicker(ticker);
    const fallback = buildFallbackStockData(ticker);
    setStockData(fallback);
    setLoadingTicker(true);

    try {
      const res = await fetch(`/api/stock/${encodeURIComponent(ticker)}`);
      if (res.ok) {
        const json = await res.json();
        if (json?.live && Array.isArray(json.history) && json.history.length >= 20) {
          const baseMeta = getOrBuildStockMeta(ticker);
          setStockData({
            ...baseMeta,
            ticker: json.ticker || ticker,
            name: baseMeta.name !== `${ticker} Holdings` ? baseMeta.name : json.name || ticker,
            currency: json.currency || baseMeta.currency,
            currentPrice: json.currentPrice,
            latestVolume: json.latestVolume || baseMeta.latestVolume,
            changePct: json.changePct,
            currentPe: json.currentPe ?? null,
            peSource: json.peSource ?? null,
            history: json.history,
            isLive: true,
          });
        } else if (json && (json.currentPe !== undefined || json.ticker)) {
          setStockData((prev) => ({
            ...prev,
            ticker: json.ticker || prev.ticker,
            currentPe: json.currentPe ?? prev.currentPe ?? null,
            peSource: json.peSource ?? prev.peSource ?? null,
          }));
        }
      }
    } catch {
      // Keep seamless fallback
    } finally {
      setLoadingTicker(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    loadTicker('NVDA');
  }, [isAdmin, loadTicker]);

  // Real-time stock alert & price move monitor (Private Owner Only)
  useEffect(() => {
    if (!isAdmin) {
      setNotifications([]);
      return;
    }
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const nextNotifications: LiveNotificationItem[] = [];

    for (const rule of alerts) {
      if (rule.active && rule.ticker === stockData.ticker && isAlertTriggered(rule, stockData.currentPrice)) {
        const id = `hit-${rule.id}`;
        if (!dismissedIds.has(id)) {
          nextNotifications.push({
            id,
            ticker: rule.ticker,
            title: `เรดาร์แจ้งเตือน: ${rule.ticker} เข้าใกล้/ถึงเป้าหมายแล้ว`,
            message: `ราคาปัจจุบัน ${formatPrice(stockData.currentPrice, stockData.currency)} ต่ำกว่าหรือเท่ากับเป้า ${formatPrice(rule.targetPrice, rule.currency)} (${rule.percent}%)`,
            severity: 'hit',
            timestamp: nowTime,
          });
        }
      }
    }

    const topMover = US_TOP_50.find((s) => Math.abs(s.changePct) >= 5.0);
    if (topMover) {
      const moverId = `mover-${topMover.ticker}`;
      if (!dismissedIds.has(moverId)) {
        nextNotifications.push({
          id: moverId,
          ticker: topMover.ticker,
          title: `ความเคลื่อนไหวเด่นใน Top 50: ${topMover.ticker}`,
          message: `${topMover.name} เปลี่ยนแปลง ${topMover.changePct > 0 ? '+' : ''}${topMover.changePct.toFixed(2)}% ที่ราคา ${formatPrice(topMover.currentPrice, topMover.currency)}`,
          severity: 'watch',
          timestamp: nowTime,
        });
      }
    }

    setNotifications(nextNotifications.slice(0, 2));
  }, [isAdmin, alerts, stockData, dismissedIds]);

  // Periodic quote refresh every 60s (Private Owner Only)
  useEffect(() => {
    if (!isAdmin) return;
    const interval = setInterval(() => {
      loadTicker(selectedTicker);
    }, 60_000);
    return () => clearInterval(interval);
  }, [isAdmin, loadTicker, selectedTicker]);

  const activeDays = customDays ?? presetToDays(preset ?? '1Y');
  const activeTimeLabel = customDays ? customLabel : preset ?? '1Y';
  const periodBounds = useMemo(() => {
    const sliced = sliceHistoryByDays(stockData.history, activeDays);
    return computePeriodSummary(sliced, stockData.currentPrice);
  }, [stockData, activeDays]);

  const tickerAlerts = useMemo(
    () => alerts.filter((a) => a.ticker === stockData.ticker),
    [alerts, stockData.ticker]
  );

  const fetchAdminSettings = useCallback(async (token: string) => {
    const res = await fetch('/api/admin/settings', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setLineConfigured(Boolean(data.lineConfigured));
      setMaskedUserId(data.maskedUserId || '');
      setSheetConfigured(Boolean(data.sheetConfigured));
      setMaskedSheetUrl(data.maskedSheetUrl || '');
      setHasEnvPasscode(Boolean(data.hasEnvPasscode));
      setDailyQrPasscode(data.dailyQrPasscode || '');
      setDailyQrDate(data.dailyQrDate || '');
      if (Array.isArray(data.alerts)) setAlerts(data.alerts);
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
      if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
      if (Array.isArray(data.recentNotes)) setRecentNotes(data.recentNotes);
    }
  }, []);

  const handleClaimPasscode = async (passcode: string) => {
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'ตั้งรหัสผ่านไม่สำเร็จค่ะ');
    }
    setNeedsPasscodeSetup(false);
    setAdminToken(data.token);
    setLineConfigured(Boolean(data.lineConfigured));
    setMaskedUserId(data.maskedUserId || '');
    setSheetConfigured(Boolean(data.sheetConfigured));
    setMaskedSheetUrl(data.maskedSheetUrl || '');
    setHasEnvPasscode(Boolean(data.hasEnvPasscode));
    setDailyQrPasscode(data.dailyQrPasscode || '');
    setDailyQrDate(data.dailyQrDate || '');
    if (Array.isArray(data.alerts)) setAlerts(data.alerts);
    if (Array.isArray(data.tasks)) setTasks(data.tasks);
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    setActiveView('stocks');
    await fetchAdminSettings(data.token);
  };

  const handleUnlock = async (passcode: string) => {
    const res = await fetch('/api/admin/unlock', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'รหัสลับไม่ถูกต้องค่ะ');
    }
    setAdminToken(data.token);
    setLineConfigured(Boolean(data.lineConfigured));
    setMaskedUserId(data.maskedUserId || '');
    setSheetConfigured(Boolean(data.sheetConfigured));
    setMaskedSheetUrl(data.maskedSheetUrl || '');
    setHasEnvPasscode(Boolean(data.hasEnvPasscode));
    setDailyQrPasscode(data.dailyQrPasscode || '');
    setDailyQrDate(data.dailyQrDate || '');
    if (Array.isArray(data.alerts)) setAlerts(data.alerts);
    if (Array.isArray(data.tasks)) setTasks(data.tasks);
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    setActiveView('stocks');
    await fetchAdminSettings(data.token);
  };

  const handleSaveLineSettings = async (lineChannelAccessToken: string, lineUserId: string) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ lineChannelAccessToken, lineUserId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จค่ะ');
    setLineConfigured(Boolean(data.lineConfigured));
    setMaskedUserId(data.maskedUserId || '');
  };

  const handleTestLine = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/test-line', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    if (!res.ok) throw new Error(data.error || 'ทดสอบส่งไม่สำเร็จค่ะ');
  };

  const handleSaveSheetWebhook = async (googleSheetWebhookUrl: string) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ googleSheetWebhookUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'บันทึกลิงก์ไม่สำเร็จค่ะ');
    setSheetConfigured(Boolean(data.sheetConfigured));
    setMaskedSheetUrl(data.maskedSheetUrl || '');
  };

  const handleTestSheet = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/test-sheet', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ทดสอบส่งลง Sheet ไม่สำเร็จค่ะ');
  };

  const handleSyncSheets = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/sync-sheets', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ซิงก์ลง Sheet ไม่สำเร็จค่ะ');
  };

  const handleChangePasscode = async (currentPasscode: string, newPasscode: string) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ currentPasscode, newPasscode }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'เปลี่ยนรหัสลับไม่สำเร็จค่ะ');
  };

  const handleRotateDailyQr = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/daily-qr/rotate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'สุ่มรหัสใหม่ไม่สำเร็จค่ะ');
    setDailyQrPasscode(data.dailyQrPasscode || '');
    setDailyQrDate(data.dailyQrDate || '');
  };

  const handleNotifyDailyQr = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/daily-qr/notify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    if (!res.ok) throw new Error(data.error || 'ส่งเข้า LINE ไม่สำเร็จค่ะ');
  };

  const handleUploadAvatar = async (dataUrl: string) => {
    if (!adminToken) {
      setUnlockModalOpen(true);
      return;
    }
    const res = await fetch('/api/admin/avatar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ avatarDataUrl: dataUrl }),
    });
    const data = await res.json();
    if (res.ok) {
      setAvatarDataUrl(data.avatarDataUrl ?? null);
    }
  };

  const handleResetAvatar = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/avatar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ avatarDataUrl: null }),
    });
    if (res.ok) {
      setAvatarDataUrl(null);
    }
  };

  // Watchlist Alert CRUD & Live Auto-Fetch
  const handleLookupStock = async (ticker: string): Promise<LiveQuoteSummary> => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const clean = ticker.trim();
    if (!clean) throw new Error('กรุณาพิมพ์ชื่อย่อหุ้นก่อนค่ะ');
    const res = await fetch(`/api/admin/stock-lookup/${encodeURIComponent(clean)}`, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok || !data?.quote) {
      throw new Error(data?.error || 'ไม่พบข้อมูลหุ้นนี้ค่ะ');
    }
    return data.quote as LiveQuoteSummary;
  };

  const handleRefreshAllAlerts = async (): Promise<{ updatedCount: number; sources: string[] }> => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/admin/alerts/refresh-all', {
      method: 'POST',
      credentials: 'include',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'อัปเดตข้อมูลไม่สำเร็จค่ะ');
    if (Array.isArray(data.alerts)) setAlerts(data.alerts);
    return {
      updatedCount: typeof data.updatedCount === 'number' ? data.updatedCount : 0,
      sources: Array.isArray(data.sources) ? data.sources : [],
    };
  };

  const handleCreateAlert = async (payload: {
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
    note?: string;
  }) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/alerts', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จค่ะ');
    if (Array.isArray(data.alerts)) setAlerts(data.alerts);
  };

  const handleUpdateAlert = async (id: string, patch: Partial<AlertRule>) => {
    if (!adminToken) return;
    const res = await fetch(`/api/alerts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.alerts)) setAlerts(data.alerts);
  };

  const handleDeleteAlert = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/alerts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.alerts)) setAlerts(data.alerts);
  };

  const handleNotifyAlertNow = async (id: string, currentPrice: number) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch(`/api/alerts/${encodeURIComponent(id)}/notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ currentPrice }),
    });
    const data = await res.json();
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    if (!res.ok) throw new Error(data.error || 'ส่งแจ้งเตือนไม่สำเร็จค่ะ');
  };

  // Task & Schedule Radar CRUD
  const handleCreateTask = async (payload: {
    title: string;
    category: string;
    dueDateTime: string;
    remindBeforeMinutes: number;
    note?: string;
  }) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จค่ะ');
    if (Array.isArray(data.tasks)) setTasks(data.tasks);
  };

  const handleUpdateTask = async (id: string, patch: Partial<TaskRadarItem>) => {
    if (!adminToken) return;
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.tasks)) setTasks(data.tasks);
  };

  const handleDeleteTask = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.tasks)) setTasks(data.tasks);
  };

  const handleNotifyTaskNow = async (id: string) => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}/notify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (Array.isArray(data.notificationHistory)) setNotificationHistory(data.notificationHistory);
    if (!res.ok) throw new Error(data.error || 'ส่งแจ้งเตือนไม่สำเร็จค่ะ');
  };

  const handleLockAdmin = () => {
    fetch('/api/admin/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setAdminToken(null);
    setDailyQrPasscode('');
    setDailyQrDate('');
    setAlerts([]);
    setTasks([]);
    setNotificationHistory([]);
    setRecentNotes([]);
    setMarketDrawerOpen(false);
    setSettingsModalOpen(false);
    setActiveView('stocks');
  };

  const handleSelectMarketTab = (tab: MarketTab) => {
    if (activeView === 'stocks' && marketDrawerOpen && !drawerCollapsed && activeTab === tab) {
      setMarketDrawerOpen(false);
      return;
    }
    setActiveView('stocks');
    setActiveTab(tab);
    setDrawerCollapsed(false);
    setMarketDrawerOpen(true);
  };

  const canDockSideBySide = viewportWidth >= 560;
  const effectiveDrawerWidth = canDockSideBySide
    ? Math.round(Math.min(drawerWidth, Math.max(MIN_DRAWER_WIDTH, viewportWidth - 360)))
    : Math.round(Math.min(drawerWidth, Math.max(MIN_DRAWER_WIDTH, viewportWidth - 16)));
  const dockedRightOffset =
    isAdmin && marketDrawerOpen && !drawerCollapsed && canDockSideBySide ? effectiveDrawerWidth : 0;

  if (!sessionChecked) {
    return <div className="min-h-screen bg-[#FFFDFB]" />;
  }

  return (
    <div
      id="top"
      style={dockedRightOffset > 0 ? { paddingRight: `${dockedRightOffset}px` } : undefined}
      className={`min-h-screen text-[#36222B] flex flex-col ${
        isResizingDrawer ? 'transition-none' : 'transition-[padding] duration-200 ease-out'
      } ${
        !isAdmin
          ? 'bg-gradient-to-b from-[#FFE6F0] via-[#FFF1F6] to-[#FFE9F2]'
          : 'bg-[#FFFDFB]'
      }`}
    >
      <TopBar
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        activeMarketTab={activeTab}
        marketDrawerOpen={marketDrawerOpen}
        onSelectMarketTab={handleSelectMarketTab}
        isAdmin={isAdmin}
        avatarDataUrl={avatarDataUrl}
        onOpenUnlock={() => setUnlockModalOpen(true)}
        onOpenSettings={() => {
          if (adminToken) fetchAdminSettings(adminToken);
          setSettingsModalOpen(true);
        }}
        onLockAdmin={handleLockAdmin}
        onUploadAvatar={handleUploadAvatar}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {!isAdmin ? (
          <PublicGuestbookView />
        ) : (
          <>
            <LiveNotificationBanner
              notifications={notifications}
              onDismiss={(id) => setDismissedIds((prev) => new Set(prev).add(id))}
              onSelectTicker={(ticker) => {
                loadTicker(ticker);
                setActiveView('stocks');
                setMarketDrawerOpen(false);
              }}
            />

            {activeView === 'dashboard' && (
              <>
                <DashboardOverview
                  isAdmin={isAdmin}
                  lineConfigured={lineConfigured}
                  sheetConfigured={sheetConfigured}
                  alerts={alerts}
                  tasks={tasks}
                  notificationHistory={notificationHistory}
                  onTestLine={handleTestLine}
                  onOpenUnlock={() => setUnlockModalOpen(true)}
                  onChangeView={setActiveView}
                  dailyQrPasscode={dailyQrPasscode}
                  dailyQrDate={dailyQrDate}
                />

                <LineAlertsPanel
                  stock={stockData}
                  periodLow={periodBounds.low}
                  periodHigh={periodBounds.high}
                  timeframeLabel={activeTimeLabel}
                  isAdmin={isAdmin}
                  alerts={alerts}
                  onOpenUnlock={() => setUnlockModalOpen(true)}
                  onCreateAlert={handleCreateAlert}
                  onDeleteAlert={handleDeleteAlert}
                  onNotifyAlertNow={handleNotifyAlertNow}
                />
              </>
            )}

            {activeView === 'stocks' && (
              <>
                <PriceAnalysisSection
                  stock={stockData}
                  preset={preset}
                  customDays={customDays}
                  customLabel={customLabel}
                  onSelectPreset={(p) => {
                    setPreset(p);
                    setCustomDays(null);
                  }}
                  onApplyCustom={(days, label) => {
                    setPreset(null);
                    setCustomDays(days);
                    setCustomLabel(label);
                  }}
                  onRefreshQuote={() => loadTicker(stockData.ticker)}
                  loading={loadingTicker}
                  tickerAlerts={tickerAlerts}
                />

                <LineAlertsPanel
                  stock={stockData}
                  periodLow={periodBounds.low}
                  periodHigh={periodBounds.high}
                  timeframeLabel={activeTimeLabel}
                  isAdmin={isAdmin}
                  alerts={alerts}
                  onOpenUnlock={() => setUnlockModalOpen(true)}
                  onCreateAlert={handleCreateAlert}
                  onDeleteAlert={handleDeleteAlert}
                  onNotifyAlertNow={handleNotifyAlertNow}
                />
              </>
            )}

            {activeView === 'manage' && (
              <ManageRadarView
                isAdmin={isAdmin}
                alerts={alerts}
                tasks={tasks}
                sheetConfigured={sheetConfigured}
                onOpenUnlock={() => setUnlockModalOpen(true)}
                onOpenSettings={() => setActiveView('settings')}
                onLookupStock={handleLookupStock}
                onRefreshAllAlerts={handleRefreshAllAlerts}
                onCreateAlert={handleCreateAlert}
                onUpdateAlert={handleUpdateAlert}
                onDeleteAlert={handleDeleteAlert}
                onNotifyAlertNow={handleNotifyAlertNow}
                onCreateTask={handleCreateTask}
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
                onNotifyTaskNow={handleNotifyTaskNow}
                onSyncSheets={handleSyncSheets}
              />
            )}

            {activeView === 'settings' && (
              <AdminSettingsContent
                embedded
                lineConfigured={lineConfigured}
                maskedUserId={maskedUserId}
                sheetConfigured={sheetConfigured}
                maskedSheetUrl={maskedSheetUrl}
                hasEnvPasscode={hasEnvPasscode}
                dailyQrPasscode={dailyQrPasscode}
                dailyQrDate={dailyQrDate}
                recentNotes={recentNotes}
                hasCustomAvatar={Boolean(avatarDataUrl)}
                onSaveLineSettings={handleSaveLineSettings}
                onTestLine={handleTestLine}
                onRotateDailyQr={handleRotateDailyQr}
                onNotifyDailyQr={handleNotifyDailyQr}
                onSaveSheetWebhook={handleSaveSheetWebhook}
                onTestSheet={handleTestSheet}
                onChangePasscode={handleChangePasscode}
                onResetAvatar={handleResetAvatar}
                onLockAdmin={handleLockAdmin}
              />
            )}
          </>
        )}
      </main>

      <footer
        className={`border-t py-5 px-4 text-center text-xs ${
          !isAdmin
            ? 'border-[#F4C4D7] bg-[#FFEBF3]/80 text-[#8E536B]'
            : 'border-[#F3DCE4] bg-[#FFFDFD] text-[#8C6474]'
        }`}
      >
        {isAdmin
          ? 'Chalip Radar · ระบบเรดาร์อัจฉริยะส่วนตัว (Watchlist & Task Schedule Radar)'
          : 'Chalip · ช่องทาง LINE ส่วนตัว (เปิดดูได้ด้วยรหัสลับประจำวัน)'}
      </footer>

      {isAdmin && (
        <MarketSelector
          isOpen={marketDrawerOpen}
          onClose={() => setMarketDrawerOpen(false)}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          selectedTicker={stockData.ticker}
          onSelectTicker={(ticker) => {
            loadTicker(ticker);
            if (viewportWidth < 560) {
              setMarketDrawerOpen(false);
            }
          }}
          globalTop50={GLOBAL_TOP_50}
          usTop50={US_TOP_50}
          loadingTicker={loadingTicker}
          drawerWidth={effectiveDrawerWidth}
          onChangeDrawerWidth={setDrawerWidth}
          isCollapsed={drawerCollapsed}
          onChangeCollapsed={setDrawerCollapsed}
          isResizing={isResizingDrawer}
          onChangeResizing={setIsResizingDrawer}
        />
      )}

      <UnlockModal
        open={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        onUnlock={handleUnlock}
        needsPasscodeSetup={needsPasscodeSetup}
        onClaimPasscode={handleClaimPasscode}
        avatarDataUrl={avatarDataUrl}
      />

      <AdminSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        lineConfigured={lineConfigured}
        maskedUserId={maskedUserId}
        sheetConfigured={sheetConfigured}
        maskedSheetUrl={maskedSheetUrl}
        hasEnvPasscode={hasEnvPasscode}
        dailyQrPasscode={dailyQrPasscode}
        dailyQrDate={dailyQrDate}
        recentNotes={recentNotes}
        hasCustomAvatar={Boolean(avatarDataUrl)}
        onSaveLineSettings={handleSaveLineSettings}
        onTestLine={handleTestLine}
        onRotateDailyQr={handleRotateDailyQr}
        onNotifyDailyQr={handleNotifyDailyQr}
        onSaveSheetWebhook={handleSaveSheetWebhook}
        onTestSheet={handleTestSheet}
        onChangePasscode={handleChangePasscode}
        onResetAvatar={handleResetAvatar}
        onLockAdmin={handleLockAdmin}
      />
    </div>
  );
}
