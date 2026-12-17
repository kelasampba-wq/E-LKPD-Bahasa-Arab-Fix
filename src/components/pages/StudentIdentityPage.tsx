import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { signInWithPopup } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Cloud, Loader2, LogIn } from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { CLASS_OPTIONS, ClassName, LevelId, StudentProfile } from '../../types/elkpd';
import { saveStudentProfile } from '../../services/firestoreService';

interface StudentIdentityPageProps {
  firebaseUser: User | null;
  existingProfile: StudentProfile | null;
  onBackCover: () => void;
  onCompleted: (profile: StudentProfile) => void;
}

export const StudentIdentityPage: React.FC<StudentIdentityPageProps> = ({
  firebaseUser,
  existingProfile,
  onBackCover,
  onCompleted,
}) => {
  const [name, setName] = useState(existingProfile?.name || firebaseUser?.displayName || '');
  const [className, setClassName] = useState<ClassName>(existingProfile?.className || 'VII A');
  const [absentNumber, setAbsentNumber] = useState(existingProfile?.absentNumber || '');
  const [avatar, setAvatar] = useState<'girl' | 'boy'>(existingProfile?.avatar || 'girl');
  const [preferredLevel, setPreferredLevel] = useState<LevelId>(existingProfile?.preferredLevel || 'low');
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (existingProfile) {
      setName(existingProfile.name);
      setClassName(existingProfile.className);
      setAbsentNumber(existingProfile.absentNumber);
      setAvatar(existingProfile.avatar);
      setPreferredLevel(existingProfile.preferredLevel);
    } else if (firebaseUser?.displayName && !name) {
      setName(firebaseUser.displayName);
    }
  }, [existingProfile, firebaseUser]);

  const handleGoogleConnect = async () => {
    setErrorMsg('');
    setLoadingAuth(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungkan akun Google.';
      setErrorMsg(msg);
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!firebaseUser) {
      setErrorMsg('Silakan hubungkan akun Google terlebih dahulu agar nilai dan progres tersimpan permanen.');
      return;
    }

    const trimmedName = name.trim();
    const trimmedAbsent = absentNumber.trim();
    if (!trimmedName || !trimmedAbsent) {
      setErrorMsg('Nama lengkap dan nomor absen wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveStudentProfile({
        uid: firebaseUser.uid,
        name: trimmedName.slice(0, 120),
        className,
        absentNumber: trimmedAbsent.slice(0, 20),
        avatar,
        preferredLevel,
      });
      onCompleted(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan identitas siswa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-[#FFFDF7] to-emerald-50 py-8 px-4 sm:px-6 flex flex-col justify-center">
      <div className="max-w-2xl w-full mx-auto space-y-6 animate-page-enter">
        <button
          type="button"
          onClick={onBackCover}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-800 hover:text-sky-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Sampul</span>
        </button>

        <div className="bg-white border border-sky-200 rounded-3xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="font-arabic-display text-2xl font-bold text-sky-700">بَيَانَاتُ الطَّالِبِ</p>
            <h1 className="text-2xl font-extrabold text-slate-900">Identitas Siswa Kelas VII MTs</h1>
            <p className="text-sm text-slate-600">
              Isi datamu dengan benar agar seluruh aktivitas belajar dan nilai evaluasi tersimpan otomatis.
            </p>
          </div>

          {/* Step 1: Online Cloud Sync via Google Auth */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Cloud className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-slate-800">
                  {firebaseUser ? 'Akun Belajar Terhubung ke Database Online' : 'Hubungkan Akun Penyimpanan Online'}
                </p>
                <p className="text-xs text-slate-600">
                  {firebaseUser
                    ? `Masuk sebagai ${firebaseUser.email || firebaseUser.displayName}. Progres aman di semua perangkat.`
                    : 'Diperlukan agar progres dan hasil evaluasimu tersimpan permanen.'}
                </p>
              </div>
            </div>

            {firebaseUser ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>Terhubung</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleConnect}
                disabled={loadingAuth}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
              >
                {loadingAuth ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                <span>Hubungkan Akun Google</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Avatar Choice */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Pilih Karakter Siswa</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setAvatar('girl')}
                  className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition-all cursor-pointer ${
                    avatar === 'girl'
                      ? 'border-pink-400 bg-pink-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-pink-200'
                  }`}
                >
                  <img
                    src="/src/assets/images/student_avatar_girl_1797511138518.jpg"
                    alt="Karakter Siswi Muslim"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-white shadow-xs"
                  />
                  <div className="text-left">
                    <p className="font-bold text-sm text-slate-800">Siswi</p>
                    <p className="text-xs text-slate-500">Muslimah berhijab</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAvatar('boy')}
                  className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition-all cursor-pointer ${
                    avatar === 'boy'
                      ? 'border-sky-400 bg-sky-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-sky-200'
                  }`}
                >
                  <img
                    src="/src/assets/images/student_avatar_boy_1797511137291.jpg"
                    alt="Karakter Siswa Muslim"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-white shadow-xs"
                  />
                  <div className="text-left">
                    <p className="font-bold text-sm text-slate-800">Siswa</p>
                    <p className="text-xs text-slate-500">Baju koko &amp; peci</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label htmlFor="student-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                1. Nama Lengkap
              </label>
              <input
                id="student-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ahmad Fauzan atau Aisyah Putri"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm"
              />
            </div>

            {/* Class & Absent Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="student-class" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  2. Kelas
                </label>
                <select
                  id="student-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value as ClassName)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm bg-white"
                >
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="student-absent" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  3. Nomor Absen
                </label>
                <input
                  id="student-absent"
                  type="text"
                  required
                  maxLength={20}
                  value={absentNumber}
                  onChange={(e) => setAbsentNumber(e.target.value)}
                  placeholder="Contoh: 07"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Initial Level Preference */}
            <div>
              <span className="block text-sm font-semibold text-slate-700 mb-1.5">
                4. Pilih Tingkat Kemampuan Awal (Dapat Diubah Kapan Saja)
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'low' as LevelId, label: 'Low', sub: 'Dasar', cls: 'border-sky-300 bg-sky-50 text-sky-900' },
                  { id: 'middle' as LevelId, label: 'Middle', sub: 'Menengah', cls: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
                  { id: 'high' as LevelId, label: 'High', sub: 'Mahir', cls: 'border-orange-300 bg-orange-50 text-orange-900' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setPreferredLevel(lvl.id)}
                    className={`p-3 rounded-xl border-2 text-center transition-all cursor-pointer ${
                      preferredLevel === lvl.id ? `${lvl.cls} shadow-xs` : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <p className="font-bold text-sm">{lvl.label}</p>
                    <p className="text-xs opacity-80">{lvl.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-700 hover:to-emerald-700 text-white font-extrabold text-base tracking-wide shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Menyimpan Identitas...' : 'MASUK'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
