/**
 * The three route groups. Every business controller sits under exactly one of them and carries
 * that group's role guard (added with the Login and roles module):
 *
 *   @Controller(`${RouteGroup.Admin}/bookings`)     -> /v1/admin/bookings      (dashboard)
 *   @Controller(`${RouteGroup.Customer}/bookings`)  -> /v1/customer/bookings   (customer app)
 *   @Controller(`${RouteGroup.Staff}/jobs`)         -> /v1/staff/jobs          (staff app)
 *
 * Only /health and /health/ready live outside them.
 */
export const RouteGroup = {
  Admin: 'v1/admin',
  Customer: 'v1/customer',
  Staff: 'v1/staff',
} as const;

export type RouteGroup = (typeof RouteGroup)[keyof typeof RouteGroup];
