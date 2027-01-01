// Mock data. Read it only through src/lib/data, never from a page or component.
import type { Industry, RoomPlace, TaskFrequency } from '@/types/customerApp';
import type { WorkScene, WorkSection } from '@/types/staff';

/*
 * Samples for what a customer runs in the customer app (which does not exist yet): the cleaning
 * tasks each kind of business sets up, and the people in their own housekeeping teams.
 * src/lib/data/customerApp.ts puts them together for each customer.
 */

export interface TaskTemplate {
  title: string;
  /** Which floor it is on. */
  place: Exclude<RoomPlace, 'every'>;
  frequency: TaskFrequency;
  /** HH:MM. */
  due: string;
  scene: WorkScene;
}

/** Tasks every customer has. */
export const COMMON_TASKS: TaskTemplate[] = [
  {
    title: 'Mop the reception',
    place: 'ground',
    frequency: 'daily',
    due: '08:30',
    scene: 'floor',
  },
  {
    title: 'Clean the washrooms, morning round',
    place: 'ground',
    frequency: 'daily',
    due: '09:30',
    scene: 'washroom',
  },
  {
    title: 'Clean the washrooms, afternoon round',
    place: 'upper',
    frequency: 'daily',
    due: '15:30',
    scene: 'washroom',
  },
  {
    title: 'Empty the bins',
    place: 'upper',
    frequency: 'daily',
    due: '18:00',
    scene: 'pantry',
  },
  {
    title: 'Scrub the staircases',
    place: 'ground',
    frequency: 'weekly',
    due: '16:00',
    scene: 'floor',
  },
  {
    title: 'Clean the windows inside',
    place: 'upper',
    frequency: 'monthly',
    due: '17:00',
    scene: 'glass',
  },
];

/** Tasks of one kind of business. */
export const INDUSTRY_TASKS: Record<Industry, TaskTemplate[]> = {
  hotel: [
    {
      title: 'Turn over the guest rooms',
      place: 'upper',
      frequency: 'daily',
      due: '13:00',
      scene: 'room',
    },
    {
      title: 'Clean the kitchen floor',
      place: 'ground',
      frequency: 'daily',
      due: '11:30',
      scene: 'pantry',
    },
    {
      title: 'Set up the banquet hall',
      place: 'ground',
      frequency: 'once',
      due: '17:00',
      scene: 'floor',
    },
    {
      title: 'Shampoo the corridor carpets',
      place: 'upper',
      frequency: 'monthly',
      due: '12:00',
      scene: 'floor',
    },
  ],
  hospital: [
    {
      title: 'Disinfect the wards',
      place: 'upper',
      frequency: 'daily',
      due: '10:30',
      scene: 'room',
    },
    {
      title: 'Disinfect the operation theatre',
      place: 'upper',
      frequency: 'daily',
      due: '13:30',
      scene: 'floor',
    },
    {
      title: 'Clean the canteen',
      place: 'ground',
      frequency: 'daily',
      due: '16:30',
      scene: 'pantry',
    },
    {
      title: 'Deep clean the consulting rooms',
      place: 'ground',
      frequency: 'weekly',
      due: '12:00',
      scene: 'room',
    },
  ],
  clinic: [
    {
      title: 'Disinfect the consulting rooms',
      place: 'ground',
      frequency: 'daily',
      due: '10:00',
      scene: 'room',
    },
    {
      title: 'Clean the lab benches',
      place: 'ground',
      frequency: 'daily',
      due: '13:30',
      scene: 'pantry',
    },
    {
      title: 'Wash the waiting area chairs',
      place: 'ground',
      frequency: 'weekly',
      due: '12:00',
      scene: 'floor',
    },
  ],
  restaurant: [
    {
      title: 'Degrease the kitchen',
      place: 'ground',
      frequency: 'daily',
      due: '11:00',
      scene: 'pantry',
    },
    {
      title: 'Mop the dining area after lunch',
      place: 'ground',
      frequency: 'daily',
      due: '15:45',
      scene: 'floor',
    },
    {
      title: 'Clean the cold room',
      place: 'ground',
      frequency: 'weekly',
      due: '12:30',
      scene: 'pantry',
    },
    {
      title: 'Clean the exhaust hood',
      place: 'ground',
      frequency: 'monthly',
      due: '13:00',
      scene: 'pantry',
    },
  ],
  school: [
    {
      title: 'Sweep and mop the classrooms',
      place: 'upper',
      frequency: 'daily',
      due: '08:00',
      scene: 'floor',
    },
    {
      title: 'Clean the canteen after lunch',
      place: 'ground',
      frequency: 'daily',
      due: '14:30',
      scene: 'pantry',
    },
    {
      title: 'Wipe the activity room',
      place: 'upper',
      frequency: 'weekly',
      due: '13:00',
      scene: 'room',
    },
  ],
  office: [
    {
      title: 'Vacuum the work areas',
      place: 'upper',
      frequency: 'daily',
      due: '08:45',
      scene: 'floor',
    },
    {
      title: 'Reset the meeting rooms',
      place: 'upper',
      frequency: 'daily',
      due: '13:30',
      scene: 'room',
    },
    {
      title: 'Clean the pantry',
      place: 'ground',
      frequency: 'daily',
      due: '15:00',
      scene: 'pantry',
    },
    {
      title: 'Polish the glass partitions',
      place: 'ground',
      frequency: 'weekly',
      due: '12:00',
      scene: 'glass',
    },
  ],
  'commercial-building': [
    { title: 'Mop the lobbies', place: 'ground', frequency: 'daily', due: '09:00', scene: 'floor' },
    {
      title: 'Wipe the lift panels',
      place: 'ground',
      frequency: 'daily',
      due: '12:00',
      scene: 'glass',
    },
    {
      title: 'Clean the food court',
      place: 'ground',
      frequency: 'daily',
      due: '15:45',
      scene: 'pantry',
    },
    {
      title: 'Wash the glass front',
      place: 'outside',
      frequency: 'monthly',
      due: '11:00',
      scene: 'glass',
    },
  ],
  gym: [
    {
      title: 'Disinfect the machines',
      place: 'ground',
      frequency: 'daily',
      due: '11:00',
      scene: 'floor',
    },
    {
      title: 'Clean the changing rooms',
      place: 'ground',
      frequency: 'daily',
      due: '13:45',
      scene: 'washroom',
    },
    {
      title: 'Clean the mirrors',
      place: 'ground',
      frequency: 'weekly',
      due: '12:30',
      scene: 'glass',
    },
  ],
  apartments: [
    {
      title: 'Mop the corridors',
      place: 'upper',
      frequency: 'daily',
      due: '10:30',
      scene: 'floor',
    },
    {
      title: 'Sweep the parking',
      place: 'outside',
      frequency: 'daily',
      due: '09:00',
      scene: 'floor',
    },
    {
      title: 'Clean the clubhouse',
      place: 'ground',
      frequency: 'weekly',
      due: '13:00',
      scene: 'room',
    },
  ],
  factory: [
    {
      title: 'Scrub the production hall floor',
      place: 'ground',
      frequency: 'daily',
      due: '07:30',
      scene: 'floor',
    },
    {
      title: 'Clean the canteen',
      place: 'ground',
      frequency: 'daily',
      due: '15:00',
      scene: 'pantry',
    },
    {
      title: 'Disinfect the clean rooms',
      place: 'upper',
      frequency: 'daily',
      due: '12:30',
      scene: 'room',
    },
    {
      title: 'Sweep the warehouse',
      place: 'ground',
      frequency: 'weekly',
      due: '13:00',
      scene: 'floor',
    },
  ],
  shop: [
    {
      title: 'Mop the sales floor',
      place: 'ground',
      frequency: 'daily',
      due: '10:00',
      scene: 'floor',
    },
    {
      title: 'Clean the glass front',
      place: 'ground',
      frequency: 'daily',
      due: '11:00',
      scene: 'glass',
    },
    {
      title: 'Tidy the trial rooms',
      place: 'ground',
      frequency: 'daily',
      due: '15:30',
      scene: 'room',
    },
  ],
  other: [
    {
      title: 'Sweep and mop the work areas',
      place: 'ground',
      frequency: 'daily',
      due: '10:00',
      scene: 'floor',
    },
    {
      title: 'Dust the furniture',
      place: 'ground',
      frequency: 'weekly',
      due: '13:00',
      scene: 'room',
    },
  ],
};

/** Names for the customers' own housekeeping staff. */
export const TEAM_NAMES: string[] = [
  'Anitha Devi',
  'Balaji Naik',
  'Chandrakala',
  'Dasharath M.',
  'Eshwari B.',
  'Gangadhar P.',
  'Haseena Bee',
  'Jyothi Lakshmi',
  'Kumari Pushpa',
  'Laxman Rathod',
  'Manjula G.',
  'Narsimha Chary',
  'Obul Reddy',
  'Parvathi K.',
  'Rajitha S.',
  'Sailu Yadav',
  'Tirupathi N.',
  'Uma Maheshwari',
  'Vijaya Bharathi',
  'Yadagiri T.',
  'Zareena Begum',
  'Anjaiah C.',
  'Bhagya Rekha',
  'Durga Rao',
  'Fatima Bi',
  'Ganga Bai',
  'Hanumanthu D.',
  'Indira V.',
  'Jangaiah M.',
  'Kalavathi R.',
  'Linga Murthy',
  'Mallesh E.',
  'Nirmala J.',
  'Ramulamma',
  'Saidulu K.',
  'Sujatha P.',
  'Venkatamma',
  'Yellaiah G.',
  'Sharada N.',
  'Mohan Das',
];

/** Their jobs: the first person in a team supervises. */
export const TEAM_ROLES: string[] = [
  'Supervisor',
  'Housekeeper',
  'Washroom attendant',
  'Housekeeper',
  'Pantry staff',
];

/** Which section a role works in, shift by shift in turn, and the pictures taken there. */
export const ROLE_SECTIONS: Record<string, { section: WorkSection; scene: WorkScene | null }[]> = {
  Supervisor: [{ section: 'Supervision', scene: null }],
  Housekeeper: [
    { section: 'Cleaning', scene: 'floor' },
    { section: 'Grooming', scene: 'room' },
    { section: 'Deep cleaning', scene: 'glass' },
  ],
  'Washroom attendant': [{ section: 'Washroom', scene: 'washroom' }],
  'Pantry staff': [{ section: 'Pantry', scene: 'pantry' }],
};

/** Tasks done for every ten planned, day by day; it repeats over the month. */
export const DAILY_PACE: number[] = [10, 9, 10, 10, 8, 10, 9, 10, 10, 9, 10, 7, 10, 10, 9];

/** What the customer's checker writes when work is sent back. */
export const SENT_BACK_REASON = 'Stains left near the door. Please do the corner again.';
