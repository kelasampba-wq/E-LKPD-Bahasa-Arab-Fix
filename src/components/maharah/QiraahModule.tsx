import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { DarsInfo, DarsLevelContent } from '../../types/elkpd';
import { ArabicAudioPlayer } from '../common/ArabicAudioPlayer';

interface QiraahModuleProps {
  dars: DarsInfo;
  content: DarsLevelContent;
  mode: 'learn' | 'evaluate';
  alreadySubmitted: boolean;
  submittedScore?: number;
  draftAnswers: Record<string, string>;
  onSaveDraft: (draft: Record<string, string>) => void;
  onCompletePractice: () => void;
  onSubmitEvaluation: (score: number, answers: string[]) => Promise<void>;
}

export const QiraahModule: React.FC<QiraahModuleProps> = ({
  dars,
  content,
  mode,
  alreadySubmitted,
  submittedScore,
  draftAnswers,
  onSaveDraft,
  onCompletePractice,
  onSubmitEvaluation,
}) => {
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [activeLowQuestionId, setActiveLowQuestionId] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState('');

  const answers = mode === 'learn' ? practiceAnswers : draftAnswers;

  const lowPairs = mode === 'learn' ? content.qiraah.lowPairs || [] : content.qiraah.lowEvalPairs || [];
  const middleStatements =
    mode === 'learn' ? content.qiraah.middleStatements || [] : content.qiraah.middleEvalStatements || [];
  const highQuestions =
    mode === 'learn' ? content.qiraah.highQuestions || [] : content.qiraah.highEvalQuestions || [];

  const shuffledLowAnswers = useMemo(() => {
    const arr = [...lowPairs];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [lowPairs]);

  const totalQuestions =
    content.level === 'low'
      ? lowPairs.length
      : content.level === 'middle'
      ? middleStatements.length
      : highQuestions.length;

  const setAnswer = (key: string, val: string) => {
    if (mode === 'evaluate' && alreadySubmitted) return;
    if (mode === 'learn') {
      const next = { ...practiceAnswers, [key]: val };
      setPracticeAnswers(next);
      if (Object.keys(next).length >= totalQuestions) {
        onCompletePractice();
      }
    } else {
      onSaveDraft({ ...draftAnswers, [key]: val });
    }
  };

  const answeredCount =
    content.level === 'low'
      ? lowPairs.filter((p) => Boolean(answers[p.id])).length
      : content.level === 'middle'
      ? middleStatements.filter((s) => Boolean(answers[s.id])).length
      : highQuestions.filter((q) => Boolean(answers[q.id]?.trim())).length;

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      let correctCount = 0;
      let recorded: string[] = [];

      if (content.level === 'low') {
        recorded = lowPairs.map((p) => {
          const chosen = draftAnswers[p.id] || '';
          if (chosen === p.answerArabic) correctCount += 1;
          return chosen;
        });
      } else if (content.level === 'middle') {
        recorded = middleStatements.map((s) => {
          const chosen = draftAnswers[s.id] || '';
          if ((chosen === 'true') === s.isTrue) correctCount += 1;
          return chosen;
        });
      } else {
        recorded = highQuestions.map((q) => {
          const ans = (draftAnswers[q.id] || '').trim();
          if (q.type === 'mcq') {
            if (ans === q.correctOptionId) correctCount += 1;
          } else {
            const keywords = q.keywordsArabic || [];
            const matched = keywords.some((kw) => ans.includes(kw));
            if (matched || ans.length >= 12) correctCount += 1;
          }
          return ans;
        });
      }

      const score = correctCount * 20; // 5 soal x 20 = 100
      await onSubmitEvaluation(score, recorded);
      setShowConfirmModal(false);
      setSubmitNotice(`Evaluasi Qiraah berhasil dikumpulkan! Nilaimu: ${score}/100`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Reading Material Passage */}
      <section className="bg-white border border-emerald-200 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-arabic-display text-2xl font-bold text-emerald-800">{content.qiraah.titleArabic}</p>
            <h2 className="text-base font-extrabold text-slate-900">
              Teks Qiraah — Level {content.level.toUpperCase()}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <ArabicAudioPlayer text={content.qiraah.textArabic} label="Dengarkan Teks" compact />
            {mode === 'learn' && (
              <button
                type="button"
                onClick={() => {
                  setPracticeAnswers({});
                  setCurrentIdx(0);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulangi</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4">
            <img
              src={dars.image}
              alt={dars.indonesianTheme}
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover rounded-2xl border border-emerald-100"
            />
          </div>
          <div className="lg:col-span-8 rounded-2xl bg-emerald-50/50 border border-emerald-100 p-5">
            <p className="font-arabic text-xl sm:text-2xl text-slate-900 leading-[2.2] text-right">
              {content.qiraah.textArabic}
            </p>
          </div>
        </div>

        {/* Key Mufradat */}
        <div className="pt-2">
          <p className="text-xs font-bold text-slate-600 mb-2">Mufradat Penting:</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {content.qiraah.keyVocab.map((kv, i) => (
              <div key={i} className="rounded-xl border border-emerald-100 bg-white p-2.5 text-center space-y-0.5">
                <p className="font-arabic text-lg font-bold text-emerald-900">{kv.arabic}</p>
                <p className="text-xs text-slate-600">{kv.indonesian}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiated Practice / Evaluation Section */}
      <section className="bg-white border border-emerald-200 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {mode === 'learn' ? 'Latihan Qiraah (5 Soal)' : 'Evaluasi Qiraah (5 Soal × 20 Poin)'}
            </h3>
            <p className="text-xs text-slate-600">
              {content.level === 'low'
                ? 'Pasangkan setiap pertanyaan (kanan) dengan jawaban yang tepat (kiri).'
                : content.level === 'middle'
                ? 'Tentukan apakah pernyataan berikut Benar (صَحِيح) atau Salah (خَطَأ) berdasarkan teks.'
                : 'Jawablah soal pilihan ganda dan pertanyaan pemahaman teks secara rinci.'}
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-800 tabular-nums">
            Terjawab {answeredCount}/{totalQuestions}
          </span>
        </div>

        {alreadySubmitted && mode === 'evaluate' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-bold">
              Evaluasi Qiraah sudah dikumpulkan. Nilai akhir: <span className="tabular-nums">{submittedScore}</span>/100
            </span>
          </div>
        )}

        {submitNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900">
            {submitNotice}
          </div>
        )}

        {/* LOW: 5 Matching Pairs */}
        {content.level === 'low' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Questions Column */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-500">1. Klik Pertanyaan:</p>
                {lowPairs.map((pair, idx) => {
                  const chosenAns = answers[pair.id];
                  const isCorrect = chosenAns === pair.answerArabic;
                  const isSelected = activeLowQuestionId === pair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      disabled={mode === 'evaluate' && alreadySubmitted}
                      onClick={() => setActiveLowQuestionId(pair.id)}
                      className={`w-full p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50'
                          : chosenAns
                          ? 'border-emerald-300 bg-emerald-50/50'
                          : 'border-slate-200 bg-white hover:border-sky-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500 tabular-nums">#{idx + 1}</span>
                        <span className="font-arabic text-lg font-bold text-slate-900">{pair.questionArabic}</span>
                      </div>
                      {chosenAns && (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                          {mode === 'learn' ? (
                            <span className={`font-bold ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isCorrect ? 'Cocok!' : 'Belum tepat'}
                            </span>
                          ) : (
                            <span className="text-sky-700 font-semibold">Dipasangkan:</span>
                          )}
                          <span className="font-arabic text-base font-semibold text-emerald-900">{chosenAns}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Answers Column */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-500">
                  2. {activeLowQuestionId ? 'Pilih Jawaban untuk Pertanyaan Terpilih:' : 'Klik pertanyaan di sebelah kiri dahulu'}
                </p>
                {shuffledLowAnswers.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!activeLowQuestionId || (mode === 'evaluate' && alreadySubmitted)}
                    onClick={() => {
                      if (activeLowQuestionId) {
                        setAnswer(activeLowQuestionId, opt.answerArabic);
                        setActiveLowQuestionId(null);
                      }
                    }}
                    className="w-full p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-100/60 text-right font-arabic text-lg font-bold text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {opt.answerArabic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MIDDLE: 5 True / False */}
        {content.level === 'middle' && (
          <div className="space-y-4">
            {middleStatements.map((stmt, idx) => {
              const chosen = answers[stmt.id];
              const isCorrect = chosen && (chosen === 'true') === stmt.isTrue;
              return (
                <div key={stmt.id} className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold text-slate-500 tabular-nums mt-1">Soal {idx + 1}</span>
                    <p className="font-arabic text-xl font-bold text-slate-900 text-right flex-1">
                      {stmt.statementArabic}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {[
                      { val: 'true', ar: 'صَحِيحٌ', idLabel: 'Benar' },
                      { val: 'false', ar: 'خَطَأٌ', idLabel: 'Salah' },
                    ].map((btn) => (
                      <button
                        key={btn.val}
                        type="button"
                        disabled={mode === 'evaluate' && alreadySubmitted}
                        onClick={() => setAnswer(stmt.id, btn.val)}
                        className={`flex-1 py-2.5 px-4 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                          chosen === btn.val
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                        }`}
                      >
                        <span className="font-arabic text-base mr-2">{btn.ar}</span>
                        <span>({btn.idLabel})</span>
                      </button>
                    ))}
                  </div>

                  {mode === 'learn' && chosen && (
                    <div
                      className={`text-xs font-medium p-2.5 rounded-xl flex items-center gap-2 ${
                        isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
                      <span>{stmt.explanationIndonesian}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* HIGH: 5 Mixed MCQ + Comprehension with Pagination */}
        {content.level === 'high' && highQuestions[currentIdx] && (
          <div className="space-y-4">
            {(() => {
              const q = highQuestions[currentIdx];
              const ans = answers[q.id] || '';
              return (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 tabular-nums">
                      Soal {currentIdx + 1} dari {highQuestions.length} ·{' '}
                      {q.type === 'mcq' ? 'Pilihan Ganda' : 'Pertanyaan Pemahaman'}
                    </span>
                  </div>

                  <p className="font-arabic-display text-xl font-bold text-slate-900 text-right">
                    {q.questionArabic}
                  </p>

                  {q.type === 'mcq' && q.options ? (
                    <div className="space-y-2.5">
                      {q.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={mode === 'evaluate' && alreadySubmitted}
                          onClick={() => setAnswer(q.id, opt.id)}
                          className={`w-full p-3.5 rounded-xl border-2 text-right font-arabic text-lg font-bold transition-all cursor-pointer ${
                            ans === opt.id
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : 'border-slate-200 bg-white hover:border-emerald-300'
                          }`}
                        >
                          {opt.textArabic}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      dir="rtl"
                      rows={3}
                      disabled={mode === 'evaluate' && alreadySubmitted}
                      value={ans}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                      placeholder="اُكْتُبْ إِجَابَتَكَ بِالْعَرَبِيَّةِ هُنَا..."
                      className="w-full p-3.5 rounded-xl border border-slate-300 focus:border-emerald-500 outline-none font-arabic text-lg text-right bg-white"
                    />
                  )}

                  {mode === 'learn' && ans && (
                    <div className="rounded-xl bg-white border border-emerald-200 p-3 space-y-1 text-xs">
                      <p className="font-bold text-emerald-800">Pembahasan:</p>
                      <p className="text-slate-700">{q.explanationIndonesian}</p>
                      <p className="font-arabic text-base font-bold text-emerald-900 text-right">{q.modelAnswerArabic}</p>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                disabled={currentIdx === highQuestions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(highQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                <span>Selanjutnya</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Submit Evaluation Button */}
        {mode === 'evaluate' && !alreadySubmitted && (
          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              SELESAI DAN KUMPULKAN
            </button>
          </div>
        )}
      </section>

      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h4 className="text-lg font-extrabold text-slate-900">Konfirmasi Pengumpulan Evaluasi Qiraah</h4>
            <p className="text-sm text-slate-600">
              Kamu telah menjawab <strong className="tabular-nums">{answeredCount} dari {totalQuestions}</strong> soal.
              Pastikan semua jawaban sudah diperiksa.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Mengumpulkan...' : 'Ya, Kumpulkan Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
