import React from 'react';
import { Bell, X } from 'lucide-react';
import type { LiveNotificationItem } from '../types';

interface LiveNotificationBannerProps {
  notifications: LiveNotificationItem[];
  onDismiss: (id: string) => void;
  onSelectTicker: (ticker: string) => void;
}

export const LiveNotificationBanner: React.FC<LiveNotificationBannerProps> = ({
  notifications,
  onDismiss,
  onSelectTicker,
}) => {
  if (notifications.length === 0) return null;

  return (
    <div className="space-y-2">
      {notifications.map((item) => (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FFF0F5] border border-[#E9B7CA] text-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#B53866] text-white flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-[#36222B] text-xs sm:text-sm">
                {item.title}{' '}
                <span className="font-normal text-[#7A5967]">· {item.timestamp}</span>
              </div>
              <p className="text-xs text-[#5C3D4A] truncate">{item.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTicker(item.ticker)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#E7B6C8] text-xs font-semibold text-[#B53866] hover:bg-[#FFF9FB] cursor-pointer whitespace-nowrap"
            >
              ดูกราฟ {item.ticker}
            </button>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="p-1.5 rounded-lg text-[#8C6474] hover:text-[#36222B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
