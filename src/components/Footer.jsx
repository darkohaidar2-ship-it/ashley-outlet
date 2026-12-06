import React from 'react';
import { MapPin } from 'lucide-react';

export default function Footer({ seasonalTheme = 'christmas_velvet' }) {
  const isVelvet = seasonalTheme === 'christmas_velvet';
  return (
    <footer className={`mt-auto py-5 px-4 sm:px-6 lg:px-8 no-print select-none border-t transition-colors ${
      isVelvet
        ? 'bg-[#0e0103] border-amber-300/20 text-amber-100/70'
        : 'bg-white border-slate-200/70 text-slate-400'
    }`}>
      <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium">
        <div className="flex items-center gap-2">
          <span className={`font-extrabold tracking-tight ${isVelvet ? 'text-amber-300' : 'text-slate-800'}`}>ASHLEY OUTLET</span>
          <span className={isVelvet ? 'text-amber-300/40' : 'text-slate-300'}>•</span>
          <span className={`flex items-center gap-1 ${isVelvet ? 'text-amber-100/80' : 'text-slate-500'}`}>
            <MapPin className={`w-3 h-3 ${isVelvet ? 'text-amber-400' : 'text-blue-600'}`} />
            سلێمانی
          </span>
        </div>

        <div>
          <span>© {new Date().getFullYear()} Ashley Furniture Outlet</span>
        </div>
      </div>
    </footer>
  );
}
