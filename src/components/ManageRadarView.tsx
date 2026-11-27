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
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  Gauge,
  Search,
  RefreshCw,
  FileSpreadsheet,
  Copy,
  ChevronDown,
  ChevronUp,
  Settings,
} from 'lucide-react';
import type { AlertRule, LiveQuoteSummary, TaskRadarItem } from '../types';
import { formatPrice, isAlertTriggered } from '../utils/stockCalculations';

interface ManageRadarViewProps {
  isAdmin: boolean;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  sheetConfigured: boolean;
  onOpenUnlock: () => void;
  onOpenSettings: () => void;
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
  onSyncSheets: () => Promise<void>;
}

const GOOGLE_FINANCE_APPS_SCRIPT = `function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1) โหมดดึงราคา & ค่า P/E อัตโนมัติด้วยสูตร =GOOGLEFINANCE()
  if (body.action === 'fetch_watchlist_quotes' || body.type === 'fetch_watchlist_quotes') {
    var sheet = ss.getSheetByName('WatchlistQuotes') || ss.insertSheet('WatchlistQuotes');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Symbol', 'Company', 'Price', 'P/E', 'Currency']);
    }
    var symbols = body.googleSymbols || body.tickers || [];
    var existing = {};
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][0]) existing[String(rows[i][0]).trim().toUpperCase()] = i + 2;
      }
    }
    var added = false;
    for (var j = 0; j < symbols.length; j++) {
      var sym = String(symbols[j] || '').trim().toUpperCase();
      if (!sym || existing[sym]) continue;
      var r = sheet.getLastRow() + 1;
      sheet.getRange(r, 1).setValue(sym);
      sheet.getRange(r, 2).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"name"),A' + r + ')');
      sheet.getRange(r, 3).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"price"),"")');
      sheet.getRange(r, 4).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"pe"),"")');
      sheet.getRange(r, 5).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"currency"),"")');
      added = true;
    }
    if (added) SpreadsheetApp.flush();

    var out = {};
    var finalLast = sheet.getLastRow();
    if (finalLast > 1) {
      var data = sheet.getRange(2, 1, finalLast - 1, 5).getValues();
      for (var k = 0; k < data.length; k++) {
        var s = String(data[k][0] || '').trim().toUpperCase();
        var price = Number(data[k][2]);
        if (!s || !price || isNaN(price)) continue;
        var peRaw = Number(data[k][3]);
        out[s] = {
          companyName: String(data[k][1] || s),
          currentPrice: price,
          currentPe: (!isNaN(peRaw) && peRaw > 0) ? peRaw : null,
          currency: String(data[k][4] || (s.indexOf('BKK:') === 0 ? 'THB' : 'USD'))
        };
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, quotes: out }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 2) โหมดบันทึกสมุดเยี่ยม / ซิงก์เรดาร์ลงชีต
  var logSheet = ss.getSheetByName('ChalipLog') || ss.insertSheet('ChalipLog');
  if (logSheet.getLastRow() === 0) {
    logSheet.appendRow(['Timestamp', 'Type', 'Name/Title', 'Details']);
  }
  logSheet.appendRow([new Date(), body.type || 'event', body.senderName || body.source || '-', JSON.stringify(body)]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

const PE_GAUGE_MAX = 40;

function formatPeNumber(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function getPeVisual(currentPe?: number | null) {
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

interface WatchlistCardProps {
  rule: AlertRule;
  notifyingId: string | null;
  onNotify: (rule: AlertRule) => Promise<void>;
  onUpdateAlert: (id: string, patch: Partial<AlertRule>) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string } | null) => void;
}

const WatchlistStockCard: React.FC<WatchlistCardProps> = ({
  rule,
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
      className={`bg-white border rounded-2xl p-4 sm:p-5 space-y-4 ${
        !rule.active
          ? 'border-[#E5E7EB] opacity-70'
          : peTargetReached
          ? 'border-[#15803D] bg-[#F7FEF9]'
          : priceReached
          ? 'border-[#B53866] bg-[#FFF8FA]'
          : 'border-[#F2DAE3]'
      }`}
    >
      {/* Top Row: Stock Info + Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-base font-bold text-[#36222B]">{rule.ticker}</span>
            <span className="text-sm text-[#6F4C5B]">{rule.companyName}</span>
            <span
              className={`text-xs font-semibold ${
                !rule.active
                  ? 'text-[#6B7280]'
                  : peTargetReached
                  ? 'text-[#15803D]'
                  : priceReached
                  ? 'text-[#B53866]'
                  : 'text-[#6F4C5B]'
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
                className="w-28 h-8 px-2.5 rounded-lg border border-[#B53866] text-xs font-mono"
              />
              <input
                type="text"
                value={editAlertNote}
                onChange={(e) => setEditAlertNote(e.target.value)}
                placeholder="โน้ตเพิ่มเติม"
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-[#ECCAD7] text-xs"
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
                className="p-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1.5 rounded-lg bg-[#FFF1F2] text-[#BE123C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6F4C5B]">
              {typeof rule.currentPrice === 'number' && rule.currentPrice > 0 && (
                <span className="font-mono font-bold text-[#36222B] tabular-nums">
                  ราคาปัจจุบัน: {formatPrice(rule.currentPrice, rule.currency)}
                </span>
              )}
              <span className="font-mono font-semibold text-[#B53866] tabular-nums">
                เป้าหมายราคา: {formatPrice(rule.targetPrice, rule.currency)}
              </span>
              <span>
                ({rule.mode === 'drop_from_high' ? `ลดจาก High ${rule.percent}%` : `ใกล้ Low ${rule.percent}%`})
              </span>
              {rule.note && <span>· {rule.note}</span>}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNotify(rule)}
            disabled={notifyingId === rule.id}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              peTargetReached
                ? 'bg-[#15803D] hover:bg-[#166534] shadow-sm ring-2 ring-[#BBF7D0]'
                : 'bg-[#B53866] hover:bg-[#9E2E58]'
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
            className="p-2 rounded-xl border border-[#E5C1CE] text-[#6F4C5B] hover:text-[#B53866] cursor-pointer"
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
            className="p-2 rounded-xl border border-[#E5C1CE] text-[#6F4C5B] hover:text-[#0369A1] cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDeleteAlert(rule.id)}
            title="ลบ"
            className="p-2 rounded-xl border border-[#FECDD3] text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Second P/E Summary Card + Gauge Bar + Inline P/E Inputs */}
      <div className="rounded-xl bg-[#FFF9FB] border border-[#F3DCE4] p-3.5 sm:p-4 space-y-3">
        {/* Status & 1-line summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#36222B]">
              <Gauge className="w-4 h-4 text-[#B53866]" />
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
                    ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                    : 'bg-white border-[#ECCAD7] text-[#6F4C5B]'
                }`}
              >
                เป้าแจ้งเตือน ≤ {formatPeNumber(rule.targetPe)}
              </span>
            )}
          </div>

          <p className="text-xs font-semibold text-[#4C323E]">{peVisual.summaryText}</p>
        </div>

        {/* Progress / Gauge Bar showing cheap -> fair -> expensive */}
        <div className="space-y-1">
          <div className="relative h-3 rounded-full overflow-visible bg-[#E5E7EB]">
            {peVisual.hasPe ? (
              <div className="w-full h-full rounded-full overflow-hidden flex">
                {/* 0 - 15 (37.5%) Green */}
                <div className="h-full bg-[#86EFAC]" style={{ width: '37.5%' }} />
                {/* 15 - 25 (25%) Yellow */}
                <div className="h-full bg-[#FDE047]" style={{ width: '25%' }} />
                {/* 25 - 40+ (37.5%) Red */}
                <div className="h-full bg-[#FCA5A5]" style={{ width: '37.5%' }} />
              </div>
            ) : (
              <div className="w-full h-full rounded-full bg-[#E5E7EB]" />
            )}

            {/* Target P/E vertical marker */}
            {targetPePct !== null && (
              <div
                style={{ left: `${targetPePct}%` }}
                title={`เป้าหมาย P/E: ${rule.targetPe}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-4.5 rounded-sm bg-[#36222B] border border-white z-10"
              />
            )}

            {/* Current P/E dot */}
            {peVisual.gaugePct !== null && (
              <div
                style={{ left: `${peVisual.gaugePct}%` }}
                title={`P/E ปัจจุบัน: ${rule.currentPe}`}
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-md z-20 ${peVisual.dotClass}`}
              />
            )}
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-[#7A5967]">
            <span>0</span>
            <span className="text-[#15803D] font-semibold">15 (ถูก)</span>
            <span className="text-[#B45309] font-semibold">25 (กลาง)</span>
            <span className="text-[#BE123C] font-semibold">40+ (แพง)</span>
          </div>
        </div>

        {/* Inline Inputs for Current P/E and Target P/E */}
        <form onSubmit={handleSavePe} className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F5E3EA]">
          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C3D4A]">
            <span>ค่า P/E ปัจจุบัน:</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="9999"
              value={peInput}
              onChange={(e) => setPeInput(e.target.value)}
              placeholder="N/A (ขาดทุน)"
              className="w-24 h-8 px-2.5 rounded-lg bg-white border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
            />
          </label>

          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C3D4A]">
            <span>เป้าหมาย P/E:</span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="9999"
              value={targetPeInput}
              onChange={(e) => setTargetPeInput(e.target.value)}
              placeholder="เช่น 15"
              className="w-20 h-8 px-2.5 rounded-lg bg-white border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
            />
          </label>

          <button
            type="submit"
            disabled={savingPe}
            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              peDirty
                ? 'bg-[#B53866] hover:bg-[#9E2E58] text-white'
                : 'bg-white border border-[#ECCAD7] text-[#6F4C5B] hover:border-[#B53866] hover:text-[#B53866]'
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
              className="h-8 px-2.5 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[11px] font-semibold text-[#4B5563] cursor-pointer"
            >
              ตั้งเป็น N/A
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export const ManageRadarView: React.FC<ManageRadarViewProps> = ({
  isAdmin,
  alerts,
  tasks,
  sheetConfigured,
  onOpenUnlock,
  onOpenSettings,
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
  onSyncSheets,
}) => {
  const [subTab, setSubTab] = useState<'watchlist' | 'tasks'>('watchlist');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [showSheetsGuide, setShowSheetsGuide] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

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

  if (!isAdmin) {
    return (
      <section className="bg-white border border-[#F2DAE3] rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FCE7F0] text-[#B53866] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5 max-w-lg mx-auto">
          <h2 className="text-xl font-bold text-[#36222B]">จัดการเรดาร์ส่วนตัว (Watchlist &amp; Task Radar)</h2>
          <p className="text-sm text-[#6F4C5B] leading-relaxed">
            หน้าจัดการเรดาร์และปุ่มส่งแจ้งเตือนเข้า LINE บอท chalip สงวนไว้สำหรับเจ้าของแอปเท่านั้นค่ะ กรุณาปลดล็อกด้วยรหัสลับเพื่อเพิ่ม แก้ไข หรือส่งแจ้งเตือน
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUnlock}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] text-white text-sm font-semibold cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>ปลดล็อกโหมดเจ้าของ (Admin)</span>
        </button>
      </section>
    );
  }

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

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_FINANCE_APPS_SCRIPT);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setFeedback({ type: 'err', text: 'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลากคลุมโค้ดด้านล่างเพื่อคัดลอกค่ะ' });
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

  const handleSync = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      await onSyncSheets();
      setFeedback({ type: 'ok', text: 'ซิงก์รายการเรดาร์และประวัติล่าสุดลง Google Sheets สำเร็จแล้วค่ะ' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'ซิงก์ไม่สำเร็จค่ะ' });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="bg-white border border-[#F2DAE3] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#36222B]">จัดการเรดาร์ทั้ง 2 หมวด</h1>
          <p className="text-sm text-[#7A5967] mt-0.5">
            เพิ่ม แก้ไข เปิด-ปิด ลบรายการ ติดตามค่า P/E และส่งแจ้งเตือนเข้า LINE บอท chalip ได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 bg-[#FFF2F6] border border-[#F2DAE3] rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('watchlist')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                subTab === 'watchlist' ? 'bg-[#B53866] text-white' : 'text-[#6F4C5B]'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>หมวดเป้าหมาย/หุ้น ({alerts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('tasks')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                subTab === 'tasks' ? 'bg-[#15803D] text-white' : 'text-[#4B7A69]'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              <span>หมวดงาน/ตารางสำคัญ ({tasks.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-xs font-semibold transition-colors cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />
            <span>{syncing ? 'กำลังซิงก์...' : sheetConfigured ? 'ซิงก์ลง Google Sheets' : 'ซิงก์ Sheet (ต้องตั้งค่า URL)'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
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
          {/* Watchlist Quick Actions Bar: Refresh All Now + Google Sheets =GOOGLEFINANCE() */}
          <div className="bg-white border border-[#F2DAE3] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-[#36222B]">
                ดึงราคา &amp; ค่า P/E อัตโนมัติ (หุ้นสหรัฐฯ &amp; หุ้นไทย)
              </div>
              <p className="text-xs text-[#7A5967]">
                รองรับ Yahoo Finance, Google Finance และ Google Sheets สูตร <code className="font-mono text-[#B53866]">=GOOGLEFINANCE()</code>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshAll}
                disabled={refreshingAll || alerts.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${refreshingAll ? 'animate-spin' : ''}`} />
                <span>{refreshingAll ? 'กำลังอัปเดตข้อมูล...' : '🔄 อัปเดตข้อมูลทั้งหมดตอนนี้'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSheetsGuide((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  sheetConfigured
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
                    : 'bg-[#FFF9FB] border-[#ECCAD7] text-[#6F4C5B] hover:border-[#B53866]'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{sheetConfigured ? 'เชื่อม Google Sheets แล้ว (=GOOGLEFINANCE)' : 'ตั้งค่าสูตร =GOOGLEFINANCE()'}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Google Sheets =GOOGLEFINANCE() Apps Script Guide */}
          {showSheetsGuide && (
            <div className="bg-[#FFF9FB] border border-[#ECCAD7] rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#36222B]">
                    วิธีเชื่อม Google Sheets ด้วยสูตร =GOOGLEFINANCE() ให้เว็บดึงราคา &amp; P/E แม่นยำ 100%
                  </h3>
                  <p className="text-xs text-[#6F4C5B] mt-0.5">
                    1. เปิด Google Sheets → ส่วนขยาย (Extensions) → Apps Script → วางโค้ดด้านล่าง
                    <br />
                    2. กด Deploy → New deployment → Web app (ผู้มีสิทธิ์เข้าถึง: Anyone) แล้วนำลิงก์ไปวางในหน้าตั้งค่า Webhook
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#ECCAD7] hover:border-[#B53866] text-xs font-semibold text-[#36222B] cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'คัดลอกโค้ดแล้ว' : 'คัดลอก Apps Script'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>ไปหน้าตั้งค่า Webhook</span>
                  </button>
                </div>
              </div>

              <pre className="p-3 rounded-xl bg-[#271720] text-[#FDEAF1] text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                {GOOGLE_FINANCE_APPS_SCRIPT}
              </pre>
            </div>
          )}

          {/* Ultra-Simplified 2-Field Add Form with Auto-Fetch Preview */}
          <form
            onSubmit={handleAddWatchlist}
            className="bg-white border border-[#F2DAE3] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#36222B] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#B53866]" />
                <span>เพิ่มหุ้นเข้า Watchlist Radar (ไม่ต้องกรอกราคาเอง)</span>
              </h2>
              <span className="text-[11px] text-[#7A5967]">
                ตัวอย่าง: <span className="font-mono font-semibold">NVDA, PLTR, ONDS, EOSE</span> หรือหุ้นไทย{' '}
                <span className="font-mono font-semibold">BKK:BDMS, BKK:BTS</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <label className="block text-[11px] font-semibold text-[#5C3D4A] mb-1">
                  พิมพ์ชื่อย่อหุ้น (เช่น NVDA, PLTR, BKK:BDMS)
                </label>
                <input
                  type="text"
                  required
                  value={wTicker}
                  onChange={(e) => setWTicker(e.target.value)}
                  placeholder="NVDA, PLTR, ONDS, EOSE, BKK:BDMS"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-sm font-mono uppercase text-[#36222B] focus:outline-none focus:border-[#B53866]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-[#5C3D4A] mb-1">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-sm font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
                />
              </div>

              <div className="md:col-span-4 flex flex-wrap sm:flex-nowrap items-end gap-2">
                <button
                  type="button"
                  onClick={handleAutoFetch}
                  disabled={fetchingQuote || addingWatchlist}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#FFF2F6] hover:bg-[#FCE7F0] border border-[#E5C1CE] text-[#B53866] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>{fetchingQuote ? 'กำลังดึง...' : '🔍 ดึงข้อมูลอัตโนมัติ'}</span>
                </button>

                <button
                  type="submit"
                  disabled={addingWatchlist || fetchingQuote}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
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
                  <div className="rounded-xl bg-[#FFF9FB] border border-[#E5C1CE] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#36222B]">{fetchedQuote.ticker}</span>
                        <span className="text-sm font-semibold text-[#5C3D4A]">{fetchedQuote.companyName}</span>
                        <span className="text-[11px] text-[#8C6474]">· แหล่งข้อมูล: {fetchedQuote.source}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono font-bold text-[#36222B]">
                          ราคาปัจจุบัน: {formatPrice(fetchedQuote.currentPrice, fetchedQuote.currency)}
                        </span>
                        <span className="font-mono font-bold text-[#B53866]">
                          P/E ปัจจุบัน: {fetchedQuote.currentPe !== null ? formatPeNumber(fetchedQuote.currentPe) : 'N/A'}
                        </span>
                        <span className="text-[#5C3D4A]">{previewPe.summaryText}</span>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A5967] hover:text-[#B53866] cursor-pointer"
              >
                {showAdvancedAdd ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>ตั้งเป้าราคา / โน้ตเพิ่มเติม (ไม่บังคับ · ค่าเริ่มต้นเตือนเมื่อย่อตัว 10%)</span>
              </button>

              {showAdvancedAdd && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-3 border-t border-[#F5E3EA]">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={wTargetPrice}
                    onChange={(e) => setWTargetPrice(e.target.value)}
                    placeholder="ราคาเป้าหมายกำหนดเอง (เว้นว่าง = -10%)"
                    className="h-9 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono focus:outline-none focus:border-[#B53866]"
                  />
                  <select
                    value={wMode}
                    onChange={(e) => setWMode(e.target.value as 'drop_from_high' | 'near_low')}
                    className="h-9 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
                  >
                    <option value="drop_from_high">ลดลงจาก High</option>
                    <option value="near_low">เข้าใกล้ Low</option>
                  </select>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#6F4C5B] whitespace-nowrap">ระยะ %:</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="95"
                      value={wPercent}
                      onChange={(e) => setWPercent(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono focus:outline-none focus:border-[#B53866]"
                    />
                  </div>
                  <input
                    type="text"
                    value={wNote}
                    onChange={(e) => setWNote(e.target.value)}
                    placeholder="โน้ตสั้นๆ..."
                    className="h-9 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
                  />
                </div>
              )}
            </div>
          </form>

          {/* Watchlist Items */}
          <div className="space-y-3">
            {alerts.map((rule) => (
              <WatchlistStockCard
                key={rule.id}
                rule={rule}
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
          <form
            onSubmit={handleAddTask}
            className="bg-white border border-[#CBECE0] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#234338] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#15803D]" />
              <span>เพิ่มกำหนดการ / งานสำคัญเข้าเรดาร์</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={tTitle}
                onChange={(e) => setTTitle(e.target.value)}
                placeholder="ชื่องานหรือนัดหมายสำคัญ..."
                className="h-10 px-3 rounded-xl bg-[#F8FDFB] border border-[#CBECE0] text-xs focus:outline-none focus:border-[#15803D]"
              />
              <select
                value={tCategory}
                onChange={(e) => setTCategory(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F8FDFB] border border-[#CBECE0] text-xs focus:outline-none focus:border-[#15803D]"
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
                className="h-10 px-3 rounded-xl bg-[#F8FDFB] border border-[#CBECE0] text-xs font-mono focus:outline-none focus:border-[#15803D]"
              />
              <select
                value={tRemind}
                onChange={(e) => setTRemind(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#F8FDFB] border border-[#CBECE0] text-xs focus:outline-none focus:border-[#15803D]"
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
                className="flex-1 h-10 px-3 rounded-xl bg-[#F8FDFB] border border-[#CBECE0] text-xs focus:outline-none focus:border-[#15803D]"
              />
              <button
                type="submit"
                disabled={addingTask}
                className="h-10 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {addingTask ? 'กำลังบันทึก...' : 'เพิ่มเข้าตารางเตือน'}
              </button>
            </div>
          </form>

          {/* Task Items */}
          <div className="space-y-3">
            {tasks.map((task) => {
              const isEditing = editingTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    !task.active || task.completed ? 'border-[#E5E7EB] opacity-65' : 'border-[#CBECE0]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`text-base font-bold ${
                          task.completed ? 'line-through text-[#6B7280]' : 'text-[#234338]'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="text-xs font-medium text-[#4B7A69]">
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
                          className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-[#15803D] text-xs"
                        />
                        <input
                          type="datetime-local"
                          value={editTaskDue}
                          onChange={(e) => setEditTaskDue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg border border-[#CBECE0] text-xs font-mono"
                        />
                        <input
                          type="text"
                          value={editTaskNote}
                          onChange={(e) => setEditTaskNote(e.target.value)}
                          placeholder="รายละเอียด"
                          className="flex-1 min-w-[150px] h-8 px-2.5 rounded-lg border border-[#CBECE0] text-xs"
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
                          className="p-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          className="p-1.5 rounded-lg bg-[#FFF1F2] text-[#BE123C] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B7A69]">
                        <span className="font-mono tabular-nums">
                          กำหนดเวลา: {task.dueDateTime.replace('T', ' ')}
                        </span>
                        <span>· เตือนล่วงหน้า {task.remindBeforeMinutes} นาที</span>
                        {task.note && <span>· {task.note}</span>}
                      </div>
                    )}
                  </div>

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
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                      className="p-2 rounded-xl border border-[#CBECE0] text-[#4B7A69] hover:text-[#15803D] cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, { active: !task.active })}
                      title={task.active ? 'ปิดชั่วคราว' : 'เปิดใช้งาน'}
                      className="p-2 rounded-xl border border-[#CBECE0] text-[#4B7A69] hover:text-[#15803D] cursor-pointer"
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
                      className="p-2 rounded-xl border border-[#CBECE0] text-[#4B7A69] hover:text-[#0369A1] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      title="ลบ"
                      className="p-2 rounded-xl border border-[#FECDD3] text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
