import { describe, expect, it } from 'vitest';
import type { Paginated } from '@/api/types';
import type { Paginated as GeneratedPaginated } from '@/api/generated';

/**
 * `types.ts` restates the pagination envelope because the OpenAPI codegen
 * flattens the server's generic into `items: unknown[][]`, which would erase
 * the element type at every call site.
 *
 * Restating a server shape by hand is exactly the practice that let this file
 * drift two generations behind the data model, so the exception is paid for
 * here: these assertions fail the build if the envelope's scalar fields ever
 * change on the server, which is the only way the local copy could go wrong.
 */
describe('Paginated envelope', () => {
  it('carries the same scalar fields as the generated schema', () => {
    // Compile-time: each local scalar must be assignable from the generated
    // one and vice versa. A renamed or retyped field breaks `tsc -b`, which
    // is the actual assertion — the runtime expect below just keeps Vitest
    // from reporting an empty test.
    type LocalScalars = Omit<Paginated<never>, 'items'>;
    type GeneratedScalars = Omit<GeneratedPaginated, 'items'>;

    const identity: (value: LocalScalars) => GeneratedScalars = (value) => value;
    const reverse: (value: GeneratedScalars) => LocalScalars = (value) => value;

    const sample: LocalScalars = { total: 3, page: 1, limit: 20 };
    expect(reverse(identity(sample))).toEqual(sample);
  });

  it('preserves the element type the generated schema erases', () => {
    const page: Paginated<{ id: string }> = {
      items: [{ id: 'a' }],
      total: 1,
      page: 1,
      limit: 20,
    };
    // The point of the local copy: this reads as `string`, not `unknown`.
    const first: string | undefined = page.items[0]?.id;
    expect(first).toBe('a');
  });
});
