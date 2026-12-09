import type { SignatureEntry } from '@/types';

const SIGNATURE_EVENT_PHOTOS: ReadonlyArray<
  readonly [slug: string, title: string, caption: string]
> = [
  [
    'sig-day-01',
    'Signature Day 2K23–27 Stage',
    'Ivory & gold balloon arch stage with slatted teak ceiling and Full Of Memories board',
  ],
  [
    'sig-day-02',
    'SRKR AIDS-B Full Batch Group Photo',
    'Our entire 2K23–27 class together celebrating Signature Day',
  ],
  [
    'sig-day-03',
    'AIDS-B Boys Batch Group Photo',
    'All the brothers lined up together beside the Full Of Memories stand',
  ],
  [
    'sig-day-04',
    'AIDS-B Girls Batch Group Photo',
    'Festive sarees, warm smiles & golden balloon celebration together',
  ],
  [
    'sig-day-05',
    'Stage Squad — Nine Friends',
    'Shoulder-to-shoulder on the Signature Day emerald stage carpet',
  ],
  [
    'sig-day-06',
    'Shades & Sarees Squad',
    'Four friends posing in sunglasses before the 2K23–27 arch',
  ],
  [
    'sig-day-07',
    'Eight Brothers on Stage',
    'Festive shirts & crisp Signature Day smiles on stage',
  ],
  [
    'sig-day-08',
    'Traditional Trio Portrait',
    'Graceful festive portraits beneath the Signature Day 2K23–27 backdrop',
  ],
  [
    'sig-day-09',
    'Stage Duo Memory',
    'Two close friends framed under the champagne-gold balloon arch',
  ],
  [
    'sig-day-10',
    'Eight-Friend Stage Lineup',
    'Matching festive formals and effortless celebration energy',
  ],
  [
    'sig-day-11',
    'Six Friends Stage Portrait',
    'Brothers gathered together in maroon & black on stage',
  ],
  [
    'sig-day-12',
    'Celebration Stage Eight',
    'Full-smile group frame celebrating Signature Day 2K23–27',
  ],
  [
    'sig-day-13',
    'Five Friends in Festive Attire',
    'Capturing timeless Signature Day 2K23–27 memories together',
  ],
  [
    'sig-day-14',
    'Hall Games & Laughter',
    'Interactive Signature Day hall activity and joyful classroom stories',
  ],
  [
    'sig-day-15',
    'Signing Each Other’s Tees',
    'Writing heartfelt autograph wishes across our collage shirts',
  ],
  [
    'sig-day-16',
    'Live Stage Singing & Dance',
    'Full-energy music and stage celebration on Signature Day 2K23–27',
  ],
  [
    'sig-day-17',
    'AIDS-B Collage Signature T-Shirt',
    'Every classmate face in honeycomb tiles surrounded by signed wishes',
  ],
  [
    'sig-day-18',
    'Class of AI&DS-B Celebration Cake',
    'Marble white & charcoal cake with graduation cap, scroll & gold leaf',
  ],
  [
    'sig-day-series-80',
    '80-Series · Signature Day Squad',
    '80-Series friends smiling together on the emerald Signature Day stage',
  ],
  [
    'sig-day-series-b',
    'B-Series · Signature Day Crew',
    'B-Series classmates lined up under the ivory & gold balloon arch',
  ],
  [
    'sig-day-series-d',
    'D-Series · Signature Day Group',
    'D-Series batchmates holding signed shirts on the Signature Day stage',
  ],
  [
    'sig-day-series-90',
    '90-Series · Signature Day Friends',
    '90-Series classmates celebrating together beneath the 2K23–27 arch',
  ],
  [
    'sig-day-series-70',
    '70-Series · Signature Day Five',
    '70-Series five standing together on the Signature Day stage',
  ],
  [
    'sig-day-series-e',
    'E-Series · Signature Day Six',
    'E-Series classmates posing shoulder-to-shoulder on Signature Day',
  ],
];

/**
 * Curated Signature Day photographs for /room/signature-day (replaces older Drive snapshots).
 */
export const SIGNATURE_DAY_ENTRIES: SignatureEntry[] = SIGNATURE_EVENT_PHOTOS.map(
  ([slug, title, caption]) => ({
    id: slug,
    name: title,
    note: caption,
    kind: 'photo',
    photo: {
      thumbnail: `/photos/signature-day/thumbnails/${slug}.jpg`,
      full: `/photos/signature-day/full/${slug}.jpg`,
    },
  }),
);

const SIGNATURE_FOOD_PHOTOS: ReadonlyArray<
  readonly [slug: string, title: string, caption: string]
> = [
  [
    'sig-food-01',
    'Buffet Counter Crew',
    'Four friends serving the Signature Day lunch counter with smiles and hot biryani',
  ],
  [
    'sig-food-02',
    'Biryani Plate Brotherhood',
    'Four brothers savoring the celebratory Signature Day banana-leaf feast',
  ],
  [
    'sig-food-03',
    'Feast & Ice Cream Organizers',
    'Managing the feast vessels, crispy snacks, and chilled ice cream boxes together',
  ],
  [
    'sig-food-04',
    'Banana-Leaf Feast Smiles',
    'Sharing hearty plates and joyful table talk at Signature Day lunch',
  ],
  [
    'sig-food-05',
    'Dining Hall Laughter',
    'Candid lunch table stories and laughter across the dining hall',
  ],
  [
    'sig-food-06',
    'Feast Companion Portraits',
    'Happy Signature Day lunch moments side by side over traditional plates',
  ],
  [
    'sig-food-07',
    'Cheerful Lunch Table',
    'Bright smiles and celebratory conversation during the Signature Day feast',
  ],
  [
    'sig-food-08',
    'Sweet Ice Cream Finale',
    'Wrapping up our Signature Day feast with ice cream cups and unforgettable memories',
  ],
];

export const SIGNATURE_DAY_FOOD_ENTRIES: SignatureEntry[] = SIGNATURE_FOOD_PHOTOS.map(
  ([slug, title, caption]) => ({
    id: slug,
    name: title,
    note: caption,
    kind: 'photo',
    photo: {
      thumbnail: `/photos/signature-day/thumbnails/${slug}.jpg`,
      full: `/photos/signature-day/full/${slug}.jpg`,
    },
  }),
);
