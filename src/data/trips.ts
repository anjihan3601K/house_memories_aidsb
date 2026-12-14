import type { Trip } from '@/types';

/**
 * Class trips and excursions for /room/trips.
 */
export const TRIPS: Trip[] = [
  {
    id: 'trip-mangroves-beach',
    title: 'Mangroves & Beach Excursion',
    destination: 'Nature Mangroves & Coast',
    dateLabel: 'Class Trip',
    year: '2026',
    description:
      'Boardwalk strolls through lush green mangroves, wooden welcome arch snapshots, and seaside laughter together.',
    coverPhoto: '/photos/trips/full/trip-03.jpg',
    stampLabel: 'CLASS TRIP',
    photos: [
      {
        id: 'trip-01',
        thumbnail: '/photos/trips/thumbnails/trip-01.jpg',
        full: '/photos/trips/full/trip-01.jpg',
        width: 1024,
        height: 576,
        caption: 'Seaside smiles and splashing waves together at the beach',
      },
      {
        id: 'trip-02',
        thumbnail: '/photos/trips/thumbnails/trip-02.jpg',
        full: '/photos/trips/full/trip-02.jpg',
        width: 576,
        height: 1024,
        caption: 'Under the green canopy during our nature trail walk',
      },
      {
        id: 'trip-03',
        thumbnail: '/photos/trips/thumbnails/trip-03.jpg',
        full: '/photos/trips/full/trip-03.jpg',
        width: 1024,
        height: 768,
        caption: 'Full SRKR AIDS-B squad lined up on the mangrove boardwalk',
      },
      {
        id: 'trip-04',
        thumbnail: '/photos/trips/thumbnails/trip-04.jpg',
        full: '/photos/trips/full/trip-04.jpg',
        width: 1024,
        height: 576,
        caption: 'Quick trail selfie framed by lush mangrove trees',
      },
      {
        id: 'trip-05',
        thumbnail: '/photos/trips/thumbnails/trip-05.jpg',
        full: '/photos/trips/full/trip-05.jpg',
        width: 1024,
        height: 576,
        caption: 'Group snapshot beneath the rustic wooden WELCOME arch',
      },
      {
        id: 'trip-06',
        thumbnail: '/photos/trips/thumbnails/trip-06.jpg',
        full: '/photos/trips/full/trip-06.jpg',
        width: 1024,
        height: 576,
        caption: 'Boardwalk group lineup surrounded by vibrant foliage',
      },
    ],
  },
];
