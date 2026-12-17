import React from 'react';
import { BookOpen, GraduationCap, Pencil, Ruler, Star, UserCheck } from 'lucide-react';
import { Footer } from '../layout/Footer';

interface CoverPageProps {
  onStartLearning: () => void;
  onOpenTeacherPortal: () => void;
}

export const CoverPage: React.FC<CoverPageProps> = ({ onStartLearning, onOpenTeacherPortal }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-sky-100 via-[#FFFDF6] to-emerald-50 relative overflow-hidden">
      {/* Pastel floating decorative scenery */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft Rainbow Arc */}
        <svg
          className="absolute -top-12 right-6 w-72 h-44 opacity-50 animate-float-gentle"
          viewBox="0 0 300 160"
        >
          <path d="M20 150 A130 130 0 0 1 280 150" fill="none" stroke="#FBCFE8" strokeWidth="14" strokeLinecap="round" />
          <path d="M38 150 A112 112 0 0 1 262 150" fill="none" stroke="#FDE68A" strokeWidth="14" strokeLinecap="round" />
          <path d="M56 150 A94 94 0 0 1 244 150" fill="none" stroke="#A7F3D0" strokeWidth="14" strokeLinecap="round" />
          <path d="M74 150 A76 76 0 0 1 226 150" fill="none" stroke="#BAE6FD" strokeWidth="14" strokeLinecap="round" />
        </svg>

        {/* Floating Clouds */}
        <svg className="absolute top-20 left-8 w-36 h-20 text-white/90 animate-float-cloud" viewBox="0 0 160 80">
          <path
            fill="currentColor"
            d="M35 65h90a20 20 0 0 0 3-39.8A28 28 0 0 0 74 18a24 24 0 0 0-43 12.2A18 18 0 0 0 35 65z"
          />
        </svg>
        <svg
          className="hidden md:block absolute bottom-44 left-12 w-40 h-24 text-white/80 animate-float-cloud"
          style={{ animationDelay: '2s' }}
          viewBox="0 0 160 80"
        >
          <path
            fill="currentColor"
            d="M35 65h90a20 20 0 0 0 3-39.8A28 28 0 0 0 74 18a24 24 0 0 0-43 12.2A18 18 0 0 0 35 65z"
          />
        </svg>

        {/* Twinkling Stars & School Supplies */}
        <Star className="absolute top-32 left-1/3 w-6 h-6 text-amber-400 fill-amber-300 animate-twinkle" />
        <Star
          className="absolute top-52 right-1/4 w-5 h-5 text-rose-300 fill-rose-200 animate-twinkle"
          style={{ animationDelay: '1.2s' }}
        />
        <Pencil className="hidden lg:block absolute bottom-52 right-14 w-9 h-9 text-amber-500 animate-float-gentle" />
        <Ruler
          className="hidden lg:block absolute top-64 left-10 w-8 h-8 text-sky-400 animate-float-gentle"
          style={{ animationDelay: '1.5s' }}
        />
      </div>

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="text-lg font-extrabold tracking-tight text-sky-900 whitespace-nowrap shrink-0">
          E-LKPD Bahasa Arab VII
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#sampul" className="hover:text-sky-800 transition-colors whitespace-nowrap shrink-0">
            Sampul Buku
          </a>
          <a href="#keunggulan" className="hover:text-sky-800 transition-colors whitespace-nowrap shrink-0">
            Diferensiasi
          </a>
          <a href="#maharah" className="hover:text-sky-800 transition-colors whitespace-nowrap shrink-0">
            4 Maharah
          </a>
        </nav>

        <button
          type="button"
          onClick={onOpenTeacherPortal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 border border-sky-200 text-sky-900 hover:bg-sky-50 text-xs font-semibold shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserCheck className="w-4 h-4 text-sky-700" aria-hidden="true" />
          <span>Portal Guru</span>
        </button>
      </header>

      {/* Main Book Cover Hero */}
      <main id="sampul" className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 pt-4 pb-10 flex flex-col justify-center">
        <div className="bg-white/90 backdrop-blur-xs border-2 border-sky-200/80 rounded-[2rem] shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left / Arabic Cover Typography & Primary CTA */}
            <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center items-center text-center bg-gradient-to-br from-sky-50/80 via-white to-amber-50/60 space-y-5">
              {/* Exact Cover Arabic Lines (Verbatim Spelling & Harakat) */}
              <h1 className="font-arabic-display text-5xl sm:text-6xl font-extrabold text-sky-600 drop-shadow-xs animate-float-gentle">
                هَيَّا نَتَعَلَّمُ!
              </h1>

              <p className="font-arabic-deco text-3xl sm:text-4xl font-bold text-rose-600 leading-relaxed">
                الْكِتَابُ الإِضَافِيُّ الإِلِكْتُرُونِيُّ
              </p>

              <p className="font-arabic text-2xl sm:text-3xl font-bold text-emerald-800">
                لِتَعْلِيمِ اللُّغَةِ الْعَرَبِيَّةِ
              </p>

              <p className="font-arabic text-xl sm:text-2xl font-semibold text-amber-800">
                لِلصَّفِّ السَّابِعِ بِالْمَدْرَسَةِ الْمُتَوَسِّطَةِ
              </p>

              <div className="w-full pt-3 flex justify-center items-center gap-4">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 active:scale-[0.98] text-white shadow-md hover:shadow-lg transition-all cursor-pointer flex flex-col items-center justify-center text-center"
                >
                  <span className="font-arabic-display text-2xl font-bold leading-snug">ابدأ التعلم</span>
                  <span className="text-sm font-extrabold tracking-wide">MULAI BELAJAR</span>
                </button>
              </div>
            </div>

            {/* Right / Cartoon Illustration Showcase */}
            <div className="lg:col-span-6 relative bg-gradient-to-tr from-amber-50 via-pink-50/60 to-sky-100/70 p-6 sm:p-8 flex flex-col justify-center items-center">
              <div className="relative w-full max-w-lg rounded-3xl overflow-hidden border-4 border-white shadow-md">
                <img
                  src="/src/assets/images/cover_hero_students_1797511137723.jpg"
                  alt="Ilustrasi siswa dan siswi Muslim belajar bahasa Arab bersama buku terbuka dan perlengkapan sekolah"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover"
                />
              </div>
              <p className="mt-4 text-xs sm:text-sm text-slate-600 text-center max-w-md">
                Media E-LKPD Interaktif Berbasis Pembelajaran Berdiferensiasi untuk Kelas VII Madrasah Tsanawiyah
              </p>
            </div>
          </div>
        </div>

        {/* Highlights Strip Below Cover */}
        <section id="keunggulan" className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-sky-50 border border-sky-200 rounded-3xl p-6 space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <GraduationCap className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-sky-950">3 Level Berdiferensiasi</h2>
            <p className="text-sm text-slate-600">
              Materi, latihan, dan evaluasi disesuaikan secara nyata untuk tingkat Low, Middle, dan High.
            </p>
          </div>

          <div id="maharah" className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-emerald-950">4 Keterampilan Bahasa Arab</h2>
            <p className="text-sm text-slate-600">
              Melatih Istima&apos; dengan audio jernih, Kalam bersama AI, Qiraah interaktif, dan Kitabah RTL.
            </p>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-3xl p-6 space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center">
              <Star className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-orange-950">Rekap Nilai Online Otomatis</h2>
            <p className="text-sm text-slate-600">
              Progres belajar tersimpan aman di database online dan terhubung langsung dengan dashboard guru.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
