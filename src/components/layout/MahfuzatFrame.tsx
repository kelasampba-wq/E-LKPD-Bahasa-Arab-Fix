import React from 'react';
import { BookOpen, Star } from 'lucide-react';

interface MahfuzatFrameProps {
  arabicText: string;
  meaning: string;
}

export const MahfuzatFrame: React.FC<MahfuzatFrameProps> = ({ arabicText, meaning }) => {
  return (
    <section
      aria-label="Mahfuzat"
      className="mt-10 relative overflow-hidden rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-emerald-50/70 p-6 sm:p-8 shadow-sm"
    >
      {/* Subtle geometric Islamic corner ornaments */}
      <div className="absolute top-3 left-3 text-amber-300 pointer-events-none" aria-hidden="true">
        <Star className="w-6 h-6 fill-amber-200" />
      </div>
      <div className="absolute top-3 right-3 text-amber-300 pointer-events-none" aria-hidden="true">
        <Star className="w-6 h-6 fill-amber-200" />
      </div>

      <div className="max-w-2xl mx-auto text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-amber-800">
          <BookOpen className="w-4 h-4 text-amber-700" aria-hidden="true" />
          <span>مَحْفُوظَاتٌ</span>
          <span aria-hidden="true">·</span>
          <span>Kata Mutiara</span>
        </div>

        <div className="py-3 px-4 rounded-2xl bg-white/85 border border-amber-200/80 shadow-2xs">
          <p className="font-arabic-deco text-3xl sm:text-4xl font-bold text-emerald-900 leading-loose">
            {arabicText}
          </p>
        </div>

        <p className="text-sm sm:text-base font-medium text-slate-700">
          Artinya: <span className="italic">"{meaning}"</span>
        </p>
      </div>
    </section>
  );
};
