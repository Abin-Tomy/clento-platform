/*
 * What to offer a customer, worked out from their sign-up answers: services with a crew size, and
 * products with a monthly quantity. Each rate below is a starting figure for Clento to correct;
 * the reason shown with a suggestion always says which rate and which answer it came from. Pure
 * functions, shared by the server and the browser.
 */
import { formatNumber } from '@/lib/format';
import type { ServiceId } from '@/types/booking';
import type {
  Answers,
  BusinessProfile,
  Industry,
  ProductSuggestion,
  ServiceSuggestion,
  SuggestProduct,
  SuggestionState,
} from '@/types/customerApp';
import { BOOKING_SERVICE_LABELS } from './bookingRules';
import { siteMonthly } from './contractRules';
import { num } from './industryRules';

type Basis = 'area' | 'washrooms' | 'people' | 'kitchens' | 'rooms' | 'beds' | 'employees';

/** Rooms someone cleans, whatever the industry calls them. */
const ROOM_KEYS = [
  'guestRooms',
  'wards',
  'icus',
  'theatres',
  'consulting',
  'labs',
  'classrooms',
  'workAreas',
  'meetingRooms',
  'studios',
  'changing',
  'dining',
  'showrooms',
  'trialRooms',
  'halls',
  'cleanRooms',
  'corridors',
  'lobbies',
];

/** How much of something they have, and how the reason names it: "42 washrooms". */
const BASIS: Record<Basis, { of: (a: Answers) => number; each: string; all: string }> = {
  area: { of: (a) => num(a, 'area'), each: 'sq ft', all: 'sq ft' },
  // A hotel's guest rooms have a bathroom each.
  washrooms: {
    of: (a) => num(a, 'washrooms') + num(a, 'guestRooms') + num(a, 'changing'),
    each: 'washrooms',
    all: 'washrooms and bathrooms',
  },
  people: {
    of: (a) => num(a, 'employees') + num(a, 'visitors'),
    each: 'people a day',
    all: 'people a day',
  },
  kitchens: {
    of: (a) => num(a, 'kitchens') + num(a, 'pantries'),
    each: 'kitchens',
    all: 'kitchens',
  },
  rooms: {
    of: (a) => ROOM_KEYS.reduce((sum, key) => sum + num(a, key), 0),
    each: 'rooms',
    all: 'rooms',
  },
  beds: { of: (a) => num(a, 'beds'), each: 'beds', all: 'beds' },
  employees: { of: (a) => num(a, 'employees'), each: 'employees', all: 'employees' },
};

interface Rate {
  productId: string;
  basis: Basis;
  /** One unit a month for every this many; below 1, several units for each. */
  per: number;
  /** Only for these industries. Left out: everyone. */
  only?: Industry[];
}

const CARE: Industry[] = ['hospital', 'clinic'];
const RATES: Rate[] = [
  { productId: 'floor-cleaner', basis: 'area', per: 6000 },
  {
    productId: 'surface-disinfectant',
    basis: 'area',
    per: 9000,
    only: [...CARE, 'gym', 'factory'],
  },
  { productId: 'toilet-cleaner', basis: 'washrooms', per: 4 },
  { productId: 'hand-wash', basis: 'people', per: 200 },
  { productId: 'tissue-rolls', basis: 'people', per: 80 },
  { productId: 'garbage-bags', basis: 'rooms', per: 5 },
  { productId: 'gloves', basis: 'beds', per: 15, only: ['hospital'] },
  { productId: 'face-masks', basis: 'beds', per: 12, only: ['hospital'] },
  { productId: 'face-masks', basis: 'employees', per: 25, only: ['clinic', 'factory'] },
  { productId: 'gloves', basis: 'employees', per: 20, only: ['clinic', 'factory', 'restaurant'] },
  {
    productId: 'hand-sanitiser',
    basis: 'people',
    per: 100,
    only: [...CARE, 'office', 'gym', 'school', 'commercial-building'],
  },
  {
    productId: 'dishwash-liquid',
    basis: 'kitchens',
    per: 0.25,
    only: ['restaurant', 'hotel'],
  },
  {
    productId: 'dishwash-liquid',
    basis: 'kitchens',
    per: 1,
    only: ['hospital', 'school', 'office', 'factory', 'commercial-building', 'other'],
  },
  { productId: 'kitchen-degreaser', basis: 'kitchens', per: 0.5, only: ['restaurant', 'hotel'] },
  { productId: 'scrub-pads', basis: 'kitchens', per: 0.5 },
  {
    productId: 'glass-cleaner',
    basis: 'area',
    per: 9000,
    only: ['office', 'commercial-building', 'gym', 'shop', 'hotel'],
  },
  {
    productId: 'air-freshener',
    basis: 'washrooms',
    per: 6,
    only: ['hotel', 'office', 'gym', 'commercial-building', 'apartments', 'shop'],
  },
  { productId: 'mop-refill', basis: 'area', per: 15000 },
  { productId: 'microfibre-cloth', basis: 'area', per: 12000 },
];

const state = (now: number, needed: number): SuggestionState =>
  now === 0 ? 'new' : now < needed ? 'more' : 'have';
const ORDER: SuggestionState[] = ['new', 'more', 'have'];

function rateReason(rate: Rate, total: number): string {
  const { each, all } = BASIS[rate.basis];
  const have = `${formatNumber(total)} ${total === 1 ? all.replace(/s$/, '') : all}`;
  return rate.per > 1
    ? `1 for every ${formatNumber(rate.per)} ${each}: they have ${have}`
    : `${formatNumber(Math.round(1 / rate.per))} for each ${each.replace(/s$/, '')}: they have ${have}`;
}

/** Products for this business, what they do not buy yet first. bought: units in 30 days, by id. */
export function suggestProducts(
  { industry, answers }: BusinessProfile,
  products: SuggestProduct[],
  bought: Record<string, number>,
): ProductSuggestion[] {
  return RATES.flatMap((rate): ProductSuggestion[] => {
    if (rate.only && !rate.only.includes(industry)) return [];
    const product = products.find((p) => p.id === rate.productId);
    const total = BASIS[rate.basis].of(answers);
    if (!product || total === 0) return [];
    const quantity = Math.ceil(total / rate.per);
    const now = bought[product.id] ?? 0;
    return [
      { product, quantity, bought: now, why: rateReason(rate, total), state: state(now, quantity) },
    ];
  }).sort(
    (a, b) =>
      ORDER.indexOf(a.state) - ORDER.indexOf(b.state) ||
      b.quantity * b.product.price - a.quantity * a.product.price,
  );
}

/** Sq ft one person keeps clean in a shift: less where rooms are small or must be disinfected. */
const AREA_PER_PERSON: Record<Industry, number> = {
  hotel: 12000,
  hospital: 9000,
  clinic: 8000,
  restaurant: 7000,
  school: 14000,
  office: 14000,
  'commercial-building': 18000,
  gym: 10000,
  apartments: 20000,
  factory: 18000,
  shop: 12000,
  other: 14000,
};
const WASHROOMS_PER_PERSON = 15;
/** Kitchens, guests and patients need a deep clean every week; the others once a month. */
const WEEKLY_DEEP: Industry[] = ['hotel', 'hospital', 'clinic', 'restaurant', 'gym'];
const DEEP_AREA_PER_PERSON = 30000;

/** Services for this business. sites: what they are on now, with the crew at each. */
export function suggestServices(
  { industry, answers }: BusinessProfile,
  sites: { service: ServiceId; staff: number; status: 'active' | 'paused' }[],
): ServiceSuggestion[] {
  const area = num(answers, 'area');
  const washrooms = num(answers, 'washrooms');
  const now = (service: ServiceId) =>
    sites
      .filter((s) => s.service === service && s.status === 'active')
      .reduce((sum, s) => sum + s.staff, 0);
  const suggest = (
    service: ServiceId,
    staff: number,
    often: string,
    why: string,
  ): ServiceSuggestion => ({
    service,
    label: BOOKING_SERVICE_LABELS[service],
    staff,
    often,
    monthly: siteMonthly({ service, staff }),
    why,
    now: now(service),
    state: state(now(service), staff),
  });

  const list: ServiceSuggestion[] = [];
  if (area > 0) {
    const perPerson = AREA_PER_PERSON[industry];
    list.push(
      suggest(
        'daily-housekeeping',
        Math.ceil(area / perPerson),
        'Every day',
        `1 person for every ${formatNumber(perPerson)} sq ft: they have ${formatNumber(area)} sq ft`,
      ),
    );
  }
  if (washrooms > 0)
    list.push(
      suggest(
        'washroom-care',
        Math.ceil(washrooms / WASHROOMS_PER_PERSON),
        'Every day',
        `1 person for every ${WASHROOMS_PER_PERSON} washrooms: they have ${formatNumber(washrooms)}`,
      ),
    );
  if (area > 0) {
    const weekly = WEEKLY_DEEP.includes(industry);
    list.push(
      suggest(
        'deep-cleaning',
        Math.max(1, Math.ceil(area / DEEP_AREA_PER_PERSON)),
        weekly ? 'Every week' : 'Every month',
        `1 person for every ${formatNumber(DEEP_AREA_PER_PERSON)} sq ft: they have ${formatNumber(area)} sq ft`,
      ),
    );
  }
  return list.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
}

/** Units still missing in a month: what an order made from the suggestion asks for. */
export const missing = (s: ProductSuggestion) => Math.max(0, s.quantity - s.bought);
