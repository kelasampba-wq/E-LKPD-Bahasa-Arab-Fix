import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth } from './firebase';
import {
  AppView,
  DarsId,
  EvaluationRecord,
  LearningProgress,
  LevelId,
  MaharahId,
  StudentProfile,
} from './types/elkpd';
import {
  evaluationDocId,
  getAllStudentEvaluations,
  getAllStudentProgress,
  getStudentProfile,
} from './services/firestoreService';
import { DARS_LIST } from './data/curriculum';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SidebarNav } from './components/layout/SidebarNav';
import { Footer } from './components/layout/Footer';
import { CoverPage } from './components/pages/CoverPage';
import { StudentIdentityPage } from './components/pages/StudentIdentityPage';
import { StudentDashboard } from './components/pages/StudentDashboard';
import { DarsWorkspace } from './components/pages/DarsWorkspace';
import { DictionaryModal } from './components/pages/DictionaryModal';
import { StudentProfilePage } from './components/pages/StudentProfilePage';
import { StudentResultsPage } from './components/pages/StudentResultsPage';
import { TeacherDashboard } from './components/pages/TeacherDashboard';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [view, setView] = useState<AppView>('cover');
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [activeDarsId, setActiveDarsId] = useState<DarsId>(1);
  const [activeLevel, setActiveLevel] = useState<LevelId>('low');
  const [activeMaharah, setActiveMaharah] = useState<MaharahId>('istima');
  const [workspaceMode, setWorkspaceMode] = useState<'learn' | 'evaluate'>('learn');

  const [progressMap, setProgressMap] = useState<Record<string, LearningProgress>>({});
  const [evaluationsMap, setEvaluationsMap] = useState<Record<string, EvaluationRecord>>({});
  const [dictionaryOpen, setDictionaryOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        setLoadingProfile(true);
        try {
          const [prof, prog, evals] = await Promise.all([
            getStudentProfile(user.uid),
            getAllStudentProgress(user.uid),
            getAllStudentEvaluations(user.uid),
          ]);
          if (prof) {
            setStudentProfile(prof);
            setActiveLevel(prof.preferredLevel || 'low');
          }
          setProgressMap(prog);
          setEvaluationsMap(evals);
        } catch (err) {
          console.error('Error hydrating student state:', err);
        } finally {
          setLoadingProfile(false);
        }
      } else {
        setStudentProfile(null);
        setProgressMap({});
        setEvaluationsMap({});
      }
    });
    return unsub;
  }, []);

  const handleStartLearning = () => {
    if (firebaseUser && studentProfile) {
      setView('dashboard');
    } else {
      setView('identity');
    }
  };

  const handleIdentityCompleted = async (profile: StudentProfile) => {
    setStudentProfile(profile);
    setActiveLevel(profile.preferredLevel || 'low');
    if (firebaseUser) {
      const [prog, evals] = await Promise.all([
        getAllStudentProgress(firebaseUser.uid),
        getAllStudentEvaluations(firebaseUser.uid),
      ]);
      setProgressMap(prog);
      setEvaluationsMap(evals);
    }
    setView('dashboard');
  };

  const handleOpenActivity = (darsId: DarsId, maharah: MaharahId, mode: 'learn' | 'evaluate') => {
    setActiveDarsId(darsId);
    setActiveMaharah(maharah);
    setWorkspaceMode(mode);
    setView(mode === 'learn' ? 'learn' : 'evaluate');
  };

  // Compute overall progress percentage across 3 Dars for current level (12 evaluations max)
  const overallProgressPct = studentProfile
    ? Math.round(
        (DARS_LIST.reduce((acc, d) => {
          const ev = evaluationsMap[evaluationDocId(studentProfile.uid, d.id, activeLevel)];
          if (!ev) return acc;
          return (
            acc +
            (ev.istimaSubmitted ? 1 : 0) +
            (ev.kalamSubmitted ? 1 : 0) +
            (ev.qiraahSubmitted ? 1 : 0) +
            (ev.kitabahSubmitted ? 1 : 0)
          );
        }, 0) /
          12) *
          100
      )
    : 0;

  if (!authReady || loadingProfile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-sky-50 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
        <p className="text-sm font-semibold text-sky-900">Menyiapkan E-LKPD Bahasa Arab...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {view === 'cover' && (
        <CoverPage
          onStartLearning={handleStartLearning}
          onOpenTeacherPortal={() => setView('teacher')}
        />
      )}

      {view === 'identity' && (
        <StudentIdentityPage
          firebaseUser={firebaseUser}
          existingProfile={studentProfile}
          onBackCover={() => setView('cover')}
          onCompleted={handleIdentityCompleted}
        />
      )}

      {view === 'teacher' && (
        <TeacherDashboard
          firebaseUser={firebaseUser}
          onBack={() => setView(studentProfile ? 'dashboard' : 'cover')}
        />
      )}

      {(view === 'dashboard' || view === 'learn' || view === 'evaluate' || view === 'profile' || view === 'results') &&
        (studentProfile ? (
          <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FBFF]">
            <SidebarNav
              student={studentProfile}
              activeView={view}
              activeDarsId={activeDarsId}
              activeLevel={activeLevel}
              overallProgressPct={overallProgressPct}
              onNavigate={(v) => {
                if (v === 'learn' || v === 'evaluate') {
                  setWorkspaceMode(v);
                }
                setView(v);
              }}
              onSelectDars={(dId) => {
                setActiveDarsId(dId);
                setWorkspaceMode('learn');
                setView('learn');
              }}
              onOpenDictionary={() => setDictionaryOpen(true)}
            />

            <div className="flex-1 flex flex-col min-w-0">
              <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                {view === 'dashboard' && (
                  <StudentDashboard
                    student={studentProfile}
                    activeLevel={activeLevel}
                    onChangeLevel={setActiveLevel}
                    progressMap={progressMap}
                    evaluationsMap={evaluationsMap}
                    onOpenActivity={handleOpenActivity}
                    onOpenResults={() => setView('results')}
                  />
                )}

                {(view === 'learn' || view === 'evaluate') && (
                  <DarsWorkspace
                    student={studentProfile}
                    darsId={activeDarsId}
                    level={activeLevel}
                    maharah={activeMaharah}
                    mode={workspaceMode}
                    progressMap={progressMap}
                    evaluationsMap={evaluationsMap}
                    onChangeLevel={setActiveLevel}
                    onChangeMaharah={setActiveMaharah}
                    onChangeMode={(m) => {
                      setWorkspaceMode(m);
                      setView(m === 'learn' ? 'learn' : 'evaluate');
                    }}
                    onProgressUpdated={(id, prog) => setProgressMap((prev) => ({ ...prev, [id]: prog }))}
                    onEvaluationSaved={(id, rec) => setEvaluationsMap((prev) => ({ ...prev, [id]: rec }))}
                    onBackDashboard={() => setView('dashboard')}
                  />
                )}

                {view === 'profile' && (
                  <StudentProfilePage
                    student={studentProfile}
                    onUpdated={(updated) => {
                      setStudentProfile(updated);
                      setActiveLevel(updated.preferredLevel);
                    }}
                  />
                )}

                {view === 'results' && (
                  <StudentResultsPage student={studentProfile} evaluationsMap={evaluationsMap} />
                )}
              </main>

              <Footer />
            </div>

            <DictionaryModal open={dictionaryOpen} onClose={() => setDictionaryOpen(false)} />
          </div>
        ) : (
          <StudentIdentityPage
            firebaseUser={firebaseUser}
            existingProfile={studentProfile}
            onBackCover={() => setView('cover')}
            onCompleted={handleIdentityCompleted}
          />
        ))}
    </ErrorBoundary>
  );
}
