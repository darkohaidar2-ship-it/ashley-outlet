import React from 'react';
import { MapPin } from 'lucide-react';
import AshleyOfficialSeal from './AshleyOfficialSeal';

export default function Footer({ seasonalTheme = 'christmas_velvet' }) {
  const isVelvet = seasonalTheme === 'christmas_velvet';
  const isFrost = seasonalTheme === 'christmas_frost';
  return (
    <footer className={`mt-auto py-5 px-4 sm:px-6 lg:px-8 no-print select-none border-t transition-colors ${
      isVelvet
        ? 'bg-[#0e0103] border-amber-300/20 text-amber-100/70'
        : isFrost
          ? 'bg-sky-50 border-sky-200 text-slate-600'
          : 'bg-white border-slate-200/70 text-slate-400'
    }`}>
      <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium">
        <div className="flex items-center gap-3">
          <AshleyOfficialSeal variant={isVelvet ? 'velvet' : isFrost ? 'frost' : 'classic'} size="sm" showLabel={true} />
          <span className={`hidden sm:inline ${isVelvet ? 'text-amber-300/40' : 'text-slate-300'}`}>•</span>
          <span className={`hidden sm:flex items-center gap-1 ${isVelvet ? 'text-amber-100/80' : 'text-slate-500'}`}>
            <MapPin className={`w-3 h-3 ${isVelvet ? 'text-amber-400' : 'text-blue-600'}`} />
            سلێمانی
          </span>
        </div>

        <div className="text-center sm:text-end">
          <span className={isVelvet ? 'text-amber-200/80' : ''}>© {new Date().getFullYear()} Ashley Furniture Outlet • DK97 Signature Edition</span>
        </div>
      </div>
    </footer>
  );
}
