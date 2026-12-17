import React, { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { CLASS_OPTIONS, ClassName, LevelId, StudentProfile } from '../../types/elkpd';
import { saveStudentProfile } from '../../services/firestoreService';

interface StudentProfilePageProps {
  student: StudentProfile;
  onUpdated: (profile: StudentProfile) => void;
}

export const StudentProfilePage: React.FC<StudentProfilePageProps> = ({ student, onUpdated }) => {
  const [name, setName] = useState(student.name);
  const [className, setClassName] = useState<ClassName>(student.className);
  const [absentNumber, setAbsentNumber] = useState(student.absentNumber);
  const [avatar, setAvatar] = useState<'girl' | 'boy'>(student.avatar);
  const [preferredLevel, setPreferredLevel] = useState<LevelId>(student.preferredLevel);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !absentNumber.trim()) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await saveStudentProfile({
        uid: student.uid,
        name: name.trim().slice(0, 120),
        className,
        absentNumber: absentNumber.trim().slice(0, 20),
        avatar,
        preferredLevel,
      });
      onUpdated(updated);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-page-enter">
      <div className="bg-white border border-sky-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-4">
          <img
            src={
              avatar === 'girl'
                ? '/src/assets/images/student_avatar_girl_1797511138518.jpg'
                : '/src/assets/images/student_avatar_boy_1797511137291.jpg'
            }
            alt={student.name}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover border-4 border-sky-100"
          />
          <div>
            <p className="font-arabic-display text-xl font-bold text-sky-700">مِلَفُّ الطَّالِبِ</p>
            <h1 className="text-2xl font-extrabold text-slate-900">Profil Siswa</h1>
            <p className="text-xs text-slate-500">Perbarui identitas atau karakter belajarmu di sini.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAvatar('girl')}
              className={`p-3 rounded-2xl border-2 text-sm font-bold cursor-pointer ${
                avatar === 'girl' ? 'border-pink-400 bg-pink-50 text-pink-900' : 'border-slate-200 text-slate-600'
              }`}
            >
              Karakter Siswi
            </button>
            <button
              type="button"
              onClick={() => setAvatar('boy')}
              className={`p-3 rounded-2xl border-2 text-sm font-bold cursor-pointer ${
                avatar === 'boy' ? 'border-sky-400 bg-sky-50 text-sky-900' : 'border-slate-200 text-slate-600'
              }`}
            >
              Karakter Siswa
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Kelas</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value as ClassName)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Nomor Absen</label>
              <input
                type="text"
                required
                value={absentNumber}
                onChange={(e) => setAbsentNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Level Default</label>
            <select
              value={preferredLevel}
              onChange={(e) => setPreferredLevel(e.target.value as LevelId)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="low">Low (المستوى المنخفض)</option>
              <option value="middle">Middle (المستوى المتوسط)</option>
              <option value="high">High (المستوى المرتفع)</option>
            </select>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>Profil berhasil diperbarui di database online.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
