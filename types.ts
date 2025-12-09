export enum ContentType {
  LESSON_PLAN = 'lessonPlan',
  QUIZ = 'quiz',
  STUDY_GUIDE = 'studyGuide',
  DISCUSSION = 'discussion',
  VISUALS = 'visuals',
}

export enum Difficulty {
  BASIC = 'Basic',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced',
}

export interface QuizConfig {
  multipleChoiceCount: number;
  shortAnswerCount: number;
  trueFalseCount: number;
  difficulty: Difficulty;
}

export interface FormState {
  topic: string;
  gradeLevel: string;
  subject: string;
  selectedContentTypes: ContentType[];
  quizConfig: QuizConfig;
  accommodations: string;
  duration: string;
}

export interface GeneratedContent {
  id: string;
  timestamp: number;
  inputs: FormState;
  lessonPlan?: string;
  quiz?: string;
  studyGuide?: string;
  discussion?: string;
  visuals?: string;
  visualPrompts?: string[];
  generatedImages?: (string | null)[];
}

export type GenerationStatus = 'idle' | 'generating' | 'success' | 'error';