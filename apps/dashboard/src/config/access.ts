/**
 * TEMPORARY (31 Dec 2026, for the client's preview): the dashboard opens with no sign-in.
 *
 * false: every visitor goes straight to the dashboard as the Super admin with every permission.
 *   The sign-in pages redirect to it and Sign out is hidden. The dashboard stays on mock data and
 *   never calls the API, even with CLENTO_API_URL set, so an open link shows no real data.
 * true: sign-in works as built (README.md, Mock mode and API mode). Set it back before the
 *   dashboard is used with real data.
 */
export const SIGN_IN_ENABLED: boolean = false;
