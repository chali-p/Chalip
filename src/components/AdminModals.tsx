import React, { useState } from 'react';
import {
  KeyRound,
  MessageCircle,
  X,
  CheckCircle2,
  AlertCircle,
  LogOut,
  QrCode,
  Copy,
  RefreshCw,
  Send,
  Fingerprint,
  Eye,
  EyeOff,
  Delete,
  Trash2,
  Smartphone,
} from 'lucide-react';
import { isWebAuthnSupported, type PasskeySummary } from '../utils/passkeyClient';
import { ChaliProfileFrame } from './ChaliProfileFrame';

interface UnlockModalProps {
  open: boolean;
  onClose: () => void;
  onUnlock: (passcode: string) => Promise<void>;
  onPasskeyUnlock?: () => Promise<void>;
  hasPasskeys?: boolean;
  needsPasscodeSetup?: boolean;
  onClaimPasscode?: (passcode: string) => Promise<void>;
}

export const UnlockModal: React.FC<UnlockModalProps> = ({
  open,
  onClose,
  onUnlock,
  onPasskeyUnlock,
  hasPasskeys = false,
  needsPasscodeSetup = false,
  onClaimPasscode,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [pinPadMode, setPinPadMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const isClaimMode = Boolean(needsPasscodeSetup && onClaimPasscode);
  const canUsePasskey = Boolean(!isClaimMode && hasPasskeys && onPasskeyUnlock && isWebAuthnSupported());

  const handlePasskeyClick = async () => {
    if (!onPasskeyUnlock) return;
    setError('');
    setPasskeyLoading(true);
    try {
      await onPasskeyUnlock();
      setPasscode('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถปลดล็อกด้วย Passkey ได้ค่ะ');
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isClaimMode && onClaimPasscode) {
      const trimmed = passcode.trim();
      if (trimmed.length < 4 || trimmed.length > 32) {
        setError('กรุณาตั้งรหัสผ่านหรือ PIN ความยาว 4–32 ตัวอักษรค่ะ');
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

  const appendPinDigit = (digit: string) => {
    setError('');
    setPasscode((prev) => (prev.length < 12 ? `${prev}${digit}` : prev));
  };

  const backspacePin = () => {
    setError('');
    setPasscode((prev) => prev.slice(0, -1));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33242A]/35 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <ChaliProfileFrame size="modal" />
            <div>
              <h2 className="text-lg font-bold text-[#33242A]">
                {isClaimMode ? 'ตั้ง PIN / รหัสผ่านครั้งแรก' : 'ปลดล็อกโหมดส่วนตัว (Chali)'}
              </h2>
              <p className="text-xs text-[#6B535D]">
                {isClaimMode
                  ? 'ตั้งเป็น PIN 4 หลักสั้นๆ หรือรหัสส่วนตัว (เข้าสู่ระบบแล้วจำเครื่องให้นาน 180 วัน)'
                  : 'ล็อกอินครั้งเดียว ระบบจำการเชื่อมต่อไว้ให้นาน 180 วัน ไม่ต้องกรอกบ่อยค่ะ'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8F747F] hover:text-[#33242A] hover:bg-[#FCEBF0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-Click Passkey Biometrics Unlock */}
        {canUsePasskey && (
          <button
            type="button"
            onClick={handlePasskeyClick}
            disabled={passkeyLoading || loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#D14B7B] to-[#EA7DA5] hover:from-[#BA3B69] hover:to-[#D14B7B] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Fingerprint className="w-5 h-5 shrink-0" />
            <span>
              {passkeyLoading
                ? 'กำลังยืนยันตัวตนจากอุปกรณ์...'
                : 'ปลดล็อก 1 คลิก (สแกนนิ้ว / สแกนหน้า / Passkey)'}
            </span>
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isClaimMode && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4D3841]">
                {canUsePasskey ? 'หรือใส่รหัส / PIN ด้านล่าง' : 'รหัสผ่านหรือ PIN ส่วนตัว'}
              </span>
              <button
                type="button"
                onClick={() => setPinPadMode((v) => !v)}
                className="text-[11px] font-semibold text-[#C73D6E] hover:underline cursor-pointer"
              >
                {pinPadMode ? 'สลับเป็นพิมพ์คีย์บอร์ด' : 'เปิดแป้นกด PIN ตัวเลข'}
              </button>
            </div>
          )}

          <div>
            {isClaimMode && (
              <label htmlFor="admin-passcode-input" className="block text-xs font-semibold text-[#4D3841] mb-1.5">
                ตั้งรหัสผ่าน หรือ PIN 4–32 ตัวอักษร
              </label>
            )}
            <div className="relative">
              <input
                id="admin-passcode-input"
                type={showPasscode ? 'text' : 'password'}
                inputMode={pinPadMode ? 'numeric' : 'text'}
                autoFocus={!canUsePasskey}
                required
                minLength={isClaimMode ? 4 : 1}
                maxLength={32}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={isClaimMode ? 'เช่น PIN 4 หลัก หรือรหัสที่จำง่าย' : 'กรอก PIN 4 หลัก หรือรหัสผ่าน'}
                className="w-full h-11 pl-4 pr-10 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-sm font-mono tracking-widest text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? 'ซ่อนรหัส' : 'แสดงรหัส'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8F747F] hover:text-[#C73D6E] cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {pinPadMode && !isClaimMode && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ล้าง', '0', 'ลบ'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === 'ล้าง') {
                      setPasscode('');
                    } else if (key === 'ลบ') {
                      backspacePin();
                    } else {
                      appendPinDigit(key);
                    }
                  }}
                  className="h-11 rounded-xl border border-[#ECC7D4] bg-[#FDF0F4] hover:bg-[#FDEAF1] hover:border-[#D14B7B] text-sm font-bold text-[#33242A] flex items-center justify-center transition-colors cursor-pointer"
                >
                  {key === 'ลบ' ? <Delete className="w-4 h-4 text-[#8F747F]" /> : key}
                </button>
              ))}
            </div>
          )}

          {isClaimMode && (
            <div>
              <label htmlFor="admin-passcode-confirm" className="block text-xs font-semibold text-[#4D3841] mb-1.5">
                ยืนยันรหัสผ่าน / PIN อีกครั้ง
              </label>
              <input
                id="admin-passcode-confirm"
                type={showPasscode ? 'text' : 'password'}
                required
                minLength={4}
                maxLength={32}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="พิมพ์ซ้ำอีกครั้ง"
                className="w-full h-11 px-4 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-sm font-mono tracking-widest text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
              />
            </div>
          )}

          <p className="text-[11px] text-[#8F747F]">
            {isClaimMode
              ? 'หลังเข้าสู่ระบบ สามารถเปลี่ยนเป็น PIN สั้นๆ หรือเพิ่มสแกนนิ้ว/Face ID (1 คลิก) ในหน้าตั้งค่าได้ค่ะ'
              : 'สามารถตั้ง Passkey (สแกนนิ้ว / Windows Hello) หรือเปลี่ยนเป็น PIN 4 หลักได้ในหน้าตั้งค่าค่ะ'}
          </p>

          {error && (
            <div className="flex items-center gap-2 text-xs text-[#9E3B4D] bg-[#FCEEEF] border border-[#ECC5CC] rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#ECC7D4] text-xs font-semibold text-[#6B535D] hover:bg-[#FCEBF0] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={loading || passkeyLoading || !passcode.trim() || (isClaimMode && !confirmPasscode.trim())}
              className="px-5 py-2 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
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

interface AdminSettingsPanelProps {
  embedded?: boolean;
  onClose?: () => void;
  lineConfigured: boolean;
  maskedUserId: string;
  hasEnvPasscode: boolean;
  dailyQrPasscode: string;
  dailyQrDate: string;
  passkeys?: PasskeySummary[];
  onRegisterPasskey?: () => Promise<void>;
  onDeletePasskey?: (id: string) => Promise<void>;
  onSaveLineSettings: (token: string, userId: string) => Promise<void>;
  onTestLine: () => Promise<void>;
  onRotateDailyQr: () => Promise<void>;
  onNotifyDailyQr: () => Promise<void>;
  onChangePasscode: (currentPasscode: string, newPasscode: string) => Promise<void>;
  onLockAdmin: () => void;
}

export const AdminSettingsContent: React.FC<AdminSettingsPanelProps> = ({
  embedded = false,
  onClose,
  lineConfigured,
  maskedUserId,
  hasEnvPasscode,
  dailyQrPasscode,
  dailyQrDate,
  passkeys = [],
  onRegisterPasskey,
  onDeletePasskey,
  onSaveLineSettings,
  onTestLine,
  onRotateDailyQr,
  onNotifyDailyQr,
  onChangePasscode,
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

  const [passkeyFeedback, setPasskeyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [registeringPasskey, setRegisteringPasskey] = useState(false);
  const [deletingPasskeyId, setDeletingPasskeyId] = useState<string | null>(null);

  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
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
          ? 'bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl p-6 space-y-6'
          : 'w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFFCFD] border border-[#F2D8E1] rounded-2xl shadow-xl p-6 space-y-6'
      }
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#F5E2E9]">
        <div>
          <h2 className="text-xl font-bold text-[#33242A]">ตั้งค่าการเชื่อมต่อ (Admin Settings)</h2>
          <p className="text-xs text-[#6B535D] mt-0.5">
            จัดการค่า LINE_USER_ID, CHANNEL_ACCESS_TOKEN (บอท chalip) และวิธีล็อกอินอย่างปลอดภัยบนเซิร์ฟเวอร์
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8F747F] hover:text-[#33242A] hover:bg-[#FCEBF0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Section 0: Daily Auto-Rotating QR LINE Passcode */}
      <div className="bg-[#FDEAF1] border border-[#F0C2D3] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#33242A]">
            <QrCode className="w-4 h-4 text-[#C73D6E]" />
            <span>รหัสลับเปิด QR LINE หน้าแรก (เปลี่ยนอัตโนมัติทุกวัน)</span>
          </div>
          <span className="text-xs font-mono text-[#6B535D]">
            ประจำวันที่ {dailyQrDate || 'วันนี้'} (เวลาไทย)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFCFD] border border-[#F0C2D3] rounded-xl p-3.5">
          <div>
            <div className="text-[11px] font-medium text-[#8F747F]">รหัสผ่านสำหรับเปิด QR LINE วันนี้</div>
            <div className="text-2xl font-bold font-mono tracking-[0.25em] text-[#C73D6E] mt-0.5 tabular-nums">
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
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDEAF1] border border-[#F0C2D3] hover:border-[#D14B7B] text-xs font-semibold text-[#C73D6E] cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFFCFD] border border-[#ECC7D4] hover:border-[#D14B7B] text-xs font-semibold text-[#6B535D] cursor-pointer"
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
                ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
                : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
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

        <p className="text-[11px] text-[#6B535D]">
          ระบบเปลี่ยนรหัสลับใหม่ให้อัตโนมัติทุกวันเวลา 00:00 น. (เวลาไทย) และจะส่งรหัสใหม่เข้า LINE ให้อัตโนมัติเมื่อตั้งค่า LINE ด้านล่างไว้ค่ะ
        </p>
      </div>

      {/* Section 1: Private LINE Messaging API */}
      <form onSubmit={handleSaveLine} className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#33242A]">
            <MessageCircle className="w-4 h-4 text-[#C73D6E]" />
            <span>LINE Messaging API (บอท chalip · ส่วนตัว)</span>
          </div>
          <span className="text-xs font-medium text-[#6B535D]">
            {lineConfigured ? `เชื่อมต่อแล้ว (LINE_USER_ID: ${maskedUserId || 'Configured'})` : 'ยังไม่ได้ตั้งค่า Token'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#4D3841] mb-1">
              CHANNEL_ACCESS_TOKEN
            </label>
            <input
              type="password"
              value={channelToken}
              onChange={(e) => setChannelToken(e.target.value)}
              placeholder={lineConfigured ? '•••••••• (ใส่ใหม่เพื่อเปลี่ยน)' : 'วาง Channel Access Token'}
              className="w-full h-10 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D3841] mb-1">LINE_USER_ID</label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={lineConfigured ? maskedUserId : 'เช่น U1234abcd...'}
              className="w-full h-10 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
            />
          </div>
        </div>

        {lineFeedback && (
          <div
            className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
              lineFeedback.type === 'ok'
                ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
                : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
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
            className="px-4 py-2 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {savingLine ? 'กำลังบันทึก...' : 'บันทึก LINE Config'}
          </button>
          <button
            type="button"
            onClick={handleTestLine}
            disabled={testingLine}
            className="px-4 py-2 rounded-xl bg-[#FDEAF1] border border-[#F0C2D3] hover:border-[#D14B7B] text-[#C73D6E] text-xs font-semibold cursor-pointer"
          >
            {testingLine ? 'กำลังส่งทดสอบ...' : 'ทดสอบส่งแจ้งเตือนเข้า LINE (Test LINE Notification)'}
          </button>
        </div>
      </form>

      {/* Section 3: Solo Login — 1-Tap Passkey + Quick 4-Digit PIN */}
      <div className="pt-5 border-t border-[#F5E2E9] space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-[#33242A]">
            <Fingerprint className="w-4 h-4 text-[#C73D6E]" />
            <span>วิธีล็อกอินสำหรับเจ้าของคนเดียว (Solo Login · จำเครื่อง 180 วัน)</span>
          </div>
          <p className="text-xs text-[#6B535D]">
            หน้ากราฟหุ้น P/E และ Top 50 เปิดดูได้ทันทีโดยไม่ต้องล็อกอิน ส่วนโหมดส่วนตัวจะจำการล็อกอินไว้ให้นาน 180 วัน หรือตั้งสแกนนิ้ว/Passkey เพื่อปลดล็อกใน 1 คลิกค่ะ
          </p>
        </div>

        {/* Passkey registration */}
        {onRegisterPasskey && (
          <div className="rounded-xl bg-[#FDF0F4] border border-[#F2D8E1] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#33242A]">
                <Smartphone className="w-4 h-4 text-[#C73D6E]" />
                <span>ปลดล็อก 1 คลิกด้วย Passkey (สแกนนิ้ว / สแกนหน้า / Windows Hello)</span>
              </div>
              <button
                type="button"
                disabled={registeringPasskey || !isWebAuthnSupported()}
                onClick={async () => {
                  setRegisteringPasskey(true);
                  setPasskeyFeedback(null);
                  try {
                    await onRegisterPasskey();
                    setPasskeyFeedback({
                      type: 'ok',
                      text: 'บันทึก Passkey ของอุปกรณ์นี้เรียบร้อย! ครั้งหน้ากดปลดล็อก 1 คลิกได้เลยค่ะ',
                    });
                  } catch (err) {
                    setPasskeyFeedback({
                      type: 'err',
                      text: err instanceof Error ? err.message : 'เพิ่ม Passkey ไม่สำเร็จค่ะ',
                    });
                  } finally {
                    setRegisteringPasskey(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                <Fingerprint className="w-3.5 h-3.5" />
                <span>{registeringPasskey ? 'กำลังบันทึก...' : 'เพิ่ม Passkey เครื่องนี้'}</span>
              </button>
            </div>

            {passkeys.length > 0 && (
              <div className="space-y-1.5">
                {passkeys.map((pk) => (
                  <div
                    key={pk.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FFFCFD] border border-[#ECC7D4] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#33242A]">{pk.label}</span>
                      <span className="text-[11px] text-[#8F747F] ml-2">({pk.rpId})</span>
                    </div>
                    {onDeletePasskey && (
                      <button
                        type="button"
                        disabled={deletingPasskeyId === pk.id}
                        onClick={async () => {
                          setDeletingPasskeyId(pk.id);
                          try {
                            await onDeletePasskey(pk.id);
                          } finally {
                            setDeletingPasskeyId(null);
                          }
                        }}
                        title="ลบ Passkey นี้"
                        className="p-1 text-[#8F747F] hover:text-[#9E3B4D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {passkeyFeedback && (
              <div
                className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                  passkeyFeedback.type === 'ok'
                    ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
                    : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
                }`}
              >
                {passkeyFeedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passkeyFeedback.text}</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handlePassSubmit} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#33242A]">
              <KeyRound className="w-4 h-4 text-[#C73D6E]" />
              <span>ตั้งเป็น PIN ตัวเลข 4 หลัก หรือเปลี่ยนรหัสผ่าน</span>
            </div>
            <button
              type="button"
              onClick={() => setShowNewPass((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F747F] hover:text-[#C73D6E] cursor-pointer"
            >
              {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showNewPass ? 'ซ่อนรหัส' : 'ดูตัวเลข'}</span>
            </button>
          </div>

          {hasEnvPasscode ? (
            <p className="text-xs text-[#6B535D]">
              ขณะนี้ระบบกำลังใช้รหัสลับที่ตั้งไว้ใน Secrets (ADMIN_PASSCODE)
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="รหัส / PIN ปัจจุบัน"
                  className="h-10 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  minLength={4}
                  maxLength={32}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="PIN 4 หลัก หรือรหัสใหม่"
                  className="h-10 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  minLength={4}
                  maxLength={32}
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="ยืนยัน PIN / รหัสใหม่"
                  className="h-10 px-3 rounded-xl bg-[#FDF0F4] border border-[#ECC7D4] text-xs font-mono text-[#33242A] focus:outline-none focus:border-[#D14B7B]"
                />
              </div>

              {passFeedback && (
                <div
                  className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                    passFeedback.type === 'ok'
                      ? 'bg-[#EEF5F0] border-[#C5DEC9] text-[#356349]'
                      : 'bg-[#FCEEEF] border-[#ECC5CC] text-[#9E3B4D]'
                  }`}
                >
                  <span>{passFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingPass}
                className="px-4 py-2 rounded-xl bg-[#33242A] hover:bg-[#4D3841] text-white text-xs font-semibold cursor-pointer"
              >
                {savingPass ? 'กำลังอัปเดต...' : 'บันทึกรหัส / PIN ใหม่'}
              </button>
            </>
          )}
        </form>
      </div>

      {/* Footer actions */}
      <div className="pt-4 border-t border-[#F5E2E9] flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#8F747F]">รูปโปรไฟล์ของ Chali ถูกล็อกไว้ถาวรแล้วค่ะ</span>

        <button
          type="button"
          onClick={() => {
            onLockAdmin();
            if (onClose) onClose();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FCEEEF] border border-[#ECC5CC] text-xs font-semibold text-[#9E3B4D] hover:bg-[#F7DFE2] cursor-pointer"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33242A]/35 backdrop-blur-xs">
      <AdminSettingsContent {...rest} onClose={onClose} />
    </div>
  );
};
