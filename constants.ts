import { ContentType, Difficulty } from './types';

export const GRADE_LEVELS = [
  'Elementary (K-5)',
  'Middle School (6-8)',
  'High School (9-12)',
  'College/University',
];

export const SUBJECTS = [
  'Science',
  'Math',
  'English/Language Arts',
  'Social Studies',
  'Foreign Language',
  'Arts',
  'Physical Education',
  'Computer Science',
  'Other',
];

export const DURATIONS = [
  '30 minutes',
  '45 minutes',
  '60 minutes',
  '90 minutes',
  'Multiple Sessions',
];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.LESSON_PLAN]: 'Lesson Plan Outline',
  [ContentType.QUIZ]: 'Practice Questions/Quiz',
  [ContentType.STUDY_GUIDE]: 'Student Study Guide',
  [ContentType.DISCUSSION]: 'Discussion Questions',
  [ContentType.VISUALS]: 'Visual Aids/Diagrams Description',
};

export const CONTENT_TYPE_ICONS: Record<ContentType, string> = {
  [ContentType.LESSON_PLAN]: '📝',
  [ContentType.QUIZ]: '❓',
  [ContentType.STUDY_GUIDE]: '📚',
  [ContentType.DISCUSSION]: '💬',
  [ContentType.VISUALS]: '🎨',
};

export const DEFAULT_QUIZ_CONFIG = {
  multipleChoiceCount: 5,
  shortAnswerCount: 2,
  trueFalseCount: 0,
  difficulty: Difficulty.INTERMEDIATE,
};