import React, { useMemo, useState } from 'react';
import { Calendar, ArrowDownRight, ArrowUpRight, RefreshCw, Building2, Users, Sparkles, ChevronDown, ChevronUp, Table2, Gauge } from 'lucide-react';
import type { AlertRule, CustomUnit, StockSeriesData, TimeframePreset } from '../types';
import {
  KawaiiBrownBearMarker,
  KawaiiWhiteBearMarker,
  KawaiiCatMarker,
  KawaiiDogMarker,
} from './KawaiiMarkers';
import {
  PE_GAUGE_MAX,
  computePeriodSummary,
  computeYearlyBreakdown,
  customToDays,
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
  onRefreshQuote: () => void;
  loading: boolean;
  tickerAlerts: AlertRule[];
}

const PRESETS: TimeframePreset[] = ['3M', '6M', '9M', '1Y', '2Y', '3Y', '4Y', '5Y'];

export const PriceAnalysisSection: React.FC<PriceAnalysisSectionProps> = ({
  stock,
  preset,
  customDays,
  customLabel,
  onSelectPreset,
  onApplyCustom,
  onRefreshQuote,
  loading,
  tickerAlerts,
}) => {
  const [customNum, setCustomNum] = useState('18');
  const [customUnit, setCustomUnit] = useState<CustomUnit>('months');
  const [clampNotice, setClampNotice] = useState('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showCompanyProfile, setShowCompanyProfile] = useState(false);
  const [showYearlyTable, setShowYearlyTable] = useState(false);

  const activeDays = customDays ?? presetToDays(preset ?? '1Y');
  const activeTimeLabel = customDays ? customLabel : preset ?? '1Y';

  const slicedBars = useMemo(() => sliceHistoryByDays(stock.history, activeDays), [stock.history, activeDays]);
  const summary = useMemo(
    () => computePeriodSummary(slicedBars, stock.currentPrice),
    [slicedBars, stock.currentPrice]
  );
  const yearlyRows = useMemo(() => computeYearlyBreakdown(slicedBars, 2026), [slicedBars]);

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

  // SVG Chart geometry (compact height for mobile landscape & desktop)
  const SVG_W = 820;
  const SVG_H = 185;
  const PAD_L = 16;
  const PAD_R = 96; // extra right margin for the current-price capsule tag
  const PAD_T = 18;
  const PAD_B = 26;
  const PLOT_W = SVG_W - PAD_L - PAD_R;
  const PLOT_H = SVG_H - PAD_T - PAD_B;

  const chartGeom = useMemo(() => {
    if (slicedBars.length === 0) return null;
    const closes = slicedBars.map((b) => b.close);
    const minVal = Math.min(...closes, stock.currentPrice);
    const maxVal = Math.max(...closes, stock.currentPrice);
    const padSpan = (maxVal - minVal) * 0.08 || maxVal * 0.05 || 1;
    const yMin = Math.max(0, minVal - padSpan);
    const yMax = maxVal + padSpan;
    const ySpan = yMax - yMin || 1;

    const points = slicedBars.map((bar, i) => {
      const x = PAD_L + (slicedBars.length === 1 ? PLOT_W : (i / (slicedBars.length - 1)) * PLOT_W);
      const y = PAD_T + PLOT_H - ((bar.close - yMin) / ySpan) * PLOT_H;
      return { x, y, bar };
    });

    // Make last point align visually with currentPrice
    const lastPt = points[points.length - 1];
    const currentY = PAD_T + PLOT_H - ((stock.currentPrice - yMin) / ySpan) * PLOT_H;
    lastPt.y = currentY;

    const linePath = points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} Z`;

    const gridYs = [0, 0.33, 0.66, 1].map((ratio) => {
      const val = yMax - ratio * ySpan;
      const y = PAD_T + ratio * PLOT_H;
      return { y, val };
    });

    return { points, linePath, areaPath, lastPt, gridYs, yMin, yMax };
  }, [slicedBars, stock.currentPrice]);

  const hoveredPoint = hoverIdx !== null && chartGeom ? chartGeom.points[hoverIdx] : null;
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

  const handleSvgPointer = (clientX: number, rect: DOMRect) => {
    if (!chartGeom || chartGeom.points.length === 0) return;
    const relX = ((clientX - rect.left) / rect.width) * SVG_W;
    const ratio = Math.min(1, Math.max(0, (relX - PAD_L) / PLOT_W));
    const idx = Math.round(ratio * (chartGeom.points.length - 1));
    setHoverIdx(idx);
  };

  return (
    <section id="analysis-section" className="space-y-4 sm:space-y-5">
      {/* Main Price Analysis Card */}
      <div className="@container bg-white border border-[#F2DAE3] rounded-2xl shadow-[0_8px_28px_-12px_rgba(181,56,102,0.12)] p-3.5 sm:p-5 space-y-4">
        {/* Top Row: Stock Identity & Timeframe Selector */}
        <div className="flex flex-col @[1060px]:flex-row @[1060px]:items-center justify-between gap-3 pb-3.5 border-b border-[#F6E6EC]">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#36222B] font-mono">
                {stock.ticker}
              </h1>
              <span className="text-base sm:text-lg font-semibold text-[#5C3D4A]">{stock.name}</span>
              <button
                type="button"
                onClick={onRefreshQuote}
                disabled={loading}
                title="อัปเดตราคาล่าสุด"
                className="p-1.5 rounded-lg text-[#8C6474] hover:text-[#B53866] hover:bg-[#FFF2F6] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#8C6474] mt-1">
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
                  ? 'bg-[#B53866] text-white border-[#B53866] shadow-sm'
                  : 'bg-[#FFF9FB] text-[#6F4C5B] border-[#ECCAD7] hover:border-[#B53866] hover:text-[#B53866]'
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
                  ? 'bg-[#B53866] text-white border-[#B53866] shadow-sm'
                  : 'bg-[#FFF9FB] text-[#6F4C5B] border-[#ECCAD7] hover:border-[#B53866] hover:text-[#B53866]'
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

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FFF2F6] border border-[#F2DAE3] rounded-xl">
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
                        ? 'bg-[#B53866] text-white shadow-sm'
                        : 'text-[#6F4C5B] hover:text-[#36222B]'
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
                className="w-16 h-9 px-2.5 rounded-lg bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CustomUnit)}
                aria-label="หน่วยเวลา"
                className="h-9 px-2 rounded-lg bg-[#FFF9FB] border border-[#ECCAD7] text-xs text-[#36222B] focus:outline-none focus:border-[#B53866]"
              >
                <option value="days">วัน</option>
                <option value="months">เดือน</option>
                <option value="years">ปี</option>
              </select>
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-[#36222B] hover:bg-[#4F3240] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ตกลง
              </button>
            </form>
          </div>
        </div>

        {/* Collapsible Company Profile inside Chart Card */}
        {showCompanyProfile && (
          <div className="bg-[#FFF9FB] border border-[#F2DAE3] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2DCE4]">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#36222B]">
                  สรุปข้อมูลบริษัท {stock.name} ({stock.ticker})
                </h3>
                <p className="text-xs text-[#7A5967]">
                  ตลาด {stock.market} · สกุลเงิน {stock.currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompanyProfile(false)}
                className="text-xs font-semibold text-[#8C6474] hover:text-[#B53866] cursor-pointer"
              >
                ซ่อนข้อมูล
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B53866]">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>ธุรกิจหลัก</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4C323E]">{stock.profile.business}</p>
              </div>

              <div className="space-y-1.5 md:border-l md:border-[#F2DCE4] md:pl-5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B53866]">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>ผู้ก่อตั้งและผู้บริหาร</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4C323E]">{stock.profile.leadership}</p>
              </div>

              <div className="space-y-1.5 md:border-l md:border-[#F2DCE4] md:pl-5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B53866]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>จุดเด่นและความได้เปรียบ</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#4C323E]">{stock.profile.strength}</p>
              </div>
            </div>
          </div>
        )}

        {clampNotice && (
          <p className="text-xs text-[#B53866] bg-[#FFF2F6] border border-[#F2DAE3] rounded-lg px-3 py-2">
            {clampNotice}
          </p>
        )}

        {/* Key Metrics Grid (4 columns when card >= 540px, 2x2 when narrower) */}
        <div className="grid grid-cols-2 @[540px]:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="bg-[#FFF9FB] border border-[#F5E3EA] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8C6474]">ราคาปัจจุบัน (Current Price)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold font-mono text-[#B53866] tabular-nums">
                {formatPrice(stock.currentPrice, stock.currency)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold tabular-nums ${
                  isUp ? 'text-[#15803D]' : 'text-[#BE123C]'
                }`}
              >
                {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {isUp ? '+' : ''}
                {stock.changePct.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F5E3EA] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8C6474]">วอลุ่มล่าสุด (Latest Volume)</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono text-[#36222B] tabular-nums">
              {formatVolume(stock.latestVolume)}
            </div>
            <div className="text-[11px] text-[#8C6474] mt-0.5 tabular-nums">
              {stock.latestVolume.toLocaleString('en-US')} หุ้น
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F5E3EA] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8C6474]">ราคาต่ำสุดในช่วง (Period Low)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-bold font-mono text-[#36222B] tabular-nums">
                {formatPrice(summary.low, stock.currency)}
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#15803D] tabular-nums">
                +{summary.aboveLowPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-[11px] text-[#8C6474] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{formatThaiShortDate(summary.lowDate)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#B53866] tabular-nums">
                เข้าใกล้ต่ำสุด {summary.nearLowPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F5E3EA] rounded-xl p-3 sm:p-3.5">
            <div className="text-[11px] sm:text-xs font-medium text-[#8C6474]">ราคาสูงสุดในช่วง (Period High)</div>
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-bold font-mono text-[#36222B] tabular-nums">
                {formatPrice(summary.high, stock.currency)}
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#BE123C] tabular-nums">
                -{summary.belowHighPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-[11px] text-[#8C6474] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{formatThaiShortDate(summary.highDate)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#B53866] tabular-nums">
                เข้าใกล้สูงสุด {summary.nearHighPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Minimalist Price Line Chart with Right-Tip Marker */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#36222B]">
              กราฟแนวโน้มราคา ({activeTimeLabel})
            </h3>
            {hoveredPoint ? (
              <div className="text-xs font-mono text-[#5C3D4A] tabular-nums">
                {formatThaiShortDate(hoveredPoint.bar.date)} · ราคา{' '}
                <strong className="text-[#B53866]">
                  {formatPrice(hoveredPoint.bar.close, stock.currency)}
                </strong>{' '}
                · วอลุ่ม {formatVolume(hoveredPoint.bar.volume)}
              </div>
            ) : (
              <div className="text-[11px] sm:text-xs text-[#8C6474]">
                เลื่อนเมาส์หรือแตะบนกราฟเพื่อดูราคารายวันย้อนหลัง
              </div>
            )}
          </div>

          {chartGeom && (
            <div className="w-full overflow-hidden rounded-xl border border-[#F5E3EA] bg-[#FFFDFE] p-1.5 sm:p-2">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto max-h-[180px] sm:max-h-[210px] block select-none touch-pan-y"
                onMouseMove={(e) => handleSvgPointer(e.clientX, e.currentTarget.getBoundingClientRect())}
                onMouseLeave={() => setHoverIdx(null)}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  if (t) handleSvgPointer(t.clientX, e.currentTarget.getBoundingClientRect());
                }}
              >
                <defs>
                  <linearGradient id="chalipAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D65D89" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#FFF8FA" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines & Right-Side Reference Values */}
                {chartGeom.gridYs.map((g, idx) => (
                  <g key={idx}>
                    <line
                      x1={PAD_L}
                      y1={g.y}
                      x2={PAD_L + PLOT_W}
                      y2={g.y}
                      stroke="#F4DCE5"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={PAD_L + PLOT_W + 8}
                      y={g.y + 4}
                      fill="#9B7282"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatPrice(g.val, stock.currency)}
                    </text>
                  </g>
                ))}

                {/* Area Fill & Price Line */}
                <path d={chartGeom.areaPath} fill="url(#chalipAreaGrad)" />
                <path
                  d={chartGeom.linePath}
                  fill="none"
                  stroke="#B53866"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Hover Crosshair */}
                {hoveredPoint && (
                  <g>
                    <line
                      x1={hoveredPoint.x}
                      y1={PAD_T}
                      x2={hoveredPoint.x}
                      y2={PAD_T + PLOT_H}
                      stroke="#C97B97"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={hoveredPoint.x}
                      cy={hoveredPoint.y}
                      r="5"
                      fill="#FFFFFF"
                      stroke="#B53866"
                      strokeWidth="2.5"
                    />
                  </g>
                )}

                {/* Right-End Current Price Circle & Dark Pink Capsule Label */}
                <g>
                  <circle
                    cx={chartGeom.lastPt.x}
                    cy={chartGeom.lastPt.y}
                    r="5.5"
                    fill="#B53866"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <rect
                    x={chartGeom.lastPt.x + 8}
                    y={Math.min(SVG_H - 30, Math.max(4, chartGeom.lastPt.y - 13))}
                    width="82"
                    height="26"
                    rx="13"
                    fill="#B53866"
                  />
                  <text
                    x={chartGeom.lastPt.x + 49}
                    y={Math.min(SVG_H - 30, Math.max(4, chartGeom.lastPt.y - 13)) + 17}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {formatPrice(stock.currentPrice, stock.currency)}
                  </text>
                </g>

                {/* X-Axis Start / Mid / End Dates */}
                {slicedBars.length >= 2 && (
                  <g fill="#8C6474" fontSize="11" fontFamily="Plus Jakarta Sans, Noto Sans Thai, sans-serif">
                    <text x={PAD_L} y={SVG_H - 8}>
                      {formatThaiShortDate(slicedBars[0].date)}
                    </text>
                    <text x={PAD_L + PLOT_W / 2} y={SVG_H - 8} textAnchor="middle">
                      {formatThaiShortDate(slicedBars[Math.floor(slicedBars.length / 2)].date)}
                    </text>
                    <text x={PAD_L + PLOT_W} y={SVG_H - 8} textAnchor="end">
                      {formatThaiShortDate(slicedBars[slicedBars.length - 1].date)}
                    </text>
                  </g>
                )}
              </svg>
            </div>
          )}
        </div>

        {/* Single-Stock P/E Summary Strip (shows ONLY the currently viewed/searched ticker) */}
        <div
          className={`rounded-xl border px-4 sm:px-5 py-3.5 space-y-2.5 ${
            peTargetReached
              ? 'bg-[#F7FEF9] border-[#A7F3D0]'
              : 'bg-[#FFF9FB] border-[#F4DFE7]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#36222B]">
                <Gauge className="w-4 h-4 text-[#B53866] shrink-0" />
                <span>ค่า P/E ({stock.ticker}):</span>
                <span className="font-mono text-base sm:text-lg font-extrabold text-[#36222B] tabular-nums">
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
                      ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                      : 'bg-white border-[#ECCAD7] text-[#6F4C5B]'
                  }`}
                >
                  {peTargetReached ? `ถึงเป้า ≤ ${formatPeNumber(targetPe)} แล้ว` : `เป้าเรดาร์ ≤ ${formatPeNumber(targetPe)}`}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#4C323E]">
                {loading && stock.currentPe === undefined ? 'กำลังดึงค่า P/E ล่าสุด...' : peVisual.summaryText}
              </span>
              {stock.peSource && (
                <span className="text-[11px] text-[#8C6474]">· {stock.peSource}</span>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="relative h-3 rounded-full overflow-visible bg-[#E5E7EB] my-3">
              {peVisual.hasPe ? (
                <div className="w-full h-full rounded-full overflow-hidden flex">
                  <div className="h-full bg-[#86EFAC]" style={{ width: '37.5%' }} />
                  <div className="h-full bg-[#FDE047]" style={{ width: '25%' }} />
                  <div className="h-full bg-[#FCA5A5]" style={{ width: '37.5%' }} />
                </div>
              ) : (
                <div className="w-full h-full rounded-full bg-[#E5E7EB]" />
              )}

              {targetPePct !== null && (
                <div
                  style={{ left: `${targetPePct}%` }}
                  title={`น้องหมีสีขาว · เป้าหมาย P/E: ${targetPe}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center transition-transform hover:scale-110"
                >
                  <KawaiiWhiteBearMarker
                    size={42}
                    title={`น้องหมีสีขาว · เป้าหมาย P/E: ${targetPe}`}
                  />
                </div>
              )}

              {peVisual.gaugePct !== null && (
                <div
                  style={{ left: `${peVisual.gaugePct}%` }}
                  title={`น้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${effectivePe}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center transition-transform hover:scale-110"
                >
                  <KawaiiBrownBearMarker
                    size={46}
                    title={`น้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${effectivePe}`}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[#7A5967] pt-1">
              <span>0</span>
              <span className="text-[#15803D] font-semibold">15 (ถูก)</span>
              <span className="text-[#B45309] font-semibold">25 (กลาง)</span>
              <span className="text-[#BE123C] font-semibold">40+ (แพง)</span>
            </div>
          </div>
        </div>

        {/* Price Range Bar with Kawaii Cat (Current Price) & Dog (Alert Target) */}
        <div className="bg-[#FFF8FA] border border-[#F4DFE7] rounded-xl px-4 sm:px-5 pt-3.5 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#6F4C5B] mb-14">
            <span>แถบวัดระดับราคาในช่วง {activeTimeLabel}</span>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono tabular-nums text-[11px] sm:text-xs">
              <span className="text-[#6F4C5B]">
                เข้าใกล้จุดต่ำสุด{' '}
                <strong className="text-[#15803D]">{summary.nearLowPct.toFixed(1)}%</strong>
              </span>
              <span className="text-[#D4A7B8]" aria-hidden="true">|</span>
              <span className="text-[#6F4C5B]">
                เข้าใกล้จุดสูงสุด{' '}
                <strong className="text-[#B53866]">{summary.nearHighPct.toFixed(1)}%</strong>
              </span>
            </div>
          </div>

          <div className="relative">
            {/* Gradient Range Track */}
            <div className="h-3.5 rounded-full bg-gradient-to-r from-[#F9D8E4] via-[#EE9AB8] to-[#B53866] shadow-inner" />

            {/* Optional target alert pins on the bar (Kawaii Dog) */}
            {tickerAlerts.map((alert) => {
              const span = summary.high - summary.low;
              if (span <= 0) return null;
              const pct = ((alert.targetPrice - summary.low) / span) * 100;
              if (pct < 0 || pct > 100) return null;
              return (
                <div
                  key={alert.id}
                  style={{ left: `${pct}%` }}
                  title={`น้องหมา · เป้าแจ้งเตือน LINE: ${formatPrice(alert.targetPrice, stock.currency)}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center transition-transform hover:scale-110"
                >
                  <KawaiiDogMarker
                    size={44}
                    title={`น้องหมา · เป้าแจ้งเตือน LINE: ${formatPrice(alert.targetPrice, stock.currency)}`}
                  />
                </div>
              );
            })}

            {/* Current Price Kawaii Cat Marker + Deep Pink Capsule */}
            <div
              style={{ left: `${summary.positionPct}%` }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
            >
              {/* Deep Pink Capsule above the kawaii cat */}
              <div
                style={{
                  transform: `translateX(${
                    summary.positionPct < 10 ? '26%' : summary.positionPct > 90 ? '-26%' : '0%'
                  })`,
                }}
                className="mb-1.5 -mt-[48px] px-3 py-1 rounded-full bg-[#B53866] text-white text-xs font-mono font-bold shadow-md whitespace-nowrap tabular-nums"
              >
                {formatPrice(stock.currentPrice, stock.currency)}
              </div>

              {/* Kawaii Cat marker on track */}
              <KawaiiCatMarker
                size={48}
                className="transition-transform hover:scale-110"
                title={`น้องแมว · ราคาปัจจุบัน: ${formatPrice(stock.currentPrice, stock.currency)}`}
              />
            </div>

            {/* 0% Left & 100% Right Labels */}
            <div className="flex items-start justify-between mt-4 text-xs">
              <div>
                <div className="font-mono font-bold text-[#36222B] tabular-nums">
                  {formatPrice(summary.low, stock.currency)}{' '}
                  <span className="text-[11px] font-semibold text-[#15803D]">
                    (+{summary.aboveLowPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="text-[11px] text-[#8C6474]">
                  ต่ำสุด (0%) · {formatThaiShortDate(summary.lowDate)} · เข้าใกล้ {summary.nearLowPct.toFixed(1)}%
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-[#36222B] tabular-nums">
                  {formatPrice(summary.high, stock.currency)}{' '}
                  <span className="text-[11px] font-semibold text-[#BE123C]">
                    (-{summary.belowHighPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="text-[11px] text-[#8C6474]">
                  สูงสุด (100%) · {formatThaiShortDate(summary.highDate)} · เข้าใกล้ {summary.nearHighPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Collapsible Yearly Low-High Breakdown Table inside the same main card */}
        {showYearlyTable && (
          <div className="bg-[#FFF9FB] border border-[#F2DAE3] rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#F2DCE4]">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#36222B]">
                  ตารางราคาต่ำสุด–สูงสุด แยกรายปี ({stock.ticker})
                </h3>
                <p className="text-xs text-[#7A5967] mt-0.5">
                  แสดงกรอบราคาแยกทีละปีปฏิทินตั้งแต่ปีเริ่มต้นของช่วงเวลาที่เลือกจนถึงปีปัจจุบัน (2026)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#B53866]">
                  กรอบสีชมพูเข้ม = ปีปัจจุบัน (2026)
                </span>
                <button
                  type="button"
                  onClick={() => setShowYearlyTable(false)}
                  className="text-xs font-semibold text-[#8C6474] hover:text-[#B53866] cursor-pointer"
                >
                  ซ่อนตาราง
                </button>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2">
                <thead>
                  <tr className="text-xs font-semibold text-[#7A5967]">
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
                          ? 'bg-[#FFF0F5] text-[#36222B]'
                          : 'bg-white hover:bg-[#FFF5F9] text-[#4C323E]'
                      }
                    >
                      <td
                        className={`py-2.5 px-3 rounded-l-xl font-mono font-bold tabular-nums ${
                          row.isCurrentYear
                            ? 'border-y-2 border-l-2 border-[#B53866] text-[#B53866]'
                            : 'border-y border-l border-[#F3DCE4]'
                        }`}
                      >
                        {row.year}
                        {row.isCurrentYear ? ' (ปีปัจจุบัน)' : ''}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          row.isCurrentYear ? 'border-y-2 border-[#B53866]' : 'border-y border-[#F3DCE4]'
                        }`}
                      >
                        {formatPrice(row.low, stock.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 hidden sm:table-cell text-xs text-[#7A5967] ${
                          row.isCurrentYear ? 'border-y-2 border-[#B53866]' : 'border-y border-[#F3DCE4]'
                        }`}
                      >
                        {formatThaiShortDate(row.lowDate)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          row.isCurrentYear ? 'border-y-2 border-[#B53866]' : 'border-y border-[#F3DCE4]'
                        }`}
                      >
                        {formatPrice(row.high, stock.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 hidden sm:table-cell text-xs text-[#7A5967] ${
                          row.isCurrentYear ? 'border-y-2 border-[#B53866]' : 'border-y border-[#F3DCE4]'
                        }`}
                      >
                        {formatThaiShortDate(row.highDate)}
                      </td>
                      <td
                        className={`py-2.5 px-3 rounded-r-xl text-right font-mono font-bold tabular-nums ${
                          row.isCurrentYear
                            ? 'border-y-2 border-r-2 border-[#B53866] text-[#B53866]'
                            : 'border-y border-r border-[#F3DCE4]'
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
    </section>
  );
};
