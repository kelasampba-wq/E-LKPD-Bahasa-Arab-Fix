import React, { useMemo, useState } from 'react';
import { BookMarked, Search, X } from 'lucide-react';
import { DARS_LIST } from '../../data/curriculum';
import { ArabicAudioPlayer } from '../common/ArabicAudioPlayer';
import { VocabIllustration } from '../common/VocabIllustration';

interface DictionaryModalProps {
  open: boolean;
  onClose: () => void;
}

export const DictionaryModal: React.FC<DictionaryModalProps> = ({ open, onClose }) => {
  const [search, setSearch] = useState('');
  const [darsFilter, setDarsFilter] = useState<number>(0);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DARS_LIST.flatMap((d) =>
      d.mufradat.map((m) => ({
        ...m,
        darsId: d.id,
        darsTitle: d.indonesianTheme,
      }))
    ).filter((item) => {
      if (darsFilter !== 0 && item.darsId !== darsFilter) return false;
      if (!q) return true;
      return (
        item.arabic.includes(search.trim()) ||
        item.indonesian.toLowerCase().includes(q) ||
        item.exampleArabic.includes(search.trim())
      );
    });
  }, [search, darsFilter]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white border border-sky-200 rounded-3xl shadow-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden animate-page-enter">
        <div className="px-6 py-4 bg-gradient-to-r from-amber-50 to-sky-50 border-b border-sky-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookMarked className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Kamus Mufradat Sederhana</h2>
              <p className="text-xs text-slate-600">قَامُوسُ الْمُفْرَدَاتِ · Klik ikon audio untuk mendengarkan pelafalan</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup kamus"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kosakata Arab atau artinya (misal: buku, masjid, salat)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-400 outline-none text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 0, label: 'Semua' },
              { id: 1, label: 'Dars 1' },
              { id: 2, label: 'Dars 2' },
              { id: 3, label: 'Dars 3' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDarsFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  darsFilter === tab.id ? 'bg-white text-sky-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Vocabulary Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="border border-sky-100 rounded-2xl p-4 bg-sky-50/30 flex items-start gap-3.5 justify-between"
            >
              <VocabIllustration iconKey={item.iconKey} className="w-12 h-12 shrink-0" />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-700">Dars {item.darsId}</span>
                  <ArabicAudioPlayer text={item.arabic} label="Dengar" compact />
                </div>
                <p className="font-arabic-display text-2xl font-bold text-slate-900 text-right">{item.arabic}</p>
                <p className="text-sm font-semibold text-slate-700">{item.indonesian}</p>
                <p className="font-arabic text-base text-emerald-800 text-right bg-white/80 px-2.5 py-1 rounded-lg border border-emerald-100">
                  {item.exampleArabic}
                </p>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="col-span-full text-center text-sm text-slate-500 py-10">
              Kosakata tidak ditemukan. Coba kata kunci lain.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
