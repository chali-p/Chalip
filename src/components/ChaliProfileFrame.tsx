import React from 'react';

export const CHALI_PROFILE_IMAGE =
  '/assets/aistudio/786854466_2391093711419985_8787329267932650479_n_3cb17679.jpg';

type FrameSize = 'topbar' | 'modal' | 'hero' | 'facebook';

interface ChaliProfileFrameProps {
  size?: FrameSize;
  className?: string;
}

const SIZE_CLASSES: Record<FrameSize, string> = {
  topbar: 'w-[58px] h-[76px] sm:w-[66px] sm:h-[86px]',
  modal: 'w-[76px] h-[99px]',
  hero: 'w-[108px] h-[140px] sm:w-[124px] sm:h-[161px]',
  facebook: 'w-[130px] h-[169px] sm:w-[156px] sm:h-[203px] lg:w-[172px] lg:h-[224px]',
};

const HEART_PATH =
  'M 0 6.2 C -1.2 5.1 -7.2 1.1 -7.2 -2.5 C -7.2 -5.0 -5.2 -6.8 -2.9 -6.8 C -1.3 -6.8 -0.3 -5.9 0 -4.8 C 0.3 -5.9 1.3 -6.8 2.9 -6.8 C 5.2 -6.8 7.2 -5.0 7.2 -2.5 C 7.2 1.1 1.2 5.1 0 6.2 Z';

interface HeartSpec {
  x: number;
  y: number;
  scale: number;
  rotate?: number;
  fill: string;
  highlight?: boolean;
}

const PERIMETER_HEARTS: HeartSpec[] = [
  // Top edge & corners
  { x: 13, y: 14, scale: 0.9, rotate: -18, fill: '#F05D93', highlight: true },
  { x: 36.5, y: 8.5, scale: 0.58, rotate: -6, fill: '#FF99BF' },
  { x: 60, y: 7.5, scale: 0.98, rotate: 0, fill: '#E34B82', highlight: true },
  { x: 83.5, y: 8.5, scale: 0.58, rotate: 6, fill: '#FF99BF' },
  { x: 107, y: 14, scale: 0.9, rotate: 18, fill: '#F05D93', highlight: true },

  // Left edge
  { x: 7.5, y: 46, scale: 0.58, rotate: -12, fill: '#FF99BF' },
  { x: 6.5, y: 78, scale: 0.85, rotate: -6, fill: '#F472A3', highlight: true },
  { x: 7.5, y: 110, scale: 0.58, rotate: 12, fill: '#FF99BF' },

  // Right edge
  { x: 112.5, y: 46, scale: 0.58, rotate: 12, fill: '#FF99BF' },
  { x: 113.5, y: 78, scale: 0.85, rotate: 6, fill: '#F472A3', highlight: true },
  { x: 112.5, y: 110, scale: 0.58, rotate: -12, fill: '#FF99BF' },

  // Bottom edge & corners
  { x: 13, y: 142, scale: 0.9, rotate: 16, fill: '#F05D93', highlight: true },
  { x: 36.5, y: 147.5, scale: 0.58, rotate: 6, fill: '#FF99BF' },
  { x: 60, y: 148.5, scale: 0.95, rotate: 0, fill: '#E34B82', highlight: true },
  { x: 83.5, y: 147.5, scale: 0.58, rotate: -6, fill: '#FF99BF' },
  { x: 107, y: 142, scale: 0.9, rotate: -16, fill: '#F05D93', highlight: true },
];

export const ChaliProfileFrame: React.FC<ChaliProfileFrameProps> = ({
  size = 'topbar',
  className = '',
}) => {
  return (
    <div
      className={`relative shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Cute Pink Vertical Portrait Frame Backdrop */}
      <div
        className={`absolute inset-[7.5%] rounded-[16px] bg-gradient-to-b from-[#FFDCE9] via-[#F9BDD4] to-[#F3A1C0] border border-[#EC86AC] ${
          size === 'facebook'
            ? 'p-[6px] ring-4 ring-[#FDF4F7] shadow-[0_14px_28px_-10px_rgba(209,75,123,0.45)]'
            : 'p-[4px] shadow-[0_6px_16px_-6px_rgba(209,75,123,0.45)]'
        }`}
      >
        <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#FFFCFD] border border-[#FFFCFD]">
          <img
            src={CHALI_PROFILE_IMAGE}
            alt="รูปโปรไฟล์ของ Chali"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover object-center"
          />
        </div>
      </div>

      {/* Surrounding Pink Hearts Ring */}
      <svg
        viewBox="0 0 120 156"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        {/* Subtle inner lace highlight border */}
        <rect
          x="10.5"
          y="12.5"
          width="99"
          height="131"
          rx="13"
          fill="none"
          stroke="#FFF7FA"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity="0.85"
        />

        {PERIMETER_HEARTS.map((h, idx) => (
          <g
            key={idx}
            transform={`translate(${h.x} ${h.y}) rotate(${h.rotate ?? 0}) scale(${h.scale})`}
          >
            <path
              d={HEART_PATH}
              fill={h.fill}
              stroke="#FFFCFD"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {h.highlight && (
              <circle cx="-2.6" cy="-3" r="1.15" fill="#FFFFFF" opacity="0.72" />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};
