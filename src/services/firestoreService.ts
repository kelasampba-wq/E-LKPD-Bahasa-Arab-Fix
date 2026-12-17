import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DarsId,
  EvaluationRecord,
  KalamResponseItem,
  KitabahResponseItem,
  LearningProgress,
  LevelId,
  MaharahId,
  StudentProfile,
} from '../types/elkpd';

export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  const path = `students/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'students', uid));
    if (!snap.exists()) return null;
    return snap.data() as StudentProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveStudentProfile(
  profile: Omit<StudentProfile, 'createdAt' | 'updatedAt'>
): Promise<StudentProfile> {
  const path = `students/${profile.uid}`;
  try {
    const ref = doc(db, 'students', profile.uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: profile.name,
        className: profile.className,
        absentNumber: profile.absentNumber,
        avatar: profile.avatar,
        preferredLevel: profile.preferredLevel,
        updatedAt: serverTimestamp(),
      });
    }
    const refreshed = await getDoc(ref);
    return refreshed.data() as StudentProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function progressDocId(uid: string, darsId: DarsId, level: LevelId): string {
  return `${uid}_dars${darsId}_${level}`;
}

export async function getAllStudentProgress(uid: string): Promise<Record<string, LearningProgress>> {
  const path = 'progress';
  try {
    const q = query(collection(db, 'progress'), where('studentUid', '==', uid), limit(20));
    const snap = await getDocs(q);
    const map: Record<string, LearningProgress> = {};
    snap.forEach((d) => {
      map[d.id] = d.data() as LearningProgress;
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveLearningProgress(progress: LearningProgress): Promise<void> {
  const id = progressDocId(progress.studentUid, progress.darsId, progress.level);
  const path = `progress/${id}`;
  try {
    const ref = doc(db, 'progress', id);
    const existing = await getDoc(ref);
    const cleanCompletedMaterials = Array.from(new Set(progress.completedMaterials)).slice(0, 4);
    const cleanCompletedPractices = Array.from(new Set(progress.completedPractices)).slice(0, 4);

    if (!existing.exists()) {
      await setDoc(ref, {
        studentUid: progress.studentUid,
        darsId: progress.darsId,
        level: progress.level,
        completedMaterials: cleanCompletedMaterials,
        completedPractices: cleanCompletedPractices,
        ...(progress.draftIstima ? { draftIstima: progress.draftIstima } : {}),
        ...(progress.draftQiraah ? { draftQiraah: progress.draftQiraah } : {}),
        ...(progress.draftKalam ? { draftKalam: progress.draftKalam } : {}),
        ...(progress.draftKitabah ? { draftKitabah: progress.draftKitabah } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        completedMaterials: cleanCompletedMaterials,
        completedPractices: cleanCompletedPractices,
        ...(progress.draftIstima ? { draftIstima: progress.draftIstima } : {}),
        ...(progress.draftQiraah ? { draftQiraah: progress.draftQiraah } : {}),
        ...(progress.draftKalam ? { draftKalam: progress.draftKalam } : {}),
        ...(progress.draftKitabah ? { draftKitabah: progress.draftKitabah } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function evaluationDocId(uid: string, darsId: DarsId, level: LevelId): string {
  return `${uid}_dars${darsId}_${level}`;
}

export async function getAllStudentEvaluations(uid: string): Promise<Record<string, EvaluationRecord>> {
  const path = 'evaluations';
  try {
    const q = query(collection(db, 'evaluations'), where('studentUid', '==', uid), limit(20));
    const snap = await getDocs(q);
    const map: Record<string, EvaluationRecord> = {};
    snap.forEach((d) => {
      map[d.id] = { id: d.id, ...(d.data() as EvaluationRecord) };
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function computeAverageScore(istima: number, kalam: number, qiraah: number, kitabah: number): number {
  return Math.round(((istima + kalam + qiraah + kitabah) / 4) * 10) / 10;
}

export async function submitMaharahEvaluation(params: {
  student: StudentProfile;
  darsId: DarsId;
  level: LevelId;
  maharah: MaharahId;
  score: number;
  istimaAnswers?: string[];
  qiraahAnswers?: string[];
  kalamResponses?: KalamResponseItem[];
  kitabahResponses?: KitabahResponseItem[];
  kalamNeedsReview?: boolean;
}): Promise<EvaluationRecord> {
  const { student, darsId, level, maharah, score } = params;
  const id = evaluationDocId(student.uid, darsId, level);
  const path = `evaluations/${id}`;

  try {
    const ref = doc(db, 'evaluations', id);
    const snap = await getDoc(ref);
    const boundedScore = Math.min(100, Math.max(0, Math.round(score * 10) / 10));

    if (!snap.exists()) {
      const istimaScore = maharah === 'istima' ? boundedScore : 0;
      const kalamScore = maharah === 'kalam' ? boundedScore : 0;
      const qiraahScore = maharah === 'qiraah' ? boundedScore : 0;
      const kitabahScore = maharah === 'kitabah' ? boundedScore : 0;

      const initialDoc = {
        studentUid: student.uid,
        studentName: student.name,
        className: student.className,
        absentNumber: student.absentNumber,
        darsId,
        level,
        istimaScore,
        kalamScore,
        qiraahScore,
        kitabahScore,
        averageScore: computeAverageScore(istimaScore, kalamScore, qiraahScore, kitabahScore),
        istimaSubmitted: maharah === 'istima',
        kalamSubmitted: maharah === 'kalam',
        qiraahSubmitted: maharah === 'qiraah',
        kitabahSubmitted: maharah === 'kitabah',
        ...(params.istimaAnswers ? { istimaAnswers: params.istimaAnswers } : {}),
        ...(params.qiraahAnswers ? { qiraahAnswers: params.qiraahAnswers } : {}),
        ...(params.kalamResponses ? { kalamResponses: params.kalamResponses } : {}),
        ...(params.kitabahResponses ? { kitabahResponses: params.kitabahResponses } : {}),
        kalamNeedsReview: Boolean(params.kalamNeedsReview),
        teacherNote: '',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, initialDoc);
      const created = await getDoc(ref);
      return { id: created.id, ...(created.data() as EvaluationRecord) };
    }

    const current = snap.data() as EvaluationRecord;
    const alreadySubmitted =
      (maharah === 'istima' && current.istimaSubmitted) ||
      (maharah === 'kalam' && current.kalamSubmitted) ||
      (maharah === 'qiraah' && current.qiraahSubmitted) ||
      (maharah === 'kitabah' && current.kitabahSubmitted);

    if (alreadySubmitted) {
      throw new Error('Evaluasi untuk maharah ini sudah dikumpulkan sebelumnya.');
    }

    const nextIstima = maharah === 'istima' ? boundedScore : current.istimaScore;
    const nextKalam = maharah === 'kalam' ? boundedScore : current.kalamScore;
    const nextQiraah = maharah === 'qiraah' ? boundedScore : current.qiraahScore;
    const nextKitabah = maharah === 'kitabah' ? boundedScore : current.kitabahScore;

    const patch: Record<string, unknown> = {
      studentName: student.name,
      className: student.className,
      absentNumber: student.absentNumber,
      istimaScore: nextIstima,
      kalamScore: nextKalam,
      qiraahScore: nextQiraah,
      kitabahScore: nextKitabah,
      averageScore: computeAverageScore(nextIstima, nextKalam, nextQiraah, nextKitabah),
      istimaSubmitted: maharah === 'istima' ? true : current.istimaSubmitted,
      kalamSubmitted: maharah === 'kalam' ? true : current.kalamSubmitted,
      qiraahSubmitted: maharah === 'qiraah' ? true : current.qiraahSubmitted,
      kitabahSubmitted: maharah === 'kitabah' ? true : current.kitabahSubmitted,
      kalamNeedsReview: maharah === 'kalam' ? Boolean(params.kalamNeedsReview) : current.kalamNeedsReview,
      updatedAt: serverTimestamp(),
    };

    if (maharah === 'istima' && params.istimaAnswers) patch.istimaAnswers = params.istimaAnswers;
    if (maharah === 'qiraah' && params.qiraahAnswers) patch.qiraahAnswers = params.qiraahAnswers;
    if (maharah === 'kalam' && params.kalamResponses) patch.kalamResponses = params.kalamResponses;
    if (maharah === 'kitabah' && params.kitabahResponses) patch.kitabahResponses = params.kitabahResponses;

    await updateDoc(ref, patch);
    const updated = await getDoc(ref);
    return { id: updated.id, ...(updated.data() as EvaluationRecord) };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function teacherFetchAllEvaluations(): Promise<EvaluationRecord[]> {
  const path = 'evaluations';
  if (!auth.currentUser) return [];
  try {
    const q = query(collection(db, 'evaluations'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as EvaluationRecord) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function teacherFetchAllStudents(): Promise<StudentProfile[]> {
  const path = 'students';
  if (!auth.currentUser) return [];
  try {
    const q = query(collection(db, 'students'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudentProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function teacherUpdateEvaluationGrade(
  evalId: string,
  current: EvaluationRecord,
  updates: {
    kalamScore: number;
    kitabahScore: number;
    kalamNeedsReview: boolean;
    teacherNote: string;
    kalamResponses?: KalamResponseItem[];
    kitabahResponses?: KitabahResponseItem[];
  }
): Promise<EvaluationRecord> {
  const path = `evaluations/${evalId}`;
  try {
    const kalamScore = Math.min(100, Math.max(0, Math.round(updates.kalamScore * 10) / 10));
    const kitabahScore = Math.min(100, Math.max(0, Math.round(updates.kitabahScore * 10) / 10));
    const averageScore = computeAverageScore(current.istimaScore, kalamScore, current.qiraahScore, kitabahScore);

    const ref = doc(db, 'evaluations', evalId);
    const patch: Record<string, unknown> = {
      kalamScore,
      kitabahScore,
      averageScore,
      kalamNeedsReview: updates.kalamNeedsReview,
      teacherNote: updates.teacherNote.slice(0, 1000),
      updatedAt: serverTimestamp(),
    };

    if (updates.kalamResponses) patch.kalamResponses = updates.kalamResponses;
    if (updates.kitabahResponses) patch.kitabahResponses = updates.kitabahResponses;

    await updateDoc(ref, patch);
    const updated = await getDoc(ref);
    return { id: updated.id, ...(updated.data() as EvaluationRecord) };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
