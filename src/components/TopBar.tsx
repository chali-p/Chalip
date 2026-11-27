import React, { useRef, useState } from 'react';
import { Lock, Unlock, Camera, Radar, Search, Globe, Flag, LogOut } from 'lucide-react';
import type { AppView } from '../types';
import type { MarketTab } from './MarketSelector';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  activeMarketTab: MarketTab;
  marketDrawerOpen: boolean;
  onSelectMarketTab: (tab: MarketTab) => void;
  isAdmin: boolean;
  avatarDataUrl: string | null;
  onOpenUnlock: () => void;
  onOpenSettings: () => void;
  onLockAdmin: () => void;
  onUploadAvatar: (dataUrl: string) => Promise<void>;
}

const DEFAULT_AVATAR = '/src/assets/images/avatar_chali_default_1795736465408.jpg';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'stocks', label: 'วิเคราะห์หุ้น Top 50' },
  { id: 'dashboard', label: 'ภาพรวม' },
  { id: 'manage', label: 'จัดการเรดาร์' },
  { id: 'settings', label: 'ตั้งค่า' },
];

const MARKET_TABS: Array<{ id: MarketTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'search', label: 'ค้นหาหุ้นเอง', Icon: Search },
  { id: 'global', label: 'Top 50 วอลุ่มทั่วโลก', Icon: Globe },
  { id: 'us', label: 'Top 50 วอลุ่มสหรัฐฯ', Icon: Flag },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  activeMarketTab,
  marketDrawerOpen,
  onSelectMarketTab,
  isAdmin,
  avatarDataUrl,
  onOpenUnlock,
  onOpenSettings,
  onLockAdmin,
  onUploadAvatar,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleAvatarClick = () => {
    if (!isAdmin) {
      onOpenUnlock();
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1_800_000) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          setAvatarError(false);
          await onUploadAvatar(reader.result);
        }
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
    e.target.value = '';
  };

  const renderAvatarCircle = (sizeClass = 'w-9 h-9') => (
    <div className={`relative ${sizeClass} rounded-full overflow-hidden border-2 border-[#E7B6C8] bg-[#FFF0F5] shrink-0`}>
      {!avatarError ? (
        <img
          src={avatarDataUrl || DEFAULT_AVATAR}
          alt="Chali Profile"
          referrerPolicy="no-referrer"
          onError={() => setAvatarError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#B53866]">
          C
        </div>
      )}
      {isAdmin && (
        <span className="absolute inset-0 bg-[#36222B]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <Camera className="w-3.5 h-3.5" />
        </span>
      )}
    </div>
  );

  // Public Guest Mode Header: ONLY Chali's circular profile login at the top-left corner (no indicators shown)
  if (!isAdmin) {
    return (
      <header className="sticky top-0 z-30 bg-[#FFEBF3]/90 backdrop-blur-md border-b border-[#F4C4D7]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onOpenUnlock}
            title="เข้าสู่ระบบสำหรับเจ้าของ (Chali Only)"
            className="group flex items-center gap-3 pl-1 pr-3.5 py-1.5 rounded-full hover:bg-[#FFF0F5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B53866]"
          >
            {renderAvatarCircle('w-10 h-10')}
            <div className="text-left">
              <div className="text-sm font-bold text-[#36222B] leading-tight">Chalip</div>
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C6474] group-hover:text-[#B53866]">
                <Lock className="w-3 h-3" />
                <span>เข้าสู่ระบบสำหรับฉัน</span>
              </div>
            </div>
          </button>

          <span className="text-xs font-medium text-[#8C6474] hidden sm:inline">
            LINE ส่วนตัว · Chalip
          </span>
        </div>
      </header>
    );
  }

  const renderMarketTabs = (compact = false) => (
    <div
      className={`inline-flex items-center gap-1 p-1 bg-[#FFF2F6] border border-[#F2DAE3] rounded-xl shrink-0 ${
        compact ? 'overflow-x-auto max-w-full' : ''
      }`}
    >
      {MARKET_TABS.map(({ id, label, Icon }) => {
        const isCurrent = activeView === 'stocks' && activeMarketTab === id;
        const isDrawerHighlight = isCurrent && marketDrawerOpen;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectMarketTab(id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDrawerHighlight
                ? 'bg-[#B53866] text-white shadow-sm ring-2 ring-[#E8A7BE]'
                : isCurrent
                ? 'bg-[#FCE6EE] text-[#B53866] border border-[#EBBCD0]'
                : 'text-[#6F4C5B] hover:text-[#B53866] hover:bg-white/70'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <header className="@container sticky top-0 z-30 bg-[#FFFDFB]/95 backdrop-blur-md border-b border-[#F2DCE4]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 xl:gap-4">
        {/* Top-Left: Chali Profile Picture + Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleAvatarClick}
            title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์ของ Chali"
            className="group flex items-center gap-2 p-0.5 rounded-full hover:bg-[#FFF0F5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B53866]"
          >
            {renderAvatarCircle('w-9 h-9')}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => onChangeView('stocks')}
            className="flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B53866] rounded-lg px-1 py-1"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FCE7F0] via-[#E6F7F2] to-[#E3F1FD] border border-[#ECC8D6] flex items-center justify-center shrink-0 text-[#B53866]">
              <Radar className="w-4 h-4" />
            </div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-[#36222B]">
              {uploading ? 'กำลังอัปโหลด...' : 'Chalip Radar'}
            </span>
          </button>
        </div>

        {/* Center Nav Links */}
        <nav className="hidden @[700px]:flex items-center gap-4 text-[13px] font-medium text-[#6F4C5B] shrink-0">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#B53866] text-[#B53866] font-semibold'
                    : 'border-transparent hover:text-[#B53866]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Market Selector Tabs inline on Wide Header */}
        <div className="hidden @[1120px]:flex items-center shrink-0">
          {renderMarketTabs(false)}
        </div>

        {/* Right: Owner Settings + Lock/Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-[#B53866] text-white hover:bg-[#9E2E58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden @[520px]:inline">โหมดเจ้าของ</span>
          </button>

          <button
            type="button"
            onClick={onLockAdmin}
            title="ล็อคออกจากโหมดส่วนตัวกลับสู่หน้าแรก"
            className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-white border border-[#E5C1CE] text-[#6F4C5B] hover:border-[#B53866] hover:text-[#B53866] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden @[520px]:inline">ล็อคออก</span>
          </button>
        </div>
      </div>

      {/* Sub-Header for Market Selector Tabs & Compact Nav */}
      <div className="flex @[1120px]:hidden flex-col gap-2 px-4 py-2 border-t border-[#F7E8EE] bg-[#FFF9FB]">
        <div className="flex @[700px]:hidden items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-[#B53866] text-white' : 'text-[#6F4C5B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-center @[640px]:justify-start overflow-x-auto">
          {renderMarketTabs(true)}
        </div>
      </div>
    </header>
  );
};
