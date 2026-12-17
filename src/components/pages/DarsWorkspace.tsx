import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Mic,
  PenTool,
  Sparkles,
} from 'lucide-react';
import { getDarsInfo, getDarsLevelContent, LEVEL_META, MAHARAH_META } from '../../data/curriculum';
import {
  DarsId,
  EvaluationRecord,
  KalamResponseItem,
  KitabahResponseItem,
  LearningProgress,
  LevelId,
  MaharahId,
  StudentProfile,
} from '../../types/elkpd';
import {
  evaluationDocId,
  progressDocId,
  saveLearningProgress,
  submitMaharahEvaluation,
} from '../../services/firestoreService';
import { MahfuzatFrame } from '../layout/MahfuzatFrame';
import { IstimaModule } from '../maharah/IstimaModule';
import { KalamModule } from '../maharah/KalamModule';
import { QiraahModule } from '../maharah/QiraahModule';
import { KitabahModule } from '../maharah/KitabahModule';

interface DarsWorkspaceProps {
  student: StudentProfile;
  darsId: DarsId;
  level: LevelId;
  maharah: MaharahId;
  mode: 'learn' | 'evaluate';
  progressMap: Record<string, LearningProgress>;
  evaluationsMap: Record<string, EvaluationRecord>;
  onChangeLevel: (level: LevelId) => void;
  onChangeMaharah: (m: MaharahId) => void;
  onChangeMode: (mode: 'learn' | 'evaluate') => void;
  onProgressUpdated: (id: string, progress: LearningProgress) => void;
  onEvaluationSaved: (id: string, record: EvaluationRecord) => void;
  onBackDashboard: () => void;
}

export const DarsWorkspace: React.FC<DarsWorkspaceProps> = ({
  student,
  darsId,
  level,
  maharah,
  mode,
  progressMap,
  evaluationsMap,
  onChangeLevel,
  onChangeMaharah,
  onChangeMode,
  onProgressUpdated,
  onEvaluationSaved,
  onBackDashboard,
}) => {
  const dars = getDarsInfo(darsId);
  const content = getDarsLevelContent(darsId, level);
  const levelMeta = LEVEL_META[level];
  const pId = progressDocId(student.uid, darsId, level);
  const eId = evaluationDocId(student.uid, darsId, level);

  const currentProgress: LearningProgress = progressMap[pId] || {
    studentUid: student.uid,
    darsId,
    level,
    completedMaterials: [],
    completedPractices: [],
    draftIstima: {},
    draftQiraah: {},
    draftKalam: {},
    draftKitabah: {},
  };

  const currentEval = evaluationsMap[eId];

  const [localProgress, setLocalProgress] = useState<LearningProgress>(currentProgress);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalProgress(currentProgress);
  }, [pId, progressMap]);

  // Mark material viewed when opening learn mode
  useEffect(() => {
    if (mode === 'learn' && !localProgress.completedMaterials.includes(maharah)) {
      const updated: LearningProgress = {
        ...localProgress,
        completedMaterials: Array.from(new Set([...localProgress.completedMaterials, maharah])),
      };
      persistProgressDebounced(updated);
    }
  }, [darsId, level, maharah, mode]);

  const persistProgressDebounced = (next: LearningProgress) => {
    setLocalProgress(next);
    onProgressUpdated(pId, next);
    setSaveState('saving');
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      try {
        await saveLearningProgress(next);
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 1000);
  };

  const markPracticeDone = () => {
    if (localProgress.completedPractices.includes(maharah)) return;
    const updated: LearningProgress = {
      ...localProgress,
      completedPractices: Array.from(new Set([...localProgress.completedPractices, maharah])),
    };
    persistProgressDebounced(updated);
  };

  const updateDraft = (key: 'draftIstima' | 'draftQiraah' | 'draftKalam' | 'draftKitabah', draft: Record<string, string>) => {
    const updated: LearningProgress = {
      ...localProgress,
      [key]: draft,
    };
    persistProgressDebounced(updated);
  };

  const handleEvalComplete = (saved: EvaluationRecord) => {
    onEvaluationSaved(eId, saved);
    if (saved.istimaSubmitted && saved.kalamSubmitted && saved.qiraahSubmitted && saved.kitabahSubmitted) {
      setCelebrationVisible(true);
    }
  };

  const maharahTabs: { id: MaharahId; icon: React.ReactNode }[] = [
    { id: 'istima', icon: <Headphones className="w-4 h-4" /> },
    { id: 'kalam', icon: <Mic className="w-4 h-4" /> },
    { id: 'qiraah', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'kitabah', icon: <PenTool className="w-4 h-4" /> },
  ];

  const isSubmitted =
    (maharah === 'istima' && Boolean(currentEval?.istimaSubmitted)) ||
    (maharah === 'kalam' && Boolean(currentEval?.kalamSubmitted)) ||
    (maharah === 'qiraah' && Boolean(currentEval?.qiraahSubmitted)) ||
    (maharah === 'kitabah' && Boolean(currentEval?.kitabahSubmitted));

  const submittedScore =
    maharah === 'istima'
      ? currentEval?.istimaScore
      : maharah === 'kalam'
      ? currentEval?.kalamScore
      : maharah === 'qiraah'
      ? currentEval?.qiraahScore
      : currentEval?.kitabahScore;

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Top Dars Header & Controls */}
      <div className="bg-white border border-sky-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>
              {saveState === 'saving'
                ? 'Menyimpan otomatis...'
                : saveState === 'saved'
                ? 'Jawaban tersimpan otomatis'
                : 'Auto-save aktif'}
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="font-arabic-display text-2xl font-bold text-sky-800">{dars.arabicTitle}</p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Dars {dars.id}: {dars.indonesianTheme}
            </h1>
            <p className="text-xs text-slate-600 mt-1">{content.summaryIndonesian}</p>
          </div>

          {/* Level Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 self-start">
            {(['low', 'middle', 'high'] as LevelId[]).map((lvl) => {
              const m = LEVEL_META[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeLevel(lvl)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    level === lvl ? `${m.bgClass} ${m.textClass} shadow-2xs` : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Maharah Navigation + Learn/Eval Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap gap-2">
            {maharahTabs.map((tab) => {
              const meta = MAHARAH_META[tab.id];
              const done =
                (tab.id === 'istima' && currentEval?.istimaSubmitted) ||
                (tab.id === 'kalam' && currentEval?.kalamSubmitted) ||
                (tab.id === 'qiraah' && currentEval?.qiraahSubmitted) ||
                (tab.id === 'kitabah' && currentEval?.kitabahSubmitted);

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeMaharah(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    maharah === tab.id
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-sky-50'
                  }`}
                >
                  {tab.icon}
                  <span>{meta.indonesianTitle}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => onChangeMode('learn')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                mode === 'learn' ? 'bg-white text-sky-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Materi &amp; Latihan
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('evaluate')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                mode === 'evaluate' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Halaman Evaluasi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Maharah Content */}
      {maharah === 'istima' && (
        <IstimaModule
          dars={dars}
          content={content}
          mode={mode}
          alreadySubmitted={isSubmitted}
          submittedScore={submittedScore}
          draftAnswers={localProgress.draftIstima || {}}
          onSaveDraft={(d) => updateDraft('draftIstima', d)}
          onCompletePractice={markPracticeDone}
          onSubmitEvaluation={async (score, answers) => {
            const saved = await submitMaharahEvaluation({
              student,
              darsId,
              level,
              maharah: 'istima',
              score,
              istimaAnswers: answers,
            });
            handleEvalComplete(saved);
          }}
        />
      )}

      {maharah === 'kalam' && (
        <KalamModule
          student={student}
          content={content}
          mode={mode}
          alreadySubmitted={isSubmitted}
          submittedScore={submittedScore}
          draftAnswers={localProgress.draftKalam || {}}
          onSaveDraft={(d) => updateDraft('draftKalam', d)}
          onCompletePractice={markPracticeDone}
          onSubmitEvaluation={async (score, responses: KalamResponseItem[], needsTeacherReview) => {
            const saved = await submitMaharahEvaluation({
              student,
              darsId,
              level,
              maharah: 'kalam',
              score,
              kalamResponses: responses,
              kalamNeedsReview: needsTeacherReview,
            });
            handleEvalComplete(saved);
          }}
        />
      )}

      {maharah === 'qiraah' && (
        <QiraahModule
          dars={dars}
          content={content}
          mode={mode}
          alreadySubmitted={isSubmitted}
          submittedScore={submittedScore}
          draftAnswers={localProgress.draftQiraah || {}}
          onSaveDraft={(d) => updateDraft('draftQiraah', d)}
          onCompletePractice={markPracticeDone}
          onSubmitEvaluation={async (score, answers) => {
            const saved = await submitMaharahEvaluation({
              student,
              darsId,
              level,
              maharah: 'qiraah',
              score,
              qiraahAnswers: answers,
            });
            handleEvalComplete(saved);
          }}
        />
      )}

      {maharah === 'kitabah' && (
        <KitabahModule
          content={content}
          mode={mode}
          alreadySubmitted={isSubmitted}
          submittedScore={submittedScore}
          draftAnswers={localProgress.draftKitabah || {}}
          onSaveDraft={(d) => updateDraft('draftKitabah', d)}
          onCompletePractice={markPracticeDone}
          onSubmitEvaluation={async (score, responses: KitabahResponseItem[]) => {
            const saved = await submitMaharahEvaluation({
              student,
              darsId,
              level,
              maharah: 'kitabah',
              score,
              kitabahResponses: responses,
            });
            handleEvalComplete(saved);
          }}
        />
      )}

      {/* Decorative Mahfuzat at the End of Every Dars */}
      <MahfuzatFrame arabicText={dars.mahfuzatArabic} meaning={dars.mahfuzatMeaning} />

      {/* Celebratory Modal when all 4 Maharah in a Dars are submitted */}
      {celebrationVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border-4 border-emerald-300 rounded-3xl max-w-md w-full p-8 text-center space-y-4 shadow-xl animate-page-enter">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <p className="font-arabic-display text-3xl font-bold text-emerald-800">مُمْتَازٌ! أَحْسَنْتَ</p>
            <h3 className="text-xl font-extrabold text-slate-900">
              Dars {dars.id} ({levelMeta.label}) Selesai!
            </h3>
            <p className="text-sm text-slate-600">
              Keempat maharah telah dikumpulkan. Rata-rata nilai Dars {dars.id}:{' '}
              <strong className="text-emerald-700 tabular-nums">{currentEval?.averageScore ?? 0}</strong>/100.
            </p>
            <button
              type="button"
              onClick={() => setCelebrationVisible(false)}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
            >
              Lanjutkan Belajar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
