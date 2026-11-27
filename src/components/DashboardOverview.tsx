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
  sheetConfigured: boolean;
  alerts: AlertRule[];
  tasks: TaskRadarItem[];
  notificationHistory: NotificationHistoryItem[];
  onTestLine: () => Promise<void>;
  onOpenUnlock: () => void;
  onChangeView: (view: AppView) => void;
  dailyQrPasscode?: string;
  dailyQrDate?: string;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  isAdmin,
  lineConfigured,
  sheetConfigured,
  alerts,
  tasks,
  notificationHistory,
  onTestLine,
  onOpenUnlock,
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
      {/* Pastel Hero Overview Card */}
      <div className="bg-gradient-to-r from-[#FFF0F6] via-[#F2FBF7] to-[#EFF7FE] border border-[#ECCFD9] rounded-2xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B53866]">
            <Radar className="w-4 h-4" />
            <span>ระบบเรดาร์อัจฉริยะส่วนตัว · บอท chalip</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#36222B] text-balance">
            ภาพรวม Chalip Radar
          </h1>
          <p className="text-sm text-[#5C4450] leading-relaxed">
            ตรวจจับเป้าหมายราคาหุ้นในพอร์ตและแจ้งเตือนตารางงานสำคัญอัตโนมัติ ลดงานซ้ำซ้อนด้วยโทนสีพาสเทลสบายตา พร้อมเชื่อมต่อ LINE Messaging API และ Google Sheets
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleTestClick}
            disabled={testingLine}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAdmin ? <Send className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>
              {testingLine
                ? 'กำลังส่งทดสอบเข้า LINE...'
                : 'ทดสอบส่งแจ้งเตือนเข้า LINE (Test LINE Notification)'}
            </span>
          </button>
        </div>
      </div>

      {testResult && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm ${
            testResult.type === 'ok'
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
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

      {/* 4 Pastel Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Watchlist Radar Card (Pastel Pink) */}
        <div className="bg-white border border-[#F2DAE3] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8C6474]">Watchlist Radar</span>
            <div className="w-8 h-8 rounded-lg bg-[#FCE7F0] text-[#B53866] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#36222B] tabular-nums">
            {isAdmin ? `${activeWatchlistCount} รายการ` : 'โหมดส่วนตัว'}
          </div>
          <div className="text-xs text-[#6F4C5B]">
            {isAdmin
              ? triggeredWatchlistCount > 0
                ? `ถึงเป้าหมายแล้ว ${triggeredWatchlistCount} รายการ`
                : 'กำลังส่องราคาตามเงื่อนไข'
              : 'ปลดล็อกเจ้าของเพื่อดูรายการที่ตั้งไว้'}
          </div>
        </div>

        {/* Task & Schedule Radar Card (Pastel Mint) */}
        <div className="bg-white border border-[#CBECE0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B7A69]">Task &amp; Schedule Radar</span>
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-[#234338] tabular-nums">
            {isAdmin ? `${activeTasksCount} งาน` : 'โหมดส่วนตัว'}
          </div>
          <div className="text-xs text-[#4B7A69]">
            {isAdmin ? 'กำหนดการและตารางนัดหมายที่เปิดเตือน' : 'ปลดล็อกเพื่อจัดการตารางงานของคุณ'}
          </div>
        </div>

        {/* LINE Bot Connection Card (Pastel Blue) */}
        <div className="bg-white border border-[#CAE3F7] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#466E8C]">LINE บอท chalip</span>
            <div className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-[#1E3A4C]">
            {lineConfigured ? 'พร้อมแจ้งเตือน LINE' : 'รอตั้งค่า Token'}
          </div>
          <div className="text-xs text-[#466E8C]">
            {lineConfigured ? 'เชื่อมต่อ LINE Messaging API แล้ว' : 'กรอก Token ได้ในหน้าตั้งค่าเจ้าของ'}
          </div>
        </div>

        {/* Storage Mode Card (Pastel Cream) */}
        <div className="bg-[#FFFDF6] border border-[#EFE2C6] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6848]">การจัดเก็บข้อมูล</span>
            <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg font-bold text-[#473B27]">
            {sheetConfigured ? 'Google Sheets + Local' : 'โหมดทำงานในเครื่อง'}
          </div>
          <div className="text-xs text-[#7A6848]">
            {sheetConfigured ? 'เชื่อมต่อ Web App URL แล้ว' : 'พร้อมใช้งานทันทีด้วยข้อมูลสำรองในเครื่อง'}
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Notification History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Radar Snapshot / Quick Actions */}
        <div className="lg:col-span-5 bg-white border border-[#F2DAE3] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#36222B]">ทางลัดจัดการระบบเรดาร์</h2>

          {isAdmin && dailyQrPasscode && (
            <div className="p-3.5 rounded-xl bg-[#FFF4F8] border border-[#F0CFE0] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#ECC8D6] flex items-center justify-center text-[#B53866] shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#7A5967]">
                    รหัสเปิด QR LINE วันนี้ ({dailyQrDate})
                  </div>
                  <div className="text-lg font-bold font-mono tracking-[0.2em] text-[#B53866] tabular-nums">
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#ECCAD7] hover:border-[#B53866] text-xs font-semibold text-[#B53866] shrink-0 cursor-pointer"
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
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#FFF6F9] hover:bg-[#FCECF2] border border-[#F2DAE3] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#36222B]">ส่องหุ้น Top 50 ตลาดโลก &amp; สหรัฐฯ</div>
                <div className="text-xs text-[#7A5967] mt-0.5">
                  ดูกราฟราคา ตารางรายปีถึง 2026 และจุดมาร์กราคาปัจจุบัน
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#B53866] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onChangeView('manage')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#F2FBF7] hover:bg-[#E4F7EE] border border-[#CBECE0] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#234338]">จัดการรายการ Watchlist &amp; ตารางงาน</div>
                <div className="text-xs text-[#4B7A69] mt-0.5">
                  เพิ่ม แก้ไข เปิด-ปิด หรือกดส่งแจ้งเตือนเข้า LINE ทันที
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#15803D] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => (isAdmin ? onChangeView('settings') : onOpenUnlock())}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[#F2F8FD] hover:bg-[#E5F1FB] border border-[#CAE3F7] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-[#1E3A4C]">ตั้งค่าการเชื่อมต่อ LINE &amp; Google Sheets</div>
                <div className="text-xs text-[#466E8C] mt-0.5">
                  ตรวจสอบ LINE_USER_ID, Token และ Google Apps Script URL
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0369A1] shrink-0" />
            </button>
          </div>
        </div>

        {/* Recent Notification History */}
        <div className="lg:col-span-7 bg-white border border-[#F2DAE3] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F6E6EC]">
            <div>
              <h2 className="text-base font-bold text-[#36222B]">ประวัติการแจ้งเตือนล่าสุด</h2>
              <p className="text-xs text-[#7A5967] mt-0.5">
                บันทึกการส่งแจ้งเตือนเข้า LINE บอท chalip และการทดสอบระบบ
              </p>
            </div>
            {isAdmin && (
              <span className="text-xs font-mono text-[#8C6474] tabular-nums">
                {notificationHistory.length} รายการ
              </span>
            )}
          </div>

          {!isAdmin ? (
            <div className="py-8 text-center space-y-3 bg-[#FFFDFB] rounded-xl border border-[#F5E3EA]">
              <p className="text-sm text-[#6F4C5B]">
                ประวัติการแจ้งเตือนเข้า LINE ส่วนตัวแสดงเฉพาะเมื่อปลดล็อกโหมดเจ้าของแอปค่ะ
              </p>
              <button
                type="button"
                onClick={onOpenUnlock}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B53866] text-white text-xs font-semibold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>ปลดล็อกด้วยรหัสลับ</span>
              </button>
            </div>
          ) : notificationHistory.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#8C6474] bg-[#FFFDFB] rounded-xl border border-[#F5E3EA]">
              ยังไม่มีประวัติการแจ้งเตือน ลองกดปุ่ม &ldquo;ทดสอบส่งแจ้งเตือนเข้า LINE&rdquo; ด้านบนได้เลยค่ะ
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {notificationHistory.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#FFFDFB] border border-[#F3DCE4] text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-[#36222B]">{item.title}</div>
                    <p className="text-[#6F4C5B] truncate">{item.message}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <div
                      className={`font-semibold ${
                        item.status === 'sent'
                          ? 'text-[#15803D]'
                          : item.status === 'failed'
                          ? 'text-[#BE123C]'
                          : 'text-[#0369A1]'
                      }`}
                    >
                      {item.status === 'sent' ? 'ส่งเข้า LINE สำเร็จ' : item.status === 'failed' ? 'ส่งไม่สำเร็จ' : 'บันทึกในเครื่อง'}
                    </div>
                    <div className="text-[11px] text-[#8C6474] font-mono tabular-nums">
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

          {/* Quick Preview of Watchlist if Admin */}
          {isAdmin && alerts.length > 0 && (
            <div className="pt-2 border-t border-[#F6E6EC] flex flex-wrap items-center gap-3 text-xs text-[#6F4C5B]">
              <span className="font-semibold text-[#36222B]">เรดาร์หุ้นล่าสุด:</span>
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
