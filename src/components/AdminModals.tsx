import React, { useState } from 'react';
import {
  KeyRound,
  MessageCircle,
  X,
  CheckCircle2,
  AlertCircle,
  LogOut,
  RotateCcw,
  FileSpreadsheet,
  QrCode,
  Copy,
  RefreshCw,
  Send,
} from 'lucide-react';

interface UnlockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: (passcode: string) => Promise<void>;
  needsPasscodeSetup?: boolean;
  onClaimPasscode?: (passcode: string) => Promise<void>;
  avatarDataUrl?: string | null;
}

const DEFAULT_AVATAR = '/src/assets/images/avatar_chali_default_1795736465408.jpg';

export const UnlockModal: React.FC<UnlockModalProps> = ({
  open,
  onClose,
  onUnlock,
  needsPasscodeSetup = false,
  onClaimPasscode,
  avatarDataUrl,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const isClaimMode = Boolean(needsPasscodeSetup && onClaimPasscode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isClaimMode && onClaimPasscode) {
      const trimmed = passcode.trim();
      if (trimmed.length < 4 || trimmed.length > 32) {
        setError('กรุณาตั้งรหัสผ่านความยาว 4–32 ตัวอักษรค่ะ');
        return;
      }
      if (trimmed !== confirmPasscode.trim()) {
        setError('รหัสผ่านทั้งสองช่องไม่ตรงกันค่ะ');
        return;
      }
      setLoading(true);
      try {
        await onClaimPasscode(trimmed);
        setPasscode('');
        setConfirmPasscode('');
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ตั้งรหัสผ่านไม่สำเร็จค่ะ');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      await onUnlock(passcode);
      setPasscode('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'รหัสลับไม่ถูกต้องค่ะ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#36222B]/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white border border-[#F2DAE3] rounded-2xl shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#E7B6C8] bg-[#FFF0F5] shrink-0">
              <img
                src={avatarDataUrl || DEFAULT_AVATAR}
                alt="Chali Profile"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#36222B]">
                {isClaimMode ? 'ตั้งรหัสเข้าสู่ระบบครั้งแรก' : 'เข้าสู่ระบบส่วนตัว (Chali Only)'}
              </h2>
              <p className="text-xs text-[#7A5967]">
                {isClaimMode
                  ? 'กำหนดรหัสผ่านส่วนตัวของเจ้าของระบบเพื่อล็อกพื้นที่วิเคราะห์หุ้นและตั้งค่า LINE'
                  : 'กรอกรหัสผ่านส่วนตัวเพื่อเข้าดูกราฟหุ้น เรดาร์แจ้งเตือน LINE และตั้งค่าระบบ'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C6474] hover:text-[#36222B] hover:bg-[#FFF2F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-passcode-input" className="block text-xs font-semibold text-[#5C3D4A] mb-1.5">
              {isClaimMode ? 'ตั้งรหัสผ่านใหม่ (4–32 ตัวอักษร)' : 'รหัสผ่านเข้าสู่ระบบ'}
            </label>
            <input
              id="admin-passcode-input"
              type="password"
              autoFocus
              required
              minLength={isClaimMode ? 4 : 1}
              maxLength={32}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={isClaimMode ? 'กรอกรหัสผ่านที่ต้องการตั้ง' : 'กรอกรหัสผ่านของเจ้าของแอป'}
              className="w-full h-11 px-4 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-sm font-mono tracking-widest text-[#36222B] focus:outline-none focus:border-[#B53866]"
            />
          </div>

          {isClaimMode && (
            <div>
              <label htmlFor="admin-passcode-confirm" className="block text-xs font-semibold text-[#5C3D4A] mb-1.5">
                ยืนยันรหัสผ่านอีกครั้ง
              </label>
              <input
                id="admin-passcode-confirm"
                type="password"
                required
                minLength={4}
                maxLength={32}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="พิมพ์รหัสผ่านเดิมซ้ำอีกครั้ง"
                className="w-full h-11 px-4 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-sm font-mono tracking-widest text-[#36222B] focus:outline-none focus:border-[#B53866]"
              />
            </div>
          )}

          <p className="text-[11px] text-[#8C6474]">
            {isClaimMode
              ? 'รหัสผ่านจะถูกเข้ารหัสอย่างปลอดภัยบนเซิร์ฟเวอร์ และเปลี่ยนใหม่ได้ภายหลังในหน้าตั้งค่า'
              : 'สามารถเปลี่ยนรหัสผ่านส่วนตัวได้ตลอดเวลาในหน้าตั้งค่าหลังเข้าสู่ระบบค่ะ'}
          </p>

          {error && (
            <div className="flex items-center gap-2 text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E5C1CE] text-xs font-semibold text-[#6F4C5B] hover:bg-[#FFF2F6] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={loading || !passcode.trim() || (isClaimMode && !confirmPasscode.trim())}
              className="px-5 py-2 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {loading
                ? 'กำลังบันทึก...'
                : isClaimMode
                  ? 'บันทึกรหัสและเข้าสู่ระบบ'
                  : 'เข้าสู่ระบบ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface RecentNote {
  id: string;
  senderName: string;
  message: string;
  sentAt: string;
  savedToSheet?: boolean;
}

interface AdminSettingsPanelProps {
  embedded?: boolean;
  onClose?: () => void;
  lineConfigured: boolean;
  maskedUserId: string;
  sheetConfigured: boolean;
  maskedSheetUrl: string;
  hasEnvPasscode: boolean;
  dailyQrPasscode: string;
  dailyQrDate: string;
  recentNotes: RecentNote[];
  hasCustomAvatar: boolean;
  onSaveLineSettings: (token: string, userId: string) => Promise<void>;
  onTestLine: () => Promise<void>;
  onRotateDailyQr: () => Promise<void>;
  onNotifyDailyQr: () => Promise<void>;
  onSaveSheetWebhook: (webhookUrl: string) => Promise<void>;
  onTestSheet: () => Promise<void>;
  onChangePasscode: (currentPasscode: string, newPasscode: string) => Promise<void>;
  onResetAvatar: () => Promise<void>;
  onLockAdmin: () => void;
}

export const AdminSettingsContent: React.FC<AdminSettingsPanelProps> = ({
  embedded = false,
  onClose,
  lineConfigured,
  maskedUserId,
  sheetConfigured,
  maskedSheetUrl,
  hasEnvPasscode,
  dailyQrPasscode,
  dailyQrDate,
  recentNotes,
  hasCustomAvatar,
  onSaveLineSettings,
  onTestLine,
  onRotateDailyQr,
  onNotifyDailyQr,
  onSaveSheetWebhook,
  onTestSheet,
  onChangePasscode,
  onResetAvatar,
  onLockAdmin,
}) => {
  const [channelToken, setChannelToken] = useState('');
  const [userId, setUserId] = useState('');
  const [lineFeedback, setLineFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingLine, setSavingLine] = useState(false);
  const [testingLine, setTestingLine] = useState(false);

  const [qrFeedback, setQrFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rotatingQr, setRotatingQr] = useState(false);
  const [notifyingQr, setNotifyingQr] = useState(false);
  const [copiedQr, setCopiedQr] = useState(false);

  const [sheetWebhookUrl, setSheetWebhookUrl] = useState('');
  const [sheetFeedback, setSheetFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingSheet, setSavingSheet] = useState(false);
  const [testingSheet, setTestingSheet] = useState(false);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passFeedback, setPassFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveLine = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLine(true);
    setLineFeedback(null);
    try {
      await onSaveLineSettings(channelToken.trim(), userId.trim());
      setChannelToken('');
      setUserId('');
      setLineFeedback({ type: 'ok', text: 'บันทึกค่า LINE Messaging API ส่วนตัวเรียบร้อยแล้วค่ะ' });
    } catch (err) {
      setLineFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'บันทึกไม่สำเร็จค่ะ',
      });
    } finally {
      setSavingLine(false);
    }
  };

  const handleTestLine = async () => {
    setTestingLine(true);
    setLineFeedback(null);
    try {
      await onTestLine();
      setLineFeedback({
        type: 'ok',
        text: 'ส่งข้อความ "สวัสดี! ระบบ Chalip Radar เชื่อมต่อกับบอท chalip สำเร็จแล้ว 🚀" เข้า LINE แล้วค่ะ!',
      });
    } catch (err) {
      setLineFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ส่งข้อความทดสอบไม่สำเร็จค่ะ',
      });
    } finally {
      setTestingLine(false);
    }
  };

  const handleSaveSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetWebhookUrl.trim()) return;
    setSavingSheet(true);
    setSheetFeedback(null);
    try {
      await onSaveSheetWebhook(sheetWebhookUrl.trim());
      setSheetWebhookUrl('');
      setSheetFeedback({ type: 'ok', text: 'บันทึกลิงก์ GOOGLE_SHEET_WEBHOOK_URL เรียบร้อยแล้วค่ะ' });
    } catch (err) {
      setSheetFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'บันทึกลิงก์ไม่สำเร็จค่ะ',
      });
    } finally {
      setSavingSheet(false);
    }
  };

  const handleTestSheet = async () => {
    setTestingSheet(true);
    setSheetFeedback(null);
    try {
      await onTestSheet();
      setSheetFeedback({ type: 'ok', text: 'ทดสอบส่งข้อความลง Google Sheets สำเร็จแล้วค่ะ!' });
    } catch (err) {
      setSheetFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ทดสอบส่งลง Sheet ไม่สำเร็จค่ะ',
      });
    } finally {
      setTestingSheet(false);
    }
  };

  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassFeedback(null);
    if (newPass !== confirmPass) {
      setPassFeedback({ type: 'err', text: 'รหัสลับใหม่ทั้งสองช่องไม่ตรงกันค่ะ' });
      return;
    }
    setSavingPass(true);
    try {
      await onChangePasscode(currentPass, newPass);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setPassFeedback({ type: 'ok', text: 'เปลี่ยนรหัสลับเจ้าของแอปเรียบร้อยแล้วค่ะ' });
    } catch (err) {
      setPassFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'เปลี่ยนรหัสลับไม่สำเร็จค่ะ',
      });
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'bg-white border border-[#F2DAE3] rounded-2xl p-6 space-y-6'
          : 'w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#F2DAE3] rounded-2xl shadow-xl p-6 space-y-6'
      }
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#F6E6EC]">
        <div>
          <h2 className="text-xl font-bold text-[#36222B]">ตั้งค่าการเชื่อมต่อ (Admin Settings)</h2>
          <p className="text-xs text-[#7A5967] mt-0.5">
            จัดการค่า LINE_USER_ID, CHANNEL_ACCESS_TOKEN (บอท chalip) และ GOOGLE_SHEET_WEBHOOK_URL อย่างปลอดภัยบนเซิร์ฟเวอร์
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C6474] hover:text-[#36222B] hover:bg-[#FFF2F6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Section 0: Daily Auto-Rotating QR LINE Passcode */}
      <div className="bg-[#FFF4F8] border border-[#F0CFE0] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#36222B]">
            <QrCode className="w-4 h-4 text-[#B53866]" />
            <span>รหัสลับเปิด QR LINE หน้าแรก (เปลี่ยนอัตโนมัติทุกวัน)</span>
          </div>
          <span className="text-xs font-mono text-[#7A5967]">
            ประจำวันที่ {dailyQrDate || 'วันนี้'} (เวลาไทย)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#ECCAD7] rounded-xl p-3.5">
          <div>
            <div className="text-[11px] font-medium text-[#8C6474]">รหัสผ่านสำหรับเปิด QR LINE วันนี้</div>
            <div className="text-2xl font-bold font-mono tracking-[0.25em] text-[#B53866] mt-0.5 tabular-nums">
              {dailyQrPasscode || '••••••'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!dailyQrPasscode) return;
                await navigator.clipboard?.writeText(dailyQrPasscode);
                setCopiedQr(true);
                window.setTimeout(() => setCopiedQr(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF2F6] border border-[#ECCAD7] hover:border-[#B53866] text-xs font-semibold text-[#B53866] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedQr ? 'คัดลอกแล้ว!' : 'คัดลอกรหัส'}</span>
            </button>

            <button
              type="button"
              disabled={notifyingQr}
              onClick={async () => {
                setNotifyingQr(true);
                setQrFeedback(null);
                try {
                  await onNotifyDailyQr();
                  setQrFeedback({ type: 'ok', text: 'ส่งรหัสลับประจำวันนี้เข้า LINE ของคุณ Chali แล้วค่ะ' });
                } catch (err) {
                  setQrFeedback({
                    type: 'err',
                    text: err instanceof Error ? err.message : 'ส่งเข้า LINE ไม่สำเร็จค่ะ',
                  });
                } finally {
                  setNotifyingQr(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{notifyingQr ? 'กำลังส่ง...' : 'ส่งรหัสเข้า LINE'}</span>
            </button>

            <button
              type="button"
              disabled={rotatingQr}
              onClick={async () => {
                setRotatingQr(true);
                setQrFeedback(null);
                try {
                  await onRotateDailyQr();
                  setQrFeedback({ type: 'ok', text: 'สุ่มเปลี่ยนรหัสลับใหม่ทันทีเรียบร้อยแล้วค่ะ' });
                } catch (err) {
                  setQrFeedback({
                    type: 'err',
                    text: err instanceof Error ? err.message : 'สุ่มรหัสใหม่ไม่สำเร็จค่ะ',
                  });
                } finally {
                  setRotatingQr(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5C1CE] hover:border-[#B53866] text-xs font-semibold text-[#6F4C5B] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rotatingQr ? 'animate-spin' : ''}`} />
              <span>สุ่มรหัสใหม่ทันที</span>
            </button>
          </div>
        </div>

        {qrFeedback && (
          <div
            className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
              qrFeedback.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
            }`}
          >
            {qrFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{qrFeedback.text}</span>
          </div>
        )}

        <p className="text-[11px] text-[#7A5967]">
          ระบบเปลี่ยนรหัสลับใหม่ให้อัตโนมัติทุกวันเวลา 00:00 น. (เวลาไทย) และจะส่งรหัสใหม่เข้า LINE ให้อัตโนมัติเมื่อตั้งค่า LINE ด้านล่างไว้ค่ะ
        </p>
      </div>

      {/* Section 1: Private LINE Messaging API */}
      <form onSubmit={handleSaveLine} className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#36222B]">
            <MessageCircle className="w-4 h-4 text-[#B53866]" />
            <span>LINE Messaging API (บอท chalip · ส่วนตัว)</span>
          </div>
          <span className="text-xs font-medium text-[#6F4C5B]">
            {lineConfigured ? `เชื่อมต่อแล้ว (LINE_USER_ID: ${maskedUserId || 'Configured'})` : 'ยังไม่ได้ตั้งค่า Token'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#5C3D4A] mb-1">
              CHANNEL_ACCESS_TOKEN
            </label>
            <input
              type="password"
              value={channelToken}
              onChange={(e) => setChannelToken(e.target.value)}
              placeholder={lineConfigured ? '•••••••• (ใส่ใหม่เพื่อเปลี่ยน)' : 'วาง Channel Access Token'}
              className="w-full h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C3D4A] mb-1">LINE_USER_ID</label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={lineConfigured ? maskedUserId : 'เช่น U1234abcd...'}
              className="w-full h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
            />
          </div>
        </div>

        {lineFeedback && (
          <div
            className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
              lineFeedback.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
            }`}
          >
            {lineFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{lineFeedback.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={savingLine || (!channelToken.trim() && !userId.trim())}
            className="px-4 py-2 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {savingLine ? 'กำลังบันทึก...' : 'บันทึก LINE Config'}
          </button>
          <button
            type="button"
            onClick={handleTestLine}
            disabled={testingLine}
            className="px-4 py-2 rounded-xl bg-[#FFF2F6] border border-[#ECCAD7] hover:border-[#B53866] text-[#B53866] text-xs font-semibold cursor-pointer"
          >
            {testingLine ? 'กำลังส่งทดสอบ...' : 'ทดสอบส่งแจ้งเตือนเข้า LINE (Test LINE Notification)'}
          </button>
        </div>
      </form>

      {/* Section 2: Google Sheets Webhook */}
      <form onSubmit={handleSaveSheet} className="pt-5 border-t border-[#F6E6EC] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#36222B]">
            <FileSpreadsheet className="w-4 h-4 text-[#B53866]" />
            <span>GOOGLE_SHEET_WEBHOOK_URL (Google Apps Script Web App)</span>
          </div>
          <span className="text-xs font-medium text-[#6F4C5B]">
            {sheetConfigured ? `เชื่อมต่อแล้ว (${maskedSheetUrl})` : 'ยังไม่ได้วางลิงก์ Web App'}
          </span>
        </div>

        <div>
          <label htmlFor="sheet-webhook-input" className="block text-xs font-semibold text-[#5C3D4A] mb-1">
            ลิงก์ Google Apps Script Web App URL
          </label>
          <input
            id="sheet-webhook-input"
            type="url"
            value={sheetWebhookUrl}
            onChange={(e) => setSheetWebhookUrl(e.target.value)}
            placeholder={
              sheetConfigured
                ? maskedSheetUrl
                : 'https://script.google.com/macros/s/AKfycb.../exec'
            }
            className="w-full h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
          />
        </div>

        {sheetFeedback && (
          <div
            className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
              sheetFeedback.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
            }`}
          >
            {sheetFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{sheetFeedback.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={savingSheet || !sheetWebhookUrl.trim()}
            className="px-4 py-2 rounded-xl bg-[#B53866] hover:bg-[#9E2E58] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {savingSheet ? 'กำลังบันทึก...' : 'บันทึกลิงก์ Google Sheet'}
          </button>
          <button
            type="button"
            onClick={handleTestSheet}
            disabled={testingSheet}
            className="px-4 py-2 rounded-xl bg-[#FFF2F6] border border-[#ECCAD7] hover:border-[#B53866] text-[#B53866] text-xs font-semibold cursor-pointer"
          >
            {testingSheet ? 'กำลังทดสอบ...' : 'ทดสอบส่งข้อความลง Sheet'}
          </button>
        </div>
      </form>

      {/* Section 3: Change Passcode */}
      <form onSubmit={handlePassSubmit} className="pt-5 border-t border-[#F6E6EC] space-y-3.5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#36222B]">
          <KeyRound className="w-4 h-4 text-[#B53866]" />
          <span>เปลี่ยนรหัสลับ (ADMIN_PASSCODE)</span>
        </div>

        {hasEnvPasscode ? (
          <p className="text-xs text-[#7A5967]">
            ขณะนี้ระบบกำลังใช้รหัสลับที่ตั้งไว้ใน Secrets (ADMIN_PASSCODE)
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="password"
                required
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
                placeholder="รหัสลับปัจจุบัน"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
              />
              <input
                type="password"
                required
                minLength={4}
                maxLength={32}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="รหัสลับใหม่ (4–32 ตัว)"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
              />
              <input
                type="password"
                required
                minLength={4}
                maxLength={32}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="ยืนยันรหัสลับใหม่"
                className="h-10 px-3 rounded-xl bg-[#FFF9FB] border border-[#ECCAD7] text-xs font-mono text-[#36222B] focus:outline-none focus:border-[#B53866]"
              />
            </div>

            {passFeedback && (
              <div
                className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                  passFeedback.type === 'ok'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                    : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                }`}
              >
                <span>{passFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingPass}
              className="px-4 py-2 rounded-xl bg-[#36222B] hover:bg-[#4F3240] text-white text-xs font-semibold cursor-pointer"
            >
              {savingPass ? 'กำลังอัปเดต...' : 'บันทึกรหัสลับใหม่'}
            </button>
          </>
        )}
      </form>

      {/* Section 4: Recent Guestbook Notes */}
      {recentNotes.length > 0 && (
        <div className="pt-5 border-t border-[#F6E6EC] space-y-2.5">
          <h3 className="text-sm font-bold text-[#36222B]">ข้อความล่าสุดจากสมุดเยี่ยม (Guestbook)</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {recentNotes.map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl bg-[#FFF9FB] border border-[#F3DCE4] text-xs">
                <div className="flex items-center justify-between text-[#7A5967]">
                  <span className="font-semibold text-[#36222B]">{n.senderName}</span>
                  <span>{n.savedToSheet ? 'บันทึกลง Google Sheets แล้ว' : 'เก็บไว้ในระบบ'}</span>
                </div>
                <p className="text-[#4C323E] mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer actions */}
      <div className="pt-4 border-t border-[#F6E6EC] flex flex-wrap items-center justify-between gap-3">
        {hasCustomAvatar ? (
          <button
            type="button"
            onClick={onResetAvatar}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5C1CE] text-xs font-semibold text-[#6F4C5B] hover:text-[#B53866] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>รีเซ็ตเป็นรูปการ์ตูนเริ่มต้น</span>
          </button>
        ) : (
          <span className="text-xs text-[#8C6474]">คลิกที่รูปโปรไฟล์มุมขวาบนเพื่ออัปโหลดรูปใหม่ได้ทันที</span>
        )}

        <button
          type="button"
          onClick={() => {
            onLockAdmin();
            if (onClose) onClose();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-xs font-semibold text-[#BE123C] hover:bg-[#FFE4E6] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>ล็อกโหมดเจ้าของ (กลับสู่ Guest Mode)</span>
        </button>
      </div>
    </div>
  );
};

interface AdminSettingsModalProps extends Omit<AdminSettingsPanelProps, 'embedded'> {
  open: boolean;
  onClose: () => void;
}

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({ open, onClose, ...rest }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#36222B]/40 backdrop-blur-xs">
      <AdminSettingsContent {...rest} onClose={onClose} />
    </div>
  );
};
