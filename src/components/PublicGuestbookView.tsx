import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

const PeekingLongEarBunny: React.FC = () => (
  <svg
    viewBox="0 0 180 112"
    className="w-40 h-[100px] mx-auto block select-none pointer-events-none"
    aria-hidden="true"
  >
    {/* Left Long Ear */}
    <g transform="rotate(-10 62 48)">
      <ellipse cx="60" cy="34" rx="14" ry="32" fill="#FFFDFD" stroke="#EE9FBE" strokeWidth="2.6" />
      <ellipse cx="60" cy="35" rx="7.5" ry="22" fill="#FFC2DA" />
    </g>

    {/* Right Long Ear */}
    <g transform="rotate(11 118 48)">
      <ellipse cx="120" cy="34" rx="14" ry="32" fill="#FFFDFD" stroke="#EE9FBE" strokeWidth="2.6" />
      <ellipse cx="120" cy="35" rx="7.5" ry="22" fill="#FFC2DA" />
    </g>

    {/* Bunny Head Peeking Above Top Edge */}
    <ellipse cx="90" cy="82" rx="44" ry="31" fill="#FFFDFD" stroke="#EE9FBE" strokeWidth="2.6" />

    {/* Forehead fluff */}
    <path
      d="M84 53 Q90 47 95 53"
      fill="none"
      stroke="#EE9FBE"
      strokeWidth="2.2"
      strokeLinecap="round"
    />

    {/* Rosy Cheeks */}
    <ellipse cx="64" cy="86" rx="7.5" ry="4.5" fill="#FFB3CE" opacity="0.78" />
    <ellipse cx="116" cy="86" rx="7.5" ry="4.5" fill="#FFB3CE" opacity="0.78" />

    {/* Sparkling Eyes */}
    <circle cx="72" cy="78" r="4.2" fill="#3D222E" />
    <circle cx="70.8" cy="76.5" r="1.4" fill="#FFFFFF" />
    <circle cx="108" cy="78" r="4.2" fill="#3D222E" />
    <circle cx="106.8" cy="76.5" r="1.4" fill="#FFFFFF" />

    {/* Cute Pink Nose & Mouth */}
    <ellipse cx="90" cy="83.5" rx="3.4" ry="2.4" fill="#E66495" />
    <path
      d="M85.5 87.5 Q88 90.5 90 87.5 Q92 90.5 94.5 87.5"
      fill="none"
      stroke="#6F4C5B"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Left & Right Little Paws Clinging Onto Top Card Border */}
    <ellipse cx="52" cy="100" rx="13" ry="9" fill="#FFFDFD" stroke="#EE9FBE" strokeWidth="2.6" />
    <ellipse cx="52" cy="101.5" rx="6" ry="3.8" fill="#FFD4E5" />

    <ellipse cx="128" cy="100" rx="13" ry="9" fill="#FFFDFD" stroke="#EE9FBE" strokeWidth="2.6" />
    <ellipse cx="128" cy="101.5" rx="6" ry="3.8" fill="#FFD4E5" />
  </svg>
);

/** Decorative synthetic QR silhouette used ONLY behind the blur overlay before unlocking (never exposes real QR pixels) */
const BlurredQrPlaceholderSvg: React.FC = () => (
  <svg
    viewBox="0 0 120 120"
    className="w-full h-full blur-[6px] opacity-80 select-none pointer-events-none"
    aria-hidden="true"
  >
    <rect width="120" height="120" fill="#FFFFFF" />
    {/* Three corner finder squares */}
    <rect x="10" y="10" width="28" height="28" rx="4" fill="none" stroke="#36222B" strokeWidth="5" />
    <rect x="18" y="18" width="12" height="12" rx="2" fill="#36222B" />

    <rect x="82" y="10" width="28" height="28" rx="4" fill="none" stroke="#36222B" strokeWidth="5" />
    <rect x="90" y="18" width="12" height="12" rx="2" fill="#36222B" />

    <rect x="10" y="82" width="28" height="28" rx="4" fill="none" stroke="#36222B" strokeWidth="5" />
    <rect x="18" y="90" width="12" height="12" rx="2" fill="#36222B" />

    {/* Decorative abstract blocks */}
    <g fill="#4A2D39">
      <rect x="46" y="12" width="8" height="8" rx="1.5" />
      <rect x="60" y="14" width="12" height="7" rx="1.5" />
      <rect x="48" y="26" width="10" height="10" rx="1.5" />
      <rect x="66" y="28" width="8" height="8" rx="1.5" />
      <rect x="12" y="46" width="9" height="9" rx="1.5" />
      <rect x="26" y="48" width="12" height="8" rx="1.5" />
      <rect x="14" y="64" width="14" height="8" rx="1.5" />
      <rect x="82" y="46" width="10" height="10" rx="1.5" />
      <rect x="98" y="48" width="10" height="14" rx="1.5" />
      <rect x="80" y="66" width="14" height="8" rx="1.5" />
      <rect x="48" y="84" width="10" height="10" rx="1.5" />
      <rect x="66" y="82" width="12" height="10" rx="1.5" />
      <rect x="86" y="84" width="10" height="10" rx="1.5" />
      <rect x="98" y="98" width="10" height="10" rx="1.5" />
      <rect x="52" y="100" width="18" height="8" rx="1.5" />
    </g>

    {/* Center LINE Green Badge */}
    <rect x="44" y="44" width="32" height="32" rx="9" fill="#06C755" />
    <text
      x="60"
      y="64"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="10"
      fontWeight="800"
      fontFamily="sans-serif"
    >
      LINE
    </text>
  </svg>
);

export const PublicGuestbookView: React.FC = () => {
  // Daily Passcode-Protected LINE QR Code state (always blurred/locked by default)
  const [modalOpen, setModalOpen] = useState(false);
  const [dailyPasscode, setDailyPasscode] = useState('');
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [qrError, setQrError] = useState('');
  const [qrImageDataUrl, setQrImageDataUrl] = useState<string | null>(null);
  const [qrValidDate, setQrValidDate] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleVerifyDailyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dailyPasscode.trim()) return;
    setVerifyingQr(true);
    setQrError('');

    try {
      const res = await fetch('/api/public/verify-daily-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: dailyPasscode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQrError(data.error || 'รหัสลับประจำวันไม่ถูกต้องค่ะ');
      } else {
        setQrImageDataUrl(data.qrImageDataUrl);
        setQrValidDate(data.validDate || '');
        setDailyPasscode('');
        setModalOpen(false);
      }
    } catch {
      setQrError('ไม่สามารถเชื่อมต่อเพื่อตรวจสอบรหัสได้ในขณะนี้ค่ะ');
    } finally {
      setVerifyingQr(false);
    }
  };

  const handleHideQr = () => {
    setQrImageDataUrl(null);
    setQrValidDate('');
    setDailyPasscode('');
    setQrError('');
  };

  return (
    <section
      className={`w-full mx-auto py-4 sm:py-8 transition-all ${
        qrImageDataUrl ? 'max-w-md' : 'max-w-[330px]'
      }`}
    >
      {/* Wrapper with long-eared bunny clinging onto the top pink edge */}
      <div className="relative pt-[76px]">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
          <PeekingLongEarBunny />
        </div>

        {/* Pink-bordered LINE QR Box */}
        <div className="relative z-10 bg-gradient-to-b from-[#FFEAF2] via-[#FFF4F8] to-[#FFE7F1] border-[3px] border-[#F0A4C1] rounded-3xl shadow-[0_18px_40px_-14px_rgba(198,64,116,0.3)] p-5 pt-7 space-y-4">
          {qrImageDataUrl ? (
            /* Unlocked State: Crisp Real QR Code + Chalip Intro */
            <div className="space-y-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-white border border-[#BBF7D0] px-3 py-1 rounded-full shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>ปลดล็อก LINE แล้ว{qrValidDate ? ` (${qrValidDate})` : ''}</span>
              </div>

              {/* Chalip Greeting Card */}
              <div className="text-left rounded-2xl bg-white/95 border border-[#F3C2D5] p-4 space-y-2 shadow-2xs">
                <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#C63D73]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>ยินดีที่ได้รู้จัก!</span>
                </div>
                <p className="text-xs leading-relaxed text-[#4A2233]">
                  ชื่อ <span className="font-semibold text-[#C63D73]">chalip</span> เกิดวันที่ 9 กุมภาพันธ์ เด็กๆ ชอบสีขาว-ดำ โตมาสายหวานชอบสีชมพู ชอบกินเผ็ด กินได้ทุกอย่าง... ยกเว้นของที่กินไม่ได้! เป็นสายลุยชอบเรียนรู้ทุกเรื่องและลงมือทำเอง ตั้งแต่ดนตรี (กีตาร์ ไวโอลิน เปียโน) กีฬา (เทควันโด ฟันดาบ) งานช่างและไอที (ซ่อมคอม ซ่อมมือถือ เขียนเว็บ) งานฝีมือ (เย็บผ้า ตัดกระเป๋า) ไปจนถึงภาษา (ญี่ปุ่น จีน เกาหลี) — เรียนมาหมดทุกอย่าง แต่ไม่ได้เรื่องเลยสักอย่าง 555+ คุยเก่งถ้าสนิทแล้ว
                </p>
              </div>

              <div className="p-2.5 bg-white border-2 border-[#F0A4C1] rounded-2xl inline-block shadow-xs">
                <img
                  src={qrImageDataUrl}
                  alt="LINE QR Code ของ Chalip"
                  className="w-48 h-48 object-contain rounded-xl mx-auto"
                />
              </div>

              <p className="text-xs font-medium text-[#7D455C]">
                สแกน QR Code เพื่อแอด LINE ของ Chalip ได้เลยค่ะ
              </p>

              <button
                type="button"
                onClick={handleHideQr}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-[#F0B7CE] bg-white hover:bg-[#FFF0F6] text-xs font-semibold text-[#7D455C] hover:text-[#C63D73] transition-colors cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>ซ่อน / เบลอกลับไว้</span>
              </button>
            </div>
          ) : (
            /* Locked State: Blurred LINE QR Box with Pink Border (Click to Pop Up Today's Passcode Modal) */
            <button
              type="button"
              onClick={() => {
                setQrError('');
                setModalOpen(true);
              }}
              className="w-full text-center group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C63D73] rounded-2xl space-y-3.5"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#06C755] text-white text-[11px] font-bold tracking-wide shadow-2xs">
                  LINE
                </span>
                <span className="text-sm font-bold text-[#4A2233]">
                  QR Code ของ Chalip
                </span>
              </div>

              {/* Blurred QR Square Box */}
              <div className="relative mx-auto w-56 h-56 rounded-2xl bg-white border-2 border-[#F3B9CF] p-3 overflow-hidden shadow-inner group-hover:border-[#D44D80] transition-colors">
                <BlurredQrPlaceholderSvg />

                {/* Floating Pastel Lock Overlay */}
                <div className="absolute inset-0 bg-[#FFF4F8]/35 backdrop-blur-[2px] flex flex-col items-center justify-center p-3 gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-white/95 border-2 border-[#F2A6C4] text-[#C63D73] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <Lock className="w-5 h-5" />
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#D44D80] to-[#B53866] text-white text-xs font-semibold shadow-sm">
                    แตะเพื่อปลดล็อก QR LINE
                  </span>
                </div>
              </div>

              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#7D455C]">
                  ขอรหัสจากเจ้าของระบบ
                </p>
                <p className="text-[11px] text-[#9A6178]">
                  รหัสนี้ถูกตั้งค่าเปลี่ยนทุกวันอัตโนมัติ
                </p>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Pop-up Modal: Enter Today's Daily Passcode */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2233]/35 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xs sm:max-w-sm bg-gradient-to-b from-[#FFF6F9] to-white border-2 border-[#F0A4C1] rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FFEAF2] border border-[#F3B9CF] text-[#C63D73] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#4A2233]">
                    ใส่รหัสลับวันนี้
                  </h2>
                  <p className="text-[11px] text-[#8E536B]">
                    ขอรหัสจากเจ้าของระบบ · รหัสนี้ถูกตั้งค่าเปลี่ยนทุกวันอัตโนมัติ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="ปิดหน้าต่างใส่รหัส"
                className="p-1.5 rounded-xl text-[#9B6B7E] hover:text-[#C63D73] hover:bg-[#FFEAF2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleVerifyDailyQr} className="space-y-3.5">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                required
                maxLength={12}
                value={dailyPasscode}
                onChange={(e) => setDailyPasscode(e.target.value)}
                placeholder="กรอกรหัสลับ 6 หลักของวันนี้"
                aria-label="รหัสลับประจำวันนี้"
                className="w-full h-11 px-4 rounded-2xl bg-white border-2 border-[#F2BCD0] text-sm font-mono tracking-widest text-center text-[#4A2233] placeholder:text-[#BA869B] placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#C63D73]"
              />

              {qrError && (
                <div className="flex items-start gap-2 text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{qrError}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 h-10 rounded-xl border border-[#F0B7CE] bg-white text-xs font-semibold text-[#7D455C] hover:bg-[#FFF0F6] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={verifyingQr || !dailyPasscode.trim()}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#D44D80] to-[#B53866] hover:from-[#C03E70] hover:to-[#9E2E58] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {verifyingQr ? 'กำลังตรวจ...' : 'ปลดล็อก QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
