import type { ExamMemory } from '@/types';

/**
 * Exam memories, last-night study snapshots, lab/viva stories, and Toppers Hall of Fame for /room/exams.
 */
export const EXAM_MEMORIES: ExamMemory[] = [
  {
    id: 'exam-1',
    category: 'funny',
    title: 'Pre-Exam Temple Visit Squad',
    story: 'Praying for an easy question paper together before heading into exams.',
    photo: {
      thumbnail: '/photos/exams/exam-group-photo.jpg',
      full: '/photos/exams/exam-group-photo.jpg',
    },
  },
];
