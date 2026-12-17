import React from 'react';
import { Delete, Space } from 'lucide-react';

const ARABIC_ROWS = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ', 'ذ'],
  ['أ', 'إ', 'آ', 'َ', 'ُ', 'ِ', 'ْ', 'ّ', 'ً', 'ٌ', 'ٍ', '،', '؟', '.'],
];

interface ArabicKeyboardProps {
  onInsert: (char: string) => void;
  onBackspace: () => void;
}

export const ArabicKeyboard: React.FC<ArabicKeyboardProps> = ({ onInsert, onBackspace }) => {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2 select-none" dir="rtl">
      <div className="flex items-center justify-between text-xs text-slate-500 px-1" dir="ltr">
        <span className="font-medium">Keyboard Bahasa Arab & Harakat (RTL)</span>
        <span>Klik huruf untuk mengetik</span>
      </div>
      <div className="space-y-1.5">
        {ARABIC_ROWS.map((row, idx) => (
          <div key={idx} className="flex flex-wrap justify-center gap-1">
            {row.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onInsert(ch)}
                className="min-w-[2.1rem] h-9 px-2 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 hover:border-sky-300 text-slate-800 font-arabic text-base font-semibold shadow-2xs active:scale-95 transition-transform cursor-pointer"
              >
                {ch}
              </button>
            ))}
          </div>
        ))}
        <div className="flex justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onInsert(' ')}
            className="flex-1 max-w-xs h-9 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Space className="w-4 h-4" />
            <span>Spasi (مسافة)</span>
          </button>
          <button
            type="button"
            onClick={onBackspace}
            className="px-4 h-9 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Delete className="w-4 h-4" />
            <span>Hapus</span>
          </button>
        </div>
      </div>
    </div>
  );
};
