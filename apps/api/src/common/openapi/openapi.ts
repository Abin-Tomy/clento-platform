import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, getSchemaPath, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { INTERNAL_ERROR_MESSAGE } from '../errors/to-error-response.js';
import { ErrorBodySchema } from './error-schema.js';

/** `HealthController` + `ready` -> `healthReady`; `AdminBookingsController` + `list` -> `adminBookingsList`. */
export function operationId(controllerKey: string, methodKey: string): string {
  const controller = controllerKey.replace(/Controller$/, '');
  return `${controller.charAt(0).toLowerCase()}${controller.slice(1)}${methodKey.charAt(0).toUpperCase()}${methodKey.slice(1)}`;
}

/**
 * The OpenAPI document of the HTTP API, read from the controllers and DTOs of `app`. The export
 * (src/openapi.ts) writes it to apps/api/openapi.json, which @clento/api-client is generated from.
 *
 * There is no Nest CLI, so no Swagger compiler plugin: every DTO property needs its own
 * `@ApiProperty` (see apps/api/README.md, OpenAPI).
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Clento API')
    .setDescription(
      'Admin (/v1/admin), customer app (/v1/customer) and staff app (/v1/staff) routes. ' +
        'Amounts are whole paise; times are UTC ISO 8601; calendar days are YYYY-MM-DD IST dates. ' +
        'Every error has the ErrorBody shape, and its requestId equals the X-Request-Id header.',
    )
    // The API's major version, matching the /v1 route prefixes.
    .setVersion('1')
    // Any route can fail on our side; the body never says why (docs/decisions/0004, rule 11).
    .addGlobalResponse({
      status: 500,
      description: `INTERNAL_ERROR: ${INTERNAL_ERROR_MESSAGE}`,
      schema: { $ref: getSchemaPath(ErrorBodySchema) },
    })
    // The access token from any sign-in route: `Authorization: Bearer <token>`. Routes that
    // need one carry the scheme; a token works only in the route group that issued it.
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();

  return SwaggerModule.createDocument(app, config, {
    extraModels: [ErrorBodySchema],
    operationIdFactory: operationId,
  });
}

/** The exact text of apps/api/openapi.json: two-space JSON and a final newline. */
export function serializeOpenApi(document: OpenAPIObject): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}
