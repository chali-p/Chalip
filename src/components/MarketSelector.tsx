import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Search, TrendingUp, Flag, X } from 'lucide-react';
import type { StockMeta } from '../types';
import { formatPrice, formatVolume } from '../utils/stockCalculations';

export type MarketTab = 'search' | 'global' | 'us';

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
}

const QUICK_PICKS = ['NVDA', 'PLTR', 'ONDS', 'TSLA', 'AAPL', 'BDMS.BK', 'DELTA.BK', 'PTT.BK'];

const TAB_OPTIONS: Array<{ id: MarketTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'search', label: 'ค้นหาหุ้นเอง', Icon: Search },
  { id: 'global', label: 'Top 50 ทั่วโลก', Icon: Globe },
  { id: 'us', label: 'Top 50 สหรัฐฯ', Icon: Flag },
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
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [listFilter, setListFilter] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && activeTab === 'search') {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim().toUpperCase();
    if (!cleaned) return;
    onSelectTicker(cleaned);
  };

  const activeList = activeTab === 'global' ? globalTop50 : usTop50;

  const filteredList = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (item) =>
        item.ticker.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.market.toLowerCase().includes(q)
    );
  }, [activeList, listFilter]);

  return (
    <aside
      id="market-section"
      aria-label="แผงเลือกหุ้นและวอลุ่ม Top 50"
      aria-hidden={!isOpen}
      className={`fixed inset-y-0 right-0 z-40 w-full sm:w-[460px] lg:w-[520px] bg-[#FFFDFB] border-l border-[#ECCAD7] shadow-[-16px_0_40px_-14px_rgba(181,56,102,0.22)] flex flex-col transition-transform duration-300 ease-out ${
        isOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
      }`}
    >
      {/* Drawer Top Header */}
      <div className="px-5 py-4 border-b border-[#F4DCE5] bg-[#FFF8FA] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#36222B]">
              เลือกหุ้นและวอลุ่มตลาด
            </h2>
            <p className="text-xs text-[#7A5967]">
              คลิกเลือกหุ้นเพื่อดูกราฟด้านซ้ายได้ทันที
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดแผงเลือกหุ้น"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#ECCAD7] text-[#6F4C5B] hover:border-[#B53866] hover:text-[#B53866] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>ปิด</span>
          </button>
        </div>

        {/* Mode Switcher inside Drawer */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#FFF0F5] border border-[#F2DAE3] rounded-xl">
          {TAB_OPTIONS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#B53866] text-white shadow-sm'
                    : 'text-[#6F4C5B] hover:text-[#B53866]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Drawer Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
        {/* Tab 1: Custom Search */}
        {activeTab === 'search' && (
          <div className="space-y-5">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9B7282] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="พิมพ์ชื่อย่อ เช่น NVDA, PLTR, ONDS, BDMS.BK"
                  aria-label="ค้นหาชื่อย่อหุ้น"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#ECCAD7] text-sm text-[#36222B] placeholder:text-[#A47D8C] focus:outline-none focus:border-[#B53866] focus:ring-2 focus:ring-[#B53866]/15 uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={loadingTicker}
                className="h-11 px-5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loadingTicker ? 'กำลังโหลด...' : 'ค้นหา'}
              </button>
            </form>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#8C6474]">หุ้นแนะนำกดดูไว:</div>
              <div className="flex flex-wrap gap-2">
                {QUICK_PICKS.map((t) => {
                  const active = selectedTicker === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onSelectTicker(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#B53866] text-white'
                          : 'bg-[#FFF2F6] text-[#6F4C5B] border border-[#F0D5DF] hover:border-[#B53866] hover:text-[#B53866]'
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
          <div className="flex-1 flex flex-col min-h-0 space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#6F4C5B]">
              <TrendingUp className="w-4 h-4 text-[#B53866] shrink-0" />
              <span>
                {activeTab === 'global'
                  ? 'อันดับ 1–50 หุ้นที่มีปริมาณซื้อขายสูงสุดทั่วโลก'
                  : 'อันดับ 1–50 หุ้นที่มีปริมาณซื้อขายสูงสุดในตลาดสหรัฐฯ'}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9B7282] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value)}
                placeholder="กรองชื่อหุ้นในตาราง..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-white border border-[#ECCAD7] text-xs text-[#36222B] placeholder:text-[#A47D8C] focus:outline-none focus:border-[#B53866]"
              />
            </div>

            <div className="flex-1 min-h-0 border border-[#F3DCE4] rounded-xl overflow-hidden bg-white">
              <div className="h-full overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#FFF2F6] border-b border-[#F3DCE4] text-[11px] font-semibold text-[#6F4C5B]">
                    <tr>
                      <th className="py-2.5 px-2.5 w-9 text-center">#</th>
                      <th className="py-2.5 px-2.5">หุ้น / บริษัท</th>
                      <th className="py-2.5 px-2.5 text-right">ล่าสุด</th>
                      <th className="py-2.5 px-2.5 text-right">เปลี่ยน</th>
                      <th className="py-2.5 px-2.5 text-right">วอลุ่ม</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F7E8EE] text-xs sm:text-sm">
                    {filteredList.map((stock) => {
                      const isSelected = stock.ticker === selectedTicker;
                      const isUp = stock.changePct >= 0;
                      return (
                        <tr
                          key={stock.ticker}
                          onClick={() => onSelectTicker(stock.ticker)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#FCE8F0]' : 'hover:bg-[#FFF7FA]'
                          }`}
                        >
                          <td className="py-2.5 px-2.5 text-center font-mono text-xs text-[#8C6474] tabular-nums">
                            {stock.rank}
                          </td>
                          <td className="py-2.5 px-2.5">
                            <div className="font-mono font-bold text-[#36222B] leading-tight">
                              {stock.ticker}
                            </div>
                            <div className="text-[11px] text-[#7A5967] truncate max-w-[155px] sm:max-w-[180px]">
                              {stock.name}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-[#36222B] tabular-nums text-xs">
                            {formatPrice(stock.currentPrice, stock.currency)}
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-mono text-xs font-semibold tabular-nums ${
                              isUp ? 'text-[#15803D]' : 'text-[#BE123C]'
                            }`}
                          >
                            {isUp ? '+' : ''}
                            {stock.changePct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-xs text-[#6F4C5B] tabular-nums">
                            {formatVolume(stock.latestVolume)}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredList.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-[#8C6474]">
                          ไม่พบหุ้นที่ตรงกับคำค้นหา "{listFilter}"
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
