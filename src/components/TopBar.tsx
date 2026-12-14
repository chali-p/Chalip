import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  Radar,
  Search,
  Globe,
  Flag,
  LogOut,
  Settings,
  ChevronDown,
  TrendingUp,
  LayoutDashboard,
  SlidersHorizontal,
  QrCode,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  EyeOff,
} from 'lucide-react';
import type { AppView, StockSeriesData, TimeframePreset } from '../types';
import type { MarketTab } from './MarketSelector';
import { ChaliProfileFrame } from './ChaliProfileFrame';
import {
  formatPrice,
  formatThaiShortDate,
  formatVolume,
  presetToDays,
  sliceHistoryByDays,
} from '../utils/stockCalculations';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  activeMarketTab: MarketTab;
  marketDrawerOpen: boolean;
  onSelectMarketTab: (tab: MarketTab) => void;
  isAdmin: boolean;
  onOpenUnlock: () => void;
  onOpenSettings: () => void;
  onLockAdmin: () => void;
  onOpenQrModal: () => void;
  stock: StockSeriesData;
  preset: TimeframePreset | null;
  customDays: number | null;
  customLabel: string;
  onSelectPreset: (p: TimeframePreset) => void;
  onRefreshQuote: () => void;
  loadingTicker: boolean;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'stocks', label: 'วิเคราะห์หุ้น Top 50', Icon: TrendingUp },
  { id: 'dashboard', label: 'ภาพรวม (Dashboard)', Icon: LayoutDashboard },
  { id: 'manage', label: 'จัดการเรดาร์ & งาน', Icon: Radar },
  { id: 'settings', label: 'ตั้งค่า LINE & Passkey', Icon: SlidersHorizontal },
];

const MARKET_TABS: Array<{
  id: MarketTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'search', label: 'ค้นหาหุ้นเอง', Icon: Search },
  { id: 'global', label: 'Top 50 วอลุ่มทั่วโลก', Icon: Globe },
  { id: 'us', label: 'Top 50 วอลุ่มสหรัฐฯ', Icon: Flag },
];

const QUICK_MARKET_BUTTONS: Array<{
  id: MarketTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'us', label: 'หุ้น Top 50 อเมริกา', shortLabel: 'Top 50 อเมริกา', Icon: Flag },
  { id: 'global', label: 'หุ้น Top 50 ทั่วโลก', shortLabel: 'Top 50 ทั่วโลก', Icon: Globe },
];

const COVER_PRESETS: TimeframePreset[] = ['3M', '6M', '1Y', '3Y', '5Y'];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  activeMarketTab,
  marketDrawerOpen,
  onSelectMarketTab,
  isAdmin,
  onOpenUnlock,
  onOpenSettings,
  onLockAdmin,
  onOpenQrModal,
  stock,
  preset,
  customDays,
  customLabel,
  onSelectPreset,
  onRefreshQuote,
  loadingTicker,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsButtonVisible, setSettingsButtonVisible] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const emptyClickCountRef = useRef(0);
  const emptyClickResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (emptyClickResetTimerRef.current !== null) {
        window.clearTimeout(emptyClickResetTimerRef.current);
      }
    };
  }, []);

  const handleHeaderEmptySpaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, select, textarea, [role="menu"], [data-portrait-frame="true"]'
      )
    ) {
      return;
    }

    emptyClickCountRef.current += 1;
    if (emptyClickResetTimerRef.current !== null) {
      window.clearTimeout(emptyClickResetTimerRef.current);
      emptyClickResetTimerRef.current = null;
    }

    if (emptyClickCountRef.current >= 5) {
      emptyClickCountRef.current = 0;
      setSettingsButtonVisible((prev) => {
        const next = !prev;
        if (!next) setMenuOpen(false);
        return next;
      });
      return;
    }

    emptyClickResetTimerRef.current = window.setTimeout(() => {
      emptyClickCountRef.current = 0;
      emptyClickResetTimerRef.current = null;
    }, 2500);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const activeDays = customDays ?? presetToDays(preset ?? '1Y');
  const activeTimeLabel = customDays ? customLabel : preset ?? '1Y';

  const slicedBars = useMemo(
    () => sliceHistoryByDays(stock.history, activeDays),
    [stock.history, activeDays]
  );

  // Normalized 1000x240 SVG coordinates (lines/area scale cleanly; labels use HTML overlays)
  const SVG_W = 1000;
  const SVG_H = 240;
  const PAD_L = 16;
  const PAD_R = 115;
  const PAD_T = 46;
  const PAD_B = 34;
  const PLOT_W = SVG_W - PAD_L - PAD_R;
  const PLOT_H = SVG_H - PAD_T - PAD_B;

  const chartGeom = useMemo(() => {
    if (slicedBars.length === 0) return null;
    const closes = slicedBars.map((b) => b.close);
    const minVal = Math.min(...closes, stock.currentPrice);
    const maxVal = Math.max(...closes, stock.currentPrice);
    const padSpan = (maxVal - minVal) * 0.1 || maxVal * 0.05 || 1;
    const yMin = Math.max(0, minVal - padSpan);
    const yMax = maxVal + padSpan;
    const ySpan = yMax - yMin || 1;

    const points = slicedBars.map((bar, i) => {
      const x =
        PAD_L +
        (slicedBars.length === 1 ? PLOT_W : (i / (slicedBars.length - 1)) * PLOT_W);
      const y = PAD_T + PLOT_H - ((bar.close - yMin) / ySpan) * PLOT_H;
      return { x, y, bar };
    });

    const lastPt = points[points.length - 1];
    lastPt.y = PAD_T + PLOT_H - ((stock.currentPrice - yMin) / ySpan) * PLOT_H;

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + PLOT_H).toFixed(1)} Z`;

    const gridYs = [0, 0.35, 0.7, 1].map((ratio) => ({
      y: PAD_T + ratio * PLOT_H,
      val: yMax - ratio * ySpan,
    }));

    return { points, linePath, areaPath, lastPt, gridYs };
  }, [slicedBars, stock.currentPrice]);

  const hoveredPoint = hoverIdx !== null && chartGeom ? chartGeom.points[hoverIdx] : null;
  const isUp = stock.changePct >= 0;

  const handleCoverPointer = (clientX: number, rect: DOMRect) => {
    if (!chartGeom || chartGeom.points.length === 0) return;
    const relX = ((clientX - rect.left) / rect.width) * SVG_W;
    const ratio = Math.min(1, Math.max(0, (relX - PAD_L) / PLOT_W));
    const idx = Math.round(ratio * (chartGeom.points.length - 1));
    setHoverIdx(idx);
  };

  const currentViewLabel =
    NAV_ITEMS.find((n) => n.id === activeView)?.label ?? 'วิเคราะห์หุ้น Top 50';

  return (
    <header className="bg-[#FFFCFD] border-b border-[#F2D8E1]">
      <div className="max-w-[1280px] mx-auto px-0 sm:px-6">
        {/* Facebook Cover Photo = Interactive Stock Chart */}
        <div
          className="relative w-full h-[225px] sm:h-[285px] lg:h-[325px] sm:rounded-b-3xl overflow-hidden border-b sm:border-x border-[#F2D8E1] bg-gradient-to-b from-[#FFFCFD] via-[#FDF4F7] to-[#FCEBF0]"
          onMouseMove={(e) => handleCoverPointer(e.clientX, e.currentTarget.getBoundingClientRect())}
          onMouseLeave={() => setHoverIdx(null)}
          onTouchMove={(e) => {
            const t = e.touches[0];
            if (t) handleCoverPointer(t.clientX, e.currentTarget.getBoundingClientRect());
          }}
        >
          {/* Interactive Chart Layer */}
          {chartGeom && (
            <>
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full select-none pointer-events-none"
                aria-label={`กราฟหน้าปกหุ้น ${stock.ticker}`}
              >
                <defs>
                  <linearGradient id="chalipCoverGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EA7DA5" stopOpacity="0.34" />
                    <stop offset="75%" stopColor="#F9D0DF" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#FDF4F7" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {chartGeom.gridYs.map((g, idx) => (
                  <line
                    key={idx}
                    x1={PAD_L}
                    y1={g.y}
                    x2={PAD_L + PLOT_W}
                    y2={g.y}
                    stroke="#F0D2DD"
                    strokeDasharray="5 5"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}

                <path d={chartGeom.areaPath} fill="url(#chalipCoverGrad)" />
                <path
                  d={chartGeom.linePath}
                  fill="none"
                  stroke="#D14B7B"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />

                {hoveredPoint && (
                  <line
                    x1={hoveredPoint.x}
                    y1={PAD_T}
                    x2={hoveredPoint.x}
                    y2={PAD_T + PLOT_H}
                    stroke="#C73D6E"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>

              {/* Right-Side Grid Reference Prices */}
              {chartGeom.gridYs.map((g, idx) => (
                <div
                  key={idx}
                  style={{ top: `${(g.y / SVG_H) * 100}%` }}
                  className="hidden sm:block absolute right-3 -translate-y-1/2 text-[10px] font-mono text-[#8F747F] pointer-events-none tabular-nums"
                >
                  {formatPrice(g.val, stock.currency)}
                </div>
              ))}

              {/* Current Price Dot & Capsule on Right Edge of Chart */}
              <div
                style={{
                  left: `${(chartGeom.lastPt.x / SVG_W) * 100}%`,
                  top: `${(chartGeom.lastPt.y / SVG_H) * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
              >
                <div className="w-3 h-3 rounded-full bg-[#D14B7B] border-2 border-[#FFFCFD] shadow-xs" />
                <div className="absolute right-full mr-2 sm:right-auto sm:left-3 sm:mr-0 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full bg-[#D14B7B] text-white text-[11px] font-mono font-bold shadow-sm whitespace-nowrap tabular-nums">
                  {formatPrice(stock.currentPrice, stock.currency)}
                </div>
              </div>

              {/* Hover Point Dot & Tooltip */}
              {hoveredPoint && (
                <>
                  <div
                    style={{
                      left: `${(hoveredPoint.x / SVG_W) * 100}%`,
                      top: `${(hoveredPoint.y / SVG_H) * 100}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#FFFCFD] border-2 border-[#D14B7B] z-10 pointer-events-none"
                  />
                  <div
                    style={{
                      left: `${Math.min(78, Math.max(22, (hoveredPoint.x / SVG_W) * 100))}%`,
                    }}
                    className="absolute top-14 -translate-x-1/2 z-20 px-3 py-1.5 rounded-xl bg-[#FFFCFD]/95 border border-[#F0C2D3] shadow-sm text-[11px] font-mono text-[#33242A] whitespace-nowrap pointer-events-none tabular-nums"
                  >
                    {formatThaiShortDate(hoveredPoint.bar.date)} ·{' '}
                    <strong className="text-[#C73D6E]">
                      {formatPrice(hoveredPoint.bar.close, stock.currency)}
                    </strong>{' '}
                    · {formatVolume(hoveredPoint.bar.volume)}
                  </div>
                </>
              )}

              {/* Cover Bottom-Right Dates (kept clear of bottom-left Facebook portrait) */}
              {slicedBars.length >= 2 && (
                <div className="hidden sm:flex items-center justify-between absolute bottom-2.5 left-[215px] lg:left-[235px] right-24 text-[11px] font-medium text-[#8F747F] pointer-events-none">
                  <span>{formatThaiShortDate(slicedBars[0].date)}</span>
                  <span>{formatThaiShortDate(slicedBars[Math.floor(slicedBars.length / 2)].date)}</span>
                  <span>{formatThaiShortDate(slicedBars[slicedBars.length - 1].date)}</span>
                </div>
              )}
            </>
          )}

          {/* Cover Top Overlay: Selected Stock Ticker + Timeframe Switcher */}
          <div className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 pt-3">
            <button
              type="button"
              onClick={() => onChangeView('stocks')}
              className="inline-flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 rounded-xl bg-[#FFFCFD]/92 backdrop-blur-xs border border-[#F0C2D3] shadow-2xs hover:border-[#D14B7B] transition-colors cursor-pointer min-w-0"
            >
              <span className="font-mono font-bold text-xs sm:text-sm text-[#33242A]">
                {stock.ticker}
              </span>
              <span className="hidden md:inline text-xs text-[#6B535D] truncate max-w-[160px]">
                {stock.name}
              </span>
              <span className="font-mono font-bold text-xs sm:text-sm text-[#C73D6E] tabular-nums">
                {formatPrice(stock.currentPrice, stock.currency)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold tabular-nums ${
                  isUp ? 'text-[#356349]' : 'text-[#9E3B4D]'
                }`}
              >
                {isUp ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                {isUp ? '+' : ''}
                {stock.changePct.toFixed(2)}%
              </span>
              <span className="text-[11px] font-mono text-[#8F747F] hidden sm:inline">
                ({activeTimeLabel})
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden sm:inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#FFFCFD]/92 backdrop-blur-xs border border-[#F0C2D3]">
                {COVER_PRESETS.map((p) => {
                  const isActive = preset === p && customDays === null;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onSelectPreset(p)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#D14B7B] text-white'
                          : 'text-[#6B535D] hover:text-[#C73D6E]'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onRefreshQuote}
                disabled={loadingTicker}
                title="อัปเดตกราฟราคาล่าสุด"
                className="w-8 h-8 rounded-xl bg-[#FFFCFD]/92 backdrop-blur-xs border border-[#F0C2D3] hover:border-[#D14B7B] text-[#6B535D] hover:text-[#C73D6E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTicker ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Facebook Profile Overlap Row: Large Portrait Left + Identity + Quick Top 50 + Stealth Settings Dropdown Right */}
        <div
          onClick={handleHeaderEmptySpaceClick}
          className="px-4 sm:px-6 pb-4 sm:pb-5 flex items-end justify-between gap-3 sm:gap-5 select-none"
        >
          {/* Left: Large Facebook-Sized Vertical Portrait Overlapping Cover Bottom-Left + Brand Name */}
          <div className="flex items-end gap-3.5 sm:gap-5 min-w-0">
            <div
              data-portrait-frame="true"
              className="-mt-20 sm:-mt-28 lg:-mt-32 relative z-30 shrink-0"
            >
              <ChaliProfileFrame size="facebook" />
            </div>

            <div className="pb-1 sm:pb-2 min-w-0 space-y-1">
              <button
                type="button"
                onClick={() => onChangeView('stocks')}
                className="flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B] rounded-lg"
              >
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#FDEAF1] border border-[#F0C2D3] flex items-center justify-center shrink-0 text-[#C73D6E]">
                  <Radar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <h1 className="text-lg sm:text-2xl lg:text-[26px] font-bold tracking-tight text-[#33242A] truncate">
                  Chalip Radar
                </h1>
              </button>

              <p className="text-xs sm:text-sm text-[#6B535D] truncate">
                Chali · {isAdmin ? 'โหมดเจ้าของ' : 'สาธารณะ (อ่านอย่างเดียว)'} · {currentViewLabel}
              </p>
            </div>
          </div>

          {/* Middle-Right (Circled Space): Quick Access for Most-Viewed Top 50 US & Global */}
          <nav
            aria-label="ทางลัดรายชื่อหุ้นยอดนิยม"
            className="hidden lg:flex items-center justify-end gap-2.5 flex-1 min-w-0 pb-1 sm:pb-2"
          >
            {QUICK_MARKET_BUTTONS.map(({ id, label, Icon }) => {
              const isCurrent =
                activeView === 'stocks' && activeMarketTab === id && marketDrawerOpen;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => {
                    setMenuOpen(false);
                    onSelectMarketTab(id);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B] ${
                    isCurrent
                      ? 'bg-[#FDEAF1] border-[#D14B7B] text-[#C73D6E] shadow-xs'
                      : 'bg-[#FDF4F7] hover:bg-[#FDEAF1] border-[#F0C2D3] hover:border-[#D14B7B] text-[#4D3841] hover:text-[#C73D6E]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#D14B7B]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Hidden Settings / Menu Dropdown Button (revealed after 5 clicks on empty space) */}
          {settingsButtonVisible && (
            <div ref={menuRef} className="relative z-40 pb-1 sm:pb-2 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[42px] rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>ตั้งค่า</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-[#FFFCFD] border border-[#F0C2D3] shadow-[0_18px_42px_-12px_rgba(51,36,42,0.25)] p-2 z-50 space-y-1"
              >
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#8F747F]">
                  เลือกหน้าใช้งาน
                </div>

                {NAV_ITEMS.map(({ id, label, Icon }) => {
                  const isActive = activeView === id;
                  const isLockedSettings = id === 'settings' && !isAdmin;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onChangeView(id);
                        setMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#FDEAF1] text-[#C73D6E]'
                          : 'text-[#33242A] hover:bg-[#FCEBF0] hover:text-[#C73D6E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {isLockedSettings && (
                          <Lock className="w-3.5 h-3.5 text-[#C73D6E]" aria-label="ล็อกเฉพาะเจ้าของ" />
                        )}
                        {isActive && <Check className="w-4 h-4 text-[#D14B7B]" />}
                      </span>
                    </button>
                  );
                })}

                <div className="my-1 border-t border-[#F5E2E9]" />

                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#8F747F]">
                  ค้นหา &amp; รายชื่อหุ้น Top 50
                </div>

                {MARKET_TABS.map(({ id, label, Icon }) => {
                  const isCurrent =
                    activeView === 'stocks' && activeMarketTab === id && marketDrawerOpen;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectMarketTab(id);
                        setMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#FDEAF1] text-[#C73D6E]'
                          : 'text-[#33242A] hover:bg-[#FCEBF0] hover:text-[#C73D6E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      {isCurrent && <Check className="w-4 h-4 shrink-0 text-[#D14B7B]" />}
                    </button>
                  );
                })}

                <div className="my-1 border-t border-[#F5E2E9]" />

                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#8F747F]">
                  โหมดส่วนตัว &amp; LINE
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenQrModal();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#33242A] hover:bg-[#FCEBF0] hover:text-[#C73D6E] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <QrCode className="w-4 h-4 shrink-0 text-[#C73D6E]" />
                    <span className="truncate">ติดต่อ QR LINE (ล็อกรหัสประจำวัน)</span>
                  </span>
                  <Lock className="w-3.5 h-3.5 shrink-0 text-[#C73D6E]" />
                </button>

                {isAdmin ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#C73D6E] bg-[#FDEAF1] hover:bg-[#FAD9E5] transition-colors cursor-pointer"
                    >
                      <Unlock className="w-4 h-4 shrink-0" />
                      <span>ตั้งค่าโหมดเจ้าของ (LINE / Passkey)</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onLockAdmin();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#9E3B4D] hover:bg-[#FCEEEF] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>ล็อคกลับเป็นโหมดสาธารณะ</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenUnlock();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#D14B7B] hover:bg-[#BA3B69] transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>ปลดล็อกเจ้าของ (แก้ไข / ตั้งค่า)</span>
                  </button>
                )}

                <div className="my-1 border-t border-[#F5E2E9]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setSettingsButtonVisible(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#8F747F] hover:bg-[#FCEBF0] hover:text-[#6B535D] transition-colors cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>ซ่อนปุ่มตั้งค่า</span>
                </button>
              </div>
            )}
            </div>
          )}
        </div>

        {/* Mobile / Tablet Quick Access Bar for Top 50 US & Global */}
        <nav
          aria-label="ทางลัดรายชื่อหุ้นยอดนิยมบนมือถือ"
          className="flex lg:hidden items-center gap-2 px-4 sm:px-6 pb-3.5 pt-2 border-t border-[#F5E2E9]"
        >
          {QUICK_MARKET_BUTTONS.map(({ id, shortLabel, Icon }) => {
            const isCurrent =
              activeView === 'stocks' && activeMarketTab === id && marketDrawerOpen;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  setMenuOpen(false);
                  onSelectMarketTab(id);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B] ${
                  isCurrent
                    ? 'bg-[#FDEAF1] border-[#D14B7B] text-[#C73D6E] shadow-xs'
                    : 'bg-[#FDF4F7] hover:bg-[#FDEAF1] border-[#F0C2D3] hover:border-[#D14B7B] text-[#4D3841] hover:text-[#C73D6E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[#D14B7B]" />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
