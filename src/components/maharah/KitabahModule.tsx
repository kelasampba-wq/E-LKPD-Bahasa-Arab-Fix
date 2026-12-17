import React, { useState } from 'react';
import { CheckCircle2, Keyboard, Loader2, Sparkles } from 'lucide-react';
import { DarsLevelContent, KitabahResponseItem } from '../../types/elkpd';
import { ArabicKeyboard } from '../common/ArabicKeyboard';
import { VocabIllustration } from '../common/VocabIllustration';

interface KitabahModuleProps {
  content: DarsLevelContent;
  mode: 'learn' | 'evaluate';
  alreadySubmitted: boolean;
  submittedScore?: number;
  draftAnswers: Record<string, string>;
  onSaveDraft: (draft: Record<string, string>) => void;
  onCompletePractice: () => void;
  onSubmitEvaluation: (score: number, responses: KitabahResponseItem[]) => Promise<void>;
}

export const KitabahModule: React.FC<KitabahModuleProps> = ({
  content,
  mode,
  alreadySubmitted,
  submittedScore,
  draftAnswers,
  onSaveDraft,
  onCompletePractice,
  onSubmitEvaluation,
}) => {
  const tasks = mode === 'learn' ? content.kitabah.practiceTasks : content.kitabah.evalTasks;
  const [practiceInputs, setPracticeInputs] = useState<Record<string, string>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<
    Record<string, { score: number; feedback: string; corrected: string }>
  >({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [activeKeyboardTaskId, setActiveKeyboardTaskId] = useState<string | null>(tasks[0]?.id || null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState('');

  const inputs = mode === 'learn' ? practiceInputs : draftAnswers;

  const setText = (taskId: string, value: string) => {
    if (mode === 'evaluate' && alreadySubmitted) return;
    if (mode === 'learn') {
      setPracticeInputs((prev) => ({ ...prev, [taskId]: value }));
    } else {
      onSaveDraft({ ...draftAnswers, [taskId]: value });
    }
  };

  const handleCheckPractice = async (taskId: string, promptArabic: string) => {
    const text = (inputs[taskId] || '').trim();
    if (!text) return;
    setCheckingId(taskId);
    try {
      const res = await fetch('/api/kitabah/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          darsId: content.darsId,
          level: content.level,
          taskPrompt: promptArabic,
          studentText: text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPracticeFeedback((prev) => ({
          ...prev,
          [taskId]: {
            score: data.score || 0,
            feedback: data.feedbackIndonesian || '',
            corrected: data.correctedArabic || '',
          },
        }));
        onCompletePractice();
      }
    } finally {
      setCheckingId(null);
    }
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const evaluatedResponses: KitabahResponseItem[] = [];
      let total = 0;

      for (let i = 0; i < tasks.length; i++) {
        const t = tasks[i];
        const studentText = (draftAnswers[t.id] || '').trim();
        let aiScore = 0;
        let aiFeedback = 'Belum ada tulisan yang dikirim.';
        let correctedArabic = t.expectedSampleArabic;
        let rubric = { content: 0, vocabulary: 0, grammar: 0, structure: 0 };

        if (studentText) {
          try {
            const res = await fetch('/api/kitabah/evaluate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                darsId: content.darsId,
                level: content.level,
                taskPrompt: `${t.instructionIndonesian} ${t.promptArabic}`,
                studentText,
              }),
            });
            if (res.ok) {
              const data = await res.json();
              aiScore = Number(data.score || 0);
              aiFeedback = String(data.feedbackIndonesian || '');
              correctedArabic = String(data.correctedArabic || t.expectedSampleArabic);
              rubric = data.rubric || rubric;
            }
          } catch {
            aiScore = 25;
            aiFeedback = 'Menunggu pemeriksaan guru.';
          }
        }

        total += aiScore;
        evaluatedResponses.push({
          taskIndex: i + 1,
          promptText: t.instructionIndonesian,
          studentText: studentText || '(Kosong)',
          aiScore,
          teacherScore: null,
          aiFeedback,
          correctedArabic,
          rubric,
        });
      }

      const finalScore = Math.min(100, Math.round(total * 10) / 10);
      await onSubmitEvaluation(finalScore, evaluatedResponses);
      setShowConfirmModal(false);
      setSubmitNotice(`Evaluasi Kitabah berhasil dikumpulkan! Nilai awal AI: ${finalScore}/100 (dapat ditinjau guru).`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Writing Guide & Example */}
      {mode === 'learn' && (
        <section className="bg-white border border-rose-200 rounded-3xl p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Materi Kitabah — Level {content.level.toUpperCase()}
          </h2>
          <p className="text-sm text-slate-700">{content.kitabah.guideIndonesian}</p>
          <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4 text-right space-y-1">
            <p className="text-xs font-bold text-rose-800 text-left">Contoh Penulisan:</p>
            <p className="font-arabic-display text-2xl font-bold text-slate-900">{content.kitabah.exampleArabic}</p>
          </div>
        </section>
      )}

      {/* Kitabah Tasks */}
      <section className="bg-white border border-rose-200 rounded-3xl p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {mode === 'learn'
                ? 'Latihan Kitabah (Menulis Bahasa Arab RTL)'
                : 'Evaluasi Kitabah (2 Tugas × 50 Poin = 100)'}
            </h3>
            <p className="text-xs text-slate-600">
              Rubrik penilaian: Kesesuaian isi 30%, Kosakata 25%, Kaidah 25%, Susunan kalimat 20%.
            </p>
          </div>
        </div>

        {alreadySubmitted && mode === 'evaluate' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-bold">
              Evaluasi Kitabah sudah dikumpulkan. Nilai: <span className="tabular-nums">{submittedScore}</span>/100
            </span>
          </div>
        )}

        {submitNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900">
            {submitNotice}
          </div>
        )}

        <div className="space-y-6">
          {tasks.map((task, idx) => {
            const val = inputs[task.id] || '';
            const fb = practiceFeedback[task.id];

            return (
              <div key={task.id} className="rounded-2xl border border-slate-200 p-5 bg-slate-50/40 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <span className="text-xs font-bold text-rose-700">Tugas {idx + 1}</span>
                    <p className="text-sm font-bold text-slate-900">{task.instructionIndonesian}</p>
                    <p className="font-arabic-display text-xl font-bold text-slate-800 text-right pt-1">
                      {task.promptArabic}
                    </p>
                  </div>

                  {task.iconKey && <VocabIllustration iconKey={task.iconKey} className="w-16 h-16 shrink-0" />}
                  {task.imageUrl && (
                    <img
                      src={task.imageUrl}
                      alt="Stimulus gambar kitabah"
                      referrerPolicy="no-referrer"
                      className="w-40 h-28 object-cover rounded-xl border border-white shadow-xs shrink-0"
                    />
                  )}
                </div>

                {/* Clickable Word/Sentence Chips for ordering tasks */}
                {task.scrambledWords && task.scrambledWords.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-end" dir="rtl">
                    {task.scrambledWords.map((w, wi) => (
                      <button
                        key={wi}
                        type="button"
                        disabled={mode === 'evaluate' && alreadySubmitted}
                        onClick={() => setText(task.id, val ? `${val} ${w}` : w)}
                        className="px-3.5 py-1.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 font-arabic text-lg font-bold text-slate-900 cursor-pointer"
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  dir="rtl"
                  rows={3}
                  disabled={mode === 'evaluate' && alreadySubmitted}
                  value={val}
                  onFocus={() => setActiveKeyboardTaskId(task.id)}
                  onChange={(e) => setText(task.id, e.target.value)}
                  placeholder="اُكْتُبْ إِجَابَتَكَ بِاللُّغَةِ الْعَرَبِيَّةِ هُنَا..."
                  className="w-full p-4 rounded-2xl border border-slate-300 focus:border-rose-400 outline-none bg-white font-arabic text-xl text-right leading-relaxed"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveKeyboardTaskId((cur) => (cur === task.id ? null : task.id))}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <Keyboard className="w-4 h-4" />
                    <span>{activeKeyboardTaskId === task.id ? 'Sembunyikan Keyboard Arab' : 'Tampilkan Keyboard Arab'}</span>
                  </button>

                  {mode === 'learn' && (
                    <button
                      type="button"
                      disabled={checkingId === task.id || !val.trim()}
                      onClick={() => handleCheckPractice(task.id, task.promptArabic)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {checkingId === task.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      <span>Periksa Tulisan</span>
                    </button>
                  )}
                </div>

                {activeKeyboardTaskId === task.id && !(mode === 'evaluate' && alreadySubmitted) && (
                  <ArabicKeyboard
                    onInsert={(ch) => setText(task.id, val + ch)}
                    onBackspace={() => setText(task.id, val.slice(0, -1))}
                  />
                )}

                {fb && (
                  <div className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
                      <span>Umpan Balik Latihan</span>
                      <span className="tabular-nums">Skor: {fb.score}/50</span>
                    </div>
                    <p className="text-xs text-slate-700">{fb.feedback}</p>
                    {fb.corrected && (
                      <p className="font-arabic text-lg font-bold text-emerald-900 text-right bg-emerald-50 px-3 py-2 rounded-xl">
                        {fb.corrected}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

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
            <h4 className="text-lg font-extrabold text-slate-900">Konfirmasi Pengumpulan Evaluasi Kitabah</h4>
            <p className="text-sm text-slate-600">
              Tulisan bahasa Arabmu akan dinilai secara otomatis berdasarkan rubrik dan disimpan ke database untuk ditinjau guru.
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
                {submitting ? 'Menilai & Menyimpan...' : 'Ya, Kumpulkan Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
