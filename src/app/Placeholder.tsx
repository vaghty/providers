import { Card } from '@/components/Card';

/** Temporary stand-in for a route whose phase has not been built yet.
 *  Names the phase so an unfinished screen is self-documenting. */
export function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="flex flex-col gap-4">
      <h1>{title}</h1>
      <Card>
        <p className="text-sm text-(--color-text-soft)">
          این صفحه در {phase} ساخته می‌شود.
        </p>
      </Card>
    </div>
  );
}
