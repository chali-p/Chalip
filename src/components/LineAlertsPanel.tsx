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
      {/* Private Admin-Only LINE Price Alerts */}
      <div className="bg-white border border-[#F2DAE3] rounded-2xl shadow-[0_8px_28px_-12px_rgba(181,56,102,0.10)] p-5 sm:p-6 flex flex-col justify-between space-y-5">
        {!isAdmin ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 space-y-4">
            <div className="w-16 h-16 rounded-2xl border border-[#ECC8D6] bg-gradient-to-br from-[#FCE7F0] via-[#E6F7F2] to-[#E3F1FD] flex items-center justify-center text-[#B53866]">
              <Radar className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B53866]">
                <ShieldCheck className="w-4 h-4" />
                <span>โหมดส่วนตัว (Private / Admin Mode Only)</span>
              </div>
              <h2 className="text-lg font-bold text-[#36222B]">
                แจ้งเตือนราคาหุ้นเข้า LINE ส่วนตัวของ Chali
              </h2>
              <p className="text-sm text-[#7A5967] leading-relaxed">
                การเชื่อมต่อ LINE Messaging API (บอท chalip) สงวนไว้เฉพาะโหมดเจ้าของแอปสำหรับแจ้งเตือนเมื่อราคาหุ้นถึงเป้าหมายเท่านั้นค่ะ หากต้องการฝากข้อความถึง Chalip สามารถใช้สมุดเยี่ยมด้านข้างได้เลยนะคะ
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUnlock}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>ปลดล็อกโหมดเจ้าของ (Admin)</span>
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#F6E6EC]">
                <div>
                  <div className="flex items-center gap-2">
                    <BellRing className="w-5 h-5 text-[#B53866]" />
                    <h2 className="text-lg font-bold text-[#36222B]">
                      ตั้งแจ้งเตือนราคาหุ้นเข้า LINE ส่วนตัว (%)
                    </h2>
                  </div>
                  <p className="text-sm text-[#7A5967] mt-0.5">
                    เฉพาะโหมดส่วนตัวของคุณ Chali · คำนวณเป้าสำหรับ {stock.ticker} ({timeframeLabel})
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#15803D]">
                  ปลดล็อกโหมดส่วนตัวแล้ว
                </span>
              </div>

              <form onSubmit={handleSaveRule} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMode('drop_from_high')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      mode === 'drop_from_high'
                        ? 'bg-[#FFF0F5] border-[#B53866] text-[#36222B]'
                        : 'bg-[#FFFBFD] border-[#F0D5DF] text-[#6F4C5B] hover:border-[#D697AE]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#B53866]">ลดลงจากจุดสูงสุด</div>
                    <div className="text-xs text-[#6F4C5B] mt-0.5">
                      Drop from High ({formatPrice(periodHigh, stock.currency)})
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('near_low')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      mode === 'near_low'
                        ? 'bg-[#FFF0F5] border-[#B53866] text-[#36222B]'
                        : 'bg-[#FFFBFD] border-[#F0D5DF] text-[#6F4C5B] hover:border-[#D697AE]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#B53866]">เข้าใกล้จุดต่ำสุด</div>
                    <div className="text-xs text-[#6F4C5B] mt-0.5">
                      Near Low ({formatPrice(periodLow, stock.currency)})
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
                            ? 'bg-[#B53866] text-white'
                            : 'bg-[#FFF2F6] text-[#6F4C5B] border border-[#F0D5DF] hover:border-[#B53866]'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}

                  <div className="flex items-center gap-1.5 ml-auto">
                    <span className="text-xs text-[#7A5967]">กำหนดเอง:</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="95"
                      value={percentInput}
                      onChange={(e) => setPercentInput(e.target.value)}
                      className="w-20 h-9 px-2.5 rounded-lg bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
                    />
                    <span className="text-xs font-mono text-[#6F4C5B]">%</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 p-3.5 rounded-xl bg-[#FFF6F9] border border-[#F2DAE3]">
                  <div className="w-11 h-11 rounded-xl border border-[#ECC8D6] bg-white shrink-0 flex items-center justify-center text-[#B53866]">
                    <Radar className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#36222B] font-mono tabular-nums">
                      คิดเป็นราคาประมาณ {formatPrice(computedPreview.targetPrice, stock.currency)}
                    </div>
                    <p className="text-xs text-[#6F4C5B] mt-0.5 leading-relaxed">
                      บอท chalip จะแจ้งเตือนเข้า LINE ว่า: &ldquo;หุ้น {stock.ticker}{' '}
                      {mode === 'drop_from_high'
                        ? `ย่อตัวลง ${parsedPct}% จากจุดสูงสุด`
                        : `ลงมาใกล้จุดต่ำสุดในระยะ ${parsedPct}%`}{' '}
                      ถึงราคาเป้าหมาย {formatPrice(computedPreview.targetPrice, stock.currency)} แล้วค่ะ&rdquo;
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={savingAlert}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:bg-[#D9A7BA] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {savingAlert ? 'กำลังบันทึก...' : 'บันทึกแจ้งเตือน'}
                  </button>
                </div>
              </form>

              {alertFeedback && (
                <div
                  className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                    alertFeedback.type === 'ok'
                      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                      : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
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

            <div className="pt-2 border-t border-[#F6E6EC] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6F4C5B]">
                <span>รายการแจ้งเตือนเข้า LINE ส่วนตัว ({alerts.length})</span>
              </div>

              {alerts.length === 0 ? (
                <p className="text-xs text-[#8C6474] py-4 text-center bg-[#FFF9FB] rounded-xl border border-[#F5E3EA]">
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
                            ? 'bg-[#FFF0F5] border-[#B53866]'
                            : 'bg-[#FFFBFD] border-[#F3DCE4]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#36222B]">{rule.ticker}</span>
                            <span className="text-[#6F4C5B]">
                              {rule.mode === 'drop_from_high'
                                ? `ลดจาก High ${rule.percent}%`
                                : `ใกล้ Low ${rule.percent}%`}
                            </span>
                            <span className="font-mono font-bold text-[#B53866] tabular-nums">
                              เป้า {formatPrice(rule.targetPrice, rule.currency)}
                            </span>
                            {triggered && (
                              <span className="font-semibold text-[#B53866]">· ถึงเป้าแล้ว!</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTriggerLine(rule)}
                            disabled={notifyingId === rule.id}
                            className="px-2.5 py-1 rounded-lg bg-[#FFF2F6] hover:bg-[#FCE4ED] text-[#B53866] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {notifyingId === rule.id ? 'กำลังส่ง...' : 'ส่ง LINE'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAlert(rule.id)}
                            title="ลบแจ้งเตือน"
                            className="p-1.5 rounded-lg text-[#9B7282] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
