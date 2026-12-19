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
import { AdminSettingsContent, AdminSettingsModal, UnlockModal } from './components/AdminModals';
import { LiveNotificationBanner } from './components/LiveNotificationBanner';
import { DailyMoversSummaryBar } from './components/DailyMoversSummaryBar';
import { PublicGuestbookView } from './components/PublicGuestbookView';
import {
  GLOBAL_TOP_50,
  US_TOP_50,
  buildFallbackStockData,
  getOrBuildStockMeta,
  mergeLiveTop50Items,
  registerLiveStockMeta,
} from './data/stocksData';
import type {
  AlertRule,
  AppView,
  ChartDisplayType,
  LiveNotificationItem,
  LiveQuoteSummary,
  NotificationHistoryItem,
  StockMeta,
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

import { Lock, Fingerprint, X } from 'lucide-react';
import {
  loginWithDevicePasskey,
  registerDevicePasskey,
  type PasskeySummary,
} from './utils/passkeyClient';

export default function App() {
  // Primary 4-view navigation (opens automatically on Stock Analysis + Top 50)
  const [activeView, setActiveView] = useState<AppView>('stocks');

  // Stock Radar Selection State
  const [activeTab, setActiveTab] = useState<MarketTab>('us');
  const [activeTop50Market, setActiveTop50Market] = useState<'us' | 'global'>('us');
  const [minPriceFiveOnly, setMinPriceFiveOnly] = useState<boolean>(false);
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
  const [usTop50, setUsTop50] = useState<StockMeta[]>(US_TOP_50);
  const [globalTop50, setGlobalTop50] = useState<StockMeta[]>(GLOBAL_TOP_50);
  const [top50UpdatedAt, setTop50UpdatedAt] = useState<string | null>(null);
  const [refreshingTop50, setRefreshingTop50] = useState<boolean>(false);

  // Timeframe & Chart Mode State (synced between Top Cover Chart & Analysis Panel)
  const [preset, setPreset] = useState<TimeframePreset | null>('1Y');
  const [customDays, setCustomDays] = useState<number | null>(null);
  const [customLabel, setCustomLabel] = useState<string>('1Y');
  const [chartType, setChartType] = useState<ChartDisplayType>('line');
  const [showSupportResistance, setShowSupportResistance] = useState<boolean>(true);

  // Admin & Config State (HttpOnly cookie + in-memory token so edits/reloads never log you out)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [tasks, setTasks] = useState<TaskRadarItem[]>([]);
  const [notificationHistory, setNotificationHistory] = useState<NotificationHistoryItem[]>([]);
  const [lineConfigured, setLineConfigured] = useState(false);
  const [maskedUserId, setMaskedUserId] = useState('');
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);
  const [needsPasscodeSetup, setNeedsPasscodeSetup] = useState(false);
  const [hasPasskeys, setHasPasskeys] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([]);
  const [dailyQrPasscode, setDailyQrPasscode] = useState('');
  const [dailyQrDate, setDailyQrDate] = useState('');
  const [notifications, setNotifications] = useState<LiveNotificationItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [qrDrawerModalOpen, setQrDrawerModalOpen] = useState(false);

  const isAdmin = Boolean(adminToken);

  // Track viewport width for side-by-side drawer docking
  useEffect(() => {
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const applyAdminSessionPayload = useCallback((session: Record<string, unknown>) => {
    if (typeof session.token === 'string' && session.token) {
      setAdminToken(session.token);
    }
    setLineConfigured(Boolean(session.lineConfigured));
    setMaskedUserId(typeof session.maskedUserId === 'string' ? session.maskedUserId : '');
    setHasEnvPasscode(Boolean(session.hasEnvPasscode));
    setDailyQrPasscode(typeof session.dailyQrPasscode === 'string' ? session.dailyQrPasscode : '');
    setDailyQrDate(typeof session.dailyQrDate === 'string' ? session.dailyQrDate : '');
    if (Array.isArray(session.passkeys)) {
      const list = session.passkeys as PasskeySummary[];
      setPasskeys(list);
      setHasPasskeys(list.length > 0);
    }
    if (Array.isArray(session.alerts)) setAlerts(session.alerts as AlertRule[]);
    if (Array.isArray(session.tasks)) setTasks(session.tasks as TaskRadarItem[]);
    if (Array.isArray(session.notificationHistory)) {
      setNotificationHistory(session.notificationHistory as NotificationHistoryItem[]);
    }
  }, []);

  // Bootstrap public state and silently restore active 180-day HttpOnly cookie session
  useEffect(() => {
    let active = true;

    const fetchSessionWithRetry = async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch('/api/admin/session', { credentials: 'include' });
          if (res.ok) return await res.json();
        } catch {
          // Dev server might be mid-restart
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
        }
      }
      return null;
    };

    Promise.all([
      fetch('/api/bootstrap', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetchSessionWithRetry(),
    ])
      .then(([boot, session]) => {
        if (!active) return;
        if (boot) {
          setLineConfigured(Boolean(boot.lineConfigured));
          setNeedsPasscodeSetup(Boolean(boot.needsPasscodeSetup));
          setHasPasskeys(Boolean(boot.hasPasskeys));
          if (Array.isArray(boot.alerts)) setAlerts(boot.alerts as AlertRule[]);
          if (Array.isArray(boot.tasks)) setTasks(boot.tasks as TaskRadarItem[]);
          if (Array.isArray(boot.notificationHistory)) {
            setNotificationHistory(boot.notificationHistory as NotificationHistoryItem[]);
          }
        }
        if (session?.authenticated && session.token) {
          applyAdminSessionPayload(session);
        }
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });
    return () => {
      active = false;
    };
  }, [applyAdminSessionPayload]);

  // Keep 180-day sliding cookie warm when returning to the tab
  useEffect(() => {
    if (!isAdmin) return;
    let lastPing = Date.now();
    const refreshSession = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastPing < 15 * 60 * 1000) return;
      lastPing = now;
      fetch('/api/admin/session', {
        credentials: 'include',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => {
          if (s?.authenticated && s.token) setAdminToken(s.token);
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', refreshSession);
    window.addEventListener('focus', refreshSession);
    return () => {
      document.removeEventListener('visibilitychange', refreshSession);
      window.removeEventListener('focus', refreshSession);
    };
  }, [isAdmin, adminToken]);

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
    loadTicker('NVDA');
  }, [loadTicker]);

  // Real-time stock alert & price move monitor (visible in public read-only mode)
  useEffect(() => {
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

    const activeMarketList = activeTop50Market === 'global' ? globalTop50 : usTop50;
    const topMover = [...activeMarketList]
      .filter((s) => Math.abs(s.changePct) >= 5.0)
      .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))[0];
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
  }, [alerts, stockData, dismissedIds, usTop50, globalTop50, activeTop50Market]);

  // Continuously fetch live Top 50 US & Global volume stocks every 30s + on tab focus
  const refreshTop50 = useCallback(async (force = false) => {
    setRefreshingTop50(true);
    try {
      const res = await fetch(`/api/top50${force ? '?refresh=1' : ''}`);
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json?.usTop50) && json.usTop50.length > 0) {
        const mergedUs = mergeLiveTop50Items(json.usTop50);
        registerLiveStockMeta(mergedUs);
        setUsTop50(mergedUs);
      }
      if (Array.isArray(json?.globalTop50) && json.globalTop50.length > 0) {
        const mergedGlobal = mergeLiveTop50Items(json.globalTop50);
        registerLiveStockMeta(mergedGlobal);
        setGlobalTop50(mergedGlobal);
      }
      if (typeof json?.updatedAt === 'string') {
        setTop50UpdatedAt(json.updatedAt);
      }
    } catch {
      // Keep current snapshot smoothly
    } finally {
      setRefreshingTop50(false);
    }
  }, []);

  useEffect(() => {
    void refreshTop50(false);
    let lastRefreshMs = Date.now();

    const interval = setInterval(() => {
      lastRefreshMs = Date.now();
      void refreshTop50(false);
    }, 30_000);

    const handleVisible = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastRefreshMs < 15_000) return;
      lastRefreshMs = now;
      void refreshTop50(false);
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
    };
  }, [refreshTop50]);

  // Periodic quote refresh every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      loadTicker(selectedTicker);
    }, 60_000);
    return () => clearInterval(interval);
  }, [loadTicker, selectedTicker]);

  const activeDays = customDays ?? presetToDays(preset ?? '1Y');
  const activeTimeLabel = customDays ? customLabel : preset ?? '1Y';

  const handleChangeChartType = useCallback(
    (nextType: ChartDisplayType) => {
      setChartType(nextType);
      if (nextType === 'candlestick' && activeDays >= 365) {
        setPreset('3M');
        setCustomDays(null);
      }
    },
    [activeDays]
  );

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
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Requested-With': 'ChalipRadar',
      },
    });
    if (res.ok) {
      const data = await res.json();
      applyAdminSessionPayload(data);
    }
  }, [applyAdminSessionPayload]);

  const handleClaimPasscode = async (passcode: string) => {
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ChalipRadar',
      },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'ตั้งรหัสผ่านไม่สำเร็จค่ะ');
    }
    setNeedsPasscodeSetup(false);
    applyAdminSessionPayload(data);
    await fetchAdminSettings(data.token);
  };

  const handleUnlock = async (passcode: string) => {
    const res = await fetch('/api/admin/unlock', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ChalipRadar',
      },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'รหัสลับไม่ถูกต้องค่ะ');
    }
    applyAdminSessionPayload(data);
    await fetchAdminSettings(data.token);
  };

  const handlePasskeyUnlock = async () => {
    const data = await loginWithDevicePasskey();
    applyAdminSessionPayload(data);
    if (typeof data.token === 'string') {
      await fetchAdminSettings(data.token);
    }
  };

  const handleRegisterPasskey = async () => {
    if (!adminToken) throw new Error('กรุณาปลดล็อกเจ้าของแอปก่อนค่ะ');
    const updated = await registerDevicePasskey(adminToken);
    setPasskeys(updated);
    setHasPasskeys(updated.length > 0);
  };

  const handleDeletePasskey = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/passkey/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'X-Requested-With': 'ChalipRadar',
      },
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.passkeys)) {
      setPasskeys(data.passkeys);
      setHasPasskeys(data.passkeys.length > 0);
    }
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
    fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'ChalipRadar' },
    }).catch(() => {});
    setAdminToken(null);
    setMaskedUserId('');
    setDailyQrPasscode('');
    setDailyQrDate('');
    setSettingsModalOpen(false);
  };

  const handleSelectMarketTab = (tab: MarketTab) => {
    if (tab === 'us' || tab === 'global') {
      setActiveTop50Market(tab);
    }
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
    marketDrawerOpen && !drawerCollapsed && canDockSideBySide ? effectiveDrawerWidth : 0;

  if (!sessionChecked) {
    return <div className="min-h-screen bg-[#FDF4F7]" />;
  }

  return (
    <div
      id="top"
      style={dockedRightOffset > 0 ? { paddingRight: `${dockedRightOffset}px` } : undefined}
      className={`min-h-screen bg-[#FDF4F7] text-[#33242A] flex flex-col ${
        isResizingDrawer ? 'transition-none' : 'transition-[padding] duration-200 ease-out'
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
        onOpenUnlock={() => setUnlockModalOpen(true)}
        onOpenSettings={() => {
          if (adminToken) fetchAdminSettings(adminToken);
          setSettingsModalOpen(true);
        }}
        onLockAdmin={handleLockAdmin}
        onOpenQrModal={() => setQrDrawerModalOpen(true)}
        stock={stockData}
        preset={preset}
        customDays={customDays}
        customLabel={customLabel}
        onSelectPreset={(p) => {
          setPreset(p);
          setCustomDays(null);
        }}
        chartType={chartType}
        onChangeChartType={handleChangeChartType}
        showSupportResistance={showSupportResistance}
        onToggleSupportResistance={() => setShowSupportResistance((prev) => !prev)}
        onRefreshQuote={() => loadTicker(stockData.ticker)}
        loadingTicker={loadingTicker}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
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
              alerts={alerts}
              tasks={tasks}
              notificationHistory={notificationHistory}
              onTestLine={handleTestLine}
              onOpenUnlock={() => setUnlockModalOpen(true)}
              onOpenQrModal={() => setQrDrawerModalOpen(true)}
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
            <DailyMoversSummaryBar
              activeMarket={activeTop50Market}
              onChangeMarket={(market) => {
                setActiveTop50Market(market);
                setActiveTab(market);
              }}
              usTop50={usTop50}
              globalTop50={globalTop50}
              minPriceFiveOnly={minPriceFiveOnly}
              onToggleMinPriceFive={() => setMinPriceFiveOnly((prev) => !prev)}
              selectedTicker={stockData.ticker}
              onSelectTicker={(ticker) => {
                loadTicker(ticker);
                setActiveView('stocks');
              }}
              updatedAt={top50UpdatedAt}
              isRefreshing={refreshingTop50}
              onRefresh={() => void refreshTop50(true)}
            />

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
              chartType={chartType}
              onChangeChartType={handleChangeChartType}
              showSupportResistance={showSupportResistance}
              onToggleSupportResistance={() => setShowSupportResistance((prev) => !prev)}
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
            onOpenUnlock={() => setUnlockModalOpen(true)}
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
          />
        )}

        {activeView === 'settings' &&
          (isAdmin ? (
            <AdminSettingsContent
              embedded
              lineConfigured={lineConfigured}
              maskedUserId={maskedUserId}
              hasEnvPasscode={hasEnvPasscode}
              dailyQrPasscode={dailyQrPasscode}
              dailyQrDate={dailyQrDate}
              passkeys={passkeys}
              onRegisterPasskey={handleRegisterPasskey}
              onDeletePasskey={handleDeletePasskey}
              onSaveLineSettings={handleSaveLineSettings}
              onTestLine={handleTestLine}
              onRotateDailyQr={handleRotateDailyQr}
              onNotifyDailyQr={handleNotifyDailyQr}
              onChangePasscode={handleChangePasscode}
              onLockAdmin={handleLockAdmin}
            />
          ) : (
            <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-8 text-center space-y-4 shadow-[0_1px_3px_rgba(51,36,42,0.04)]">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FDEAF1] border border-[#F0C2D3] flex items-center justify-center text-[#C73D6E]">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#33242A]">ตั้งค่าส่วนตัว (LINE Token / Passkey / PIN)</h2>
                <p className="text-xs sm:text-sm text-[#6B535D]">
                  ปลดล็อกครั้งเดียวเพื่อตั้งค่าการแจ้งเตือน LINE และเปิดใช้ปลดล็อก 1 คลิกด้วย Passkey หรือ PIN 4 หลักค่ะ
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {hasPasskeys && (
                  <button
                    type="button"
                    onClick={() => setUnlockModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D14B7B] to-[#EA7DA5] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Fingerprint className="w-4 h-4" />
                    <span>ปลดล็อกด้วย Passkey (1 คลิก)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>ปลดล็อกเข้าหน้าตั้งค่า</span>
                </button>
              </div>
            </div>
          ))}
      </main>

      <footer className="border-t border-[#F2D8E1] bg-[#FCEBF0] text-[#8F747F] py-5 px-4 text-center text-xs flex flex-wrap items-center justify-center gap-3">
        <span>Chalip Radar · ระบบเรดาร์อัจฉริยะส่วนตัว (Watchlist &amp; Task Schedule Radar)</span>
        <button
          type="button"
          onClick={() => setQrDrawerModalOpen(true)}
          className="text-[#C73D6E] hover:underline font-medium cursor-pointer"
        >
          เปิดดู QR LINE ประจำวัน
        </button>
      </footer>

      <MarketSelector
        isOpen={marketDrawerOpen}
        onClose={() => setMarketDrawerOpen(false)}
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'us' || tab === 'global') {
            setActiveTop50Market(tab);
          }
        }}
        selectedTicker={stockData.ticker}
        onSelectTicker={(ticker) => {
          loadTicker(ticker);
          if (viewportWidth < 560) {
            setMarketDrawerOpen(false);
          }
        }}
        globalTop50={globalTop50}
        usTop50={usTop50}
        loadingTicker={loadingTicker}
        drawerWidth={effectiveDrawerWidth}
        onChangeDrawerWidth={setDrawerWidth}
        isCollapsed={drawerCollapsed}
        onChangeCollapsed={setDrawerCollapsed}
        isResizing={isResizingDrawer}
        onChangeResizing={setIsResizingDrawer}
        top50UpdatedAt={top50UpdatedAt}
        refreshingTop50={refreshingTop50}
        onRefreshTop50={() => void refreshTop50(true)}
      />

      {qrDrawerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33242A]/35 backdrop-blur-xs overflow-y-auto"
          onClick={() => setQrDrawerModalOpen(false)}
        >
          <div className="relative w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setQrDrawerModalOpen(false)}
              aria-label="ปิดหน้าต่าง QR LINE"
              className="absolute right-2 top-2 z-30 p-2 rounded-full bg-[#FFFCFD]/95 border border-[#F0C2D3] text-[#8F747F] hover:text-[#C73D6E] shadow-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <PublicGuestbookView />
          </div>
        </div>
      )}

      <UnlockModal
        open={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        onUnlock={handleUnlock}
        onPasskeyUnlock={handlePasskeyUnlock}
        hasPasskeys={hasPasskeys}
        needsPasscodeSetup={needsPasscodeSetup}
        onClaimPasscode={handleClaimPasscode}
      />

      <AdminSettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        lineConfigured={lineConfigured}
        maskedUserId={maskedUserId}
        hasEnvPasscode={hasEnvPasscode}
        dailyQrPasscode={dailyQrPasscode}
        dailyQrDate={dailyQrDate}
        passkeys={passkeys}
        onRegisterPasskey={handleRegisterPasskey}
        onDeletePasskey={handleDeletePasskey}
        onSaveLineSettings={handleSaveLineSettings}
        onTestLine={handleTestLine}
        onRotateDailyQr={handleRotateDailyQr}
        onNotifyDailyQr={handleNotifyDailyQr}
        onChangePasscode={handleChangePasscode}
        onLockAdmin={handleLockAdmin}
      />
    </div>
  );
}
