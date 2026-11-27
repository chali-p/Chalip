import type { AlertRule, CustomUnit, DailyBar, TimeframePreset, YearlyStat } from '../types';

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
      badgeClass: 'bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]',
      dotClass: 'bg-[#6B7280]',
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
      badgeClass: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
      dotClass: 'bg-[#22C55E]',
      summaryText: yearsText,
      gaugePct,
    };
  }
  if (currentPe <= 25) {
    return {
      hasPe: true,
      label: 'ราคากลางๆ',
      badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      dotClass: 'bg-[#F59E0B]',
      summaryText: yearsText,
      gaugePct,
    };
  }
  return {
    hasPe: true,
    label: 'ราคาเริ่มแพง',
    badgeClass: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
    dotClass: 'bg-[#EF4444]',
    summaryText: yearsText,
    gaugePct,
  };
}

