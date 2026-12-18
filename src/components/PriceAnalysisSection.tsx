import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Building2,
  Users,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Table2,
  Gauge,
  LineChart,
  CandlestickChart,
} from 'lucide-react';
import type {
  AlertRule,
  ChartDisplayType,
  CustomUnit,
  StockSeriesData,
  TimeframePreset,
} from '../types';
import {
  KawaiiBrownBearMarker,
  KawaiiWhiteBearMarker,
  KawaiiCatMarker,
  KawaiiDogMarker,
} from './KawaiiMarkers';
import {
  KawaiiStatusPopup,
  buildBrownBearPopup,
  buildCatPopup,
  buildDogPopup,
  buildWhiteBearPopup,
  type KawaiiPopupInfo,
} from './KawaiiStatusPopup';
import { TargetGuideGearButton, TargetGuideModal } from './TargetGuideModal';
import {
  PE_GAUGE_MAX,
  computePeriodSummary,
  computeSupportResistanceLevels,
  computeYearlyBreakdown,
  customToDays,
  ensureDailyOhlc,
  formatPeNumber,
  formatPrice,
  formatThaiShortDate,
  formatVolume,
  getPeVisual,
  presetToDays,
  sliceHistoryByDays,
} from '../utils/stockCalculations';

interface PriceAnalysisSectionProps {
  stock: StockSeriesData;
  preset: TimeframePreset | null;
  customDays: number | null;
  customLabel: string;
  onSelectPreset: (p: TimeframePreset) => void;
  onApplyCustom: (days: number, label: string, clamped: boolean) => void;
  chartType: ChartDisplayType;
  onChangeChartType: (t: ChartDisplayType) => void;
  showSupportResistance: boolean;
  onToggleSupportResistance: () => void;
  onRefreshQuote: () => void;
  loading: boolean;
  tickerAlerts: AlertRule[];
}

const PRESETS: TimeframePreset[] = ['1M', '3M', '6M', '9M', '1Y', '2Y', '3Y', '4Y', '5Y', 'All'];

export const PriceAnalysisSection: React.FC<PriceAnalysisSectionProps> = ({
  stock,
  preset,
  customDays,
  customLabel,
  onSelectPreset,
  onApplyCustom,
  chartType,
  onChangeChartType,
  showSupportResistance,
  onToggleSupportResistance,
  onRefreshQuote,
  loading,
  tickerAlerts,
}) => {
  const [customNum, setCustomNum] = useState('18');
  const [customUnit, setCustomUnit] = useState<CustomUnit>('months');
  const [clampNotice, setClampNotice] = useState('');
  const [showCompanyProfile, setShowCompanyProfile] = useState(false);
  const [showYearlyTable, setShowYearlyTable] = useState(false);
  const [activePopup, setActivePopup] = useState<KawaiiPopupInfo | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const activeDays = customDays ?? presetToDays(preset ?? '1Y');
  const activeTimeLabel = customDays ? customLabel : preset ?? '1Y';

  const slicedBars = useMemo(() => sliceHistoryByDays(stock.history, activeDays), [stock.history, activeDays]);
  const ohlcBars = useMemo(
    () => ensureDailyOhlc(slicedBars, stock.currentPrice, stock.volatility),
    [slicedBars, stock.currentPrice, stock.volatility]
  );
  const srLevels = useMemo(
    () =>
      showSupportResistance
        ? computeSupportResistanceLevels(ohlcBars, stock.currentPrice)
        : { resistances: [], supports: [] },
    [ohlcBars, stock.currentPrice, showSupportResistance]
  );
  const summary = useMemo(
    () => computePeriodSummary(ohlcBars, stock.currentPrice),
    [ohlcBars, stock.currentPrice]
  );
  const yearlyRows = useMemo(() => computeYearlyBreakdown(ohlcBars, 2026), [ohlcBars]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customNum);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const { days, clamped, label } = customToDays(parsed, customUnit);
    if (clamped) {
      setClampNotice('จำกัดช่วงเวลาย้อนหลังสูงสุดไม่เกิน 5 ปี ระบบปรับเป็น 5 ปีให้อัตโนมัติค่ะ');
    } else {
      setClampNotice('');
    }
    onApplyCustom(days, label, clamped);
  };

  const isUp = stock.changePct >= 0;

  const matchingAlertWithPe = tickerAlerts.find((a) => typeof a.currentPe === 'number' && a.currentPe > 0);
  const effectivePe =
    stock.currentPe !== undefined && stock.currentPe !== null
      ? stock.currentPe
      : stock.currentPe === null
      ? matchingAlertWithPe?.currentPe ?? null
      : matchingAlertWithPe?.currentPe ?? null;
  const targetPe = tickerAlerts.find((a) => typeof a.targetPe === 'number' && a.targetPe > 0)?.targetPe ?? null;
  const peVisual = getPeVisual(effectivePe);
  const peTargetReached =
    typeof effectivePe === 'number' &&
    effectivePe > 0 &&
    typeof targetPe === 'number' &&
    targetPe > 0 &&
    effectivePe <= targetPe;
  const targetPePct =
    typeof targetPe === 'number' && targetPe > 0
      ? Math.min(100, Math.max(0, (targetPe / PE_GAUGE_MAX) * 100))
      : null;

  return (
    <section id="analysis-section" className="space-y-4 sm:space-y-5">
      {/* Main Price Analysis Card */}
      <div className="@container bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl shadow-[0_1px_4px_rgba(51,36,42,0.04)] p-3.5 sm:p-5 space-y-4">
        {/* Top Row: Stock Identity & Timeframe Selector */}
        <div className="flex flex-col @[1060px]:flex-row @[1060px]:items-center justify-between gap-3 pb-3.5 border-b border-[#F5E2E9]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33242A] font-mono">
                {stock.ticker}
              </h1>
              <span className="text-base sm:text-lg font-semibold text-[#6B535D]">{stock.name}</span>
              <button
                type="button"
                onClick={onRefreshQuote}
                disabled={loading}
                title="อัปเดตราคาล่าสุด"
                className="p-1.5 rounded-lg text-[#8F747F] hover:text-[#C73D6E] hover:bg-[#FCEBF0] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#8F747F] mt-1">
              <span>{stock.market}</span>
              <span aria-hidden="true">·</span>
              <span>ช่วงเวลา {activeTimeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {stock.isLive ? 'ราคาตลาดล่าสุด (Live Feed)' : 'ชุดข้อมูลจำลองย้อนหลัง 5 ปี'}
              </span>
            </div>
          </div>

          {/* Company Info + Yearly Table Toggles + Timeframe Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCompanyProfile((prev) => !prev)}
              aria-expanded={showCompanyProfile}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showCompanyProfile
                  ? 'bg-[#D14B7B] text-white border-[#D14B7B] shadow-xs'
                  : 'bg-[#FCEBF0] text-[#6B535D] border-[#ECC7D4] hover:border-[#D14B7B] hover:text-[#C73D6E]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>ข้อมูลบริษัท</span>
              {showCompanyProfile ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowYearlyTable((prev) => !prev)}
              aria-expanded={showYearlyTable}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showYearlyTable
                  ? 'bg-[#D14B7B] text-white border-[#D14B7B] shadow-xs'
                  : 'bg-[#FCEBF0] text-[#6B535D] border-[#ECC7D4] hover:border-[#D14B7B] hover:text-[#C73D6E]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5 shrink-0" />
              <span>ตารางรายปี</span>
              {showYearlyTable ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {/* Synced Chart Mode Pill Toggle */}
            <div
              role="group"
              aria-label="สลับรูปแบบกราฟ"
              className="inline-flex items-center gap-0.5 p-1 rounded-full bg-[#FCEBF0] border border-[#ECC7D4]"
            >
              <button
                type="button"
                aria-pressed={chartType === 'line'}
                onClick={() => onChangeChartType('line')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartType === 'line'
                    ? 'bg-[#D14B7B] text-white shadow-xs'
                    : 'text-[#6B535D] hover:text-[#C73D6E]'
                }`}
              >
                <LineChart className="w-3.5 h-3.5 shrink-0" />
                <span>กราฟเส้น</span>
              </button>
              <button
                type="button"
                aria-pressed={chartType === 'candlestick'}
                onClick={() => onChangeChartType('candlestick')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartType === 'candlestick'
                    ? 'bg-[#D14B7B] text-white shadow-xs'
                    : 'text-[#6B535D] hover:text-[#C73D6E]'
                }`}
              >
                <CandlestickChart className="w-3.5 h-3.5 shrink-0" />
                <span>แท่งเทียน</span>
              </button>
            </div>

            {/* Synced Auto Support & Resistance Toggle */}
            <button
              type="button"
              aria-pressed={showSupportResistance}
              onClick={onToggleSupportResistance}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSupportResistance
                  ? 'bg-[#FDEAF1] text-[#C73D6E] border-[#D14B7B] shadow-2xs'
                  : 'bg-[#FCEBF0] text-[#8F747F] border-[#ECC7D4] hover:border-[#D14B7B] hover:text-[#C73D6E]'
              }`}
            >
              <span>แนวรับ-แนวต้าน</span>
            </button>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FCEBF0] border border-[#F2D8E1] rounded-xl">
              {PRESETS.map((p) => {
                const isActive = preset === p && customDays === null;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setClampNotice('');
                      onSelectPreset(p);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#D14B7B] text-white shadow-xs'
                        : 'text-[#6B535D] hover:text-[#33242A]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={1825}
                value={customNum}
                onChange={(e) => setCustomNum(e.target.value)}
                aria-label="จำนวนช่วงเวลากำหนดเอง"
                className="w-16 h-9 px-2.5 rounded-lg bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CustomUnit)}
                aria-label="หน่วยเวลา"
                className="h-9 px-2 rounded-lg bg-[#FDF0F4] border border-[#ECC7D4] text-xs text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              >
                <option value="days">วัน</option>
                <option value="months">เดือน</option>
                <option value="years">ปี</option>
              </select>
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-[#33242A] hover:bg-[#4D3841] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ตกลง
              </button>
            </form>
          </div>
        </div>

        {/* Collapsible Company Profile inside Chart Card */}
        {showCompanyProfile && (
          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2D8E1]">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#33242A]">
                  สรุปข้อมูลบริษัท {stock.name} ({stock.ticker})
                </h3>
                <p className="text-xs text-[#6B535D]">
                  ตลาด {stock.market} · สกุลเงิน {stock.currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompanyProfile(false)}
                className="text-xs font-semibold text-[#8F747F] hover:text-[#C73D6E] cursor-pointer"
              >
                ซ่อนข้อมูล
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#C73D6E]">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>ธุรกิจหลัก</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4D3841]">{stock.profile.business}</p>
              </div>

              <div className="space-y-1.5 md:border-l md:border-[#F2D8E1] md:pl-5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#4F755F]">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>ผู้ก่อตั้งและผู้บริหาร</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4D3841]">{stock.profile.leadership}</p>
              </div>

              <div className="space-y-1.5 md:border-l md:border-[#F2D8E1] md:pl-5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#4F738A]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>จุดเด่นและความได้เปรียบ</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4D3841]">{stock.profile.strength}</p>
              </div>
            </div>
          </div>
        )}

        {clampNotice && (
          <p className="text-xs text-[#C73D6E] bg-[#FDEAF1] border border-[#F0C2D3] rounded-lg px-3 py-2">
            {clampNotice}
          </p>
        )}

        {/* Key Metrics Grid (4 columns when card >= 540px, 2x2 when narrower) */}
        <div className="grid grid-cols-2 @[540px]:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8F747F]">ราคาปัจจุบัน (Current Price)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold font-mono text-[#C73D6E] tabular-nums">
                {formatPrice(stock.currentPrice, stock.currency)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold tabular-nums ${
                  isUp ? 'text-[#356349]' : 'text-[#9E3B4D]'
                }`}
              >
                {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {isUp ? '+' : ''}
                {stock.changePct.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8F747F]">วอลุ่มล่าสุด (Latest Volume)</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono text-[#33242A] tabular-nums">
              {formatVolume(stock.latestVolume)}
            </div>
            <div className="text-[11px] text-[#8F747F] mt-0.5 tabular-nums">
              {stock.latestVolume.toLocaleString('en-US')} หุ้น
            </div>
          </div>

          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8F747F]">ราคาต่ำสุดในช่วง (Period Low)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-bold font-mono text-[#33242A] tabular-nums">
                {formatPrice(summary.low, stock.currency)}
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#356349] tabular-nums">
                +{summary.aboveLowPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-[11px] text-[#8F747F] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{formatThaiShortDate(summary.lowDate)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#4F755F] tabular-nums">
                เข้าใกล้ต่ำสุด {summary.nearLowPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8F747F]">ราคาสูงสุดในช่วง (Period High)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-bold font-mono text-[#33242A] tabular-nums">
                {formatPrice(summary.high, stock.currency)}
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#9E3B4D] tabular-nums">
                -{summary.belowHighPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-[11px] text-[#8F747F] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{formatThaiShortDate(summary.highDate)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#C73D6E] tabular-nums">
                เข้าใกล้สูงสุด {summary.nearHighPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Auto Support & Resistance Readout Strip */}
        {showSupportResistance &&
          (srLevels.resistances.length > 0 || srLevels.supports.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 rounded-xl bg-[#FDF0F4] border border-[#F2D8E1] text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-semibold text-[#6B535D]">
                  แนวรับ-แนวต้านอัตโนมัติ ({activeTimeLabel}):
                </span>
                {srLevels.resistances.length > 0 && (
                  <span className="font-mono font-semibold text-[#E11D48] tabular-nums">
                    แนวต้าน{' '}
                    {srLevels.resistances
                      .map((r) => formatPrice(r.price, stock.currency))
                      .join(' / ')}
                  </span>
                )}
                {srLevels.supports.length > 0 && (
                  <span className="font-mono font-semibold text-[#059669] tabular-nums">
                    แนวรับ{' '}
                    {srLevels.supports
                      .map((s) => formatPrice(s.price, stock.currency))
                      .join(' / ')}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#8F747F]">
                อัปเดตตามหุ้นและช่วงเวลาที่เลือก
              </span>
            </div>
          )}

        {/* Single-Stock P/E Summary Strip */}
        <div
          className={`rounded-xl border px-4 sm:px-5 py-3.5 space-y-2.5 ${
            peTargetReached
              ? 'bg-[#EEF5F0] border-[#C5DEC9]'
              : 'bg-[#FDF0F4] border-[#F2D8E1]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#33242A]">
                <Gauge className="w-4 h-4 text-[#C73D6E] shrink-0" />
                <span>ค่า P/E ({stock.ticker}):</span>
                <span className="font-mono text-base sm:text-lg font-extrabold text-[#33242A] tabular-nums">
                  {loading && stock.currentPe === undefined
                    ? '...'
                    : peVisual.hasPe && effectivePe
                    ? formatPeNumber(effectivePe)
                    : 'N/A'}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${peVisual.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${peVisual.dotClass}`} />
                <span>{peVisual.label}</span>
              </span>

              {targetPe !== null && (
                <span
                  className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg border ${
                    peTargetReached
                      ? 'bg-[#E2EFE5] border-[#B6D4BE] text-[#356349]'
                      : 'bg-[#FFFCFD] border-[#ECC7D4] text-[#6B535D]'
                  }`}
                >
                  {peTargetReached ? `ถึงเป้า ≤ ${formatPeNumber(targetPe)} แล้ว` : `เป้าเรดาร์ ≤ ${formatPeNumber(targetPe)}`}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#4D3841]">
                {loading && stock.currentPe === undefined ? 'กำลังดึงค่า P/E ล่าสุด...' : peVisual.summaryText}
              </span>
              {stock.peSource && (
                <span className="text-[11px] text-[#8F747F]">· {stock.peSource}</span>
              )}
              <TargetGuideGearButton onClick={() => setGuideOpen(true)} />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="relative h-3 rounded-full overflow-visible bg-[#F4DCE4] my-3">
              {peVisual.hasPe ? (
                <div className="w-full h-full rounded-full overflow-hidden flex">
                  <div className="h-full bg-[#A8D5BA]" style={{ width: '37.5%' }} />
                  <div className="h-full bg-[#F3DF98]" style={{ width: '25%' }} />
                  <div className="h-full bg-[#F2A6BA]" style={{ width: '37.5%' }} />
                </div>
              ) : (
                <div className="w-full h-full rounded-full bg-[#F4DCE4]" />
              )}

              {targetPePct !== null && targetPe !== null && (
                <button
                  type="button"
                  onClick={() =>
                    setActivePopup(
                      buildWhiteBearPopup({
                        ticker: stock.ticker,
                        targetPe,
                        currentPe: effectivePe,
                      })
                    )
                  }
                  style={{ left: `${targetPePct}%` }}
                  aria-label={`ดูสถานะน้องหมีสีขาว เป้าหมาย P/E ${formatPeNumber(targetPe)}`}
                  title={`จิ้มเพื่อดูสถานะน้องหมีสีขาว · เป้าหมาย P/E: ${targetPe}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
                >
                  <KawaiiWhiteBearMarker
                    size={42}
                    title={`น้องหมีสีขาว · เป้าหมาย P/E: ${targetPe}`}
                  />
                </button>
              )}

              {peVisual.gaugePct !== null && typeof effectivePe === 'number' && effectivePe > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setActivePopup(
                      buildBrownBearPopup({
                        ticker: stock.ticker,
                        currentPe: effectivePe,
                        targetPe,
                      })
                    )
                  }
                  style={{ left: `${peVisual.gaugePct}%` }}
                  aria-label={`ดูสถานะน้องหมีสีน้ำตาล P/E ปัจจุบัน ${formatPeNumber(effectivePe)}`}
                  title={`จิ้มเพื่อดูสถานะน้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${effectivePe}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
                >
                  <KawaiiBrownBearMarker
                    size={46}
                    title={`น้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${effectivePe}`}
                  />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[#8F747F] pt-1">
              <span>0</span>
              <span className="text-[#356349] font-semibold">15 (ถูก)</span>
              <span className="text-[#8A6222] font-semibold">25 (กลาง)</span>
              <span className="text-[#9E3B4D] font-semibold">40+ (แพง)</span>
            </div>

            {(peVisual.gaugePct !== null || targetPePct !== null) && (
              <p className="text-[11px] text-[#8F747F] text-right">
                จิ้มที่น้องหมีเพื่อดูคำอธิบายสถานะ
              </p>
            )}
          </div>
        </div>

        {/* Price Range Bar with Kawaii Cat (Current Price) & Dog (Alert Target) */}
        <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl px-4 sm:px-5 pt-3.5 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#6B535D] mb-14">
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>
                แถบวัดระดับราคาในช่วง {activeTimeLabel}{' '}
                <span className="text-[11px] font-normal text-[#8F747F]">
                  · จิ้มที่น้องแมวหรือน้องหมาเพื่อดูสถานะ
                </span>
              </span>
              <TargetGuideGearButton onClick={() => setGuideOpen(true)} />
            </span>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono tabular-nums text-[11px] sm:text-xs">
              <span className="text-[#6B535D]">
                เข้าใกล้จุดต่ำสุด{' '}
                <strong className="text-[#356349]">{summary.nearLowPct.toFixed(1)}%</strong>
              </span>
              <span className="text-[#DFBCC9]" aria-hidden="true">|</span>
              <span className="text-[#6B535D]">
                เข้าใกล้จุดสูงสุด{' '}
                <strong className="text-[#C73D6E]">{summary.nearHighPct.toFixed(1)}%</strong>
              </span>
            </div>
          </div>

          <div className="relative my-2">
            {/* Gradient Range Track (Sakura Mist to Rose Pink) */}
            <div className="h-3.5 rounded-full bg-gradient-to-r from-[#FADAE6] via-[#EE9BB8] to-[#D14B7B] shadow-inner" />

            {/* Optional target alert pins on the bar (Kawaii Dog overlapping the track) */}
            {tickerAlerts.map((alert) => {
              const span = summary.high - summary.low;
              if (span <= 0) return null;
              const pct = ((alert.targetPrice - summary.low) / span) * 100;
              if (pct < 0 || pct > 100) return null;
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() =>
                    setActivePopup(
                      buildDogPopup({
                        ticker: stock.ticker,
                        currency: stock.currency,
                        currentPrice: stock.currentPrice,
                        alert,
                      })
                    )
                  }
                  style={{ left: `${pct}%` }}
                  aria-label={`ดูสถานะน้องหมา เป้าแจ้งเตือน ${formatPrice(alert.targetPrice, stock.currency)}`}
                  title={`จิ้มเพื่อดูสถานะน้องหมา · เป้าแจ้งเตือน LINE: ${formatPrice(alert.targetPrice, stock.currency)}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
                >
                  <KawaiiDogMarker
                    size={44}
                    title={`น้องหมา · เป้าแจ้งเตือน LINE: ${formatPrice(alert.targetPrice, stock.currency)}`}
                  />
                </button>
              );
            })}

            {/* Current Price Kawaii Cat Marker centered directly over the track + Sakura Capsule above */}
            <div
              style={{ left: `${summary.positionPct}%` }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <button
                type="button"
                onClick={() =>
                  setActivePopup(
                    buildCatPopup({
                      ticker: stock.ticker,
                      currency: stock.currency,
                      currentPrice: stock.currentPrice,
                      summary,
                      timeframeLabel: activeTimeLabel,
                      tickerAlerts,
                    })
                  )
                }
                aria-label={`ดูสถานะน้องแมว ราคาปัจจุบัน ${formatPrice(stock.currentPrice, stock.currency)}`}
                title={`จิ้มเพื่อดูสถานะน้องแมว · ราคาปัจจุบัน: ${formatPrice(stock.currentPrice, stock.currency)}`}
                className="relative block rounded-full cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
              >
                <div
                  style={{
                    transform: `translateX(${
                      summary.positionPct < 10 ? '-24%' : summary.positionPct > 90 ? '-76%' : '-50%'
                    })`,
                  }}
                  className="absolute left-1/2 bottom-full mb-1 px-3 py-1 rounded-full bg-[#D14B7B] text-white text-xs font-mono font-bold shadow-sm whitespace-nowrap tabular-nums"
                >
                  {formatPrice(stock.currentPrice, stock.currency)}
                </div>

                <KawaiiCatMarker
                  size={48}
                  className="block"
                  title={`น้องแมว · ราคาปัจจุบัน: ${formatPrice(stock.currentPrice, stock.currency)}`}
                />
              </button>
            </div>
          </div>

          {/* 0% Left & 100% Right Labels */}
          <div className="flex items-start justify-between mt-5 text-xs">
            <div>
              <div className="font-mono font-bold text-[#33242A] tabular-nums">
                {formatPrice(summary.low, stock.currency)}{' '}
                <span className="text-[11px] font-semibold text-[#356349]">
                  (+{summary.aboveLowPct.toFixed(1)}%)
                </span>
              </div>
              <div className="text-[11px] text-[#8F747F]">
                ต่ำสุด (0%) · {formatThaiShortDate(summary.lowDate)} · เข้าใกล้ {summary.nearLowPct.toFixed(1)}%
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono font-bold text-[#33242A] tabular-nums">
                {formatPrice(summary.high, stock.currency)}{' '}
                <span className="text-[11px] font-semibold text-[#9E3B4D]">
                  (-{summary.belowHighPct.toFixed(1)}%)
                </span>
              </div>
              <div className="text-[11px] text-[#8F747F]">
                สูงสุด (100%) · {formatThaiShortDate(summary.highDate)} · เข้าใกล้ {summary.nearHighPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
        {/* Collapsible Yearly Low-High Breakdown Table inside the same main card */}
        {showYearlyTable && (
          <div className="bg-[#FDF0F4] border border-[#F2D8E1] rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#F2D8E1]">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#33242A]">
                  ตารางราคาต่ำสุด–สูงสุด แยกรายปี ({stock.ticker})
                </h3>
                <p className="text-xs text-[#6B535D] mt-0.5">
                  แสดงกรอบราคาแยกทีละปีปฏิทินตั้งแต่ปีเริ่มต้นของช่วงเวลาที่เลือกจนถึงปีปัจจุบัน (2026)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#C73D6E]">
                  กรอบสีชมพูซากุระ = ปีปัจจุบัน (2026)
                </span>
                <button
                  type="button"
                  onClick={() => setShowYearlyTable(false)}
                  className="text-xs font-semibold text-[#8F747F] hover:text-[#C73D6E] cursor-pointer"
                >
                  ซ่อนตาราง
                </button>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2">
                <thead>
                  <tr className="text-xs font-semibold text-[#6B535D]">
                    <th className="py-2 px-3">ปีปฏิทิน</th>
                    <th className="py-2 px-3 text-right">ราคาต่ำสุด (Low)</th>
                    <th className="py-2 px-3 hidden sm:table-cell">วันที่ต่ำสุด</th>
                    <th className="py-2 px-3 text-right">ราคาสูงสุด (High)</th>
                    <th className="py-2 px-3 hidden sm:table-cell">วันที่สูงสุด</th>
                    <th className="py-2 px-3 text-right">ราคาปิดสิ้นปี / ล่าสุด</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {yearlyRows.map((row) => (
                    <tr
                      key={row.year}
                      className={
                        row.isCurrentYear
                          ? 'bg-[#FDEAF1] text-[#33242A]'
                          : 'bg-[#FFFCFD] hover:bg-[#FCEBF0] text-[#4D3841]'
                      }
                    >
                      <td
                        className={`py-2.5 px-3 rounded-l-xl font-mono font-bold tabular-nums ${
                          row.isCurrentYear
                            ? 'border-y-2 border-l-2 border-[#D14B7B] text-[#C73D6E]'
                            : 'border-y border-l border-[#F2D8E1]'
                        }`}
                      >
                        {row.year}
                        {row.isCurrentYear ? ' (ปีปัจจุบัน)' : ''}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          row.isCurrentYear ? 'border-y-2 border-[#D14B7B]' : 'border-y border-[#F2D8E1]'
                        }`}
                      >
                        {formatPrice(row.low, stock.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 hidden sm:table-cell text-xs text-[#6B535D] ${
                          row.isCurrentYear ? 'border-y-2 border-[#D14B7B]' : 'border-y border-[#F2D8E1]'
                        }`}
                      >
                        {formatThaiShortDate(row.lowDate)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          row.isCurrentYear ? 'border-y-2 border-[#D14B7B]' : 'border-y border-[#F2D8E1]'
                        }`}
                      >
                        {formatPrice(row.high, stock.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 hidden sm:table-cell text-xs text-[#6B535D] ${
                          row.isCurrentYear ? 'border-y-2 border-[#D14B7B]' : 'border-y border-[#F2D8E1]'
                        }`}
                      >
                        {formatThaiShortDate(row.highDate)}
                      </td>
                      <td
                        className={`py-2.5 px-3 rounded-r-xl text-right font-mono font-bold tabular-nums ${
                          row.isCurrentYear
                            ? 'border-y-2 border-r-2 border-[#D14B7B] text-[#C73D6E]'
                            : 'border-y border-r border-[#F2D8E1]'
                        }`}
                      >
                        {formatPrice(row.closeEnd, stock.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <KawaiiStatusPopup info={activePopup} onClose={() => setActivePopup(null)} />
      <TargetGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </section>
  );
};
