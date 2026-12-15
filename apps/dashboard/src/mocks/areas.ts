// Mock data. Read it only through src/lib/data, never from a page or component.
import type { AreaPoint } from '@/types/assign';

/**
 * Approximate centre of each Hyderabad area the customers are in, plus the Hitec City hub
 * where staff without a current site start from. Used for straight-line distances on Assign
 * staff. TODO(maps): replace with geocoded site addresses and road distances.
 */
export const HUB_AREA = 'Hitec City';

export const areaPoints: AreaPoint[] = [
  { area: 'Hitec City', lat: 17.4474, lng: 78.3762 },
  { area: 'Ameerpet', lat: 17.4375, lng: 78.4483 },
  { area: 'Attapur', lat: 17.37, lng: 78.43 },
  { area: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
  { area: 'Financial District', lat: 17.412, lng: 78.337 },
  { area: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
  { area: 'Himayatnagar', lat: 17.401, lng: 78.487 },
  { area: 'Jubilee Hills', lat: 17.4319, lng: 78.4073 },
  { area: 'Kompally', lat: 17.536, lng: 78.487 },
  { area: 'Kondapur', lat: 17.46, lng: 78.364 },
  { area: 'Kukatpally', lat: 17.4948, lng: 78.3996 },
  { area: 'Madhapur', lat: 17.4483, lng: 78.3915 },
  { area: 'Manikonda', lat: 17.4027, lng: 78.386 },
  { area: 'Miyapur', lat: 17.4968, lng: 78.3614 },
  { area: 'Nanakramguda', lat: 17.417, lng: 78.342 },
  { area: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
];
