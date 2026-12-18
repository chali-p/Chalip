import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  CalendarClock,
  Plus,
  Send,
  Trash2,
  Power,
  Edit3,
  Check,
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  Gauge,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { AlertRule, LiveQuoteSummary, TaskRadarItem } from '../types';
import { KawaiiBrownBearMarker, KawaiiWhiteBearMarker } from './KawaiiMarkers';
import {
  KawaiiStatusPopup,
  buildBrownBearPopup,
  buildWhiteBearPopup,
  type KawaiiPopupInfo,
} from './KawaiiStatusPopup';
import { TargetGuideGearButton, TargetGuideModal } from './TargetGuideModal';
import {
  PE_GAUGE_MAX,
  formatPeNumber,
  formatPrice,
  getPeVisual,
  isAlertTriggered,
} from '../utils/stockCalculations';

interface ManageRadarViewProps {
  isAdmin: boolean;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  onOpenUnlock: () => void;
  onLookupStock: (ticker: string) => Promise<LiveQuoteSummary>;
  onRefreshAllAlerts: () => Promise<{ updatedCount: number; sources: string[] }>;
  onCreateAlert: (payload: {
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
  }) => Promise<void>;
  onUpdateAlert: (id: string, patch: Partial<AlertRule>) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onNotifyAlertNow: (id: string, currentPrice: number) => Promise<void>;
  onCreateTask: (payload: {
    title: string;
    category: string;
    dueDateTime: string;
    remindBeforeMinutes: number;
    note?: string;
  }) => Promise<void>;
  onUpdateTask: (id: string, patch: Partial<TaskRadarItem>) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onNotifyTaskNow: (id: string) => Promise<void>;
}

interface WatchlistCardProps {
  rule: AlertRule;
  isAdmin: boolean;
  notifyingId: string | null;
  onNotify: (rule: AlertRule) => Promise<void>;
  onUpdateAlert: (id: string, patch: Partial<AlertRule>) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
}

const WatchlistStockCard: React.FC<WatchlistCardProps> = ({
  rule,
  isAdmin,
  notifyingId,
  onNotify,
  onUpdateAlert,
  onDeleteAlert,
  onFeedback,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTargetPrice, setEditTargetPrice] = useState(String(rule.targetPrice));
  const [editAlertNote, setEditAlertNote] = useState(rule.note || '');

  const [peInput, setPeInput] = useState(rule.currentPe ? String(rule.currentPe) : '');
  const [targetPeInput, setTargetPeInput] = useState(rule.targetPe ? String(rule.targetPe) : '');
  const [savingPe, setSavingPe] = useState(false);
  const [activePopup, setActivePopup] = useState<KawaiiPopupInfo | null>(null);

  useEffect(() => {
    setPeInput(rule.currentPe ? String(rule.currentPe) : '');
    setTargetPeInput(rule.targetPe ? String(rule.targetPe) : '');
  }, [rule.currentPe, rule.targetPe]);

  const priceReached = rule.currentPrice !== undefined && isAlertTriggered(rule, rule.currentPrice);
  const peTargetReached =
    typeof rule.currentPe === 'number' &&
    rule.currentPe > 0 &&
    typeof rule.targetPe === 'number' &&
    rule.targetPe > 0 &&
    rule.currentPe <= rule.targetPe;

  const peVisual = getPeVisual(rule.currentPe);
  const targetPePct =
    typeof rule.targetPe === 'number' && rule.targetPe > 0
      ? Math.min(100, Math.max(0, (rule.targetPe / PE_GAUGE_MAX) * 100))
      : null;

  const peDirty =
    peInput.trim() !== (rule.currentPe ? String(rule.currentPe) : '') ||
    targetPeInput.trim() !== (rule.targetPe ? String(rule.targetPe) : '');

  const handleSavePe = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingPe(true);
    onFeedback(null);
    try {
      const parsedPe = Number(peInput);
      const nextCurrentPe = peInput.trim() === '' || !Number.isFinite(parsedPe) || parsedPe <= 0 ? null : parsedPe;
      const parsedTargetPe = Number(targetPeInput);
      const nextTargetPe =
        targetPeInput.trim() === '' || !Number.isFinite(parsedTargetPe) || parsedTargetPe <= 0
          ? null
          : parsedTargetPe;

      await onUpdateAlert(rule.id, {
        currentPe: nextCurrentPe,
        targetPe: nextTargetPe,
      });
      onFeedback({ type: 'ok', text: `อัปเดตค่า P/E ของ ${rule.ticker} เรียบร้อยแล้วค่ะ` });
    } catch (err) {
      onFeedback({ type: 'err', text: err instanceof Error ? err.message : 'บันทึกค่า P/E ไม่สำเร็จค่ะ' });
    } finally {
      setSavingPe(false);
    }
  };

  return (
    <div
      className={`bg-[#FFFCFD] border rounded-2xl p-4 sm:p-5 space-y-4 ${
        !rule.active
          ? 'border-[#ECC7D4] opacity-70'
          : peTargetReached
          ? 'border-[#4F755F] bg-[#EEF5F0]'
          : priceReached
          ? 'border-[#D14B7B] bg-[#FDEAF1]'
          : 'border-[#F2D8E1]'
      }`}
    >
      {/* Top Row: Stock Info + Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-base font-bold text-[#33242A]">{rule.ticker}</span>
            <span className="text-sm text-[#6B535D]">{rule.companyName}</span>
            <span
              className={`text-xs font-semibold ${
                !rule.active
                  ? 'text-[#8F747F]'
                  : peTargetReached
                  ? 'text-[#356349]'
                  : priceReached
                  ? 'text-[#C73D6E]'
                  : 'text-[#6B535D]'
              }`}
            >
              ·{' '}
              {!rule.active
                ? 'ปิดการส่องชั่วคราว'
                : peTargetReached
                ? 'P/E ต่ำกว่าเป้าหมายแล้ว!'
                : priceReached
                ? 'ราคาถึงเป้าหมายแล้ว'
                : 'กำลังส่อง'}
            </span>
          </div>

          {isEditing ? (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <input
                type="number"
                step="0.01"
                value={editTargetPrice}
                onChange={(e) => setEditTargetPrice(e.target.value)}
                className="w-28 h-8 px-2.5 rounded-lg bg-[#FFFCFD] border border-[#D14B7B] text-xs font-mono"
              />
              <input
                type="text"
                value={editAlertNote}
                onChange={(e) => setEditAlertNote(e.target.value)}
                placeholder="โน้ตเพิ่มเติม"
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await onUpdateAlert(rule.id, {
                    targetPrice: Number(editTargetPrice) || rule.targetPrice,
                    note: editAlertNote,
                  });
                  setIsEditing(false);
                }}
                className="p-1.5 rounded-lg bg-[#EEF5F0] text-[#356349] cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1.5 rounded-lg bg-[#FCEEEF] text-[#9E3B4D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B535D]">
              {typeof rule.currentPrice === 'number' && rule.currentPrice > 0 && (
                <span className="font-mono font-bold text-[#33242A] tabular-nums">
                  ราคาปัจจุบัน: {formatPrice(rule.currentPrice, rule.currency)}
                </span>
              )}
              <span className="font-mono font-semibold text-[#C73D6E] tabular-nums">
                เป้าหมายราคา: {formatPrice(rule.targetPrice, rule.currency)}
              </span>
              <span>
                ({rule.mode === 'drop_from_high' ? `ลดจาก High ${rule.percent}%` : `ใกล้ Low ${rule.percent}%`})
              </span>
              {rule.note && <span>· {rule.note}</span>}
            </div>
          )}
        </div>

        {/* Action Buttons (Admin Only) */}
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNotify(rule)}
              disabled={notifyingId === rule.id}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                peTargetReached
                  ? 'bg-[#4F755F] hover:bg-[#3E5E4B] shadow-xs ring-2 ring-[#C5DEC9]'
                  : 'bg-[#D14B7B] hover:bg-[#BA3B69]'
              }`}
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>
                {notifyingId === rule.id
                  ? 'กำลังส่ง...'
                  : peTargetReached
                  ? 'P/E ต่ำกว่าเป้าแล้ว! ส่งเข้า LINE ทันที'
                  : 'ส่งแจ้งเตือนรายการนี้เข้า LINE ทันที'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateAlert(rule.id, { active: !rule.active })}
              title={rule.active ? 'ปิดชั่วคราว' : 'เปิดใช้งาน'}
              className="p-2 rounded-xl border border-[#ECC7D4] text-[#6B535D] hover:text-[#C73D6E] cursor-pointer"
            >
              <Power className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsEditing((prev) => !prev);
                setEditTargetPrice(String(rule.targetPrice));
                setEditAlertNote(rule.note || '');
              }}
              title="แก้ไขราคาเป้าหมาย"
              className="p-2 rounded-xl border border-[#ECC7D4] text-[#6B535D] hover:text-[#4F738A] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onDeleteAlert(rule.id)}
              title="ลบ"
              className="p-2 rounded-xl border border-[#ECC5CC] text-[#9E3B4D] hover:bg-[#FCEEEF] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 3-Second P/E Summary Card + Gauge Bar + Inline P/E Inputs */}
      <div className="rounded-xl bg-[#FDF0F4] border border-[#F2D8E1] p-3.5 sm:p-4 space-y-3">
        {/* Status & 1-line summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#33242A]">
              <Gauge className="w-4 h-4 text-[#C73D6E]" />
              <span>
                P/E ปัจจุบัน:{' '}
                <span className="font-mono text-sm tabular-nums">
                  {peVisual.hasPe && rule.currentPe ? formatPeNumber(rule.currentPe) : 'N/A'}
                </span>
              </span>
            </span>

            {/* 4-state colored status badge */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${peVisual.badgeClass}`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${peVisual.dotClass}`} />
              <span>{peVisual.label}</span>
            </span>

            {typeof rule.targetPe === 'number' && rule.targetPe > 0 && (
              <span
                className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg border ${
                  peTargetReached
                    ? 'bg-[#E2EFE5] border-[#B6D4BE] text-[#356349]'
                    : 'bg-[#FFFCFD] border-[#ECC7D4] text-[#6B535D]'
                }`}
              >
                เป้าแจ้งเตือน ≤ {formatPeNumber(rule.targetPe)}
              </span>
            )}
          </div>

          <p className="text-xs font-semibold text-[#4D3841]">{peVisual.summaryText}</p>
        </div>

        {/* Progress / Gauge Bar showing cheap -> fair -> expensive */}
        <div className="space-y-3 pt-2">
          <div className="relative h-3 rounded-full overflow-visible bg-[#F4DCE4] my-3">
            {peVisual.hasPe ? (
              <div className="w-full h-full rounded-full overflow-hidden flex">
                {/* 0 - 15 (37.5%) Matcha */}
                <div className="h-full bg-[#A8D5BA]" style={{ width: '37.5%' }} />
                {/* 15 - 25 (25%) Yuzu */}
                <div className="h-full bg-[#F3DF98]" style={{ width: '25%' }} />
                {/* 25 - 40+ (37.5%) Sakura Coral */}
                <div className="h-full bg-[#F2A6BA]" style={{ width: '37.5%' }} />
              </div>
            ) : (
              <div className="w-full h-full rounded-full bg-[#F4DCE4]" />
            )}

            {/* Target P/E Kawaii White Bear marker */}
            {targetPePct !== null && typeof rule.targetPe === 'number' && rule.targetPe > 0 && (
              <button
                type="button"
                onClick={() =>
                  setActivePopup(
                    buildWhiteBearPopup({
                      ticker: rule.ticker,
                      targetPe: rule.targetPe!,
                      currentPe: rule.currentPe,
                    })
                  )
                }
                style={{ left: `${targetPePct}%` }}
                aria-label={`ดูสถานะน้องหมีสีขาว เป้าหมาย P/E ${formatPeNumber(rule.targetPe)}`}
                title={`จิ้มเพื่อดูสถานะน้องหมีสีขาว · เป้าหมาย P/E: ${rule.targetPe}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
              >
                <KawaiiWhiteBearMarker
                  size={40}
                  title={`น้องหมีสีขาว · เป้าหมาย P/E: ${rule.targetPe}`}
                />
              </button>
            )}

            {/* Current P/E Kawaii Brown Bear marker */}
            {peVisual.gaugePct !== null && typeof rule.currentPe === 'number' && rule.currentPe > 0 && (
              <button
                type="button"
                onClick={() =>
                  setActivePopup(
                    buildBrownBearPopup({
                      ticker: rule.ticker,
                      currentPe: rule.currentPe!,
                      targetPe: rule.targetPe,
                    })
                  )
                }
                style={{ left: `${peVisual.gaugePct}%` }}
                aria-label={`ดูสถานะน้องหมีสีน้ำตาล P/E ปัจจุบัน ${formatPeNumber(rule.currentPe)}`}
                title={`จิ้มเพื่อดูสถานะน้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${rule.currentPe}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
              >
                <KawaiiBrownBearMarker
                  size={44}
                  title={`น้องหมีสีน้ำตาล · P/E ปัจจุบัน: ${rule.currentPe}`}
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

        {/* Inline Inputs for Current P/E and Target P/E (Admin Only) */}
        {isAdmin && (
          <form onSubmit={handleSavePe} className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F2D8E1]">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4D3841]">
              <span>ค่า P/E ปัจจุบัน:</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="9999"
                value={peInput}
                onChange={(e) => setPeInput(e.target.value)}
                placeholder="N/A (ขาดทุน)"
                className="w-24 h-8 px-2.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              />
            </label>

            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4D3841]">
              <span>เป้าหมาย P/E:</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="9999"
                value={targetPeInput}
                onChange={(e) => setTargetPeInput(e.target.value)}
                placeholder="เช่น 15"
                className="w-20 h-8 px-2.5 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              />
            </label>

            <button
              type="submit"
              disabled={savingPe}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                peDirty
                  ? 'bg-[#D14B7B] hover:bg-[#BA3B69] text-white'
                  : 'bg-[#FFFCFD] border border-[#ECC7D4] text-[#6B535D] hover:border-[#D14B7B] hover:text-[#C73D6E]'
              }`}
            >
              {savingPe ? 'กำลังบันทึก...' : 'บันทึก P/E'}
            </button>

            {peInput !== '' && (
              <button
                type="button"
                disabled={savingPe}
                onClick={async () => {
                  setPeInput('');
                  setSavingPe(true);
                  try {
                    await onUpdateAlert(rule.id, { currentPe: null });
                    onFeedback({ type: 'ok', text: `ตั้งค่า P/E ของ ${rule.ticker} เป็น N/A (ยังขาดทุน) แล้วค่ะ` });
                  } finally {
                    setSavingPe(false);
                  }
                }}
                className="h-8 px-2.5 rounded-lg bg-[#FADCE6] hover:bg-[#F5CAD9] text-[11px] font-semibold text-[#6B535D] cursor-pointer"
              >
                ตั้งเป็น N/A
              </button>
            )}
          </form>
        )}
      </div>

      <KawaiiStatusPopup info={activePopup} onClose={() => setActivePopup(null)} />
    </div>
  );
};

export const ManageRadarView: React.FC<ManageRadarViewProps> = ({
  isAdmin,
  alerts,
  tasks,
  onOpenUnlock,
  onLookupStock,
  onRefreshAllAlerts,
  onCreateAlert,
  onUpdateAlert,
  onDeleteAlert,
  onNotifyAlertNow,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onNotifyTaskNow,
}) => {
  const [subTab, setSubTab] = useState<'watchlist' | 'tasks'>('watchlist');
  const [guideOpen, setGuideOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [refreshingAll, setRefreshingAll] = useState(false);

  // Simplified Watchlist Add Form + Auto-Fetch Preview
  const [wTicker, setWTicker] = useState('');
  const [wTargetPe, setWTargetPe] = useState('');
  const [fetchedQuote, setFetchedQuote] = useState<LiveQuoteSummary | null>(null);
  const [fetchingQuote, setFetchingQuote] = useState(false);

  // Optional Advanced Price Override (collapsed by default)
  const [showAdvancedAdd, setShowAdvancedAdd] = useState(false);
  const [wTargetPrice, setWTargetPrice] = useState('');
  const [wPercent, setWPercent] = useState('10');
  const [wMode, setWMode] = useState<'drop_from_high' | 'near_low'>('drop_from_high');
  const [wNote, setWNote] = useState('');
  const [addingWatchlist, setAddingWatchlist] = useState(false);

  // Add Task Form
  const [tTitle, setTTitle] = useState('');
  const [tCategory, setTCategory] = useState('การเงิน / ลงทุน');
  const [tDue, setTDue] = useState('2026-11-30T09:00');
  const [tRemind, setTRemind] = useState('60');
  const [tNote, setTNote] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // Edit Task inline
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDue, setEditTaskDue] = useState('');
  const [editTaskNote, setEditTaskNote] = useState('');

  const [notifyingId, setNotifyingId] = useState<string | null>(null);

  const normalizePreviewMatch = (input: string, quote: LiveQuoteSummary | null): boolean => {
    if (!quote) return false;
    const raw = input.trim().toUpperCase().replace(/\s+/g, '');
    return raw === quote.ticker || raw === quote.googleSymbol;
  };

  const handleAutoFetch = async (): Promise<LiveQuoteSummary | null> => {
    const clean = wTicker.trim();
    if (!clean) {
      setFeedback({ type: 'err', text: 'กรุณาพิมพ์ชื่อย่อหุ้นก่อนค่ะ (เช่น NVDA, PLTR, BKK:BDMS)' });
      return null;
    }
    setFetchingQuote(true);
    setFeedback(null);
    try {
      const quote = await onLookupStock(clean);
      setFetchedQuote(quote);
      setFeedback({
        type: 'ok',
        text: `ดึงข้อมูล ${quote.ticker} (${quote.companyName}) สำเร็จจาก ${quote.source} แล้วค่ะ`,
      });
      return quote;
    } catch (err) {
      setFetchedQuote(null);
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'ดึงข้อมูลหุ้นไม่สำเร็จค่ะ' });
      return null;
    } finally {
      setFetchingQuote(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshingAll(true);
    setFeedback(null);
    try {
      const res = await onRefreshAllAlerts();
      const sourceText = res.sources.length > 0 ? ` (${res.sources.join(', ')})` : '';
      setFeedback({
        type: 'ok',
        text: `อัปเดตราคาและค่า P/E ล่าสุดครบ ${res.updatedCount} รายการเรียบร้อยแล้วค่ะ${sourceText}`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'อัปเดตข้อมูลไม่สำเร็จค่ะ' });
    } finally {
      setRefreshingAll(false);
    }
  };

  const handleAddWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTicker = wTicker.trim();
    if (!rawTicker) return;

    setAddingWatchlist(true);
    setFeedback(null);
    try {
      // Auto-fetch live quote if not already previewed for this ticker
      let quote = normalizePreviewMatch(rawTicker, fetchedQuote) ? fetchedQuote : null;
      if (!quote) {
        quote = await onLookupStock(rawTicker);
        setFetchedQuote(quote);
      }

      const percent = Number(wPercent) > 0 && Number(wPercent) < 100 ? Number(wPercent) : 10;
      const customTarget = Number(wTargetPrice);
      const targetPrice =
        Number.isFinite(customTarget) && customTarget > 0
          ? customTarget
          : Number((quote.currentPrice * (1 - percent / 100)).toFixed(2));

      const parsedTargetPe = Number(wTargetPe);
      const targetPe =
        wTargetPe.trim() !== '' && Number.isFinite(parsedTargetPe) && parsedTargetPe > 0
          ? parsedTargetPe
          : null;

      await onCreateAlert({
        ticker: quote.ticker,
        companyName: quote.companyName,
        currency: quote.currency,
        mode: wMode,
        percent,
        referencePrice: quote.currentPrice,
        targetPrice,
        currentPrice: quote.currentPrice,
        currentPe: quote.currentPe,
        targetPe,
        timeframeLabel: '1Y',
        note: wNote.trim(),
      });

      setWTicker('');
      setWTargetPe('');
      setWTargetPrice('');
      setWNote('');
      setFetchedQuote(null);
      setFeedback({
        type: 'ok',
        text: `ดึงข้อมูลและเพิ่ม ${quote.ticker} (${quote.companyName}) เข้า Watchlist Radar เรียบร้อยแล้วค่ะ`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'เพิ่มรายการไม่สำเร็จค่ะ' });
    } finally {
      setAddingWatchlist(false);
    }
  };

  const handleNotifyAlert = async (rule: AlertRule) => {
    setNotifyingId(rule.id);
    setFeedback(null);
    try {
      await onNotifyAlertNow(rule.id, rule.currentPrice || rule.targetPrice);
      setFeedback({ type: 'ok', text: `ส่งแจ้งเตือน ${rule.ticker} เข้า LINE สำเร็จแล้วค่ะ` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'ส่งไม่สำเร็จค่ะ' });
    } finally {
      setNotifyingId(null);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim() || !tDue) return;
    setAddingTask(true);
    setFeedback(null);
    try {
      await onCreateTask({
        title: tTitle.trim(),
        category: tCategory,
        dueDateTime: tDue,
        remindBeforeMinutes: Number(tRemind) || 60,
        note: tNote.trim(),
      });
      setTTitle('');
      setTNote('');
      setFeedback({ type: 'ok', text: 'เพิ่มกำหนดการเข้า Task & Schedule Radar เรียบร้อยแล้วค่ะ' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'เพิ่มรายการไม่สำเร็จค่ะ' });
    } finally {
      setAddingTask(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#33242A]">
                {isAdmin ? 'จัดการเรดาร์ทั้ง 2 หมวด' : 'รายการ Watchlist & ตารางสำคัญ (สาธารณะ)'}
              </h1>
              <TargetGuideGearButton onClick={() => setGuideOpen(true)} showLabel />
            </div>
            <p className="text-sm text-[#6B535D] mt-0.5">
              {isAdmin
                ? 'เพิ่ม แก้ไข เปิด-ปิด ลบรายการ ติดตามค่า P/E และส่งแจ้งเตือนเข้า LINE บอท chalip ได้ทันที'
                : 'เปิดดูรายการหุ้นเป้าหมาย ค่า P/E และตารางงานได้ทุกคนโดยไม่ต้องใช้รหัสผ่าน (ล็อกการแก้ไขไว้สำหรับเจ้าของ)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1 p-1 bg-[#FCEBF0] border border-[#F2D8E1] rounded-xl">
              <button
                type="button"
                onClick={() => setSubTab('watchlist')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                  subTab === 'watchlist' ? 'bg-[#D14B7B] text-white' : 'text-[#6B535D]'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>หมวดเป้าหมาย/หุ้น ({alerts.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSubTab('tasks')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                  subTab === 'tasks' ? 'bg-[#4F755F] text-white' : 'text-[#4F755F]'
                }`}
              >
                <CalendarClock className="w-4 h-4" />
                <span>หมวดงาน/ตารางสำคัญ ({tasks.length})</span>
              </button>
            </div>
          </div>
        </div>

        {!isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#FDF0F4] border border-[#F2D8E1] text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#6B535D]">
              <Lock className="w-3.5 h-3.5 text-[#C73D6E] shrink-0" />
              <span>โหมดดูสาธารณะ (อ่านอย่างเดียว) · ล็อกการเพิ่ม แก้ไข ลบ และส่ง LINE ไว้ค่ะ</span>
            </span>
            <button
              type="button"
              onClick={onOpenUnlock}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFCFD] border border-[#F0C2D3] hover:border-[#D14B7B] text-[#C73D6E] font-semibold cursor-pointer shrink-0"
            >
              <Lock className="w-3 h-3" />
              <span>ปลดล็อกเจ้าของ</span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
              : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Subtab 1: Watchlist Radar */}
      {subTab === 'watchlist' && (
        <div className="space-y-5">
          {/* Watchlist Quick Actions & Add Form (Admin Only) */}
          {isAdmin && (
            <>
              <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-[#33242A]">
                    ดึงราคา &amp; ค่า P/E อัตโนมัติ (หุ้นสหรัฐฯ &amp; หุ้นไทย)
                  </div>
                  <p className="text-xs text-[#6B535D]">
                    อัปเดตราคาและค่า P/E ล่าสุดอัตโนมัติจาก Yahoo Finance และ Google Finance
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRefreshAll}
                  disabled={refreshingAll || alerts.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshingAll ? 'animate-spin' : ''}`} />
                  <span>{refreshingAll ? 'กำลังอัปเดตข้อมูล...' : 'อัปเดตข้อมูลทั้งหมดตอนนี้'}</span>
                </button>
              </div>

              {/* Ultra-Simplified 2-Field Add Form with Auto-Fetch Preview */}
              <form
                onSubmit={handleAddWatchlist}
                className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 sm:p-6 space-y-4"
              >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#33242A] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#C73D6E]" />
                <span>เพิ่มหุ้นเข้า Watchlist Radar (ไม่ต้องกรอกราคาเอง)</span>
              </h2>
              <span className="text-[11px] text-[#8F747F]">
                ตัวอย่าง: <span className="font-mono font-semibold">NVDA, PLTR, ONDS, EOSE</span> หรือหุ้นไทย{' '}
                <span className="font-mono font-semibold">BKK:BDMS, BKK:BTS</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <label className="block text-[11px] font-semibold text-[#6B535D] mb-1">
                  พิมพ์ชื่อย่อหุ้น (เช่น NVDA, PLTR, BKK:BDMS)
                </label>
                <input
                  type="text"
                  required
                  value={wTicker}
                  onChange={(e) => setWTicker(e.target.value)}
                  placeholder="NVDA, PLTR, ONDS, EOSE, BKK:BDMS"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-sm font-mono uppercase text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-[#6B535D] mb-1">
                  เป้าหมาย P/E ที่อยากให้เตือน (เช่น 25)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="9999"
                  value={wTargetPe}
                  onChange={(e) => setWTargetPe(e.target.value)}
                  placeholder="เช่น 25 (ไม่บังคับ)"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-sm font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
              </div>

              <div className="md:col-span-4 flex flex-wrap sm:flex-nowrap items-end gap-2">
                <button
                  type="button"
                  onClick={handleAutoFetch}
                  disabled={fetchingQuote || addingWatchlist}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#FDEAF1] hover:bg-[#FAD9E5] border border-[#F0C2D3] text-[#C73D6E] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>{fetchingQuote ? 'กำลังดึง...' : '🔍 ดึงข้อมูลอัตโนมัติ'}</span>
                </button>

                <button
                  type="submit"
                  disabled={addingWatchlist || fetchingQuote}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  {addingWatchlist ? 'กำลังดึง & บันทึก...' : 'เพิ่มเข้า Watchlist'}
                </button>
              </div>
            </div>

            {/* Live Fetched Preview Box */}
            {fetchedQuote && normalizePreviewMatch(wTicker, fetchedQuote) && (
              (() => {
                const previewPe = getPeVisual(fetchedQuote.currentPe);
                return (
                  <div className="rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#33242A]">{fetchedQuote.ticker}</span>
                        <span className="text-sm font-semibold text-[#4D3841]">{fetchedQuote.companyName}</span>
                        <span className="text-[11px] text-[#8F747F]">· แหล่งข้อมูล: {fetchedQuote.source}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono font-bold text-[#33242A]">
                          ราคาปัจจุบัน: {formatPrice(fetchedQuote.currentPrice, fetchedQuote.currency)}
                        </span>
                        <span className="font-mono font-bold text-[#C73D6E]">
                          P/E ปัจจุบัน: {fetchedQuote.currentPe !== null ? formatPeNumber(fetchedQuote.currentPe) : 'N/A'}
                        </span>
                        <span className="text-[#4D3841]">{previewPe.summaryText}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold shrink-0 ${previewPe.badgeClass}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${previewPe.dotClass}`} />
                      <span>{previewPe.label}</span>
                    </span>
                  </div>
                );
              })()
            )}

            {/* Collapsible Optional Price Target / Note */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvancedAdd((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B535D] hover:text-[#C73D6E] cursor-pointer"
              >
                {showAdvancedAdd ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>ตั้งเป้าราคา / โน้ตเพิ่มเติม (ไม่บังคับ · ค่าเริ่มต้นเตือนเมื่อย่อตัว 10%)</span>
              </button>

              {showAdvancedAdd && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-3 border-t border-[#F5E2E9]">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={wTargetPrice}
                    onChange={(e) => setWTargetPrice(e.target.value)}
                    placeholder="ราคาเป้าหมายกำหนดเอง (เว้นว่าง = -10%)"
                    className="h-9 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono focus:outline-none focus:border-[#D14B7B]"
                  />
                  <select
                    value={wMode}
                    onChange={(e) => setWMode(e.target.value as 'drop_from_high' | 'near_low')}
                    className="h-9 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs focus:outline-none focus:border-[#D14B7B]"
                  >
                    <option value="drop_from_high">ลดลงจาก High</option>
                    <option value="near_low">เข้าใกล้ Low</option>
                  </select>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#6B535D] whitespace-nowrap">ระยะ %:</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="95"
                      value={wPercent}
                      onChange={(e) => setWPercent(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono focus:outline-none focus:border-[#D14B7B]"
                    />
                  </div>
                  <input
                    type="text"
                    value={wNote}
                    onChange={(e) => setWNote(e.target.value)}
                    placeholder="โน้ตสั้นๆ..."
                    className="h-9 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs focus:outline-none focus:border-[#D14B7B]"
                  />
                </div>
              )}
            </div>
              </form>
            </>
          )}

          {/* Watchlist Items */}
          <div className="space-y-3">
            {alerts.length === 0 && (
              <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-8 text-center text-sm text-[#8F747F]">
                ยังไม่มีหุ้นใน Watchlist Radar ค่ะ
              </div>
            )}
            {alerts.map((rule) => (
              <WatchlistStockCard
                key={rule.id}
                rule={rule}
                isAdmin={isAdmin}
                notifyingId={notifyingId}
                onNotify={handleNotifyAlert}
                onUpdateAlert={onUpdateAlert}
                onDeleteAlert={onDeleteAlert}
                onFeedback={setFeedback}
              />
            ))}
          </div>
        </div>
      )}

      {/* Subtab 2: Task & Schedule Radar */}
      {subTab === 'tasks' && (
        <div className="space-y-6">
          {isAdmin && (
            <form
              onSubmit={handleAddTask}
              className="bg-[#FFFCFD] border border-[#C5DEC9] rounded-2xl p-5 sm:p-6 space-y-4"
            >
            <h2 className="text-base font-bold text-[#33242A] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#4F755F]" />
              <span>เพิ่มกำหนดการ / งานสำคัญเข้าเรดาร์</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={tTitle}
                onChange={(e) => setTTitle(e.target.value)}
                placeholder="ชื่องานหรือนัดหมายสำคัญ..."
                className="h-10 px-3 rounded-xl bg-[#F3F6F3] border border-[#C5DEC9] text-xs focus:outline-none focus:border-[#4F755F]"
              />
              <select
                value={tCategory}
                onChange={(e) => setTCategory(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F3F6F3] border border-[#C5DEC9] text-xs focus:outline-none focus:border-[#4F755F]"
              >
                <option value="การเงิน / ลงทุน">การเงิน / ลงทุน</option>
                <option value="งานสำคัญ">งานสำคัญ</option>
                <option value="นัดหมายส่วนตัว">นัดหมายส่วนตัว</option>
                <option value="เตือนความจำ">เตือนความจำ</option>
              </select>
              <input
                type="datetime-local"
                required
                value={tDue}
                onChange={(e) => setTDue(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F3F6F3] border border-[#C5DEC9] text-xs font-mono focus:outline-none focus:border-[#4F755F]"
              />
              <select
                value={tRemind}
                onChange={(e) => setTRemind(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F3F6F3] border border-[#C5DEC9] text-xs focus:outline-none focus:border-[#4F755F]"
              >
                <option value="15">เตือนล่วงหน้า 15 นาที</option>
                <option value="30">เตือนล่วงหน้า 30 นาที</option>
                <option value="60">เตือนล่วงหน้า 1 ชั่วโมง</option>
                <option value="180">เตือนล่วงหน้า 3 ชั่วโมง</option>
                <option value="1440">เตือนล่วงหน้า 1 วัน</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={tNote}
                onChange={(e) => setTNote(e.target.value)}
                placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)..."
                className="flex-1 h-10 px-3 rounded-xl bg-[#F3F6F3] border border-[#C5DEC9] text-xs focus:outline-none focus:border-[#4F755F]"
              />
              <button
                type="submit"
                disabled={addingTask}
                className="h-10 px-5 rounded-xl bg-[#4F755F] hover:bg-[#3E5E4B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {addingTask ? 'กำลังบันทึก...' : 'เพิ่มเข้าตารางเตือน'}
              </button>
            </div>
          </form>
          )}

          {/* Task Items */}
          <div className="space-y-3">
            {tasks.length === 0 && (
              <div className="bg-[#FFFCFD] border border-[#C5DEC9] rounded-2xl p-8 text-center text-sm text-[#8F747F]">
                ยังไม่มีกำหนดการใน Task &amp; Schedule Radar ค่ะ
              </div>
            )}
            {tasks.map((task) => {
              const isEditing = editingTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className={`bg-[#FFFCFD] border rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    !task.active || task.completed ? 'border-[#ECC7D4] opacity-65' : 'border-[#C5DEC9]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`text-base font-bold ${
                          task.completed ? 'line-through text-[#8F747F]' : 'text-[#33242A]'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="text-xs font-medium text-[#4F755F]">
                        · {task.category} ·{' '}
                        {task.completed ? 'เสร็จสิ้นแล้ว' : task.active ? 'เปิดแจ้งเตือน' : 'ปิดชั่วคราว'}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <input
                          type="text"
                          value={editTaskTitle}
                          onChange={(e) => setEditTaskTitle(e.target.value)}
                          className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-[#4F755F] text-xs"
                        />
                        <input
                          type="datetime-local"
                          value={editTaskDue}
                          onChange={(e) => setEditTaskDue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg border border-[#C5DEC9] text-xs font-mono"
                        />
                        <input
                          type="text"
                          value={editTaskNote}
                          onChange={(e) => setEditTaskNote(e.target.value)}
                          placeholder="รายละเอียด"
                          className="flex-1 min-w-[150px] h-8 px-2.5 rounded-lg border border-[#C5DEC9] text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateTask(task.id, {
                              title: editTaskTitle,
                              dueDateTime: editTaskDue,
                              note: editTaskNote,
                            });
                            setEditingTaskId(null);
                          }}
                          className="p-1.5 rounded-lg bg-[#EEF5F0] text-[#356349] cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          className="p-1.5 rounded-lg bg-[#FCEEEF] text-[#9E3B4D] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4F755F]">
                        <span className="font-mono tabular-nums">
                          กำหนดเวลา: {task.dueDateTime.replace('T', ' ')}
                        </span>
                        <span>· เตือนล่วงหน้า {task.remindBeforeMinutes} นาที</span>
                        {task.note && <span>· {task.note}</span>}
                      </div>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          setNotifyingId(task.id);
                          setFeedback(null);
                          try {
                            await onNotifyTaskNow(task.id);
                            setFeedback({ type: 'ok', text: `ส่งแจ้งเตือน "${task.title}" เข้า LINE สำเร็จแล้วค่ะ` });
                          } catch (err) {
                            setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'ส่งไม่สำเร็จค่ะ' });
                          } finally {
                            setNotifyingId(null);
                          }
                        }}
                        disabled={notifyingId === task.id}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4F755F] hover:bg-[#3E5E4B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {notifyingId === task.id ? 'กำลังส่ง...' : 'ส่งแจ้งเตือนรายการนี้เข้า LINE ทันที'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateTask(task.id, { completed: !task.completed })}
                        title={task.completed ? 'ทำเครื่องหมายยังไม่เสร็จ' : 'ทำเครื่องหมายเสร็จแล้ว'}
                        className="p-2 rounded-xl border border-[#C5DEC9] text-[#4F755F] hover:text-[#356349] cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdateTask(task.id, { active: !task.active })}
                        title={task.active ? 'ปิดชั่วคราว' : 'เปิดใช้งาน'}
                        className="p-2 rounded-xl border border-[#C5DEC9] text-[#4F755F] hover:text-[#356349] cursor-pointer"
                      >
                        <Power className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setEditTaskTitle(task.title);
                          setEditTaskDue(task.dueDateTime);
                          setEditTaskNote(task.note || '');
                        }}
                        title="แก้ไข"
                        className="p-2 rounded-xl border border-[#C5DEC9] text-[#4F755F] hover:text-[#4F738A] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        title="ลบ"
                        className="p-2 rounded-xl border border-[#ECC5CC] text-[#9E3B4D] hover:bg-[#FCEEEF] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <TargetGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </section>
  );
};
