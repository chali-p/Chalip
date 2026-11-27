import React from 'react';
import { Building2, Users, Sparkles } from 'lucide-react';
import type { StockSeriesData } from '../types';

interface CompanyProfileCardProps {
  stock: StockSeriesData;
}

export const CompanyProfileCard: React.FC<CompanyProfileCardProps> = ({ stock }) => {
  return (
    <section className="bg-white border border-[#F2DAE3] rounded-2xl shadow-[0_8px_28px_-12px_rgba(181,56,102,0.10)] p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#F6E6EC]">
        <div>
          <h2 className="text-lg font-bold text-[#36222B]">
            สรุปข้อมูลบริษัท {stock.name} ({stock.ticker})
          </h2>
          <p className="text-sm text-[#7A5967] mt-0.5">
            สรุปเข้าใจง่าย 3 ประเด็นสำคัญสำหรับประกอบการตัดสินใจ
          </p>
        </div>
        <span className="text-xs font-medium text-[#8C6474]">
          ตลาด {stock.market} · สกุลเงิน {stock.currency}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B53866]">
            <Building2 className="w-4 h-4 shrink-0" />
            <h3>ธุรกิจหลัก</h3>
          </div>
          <p className="text-sm leading-relaxed text-[#4C323E]">{stock.profile.business}</p>
        </div>

        <div className="space-y-2 md:border-l md:border-[#F6E6EC] md:pl-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B53866]">
            <Users className="w-4 h-4 shrink-0" />
            <h3>ผู้ก่อตั้งและผู้บริหาร (Founder &amp; CEO)</h3>
          </div>
          <p className="text-sm leading-relaxed text-[#4C323E]">{stock.profile.leadership}</p>
        </div>

        <div className="space-y-2 md:border-l md:border-[#F6E6EC] md:pl-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B53866]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <h3>จุดเด่นและความได้เปรียบ</h3>
          </div>
          <p className="text-sm leading-relaxed text-[#4C323E]">{stock.profile.strength}</p>
        </div>
      </div>
    </section>
  );
};
