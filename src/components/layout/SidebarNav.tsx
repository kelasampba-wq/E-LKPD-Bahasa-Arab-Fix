import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  Menu,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { AppView, DarsId, LevelId, StudentProfile } from '../../types/elkpd';
import { DARS_LIST, LEVEL_META } from '../../data/curriculum';

interface SidebarNavProps {
  student: StudentProfile;
  activeView: AppView;
  activeDarsId: DarsId;
  activeLevel: LevelId;
  overallProgressPct: number;
  onNavigate: (view: AppView) => void;
  onSelectDars: (darsId: DarsId) => void;
  onOpenDictionary: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  student,
  activeView,
  activeDarsId,
  activeLevel,
  overallProgressPct,
  onNavigate,
  onSelectDars,
  onOpenDictionary,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore if fullscreen blocked by browser
    }
  };

  const avatarSrc =
    student.avatar === 'girl'
      ? '/src/assets/images/student_avatar_girl_1797511138518.jpg'
      : '/src/assets/images/student_avatar_boy_1797511137291.jpg';

  const levelMeta = LEVEL_META[activeLevel];

  const navContent = (
    <div className="flex flex-col h-full justify-between p-4 space-y-6">
      <div className="space-y-5">
        {/* Student Compact Card */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-sky-50/90 border border-sky-200">
          <img
            src={avatarSrc}
            alt={student.name}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{student.name}</p>
            <p className="text-xs text-slate-600 truncate">
              {student.className} · Absen {student.absentNumber}
            </p>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="px-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Progres Belajar</span>
            <span className="tabular-nums text-sky-700">{overallProgressPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${overallProgressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Level Aktif: <span className={`font-semibold ${levelMeta.textClass}`}>{levelMeta.label}</span>
          </p>
        </div>

        {/* Primary Nav */}
        <nav className="space-y-1" aria-label="Menu Utama Siswa">
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              activeView === 'dashboard'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Dashboard Siswa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('results');
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              activeView === 'results'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-50'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Hasil Belajar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenDictionary();
              setMobileOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-amber-50 transition-colors cursor-pointer"
          >
            <BookMarked className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Kamus Mufradat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('profile');
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              activeView === 'profile'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-50'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Profil Siswa</span>
          </button>
        </nav>

        {/* Quick Dars Switcher */}
        <div className="pt-2 border-t border-slate-100 space-y-1.5">
          <p className="px-2 text-xs font-bold text-slate-400">Daftar Pelajaran</p>
          {DARS_LIST.map((d) => {
            const isSelected = activeDarsId === d.id && (activeView === 'learn' || activeView === 'evaluate');
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  onSelectDars(d.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">
                  Dars {d.id}: {d.indonesianTheme}
                </span>
                <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Utilities */}
      <div className="pt-4 border-t border-slate-100 space-y-2">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigate('teacher');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 transition-colors cursor-pointer"
        >
          <UserCheck className="w-4 h-4" />
          <span>Dashboard Guru</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigate('cover');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <Award className="w-4 h-4" />
          <span>Halaman Sampul</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-sky-100 px-4 py-3 flex items-center justify-between no-print">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl bg-sky-50 text-sky-800 hover:bg-sky-100 cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-arabic-display text-lg font-bold text-sky-900">
          الْكِتَابُ الإِضَافِيُّ الإِلِكْتُرُونِيُّ
        </span>
        <button
          type="button"
          onClick={onOpenDictionary}
          className="p-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
          aria-label="Buka Kamus Mufradat"
        >
          <BookMarked className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl overflow-y-auto z-10">
            <div className="flex items-center justify-between px-4 pt-4">
              <span className="text-sm font-bold text-sky-900">Navigasi Belajar</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-white border-r border-sky-100 sticky top-0 h-screen overflow-y-auto no-print">
        {navContent}
      </aside>
    </>
  );
};
