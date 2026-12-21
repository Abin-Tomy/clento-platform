import createClient, { type Client, type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './generated/schema.js';

/*
 * The typed client for the Clento API (docs/decisions/0002, rule 3). The types in
 * ./generated/schema.ts are written by `npm run generate` from apps/api/openapi.json; never edit
 * them by hand. Only the layer that calls the API (src/lib/data in the dashboard) imports this.
 */

export type { components, paths };

/** Every named schema in the OpenAPI file: `ApiSchemas['TeamMember']`. */
export type ApiSchemas = components['schemas'];

/** The shared error shape: `{ error: { code, message, requestId, fields? } }` (decision 0004). */
export type ApiErrorBody = components['schemas']['ErrorBody'];

export type ApiClient = Client<paths>;

/** A client for one API base URL, such as `http://127.0.0.1:3001`. */
export function createApiClient(options: ClientOptions & { baseUrl: string }): ApiClient {
  return createClient<paths>(options);
}
