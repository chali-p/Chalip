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
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FDEAF1] border border-[#F0C2D3] text-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#D14B7B] text-white flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-[#33242A] text-xs sm:text-sm">
                {item.title}{' '}
                <span className="font-normal text-[#6B535D]">· {item.timestamp}</span>
              </div>
              <p className="text-xs text-[#6B535D] truncate">{item.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTicker(item.ticker)}
              className="px-3 py-1.5 rounded-lg bg-[#FFFCFD] border border-[#F0C2D3] text-xs font-semibold text-[#C73D6E] hover:bg-[#FAD9E5] cursor-pointer whitespace-nowrap"
            >
              ดูกราฟ {item.ticker}
            </button>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="p-1.5 rounded-lg text-[#8F747F] hover:text-[#33242A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
