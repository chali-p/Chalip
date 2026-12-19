import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Flag,
  Globe,
  RefreshCw,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { StockMeta } from '../types';
import { computeDailyMovers, formatPrice, formatVolume } from '../utils/stockCalculations';

interface DailyMoversSummaryBarProps {
  activeMarket: 'us' | 'global';
  onChangeMarket: (market: 'us' | 'global') => void;
  usTop50: StockMeta[];
  globalTop50: StockMeta[];
  minPriceFiveOnly: boolean;
  onToggleMinPriceFive: () => void;
  selectedTicker: string;
  onSelectTicker: (ticker: string) => void;
  updatedAt?: string | null;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

export const DailyMoversSummaryBar: React.FC<DailyMoversSummaryBarProps> = ({
  activeMarket,
  onChangeMarket,
  usTop50,
  globalTop50,
  minPriceFiveOnly,
  onToggleMinPriceFive,
  selectedTicker,
  onSelectTicker,
  updatedAt,
  isRefreshing = false,
  onRefresh,
}) => {
  const activeList = activeMarket === 'global' ? globalTop50 : usTop50;
  const { gainer, loser, candidateCount } = React.useMemo(
    () => computeDailyMovers(activeList, minPriceFiveOnly),
    [activeList, minPriceFiveOnly]
  );

  const gainerIsSelected = gainer?.ticker === selectedTicker;
  const loserIsSelected = loser?.ticker === selectedTicker;

  const formattedUpdatedTime = React.useMemo(() => {
    if (!updatedAt) return '';
    const d = new Date(updatedAt);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }, [updatedAt]);

  return (
    <section
      aria-label="สรุปหุ้นขึ้นสูงสุดและลงต่ำสุดรายวัน"
      className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl shadow-[0_1px_3px_rgba(51,36,42,0.04)] p-3 sm:p-4 space-y-3"
    >
      {/* Compact Bar Header: Active Top 50 Tab + Price >= $5 Toggle + Live Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-[#33242A] whitespace-nowrap">
            สรุปความเคลื่อนไหววันนี้
          </span>
          <div
            role="tablist"
            aria-label="เลือกรายการ Top 50 ที่ใช้วัดผล"
            className="inline-flex items-center p-0.5 rounded-xl bg-[#FADCE6] border border-[#F0C2D3]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMarket === 'us'}
              onClick={() => onChangeMarket('us')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeMarket === 'us'
                  ? 'bg-[#D14B7B] text-white shadow-xs'
                  : 'text-[#6B535D] hover:text-[#C73D6E]'
              }`}
            >
              <Flag className="w-3 h-3 shrink-0" />
              <span>หุ้น Top 50 อเมริกา</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMarket === 'global'}
              onClick={() => onChangeMarket('global')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeMarket === 'global'
                  ? 'bg-[#D14B7B] text-white shadow-xs'
                  : 'text-[#6B535D] hover:text-[#C73D6E]'
              }`}
            >
              <Globe className="w-3 h-3 shrink-0" />
              <span>หุ้น Top 50 ทั่วโลก</span>
            </button>
          </div>
          <span className="hidden md:inline text-[11px] text-[#8F747F] font-mono tabular-nums">
            ({candidateCount} หุ้น)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {formattedUpdatedTime && (
            <span className="hidden sm:inline text-[11px] text-[#8F747F] font-mono tabular-nums">
              อัปเดต {formattedUpdatedTime}
            </span>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="รีเฟรชอันดับหุ้น Top 50 ล่าสุดทันที"
              aria-label="รีเฟรชอันดับหุ้น Top 50 ล่าสุด"
              className="inline-flex items-center justify-center w-7 h-7 rounded-xl border border-[#ECC7D4] bg-[#FDF4F7] hover:border-[#D14B7B] text-[#6B535D] hover:text-[#C73D6E] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={minPriceFiveOnly}
            onClick={onToggleMinPriceFive}
            title="กรองออกหุ้นราคาต่ำกว่า $5 (Penny Stocks) เพื่อดูเฉพาะหุ้นหลักที่มีเสถียรภาพมากขึ้น"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              minPriceFiveOnly
                ? 'bg-[#D14B7B] border-[#D14B7B] text-white shadow-xs'
                : 'bg-[#FDF4F7] border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E]'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span>คัดเฉพาะราคา ≥ $5</span>
          </button>
        </div>
      </div>

      {/* 2 Side-by-Side Compact Mover Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Card 1: Top Gainer (Soft Pastel Green) */}
        {gainer ? (
          <button
            type="button"
            onClick={() => onSelectTicker(gainer.ticker)}
            className={`group w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F755F] ${
              gainerIsSelected
                ? 'bg-[#E5F2E8] border-[#6FA183] shadow-sm'
                : 'bg-[#EEF5F0] border-[#C5DEC9] hover:bg-[#E5F2E8] hover:border-[#8BB89A]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#356349]">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>ขึ้นสูงสุดวันนี้ (Top Gainer)</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#356349] group-hover:underline whitespace-nowrap shrink-0">
                <span>{gainerIsSelected ? 'กำลังแสดงกราฟ' : 'ดูกราฟ'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono font-bold text-base sm:text-lg text-[#243B2E] leading-tight">
                    {gainer.ticker}
                  </span>
                  <span className="text-[11px] font-mono text-[#4D6B58] tabular-nums whitespace-nowrap">
                    Vol {formatVolume(gainer.latestVolume)}
                  </span>
                </div>
                <p className="text-xs text-[#4D6B58] truncate mt-0.5">{gainer.name}</p>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-sm sm:text-base text-[#243B2E] tabular-nums">
                  {formatPrice(gainer.currentPrice, gainer.currency)}
                </div>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-lg bg-[#DCF0E2] border border-[#B5D8BE] font-mono font-bold text-xs text-[#2B593F] tabular-nums">
                  {gainer.changePct >= 0 ? '+' : ''}
                  {gainer.changePct.toFixed(2)}%
                </span>
              </div>
            </div>
          </button>
        ) : (
          <div className="rounded-2xl border border-[#C5DEC9] bg-[#EEF5F0] p-3.5 text-xs text-[#4D6B58] flex items-center justify-center">
            ไม่มีหุ้นที่ผ่านเกณฑ์ราคา ≥ $5 ในรายการนี้
          </div>
        )}

        {/* Card 2: Top Loser (Soft Pastel Pink / Rose) */}
        {loser ? (
          <button
            type="button"
            onClick={() => onSelectTicker(loser.ticker)}
            className={`group w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B] ${
              loserIsSelected
                ? 'bg-[#FADEE4] border-[#D14B7B] shadow-sm'
                : 'bg-[#FCEEEF] border-[#ECC5CC] hover:bg-[#FADEE4] hover:border-[#D98296]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#9E3B4D]">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                <span>ลงต่ำสุดวันนี้ (Top Loser)</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#9E3B4D] group-hover:underline whitespace-nowrap shrink-0">
                <span>{loserIsSelected ? 'กำลังแสดงกราฟ' : 'ดูกราฟ'}</span>
                <ArrowDownRight className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono font-bold text-base sm:text-lg text-[#33242A] leading-tight">
                    {loser.ticker}
                  </span>
                  <span className="text-[11px] font-mono text-[#7D4450] tabular-nums whitespace-nowrap">
                    Vol {formatVolume(loser.latestVolume)}
                  </span>
                </div>
                <p className="text-xs text-[#7D4450] truncate mt-0.5">{loser.name}</p>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-sm sm:text-base text-[#33242A] tabular-nums">
                  {formatPrice(loser.currentPrice, loser.currency)}
                </div>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-lg bg-[#F9DCE2] border border-[#E7B1BC] font-mono font-bold text-xs text-[#9E3B4D] tabular-nums">
                  {loser.changePct >= 0 ? '+' : ''}
                  {loser.changePct.toFixed(2)}%
                </span>
              </div>
            </div>
          </button>
        ) : (
          <div className="rounded-2xl border border-[#ECC5CC] bg-[#FCEEEF] p-3.5 text-xs text-[#7D4450] flex items-center justify-center">
            ไม่มีหุ้นที่ผ่านเกณฑ์ราคา ≥ $5 ในรายการนี้
          </div>
        )}
      </div>
    </section>
  );
};
