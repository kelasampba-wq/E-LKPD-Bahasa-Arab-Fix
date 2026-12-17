import React from 'react';
import { Award, CheckCircle2, MessageSquareText } from 'lucide-react';
import { DARS_LIST, LEVEL_META } from '../../data/curriculum';
import { EvaluationRecord, StudentProfile } from '../../types/elkpd';

interface StudentResultsPageProps {
  student: StudentProfile;
  evaluationsMap: Record<string, EvaluationRecord>;
}

export const StudentResultsPage: React.FC<StudentResultsPageProps> = ({ student, evaluationsMap }) => {
  const records = Object.values(evaluationsMap).sort((a, b) => a.darsId - b.darsId);

  return (
    <div className="space-y-8 animate-page-enter">
      <div className="bg-white border border-sky-200 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-arabic-display text-xl font-bold text-sky-700">نَتَائِجُ التَّعَلُّمِ</p>
          <h1 className="text-2xl font-extrabold text-slate-900">Hasil Belajar {student.name}</h1>
          <p className="text-sm text-slate-600">
            Kelas {student.className} · No. Absen {student.absentNumber} · Data tersinkronisasi dari database online
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold">
          <Award className="w-5 h-5 text-emerald-600" />
          <span className="tabular-nums">{records.length} Catatan Evaluasi</span>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-2">
          <p className="text-base font-bold text-slate-800">Belum Ada Hasil Evaluasi</p>
          <p className="text-sm text-slate-500">
            Kerjakan evaluasi pada Dars 1, 2, atau 3 untuk melihat kartu nilai dan grafik perkembanganmu di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {records.map((rec) => {
            const darsInfo = DARS_LIST.find((d) => d.id === rec.darsId);
            const lvlMeta = LEVEL_META[rec.level];
            const skills = [
              { label: "Istima'", score: rec.istimaScore, done: rec.istimaSubmitted, color: 'bg-sky-500' },
              { label: 'Kalam', score: rec.kalamScore, done: rec.kalamSubmitted, color: 'bg-amber-500' },
              { label: 'Qiraah', score: rec.qiraahScore, done: rec.qiraahSubmitted, color: 'bg-emerald-500' },
              { label: 'Kitabah', score: rec.kitabahScore, done: rec.kitabahSubmitted, color: 'bg-rose-500' },
            ];

            return (
              <div key={rec.id || `${rec.darsId}-${rec.level}`} className="bg-white border border-sky-200 rounded-3xl p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500">
                      Dars {rec.darsId} · Level {lvlMeta.label} ({lvlMeta.arabicLabel})
                    </p>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {darsInfo?.indonesianTheme}
                    </h2>
                  </div>

                  <div className="px-4 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-center">
                    <p className="text-xs font-semibold text-sky-700">Rata-rata 4 Maharah</p>
                    <p className="text-2xl font-extrabold text-sky-900 tabular-nums">{rec.averageScore}</p>
                  </div>
                </div>

                {/* 4 Score Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {skills.map((s) => (
                    <div key={s.label} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/60 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>{s.label}</span>
                        {s.done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                        {s.done ? s.score : '—'}
                      </p>
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.done ? s.score : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {rec.kalamNeedsReview && (
                  <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
                    Catatan: Nilai pelafalan Kalam ditandai untuk ditinjau langsung oleh guru.
                  </p>
                )}

                {rec.teacherNote && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                    <MessageSquareText className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-emerald-900">Catatan Guru</p>
                      <p className="text-sm text-emerald-950 mt-0.5">{rec.teacherNote}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
