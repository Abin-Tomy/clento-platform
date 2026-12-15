import type { City, RolePermissions, TeamMember } from '@/types/team';

/*
 * Settings (18): who can sign in, what each role may use, and the cities.
 * The five members are the reference's. Abin Tomy is the Super admin shown in the rail footer.
 */
export const teamMembers: TeamMember[] = [
  { id: 'usr-01', name: 'Abin Tomy', email: 'abin@clento.in', role: 'super-admin', access: 'all' },
  {
    id: 'usr-02',
    name: 'Ramchander S.',
    email: 'ram@clento.in',
    role: 'owner',
    access: 'all',
  },
  {
    id: 'usr-03',
    name: 'Priya K.',
    email: 'priya@clento.in',
    role: 'operations',
    access: 'hyderabad',
  },
  { id: 'usr-04', name: 'Venu N.', email: 'venu@clento.in', role: 'store', access: 'hyderabad' },
  { id: 'usr-05', name: 'Divya M.', email: 'divya@clento.in', role: 'finance', access: 'all' },
];

/*
 * Orders to Bookings are the reference's first four rows (Owner without Orders as drawn). The
 * rest follow each role's job: Operations runs services and people, Store runs stock and
 * complaints about orders, Finance sees money. Only the Owner role reaches Settings.
 */
export const rolePermissions: RolePermissions = {
  owner: {
    orders: false,
    products: true,
    inventory: true,
    bookings: true,
    customers: true,
    staff: true,
    contracts: true,
    complaints: true,
    finance: true,
    settings: true,
  },
  operations: {
    orders: true,
    products: true,
    inventory: true,
    bookings: true,
    customers: true,
    staff: true,
    contracts: true,
    complaints: true,
    finance: false,
    settings: false,
  },
  store: {
    orders: true,
    products: true,
    inventory: true,
    bookings: false,
    customers: false,
    staff: false,
    contracts: false,
    complaints: true,
    finance: false,
    settings: false,
  },
  finance: {
    orders: true,
    products: true,
    inventory: false,
    bookings: true,
    customers: true,
    staff: false,
    contracts: true,
    complaints: false,
    finance: true,
    settings: false,
  },
};

export const cities: City[] = [
  { id: 'hyderabad', name: 'Hyderabad', status: 'live' },
  { id: 'bengaluru', name: 'Bengaluru', status: 'planned' },
];
