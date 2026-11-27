import React, { useState } from 'react';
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
} from 'lucide-react';
import type { AlertRule, TaskRadarItem } from '../types';
import { formatPrice, isAlertTriggered } from '../utils/stockCalculations';

interface ManageRadarViewProps {
  isAdmin: boolean;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  sheetConfigured: boolean;
  onOpenUnlock: () => void;
  onCreateAlert: (payload: {
    ticker: string;
    companyName: string;
    currency: string;
    mode: 'drop_from_high' | 'near_low';
    percent: number;
    referencePrice: number;
    targetPrice: number;
    currentPrice?: number;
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

export const ManageRadarView: React.FC<ManageRadarViewProps> = ({
  isAdmin,
  alerts,
  tasks,
  sheetConfigured,
  onOpenUnlock,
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

  // Add Watchlist Form
  const [wTicker, setWTicker] = useState('');
  const [wCompany, setWCompany] = useState('');
  const [wCurrency, setWCurrency] = useState('USD');
  const [wCurrent, setWCurrent] = useState('');
  const [wTarget, setWTarget] = useState('');
  const [wPercent, setWPercent] = useState('10');
  const [wMode, setWMode] = useState<'drop_from_high' | 'near_low'>('drop_from_high');
  const [wNote, setWNote] = useState('');
  const [addingWatchlist, setAddingWatchlist] = useState(false);

  // Edit Watchlist inline
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [editTargetPrice, setEditTargetPrice] = useState('');
  const [editAlertNote, setEditAlertNote] = useState('');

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

  const handleAddWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    const ticker = wTicker.trim().toUpperCase();
    const targetPrice = Number(wTarget);
    const currentPrice = Number(wCurrent) || targetPrice;
    const percent = Number(wPercent) || 10;
    if (!ticker || !Number.isFinite(targetPrice) || targetPrice <= 0) return;

    setAddingWatchlist(true);
    setFeedback(null);
    try {
      await onCreateAlert({
        ticker,
        companyName: wCompany.trim() || ticker,
        currency: wCurrency,
        mode: wMode,
        percent,
        referencePrice: currentPrice,
        targetPrice,
        currentPrice,
        timeframeLabel: '1Y',
        note: wNote.trim(),
      });
      setWTicker('');
      setWCompany('');
      setWCurrent('');
      setWTarget('');
      setWNote('');
      setFeedback({ type: 'ok', text: `เพิ่ม ${ticker} เข้า Watchlist Radar เรียบร้อยแล้วค่ะ` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'เพิ่มรายการไม่สำเร็จค่ะ' });
    } finally {
      setAddingWatchlist(false);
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
            เพิ่ม แก้ไข เปิด-ปิด ลบรายการ และส่งแจ้งเตือนเข้า LINE บอท chalip ได้ทันที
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
        <div className="space-y-6">
          <form
            onSubmit={handleAddWatchlist}
            className="bg-white border border-[#F2DAE3] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#36222B] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B53866]" />
              <span>เพิ่มรายการ Watchlist Radar ใหม่</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                type="text"
                required
                value={wTicker}
                onChange={(e) => setWTicker(e.target.value)}
                placeholder="ชื่อย่อหุ้น (เช่น NVDA)"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono uppercase focus:outline-none focus:border-[#B53866]"
              />
              <input
                type="text"
                value={wCompany}
                onChange={(e) => setWCompany(e.target.value)}
                placeholder="ชื่อบริษัท (ไม่บังคับ)"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
              />
              <select
                value={wCurrency}
                onChange={(e) => setWCurrency(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
              >
                <option value="USD">USD ($)</option>
                <option value="THB">THB (฿)</option>
              </select>
              <input
                type="number"
                step="0.01"
                value={wCurrent}
                onChange={(e) => setWCurrent(e.target.value)}
                placeholder="ราคาอ้างอิงปัจจุบัน"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono focus:outline-none focus:border-[#B53866]"
              />
              <input
                type="number"
                step="0.01"
                required
                value={wTarget}
                onChange={(e) => setWTarget(e.target.value)}
                placeholder="ราคาเป้าหมายที่เตือน"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono focus:outline-none focus:border-[#B53866]"
              />
              <select
                value={wMode}
                onChange={(e) => setWMode(e.target.value as 'drop_from_high' | 'near_low')}
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
              >
                <option value="drop_from_high">ลดลงจาก High</option>
                <option value="near_low">เข้าใกล้ Low</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#6F4C5B]">ระยะ %:</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="95"
                  value={wPercent}
                  onChange={(e) => setWPercent(e.target.value)}
                  className="w-20 h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono focus:outline-none focus:border-[#B53866]"
                />
              </div>
              <input
                type="text"
                value={wNote}
                onChange={(e) => setWNote(e.target.value)}
                placeholder="โน้ตสั้นๆ เช่น รอซื้อไม้แรกเมื่อย่อตัว..."
                className="flex-1 h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs focus:outline-none focus:border-[#B53866]"
              />
              <button
                type="submit"
                disabled={addingWatchlist}
                className="h-10 px-5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {addingWatchlist ? 'กำลังบันทึก...' : 'เพิ่มเข้า Watchlist'}
              </button>
            </div>
          </form>

          {/* Watchlist Items */}
          <div className="space-y-3">
            {alerts.map((rule) => {
              const reached = rule.currentPrice !== undefined && isAlertTriggered(rule, rule.currentPrice);
              const isEditing = editingAlertId === rule.id;
              return (
                <div
                  key={rule.id}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    !rule.active
                      ? 'border-[#E5E7EB] opacity-65'
                      : reached
                      ? 'border-[#B53866] bg-[#FFF8FA]'
                      : 'border-[#F2DAE3]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-[#36222B]">{rule.ticker}</span>
                      <span className="text-sm text-[#6F4C5B]">{rule.companyName}</span>
                      <span
                        className={`text-xs font-semibold ${
                          !rule.active ? 'text-[#6B7280]' : reached ? 'text-[#B53866]' : 'text-[#15803D]'
                        }`}
                      >
                        · {!rule.active ? 'ปิดการส่องชั่วคราว' : reached ? 'ถึงเป้าหมายแล้ว' : 'กำลังส่อง'}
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
                            setEditingAlertId(null);
                          }}
                          className="p-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAlertId(null)}
                          className="p-1.5 rounded-lg bg-[#FFF1F2] text-[#BE123C] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#6F4C5B]">
                        <span className="font-mono font-semibold text-[#B53866] tabular-nums">
                          เป้าหมาย: {formatPrice(rule.targetPrice, rule.currency)}
                        </span>
                        <span>({rule.mode === 'drop_from_high' ? `ลดจาก High ${rule.percent}%` : `ใกล้ Low ${rule.percent}%`})</span>
                        {rule.note && <span>· {rule.note}</span>}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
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
                      }}
                      disabled={notifyingId === rule.id}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {notifyingId === rule.id ? 'กำลังส่ง...' : 'ส่งแจ้งเตือนรายการนี้เข้า LINE ทันที'}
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
                        setEditingAlertId(rule.id);
                        setEditTargetPrice(String(rule.targetPrice));
                        setEditAlertNote(rule.note || '');
                      }}
                      title="แก้ไข"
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
              );
            })}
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
