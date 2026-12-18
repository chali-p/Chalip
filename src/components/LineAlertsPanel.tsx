import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Lock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Radar,
} from 'lucide-react';
import type { AlertRule, StockSeriesData } from '../types';
import { computePeriodSummary, formatPrice, isAlertTriggered } from '../utils/stockCalculations';
import { TargetGuideGearButton, TargetGuideModal } from './TargetGuideModal';

interface LineAlertsPanelProps {
  stock: StockSeriesData;
  periodLow: number;
  periodHigh: number;
  timeframeLabel: string;
  isAdmin: boolean;
  alerts: AlertRule[];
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
  }) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onNotifyAlertNow: (id: string, currentPrice: number) => Promise<void>;
}

const PERCENT_PRESETS = [5, 10, 15, 20, 30];

export const LineAlertsPanel: React.FC<LineAlertsPanelProps> = ({
  stock,
  periodLow,
  periodHigh,
  timeframeLabel,
  isAdmin,
  alerts,
  onOpenUnlock,
  onCreateAlert,
  onDeleteAlert,
  onNotifyAlertNow,
}) => {
  // Channel 1: Private Admin-only Price Alert Builder state
  const [mode, setMode] = useState<'drop_from_high' | 'near_low'>('drop_from_high');
  const [percentInput, setPercentInput] = useState<string>('10');
  const [savingAlert, setSavingAlert] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notifyingId, setNotifyingId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const parsedPct = useMemo(() => {
    const n = Number(percentInput);
    if (!Number.isFinite(n) || n <= 0) return 10;
    return Math.min(95, Math.max(0.5, n));
  }, [percentInput]);

  const computedPreview = useMemo(() => {
    const fallbackSummary = computePeriodSummary(stock.history, stock.currentPrice);
    const high = periodHigh || fallbackSummary.high;
    const low = periodLow || fallbackSummary.low;

    if (mode === 'drop_from_high') {
      const target = high * (1 - parsedPct / 100);
      return {
        referencePrice: high,
        targetPrice: Math.max(0.01, Number(target.toFixed(2))),
      };
    }
    const target = low * (1 + parsedPct / 100);
    return {
      referencePrice: low,
      targetPrice: Math.max(0.01, Number(target.toFixed(2))),
    };
  }, [mode, parsedPct, periodHigh, periodLow, stock.history, stock.currentPrice]);

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenUnlock();
      return;
    }
    setSavingAlert(true);
    setAlertFeedback(null);
    try {
      await onCreateAlert({
        ticker: stock.ticker,
        companyName: stock.name,
        currency: stock.currency,
        mode,
        percent: parsedPct,
        referencePrice: computedPreview.referencePrice,
        targetPrice: computedPreview.targetPrice,
        currentPrice: stock.currentPrice,
        timeframeLabel,
      });
      setAlertFeedback({
        type: 'ok',
        text: `บันทึกแจ้งเตือน ${stock.ticker} ที่เป้าหมาย ${formatPrice(computedPreview.targetPrice, stock.currency)} เรียบร้อยแล้วค่ะ`,
      });
    } catch (err) {
      setAlertFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ไม่สามารถบันทึกแจ้งเตือนได้ค่ะ',
      });
    } finally {
      setSavingAlert(false);
    }
  };

  const handleTriggerLine = async (rule: AlertRule) => {
    setNotifyingId(rule.id);
    setAlertFeedback(null);
    try {
      const current = rule.ticker === stock.ticker ? stock.currentPrice : rule.targetPrice;
      await onNotifyAlertNow(rule.id, current);
      setAlertFeedback({ type: 'ok', text: `ส่งแจ้งเตือน ${rule.ticker} เข้า LINE ส่วนตัวของพี่ Chali แล้วค่ะ` });
    } catch (err) {
      setAlertFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ส่งเข้า LINE ไม่สำเร็จค่ะ',
      });
    } finally {
      setNotifyingId(null);
    }
  };

  return (
    <section id="line-section">
      {/* Publicly Viewable Price Target Preview & Alert List (Modifications & LINE Send Locked) */}
      <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl shadow-[0_1px_4px_rgba(51,36,42,0.04)] p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#F5E2E9]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <BellRing className="w-5 h-5 text-[#C73D6E]" />
                <h2 className="text-lg font-bold text-[#33242A]">
                  คำนวณเป้าราคา &amp; รายการแจ้งเตือนเข้า LINE (%)
                </h2>
                <TargetGuideGearButton onClick={() => setGuideOpen(true)} showLabel />
              </div>
              <p className="text-sm text-[#6B535D] mt-0.5">
                {isAdmin
                  ? `โหมดเจ้าของ · คำนวณและบันทึกเป้าสำหรับ ${stock.ticker} (${timeframeLabel})`
                  : `โหมดดูสาธารณะ · ลองคำนวณเป้าราคา ${stock.ticker} (${timeframeLabel}) และดูรายการที่ตั้งไว้ได้ทันที`}
              </p>
            </div>
            {isAdmin ? (
              <span className="text-xs font-semibold text-[#356349]">
                ปลดล็อกโหมดเจ้าของแล้ว
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenUnlock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FCEBF0] border border-[#F0C2D3] hover:border-[#D14B7B] text-xs font-semibold text-[#C73D6E] cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>ล็อกการแก้ไข · ปลดล็อกเจ้าของ</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveRule} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('near_low')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  mode === 'near_low'
                    ? 'bg-[#FDEAF1] border-[#D14B7B] text-[#33242A]'
                    : 'bg-[#FDF0F4] border-[#F2D8E1] text-[#6B535D] hover:border-[#E5A9BF]'
                }`}
              >
                <div className="text-xs font-bold text-[#C73D6E]">เข้าใกล้จุดต่ำสุด</div>
                <div className="text-xs text-[#6B535D] mt-0.5">
                  Near Low ({formatPrice(periodLow, stock.currency)})
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('drop_from_high')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  mode === 'drop_from_high'
                    ? 'bg-[#FDEAF1] border-[#D14B7B] text-[#33242A]'
                    : 'bg-[#FDF0F4] border-[#F2D8E1] text-[#6B535D] hover:border-[#E5A9BF]'
                }`}
              >
                <div className="text-xs font-bold text-[#C73D6E]">ลดลงจากจุดสูงสุด</div>
                <div className="text-xs text-[#6B535D] mt-0.5">
                  Drop from High ({formatPrice(periodHigh, stock.currency)})
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {PERCENT_PRESETS.map((pct) => {
                const active = Number(percentInput) === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setPercentInput(String(pct))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D14B7B] text-white'
                        : 'bg-[#FCEBF0] text-[#6B535D] border border-[#F0C2D3] hover:border-[#D14B7B]'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}

              <div className="flex items-center gap-1.5 ml-auto">
                <span className="text-xs text-[#6B535D]">กำหนดเอง:</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="95"
                  value={percentInput}
                  onChange={(e) => setPercentInput(e.target.value)}
                  className="w-20 h-9 px-2.5 rounded-lg bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
                <span className="text-xs font-mono text-[#6B535D]">%</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 p-3.5 rounded-xl bg-[#FDF0F4] border border-[#F2D8E1]">
              <div className="w-11 h-11 rounded-xl border border-[#F0C2D3] bg-[#FFFCFD] shrink-0 flex items-center justify-center text-[#C73D6E]">
                <Radar className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-[#33242A] font-mono tabular-nums">
                  คิดเป็นราคาประมาณ {formatPrice(computedPreview.targetPrice, stock.currency)}
                </div>
                <p className="text-xs text-[#6B535D] mt-0.5 leading-relaxed">
                  บอท chalip จะแจ้งเตือนเข้า LINE ว่า: &ldquo;หุ้น {stock.ticker}{' '}
                  {mode === 'drop_from_high'
                    ? `ย่อตัวลง ${parsedPct}% จากจุดสูงสุด`
                    : `ลงมาใกล้จุดต่ำสุดในระยะ ${parsedPct}%`}{' '}
                  ถึงราคาเป้าหมาย {formatPrice(computedPreview.targetPrice, stock.currency)} แล้วค่ะ&rdquo;
                </p>
              </div>

              {isAdmin ? (
                <button
                  type="submit"
                  disabled={savingAlert}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:bg-[#E7AFC3] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {savingAlert ? 'กำลังบันทึก...' : 'บันทึกแจ้งเตือน'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUnlock}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FCEBF0] border border-[#F0C2D3] hover:border-[#D14B7B] text-[#C73D6E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>ปลดล็อกเพื่อบันทึก</span>
                </button>
              )}
            </div>
          </form>

          {alertFeedback && (
            <div
              className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                alertFeedback.type === 'ok'
                  ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
                  : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
              }`}
            >
              {alertFeedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{alertFeedback.text}</span>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-[#F5E2E9] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6B535D]">
            <span>รายการแจ้งเตือนเข้า LINE ({alerts.length})</span>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#8F747F]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C73D6E]" />
                <span>ดูได้อย่างเดียว · ล็อกการแก้ไข</span>
              </span>
            )}
          </div>

          {alerts.length === 0 ? (
            <p className="text-xs text-[#8F747F] py-4 text-center bg-[#FDF0F4] rounded-xl border border-[#F2D8E1]">
              ยังไม่มีรายการแจ้งเตือนที่บันทึกไว้
            </p>
          ) : (
            <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
              {alerts.map((rule) => {
                const isSameTicker = rule.ticker === stock.ticker;
                const triggered = isSameTicker && isAlertTriggered(rule, stock.currentPrice);
                return (
                  <div
                    key={rule.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
                      triggered
                        ? 'bg-[#FDEAF1] border-[#D14B7B]'
                        : 'bg-[#FDF0F4] border-[#F2D8E1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#33242A]">{rule.ticker}</span>
                        <span className="text-[#6B535D]">
                          {rule.mode === 'drop_from_high'
                            ? `ลดจาก High ${rule.percent}%`
                            : `ใกล้ Low ${rule.percent}%`}
                        </span>
                        <span className="font-mono font-bold text-[#C73D6E] tabular-nums">
                          เป้า {formatPrice(rule.targetPrice, rule.currency)}
                        </span>
                        {triggered && (
                          <span className="font-semibold text-[#C73D6E]">· ถึงเป้าแล้ว!</span>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTriggerLine(rule)}
                          disabled={notifyingId === rule.id}
                          className="px-2.5 py-1 rounded-lg bg-[#FDEAF1] hover:bg-[#FAD9E5] text-[#C73D6E] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {notifyingId === rule.id ? 'กำลังส่ง...' : 'ส่ง LINE'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAlert(rule.id)}
                          title="ลบแจ้งเตือน"
                          className="p-1.5 rounded-lg text-[#8F747F] hover:text-[#9E3B4D] hover:bg-[#FCEEEF] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <TargetGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </section>
  );
};
