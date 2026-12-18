import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  KawaiiBrownBearMarker,
  KawaiiCatMarker,
  KawaiiDogMarker,
  KawaiiWhiteBearMarker,
} from './KawaiiMarkers';
import type { AlertRule } from '../types';
import {
  formatPeNumber,
  formatPrice,
  formatThaiShortDate,
  type PeriodSummary,
} from '../utils/stockCalculations';

export type KawaiiCharacterType = 'brownBear' | 'whiteBear' | 'cat' | 'dog';
export type KawaiiStatusTone = 'good' | 'warn' | 'alert' | 'pink';

export interface KawaiiPopupInfo {
  character: KawaiiCharacterType;
  characterName: string;
  roleLabel: string;
  ticker: string;
  statusTitle: string;
  statusTone: KawaiiStatusTone;
  primaryLabel: string;
  primaryValue: string;
  description: string;
  details: Array<{ label: string; value: string }>;
  guideNote: string;
}

interface KawaiiStatusPopupProps {
  info: KawaiiPopupInfo | null;
  onClose: () => void;
}

const TONE_STYLES: Record<
  KawaiiStatusTone,
  { surface: string; border: string; title: string; dot: string }
> = {
  good: {
    surface: 'bg-[#EEF5F0]',
    border: 'border-[#C5DEC9]',
    title: 'text-[#356349]',
    dot: 'bg-[#4F755F]',
  },
  warn: {
    surface: 'bg-[#FAF4E6]',
    border: 'border-[#E7D6AC]',
    title: 'text-[#8A6222]',
    dot: 'bg-[#C4923B]',
  },
  alert: {
    surface: 'bg-[#FCEEEF]',
    border: 'border-[#ECC5CC]',
    title: 'text-[#9E3B4D]',
    dot: 'bg-[#BA5265]',
  },
  pink: {
    surface: 'bg-[#FDEAF1]',
    border: 'border-[#F0C2D3]',
    title: 'text-[#C73D6E]',
    dot: 'bg-[#D14B7B]',
  },
};

export function buildBrownBearPopup(params: {
  ticker: string;
  currentPe: number;
  targetPe?: number | null;
}): KawaiiPopupInfo {
  const { ticker, currentPe, targetPe } = params;
  const peText = `${formatPeNumber(currentPe)} เท่า`;

  let statusTitle = 'โซนราคากลางๆ สมเหตุสมผล';
  let statusTone: KawaiiStatusTone = 'warn';
  let description = `ค่า P/E ปัจจุบันของ ${ticker} อยู่ที่ ${peText} (ช่วง 15–25) ใช้เวลาคืนทุนประมาณ ${formatPeNumber(currentPe)} ปี อยู่ในระดับสมดุลไม่ถูกไม่แพงเกินไปค่ะ`;

  if (currentPe < 15) {
    statusTitle = 'โซนราคาถูก / คืนทุนไว';
    statusTone = 'good';
    description = `ค่า P/E ปัจจุบันของ ${ticker} อยู่ที่ ${peText} (ต่ำกว่า 15) ใช้เวลาคืนทุนประมาณ ${formatPeNumber(currentPe)} ปี อยู่ในโซนราคาถูก น่าสนใจสำหรับสายเก็บสะสมค่ะ`;
  } else if (currentPe > 25) {
    statusTitle = 'โซนราคาเริ่มแพง';
    statusTone = 'alert';
    description = `ค่า P/E ปัจจุบันของ ${ticker} อยู่ที่ ${peText} (สูงกว่า 25) ใช้เวลาคืนทุนประมาณ ${formatPeNumber(currentPe)} ปี ตลาดกำลังคาดหวังการเติบโตสูง แนะนำระมัดระวังหรือรอจังหวะย่อตัวค่ะ`;
  }

  const details: Array<{ label: string; value: string }> = [
    { label: 'ระยะเวลาคืนทุนโดยประมาณ', value: `${formatPeNumber(currentPe)} ปี` },
    {
      label: 'ตำแหน่งบนแถบ P/E',
      value: currentPe < 15 ? 'โซนเขียว (0 – 15)' : currentPe <= 25 ? 'โซนเหลือง (15 – 25)' : 'โซนชมพูแดง (25 – 40+)',
    },
  ];

  if (typeof targetPe === 'number' && targetPe > 0) {
    const diff = currentPe - targetPe;
    details.push({
      label: 'เทียบกับเป้าน้องหมีขาว',
      value:
        diff <= 0
          ? `ถึงเป้าแล้ว (≤ ${formatPeNumber(targetPe)})`
          : `ยังสูงกว่าเป้า +${formatPeNumber(Number(diff.toFixed(1)))} เท่า`,
    });
  }

  return {
    character: 'brownBear',
    characterName: 'น้องหมีสีน้ำตาล',
    roleLabel: 'ตัวแทนค่า P/E ปัจจุบัน',
    ticker,
    statusTitle,
    statusTone,
    primaryLabel: 'ค่า P/E ปัจจุบัน',
    primaryValue: peText,
    description,
    details,
    guideNote: 'น้องหมีสีน้ำตาลจะเดินไปตามค่า P/E ล่าสุดของหุ้น ยิ่งอยู่ฝั่งซ้าย (โซนเขียว) ยิ่งแปลว่าราคาถูกเมื่อเทียบกับกำไรค่ะ',
  };
}

export function buildWhiteBearPopup(params: {
  ticker: string;
  targetPe: number;
  currentPe?: number | null;
}): KawaiiPopupInfo {
  const { ticker, targetPe, currentPe } = params;
  const targetText = `≤ ${formatPeNumber(targetPe)} เท่า`;
  const hasCurrent = typeof currentPe === 'number' && Number.isFinite(currentPe) && currentPe > 0;

  let statusTitle = 'ตั้งเป้ารอรับเมื่อ P/E ย่อตัว';
  let statusTone: KawaiiStatusTone = 'pink';
  let description = `ตั้งเป้าหมายให้ระบบจับตาเมื่อค่า P/E ของ ${ticker} ลดลงมาที่ ${targetText} ค่ะ`;

  const details: Array<{ label: string; value: string }> = [
    { label: 'เงื่อนไขแจ้งเตือน', value: `P/E ต่ำกว่าหรือเท่ากับ ${formatPeNumber(targetPe)}` },
  ];

  if (hasCurrent) {
    const diff = currentPe - targetPe;
    details.push({ label: 'ค่า P/E ปัจจุบัน (น้องหมีน้ำตาล)', value: `${formatPeNumber(currentPe)} เท่า` });
    if (diff <= 0) {
      statusTitle = 'ถึงเป้าหมาย P/E แล้ว!';
      statusTone = 'good';
      description = `ยินดีด้วยค่ะ! ค่า P/E ปัจจุบัน (${formatPeNumber(currentPe)} เท่า) ลงมาต่ำกว่าหรือเท่ากับเป้าน้องหมีขาว (${targetText}) เรียบร้อยแล้ว`;
      details.push({
        label: 'ระยะห่างจากเป้า',
        value: diff === 0 ? 'ชนเป้าพอดี' : `ต่ำกว่าเป้า ${formatPeNumber(Number(Math.abs(diff).toFixed(1)))} เท่า`,
      });
    } else {
      statusTitle = 'กำลังรอ P/E ลดลงมาถึงเป้า';
      statusTone = 'pink';
      description = `ตอนนี้ค่า P/E ของ ${ticker} อยู่ที่ ${formatPeNumber(currentPe)} เท่า ยังต้องรอให้ลดลงอีก ${formatPeNumber(Number(diff.toFixed(1)))} เท่า จึงจะชนเป้าน้องหมีสีขาวค่ะ`;
      details.push({
        label: 'ระยะห่างจากเป้า',
        value: `ต้องลดลงอีก ${formatPeNumber(Number(diff.toFixed(1)))} เท่า`,
      });
    }
  } else {
    statusTitle = 'รอข้อมูลกำไร (P/E ยังเป็น N/A)';
    statusTone = 'warn';
    description = `ตั้งเป้าน้องหมีขาวไว้ที่ ${targetText} แต่ตอนนี้บริษัทยังขาดทุนหรือไม่มีค่า P/E จึงยังคำนวณระยะห่างไม่ได้ค่ะ`;
    details.push({ label: 'ค่า P/E ปัจจุบัน', value: 'N/A (ยังขาดทุน)' });
  }

  return {
    character: 'whiteBear',
    characterName: 'น้องหมีสีขาว',
    roleLabel: 'ตัวแทนเป้าหมาย P/E ที่ต้องการ',
    ticker,
    statusTitle,
    statusTone,
    primaryLabel: 'เป้าหมาย P/E',
    primaryValue: targetText,
    description,
    details,
    guideNote: 'น้องหมีสีขาวจะยืนปักหลักรออยู่ที่ระดับ P/E เป้าหมาย เมื่อน้องหมีสีน้ำตาลเดินถอยมาเจอหรืออยู่ซ้ายกว่า แปลว่าถึงจุดที่ตั้งใจไว้แล้วค่ะ',
  };
}

export function buildCatPopup(params: {
  ticker: string;
  currency: string;
  currentPrice: number;
  summary: PeriodSummary;
  timeframeLabel: string;
  tickerAlerts: AlertRule[];
}): KawaiiPopupInfo {
  const { ticker, currency, currentPrice, summary, timeframeLabel, tickerAlerts } = params;
  const priceText = formatPrice(currentPrice, currency);

  let statusTitle = 'อยู่โซนกลางกรอบราคา';
  let statusTone: KawaiiStatusTone = 'warn';
  let description = `ราคาปัจจุบันของ ${ticker} อยู่ที่ ${priceText} วิ่งอยู่บริเวณกลางกรอบช่วง ${timeframeLabel} (สูงจากจุดต่ำสุด +${summary.aboveLowPct.toFixed(1)}% และต่ำกว่าจุดสูงสุด -${summary.belowHighPct.toFixed(1)}%)`;

  if (summary.positionPct <= 25) {
    statusTitle = 'อยู่โซนใกล้จุดต่ำสุดของช่วงเวลา';
    statusTone = 'good';
    description = `ราคาปัจจุบัน (${priceText}) อยู่ฝั่งซ้ายใกล้จุดต่ำสุดของช่วง ${timeframeLabel} (เข้าใกล้จุดต่ำสุด ${summary.nearLowPct.toFixed(1)}%) ห่างจากจุดสูงสุดลงมาถึง -${summary.belowHighPct.toFixed(1)}% ค่ะ`;
  } else if (summary.positionPct >= 75) {
    statusTitle = 'อยู่โซนใกล้จุดสูงสุดของช่วงเวลา';
    statusTone = 'alert';
    description = `ราคาปัจจุบัน (${priceText}) ขึ้นมาอยู่ฝั่งขวาใกล้จุดสูงสุดของช่วง ${timeframeLabel} (เข้าใกล้จุดสูงสุด ${summary.nearHighPct.toFixed(1)}%) ห่างจากจุดสูงสุดเพียง -${summary.belowHighPct.toFixed(1)}% ค่ะ`;
  }

  const triggeredCount = tickerAlerts.filter((a) => a.active && currentPrice <= a.targetPrice).length;
  const details: Array<{ label: string; value: string }> = [
    { label: `ตำแหน่งบนแถบ (${timeframeLabel})`, value: `${summary.positionPct.toFixed(1)}% จากจุดต่ำสุด` },
    {
      label: 'จุดต่ำสุดในช่วง (0%)',
      value: `${formatPrice(summary.low, currency)} (${formatThaiShortDate(summary.lowDate)})`,
    },
    {
      label: 'จุดสูงสุดในช่วง (100%)',
      value: `${formatPrice(summary.high, currency)} (${formatThaiShortDate(summary.highDate)})`,
    },
  ];

  if (triggeredCount > 0) {
    details.push({
      label: 'สถานะเทียบเป้าน้องหมา',
      value: `ชนเป้าแจ้งเตือนแล้ว ${triggeredCount} รายการ`,
    });
  }

  return {
    character: 'cat',
    characterName: 'น้องแมว',
    roleLabel: 'ตัวแทนราคาปัจจุบันของหุ้น',
    ticker,
    statusTitle,
    statusTone,
    primaryLabel: 'ราคาปัจจุบัน',
    primaryValue: priceText,
    description,
    details,
    guideNote: 'น้องแมวแสดงตำแหน่งราคาปัจจุบันบนแถบสีชมพู ฝั่งซ้ายสุด (0%) คือราคาต่ำสุด และฝั่งขวาสุด (100%) คือราคาสูงสุดของช่วงเวลาที่เลือกค่ะ',
  };
}

export function buildDogPopup(params: {
  ticker: string;
  currency: string;
  currentPrice: number;
  alert: AlertRule;
}): KawaiiPopupInfo {
  const { ticker, currency, currentPrice, alert } = params;
  const targetText = formatPrice(alert.targetPrice, currency);
  const currentText = formatPrice(currentPrice, currency);
  const reached = currentPrice <= alert.targetPrice;
  const diffPrice = currentPrice - alert.targetPrice;
  const diffPct = currentPrice > 0 ? (Math.abs(diffPrice) / currentPrice) * 100 : 0;

  const conditionText =
    alert.mode === 'drop_from_high'
      ? `เตือนเมื่อลดจากจุดสูงสุด ${alert.percent}%`
      : `เตือนเมื่อเข้าใกล้จุดต่ำสุด ${alert.percent}%`;

  const statusTitle = !alert.active
    ? 'ปิดการแจ้งเตือนชั่วคราว'
    : reached
    ? 'ถึงเป้าหมายแจ้งเตือนแล้ว!'
    : 'กำลังเฝ้ารอราคาลงมาถึงเป้า';

  const statusTone: KawaiiStatusTone = !alert.active ? 'warn' : reached ? 'good' : 'pink';

  const description = !alert.active
    ? `เป้าน้องหมารายการนี้ถูกปิดการแจ้งเตือนไว้ชั่วคราว ที่ระดับราคา ${targetText} ค่ะ`
    : reached
    ? `เย้! ราคาปัจจุบันของ ${ticker} (${currentText}) ลงมาถึงหรือต่ำกว่าเป้าน้องหมา (${targetText}) เรียบร้อยแล้วค่ะ`
    : `ตอนนี้ราคาปัจจุบัน (${currentText}) ยังสูงกว่าเป้าน้องหมาอยู่ ${formatPrice(diffPrice, currency)} (ต้องย่อตัวลงอีกประมาณ ${diffPct.toFixed(1)}%) จึงจะถึงเป้าค่ะ`;

  const details: Array<{ label: string; value: string }> = [
    { label: 'ราคาปัจจุบัน (น้องแมว)', value: currentText },
    { label: 'เงื่อนไขที่ตั้งไว้', value: conditionText },
    {
      label: 'ระยะห่างจากราคาปัจจุบัน',
      value: reached
        ? `ถึงเป้าแล้ว (${diffPrice === 0 ? 'ตรงเป้าพอดี' : `ต่ำกว่าเป้า ${diffPct.toFixed(1)}%`})`
        : `ต้องย่อลงอีก -${diffPct.toFixed(1)}% (${formatPrice(diffPrice, currency)})`,
    },
  ];

  if (alert.note) {
    details.push({ label: 'โน้ตที่บันทึกไว้', value: alert.note });
  }

  return {
    character: 'dog',
    characterName: 'น้องหมา',
    roleLabel: 'ตัวแทนเป้าราคาแจ้งเตือน LINE',
    ticker,
    statusTitle,
    statusTone,
    primaryLabel: 'ราคาเป้าหมาย',
    primaryValue: targetText,
    description,
    details,
    guideNote: 'น้องหมาจะนั่งเฝ้าจุดราคาเป้าหมายที่คุณตั้งเตือนไว้ เมื่อน้องแมวเดินถอยลงมาชนหรืออยู่ซ้ายกว่าน้องหมา ระบบจะแจ้งเตือนให้รู้ทันทีค่ะ',
  };
}

export const KawaiiStatusPopup: React.FC<KawaiiStatusPopupProps> = ({ info, onClose }) => {
  useEffect(() => {
    if (!info) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [info, onClose]);

  if (!info) return null;

  const tone = TONE_STYLES[info.statusTone];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`สถานะของ${info.characterName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33242A]/35 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl bg-[#FFFCFD] border-2 border-[#F0C2D3] shadow-[0_22px_50px_-14px_rgba(51,36,42,0.28)] p-5 space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างคำอธิบาย"
          className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-[#FDF0F4] border border-[#F0C2D3] hover:border-[#D14B7B] text-[#8F747F] hover:text-[#C73D6E] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Character Portrait + Name & Role */}
        <div className="flex items-center gap-3.5 pr-8">
          <div className="w-16 h-16 rounded-2xl bg-[#FDF0F4] border border-[#F2D8E1] flex items-center justify-center shrink-0">
            {info.character === 'brownBear' && <KawaiiBrownBearMarker size={54} />}
            {info.character === 'whiteBear' && <KawaiiWhiteBearMarker size={54} />}
            {info.character === 'cat' && <KawaiiCatMarker size={56} />}
            {info.character === 'dog' && <KawaiiDogMarker size={54} />}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-base font-bold text-[#33242A] leading-snug">
              {info.characterName}
            </h3>
            <p className="text-xs text-[#6B535D]">{info.roleLabel}</p>
            <p className="text-[11px] font-mono font-semibold text-[#C73D6E]">
              หุ้น {info.ticker}
            </p>
          </div>
        </div>

        {/* Status Highlight Card */}
        <div className={`rounded-2xl border p-3.5 space-y-2 ${tone.surface} ${tone.border}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${tone.dot}`} />
              <span className={`text-xs font-bold ${tone.title}`}>{info.statusTitle}</span>
            </div>
            <span className="font-mono text-sm font-extrabold text-[#33242A] tabular-nums whitespace-nowrap">
              {info.primaryValue}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#4D3841]">{info.description}</p>
        </div>

        {/* Key Details */}
        <div className="divide-y divide-[#F5E2E9] rounded-2xl border border-[#F2D8E1] bg-[#FFFCFD] px-3.5">
          {info.details.map((row) => (
            <div
              key={row.label}
              className="py-2 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-[#8F747F]">{row.label}</span>
              <span className="font-mono font-semibold text-[#33242A] text-right tabular-nums">
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {/* Plain-Language Character Guide */}
        <p className="text-[11px] leading-relaxed text-[#6B535D] bg-[#FDF4F7] rounded-xl px-3 py-2.5 border border-[#F5E2E9]">
          {info.guideNote}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-[#D14B7B] hover:bg-[#BA3B69] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          เข้าใจแล้วค่ะ
        </button>
      </div>
    </div>
  );
};
