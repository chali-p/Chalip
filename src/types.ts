export interface DailyBar {
  date: string; // YYYY-MM-DD
  open?: number;
  close: number;
  high: number;
  low: number;
  volume: number;
}

export interface OhlcDailyBar {
  date: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SupportResistanceLevel {
  price: number;
  type: 'resistance' | 'support';
  strength: number;
}

export interface CompanyProfileThai {
  business: string;
  leadership: string;
  strength: string;
}

export interface StockMeta {
  rank?: number;
  ticker: string;
  name: string;
  market: string;
  currency: 'USD' | 'THB' | 'JPY' | 'KRW' | 'HKD' | 'EUR' | string;
  currentPrice: number;
  latestVolume: number;
  changePct: number;
  volatility: number;
  trendSlope: number;
  profile: CompanyProfileThai;
}

export interface StockSeriesData extends StockMeta {
  history: DailyBar[];
  isLive: boolean;
  currentPe?: number | null;
  peSource?: string | null;
}

export type TimeframePreset = '1M' | '3M' | '6M' | '9M' | '1Y' | '2Y' | '3Y' | '4Y' | '5Y' | 'All';
export type CustomUnit = 'days' | 'months' | 'years';
export type ChartDisplayType = 'line' | 'candlestick';
export type Top50SortMode = 'volume' | 'change_desc' | 'change_asc';

export interface YearlyStat {
  year: number;
  low: number;
  lowDate: string;
  high: number;
  highDate: string;
  closeEnd: number;
  isCurrentYear: boolean;
}

export interface AlertRule {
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

export interface TaskRadarItem {
  id: string;
  title: string;
  category: string;
  dueDateTime: string; // ISO local datetime string e.g. 2026-11-27T09:00
  remindBeforeMinutes: number;
  active: boolean;
  completed: boolean;
  note?: string;
  createdAt: string;
}

export interface NotificationHistoryItem {
  id: string;
  category: 'watchlist' | 'task' | 'system';
  title: string;
  message: string;
  channel: 'LINE' | 'Local';
  status: 'sent' | 'logged' | 'failed';
  createdAt: string;
}

export interface LiveNotificationItem {
  id: string;
  ticker: string;
  title: string;
  message: string;
  severity: 'hit' | 'watch' | 'info';
  timestamp: string;
}

export interface LiveQuoteSummary {
  ticker: string;
  googleSymbol: string;
  companyName: string;
  currency: string;
  currentPrice: number;
  currentPe: number | null;
  source: string;
}

export type AppView = 'dashboard' | 'stocks' | 'manage' | 'settings';

