import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Headphones, RotateCcw, XCircle } from 'lucide-react';
import { DarsInfo, DarsLevelContent, IstimaQuestion } from '../../types/elkpd';
import { ArabicAudioPlayer } from '../common/ArabicAudioPlayer';
import { VocabIllustration } from '../common/VocabIllustration';

interface IstimaModuleProps {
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

function shuffleOptions(options: IstimaQuestion['options']): IstimaQuestion['options'] {
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const IstimaModule: React.FC<IstimaModuleProps> = ({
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
  const questions = mode === 'learn' ? content.istima.practiceQuestions : content.istima.evalQuestions;

  // Shuffle answer option positions once per question list so correct answer position is randomized
  const shuffledMap = useMemo(() => {
    const map: Record<string, IstimaQuestion['options']> = {};
    questions.forEach((q) => {
      map[q.id] = shuffleOptions(q.options);
    });
    return map;
  }, [questions]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState('');

  const answers = mode === 'learn' ? practiceAnswers : draftAnswers;
  const activeQ = questions[currentIdx];

  const handleSelectOption = (qId: string, optId: string) => {
    if (mode === 'evaluate' && alreadySubmitted) return;
    if (mode === 'learn') {
      const updated = { ...practiceAnswers, [qId]: optId };
      setPracticeAnswers(updated);
      if (Object.keys(updated).length === questions.length) {
        onCompletePractice();
      }
    } else {
      onSaveDraft({ ...draftAnswers, [qId]: optId });
    }
  };

  const resetPractice = () => {
    setPracticeAnswers({});
    setCurrentIdx(0);
  };

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      let correct = 0;
      const recordedAnswers = questions.map((q) => {
        const chosen = draftAnswers[q.id] || '';
        if (chosen === q.correctOptionId) correct += 1;
        return chosen;
      });
      const score = correct * 20; // 5 soal x 20 = 100
      await onSubmitEvaluation(score, recordedAnswers);
      setShowConfirmModal(false);
      setSubmitNotice(`Evaluasi Istima' berhasil dikumpulkan! Nilaimu: ${score}/100`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Materi Section (Shown in Learn Mode) */}
      {mode === 'learn' && (
        <section className="bg-white border border-sky-200 rounded-3xl p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-arabic-display text-2xl font-bold text-sky-800">{content.istima.introArabic}</p>
              <h2 className="text-lg font-extrabold text-slate-900">
                Materi Istima&apos; — Level {content.level.toUpperCase()}
              </h2>
            </div>
            <button
              type="button"
              onClick={resetPractice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold cursor-pointer self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi Latihan</span>
            </button>
          </div>

          {content.level === 'low' ? (
            /* Low Level: Mufradat cards with Arabic + visual + audio (NO Indonesian translation in Istima') */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dars.mufradat.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 flex flex-col items-center text-center space-y-3"
                >
                  <VocabIllustration iconKey={m.iconKey} className="w-16 h-16" />
                  <p className="font-arabic-display text-2xl font-bold text-slate-900">{m.arabic}</p>
                  <ArabicAudioPlayer text={m.arabic} label="Dengar" compact />
                </div>
              ))}
            </div>
          ) : (
            /* Middle & High: Visual illustration + Audio story (NO transcript shown before evaluation!) */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-sky-50/50 border border-sky-100 rounded-2xl p-5">
              <div className="md:col-span-5">
                <img
                  src={dars.image}
                  alt={dars.indonesianTheme}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-cover rounded-2xl border-2 border-white shadow-xs"
                />
              </div>
              <div className="md:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-sky-800 text-xs font-bold">
                  <Headphones className="w-4 h-4" />
                  <span>Audio Cerita / Percakapan ({content.level.toUpperCase()})</span>
                </div>
                <p className="text-sm text-slate-700">
                  Simak audio bahasa Arab berikut dengan saksama. Transkrip disembunyikan agar kemampuan menyimakmu terlatih optimal.
                </p>
                <ArabicAudioPlayer text={content.istima.passageArabic} label="Putar Audio Materi" />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Quiz / Evaluation Card */}
      <section className="bg-white border border-sky-200 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {mode === 'learn' ? "Latihan Istima' (5 Soal)" : "Evaluasi Istima' (5 Soal × 20 Poin)"}
            </h3>
            <p className="text-xs text-slate-600">
              Dengarkan audio pertanyaan lalu pilih jawaban bahasa Arab yang paling tepat.
            </p>
          </div>
          <span className="text-xs font-bold text-sky-800 tabular-nums">
            Soal {currentIdx + 1} dari {questions.length} · Terjawab {answeredCount}/{questions.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-sky-500 transition-all duration-300"
            style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
          />
        </div>

        {alreadySubmitted && mode === 'evaluate' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-sm font-bold">
                Evaluasi Istima&apos; sudah dikumpulkan. Nilai akhir: <span className="tabular-nums">{submittedScore}</span>/100
              </span>
            </div>
          </div>
        )}

        {submitNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900">
            {submitNotice}
          </div>
        )}

        {/* Active Question */}
        {activeQ && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-5 space-y-3">
              <p className="text-xs font-bold text-sky-800">
                {activeQ.questionHint || `Soal ${currentIdx + 1}: Dengarkan audio dan pilih jawaban yang benar!`}
              </p>
              <ArabicAudioPlayer text={activeQ.audioText} label={`Putar Audio Soal ${currentIdx + 1}`} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(shuffledMap[activeQ.id] || activeQ.options).map((opt) => {
                const selected = answers[activeQ.id] === opt.id;
                const isCorrect = opt.id === activeQ.correctOptionId;
                const showFeedback = mode === 'learn' && Boolean(answers[activeQ.id]);

                let cardStyle = 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40';
                if (selected) {
                  cardStyle = 'border-sky-500 bg-sky-50 ring-2 ring-sky-200';
                }
                if (showFeedback && selected) {
                  cardStyle = isCorrect
                    ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
                    : 'border-rose-400 bg-rose-50 ring-2 ring-rose-200';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={mode === 'evaluate' && alreadySubmitted}
                    onClick={() => handleSelectOption(activeQ.id, opt.id)}
                    className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 text-right transition-all cursor-pointer disabled:cursor-default ${cardStyle}`}
                  >
                    {opt.iconKey ? (
                      <VocabIllustration iconKey={opt.iconKey} className="w-12 h-12 shrink-0" />
                    ) : (
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {opt.id.toUpperCase()}
                      </span>
                    )}
                    <span className="font-arabic-display text-xl font-bold text-slate-900 flex-1 text-right">
                      {opt.arabic}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Immediate Educational Feedback in Practice Mode */}
            {mode === 'learn' && answers[activeQ.id] && (
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  answers[activeQ.id] === activeQ.correctOptionId
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {answers[activeQ.id] === activeQ.correctOptionId ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <p className="text-sm font-medium">
                  {answers[activeQ.id] === activeQ.correctOptionId
                    ? activeQ.feedbackCorrect
                    : activeQ.feedbackWrong}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Question Numbers & Prev/Next Controls */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1.5">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                  idx === currentIdx
                    ? 'bg-sky-600 text-white'
                    : answers[q.id]
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              <span>Selanjutnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : mode === 'evaluate' && !alreadySubmitted ? (
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              SELESAI DAN KUMPULKAN
            </button>
          ) : (
            <div className="text-xs font-semibold text-emerald-700">Selesai</div>
          )}
        </div>
      </section>

      {/* Submission Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h4 className="text-lg font-extrabold text-slate-900">Konfirmasi Pengumpulan Evaluasi Istima&apos;</h4>
            <p className="text-sm text-slate-600">
              Kamu telah menjawab <strong className="tabular-nums">{answeredCount} dari {questions.length}</strong> soal.
              Setelah dikumpulkan, nilai akan otomatis tersimpan dan tidak dapat dikirim ulang.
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
