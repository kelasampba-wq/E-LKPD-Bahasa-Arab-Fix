import React, { useEffect, useMemo, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { downloadXlsxSheet } from '../../utils/xlsxExport';
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Printer,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../../firebase';
import { CLASS_OPTIONS, EvaluationRecord, StudentProfile } from '../../types/elkpd';
import {
  teacherFetchAllEvaluations,
  teacherFetchAllStudents,
  teacherUpdateEvaluationGrade,
} from '../../services/firestoreService';

interface TeacherDashboardProps {
  firebaseUser: User | null;
  onBack: () => void;
}

function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyTs = ts as any;
  const date = typeof anyTs.toDate === 'function' ? anyTs.toDate() : new Date(ts as string);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ firebaseUser, onBack }) => {
  // Teacher backend session token stored ONLY in React memory
  const [teacherToken, setTeacherToken] = useState<string | null>(null);
  const [teacherUsername, setTeacherUsername] = useState<string>('');

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  // Filters & sorting
  const [searchName, setSearchName] = useState('');
  const [filterClass, setFilterClass] = useState<string>('ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [filterDars, setFilterDars] = useState<string>('ALL');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  // Detail & grading modal
  const [selectedEval, setSelectedEval] = useState<EvaluationRecord | null>(null);
  const [editKalamScore, setEditKalamScore] = useState<number>(0);
  const [editKitabahScore, setEditKitabahScore] = useState<number>(0);
  const [editNeedsReview, setEditNeedsReview] = useState<boolean>(false);
  const [editTeacherNote, setEditTeacherNote] = useState<string>('');
  const [savingGrade, setSavingGrade] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  const isTeacherAuthenticated = Boolean(teacherToken);
  const isGoogleAdminConnected = Boolean(firebaseUser && firebaseUser.emailVerified);

  const loadFirestoreData = async () => {
    if (!firebaseUser) return;
    setLoadingData(true);
    setDataError('');
    try {
      const [evs, studs] = await Promise.all([teacherFetchAllEvaluations(), teacherFetchAllStudents()]);
      setEvaluations(evs);
      setStudents(studs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data Firestore.';
      if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
        setDataError(
          'Akun Google yang sedang masuk bukan akun Admin Guru (kelasampba@gmail.com). Masuk dengan akun Google guru untuk mengakses seluruh rekap nilai.'
        );
      } else {
        setDataError(msg);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isTeacherAuthenticated && isGoogleAdminConnected) {
      loadFirestoreData();
    }
  }, [isTeacherAuthenticated, firebaseUser?.uid]);

  const handleTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/teacher/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Login gagal.');
        return;
      }
      setTeacherToken(data.token);
      setTeacherUsername(data.username);
    } catch {
      setLoginError('Gagal menghubungi server autentikasi.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleGoogleAdminConnect = async () => {
    setDataError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    }
  };

  const handleLogout = async () => {
    setTeacherToken(null);
    setTeacherUsername('');
    setEvaluations([]);
    setStudents([]);
  };

  const filteredRows = useMemo(() => {
    const q = searchName.trim().toLowerCase();
    return evaluations
      .filter((row) => {
        if (q && !row.studentName.toLowerCase().includes(q)) return false;
        if (filterClass !== 'ALL' && row.className !== filterClass) return false;
        if (filterLevel !== 'ALL' && row.level !== filterLevel) return false;
        if (filterDars !== 'ALL' && String(row.darsId) !== filterDars) return false;
        return true;
      })
      .sort((a, b) => (sortDir === 'desc' ? b.averageScore - a.averageScore : a.averageScore - b.averageScore));
  }, [evaluations, searchName, filterClass, filterLevel, filterDars, sortDir]);

  // Analytics metrics
  const analytics = useMemo(() => {
    const totalRecords = filteredRows.length;
    const completedCount = filteredRows.filter(
      (r) => r.istimaSubmitted && r.kalamSubmitted && r.qiraahSubmitted && r.kitabahSubmitted
    ).length;

    const avgMaharah = {
      istima: totalRecords ? Math.round((filteredRows.reduce((s, r) => s + r.istimaScore, 0) / totalRecords) * 10) / 10 : 0,
      kalam: totalRecords ? Math.round((filteredRows.reduce((s, r) => s + r.kalamScore, 0) / totalRecords) * 10) / 10 : 0,
      qiraah: totalRecords ? Math.round((filteredRows.reduce((s, r) => s + r.qiraahScore, 0) / totalRecords) * 10) / 10 : 0,
      kitabah: totalRecords ? Math.round((filteredRows.reduce((s, r) => s + r.kitabahScore, 0) / totalRecords) * 10) / 10 : 0,
    };

    const classAverages = CLASS_OPTIONS.map((cls) => {
      const rows = filteredRows.filter((r) => r.className === cls);
      const avg = rows.length ? Math.round((rows.reduce((s, r) => s + r.averageScore, 0) / rows.length) * 10) / 10 : 0;
      return { className: cls, avg, count: rows.length };
    }).filter((c) => c.count > 0);

    const darsAverages = [1, 2, 3].map((d) => {
      const rows = filteredRows.filter((r) => r.darsId === d);
      const avg = rows.length ? Math.round((rows.reduce((s, r) => s + r.averageScore, 0) / rows.length) * 10) / 10 : 0;
      return { darsLabel: `Dars ${d}`, avg, count: rows.length };
    });

    return { totalRecords, completedCount, avgMaharah, classAverages, darsAverages };
  }, [filteredRows]);

  const exportExcel = () => {
    const rows = filteredRows.map((r, idx) => ({
      'No.': idx + 1,
      'Nama Siswa': r.studentName,
      Kelas: r.className,
      'No. Absen': r.absentNumber,
      Level: r.level.toUpperCase(),
      Dars: `Dars ${r.darsId}`,
      "Istima'": r.istimaScore,
      Kalam: r.kalamScore,
      Qiraah: r.qiraahScore,
      Kitabah: r.kitabahScore,
      'Rata-rata': r.averageScore,
      Status:
        r.istimaSubmitted && r.kalamSubmitted && r.qiraahSubmitted && r.kitabahSubmitted ? 'Selesai' : 'Sebagian',
      'Catatan Guru': r.teacherNote || '',
      'Waktu Pengumpulan': formatTimestamp(r.submittedAt),
    }));
    downloadXlsxSheet(
      `rekap_nilai_elkpd_arab_${new Date().toISOString().slice(0, 10)}.xlsx`,
      'Rekap Nilai E-LKPD',
      rows
    );
  };

  const exportCSV = () => {
    const headers = [
      'No.',
      'Nama Siswa',
      'Kelas',
      'No. Absen',
      'Level',
      'Dars',
      "Istima'",
      'Kalam',
      'Qiraah',
      'Kitabah',
      'Rata-rata',
      'Catatan Guru',
      'Waktu Pengumpulan',
    ];
    const lines = filteredRows.map((r, idx) =>
      [
        idx + 1,
        `"${r.studentName.replace(/"/g, '""')}"`,
        r.className,
        r.absentNumber,
        r.level.toUpperCase(),
        `Dars ${r.darsId}`,
        r.istimaScore,
        r.kalamScore,
        r.qiraahScore,
        r.kitabahScore,
        r.averageScore,
        `"${(r.teacherNote || '').replace(/"/g, '""')}"`,
        `"${formatTimestamp(r.submittedAt)}"`,
      ].join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap_nilai_elkpd_arab_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openInspect = (rec: EvaluationRecord) => {
    setSelectedEval(rec);
    setEditKalamScore(rec.kalamScore);
    setEditKitabahScore(rec.kitabahScore);
    setEditNeedsReview(rec.kalamNeedsReview);
    setEditTeacherNote(rec.teacherNote || '');
    setSaveSuccessMsg('');
  };

  const handleSaveGrade = async () => {
    if (!selectedEval || !selectedEval.id) return;
    setSavingGrade(true);
    setSaveSuccessMsg('');
    try {
      const updated = await teacherUpdateEvaluationGrade(selectedEval.id, selectedEval, {
        kalamScore: editKalamScore,
        kitabahScore: editKitabahScore,
        kalamNeedsReview: editNeedsReview,
        teacherNote: editTeacherNote,
        kalamResponses: selectedEval.kalamResponses,
        kitabahResponses: selectedEval.kitabahResponses,
      });
      setEvaluations((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      setSelectedEval(updated);
      setSaveSuccessMsg('Nilai dan catatan guru berhasil disimpan ke database.');
    } finally {
      setSavingGrade(false);
    }
  };

  if (!isTeacherAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-emerald-50 py-10 px-4 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto space-y-6 animate-page-enter">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-sky-800 hover:text-sky-950 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Halaman Utama</span>
          </button>

          <div className="bg-white border border-sky-200 rounded-3xl p-8 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <p className="font-arabic-display text-2xl font-bold text-sky-800">لَوْحَةُ الْمُعَلِّمِ</p>
              <h1 className="text-xl font-extrabold text-slate-900">Portal Khusus Guru</h1>
              <p className="text-xs text-slate-600">
                Masuk untuk memantau progres siswa, mengoreksi nilai Kalam &amp; Kitabah, serta mengunduh rekap nilai.
              </p>
            </div>

            <form onSubmit={handleTeacherLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Username Guru</label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Masukkan username guru"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 outline-none text-sm"
                />
              </div>

              {loginError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {loggingIn ? 'Memverifikasi...' : 'Masuk Dashboard Guru'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FBFF] py-6 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <header className="max-w-7xl mx-auto bg-white border border-sky-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 cursor-pointer"
              title="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Dashboard Guru &amp; Rekap Hasil Belajar
              </h1>
              <p className="text-xs text-slate-600">
                Masuk sebagai <strong>{teacherUsername}</strong> · Total siswa terdaftar:{' '}
                <strong className="tabular-nums">{students.length}</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadFirestoreData}
            disabled={loadingData || !firebaseUser}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>

          <button
            type="button"
            onClick={exportExcel}
            disabled={filteredRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Unduh Excel</span>
          </button>

          <button
            type="button"
            onClick={exportCSV}
            disabled={filteredRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto space-y-6">
        {/* Google Admin Connection Gate for Firestore RBAC */}
        {!firebaseUser ? (
          <div className="bg-white border border-sky-200 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Hubungkan Akun Google Admin Guru</h2>
              <p className="text-xs text-slate-600">
                Untuk membaca seluruh data evaluasi siswa dari Firestore secara aman, hubungkan akun Google guru (kelasampba@gmail.com).
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoogleAdminConnect}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>Hubungkan Google Admin</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-500 px-1 no-print">
            <span>Database Firestore terhubung sebagai: {firebaseUser.email}</span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="text-sky-700 hover:underline font-semibold cursor-pointer"
            >
              Ganti Akun Google
            </button>
          </div>
        )}

        {dataError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-semibold text-rose-800">
            {dataError}
          </div>
        )}

        {/* KPI & Visual Analytics Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Summary Stats */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-4">
            <div className="bg-white border border-sky-200 rounded-2xl p-4 space-y-1">
              <p className="text-xs font-semibold text-slate-500">Total Evaluasi</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{analytics.totalRecords}</p>
            </div>
            <div className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-1">
              <p className="text-xs font-semibold text-slate-500">Selesai Lengkap (4/4)</p>
              <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">{analytics.completedCount}</p>
            </div>
            <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-1 col-span-2">
              <p className="text-xs font-semibold text-slate-500 mb-2">Perkembangan Rata-rata per Dars</p>
              <div className="grid grid-cols-3 gap-2">
                {analytics.darsAverages.map((d) => (
                  <div key={d.darsLabel} className="bg-amber-50/70 rounded-xl p-2.5 text-center">
                    <p className="text-[11px] font-bold text-amber-900">{d.darsLabel}</p>
                    <p className="text-lg font-extrabold text-slate-900 tabular-nums">{d.avg}</p>
                    <p className="text-[10px] text-slate-500 tabular-nums">{d.count} data</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chart 1: 4 Maharah Comparison */}
          <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">Perbandingan Rata-rata 4 Maharah</h3>
            <div className="space-y-3 pt-1">
              {[
                { label: "Istima'", val: analytics.avgMaharah.istima, cls: 'bg-sky-500' },
                { label: 'Kalam', val: analytics.avgMaharah.kalam, cls: 'bg-amber-500' },
                { label: 'Qiraah', val: analytics.avgMaharah.qiraah, cls: 'bg-emerald-500' },
                { label: 'Kitabah', val: analytics.avgMaharah.kitabah, cls: 'bg-rose-500' },
              ].map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{m.label}</span>
                    <span className="tabular-nums text-slate-900">{m.val}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${m.cls}`} style={{ width: `${m.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chart 2: Class Averages */}
          <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">Rata-rata Nilai per Kelas</h3>
            {analytics.classAverages.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">Belum ada data evaluasi kelas.</p>
            ) : (
              <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
                {analytics.classAverages.map((c) => (
                  <div key={c.className} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        {c.className} ({c.count})
                      </span>
                      <span className="tabular-nums text-sky-900">{c.avg}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-sky-600" style={{ width: `${c.avg}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section className="bg-white border border-sky-200 rounded-2xl p-4 flex flex-wrap items-center gap-3 no-print">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Cari nama siswa..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-sky-400"
            />
          </div>

          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
          >
            <option value="ALL">Semua Kelas</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
          >
            <option value="ALL">Semua Level</option>
            <option value="low">Low</option>
            <option value="middle">Middle</option>
            <option value="high">High</option>
          </select>

          <select
            value={filterDars}
            onChange={(e) => setFilterDars(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
          >
            <option value="ALL">Semua Dars</option>
            <option value="1">Dars 1</option>
            <option value="2">Dars 2</option>
            <option value="3">Dars 3</option>
          </select>

          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Urut Nilai ({sortDir === 'desc' ? 'Tertinggi' : 'Terendah'})</span>
          </button>
        </section>

        {/* Required Score Recap Table */}
        <section className="bg-white border border-sky-200 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sky-50 border-b border-sky-100 text-xs font-bold text-sky-900">
                  <th className="py-3.5 px-4">No.</th>
                  <th className="py-3.5 px-4">Nama Siswa</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Level</th>
                  <th className="py-3.5 px-4">Dars</th>
                  <th className="py-3.5 px-4 text-right">Istima&apos;</th>
                  <th className="py-3.5 px-4 text-right">Kalam</th>
                  <th className="py-3.5 px-4 text-right">Qiraah</th>
                  <th className="py-3.5 px-4 text-right">Kitabah</th>
                  <th className="py-3.5 px-4 text-right">Rata-rata</th>
                  <th className="py-3.5 px-4 no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loadingData ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-500">
                      <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                      Memuat rekap nilai dari Firestore...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-500">
                      Belum ada hasil evaluasi siswa yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => (
                    <tr key={row.id || `${row.studentUid}-${row.darsId}-${row.level}`} className="hover:bg-sky-50/30">
                      <td className="py-3 px-4 tabular-nums font-semibold text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{row.studentName}</p>
                        <p className="text-[11px] text-slate-500">
                          Absen {row.absentNumber} · {formatTimestamp(row.submittedAt)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{row.className}</td>
                      <td className="py-3 px-4 font-bold uppercase text-slate-700">{row.level}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">Dars {row.darsId}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {row.istimaSubmitted ? row.istimaScore : '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {row.kalamSubmitted ? row.kalamScore : '—'}
                        {row.kalamNeedsReview && (
                          <span className="block text-[10px] font-bold text-amber-700">Perlu Cek</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {row.qiraahSubmitted ? row.qiraahScore : '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {row.kitabahSubmitted ? row.kitabahScore : '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-extrabold text-sky-900">
                        {row.averageScore}
                      </td>
                      <td className="py-3 px-4 no-print">
                        <button
                          type="button"
                          onClick={() => openInspect(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Periksa</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Teacher Inspection & Grading Modal */}
      {selectedEval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl animate-page-enter">
            <div className="px-6 py-4 bg-sky-50 border-b border-sky-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Pemeriksaan Jawaban: {selectedEval.studentName}
                </h2>
                <p className="text-xs text-slate-600">
                  {selectedEval.className} · Absen {selectedEval.absentNumber} · Dars {selectedEval.darsId} (
                  {selectedEval.level.toUpperCase()})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEval(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Kalam Responses */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-amber-900">Transkrip &amp; Penilaian Kalam</h3>
                {selectedEval.kalamResponses && selectedEval.kalamResponses.length > 0 ? (
                  selectedEval.kalamResponses.map((kr, idx) => (
                    <div key={idx} className="rounded-2xl border border-amber-200 bg-amber-50/30 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>Tugas {kr.taskIndex}</span>
                        <span className="tabular-nums">Skor AI: {kr.aiScore}/50</span>
                      </div>
                      <p className="font-arabic text-base font-bold text-slate-800 text-right">{kr.promptArabic}</p>
                      <div className="bg-white rounded-xl p-3 border border-amber-100">
                        <p className="text-xs font-semibold text-slate-500">Jawaban/Transkrip Siswa:</p>
                        <p className="font-arabic text-lg font-bold text-slate-900 text-right">{kr.transcript}</p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Rekaman Audio: {kr.audioAvailable ? 'Tersedia saat pengumpulan' : 'Ketikan / STT teks saja'}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600">{kr.aiFeedback}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Belum ada pengumpulan Kalam.</p>
                )}
              </div>

              {/* Kitabah Responses */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-rose-900">Tulisan &amp; Penilaian Kitabah</h3>
                {selectedEval.kitabahResponses && selectedEval.kitabahResponses.length > 0 ? (
                  selectedEval.kitabahResponses.map((kt, idx) => (
                    <div key={idx} className="rounded-2xl border border-rose-200 bg-rose-50/30 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>Tugas {kt.taskIndex}</span>
                        <span className="tabular-nums">Skor AI: {kt.aiScore}/50</span>
                      </div>
                      <p className="text-xs text-slate-700">{kt.promptText}</p>
                      <div className="bg-white rounded-xl p-3 border border-rose-100">
                        <p className="text-xs font-semibold text-slate-500">Tulisan Siswa:</p>
                        <p className="font-arabic text-lg font-bold text-slate-900 text-right">{kt.studentText}</p>
                      </div>
                      <p className="text-xs text-slate-600">{kt.aiFeedback}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Belum ada pengumpulan Kitabah.</p>
                )}
              </div>

              {/* Teacher Grade Override & Feedback Form */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5 space-y-4">
                <h3 className="text-sm font-extrabold text-sky-900">Koreksi Nilai &amp; Catatan Guru</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nilai Kalam (0–100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={editKalamScore}
                      onChange={(e) => setEditKalamScore(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nilai Kitabah (0–100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={editKitabahScore}
                      onChange={(e) => setEditKitabahScore(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!editNeedsReview}
                    onChange={(e) => setEditNeedsReview(!e.target.checked)}
                    className="rounded"
                  />
                  <span>Tandai pelafalan Kalam sudah diperiksa guru</span>
                </label>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Catatan untuk Siswa</label>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={editTeacherNote}
                    onChange={(e) => setEditTeacherNote(e.target.value)}
                    placeholder="Tuliskan motivasi atau saran perbaikan untuk siswa..."
                    className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                {saveSuccessMsg && (
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{saveSuccessMsg}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingGrade}
                    onClick={handleSaveGrade}
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingGrade ? 'Menyimpan...' : 'Simpan Koreksi Nilai'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
