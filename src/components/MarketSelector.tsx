import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe,
  Search,
  TrendingUp,
  Flag,
  X,
  ChevronsRight,
  ChevronsLeft,
  PanelRightClose,
  GripVertical,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
} from 'lucide-react';
import type { StockMeta, Top50SortMode } from '../types';
import { formatPrice, formatVolume, sortTop50Stocks } from '../utils/stockCalculations';

export type MarketTab = 'search' | 'global' | 'us';

export const MIN_DRAWER_WIDTH = 220;
export const COMPACT_DRAWER_WIDTH = 250;
export const DEFAULT_DRAWER_WIDTH = 380;
export const MAX_DRAWER_WIDTH = 560;

export function getInitialDrawerWidth(): number {
  if (typeof window === 'undefined') return DEFAULT_DRAWER_WIDTH;
  if (window.innerWidth < 560) return Math.min(320, Math.max(MIN_DRAWER_WIDTH, window.innerWidth - 24));
  if (window.innerWidth < 1024) return Math.min(280, Math.max(MIN_DRAWER_WIDTH, Math.floor(window.innerWidth * 0.36)));
  return DEFAULT_DRAWER_WIDTH;
}

interface MarketSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: MarketTab;
  onChangeTab: (tab: MarketTab) => void;
  selectedTicker: string;
  onSelectTicker: (ticker: string) => void;
  globalTop50: StockMeta[];
  usTop50: StockMeta[];
  loadingTicker: boolean;
  drawerWidth: number;
  onChangeDrawerWidth: (width: number) => void;
  isCollapsed: boolean;
  onChangeCollapsed: (collapsed: boolean) => void;
  isResizing: boolean;
  onChangeResizing: (resizing: boolean) => void;
  top50UpdatedAt?: string | null;
  refreshingTop50?: boolean;
  onRefreshTop50?: () => void;
}

const QUICK_PICKS = ['NVDA', 'PLTR', 'ONDS', 'TSLA', 'AAPL', 'BDMS.BK', 'DELTA.BK', 'PTT.BK'];

const TAB_OPTIONS: Array<{
  id: MarketTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'search', label: 'ค้นหาหุ้นเอง', shortLabel: 'ค้นหา', Icon: Search },
  { id: 'global', label: 'Top 50 ทั่วโลก', shortLabel: 'ทั่วโลก', Icon: Globe },
  { id: 'us', label: 'Top 50 สหรัฐฯ', shortLabel: 'สหรัฐฯ', Icon: Flag },
];

export const MarketSelector: React.FC<MarketSelectorProps> = ({
  isOpen,
  onClose,
  activeTab,
  onChangeTab,
  selectedTicker,
  onSelectTicker,
  globalTop50,
  usTop50,
  loadingTicker,
  drawerWidth,
  onChangeDrawerWidth,
  isCollapsed,
  onChangeCollapsed,
  isResizing,
  onChangeResizing,
  top50UpdatedAt,
  refreshingTop50 = false,
  onRefreshTop50,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [listFilter, setListFilter] = useState('');
  const [sortMode, setSortMode] = useState<Top50SortMode>('volume');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const clampWidth = useCallback((w: number) => {
    const viewportMax =
      typeof window !== 'undefined'
        ? window.innerWidth >= 560
          ? Math.min(MAX_DRAWER_WIDTH, Math.max(MIN_DRAWER_WIDTH, window.innerWidth - 360))
          : Math.min(MAX_DRAWER_WIDTH, Math.max(MIN_DRAWER_WIDTH, window.innerWidth - 16))
        : MAX_DRAWER_WIDTH;
    return Math.round(Math.min(viewportMax, Math.max(MIN_DRAWER_WIDTH, w)));
  }, []);

  // Pointer drag-to-resize on the left border (works with mouse & touch)
  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      const delta = start.startX - e.clientX;
      onChangeDrawerWidth(clampWidth(start.startWidth + delta));
    };

    const handlePointerUp = () => {
      onChangeResizing(false);
      dragStartRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizing, clampWidth, onChangeDrawerWidth, onChangeResizing]);

  useEffect(() => {
    if (isOpen && !isCollapsed && activeTab === 'search') {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, isCollapsed, activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStartRef.current = { startX: e.clientX, startWidth: drawerWidth };
    onChangeResizing(true);
  };

  const isNarrow = drawerWidth <= 325;

  const handleToggleCompactWidth = () => {
    if (isNarrow) {
      onChangeDrawerWidth(clampWidth(DEFAULT_DRAWER_WIDTH));
    } else {
      onChangeDrawerWidth(clampWidth(COMPACT_DRAWER_WIDTH));
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim().toUpperCase();
    if (!cleaned) return;
    onSelectTicker(cleaned);
  };

  const activeList = activeTab === 'global' ? globalTop50 : usTop50;

  const filteredList = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    const matched = !q
      ? activeList
      : activeList.filter(
          (item) =>
            item.ticker.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            item.market.toLowerCase().includes(q)
        );
    return sortTop50Stocks(matched, sortMode);
  }, [activeList, listFilter, sortMode]);

  return (
    <>
      {/* Minimized Right-Edge Docked Tab when Collapsed Sideways */}
      {isOpen && isCollapsed && (
        <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end">
          <button
            type="button"
            onClick={() => onChangeCollapsed(false)}
            aria-label="กางแถบวอลุ่มหุ้นออก"
            title="แตะเพื่อกางแถบวอลุ่มหุ้นออก"
            className="flex flex-col items-center gap-1.5 py-3.5 px-2 rounded-l-2xl bg-[#D14B7B] hover:bg-[#BA3B69] text-white shadow-[-4px_4px_18px_-4px_rgba(51,36,42,0.22)] border border-r-0 border-[#F0C2D3] transition-transform cursor-pointer"
          >
            <ChevronsLeft className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-bold [writing-mode:vertical-rl] tracking-wide">
              วอลุ่มหุ้น
            </span>
          </button>
        </div>
      )}

      <aside
        id="market-section"
        aria-label="แผงเลือกหุ้นและวอลุ่ม Top 50"
        aria-hidden={!isOpen || isCollapsed}
        style={{ width: `${drawerWidth}px` }}
        className={`fixed inset-y-0 right-0 z-40 max-w-[95vw] bg-[#FFFCFD] border-l ${
          isResizing
            ? 'border-[#D14B7B] select-none transition-none'
            : 'border-[#F2D8E1] transition-all duration-200 ease-out'
        } shadow-[-14px_0_36px_-14px_rgba(51,36,42,0.14)] flex flex-col ${
          isOpen && !isCollapsed ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Left-Edge Drag Handle for Sideways Resizing */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="ลากเพื่อย่อหรือขยายความกว้างแถบวอลุ่ม"
          title="ลากซ้าย-ขวาเพื่อปรับขนาดความกว้าง (กราฟจะขยับตามอัตโนมัติ)"
          onPointerDown={handleStartResize}
          className="group absolute -left-2.5 inset-y-0 w-5 z-50 cursor-ew-resize touch-none flex items-center justify-center"
        >
          <div
            className={`w-4 h-12 rounded-full border shadow-sm flex items-center justify-center transition-colors ${
              isResizing
                ? 'bg-[#D14B7B] border-[#D14B7B] text-white'
                : 'bg-[#FFFCFD] border-[#ECC7D4] text-[#C73D6E] group-hover:bg-[#FDEAF1] group-hover:border-[#D14B7B]'
            }`}
          >
            <GripVertical className="w-3 h-3" />
          </div>
        </div>

        {/* Drawer Top Header */}
        <div
          className={`${
            isNarrow ? 'px-3 py-2.5 space-y-2' : 'px-4 sm:px-5 py-3.5 space-y-3'
          } border-b border-[#F2D8E1] bg-[#FCEBF0] shrink-0`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className={`${isNarrow ? 'text-xs' : 'text-sm sm:text-base'} font-bold text-[#33242A] truncate`}>
                {isNarrow ? 'วอลุ่มตลาด' : 'เลือกหุ้นและวอลุ่มตลาด'}
              </h2>
              {!isNarrow && (
                <p className="text-[11px] text-[#6B535D] truncate">
                  {top50UpdatedAt
                    ? `อัปเดตวอลุ่มล่าสุด ${new Date(top50UpdatedAt).toLocaleTimeString('th-TH', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}`
                    : 'กราฟด้านซ้ายขยับปรับขนาดตามอัตโนมัติค่ะ'}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onRefreshTop50 && (
                <button
                  type="button"
                  onClick={onRefreshTop50}
                  disabled={refreshingTop50}
                  aria-label="อัปเดต Top 50 ล่าสุด"
                  title="อัปเดต Top 50 ล่าสุด"
                  className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingTop50 ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleCompactWidth}
                aria-label={isNarrow ? 'ขยายความกว้างแถบวอลุ่ม' : 'ย่อความกว้างแถบวอลุ่ม'}
                title={isNarrow ? 'ขยายแถบวอลุ่มให้กว้างขึ้น' : 'ย่อแถบวอลุ่มให้แคบลง'}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FFFCFD] border border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E] transition-colors cursor-pointer"
              >
                {isNarrow ? (
                  <>
                    <ChevronsLeft className="w-3.5 h-3.5" />
                    <span>ขยาย</span>
                  </>
                ) : (
                  <>
                    <ChevronsRight className="w-3.5 h-3.5" />
                    <span>ย่อข้าง</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangeCollapsed(true)}
                aria-label="พับเก็บแถบวอลุ่มไว้ขอบขวา"
                title="พับเก็บแถบวอลุ่มไว้ขอบขวา"
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E] transition-colors cursor-pointer"
              >
                <PanelRightClose className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดแผงเลือกหุ้น"
                title="ปิดแผงเลือกหุ้น"
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mode Switcher inside Drawer */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#FADCE6] border border-[#F0C2D3] rounded-xl">
            {TAB_OPTIONS.map(({ id, label, shortLabel, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`inline-flex items-center justify-center gap-1 ${
                    isNarrow ? 'px-1.5 py-1.5 text-[11px]' : 'px-2 py-1.5 text-xs'
                  } rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#D14B7B] text-white shadow-xs'
                      : 'text-[#6B535D] hover:text-[#C73D6E]'
                  }`}
                >
                  <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="truncate">{isNarrow ? shortLabel : label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawer Scrollable Content */}
        <div className={`flex-1 overflow-y-auto ${isNarrow ? 'p-2.5 gap-2.5' : 'p-4 gap-3.5'} flex flex-col`}>
          {/* Tab 1: Custom Search */}
          {activeTab === 'search' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSearchSubmit}
                className={`flex ${isNarrow ? 'flex-col' : 'flex-col sm:flex-row'} gap-2`}
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8F747F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={isNarrow ? 'เช่น NVDA, PLTR' : 'พิมพ์ชื่อย่อ เช่น NVDA, PLTR, ONDS, BDMS.BK'}
                    aria-label="ค้นหาชื่อย่อหุ้น"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs sm:text-sm text-[#33242A] placeholder:text-[#A88E98] focus:outline-none focus:border-[#D14B7B] focus:ring-2 focus:ring-[#D14B7B]/15 uppercase"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingTicker}
                  className="h-10 px-4 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {loadingTicker ? 'กำลังโหลด...' : 'ค้นหา'}
                </button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#8F747F]">หุ้นแนะนำกดดูไว:</div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PICKS.map((t) => {
                    const active = selectedTicker === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onSelectTicker(t)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#D14B7B] text-white'
                            : 'bg-[#FCEBF0] text-[#6B535D] border border-[#F0C2D3] hover:border-[#D14B7B] hover:text-[#C73D6E]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2 & 3: Top 50 Volume Tables */}
          {(activeTab === 'global' || activeTab === 'us') && (
            <div className="flex-1 flex flex-col min-h-0 space-y-2.5">
              {!isNarrow && (
                <div className="flex items-center gap-2 text-xs text-[#6B535D]">
                  <TrendingUp className="w-4 h-4 text-[#C73D6E] shrink-0" />
                  <span className="truncate">
                    {activeTab === 'global'
                      ? 'อันดับ 1–50 หุ้นที่มีปริมาณซื้อขายสูงสุดทั่วโลก'
                      : 'อันดับ 1–50 หุ้นที่มีปริมาณซื้อขายสูงสุดในตลาดสหรัฐฯ'}
                  </span>
                </div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8F747F] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={listFilter}
                  onChange={(e) => setListFilter(e.target.value)}
                  placeholder={isNarrow ? 'กรองหุ้น...' : 'กรองชื่อหุ้นในตาราง...'}
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[#FDF0F4] border border-[#ECC7D4] text-xs text-[#33242A] placeholder:text-[#A88E98] focus:outline-none focus:border-[#D14B7B]"
                />
              </div>

              {/* Sort Controls by Daily Change % */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSortMode('volume')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sortMode === 'volume'
                      ? 'bg-[#D14B7B] border-[#D14B7B] text-white'
                      : 'bg-[#FDF4F7] border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E]'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3 shrink-0" />
                  <span>{isNarrow ? 'วอลุ่ม' : 'อันดับวอลุ่ม'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('change_desc')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sortMode === 'change_desc'
                      ? 'bg-[#356349] border-[#356349] text-white'
                      : 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349] hover:border-[#6FA183]'
                  }`}
                >
                  <ArrowUp className="w-3 h-3 shrink-0" />
                  <span>{isNarrow ? '% มาก→น้อย' : '% เปลี่ยนแปลง (มากไปน้อย)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('change_asc')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    sortMode === 'change_asc'
                      ? 'bg-[#9E3B4D] border-[#9E3B4D] text-white'
                      : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D] hover:border-[#D14B7B]'
                  }`}
                >
                  <ArrowDown className="w-3 h-3 shrink-0" />
                  <span>{isNarrow ? '% น้อย→มาก' : '% เปลี่ยนแปลง (น้อยไปมาก)'}</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 border border-[#F2D8E1] rounded-xl overflow-hidden bg-[#FFFCFD]">
                <div className="h-full overflow-y-auto">
                  {isNarrow ? (
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 z-10 bg-[#FCEBF0] border-b border-[#F2D8E1] text-[10px] font-semibold text-[#6B535D]">
                        <tr>
                          <th className="py-2 pl-2 pr-1">หุ้น</th>
                          <th className="py-2 px-1 text-right">ราคา</th>
                          <th className="py-2 pl-1 pr-2 text-right">วอลุ่ม</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7E3EA] text-[11px]">
                        {filteredList.map((stock) => {
                          const isSelected = stock.ticker === selectedTicker;
                          const isUp = stock.changePct >= 0;
                          return (
                            <tr
                              key={stock.ticker}
                              onClick={() => onSelectTicker(stock.ticker)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-[#FADCE6]' : 'hover:bg-[#FDF0F4]'
                              }`}
                            >
                              <td className="py-2 pl-2 pr-1">
                                <div className="flex items-center gap-1">
                                  <span className="font-mono text-[10px] text-[#8F747F] tabular-nums w-4 shrink-0">
                                    {stock.rank}
                                  </span>
                                  <span className="font-mono font-bold text-[#33242A] leading-tight">
                                    {stock.ticker}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2 px-1 text-right font-mono tabular-nums leading-tight">
                                <div className="font-semibold text-[#33242A]">
                                  {formatPrice(stock.currentPrice, stock.currency)}
                                </div>
                                <div
                                  className={`text-[10px] font-semibold ${
                                    isUp ? 'text-[#356349]' : 'text-[#9E3B4D]'
                                  }`}
                                >
                                  {isUp ? '+' : ''}
                                  {stock.changePct.toFixed(1)}%
                                </div>
                              </td>
                              <td className="py-2 pl-1 pr-2 text-right font-mono text-[11px] text-[#6B535D] tabular-nums">
                                {formatVolume(stock.latestVolume)}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredList.length === 0 && (
                          <tr>
                            <td colSpan={3} className="py-6 text-center text-xs text-[#8F747F]">
                              ไม่พบ "{listFilter}"
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 z-10 bg-[#FCEBF0] border-b border-[#F2D8E1] text-[11px] font-semibold text-[#6B535D]">
                        <tr>
                          <th className="py-2.5 px-2 w-8 text-center">#</th>
                          <th className="py-2.5 px-2">หุ้น / บริษัท</th>
                          <th className="py-2.5 px-2 text-right">ล่าสุด</th>
                          <th className="py-2.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setSortMode((prev) =>
                                  prev === 'change_desc'
                                    ? 'change_asc'
                                    : prev === 'change_asc'
                                      ? 'volume'
                                      : 'change_desc'
                                )
                              }
                              title="คลิกเพื่อสลับเรียงลำดับตาม % เปลี่ยนแปลง"
                              className="inline-flex items-center justify-end gap-1 hover:text-[#C73D6E] cursor-pointer"
                            >
                              <span>เปลี่ยน</span>
                              {sortMode === 'change_desc' ? (
                                <ArrowUp className="w-3 h-3 text-[#356349]" />
                              ) : sortMode === 'change_asc' ? (
                                <ArrowDown className="w-3 h-3 text-[#9E3B4D]" />
                              ) : (
                                <ArrowUpDown className="w-3 h-3 opacity-60" />
                              )}
                            </button>
                          </th>
                          <th className="py-2.5 px-2 text-right">วอลุ่ม</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7E3EA] text-xs">
                        {filteredList.map((stock) => {
                          const isSelected = stock.ticker === selectedTicker;
                          const isUp = stock.changePct >= 0;
                          return (
                            <tr
                              key={stock.ticker}
                              onClick={() => onSelectTicker(stock.ticker)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-[#FADCE6]' : 'hover:bg-[#FDF0F4]'
                              }`}
                            >
                              <td className="py-2 px-2 text-center font-mono text-xs text-[#8F747F] tabular-nums">
                                {stock.rank}
                              </td>
                              <td className="py-2 px-2">
                                <div className="font-mono font-bold text-[#33242A] leading-tight">
                                  {stock.ticker}
                                </div>
                                <div className="text-[11px] text-[#6B535D] truncate max-w-[115px] sm:max-w-[140px]">
                                  {stock.name}
                                </div>
                              </td>
                              <td className="py-2 px-2 text-right font-mono font-semibold text-[#33242A] tabular-nums text-xs">
                                {formatPrice(stock.currentPrice, stock.currency)}
                              </td>
                              <td
                                className={`py-2 px-2 text-right font-mono text-xs font-semibold tabular-nums ${
                                  isUp ? 'text-[#356349]' : 'text-[#9E3B4D]'
                                }`}
                              >
                                {isUp ? '+' : ''}
                                {stock.changePct.toFixed(2)}%
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-xs text-[#6B535D] tabular-nums">
                                {formatVolume(stock.latestVolume)}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredList.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-xs text-[#8F747F]">
                              ไม่พบหุ้นที่ตรงกับคำค้นหา "{listFilter}"
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
