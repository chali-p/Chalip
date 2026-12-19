import type {
  AlertRule,
  CustomUnit,
  DailyBar,
  OhlcDailyBar,
  StockMeta,
  SupportResistanceLevel,
  TimeframePreset,
  Top50SortMode,
  YearlyStat,
} from '../types';

export function getCurrencySymbol(currency: string): string {
  switch (currency) {
    case 'THB':
      return '฿';
    case 'JPY':
      return '¥';
    case 'KRW':
      return '₩';
    case 'HKD':
      return 'HK$';
    case 'EUR':
      return '€';
    default:
      return '$';
  }
}

export function formatPrice(value: number, currency: string): string {
  const sym = getCurrencySymbol(currency);
  if (currency === 'KRW' || currency === 'JPY') {
    return `${sym}${Math.round(value).toLocaleString('en-US')}`;
  }
  return `${sym}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatVolume(vol: number): string {
  if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(2)}B`;
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toLocaleString('en-US');
}

const THAI_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatThaiShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${THAI_MONTHS[m - 1] || ''} ${y}`;
}

export function sliceHistoryByDays(history: DailyBar[], days: number): DailyBar[] {
  if (history.length === 0) return [];
  if (days >= 3650) return history;
  const clampedDays = Math.min(Math.max(days, 1), 1826);
  const lastDate = new Date(`${history[history.length - 1].date}T00:00:00Z`);
  const cutoff = new Date(lastDate);
  cutoff.setUTCDate(cutoff.getUTCDate() - clampedDays);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const sliced = history.filter((bar) => bar.date >= cutoffStr);
  return sliced.length >= 2 ? sliced : history.slice(-Math.min(history.length, 5));
}

export function presetToDays(preset: TimeframePreset): number {
  switch (preset) {
    case '1M':
      return 30;
    case '3M':
      return 91;
    case '6M':
      return 183;
    case '9M':
      return 274;
    case '1Y':
      return 365;
    case '2Y':
      return 730;
    case '3Y':
      return 1095;
    case '4Y':
      return 1460;
    case '5Y':
      return 1825;
    case 'All':
      return 3650;
  }
}

export function customToDays(value: number, unit: CustomUnit): { days: number; clamped: boolean; label: string } {
  const safeVal = Math.max(1, Math.round(value));
  let rawDays = safeVal;
  if (unit === 'months') rawDays = safeVal * 30;
  if (unit === 'years') rawDays = safeVal * 365;

  const clamped = rawDays > 1825;
  const days = Math.min(rawDays, 1825);
  const unitThai = unit === 'days' ? 'วัน' : unit === 'months' ? 'เดือน' : 'ปี';
  const label = clamped ? '5 ปี (สูงสุด)' : `${safeVal} ${unitThai}`;
  return { days, clamped, label };
}

export interface PeriodSummary {
  low: number;
  lowDate: string;
  high: number;
  highDate: string;
  positionPct: number;
  nearLowPct: number;
  nearHighPct: number;
  aboveLowPct: number;
  belowHighPct: number;
}

export function computePeriodSummary(bars: DailyBar[], currentPrice: number): PeriodSummary {
  if (bars.length === 0) {
    return {
      low: currentPrice,
      lowDate: '2026-11-26',
      high: currentPrice,
      highDate: '2026-11-26',
      positionPct: 50,
      nearLowPct: 50,
      nearHighPct: 50,
      aboveLowPct: 0,
      belowHighPct: 0,
    };
  }
  let low = Infinity;
  let lowDate = bars[0].date;
  let high = -Infinity;
  let highDate = bars[0].date;

  for (const bar of bars) {
    if (bar.low < low) {
      low = bar.low;
      lowDate = bar.date;
    }
    if (bar.high > high) {
      high = bar.high;
      highDate = bar.date;
    }
  }

  // Ensure currentPrice fits smoothly within bounds if it's the latest quote
  const effectiveLow = Math.min(low, currentPrice);
  const effectiveHigh = Math.max(high, currentPrice);
  const span = effectiveHigh - effectiveLow;
  const positionPct = span > 0 ? Math.min(100, Math.max(0, ((currentPrice - effectiveLow) / span) * 100)) : 50;
  const nearHighPct = positionPct;
  const nearLowPct = 100 - positionPct;
  const aboveLowPct = effectiveLow > 0 ? Math.max(0, ((currentPrice - effectiveLow) / effectiveLow) * 100) : 0;
  const belowHighPct = effectiveHigh > 0 ? Math.max(0, ((effectiveHigh - currentPrice) / effectiveHigh) * 100) : 0;

  return {
    low: effectiveLow,
    lowDate,
    high: effectiveHigh,
    highDate,
    positionPct,
    nearLowPct,
    nearHighPct,
    aboveLowPct,
    belowHighPct,
  };
}

export function computeYearlyBreakdown(bars: DailyBar[], currentYear = 2026): YearlyStat[] {
  const byYear = new Map<number, YearlyStat>();

  for (const bar of bars) {
    const year = Number(bar.date.slice(0, 4));
    if (!year) continue;
    const existing = byYear.get(year);
    if (!existing) {
      byYear.set(year, {
        year,
        low: bar.low,
        lowDate: bar.date,
        high: bar.high,
        highDate: bar.date,
        closeEnd: bar.close,
        isCurrentYear: year === currentYear,
      });
    } else {
      if (bar.low < existing.low) {
        existing.low = bar.low;
        existing.lowDate = bar.date;
      }
      if (bar.high > existing.high) {
        existing.high = bar.high;
        existing.highDate = bar.date;
      }
      existing.closeEnd = bar.close;
    }
  }

  return Array.from(byYear.values()).sort((a, b) => a.year - b.year);
}

export function isAlertTriggered(rule: AlertRule, currentPrice: number): boolean {
  if (rule.mode === 'drop_from_high') {
    return currentPrice <= rule.targetPrice;
  }
  return currentPrice <= rule.targetPrice;
}

export const PE_GAUGE_MAX = 40;

export function formatPeNumber(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export function getPeVisual(currentPe?: number | null) {
  if (currentPe === null || currentPe === undefined || !Number.isFinite(currentPe) || currentPe <= 0) {
    return {
      hasPe: false,
      label: 'N/A · ยังขาดทุน',
      badgeClass: 'bg-[#FCEFF3] text-[#6B535D] border-[#ECC7D4]',
      dotClass: 'bg-[#8F747F]',
      summaryText: 'บริษัทยังขาดทุน (ยังคำนวณระยะเวลาคืนทุนไม่ได้)',
      gaugePct: null as number | null,
    };
  }

  const gaugePct = Math.min(100, Math.max(0, (currentPe / PE_GAUGE_MAX) * 100));
  const yearsText = `ใช้เวลาคืนทุนประมาณ ${formatPeNumber(currentPe)} ปี`;

  if (currentPe < 15) {
    return {
      hasPe: true,
      label: 'ราคาถูก/คืนทุนไว',
      badgeClass: 'bg-[#EEF5F0] text-[#356349] border-[#C5DEC9]',
      dotClass: 'bg-[#4F755F]',
      summaryText: yearsText,
      gaugePct,
    };
  }
  if (currentPe <= 25) {
    return {
      hasPe: true,
      label: 'ราคากลางๆ',
      badgeClass: 'bg-[#FAF4E6] text-[#8A6222] border-[#E7D6AC]',
      dotClass: 'bg-[#C4923B]',
      summaryText: yearsText,
      gaugePct,
    };
  }
  return {
    hasPe: true,
    label: 'ราคาเริ่มแพง',
    badgeClass: 'bg-[#FCEEEF] text-[#9E3B4D] border-[#ECC5CC]',
    dotClass: 'bg-[#BA5265]',
    summaryText: yearsText,
    gaugePct,
  };
}

function deterministicUnitHash(seedText: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Normalizes daily bars into full OHLC candles.
 * If incoming bars only contain `close` (or missing `open` / flat `high`/`low`),
 * synthesizes realistic Open, High, Low values deterministically from neighboring closes & volatility.
 */
export function ensureDailyOhlc(
  bars: DailyBar[],
  currentPrice?: number,
  volatilityHint = 0.022
): OhlcDailyBar[] {
  if (bars.length === 0) return [];
  const safeVol = Number.isFinite(volatilityHint) && volatilityHint > 0 ? volatilityHint : 0.022;

  return bars.map((bar, idx) => {
    const isLast = idx === bars.length - 1;
    const rawClose =
      isLast && typeof currentPrice === 'number' && Number.isFinite(currentPrice) && currentPrice > 0
        ? currentPrice
        : bar.close;
    const close = Number.isFinite(rawClose) && rawClose > 0 ? rawClose : 1;
    const prevClose =
      idx > 0 && Number.isFinite(bars[idx - 1].close) && bars[idx - 1].close > 0
        ? bars[idx - 1].close
        : close;

    const u1 = deterministicUnitHash(`${bar.date}:o:${idx}`);
    const u2 = deterministicUnitHash(`${bar.date}:h:${idx}`);
    const u3 = deterministicUnitHash(`${bar.date}:l:${idx}`);

    let open: number;
    if (typeof bar.open === 'number' && Number.isFinite(bar.open) && bar.open > 0) {
      open = bar.open;
    } else {
      const dailyMove = close - prevClose;
      const impliedRange = Math.max(Math.abs(dailyMove), close * safeVol * 0.75);
      const gapRatio = (u1 - 0.5) * 0.45;
      open = Math.max(0.01, prevClose + gapRatio * impliedRange);
      // Avoid zero-body flat candles when close === prevClose
      if (Math.abs(close - open) < close * 0.0012) {
        open = Math.max(0.01, close * (1 + (u1 >= 0.5 ? -1 : 1) * safeVol * 0.32));
      }
    }

    const rawHigh = typeof bar.high === 'number' && Number.isFinite(bar.high) && bar.high > 0 ? bar.high : close;
    const rawLow = typeof bar.low === 'number' && Number.isFinite(bar.low) && bar.low > 0 ? bar.low : close;
    const baseTop = Math.max(open, close);
    const baseBottom = Math.min(open, close);

    const needsSyntheticWick = rawHigh <= baseTop && rawLow >= baseBottom;
    const wickBudget = Math.max(Math.abs(close - open) * 0.55, close * safeVol * 0.6);

    const high =
      rawHigh > baseTop
        ? rawHigh
        : Number((baseTop + wickBudget * (needsSyntheticWick ? 0.35 + u2 * 0.65 : 0)).toFixed(2));
    const low =
      rawLow < baseBottom
        ? rawLow
        : Number(
            Math.max(0.01, baseBottom - wickBudget * (needsSyntheticWick ? 0.35 + u3 * 0.65 : 0)).toFixed(2)
          );

    return {
      date: bar.date,
      open: Number(open.toFixed(2)),
      high: Number(Math.max(high, baseTop).toFixed(2)),
      low: Number(Math.max(0.01, Math.min(low, baseBottom)).toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Number.isFinite(bar.volume) ? bar.volume : 0,
    };
  });
}

/**
 * Automatically detects 1-2 key Resistance levels and 1-2 key Support levels
 * from the currently visible OHLC price bars.
 */
export function computeSupportResistanceLevels(
  bars: OhlcDailyBar[],
  currentPrice: number
): { resistances: SupportResistanceLevel[]; supports: SupportResistanceLevel[] } {
  if (bars.length < 4) {
    return { resistances: [], supports: [] };
  }

  let periodHigh = -Infinity;
  let periodLow = Infinity;
  for (const b of bars) {
    if (b.high > periodHigh) periodHigh = b.high;
    if (b.low < periodLow) periodLow = b.low;
  }
  const effectiveHigh = Math.max(periodHigh, currentPrice);
  const effectiveLow = Math.min(periodLow, currentPrice);
  const span = effectiveHigh - effectiveLow;
  if (!Number.isFinite(span) || span <= 0) {
    return { resistances: [], supports: [] };
  }

  const swingWindow = Math.max(2, Math.min(6, Math.floor(bars.length / 16)));
  const clusterTol = Math.max(span * 0.045, currentPrice * 0.012);
  const minVisualGap = span * 0.09;

  interface Candidate {
    price: number;
    score: number;
  }

  const highCandidates: Candidate[] = [{ price: periodHigh, score: 2.2 }];
  const lowCandidates: Candidate[] = [{ price: periodLow, score: 2.2 }];

  for (let i = 1; i < bars.length - 1; i++) {
    const start = Math.max(0, i - swingWindow);
    const end = Math.min(bars.length - 1, i + swingWindow);

    let isSwingHigh = true;
    let isSwingLow = true;
    for (let j = start; j <= end; j++) {
      if (j === i) continue;
      if (bars[j].high > bars[i].high) isSwingHigh = false;
      if (bars[j].low < bars[i].low) isSwingLow = false;
      if (!isSwingHigh && !isSwingLow) break;
    }

    const recencyWeight = 1 + (i / bars.length) * 0.6;
    if (isSwingHigh) {
      highCandidates.push({ price: bars[i].high, score: 1.5 * recencyWeight });
    }
    if (isSwingLow) {
      lowCandidates.push({ price: bars[i].low, score: 1.5 * recencyWeight });
    }
  }

  const clusterCandidates = (candidates: Candidate[], isResistance: boolean): SupportResistanceLevel[] => {
    const clusters: Array<{ sumWeightedPrice: number; totalWeight: number; count: number }> = [];
    const sorted = [...candidates].sort((a, b) => (isResistance ? b.price - a.price : a.price - b.price));

    for (const c of sorted) {
      let targetCluster = clusters.find(
        (cl) => Math.abs(cl.sumWeightedPrice / cl.totalWeight - c.price) <= clusterTol
      );
      if (!targetCluster) {
        clusters.push({
          sumWeightedPrice: c.price * c.score,
          totalWeight: c.score,
          count: 1,
        });
      } else {
        targetCluster.sumWeightedPrice += c.price * c.score;
        targetCluster.totalWeight += c.score;
        targetCluster.count += 1;
      }
    }

    return clusters
      .map((cl) => ({
        price: Number((cl.sumWeightedPrice / cl.totalWeight).toFixed(2)),
        type: (isResistance ? 'resistance' : 'support') as 'resistance' | 'support',
        strength: cl.totalWeight + cl.count * 0.6,
      }))
      .sort((a, b) => b.strength - a.strength);
  };

  const allRes = clusterCandidates(highCandidates, true);
  const allSup = clusterCandidates(lowCandidates, false);

  // Prefer resistance above (or near-above) current price, fallback to highest swing
  const pickedRes: SupportResistanceLevel[] = [];
  const resPreferred = [
    ...allRes.filter((r) => r.price >= currentPrice * 0.995),
    ...allRes.filter((r) => r.price < currentPrice * 0.995),
  ];
  for (const r of resPreferred) {
    if (pickedRes.every((p) => Math.abs(p.price - r.price) >= minVisualGap)) {
      pickedRes.push(r);
      if (pickedRes.length >= 2) break;
    }
  }
  pickedRes.sort((a, b) => b.price - a.price);

  // Prefer support below (or near-below) current price, avoid colliding with resistance lines
  const pickedSup: SupportResistanceLevel[] = [];
  const supPreferred = [
    ...allSup.filter((s) => s.price <= currentPrice * 1.005),
    ...allSup.filter((s) => s.price > currentPrice * 1.005),
  ];
  for (const s of supPreferred) {
    const clearOfRes = pickedRes.every((r) => Math.abs(r.price - s.price) >= minVisualGap);
    const clearOfSup = pickedSup.every((p) => Math.abs(p.price - s.price) >= minVisualGap);
    if (clearOfRes && clearOfSup) {
      pickedSup.push(s);
      if (pickedSup.length >= 2) break;
    }
  }
  pickedSup.sort((a, b) => a.price - b.price);

  return {
    resistances: pickedRes,
    supports: pickedSup,
  };
}

export interface DailyMoversResult {
  gainer: StockMeta | null;
  loser: StockMeta | null;
  candidateCount: number;
}

/**
 * Computes Top Gainer (highest daily changePct) and Top Loser (lowest daily changePct)
 * from a Top 50 list, optionally excluding penny stocks priced below $5.
 */
export function computeDailyMovers(
  stocks: StockMeta[],
  minPriceFiveOnly: boolean
): DailyMoversResult {
  const pool = minPriceFiveOnly
    ? stocks.filter((s) => Number.isFinite(s.currentPrice) && s.currentPrice >= 5)
    : stocks;

  if (pool.length === 0) {
    return { gainer: null, loser: null, candidateCount: 0 };
  }

  let gainer = pool[0];
  let loser = pool[0];

  for (let i = 1; i < pool.length; i++) {
    const candidate = pool[i];
    if (
      candidate.changePct > gainer.changePct ||
      (candidate.changePct === gainer.changePct && candidate.latestVolume > gainer.latestVolume)
    ) {
      gainer = candidate;
    }
    if (
      candidate.changePct < loser.changePct ||
      (candidate.changePct === loser.changePct && candidate.latestVolume > loser.latestVolume)
    ) {
      loser = candidate;
    }
  }

  return {
    gainer,
    loser,
    candidateCount: pool.length,
  };
}

/**
 * Sorts a Top 50 stock list by volume rank (default) or daily change percentage.
 */
export function sortTop50Stocks(stocks: StockMeta[], sortBy: Top50SortMode): StockMeta[] {
  if (sortBy === 'volume') {
    return stocks;
  }
  const copy = [...stocks];
  copy.sort((a, b) => {
    const diff = sortBy === 'change_desc' ? b.changePct - a.changePct : a.changePct - b.changePct;
    if (diff !== 0) return diff;
    return b.latestVolume - a.latestVolume;
  });
  return copy;
}
