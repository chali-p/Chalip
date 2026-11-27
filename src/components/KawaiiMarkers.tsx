import React, { useId } from 'react';

interface KawaiiMarkerProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * น้องหมีโมจิสีน้ำตาล (สไตล์นุ่มนิ่มแบ๊วๆ ไม่มีวงกลมด้านหลัง)
 */
export const KawaiiBrownBearMarker: React.FC<KawaiiMarkerProps> = ({
  size = 46,
  className = '',
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none drop-shadow-[0_4px_7px_rgba(92,54,32,0.3)] ${className}`}
      aria-hidden={!title}
    >
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`bbFace-${uid}`} cx="42%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#D79E78" />
          <stop offset="65%" stopColor="#BF7F58" />
          <stop offset="100%" stopColor="#A66742" />
        </radialGradient>
        <linearGradient id={`bbEar-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CC9069" />
          <stop offset="100%" stopColor="#A66742" />
        </linearGradient>
      </defs>

      {/* Cute Round Ears */}
      <circle cx="13" cy="14" r="7.5" fill={`url(#bbEar-${uid})`} stroke="#633A24" strokeWidth="1.9" />
      <circle cx="43" cy="14" r="7.5" fill={`url(#bbEar-${uid})`} stroke="#633A24" strokeWidth="1.9" />
      <circle cx="13.4" cy="14.4" r="3.9" fill="#FDE2CE" />
      <circle cx="42.6" cy="14.4" r="3.9" fill="#FDE2CE" />

      {/* Squishy Mochi Head (wide cheeks) */}
      <path
        d="M8.5 29.5 C8.5 17.5 16.5 12 28 12 C39.5 12 47.5 17.5 47.5 29.5 C47.5 39.2 40.2 44.5 28 44.5 C15.8 44.5 8.5 39.2 8.5 29.5 Z"
        fill={`url(#bbFace-${uid})`}
        stroke="#633A24"
        strokeWidth="1.9"
      />

      {/* Soft Forehead Plush Highlight */}
      <ellipse cx="22.5" cy="18.2" rx="6.5" ry="2.6" fill="#F6D5BE" opacity="0.32" transform="rotate(-12 22.5 18.2)" />

      {/* Low-set Cream Muzzle */}
      <ellipse cx="28" cy="33.8" rx="7.6" ry="5.5" fill="#FFF4E8" />

      {/* Rosy Blush Cheeks */}
      <ellipse cx="15.2" cy="33.2" rx="4.0" ry="2.2" fill="#FDA4AF" opacity="0.9" />
      <ellipse cx="40.8" cy="33.2" rx="4.0" ry="2.2" fill="#FDA4AF" opacity="0.9" />

      {/* Low-set Glossy Kawaii Eyes */}
      <circle cx="19.0" cy="28.8" r="2.95" fill="#3B2114" />
      <circle cx="37.0" cy="28.8" r="2.95" fill="#3B2114" />
      <circle cx="18.0" cy="27.6" r="1.25" fill="#FFFFFF" />
      <circle cx="36.0" cy="27.6" r="1.25" fill="#FFFFFF" />
      <circle cx="19.9" cy="29.8" r="0.6" fill="#FFFFFF" />
      <circle cx="37.9" cy="29.8" r="0.6" fill="#FFFFFF" />

      {/* Cute Button Nose & :3 Smile */}
      <ellipse cx="28" cy="31.5" rx="2.3" ry="1.55" fill="#4E2D1C" />
      <ellipse cx="27.3" cy="30.9" rx="0.7" ry="0.38" fill="#FFFFFF" opacity="0.6" />
      <path
        d="M24.8 34.4 Q26.4 36.4 28 34.2 Q29.6 36.4 31.2 34.4"
        stroke="#4E2D1C"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Tiny Cute Paws Peeking at Bottom */}
      <ellipse cx="16.5" cy="44.2" rx="4.5" ry="3.2" fill="#C98D67" stroke="#633A24" strokeWidth="1.7" />
      <ellipse cx="39.5" cy="44.2" rx="4.5" ry="3.2" fill="#C98D67" stroke="#633A24" strokeWidth="1.7" />
      <ellipse cx="16.5" cy="44.4" rx="2.0" ry="1.3" fill="#FDE2CE" />
      <ellipse cx="39.5" cy="44.4" rx="2.0" ry="1.3" fill="#FDE2CE" />
    </svg>
  );
};

/**
 * น้องหมีขาวโมจิ (สไตล์นุ่มนิ่มมีโบว์ชมพู ไม่มีวงกลมด้านหลัง)
 */
export const KawaiiWhiteBearMarker: React.FC<KawaiiMarkerProps> = ({
  size = 44,
  className = '',
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none drop-shadow-[0_4px_7px_rgba(140,68,98,0.26)] ${className}`}
      aria-hidden={!title}
    >
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`wbFace-${uid}`} cx="45%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#FFF7FA" />
          <stop offset="100%" stopColor="#FCE7F3" />
        </radialGradient>
      </defs>

      {/* Cute Round White Ears */}
      <circle cx="13" cy="14" r="7.5" fill="#FFFFFF" stroke="#6D4456" strokeWidth="1.9" />
      <circle cx="43" cy="14" r="7.5" fill="#FFFFFF" stroke="#6D4456" strokeWidth="1.9" />
      <circle cx="13.4" cy="14.4" r="3.9" fill="#FBCFE8" />
      <circle cx="42.6" cy="14.4" r="3.9" fill="#FBCFE8" />

      {/* Squishy White Mochi Head */}
      <path
        d="M8.5 29.5 C8.5 17.5 16.5 12 28 12 C39.5 12 47.5 17.5 47.5 29.5 C47.5 39.2 40.2 44.5 28 44.5 C15.8 44.5 8.5 39.2 8.5 29.5 Z"
        fill={`url(#wbFace-${uid})`}
        stroke="#6D4456"
        strokeWidth="1.9"
      />

      {/* Tiny Pastel Pink Ribbon on Right Ear */}
      <path d="M37.5 9.5 L42.5 7.2 L41.2 12.2 Z" fill="#F472B6" stroke="#83335A" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M47.5 9.5 L42.5 7.2 L43.8 12.2 Z" fill="#F472B6" stroke="#83335A" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="42.5" cy="9.6" r="1.7" fill="#FB7185" />

      {/* Soft Pinkish Muzzle */}
      <ellipse cx="28" cy="33.8" rx="7.2" ry="5.1" fill="#FFF0F6" />

      {/* Rosy Sakura Blush Cheeks */}
      <ellipse cx="15.2" cy="33.2" rx="4.0" ry="2.2" fill="#FDA4AF" opacity="0.95" />
      <ellipse cx="40.8" cy="33.2" rx="4.0" ry="2.2" fill="#FDA4AF" opacity="0.95" />

      {/* Low-set Big Sparkly Eyes */}
      <circle cx="19.0" cy="28.8" r="2.95" fill="#3B222D" />
      <circle cx="37.0" cy="28.8" r="2.95" fill="#3B222D" />
      <circle cx="18.0" cy="27.6" r="1.25" fill="#FFFFFF" />
      <circle cx="36.0" cy="27.6" r="1.25" fill="#FFFFFF" />
      <circle cx="19.9" cy="29.8" r="0.6" fill="#FFFFFF" />
      <circle cx="37.9" cy="29.8" r="0.6" fill="#FFFFFF" />

      {/* Cute Pink Heart Nose & :3 Smile */}
      <ellipse cx="28" cy="31.5" rx="2.1" ry="1.45" fill="#C94173" />
      <ellipse cx="27.3" cy="30.9" rx="0.65" ry="0.35" fill="#FFFFFF" opacity="0.7" />
      <path
        d="M24.8 34.4 Q26.4 36.4 28 34.2 Q29.6 36.4 31.2 34.4"
        stroke="#6D4456"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Tiny White Paws Peeking at Bottom */}
      <ellipse cx="16.5" cy="44.2" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#6D4456" strokeWidth="1.7" />
      <ellipse cx="39.5" cy="44.2" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#6D4456" strokeWidth="1.7" />
      <ellipse cx="16.5" cy="44.4" rx="2.0" ry="1.3" fill="#FBCFE8" />
      <ellipse cx="39.5" cy="44.4" rx="2.0" ry="1.3" fill="#FBCFE8" />
    </svg>
  );
};

/**
 * น้องแมวโมจิแบ๊วๆ (ตัวใหญ่ นุ่มนิ่ม ไม่มีวงกลมด้านหลัง)
 */
export const KawaiiCatMarker: React.FC<KawaiiMarkerProps> = ({
  size = 48,
  className = '',
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none drop-shadow-[0_4px_7px_rgba(181,56,102,0.3)] ${className}`}
      aria-hidden={!title}
    >
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`catFace-${uid}`} cx="45%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#FFF8FA" />
          <stop offset="100%" stopColor="#FFE4EE" />
        </radialGradient>
      </defs>

      {/* Cute Soft Pointed Kitty Ears */}
      <path
        d="M11 24 L9.2 7.8 Q9.0 5.0 11.8 6.4 L22.2 13.8 Z"
        fill="#FFFFFF"
        stroke="#63364B"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M45 24 L46.8 7.8 Q47.0 5.0 44.2 6.4 L33.8 13.8 Z"
        fill="#FFFFFF"
        stroke="#63364B"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M13.2 20 L12.2 10.2 L19.4 15.0 Z" fill="#F9A8D4" />
      <path d="M42.8 20 L43.8 10.2 L36.6 15.0 Z" fill="#F9A8D4" />

      {/* Squishy Wide Mochi Kitty Head */}
      <path
        d="M8.5 29.8 C8.5 18.2 16.5 13 28 13 C39.5 13 47.5 18.2 47.5 29.8 C47.5 39.4 40.2 44.5 28 44.5 C15.8 44.5 8.5 39.4 8.5 29.8 Z"
        fill={`url(#catFace-${uid})`}
        stroke="#63364B"
        strokeWidth="1.9"
      />

      {/* Tiny Pastel Forehead Stripes */}
      <path d="M25.2 15.2 V18.2 M28 14.5 V19.0 M30.8 15.2 V18.2" stroke="#F472B6" strokeWidth="1.7" strokeLinecap="round" />

      {/* Rosy Blush Cheeks */}
      <ellipse cx="14.8" cy="33.2" rx="4.1" ry="2.3" fill="#FDA4AF" opacity="0.95" />
      <ellipse cx="41.2" cy="33.2" rx="4.1" ry="2.3" fill="#FDA4AF" opacity="0.95" />

      {/* Huge Starry Low-set Kitty Eyes */}
      <circle cx="19.0" cy="28.6" r="3.1" fill="#36222B" />
      <circle cx="37.0" cy="28.6" r="3.1" fill="#36222B" />
      <circle cx="17.9" cy="27.3" r="1.3" fill="#FFFFFF" />
      <circle cx="35.9" cy="27.3" r="1.3" fill="#FFFFFF" />
      <circle cx="20.0" cy="29.7" r="0.65" fill="#FFFFFF" />
      <circle cx="38.0" cy="29.7" r="0.65" fill="#FFFFFF" />

      {/* Tiny Pink Heart Nose & :3 Smile */}
      <ellipse cx="28" cy="31.5" rx="1.8" ry="1.2" fill="#F43F5E" />
      <path
        d="M24.6 34.2 Q26.3 36.2 28 34.0 Q29.7 36.2 31.4 34.2"
        stroke="#63364B"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Delicate Whiskers */}
      <path d="M3.2 28.4 L9.2 29.4 M3.0 32.2 L9.2 31.8" stroke="#A66D85" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M52.8 28.4 L46.8 29.4 M53.0 32.2 L46.8 31.8" stroke="#A66D85" strokeWidth="1.5" strokeLinecap="round" />

      {/* Cute Kitty Paws + Pink Collar Bell */}
      <ellipse cx="16.8" cy="44.2" rx="4.4" ry="3.1" fill="#FFFFFF" stroke="#63364B" strokeWidth="1.7" />
      <ellipse cx="39.2" cy="44.2" rx="4.4" ry="3.1" fill="#FFFFFF" stroke="#63364B" strokeWidth="1.7" />
      <circle cx="28" cy="44.2" r="2.7" fill="#FBBF24" stroke="#63364B" strokeWidth="1.4" />
    </svg>
  );
};

/**
 * น้องหมาปอม/ชิบะโมจิแบ๊วๆ (ตัวใหญ่ นุ่มนิ่ม ไม่มีวงกลมด้านหลัง)
 */
export const KawaiiDogMarker: React.FC<KawaiiMarkerProps> = ({
  size = 44,
  className = '',
  title,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none drop-shadow-[0_4px_7px_rgba(146,85,28,0.28)] ${className}`}
      aria-hidden={!title}
    >
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`dogFace-${uid}`} cx="45%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="70%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#FCD34D" />
        </radialGradient>
        <linearGradient id={`dogEar-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Fluffy Floppy Golden Puppy Ears */}
      <path
        d="M12 16.5 C4.0 18.2 3.2 30.8 9.2 32.8 C12.4 33.8 14.2 28.5 13.8 21.8 Z"
        fill={`url(#dogEar-${uid})`}
        stroke="#613B1E"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M44 16.5 C52.0 18.2 52.8 30.8 46.8 32.8 C43.6 33.8 41.8 28.5 42.2 21.8 Z"
        fill={`url(#dogEar-${uid})`}
        stroke="#613B1E"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      {/* Squishy Fluffy Puppy Head */}
      <path
        d="M9.0 29.0 C9.0 17.2 16.8 12.0 28 12.0 C39.2 12.0 47.0 17.2 47.0 29.0 C47.0 39.0 39.8 44.5 28 44.5 C16.2 44.5 9.0 39.0 9.0 29.0 Z"
        fill={`url(#dogFace-${uid})`}
        stroke="#613B1E"
        strokeWidth="1.9"
      />

      {/* Cream Shiba/Pomeranian Cheek Mask */}
      <path
        d="M10.8 31.2 C10.8 25.0 17.5 26.2 21.2 28.6 C24.2 30.5 31.8 30.5 34.8 28.6 C38.5 26.2 45.2 25.0 45.2 31.2 C45.2 39.0 38.2 43.6 28 43.6 C17.8 43.6 10.8 39.0 10.8 31.2 Z"
        fill="#FFFDF5"
      />

      {/* Cute Cream Eyebrow Dots */}
      <ellipse cx="19.0" cy="21.2" rx="2.7" ry="1.5" fill="#FFFDF5" />
      <ellipse cx="37.0" cy="21.2" rx="2.7" ry="1.5" fill="#FFFDF5" />

      {/* Rosy Blush Cheeks */}
      <ellipse cx="15.2" cy="33.4" rx="3.8" ry="2.1" fill="#FDA4AF" opacity="0.94" />
      <ellipse cx="40.8" cy="33.4" rx="3.8" ry="2.1" fill="#FDA4AF" opacity="0.94" />

      {/* Low-set Big Sparkly Puppy Eyes */}
      <circle cx="19.2" cy="28.4" r="3.0" fill="#3B2314" />
      <circle cx="36.8" cy="28.4" r="3.0" fill="#3B2314" />
      <circle cx="18.2" cy="27.2" r="1.25" fill="#FFFFFF" />
      <circle cx="35.8" cy="27.2" r="1.25" fill="#FFFFFF" />
      <circle cx="20.1" cy="29.4" r="0.6" fill="#FFFFFF" />
      <circle cx="37.7" cy="29.4" r="0.6" fill="#FFFFFF" />

      {/* Shiny Puppy Nose & Happy Pink Tongue */}
      <ellipse cx="28" cy="31.2" rx="2.4" ry="1.6" fill="#4A2E1B" />
      <ellipse cx="27.3" cy="30.6" rx="0.7" ry="0.4" fill="#FFFFFF" opacity="0.6" />
      <path d="M26.0 35.0 Q28 39.2 30.0 35.0 Z" fill="#FB7185" />
      <path
        d="M24.4 33.8 Q26.2 36.0 28 33.6 Q29.8 36.0 31.6 33.8"
        stroke="#613B1E"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Tiny Cute Puppy Paws */}
      <ellipse cx="16.8" cy="44.2" rx="4.4" ry="3.1" fill="#FFFDF5" stroke="#613B1E" strokeWidth="1.7" />
      <ellipse cx="39.2" cy="44.2" rx="4.4" ry="3.1" fill="#FFFDF5" stroke="#613B1E" strokeWidth="1.7" />
    </svg>
  );
};
