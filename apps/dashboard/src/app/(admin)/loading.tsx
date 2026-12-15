import { RouteLoading } from '@/components/skeletons/RouteLoading';

/*
 * Shown inside the admin shell (rail and topbar stay usable) while a page's data or its own
 * loading.tsx is on its way. It draws the skeleton of the page being opened (picked from the
 * URL), the same one that page's loading.tsx shows, instead of a generic card.
 */
export default RouteLoading;
