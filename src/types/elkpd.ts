export type LevelId = 'low' | 'middle' | 'high';
export type DarsId = 1 | 2 | 3;
export type MaharahId = 'istima' | 'kalam' | 'qiraah' | 'kitabah';

export const CLASS_OPTIONS = [
  'VII A',
  'VII B',
  'VII C',
  'VII D',
  'VII E',
  'VII F',
  'VII G',
  'VII H',
  'VII I',
] as const;

export type ClassName = (typeof CLASS_OPTIONS)[number];

export interface StudentProfile {
  uid: string;
  name: string;
  className: ClassName;
  absentNumber: string;
  avatar: 'girl' | 'boy';
  preferredLevel: LevelId;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningProgress {
  studentUid: string;
  darsId: DarsId;
  level: LevelId;
  completedMaterials: MaharahId[];
  completedPractices: MaharahId[];
  draftIstima?: Record<string, string>;
  draftQiraah?: Record<string, string>;
  draftKalam?: Record<string, string>;
  draftKitabah?: Record<string, string>;
  updatedAt?: unknown;
}

export interface KalamResponseItem {
  taskIndex: number;
  promptArabic: string;
  transcript: string;
  audioAvailable: boolean;
  needsTeacherReview: boolean;
  aiScore: number;
  teacherScore: number | null;
  aiFeedback: string;
  rubric?: {
    accuracy: number;
    vocabulary: number;
    structure: number;
    fluency: number;
  };
}

export interface KitabahResponseItem {
  taskIndex: number;
  promptText: string;
  studentText: string;
  aiScore: number;
  teacherScore: number | null;
  aiFeedback: string;
  correctedArabic?: string;
  rubric?: {
    content: number;
    vocabulary: number;
    grammar: number;
    structure: number;
  };
}

export interface EvaluationRecord {
  id?: string;
  studentUid: string;
  studentName: string;
  className: ClassName;
  absentNumber: string;
  darsId: DarsId;
  level: LevelId;
  istimaScore: number;
  kalamScore: number;
  qiraahScore: number;
  kitabahScore: number;
  averageScore: number;
  istimaSubmitted: boolean;
  kalamSubmitted: boolean;
  qiraahSubmitted: boolean;
  kitabahSubmitted: boolean;
  istimaAnswers?: string[];
  qiraahAnswers?: string[];
  kalamResponses?: KalamResponseItem[];
  kitabahResponses?: KitabahResponseItem[];
  kalamNeedsReview: boolean;
  teacherNote: string;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export type AppView =
  | 'cover'
  | 'identity'
  | 'dashboard'
  | 'learn'
  | 'evaluate'
  | 'profile'
  | 'results'
  | 'teacher';

export interface MufradatItem {
  id: string;
  arabic: string;
  indonesian: string;
  exampleArabic: string;
  iconKey: string;
}

export interface IstimaQuestion {
  id: string;
  audioText: string;
  questionHint?: string;
  options: {
    id: string;
    arabic: string;
    iconKey?: string;
  }[];
  correctOptionId: string;
  feedbackCorrect: string;
  feedbackWrong: string;
}

export interface QiraahLowPair {
  id: string;
  questionArabic: string;
  answerArabic: string;
}

export interface QiraahMiddleStatement {
  id: string;
  statementArabic: string;
  isTrue: boolean;
  explanationIndonesian: string;
}

export interface QiraahHighQuestion {
  id: string;
  type: 'mcq' | 'comprehension';
  questionArabic: string;
  options?: { id: string; textArabic: string }[];
  correctOptionId?: string;
  keywordsArabic?: string[];
  modelAnswerArabic: string;
  explanationIndonesian: string;
}

export interface KitabahTask {
  id: string;
  type: 'vocab-picture' | 'sentence-picture' | 'fill-blank' | 'word-order' | 'paragraph-order' | 'paragraph-complete' | 'description';
  instructionIndonesian: string;
  promptArabic: string;
  iconKey?: string;
  imageUrl?: string;
  scrambledWords?: string[];
  expectedSampleArabic: string;
}

export interface DarsLevelContent {
  darsId: DarsId;
  level: LevelId;
  summaryIndonesian: string;
  istima: {
    introArabic: string;
    passageArabic: string; // For middle & high listening stories/dialogues
    practiceQuestions: IstimaQuestion[]; // 5 questions
    evalQuestions: IstimaQuestion[]; // 5 questions (separate set for evaluation!)
  };
  kalam: {
    expressions: { arabic: string; indonesian: string }[];
    sampleDialogue: { speaker: string; arabic: string }[];
    practicePromptArabic: string;
    evalTasks: {
      taskIndex: number;
      titleIndonesian: string;
      promptArabic: string;
      starterArabic: string;
    }[];
  };
  qiraah: {
    titleArabic: string;
    textArabic: string;
    keyVocab: { arabic: string; indonesian: string }[];
    lowPairs?: QiraahLowPair[]; // 5 matching pairs
    lowEvalPairs?: QiraahLowPair[];
    middleStatements?: QiraahMiddleStatement[]; // 5 T/F
    middleEvalStatements?: QiraahMiddleStatement[];
    highQuestions?: QiraahHighQuestion[]; // 5 mixed MCQ + comprehension
    highEvalQuestions?: QiraahHighQuestion[];
  };
  kitabah: {
    guideIndonesian: string;
    exampleArabic: string;
    practiceTasks: KitabahTask[];
    evalTasks: KitabahTask[]; // 2 tasks x 50 = 100
  };
}

export interface DarsInfo {
  id: DarsId;
  arabicTitle: string;
  indonesianTheme: string;
  image: string;
  topics: string[];
  mahfuzatArabic: string;
  mahfuzatMeaning: string;
  mufradat: MufradatItem[];
}
