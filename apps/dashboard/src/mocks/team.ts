import type { City, RolePermissions, TeamMember } from '@/types/team';

/*
 * Settings (18): who can sign in, what each role may use, and the cities.
 * The first five members are the reference's; the rest run stock and stores. Clento Admin is the Super admin shown in the rail footer.
 */
export const teamMembers: TeamMember[] = [
  {
    id: 'usr-01',
    name: 'Clento Admin',
    email: 'admin@clento.in',
    role: 'super-admin',
    access: 'all',
  },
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
  {
    id: 'usr-04',
    name: 'Venu N.',
    email: 'venu@clento.in',
    role: 'store',
    access: 'hyderabad',
    storeId: 'store-01',
  },
  { id: 'usr-05', name: 'Divya M.', email: 'divya@clento.in', role: 'finance', access: 'all' },
  {
    id: 'usr-06',
    name: 'Meghana T.',
    email: 'meghana@clento.in',
    role: 'inventory',
    access: 'all',
  },
  {
    id: 'usr-07',
    name: 'Sana F.',
    email: 'sana@clento.in',
    role: 'store',
    access: 'hyderabad',
    storeId: 'store-02',
  },
  {
    id: 'usr-08',
    name: 'Kiran R.',
    email: 'kiran@clento.in',
    role: 'store',
    access: 'hyderabad',
    storeId: 'store-03',
  },
];

/*
 * Orders to Bookings follow the reference's first rows, but the Main admin (owner) has Orders
 * too: they run everything. The
 * rest follow each role's job: Operations runs services and people, Inventory runs stock and
 * vendors, Store runs one store, Finance sees money. Only the Owner role reaches Settings.
 */
export const rolePermissions: RolePermissions = {
  owner: {
    orders: true,
    discounts: true,
    products: true,
    inventory: true,
    stores: true,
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
    discounts: true,
    products: true,
    inventory: true,
    stores: true,
    bookings: true,
    customers: true,
    staff: true,
    contracts: true,
    complaints: true,
    finance: false,
    settings: false,
  },
  inventory: {
    orders: true,
    discounts: false,
    products: true,
    inventory: true,
    stores: true,
    bookings: false,
    customers: false,
    staff: false,
    contracts: false,
    complaints: false,
    finance: false,
    settings: false,
  },
  store: {
    orders: false,
    discounts: false,
    products: false,
    inventory: false,
    stores: true,
    bookings: false,
    customers: false,
    staff: false,
    contracts: false,
    complaints: false,
    finance: false,
    settings: false,
  },
  finance: {
    orders: true,
    discounts: true,
    products: true,
    inventory: false,
    stores: false,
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
