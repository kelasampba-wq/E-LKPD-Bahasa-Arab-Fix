import React from 'react';
import { BookOpen, Pencil, Sparkles, Star } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-14 border-t border-sky-100 bg-gradient-to-b from-white to-sky-50/70 py-10 px-6 no-print">
      <div className="max-w-6xl mx-auto flex flex-col items-center text-center space-y-5">
        <div className="flex items-center gap-3 text-amber-500">
          <Star className="w-4 h-4 fill-amber-300" aria-hidden="true" />
          <BookOpen className="w-5 h-5 text-sky-600" aria-hidden="true" />
          <Pencil className="w-4 h-4 text-rose-500" aria-hidden="true" />
          <Sparkles className="w-4 h-4 text-emerald-500" aria-hidden="true" />
          <Star className="w-4 h-4 fill-amber-300" aria-hidden="true" />
        </div>

        <p className="font-arabic-display text-2xl sm:text-3xl font-bold text-sky-900">
          الْكِتَابُ الإِضَافِيُّ الإِلِكْتُرُونِيُّ
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl pt-2 text-sm text-slate-600">
          <div className="bg-white/90 border border-sky-100 rounded-2xl p-4 shadow-2xs">
            <p className="text-xs font-semibold text-sky-700 mb-1">Author</p>
            <p className="font-semibold text-slate-800">Anisah Firdausi Nuzula</p>
          </div>
          <div className="bg-white/90 border border-sky-100 rounded-2xl p-4 shadow-2xs">
            <p className="text-xs font-semibold text-emerald-700 mb-1">Dosen Pembimbing</p>
            <p className="font-semibold text-slate-800">Prof. Dr. Muflihah, S. Ag., MA</p>
            <p className="font-semibold text-slate-800 mt-0.5">Dr. H. Taufik, S. Ag., M. Pd. I.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
