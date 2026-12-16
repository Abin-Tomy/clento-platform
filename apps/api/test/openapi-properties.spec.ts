import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/*
 * There is no Swagger compiler plugin (no Nest CLI), so a DTO property without @ApiProperty is
 * silently left out of openapi.json, and of the generated client. This reads the source of
 * src/ and fails on any such property.
 *
 * A class counts as a DTO, and every one of its properties needs a Swagger property decorator,
 * when any of these is true:
 * - it is in a dto/ folder or a *.dto.ts file;
 * - the class has @ApiSchema;
 * - any of its properties has a class-validator or Swagger decorator.
 *
 * Reading the source rather than the loaded classes also catches a property with no decorator
 * at all, which leaves nothing behind at run time.
 */

const SWAGGER_PROPERTY = new Set([
  'ApiProperty',
  'ApiPropertyOptional',
  'ApiResponseProperty',
  'ApiHideProperty',
]);

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

/** Names a file imports from a module, keyed by the local name: `{ IsInt: 'class-validator' }`. */
function importedNames(source: ts.SourceFile): Map<string, string> {
  const names = new Map<string, string>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
      continue;
    }
    const module = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) {
        // `import { ApiProperty as Prop }` still counts: compare the imported name.
        names.set(element.name.text, `${module}#${(element.propertyName ?? element.name).text}`);
      }
    }
  }
  return names;
}

/** The imported name behind a decorator, for example `class-validator#IsInt`, or undefined. */
function decoratorOrigin(
  decorator: ts.Decorator,
  imports: Map<string, string>,
): string | undefined {
  const target = ts.isCallExpression(decorator.expression)
    ? decorator.expression.expression
    : decorator.expression;
  return ts.isIdentifier(target) ? imports.get(target.text) : undefined;
}

/** `Class.property` for every DTO property in `text` without a Swagger property decorator. */
export function undocumentedProperties(fileName: string, text: string): string[] {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const imports = importedNames(source);
  const inDtoFile = /(^|[\\/])dto[\\/]|\.dto\.ts$/.test(fileName);
  const missing: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isClassDeclaration(node)) {
      const origins = (target: ts.HasDecorators) =>
        (ts.getDecorators(target) ?? []).map((d) => decoratorOrigin(d, imports));
      const isSwaggerProperty = (origin: string | undefined) =>
        origin?.startsWith('@nestjs/swagger#') === true &&
        SWAGGER_PROPERTY.has(origin.slice('@nestjs/swagger#'.length));

      const properties = node.members.filter(
        (member): member is ts.PropertyDeclaration =>
          ts.isPropertyDeclaration(member) &&
          !member.modifiers?.some((m) => m.kind === ts.SyntaxKind.StaticKeyword) &&
          !ts.isPrivateIdentifier(member.name),
      );
      const isDto =
        inDtoFile ||
        origins(node).includes('@nestjs/swagger#ApiSchema') ||
        properties.some((property) =>
          origins(property).some(
            (origin) => origin?.startsWith('class-validator#') || isSwaggerProperty(origin),
          ),
        );

      if (isDto) {
        const className = node.name?.text ?? '(anonymous class)';
        for (const property of properties) {
          if (!origins(property).some(isSwaggerProperty)) {
            missing.push(`${className}.${property.name.getText(source)}`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return missing;
}

function sourceFiles(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .map((path) => join(SRC, path))
    .filter(
      (path) =>
        path.endsWith('.ts') &&
        !path.endsWith('.spec.ts') &&
        !/[\\/]generated[\\/]/.test(relative(SRC, path)),
    );
}

describe('OpenAPI property decorators', () => {
  it('flags a DTO property without @ApiProperty', () => {
    const text = `
      import { ApiProperty } from '@nestjs/swagger';
      import { IsInt, IsString } from 'class-validator';
      export class LineDto {
        @ApiProperty() @IsInt() quantity: number;
        @IsString() note: string;
        unitPricePaise: number;
        static readonly MAX = 10;
      }
      export class NotADto { cache = new Map(); }
    `;
    expect(undocumentedProperties('src/modules/orders/orders.service.ts', text)).toEqual([
      'LineDto.note',
      'LineDto.unitPricePaise',
    ]);
  });

  it('treats every class in a dto file, or with @ApiSchema, as a DTO', () => {
    const response = `export class OrderDto { id: string; }`;
    expect(undocumentedProperties('src/modules/orders/dto/order.ts', response)).toEqual([
      'OrderDto.id',
    ]);
    expect(undocumentedProperties('src/common/x/order.dto.ts', response)).toEqual(['OrderDto.id']);

    const schema = `
      import { ApiSchema } from '@nestjs/swagger';
      @ApiSchema({ name: 'Order' }) export class OrderView { id: string; }
    `;
    expect(undocumentedProperties('src/common/x/views.ts', schema)).toEqual(['OrderView.id']);
  });

  it('accepts the other Swagger property decorators, also when renamed', () => {
    const text = `
      import { ApiHideProperty, ApiPropertyOptional as Optional } from '@nestjs/swagger';
      import { IsOptional } from 'class-validator';
      export class FilterDto {
        @Optional() @IsOptional() q?: string;
        @ApiHideProperty() @IsOptional() internal?: string;
      }
    `;
    expect(undocumentedProperties('src/x.ts', text)).toEqual([]);
  });

  it('finds no undocumented DTO property in src', () => {
    const files = sourceFiles();
    // Guard against scanning nothing: the health DTOs must be among the files read.
    expect(files.some((path) => path.endsWith('health.dto.ts'))).toBe(true);

    const missing = files.flatMap((path) =>
      undocumentedProperties(path, readFileSync(path, 'utf8')).map(
        (property) => `${relative(SRC, path).replaceAll('\\', '/')}: ${property}`,
      ),
    );
    expect(missing, 'Add @ApiProperty (or @ApiPropertyOptional) to each of these').toEqual([]);
  });
});
