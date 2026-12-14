import React, { useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  AlertCircle,
  Send,
  Radar,
  TrendingUp,
  Lock,
  ArrowRight,
  Database,
  QrCode,
  Copy,
} from 'lucide-react';
import type { AlertRule, AppView, NotificationHistoryItem, TaskRadarItem } from '../types';
import { formatPrice, isAlertTriggered } from '../utils/stockCalculations';

interface DashboardOverviewProps {
  isAdmin: boolean;
  lineConfigured: boolean;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  notificationHistory: NotificationHistoryItem[];
  onTestLine: () => Promise<void>;
  onOpenUnlock: () => void;
  onOpenQrModal?: () => void;
  onChangeView: (view: AppView) => void;
  dailyQrPasscode?: string;
  dailyQrDate?: string;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  isAdmin,
  lineConfigured,
  alerts,
  tasks,
  notificationHistory,
  onTestLine,
  onOpenUnlock,
  onOpenQrModal,
  onChangeView,
  dailyQrPasscode,
  dailyQrDate,
}) => {
  const [testingLine, setTestingLine] = useState(false);
  const [testResult, setTestResult] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedDaily, setCopiedDaily] = useState(false);

  const activeWatchlistCount = alerts.filter((a) => a.active).length;
  const triggeredWatchlistCount = alerts.filter(
    (a) => a.active && a.currentPrice !== undefined && isAlertTriggered(a, a.currentPrice)
  ).length;
  const activeTasksCount = tasks.filter((t) => t.active && !t.completed).length;

  const handleTestClick = async () => {
    if (!isAdmin) {
      onOpenUnlock();
      return;
    }
    setTestingLine(true);
    setTestResult(null);
    try {
      await onTestLine();
      setTestResult({
        type: 'ok',
        text: 'ส่งข้อความ "สวัสดี! ระบบ Chalip Radar เชื่อมต่อกับบอท chalip สำเร็จแล้ว 🚀" เข้า LINE สำเร็จแล้วค่ะ',
      });
    } catch (err) {
      setTestResult({
        type: 'err',
        text: err instanceof Error ? err.message : 'ไม่สามารถส่งเข้า LINE ได้ค่ะ',
      });
    } finally {
      setTestingLine(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Japanese Sakura Washi Minimalist Hero Overview Card */}
      <div className="bg-gradient-to-r from-[#FDE6EE] via-[#FDF0F5] to-[#F7ECF2] border border-[#F0C2D3] rounded-2xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C73D6E]">
            <Radar className="w-4 h-4 shrink-0" />
            <span>ระบบเรดาร์อัจฉริยะส่วนตัว · บอท chalip</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#33242A] text-balance">
            ภาพรวม Chalip Radar
          </h1>
          <p className="text-sm text-[#6B535D] leading-relaxed">
            ตรวจจับเป้าหมายราคาหุ้นในพอร์ตและแจ้งเตือนตารางงานสำคัญอัตโนมัติ ในบรรยากาศซากุระพาสเทลญี่ปุ่นมินิมอลสบายตา พร้อมเชื่อมต่อ LINE Messaging API
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleTestClick}
            disabled={testingLine}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAdmin ? <Send className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>
              {testingLine
                ? 'กำลังส่งทดสอบเข้า LINE...'
                : isAdmin
                ? 'ทดสอบส่งแจ้งเตือนเข้า LINE (Test LINE Notification)'
                : 'ทดสอบส่ง LINE (ล็อกเฉพาะเจ้าของ)'}
            </span>
          </button>
        </div>
      </div>

      {testResult && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm ${
            testResult.type === 'ok'
              ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
              : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
          }`}
        >
          {testResult.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{testResult.text}</span>
        </div>
      )}

      {/* 4 Japanese Sakura Pastel Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Watchlist Radar Card (Sakura) */}
        <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8F747F]">Watchlist Radar</span>
            <div className="w-8 h-8 rounded-lg bg-[#FDEAF1] text-[#C73D6E] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#33242A] tabular-nums">
            {activeWatchlistCount} รายการ
          </div>
          <div className="text-xs text-[#6B535D]">
            {triggeredWatchlistCount > 0
              ? `ถึงเป้าหมายแล้ว ${triggeredWatchlistCount} รายการ`
              : 'กำลังส่องราคาตามเงื่อนไข'}
          </div>
        </div>

        {/* Task & Schedule Radar Card (Matcha Sage) */}
        <div className="bg-[#FFFCFD] border border-[#D4E3D6] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4F755F]">Task &amp; Schedule Radar</span>
            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#356349] flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#33242A] tabular-nums">
            {activeTasksCount} งาน
          </div>
          <div className="text-xs text-[#4F755F]">
            กำหนดการและตารางนัดหมายที่เปิดเตือน
          </div>
        </div>

        {/* LINE Bot Connection Card (Asagi Misty Sky) */}
        <div className="bg-[#FFFCFD] border border-[#D3DFE8] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4F738A]">LINE บอท chalip</span>
            <div className="w-8 h-8 rounded-lg bg-[#EDF3F7] text-[#3E6278] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-[#33242A]">
            {lineConfigured ? 'พร้อมแจ้งเตือน LINE' : 'รอตั้งค่า Token'}
          </div>
          <div className="text-xs text-[#4F738A]">
            {lineConfigured ? 'เชื่อมต่อ LINE Messaging API แล้ว' : 'กรอก Token ได้ในหน้าตั้งค่าเจ้าของ'}
          </div>
        </div>

        {/* Storage Mode Card (Sakura Peach) */}
        <div className="bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#B55475]">การจัดเก็บข้อมูล</span>
            <div className="w-8 h-8 rounded-lg bg-[#FCEEF3] text-[#C73D6E] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-[#33242A]">
            โหมดทำงานในเครื่อง
          </div>
          <div className="text-xs text-[#8F747F]">
            บันทึกเรดาร์และการตั้งค่าไว้ในเครื่องอย่างปลอดภัย
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Notification History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Radar Snapshot / Quick Actions */}
        <div className="lg:col-span-5 bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#33242A]">ทางลัดจัดการระบบเรดาร์</h2>

          {isAdmin && dailyQrPasscode && (
            <div className="p-3.5 rounded-xl bg-[#FDEAF1] border border-[#F0C2D3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FFFCFD] border border-[#F0C2D3] flex items-center justify-center text-[#C73D6E] shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#6B535D]">
                    รหัสเปิด QR LINE วันนี้ ({dailyQrDate})
                  </div>
                  <div className="text-lg font-bold font-mono tracking-[0.2em] text-[#C73D6E] tabular-nums">
                    {dailyQrPasscode}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(dailyQrPasscode);
                  setCopiedDaily(true);
                  window.setTimeout(() => setCopiedDaily(false), 1600);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFCFD] border border-[#F0C2D3] hover:border-[#D14B7B] text-xs font-semibold text-[#C73D6E] shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedDaily ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onChangeView('stocks')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#FDEAF1] hover:bg-[#FAD9E5] border border-[#F0C2D3] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#33242A]">ส่องหุ้น Top 50 ตลาดโลก &amp; สหรัฐฯ</div>
                <div className="text-xs text-[#6B535D] mt-0.5">
                  ดูกราฟราคา ตารางรายปีถึง 2026 และจุดมาร์กราคาปัจจุบัน
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#C73D6E] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeView('manage')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#EEF5F0] hover:bg-[#E2EFE5] border border-[#C5DEC9] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#33242A]">ดูรายการ Watchlist &amp; ตารางงาน</div>
                <div className="text-xs text-[#4F755F] mt-0.5">
                  {isAdmin
                    ? 'เพิ่ม แก้ไข เปิด-ปิด หรือกดส่งแจ้งเตือนเข้า LINE ทันที'
                    : 'เปิดดูรายการหุ้นและตารางงานแบบสาธารณะ (ล็อกการแก้ไข)'}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#356349] shrink-0" />
            </button>

            {onOpenQrModal && (
              <button
                type="button"
                onClick={onOpenQrModal}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#FDEAF1] hover:bg-[#FAD9E5] border border-[#F0C2D3] text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-[#33242A] flex items-center gap-1.5">
                    <span>ติดต่อ Chalip (QR LINE)</span>
                    <Lock className="w-3.5 h-3.5 text-[#C73D6E]" />
                  </div>
                  <div className="text-xs text-[#6B535D] mt-0.5">
                    ล็อกด้วยรหัสประจำวัน กรอกรหัสที่ได้รับเพื่อสแกนติดต่อค่ะ
                  </div>
                </div>
                <QrCode className="w-4 h-4 text-[#C73D6E] shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => (isAdmin ? onChangeView('settings') : onOpenUnlock())}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#EDF3F7] hover:bg-[#E1EBF2] border border-[#C8DAE6] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#33242A] flex items-center gap-1.5">
                  <span>ตั้งค่า LINE &amp; โหมดเจ้าของ</span>
                  {!isAdmin && <Lock className="w-3.5 h-3.5 text-[#4F738A]" />}
                </div>
                <div className="text-xs text-[#4F738A] mt-0.5">
                  {isAdmin
                    ? 'ตรวจสอบ LINE_USER_ID, Token และตั้งค่าปลดล็อก 1 คลิก'
                    : 'ล็อกไว้สำหรับเจ้าของแอปเท่านั้น (ไม่สามารถแก้ไขได้)'}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#3E6278] shrink-0" />
            </button>
          </div>
        </div>

        {/* Recent Notification History */}
        <div className="lg:col-span-7 bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F5E2E9]">
            <div>
              <h2 className="text-base font-bold text-[#33242A]">ประวัติการแจ้งเตือนล่าสุด</h2>
              <p className="text-xs text-[#6B535D] mt-0.5">
                บันทึกการส่งแจ้งเตือนเข้า LINE บอท chalip และการทดสอบระบบ
              </p>
            </div>
            <span className="text-xs font-mono text-[#8F747F] tabular-nums">
              {notificationHistory.length} รายการ
            </span>
          </div>

          {notificationHistory.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#8F747F] bg-[#FDF0F4] rounded-xl border border-[#F2D8E1]">
              ยังไม่มีประวัติการแจ้งเตือนล่าสุดค่ะ
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {notificationHistory.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#FDF0F4] border border-[#F2D8E1] text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-[#33242A]">{item.title}</div>
                    <p className="text-[#6B535D] truncate">{item.message}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <div
                      className={`font-semibold ${
                        item.status === 'sent'
                          ? 'text-[#356349]'
                          : item.status === 'failed'
                          ? 'text-[#9E3B4D]'
                          : 'text-[#3E6278]'
                      }`}
                    >
                      {item.status === 'sent' ? 'ส่งเข้า LINE สำเร็จ' : item.status === 'failed' ? 'ส่งไม่สำเร็จ' : 'บันทึกในเครื่อง'}
                    </div>
                    <div className="text-[11px] text-[#8F747F] font-mono tabular-nums">
                      {new Date(item.createdAt).toLocaleTimeString('th-TH', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Preview of Watchlist */}
          {alerts.length > 0 && (
            <div className="pt-2 border-t border-[#F5E2E9] flex flex-wrap items-center gap-3 text-xs text-[#6B535D]">
              <span className="font-semibold text-[#33242A]">เรดาร์หุ้นล่าสุด:</span>
              {alerts.slice(0, 3).map((a) => (
                <span key={a.id} className="font-mono">
                  {a.ticker} ({formatPrice(a.targetPrice, a.currency)})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
