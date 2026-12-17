import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { DarsLevelContent, KalamResponseItem, StudentProfile } from '../../types/elkpd';
import { ArabicAudioPlayer } from '../common/ArabicAudioPlayer';
import { KalamConversation } from './KalamConversation';

interface KalamModuleProps {
  student: StudentProfile;
  content: DarsLevelContent;
  mode: 'learn' | 'evaluate';
  alreadySubmitted: boolean;
  submittedScore?: number;
  draftAnswers: Record<string, string>;
  onSaveDraft: (draft: Record<string, string>) => void;
  onCompletePractice: () => void;
  onSubmitEvaluation: (
    score: number,
    responses: KalamResponseItem[],
    needsTeacherReview: boolean
  ) => Promise<void>;
}

interface TaskCapture {
  transcript: string;
  hasAudio: boolean;
  audioBase64?: string;
  audioMime?: string;
}

export const KalamModule: React.FC<KalamModuleProps> = ({
  student,
  content,
  mode,
  alreadySubmitted,
  submittedScore,
  draftAnswers,
  onSaveDraft,
  onCompletePractice,
  onSubmitEvaluation,
}) => {
  const evalTasks = content.kalam.evalTasks;
  const [activeTaskIdx, setActiveTaskIdx] = useState(0);
  const [captures, setCaptures] = useState<Record<number, TaskCapture>>({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState('');

  const handleCapture = (
    taskIndex: number,
    transcript: string,
    hasAudio: boolean,
    audioBase64?: string,
    audioMime?: string
  ) => {
    setCaptures((prev) => ({
      ...prev,
      [taskIndex]: { transcript, hasAudio, audioBase64, audioMime },
    }));
    onSaveDraft({ ...draftAnswers, [`task_${taskIndex}`]: transcript });
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const evaluatedItems: KalamResponseItem[] = [];
      let total = 0;
      let anyNeedsReview = false;

      for (const task of evalTasks) {
        const cap = captures[task.taskIndex];
        const transcript = (cap?.transcript || draftAnswers[`task_${task.taskIndex}`] || '').trim();
        let score = 0;
        let feedback = 'Belum ada dialog yang dikirim.';
        let needsReview = true;
        let rubric = { accuracy: 0, vocabulary: 0, structure: 0, fluency: 0 };

        if (transcript || cap?.audioBase64) {
          try {
            const res = await fetch('/api/kalam/evaluate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                darsId: content.darsId,
                level: content.level,
                taskPrompt: task.promptArabic,
                transcriptLines: transcript ? [transcript] : [],
                audioBase64: cap?.audioBase64,
                audioMimeType: cap?.audioMime,
                hasAudioRecording: Boolean(cap?.hasAudio),
              }),
            });
            if (res.ok) {
              const data = await res.json();
              score = Number(data.score || 0);
              feedback = String(data.feedbackIndonesian || '');
              needsReview = Boolean(data.needsTeacherReview ?? true);
              rubric = data.rubric || rubric;
            }
          } catch {
            score = 30;
            feedback = 'Transkrip tersimpan untuk dinilai oleh guru.';
            needsReview = true;
          }
        }

        if (needsReview) anyNeedsReview = true;
        total += score;
        evaluatedItems.push({
          taskIndex: task.taskIndex,
          promptArabic: task.promptArabic,
          transcript: transcript || '(Tidak ada jawaban)',
          audioAvailable: Boolean(cap?.hasAudio),
          needsTeacherReview: needsReview,
          aiScore: score,
          teacherScore: null,
          aiFeedback: feedback,
          rubric,
        });
      }

      const finalScore = Math.min(100, Math.round(total * 10) / 10);
      await onSubmitEvaluation(finalScore, evaluatedItems, anyNeedsReview);
      setShowConfirmModal(false);
      setSubmitNotice(
        `Evaluasi Kalam berhasil dikumpulkan! Nilai awal: ${finalScore}/100 (pelafalan ditandai untuk pemeriksaan guru).`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'learn') {
    return (
      <div className="space-y-6">
        {/* Expressions & Sample Dialogue */}
        <section className="bg-white border border-amber-200 rounded-3xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Materi Kalam — Level {content.level.toUpperCase()}
            </h2>
            <p className="text-xs text-slate-600">
              Pelajari ungkapan dan contoh dialog berikut, lalu praktikkan langsung bersama teman dialog AI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {content.kalam.expressions.map((exp, i) => (
              <div
                key={i}
                className="rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="space-y-1 flex-1">
                  <p className="font-arabic text-lg font-bold text-slate-900 text-right">{exp.arabic}</p>
                  <p className="text-xs text-slate-600">{exp.indonesian}</p>
                </div>
                <ArabicAudioPlayer text={exp.arabic} label="Dengar" compact />
              </div>
            ))}
          </div>

          {/* Sample Dialogue */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-600">Contoh Hiwar (Dialog):</p>
            {content.kalam.sampleDialogue.map((line, i) => (
              <div key={i} className="flex items-center justify-between gap-3 bg-white rounded-xl p-3 border border-slate-100">
                <ArabicAudioPlayer text={line.arabic} label="Putar" compact />
                <div className="text-right flex-1">
                  <span className="text-xs font-bold text-amber-800 ml-2">{line.speaker}:</span>
                  <span className="font-arabic text-lg font-bold text-slate-900">{line.arabic}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive AI Practice */}
        <div className="space-y-3">
          <KalamConversation
            darsId={content.darsId}
            level={content.level}
            studentName={student.name}
            initialPromptArabic={content.kalam.practicePromptArabic}
            mode="practice"
            onTranscriptUpdate={() => onCompletePractice()}
          />
        </div>
      </div>
    );
  }

  // EVALUATE MODE: 2 Hiwar Tasks x 50 points = 100 points
  const activeTask = evalTasks[activeTaskIdx];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-amber-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Evaluasi Kalam (2 Tugas Hiwar × 50 Poin)</h2>
            <p className="text-xs text-slate-600">
              Rubrik: Ketepatan jawaban 30%, Mufradat 25%, Struktur 25%, Pelafalan &amp; kelancaran 20% (diverifikasi guru).
            </p>
          </div>
          <span className="text-xs font-bold text-amber-800 tabular-nums">
            Tugas {activeTaskIdx + 1} dari {evalTasks.length}
          </span>
        </div>

        {alreadySubmitted && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-bold">
              Evaluasi Kalam sudah dikumpulkan. Nilai saat ini: <span className="tabular-nums">{submittedScore}</span>/100
            </span>
          </div>
        )}

        {submitNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900">
            {submitNotice}
          </div>
        )}

        {activeTask && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
              <p className="text-xs font-bold text-amber-900">{activeTask.titleIndonesian}</p>
              <p className="font-arabic-display text-xl font-bold text-slate-900 text-right">{activeTask.promptArabic}</p>
            </div>

            {!alreadySubmitted && (
              <KalamConversation
                key={`${content.darsId}-${content.level}-${activeTask.taskIndex}`}
                darsId={content.darsId}
                level={content.level}
                studentName={student.name}
                initialPromptArabic={activeTask.promptArabic}
                starterArabic={activeTask.starterArabic}
                mode="evaluation"
                taskPrompt={activeTask.promptArabic}
                savedTranscript={draftAnswers[`task_${activeTask.taskIndex}`] || ''}
                onTranscriptUpdate={(transcript, hasAudio, audioBase64, audioMime) =>
                  handleCapture(activeTask.taskIndex, transcript, hasAudio, audioBase64, audioMime)
                }
              />
            )}
          </div>
        )}

        {/* Task Navigation & Submit */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeTaskIdx === 0}
            onClick={() => setActiveTaskIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tugas Sebelumnya</span>
          </button>

          {activeTaskIdx < evalTasks.length - 1 ? (
            <button
              type="button"
              onClick={() => setActiveTaskIdx((i) => Math.min(evalTasks.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              <span>Tugas Selanjutnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : !alreadySubmitted ? (
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
            >
              SELESAI DAN KUMPULKAN
            </button>
          ) : null}
        </div>
      </section>

      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h4 className="text-lg font-extrabold text-slate-900">Konfirmasi Pengumpulan Evaluasi Kalam</h4>
            <p className="text-sm text-slate-600">
              Seluruh percakapanmu pada 2 tugas hiwar akan disimpan ke database. Bagian pelafalan akan ditandai untuk diverifikasi oleh guru.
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
                {submitting ? 'Menyimpan...' : 'Ya, Kumpulkan Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
