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
  {
    id: 'exam-2',
    category: 'funny',
    title: 'Coach Seats 78–80 · Post-Exam Train Ride',
    story: 'All exam stress left behind — catching our train home together after the papers wrapped up.',
    photo: {
      thumbnail: '/photos/exams/thumbnails/exam-02.jpg',
      full: '/photos/exams/exam-02.jpg',
    },
  },
  {
    id: 'exam-3',
    category: 'funny',
    title: 'Sleeper Berths 71–72 · Heading Home Crew',
    story: 'Four classmates sharing snacks, laughter, and exam paper post-mortems on the ride back.',
    photo: {
      thumbnail: '/photos/exams/thumbnails/exam-03.jpg',
      full: '/photos/exams/exam-03.jpg',
    },
  },
];
