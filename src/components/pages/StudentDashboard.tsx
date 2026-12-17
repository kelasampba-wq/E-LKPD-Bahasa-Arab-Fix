import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Headphones,
  Mic,
  PenTool,
  PlayCircle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { DARS_LIST, LEVEL_META, MAHARAH_META } from '../../data/curriculum';
import {
  DarsId,
  EvaluationRecord,
  LearningProgress,
  LevelId,
  MaharahId,
  StudentProfile,
} from '../../types/elkpd';
import { evaluationDocId, progressDocId } from '../../services/firestoreService';

interface StudentDashboardProps {
  student: StudentProfile;
  activeLevel: LevelId;
  onChangeLevel: (level: LevelId) => void;
  progressMap: Record<string, LearningProgress>;
  evaluationsMap: Record<string, EvaluationRecord>;
  onOpenActivity: (darsId: DarsId, maharah: MaharahId, mode: 'learn' | 'evaluate') => void;
  onOpenResults: () => void;
}

const MAHARAH_ICONS: Record<MaharahId, React.ReactNode> = {
  istima: <Headphones className="w-5 h-5" />,
  kalam: <Mic className="w-5 h-5" />,
  qiraah: <BookOpen className="w-5 h-5" />,
  kitabah: <PenTool className="w-5 h-5" />,
};

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  activeLevel,
  onChangeLevel,
  progressMap,
  evaluationsMap,
  onOpenActivity,
  onOpenResults,
}) => {
  const [showCertificate, setShowCertificate] = useState(false);

  const avatarSrc =
    student.avatar === 'girl'
      ? '/src/assets/images/student_avatar_girl_1797511138518.jpg'
      : '/src/assets/images/student_avatar_boy_1797511137291.jpg';

  const levelInfo = LEVEL_META[activeLevel];

  // Check completion across all 3 Dars (on any level) for the grand award!
  const darsCompletionStatus = DARS_LIST.map((d) => {
    const matchingEvals = Object.values(evaluationsMap).filter((ev) => ev.darsId === d.id);
    const completedEval = matchingEvals.find(
      (ev) => ev.istimaSubmitted && ev.kalamSubmitted && ev.qiraahSubmitted && ev.kitabahSubmitted
    );
    return {
      darsId: d.id,
      completed: Boolean(completedEval),
      bestAverage: matchingEvals.reduce((max, ev) => Math.max(max, ev.averageScore || 0), 0),
    };
  });

  const allThreeDarsCompleted = darsCompletionStatus.every((d) => d.completed);

  // Resume target: find first incomplete maharah in current level
  const findResumeTarget = (): { darsId: DarsId; maharah: MaharahId } => {
    const maharahOrder: MaharahId[] = ['istima', 'kalam', 'qiraah', 'kitabah'];
    for (const d of DARS_LIST) {
      const ev = evaluationsMap[evaluationDocId(student.uid, d.id, activeLevel)];
      for (const m of maharahOrder) {
        const isDone =
          (m === 'istima' && ev?.istimaSubmitted) ||
          (m === 'kalam' && ev?.kalamSubmitted) ||
          (m === 'qiraah' && ev?.qiraahSubmitted) ||
          (m === 'kitabah' && ev?.kitabahSubmitted);
        if (!isDone) {
          return { darsId: d.id, maharah: m };
        }
      }
    }
    return { darsId: 1, maharah: 'istima' };
  };

  const resumeTarget = findResumeTarget();

  // Compute total completed maharah evaluations for active level (out of 12)
  const completedInLevelCount = DARS_LIST.reduce((sum, d) => {
    const ev = evaluationsMap[evaluationDocId(student.uid, d.id, activeLevel)];
    if (!ev) return sum;
    return (
      sum +
      (ev.istimaSubmitted ? 1 : 0) +
      (ev.kalamSubmitted ? 1 : 0) +
      (ev.qiraahSubmitted ? 1 : 0) +
      (ev.kitabahSubmitted ? 1 : 0)
    );
  }, 0);

  const overallPct = Math.round((completedInLevelCount / 12) * 100);

  return (
    <div className="space-y-8 animate-page-enter">
      {/* Greeting Banner with Student Character */}
      <section className="bg-white border border-sky-200 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <div className="relative">
            <img
              src={avatarSrc}
              alt={student.name}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-full object-cover border-4 border-sky-100 shadow-sm animate-float-gentle"
            />
          </div>
          <div className="space-y-1.5">
            <p className="font-arabic-display text-xl font-bold text-sky-700">
              أَهْلًا وَسَهْلًا يَا {student.name}!
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Selamat Belajar, {student.name}
            </h1>
            <p className="text-sm text-slate-600">
              Kelas {student.className} · No. Absen {student.absentNumber} ·{' '}
              <span className="font-semibold text-sky-800">{completedInLevelCount} dari 12 evaluasi selesai</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenActivity(resumeTarget.darsId, resumeTarget.maharah, 'learn')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Lanjutkan Dars {resumeTarget.darsId}</span>
          </button>

          <button
            type="button"
            onClick={onOpenResults}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Lihat Nilai</span>
          </button>
        </div>
      </section>

      {/* Grand Achievement Certificate Banner when all 3 Dars completed */}
      {allThreeDarsCompleted && (
        <section className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-white flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-amber-950">
                Selamat! Kamu Telah Menyelesaikan Ketiga Dars!
              </h2>
              <p className="text-sm text-amber-900/80">
                مُمْتَازٌ! Penghargaan belajar bahasa Arab kelas VII telah terbuka untukmu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCertificate(true)}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            Lihat Sertifikat Penghargaan
          </button>
        </section>
      )}

      {/* Level Selector (Differentiated Instruction) */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Pilih Tingkat Kemampuan (التَّعْلِيمُ الْمُتَمَايِزُ)
            </h2>
            <p className="text-xs text-slate-600">
              Setiap level memiliki kompleksitas kosakata, struktur kalimat, latihan, dan evaluasi yang berbeda.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            Progres Level {levelInfo.label}: {overallPct}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['low', 'middle', 'high'] as LevelId[]).map((lvl) => {
            const meta = LEVEL_META[lvl];
            const isSelected = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeLevel(lvl)}
                className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
                  isSelected
                    ? `${meta.bgClass} ${meta.borderClass} shadow-sm`
                    : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-base font-extrabold ${meta.textClass}`}>{meta.label}</span>
                  <span className={`font-arabic text-base font-bold ${meta.textClass}`}>{meta.arabicLabel}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{meta.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Three Dars Cards */}
      <section className="space-y-6">
        <h2 className="text-xl font-extrabold text-slate-900">Daftar Materi &amp; Evaluasi (3 Dars)</h2>

        <div className="space-y-6">
          {DARS_LIST.map((dars) => {
            const ev = evaluationsMap[evaluationDocId(student.uid, dars.id, activeLevel)];
            const prog = progressMap[progressDocId(student.uid, dars.id, activeLevel)];

            const evalScores: Record<MaharahId, { score: number; submitted: boolean }> = {
              istima: { score: ev?.istimaScore ?? 0, submitted: Boolean(ev?.istimaSubmitted) },
              kalam: { score: ev?.kalamScore ?? 0, submitted: Boolean(ev?.kalamSubmitted) },
              qiraah: { score: ev?.qiraahScore ?? 0, submitted: Boolean(ev?.qiraahSubmitted) },
              kitabah: { score: ev?.kitabahScore ?? 0, submitted: Boolean(ev?.kitabahSubmitted) },
            };

            const doneCount = Object.values(evalScores).filter((s) => s.submitted).length;

            return (
              <div
                key={dars.id}
                className="bg-white border border-sky-200 rounded-3xl overflow-hidden shadow-xs"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  {/* Dars Cover Thumbnail */}
                  <div className="lg:col-span-4 bg-sky-50/50 p-5 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-sky-100 space-y-4">
                    <div className="rounded-2xl overflow-hidden border border-white shadow-xs">
                      <img
                        src={dars.image}
                        alt={dars.indonesianTheme}
                        referrerPolicy="no-referrer"
                        className="w-full h-44 object-cover"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-arabic-display text-xl font-bold text-sky-900 text-right">
                        {dars.arabicTitle}
                      </p>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Dars {dars.id}: {dars.indonesianTheme}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Materi Inti: <span className="font-arabic font-semibold">{dars.topics.join(' · ')}</span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-sky-100 text-xs">
                      <span className="font-semibold text-slate-600">
                        Evaluasi Level {levelInfo.label}: <strong className="tabular-nums">{doneCount}/4</strong>
                      </span>
                      {ev && (
                        <span className="font-bold text-emerald-700 tabular-nums">
                          Rata-rata: {ev.averageScore}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4 Maharah Cards */}
                  <div className="lg:col-span-8 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(['istima', 'kalam', 'qiraah', 'kitabah'] as MaharahId[]).map((mId) => {
                      const mMeta = MAHARAH_META[mId];
                      const status = evalScores[mId];
                      const matDone = prog?.completedMaterials?.includes(mId);
                      const pracDone = prog?.completedPractices?.includes(mId);

                      return (
                        <div
                          key={mId}
                          className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 ${
                            status.submitted
                              ? 'border-emerald-200 bg-emerald-50/40'
                              : 'border-slate-200 bg-slate-50/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-10 h-10 rounded-xl ${mMeta.colorBg} ${mMeta.colorText} flex items-center justify-center shrink-0`}>
                                {MAHARAH_ICONS[mId]}
                              </div>
                              <div>
                                <p className="font-arabic text-base font-bold text-slate-900 leading-tight">
                                  {mMeta.arabicTitle}
                                </p>
                                <p className="text-xs font-bold text-slate-700">{mMeta.indonesianTitle}</p>
                              </div>
                            </div>

                            {status.submitted ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tabular-nums shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>{status.score}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Belum</span>
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600">
                            {matDone ? 'Materi selesai' : 'Materi belum dibuka'} ·{' '}
                            {pracDone ? 'Latihan selesai' : 'Latihan tersedia'}
                          </p>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => onOpenActivity(dars.id, mId, 'learn')}
                              className="flex-1 py-2 px-3 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 text-sky-900 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Materi &amp; Latihan
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenActivity(dars.id, mId, 'evaluate')}
                              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                status.submitted
                                  ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                                  : 'bg-sky-600 text-white hover:bg-sky-700'
                              }`}
                            >
                              {status.submitted ? 'Lihat Hasil' : 'Evaluasi'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Certificate Modal */}
      {showCertificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border-4 border-amber-300 rounded-3xl max-w-xl w-full p-8 text-center space-y-5 shadow-xl animate-page-enter">
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                <Award className="w-9 h-9" />
              </div>
            </div>
            <p className="font-arabic-deco text-3xl font-bold text-emerald-800">شَهَادَةُ التَّقْدِيرِ</p>
            <h3 className="text-2xl font-extrabold text-slate-900">Penghargaan Penyelesaian E-LKPD</h3>
            <p className="text-sm text-slate-600">Diberikan kepada siswa berprestasi:</p>
            <div className="py-3 px-4 bg-amber-50 rounded-2xl border border-amber-200">
              <p className="text-xl font-extrabold text-sky-900">{student.name}</p>
              <p className="text-xs font-semibold text-slate-600">
                Kelas {student.className} · No. Absen {student.absentNumber}
              </p>
            </div>
            <p className="text-sm text-slate-700">
              Telah menyelesaikan seluruh pembelajaran dan evaluasi Dars 1, Dars 2, dan Dars 3 dengan tekun.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
              >
                Cetak Sertifikat
              </button>
              <button
                type="button"
                onClick={() => setShowCertificate(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="flex items-center justify-center gap-1 text-xs text-amber-700">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مَنْ جَدَّ وَجَدَ</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
