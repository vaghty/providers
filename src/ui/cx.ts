/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Written by `node tools/ds-sync.mjs`. See tools/ds/components.mjs.
 */

/**
 * Joins class names, dropping anything falsy.
 *
 * Deliberately not `clsx`: both apps cap their runtime dependencies at
 * react, react-dom and wouter, and this is the entire feature.
 */
export type ClassValue = string | number | false | null | undefined;

export function cx(...parts: ClassValue[]): string {
  return parts.filter((part): part is string => typeof part === 'string' && part !== '').join(' ');
}
