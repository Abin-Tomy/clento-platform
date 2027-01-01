/*
 * What the customer app asks a business when it signs up, by industry. This list is the one
 * place for it: the customer page shows the answers with it, Add customer and Edit details ask
 * with it, and the property view and the suggestions count with the same keys. Pure data and
 * functions: no mock imports and no 'server-only'.
 */
import { formatNumber } from '@/lib/format';
import type {
  Answer,
  Answers,
  BusinessProfile,
  Industry,
  Question,
  QuestionGroup,
  RoomPlace,
} from '@/types/customerApp';

export const INDUSTRY_LABELS: Record<Industry, string> = {
  hotel: 'Hotel',
  hospital: 'Hospital',
  clinic: 'Clinic or lab',
  restaurant: 'Restaurant or kitchen',
  school: 'School or college',
  office: 'Office',
  'commercial-building': 'Commercial building',
  gym: 'Gym or studio',
  apartments: 'Apartments',
  factory: 'Factory or plant',
  shop: 'Shop or showroom',
  other: 'Other',
};
export const INDUSTRIES = Object.keys(INDUSTRY_LABELS) as Industry[];

export const QUESTION_GROUPS: { id: QuestionGroup; label: string }[] = [
  { id: 'building', label: 'Building' },
  { id: 'spaces', label: 'Rooms and spaces' },
  { id: 'people', label: 'People' },
  { id: 'cleaning', label: 'Cleaning today' },
];

/** A count of rooms. */
const rooms = (key: string, label: string, name: string, place: RoomPlace): Question => ({
  key,
  group: 'spaces',
  label,
  type: 'number',
  room: { name, place },
});
/** A place they have or not. With a room name it shows in the property view. */
const has = (key: string, label: string, name?: string, place: RoomPlace = 'ground'): Question => ({
  key,
  group: 'spaces',
  label,
  type: 'yes-no',
  ...(name ? { room: { name, place } } : {}),
});
const people = (key: string, label: string, unit?: string): Question => ({
  key,
  group: 'people',
  label,
  type: 'number',
  ...(unit ? { unit } : {}),
});

const BUILDING: Question[] = [
  { key: 'buildings', group: 'building', label: 'Buildings', type: 'number' },
  { key: 'floors', group: 'building', label: 'Floors in each building', type: 'number' },
  {
    key: 'area',
    group: 'building',
    label: 'Floor area in all',
    type: 'number',
    unit: 'sq ft',
    hint: 'A rough figure is fine.',
  },
  {
    key: 'parking',
    group: 'building',
    label: 'Parking space',
    type: 'number',
    unit: 'sq ft',
    hint: 'Roughly. 0 for none.',
    room: { name: 'Parking area', place: 'outside' },
  },
  {
    key: 'stairs',
    group: 'building',
    label: 'Staircases',
    type: 'number',
    room: { name: 'Staircase', place: 'ground' },
  },
  {
    key: 'lifts',
    group: 'building',
    label: 'Lifts',
    type: 'number',
    room: { name: 'Lift', place: 'ground' },
  },
  {
    key: 'garden',
    group: 'building',
    label: 'Garden or lawn',
    type: 'yes-no',
    room: { name: 'Garden', place: 'outside' },
  },
];

const washrooms = (label = 'Washrooms'): Question => rooms('washrooms', label, 'Washroom', 'every');

const CLEANING: Question[] = [
  {
    key: 'ownCleaners',
    group: 'cleaning',
    label: 'Your own housekeeping staff',
    type: 'number',
  },
  {
    key: 'floorType',
    group: 'cleaning',
    label: 'Main floor type',
    type: 'choice',
    options: ['Tiles', 'Marble or granite', 'Vinyl', 'Carpet', 'Concrete'],
  },
  {
    key: 'bestTime',
    group: 'cleaning',
    label: 'Best time to clean',
    type: 'choice',
    options: ['Early morning', 'During the day', 'Evening', 'Night'],
  },
  {
    key: 'openDays',
    group: 'cleaning',
    label: 'Open',
    type: 'choice',
    options: ['5 days a week', '6 days a week', 'Every day'],
  },
];

const employees = people('employees', 'Employees');

/** Asked only of this industry, before the questions everyone gets. */
const OWN_QUESTIONS: Record<Industry, Question[]> = {
  hotel: [
    rooms('guestRooms', 'Guest rooms', 'Guest room', 'upper'),
    washrooms('Shared washrooms'),
    rooms('kitchens', 'Kitchens', 'Kitchen', 'ground'),
    rooms('restaurants', 'Restaurants and bars', 'Restaurant', 'ground'),
    rooms('halls', 'Banquet and meeting halls', 'Hall', 'ground'),
    has('pool', 'Swimming pool', 'Swimming pool', 'outside'),
    has('laundry', 'Laundry on site', 'Laundry'),
    employees,
    people('visitors', 'Guests', 'a day'),
    people('occupancy', 'Rooms taken', '%'),
  ],
  hospital: [
    rooms('wards', 'Wards and patient rooms', 'Ward', 'upper'),
    rooms('icus', 'ICUs', 'ICU', 'upper'),
    rooms('theatres', 'Operation theatres', 'Operation theatre', 'upper'),
    rooms('consulting', 'Consulting rooms', 'Consulting room', 'ground'),
    rooms('labs', 'Labs and scan rooms', 'Lab', 'ground'),
    washrooms(),
    rooms('kitchens', 'Kitchens and canteens', 'Canteen', 'ground'),
    people('beds', 'Beds'),
    employees,
    people('visitors', 'Patients and visitors', 'a day'),
  ],
  clinic: [
    rooms('consulting', 'Consulting rooms', 'Consulting room', 'every'),
    rooms('labs', 'Labs and procedure rooms', 'Lab', 'every'),
    rooms('waiting', 'Waiting areas', 'Waiting area', 'ground'),
    washrooms(),
    employees,
    people('visitors', 'Patients', 'a day'),
  ],
  restaurant: [
    rooms('kitchens', 'Kitchens', 'Kitchen', 'ground'),
    rooms('dining', 'Dining areas', 'Dining area', 'every'),
    rooms('storerooms', 'Cold rooms and stores', 'Store', 'ground'),
    washrooms(),
    has('greaseTrap', 'Grease trap'),
    people('seats', 'Seats'),
    employees,
    people('visitors', 'Meals served', 'a day'),
  ],
  school: [
    rooms('classrooms', 'Classrooms', 'Classroom', 'every'),
    rooms('labs', 'Labs and activity rooms', 'Activity room', 'upper'),
    rooms('halls', 'Halls', 'Hall', 'ground'),
    washrooms(),
    rooms('kitchens', 'Kitchens and canteens', 'Canteen', 'ground'),
    rooms('playgrounds', 'Playgrounds', 'Playground', 'outside'),
    employees,
    people('visitors', 'Students'),
  ],
  office: [
    rooms('workAreas', 'Work areas', 'Work area', 'every'),
    rooms('meetingRooms', 'Meeting rooms and cabins', 'Meeting room', 'every'),
    rooms('pantries', 'Pantries', 'Pantry', 'every'),
    rooms('kitchens', 'Cafeterias', 'Cafeteria', 'ground'),
    washrooms(),
    has('serverRoom', 'Server room', 'Server room'),
    people('desks', 'Desks'),
    employees,
    people('visitors', 'Visitors', 'a day'),
  ],
  'commercial-building': [
    rooms('units', 'Offices and shops inside', 'Unit', 'every'),
    rooms('lobbies', 'Lobbies', 'Lobby', 'every'),
    rooms('kitchens', 'Food courts', 'Food court', 'ground'),
    washrooms('Shared washrooms'),
    has('glassFront', 'Glass front'),
    employees,
    people('visitors', 'People through the doors', 'a day'),
  ],
  gym: [
    rooms('studios', 'Workout floors and studios', 'Studio', 'every'),
    rooms('changing', 'Changing rooms', 'Changing room', 'every'),
    washrooms('Washrooms and showers'),
    has('steam', 'Steam or sauna', 'Steam room'),
    has('pool', 'Swimming pool', 'Swimming pool'),
    people('members', 'Members'),
    employees,
    people('visitors', 'People training', 'a day'),
  ],
  apartments: [
    rooms('flats', 'Flats', 'Flat', 'upper'),
    rooms('corridors', 'Corridors', 'Corridor', 'every'),
    washrooms('Shared washrooms'),
    has('clubhouse', 'Clubhouse', 'Clubhouse'),
    has('pool', 'Swimming pool', 'Swimming pool', 'outside'),
    has('playArea', 'Play area', 'Play area', 'outside'),
    people('visitors', 'Residents'),
    employees,
  ],
  factory: [
    rooms('halls', 'Production halls', 'Production hall', 'ground'),
    rooms('cleanRooms', 'Clean rooms', 'Clean room', 'upper'),
    rooms('storerooms', 'Warehouses and stores', 'Store', 'ground'),
    rooms('workAreas', 'Office areas', 'Office area', 'upper'),
    rooms('kitchens', 'Canteens', 'Canteen', 'ground'),
    washrooms(),
    people('shifts', 'Working shifts', 'a day'),
    employees,
    people('visitors', 'Visitors', 'a day'),
  ],
  shop: [
    rooms('showrooms', 'Sales floors', 'Sales floor', 'every'),
    rooms('trialRooms', 'Trial rooms', 'Trial room', 'every'),
    rooms('storerooms', 'Storerooms', 'Storeroom', 'ground'),
    washrooms(),
    has('glassFront', 'Glass front'),
    employees,
    people('visitors', 'Shoppers', 'a day'),
  ],
  other: [
    rooms('workAreas', 'Rooms and areas', 'Area', 'every'),
    rooms('kitchens', 'Kitchens', 'Kitchen', 'ground'),
    washrooms(),
    employees,
    people('visitors', 'Visitors', 'a day'),
  ],
};

/** Every question an industry is asked, in the order of QUESTION_GROUPS. */
export function questionsFor(industry: Industry): Question[] {
  const all = [...BUILDING, ...OWN_QUESTIONS[industry], ...CLEANING];
  return QUESTION_GROUPS.flatMap((g) => all.filter((q) => q.group === g.id));
}

/** The answers worth a glance in the side panel and the list, by industry. */
const KEY_FACTS: Record<Industry, string[]> = {
  hotel: ['guestRooms', 'kitchens', 'washrooms'],
  hospital: ['beds', 'wards', 'washrooms'],
  clinic: ['consulting', 'visitors', 'washrooms'],
  restaurant: ['kitchens', 'seats', 'washrooms'],
  school: ['classrooms', 'visitors', 'washrooms'],
  office: ['desks', 'meetingRooms', 'washrooms'],
  'commercial-building': ['units', 'visitors', 'washrooms'],
  gym: ['studios', 'members', 'washrooms'],
  apartments: ['flats', 'visitors', 'washrooms'],
  factory: ['halls', 'shifts', 'washrooms'],
  shop: ['showrooms', 'visitors', 'washrooms'],
  other: ['workAreas', 'visitors', 'washrooms'],
};

/** "12,500 sq ft", "Yes", "Marble or granite"; null when it was not answered. */
export function formatAnswer(question: Question, answer: Answer | undefined): string | null {
  if (answer === undefined || answer === '') return null;
  if (typeof answer === 'boolean') return answer ? 'Yes' : 'No';
  if (typeof answer === 'string') return answer;
  const unit = question.unit;
  return `${formatNumber(answer)}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`;
}

/** Floors, floor area, employees and what matters most for their industry, as answered. */
export function keyFacts({
  industry,
  answers,
}: BusinessProfile): { label: string; value: string }[] {
  const questions = questionsFor(industry);
  return ['buildings', 'floors', 'area', ...KEY_FACTS[industry], 'employees'].flatMap((key) => {
    const question = questions.find((q) => q.key === key);
    const value = question && formatAnswer(question, answers[key]);
    return question && value ? [{ label: question.label, value }] : [];
  });
}

/** A number answer, or 0. */
export const num = (answers: Answers, key: string): number =>
  typeof answers[key] === 'number' ? answers[key] : 0;

/** How many of an industry's questions have an answer. */
export function answered({ industry, answers }: BusinessProfile): { done: number; total: number } {
  const questions = questionsFor(industry);
  return {
    done: questions.filter((q) => formatAnswer(q, answers[q.key]) !== null).length,
    total: questions.length,
  };
}

// ---- The form (Add customer, Edit details) ----

/** Every answer as the form holds it: text. Yes and no are "yes" and "no". */
export type AnswerDraft = Record<string, string>;

const MAX_NUMBER = 10_000_000;
const WHOLE = /^\d{1,3}(,?\d{2,3})*$|^\d+$/;

export const toDraft = (answers: Answers): AnswerDraft =>
  Object.fromEntries(
    Object.entries(answers).map(([key, a]) => [
      key,
      typeof a === 'boolean' ? (a ? 'yes' : 'no') : String(a),
    ]),
  );

/** What is wrong with the draft, by question key. An empty answer is fine: it was not given. */
export function answerErrors(industry: Industry, draft: AnswerDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const q of questionsFor(industry)) {
    const text = (draft[q.key] ?? '').trim();
    if (!text || q.type !== 'number') continue;
    const value = Number(text.replaceAll(',', ''));
    if (!WHOLE.test(text) || value > MAX_NUMBER) errors[q.key] = 'Enter a whole number.';
    else if (q.unit === '%' && value > 100) errors[q.key] = 'Enter 0 to 100.';
    else if ((q.key === 'floors' || q.key === 'buildings') && (value < 1 || value > 60))
      errors[q.key] = 'Enter 1 to 60.';
  }
  return errors;
}

/** The draft as answers, for this industry's questions only. */
export function fromDraft(industry: Industry, draft: AnswerDraft): Answers {
  const answers: Answers = {};
  for (const q of questionsFor(industry)) {
    const text = (draft[q.key] ?? '').trim();
    if (!text) continue;
    answers[q.key] =
      q.type === 'number'
        ? Number(text.replaceAll(',', ''))
        : q.type === 'yes-no'
          ? text === 'yes'
          : text;
  }
  return answers;
}
