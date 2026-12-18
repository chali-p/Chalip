import React, { useEffect } from 'react';
import { Settings, X, Lock, TrendingDown, Gauge, BellRing } from 'lucide-react';
import {
  KawaiiBrownBearMarker,
  KawaiiCatMarker,
  KawaiiDogMarker,
  KawaiiWhiteBearMarker,
} from './KawaiiMarkers';

interface TargetGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const TargetGuideModal: React.FC<TargetGuideModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="คู่มือวิธีใช้การตั้งเป้าหมาย"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33242A]/35 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg my-auto rounded-3xl bg-[#FFFCFD] border-2 border-[#F0C2D3] shadow-[0_24px_56px_-14px_rgba(51,36,42,0.3)] p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดคู่มือวิธีตั้งเป้า"
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-[#FDF0F4] border border-[#F0C2D3] hover:border-[#D14B7B] text-[#8F747F] hover:text-[#C73D6E] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pr-9 pb-3 border-b border-[#F5E2E9]">
          <div className="w-10 h-10 rounded-2xl bg-[#FDEAF1] border border-[#F0C2D3] flex items-center justify-center text-[#C73D6E] shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#33242A]">
              วิธีตั้งเป้าหมายราคา &amp; ค่า P/E
            </h3>
            <p className="text-xs text-[#6B535D]">
              สรุปขั้นตอนสั้นๆ สำหรับตั้งเรดาร์แจ้งเตือนเข้า LINE ค่ะ
            </p>
          </div>
        </div>

        {/* Step 1: Unlock */}
        <div className="rounded-2xl bg-[#FDF4F7] border border-[#F2D8E1] p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#33242A]">
            <span className="w-5 h-5 rounded-full bg-[#D14B7B] text-white text-[11px] font-mono inline-flex items-center justify-center shrink-0">
              1
            </span>
            <Lock className="w-3.5 h-3.5 text-[#C73D6E] shrink-0" />
            <span>ปลดล็อกโหมดเจ้าของ (ก่อนบันทึกเป้า)</span>
          </div>
          <p className="text-xs leading-relaxed text-[#4D3841] pl-7">
            ทุกคนสามารถทดลองกดคำนวณเป้าราคาได้ฟรีทันที แต่หากต้องการ <strong>บันทึก / แก้ไข / ลบ</strong> ให้กดปุ่ม{' '}
            <span className="font-semibold text-[#C73D6E]">ปลดล็อกเจ้าของ</span> (หรือคลิกพื้นที่ว่างบนแถบหัวข้อ 5 ครั้งเพื่อเปิดเมนูตั้งค่า) ค่ะ
          </p>
        </div>

        {/* Step 2: Price Target (%) */}
        <div className="rounded-2xl bg-[#FDF4F7] border border-[#F2D8E1] p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#33242A]">
            <span className="w-5 h-5 rounded-full bg-[#D14B7B] text-white text-[11px] font-mono inline-flex items-center justify-center shrink-0">
              2
            </span>
            <TrendingDown className="w-3.5 h-3.5 text-[#C73D6E] shrink-0" />
            <span>ตั้งเป้าราคาแจ้งเตือน (%) → น้องหมา</span>
          </div>
          <ol className="text-xs leading-relaxed text-[#4D3841] pl-7 space-y-1.5 list-disc">
            <li>
              เลือกหุ้นและช่วงเวลาที่ต้องการ (เช่น <span className="font-mono font-semibold">3M</span> หรือ{' '}
              <span className="font-mono font-semibold">1Y</span>)
            </li>
            <li>
              เลือกรูปแบบการคำนวณ 1 อย่าง:
              <div className="mt-1 space-y-1 text-[11px] text-[#6B535D]">
                <div>
                  • <strong className="text-[#C73D6E]">ลดลงจากจุดสูงสุด (Drop from High):</strong> รอช้อนเมื่อหุ้นย่อลงจากยอด เช่น ตั้ง 10%
                </div>
                <div>
                  • <strong className="text-[#C73D6E]">เข้าใกล้จุดต่ำสุด (Near Low):</strong> รอรับเมื่อราคาลงมาใกล้ฐานต่ำสุดในกรอบเวลา
                </div>
              </div>
            </li>
            <li>
              กดเลือก % สำเร็จรูป (5%–30%) หรือพิมพ์ % เอง แล้วกด{' '}
              <strong className="text-[#C73D6E]">บันทึกแจ้งเตือน</strong> น้องหมาจะไปนั่งเฝ้าบนแถบราคาทันทีค่ะ
            </li>
          </ol>
        </div>

        {/* Step 3: P/E Target */}
        <div className="rounded-2xl bg-[#FDF4F7] border border-[#F2D8E1] p-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#33242A]">
            <span className="w-5 h-5 rounded-full bg-[#D14B7B] text-white text-[11px] font-mono inline-flex items-center justify-center shrink-0">
              3
            </span>
            <Gauge className="w-3.5 h-3.5 text-[#C73D6E] shrink-0" />
            <span>ตั้งเป้าค่า P/E → น้องหมีสีขาว</span>
          </div>
          <p className="text-xs leading-relaxed text-[#4D3841] pl-7">
            เปิดหน้า <strong>จัดการเรดาร์ &amp; งาน</strong> พิมพ์ชื่อย่อหุ้นแล้วใส่{' '}
            <strong>เป้าหมาย P/E</strong> ที่อยากรอซื้อ (เช่น 15 หรือ 20) หรือปรับแก้ในรายการที่มีอยู่ เมื่อ P/E ปัจจุบันลงมาต่ำกว่าเป้า แถบจะเปลี่ยนเป็นสีเขียวพร้อมปุ่มส่งเข้า LINE ค่ะ
          </p>
        </div>

        {/* Character Legend */}
        <div className="rounded-2xl bg-[#FFFCFD] border border-[#F2D8E1] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#33242A]">
            <span className="inline-flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 text-[#C73D6E]" />
              <span>ความหมายน้องๆ บนแถบ (จิ้มที่ตัวเพื่อดูสถานะได้)</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FDF4F7] border border-[#F5E2E9]">
              <KawaiiBrownBearMarker size={34} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#33242A]">น้องหมีสีน้ำตาล</div>
                <div className="text-[11px] text-[#6B535D]">ค่า P/E ปัจจุบัน (ซ้าย=ถูก ขวา=แพง)</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FDF4F7] border border-[#F5E2E9]">
              <KawaiiWhiteBearMarker size={34} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#33242A]">น้องหมีสีขาว</div>
                <div className="text-[11px] text-[#6B535D]">เป้าหมาย P/E ที่ตั้งเตือนไว้</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FDF4F7] border border-[#F5E2E9]">
              <KawaiiCatMarker size={36} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#33242A]">น้องแมว</div>
                <div className="text-[11px] text-[#6B535D]">ราคาปัจจุบันบนกรอบช่วงเวลา</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FDF4F7] border border-[#F5E2E9]">
              <KawaiiDogMarker size={34} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#33242A]">น้องหมา</div>
                <div className="text-[11px] text-[#6B535D]">เป้าราคาแจ้งเตือน LINE</div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
        >
          เข้าใจวิธีตั้งเป้าแล้วค่ะ
        </button>
      </div>
    </div>
  );
};

interface TargetGuideGearButtonProps {
  onClick: () => void;
  showLabel?: boolean;
  label?: string;
}

export const TargetGuideGearButton: React.FC<TargetGuideGearButtonProps> = ({
  onClick,
  showLabel = false,
  label = 'วิธีตั้งเป้า',
}) => {
  if (showLabel) {
    return (
      <button
        type="button"
        onClick={onClick}
        title="วิธีใช้การตั้งเป้าหมาย"
        aria-label="เปิดคู่มือวิธีใช้การตั้งเป้าหมาย"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF0F4] border border-[#F0C2D3] hover:border-[#D14B7B] hover:bg-[#FDEAF1] text-[11px] font-semibold text-[#C73D6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
      >
        <Settings className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title="สอนวิธีใช้การตั้งเป้า"
      aria-label="เปิดคู่มือสอนวิธีใช้การตั้งเป้า"
      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#FFFCFD] border border-[#F0C2D3] hover:border-[#D14B7B] hover:bg-[#FDEAF1] text-[#C73D6E] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D14B7B]"
    >
      <Settings className="w-3.5 h-3.5" />
    </button>
  );
};
