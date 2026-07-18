import { Button } from '@/components/Button';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { strings } from '@/lib/strings';
import { faDigits, formatDuration } from '@/lib/format';
import {
  DISPLAY_ORDER,
  addRange,
  copyDayToAll,
  invalidRanges,
  removeRange,
  totalOpenMinutes,
  updateRange,
  type WeekDraft,
} from '@/features/schedule/weekModel';

/** 15-minute granularity: finer options make the select unusable on mobile
 *  and no barber schedules to the minute. */
const STEP = 15;
const TIME_OPTIONS = Array.from({ length: (24 * 60) / STEP + 1 }, (_, i) => i * STEP);

function timeLabel(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return faDigits(
    `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  );
}

function TimeSelect({
  value,
  onChange,
  invalid,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  invalid: boolean;
  label: string;
}) {
  return (
    <select
      value={value}
      aria-label={label}
      aria-invalid={invalid || undefined}
      onChange={(event) => onChange(Number(event.target.value))}
      className="vg-num h-9 rounded-(--radius-sm) border border-(--color-border) bg-(--color-surface) px-2 text-sm transition-colors duration-(--duration-fast) hover:border-(--color-accent)/40 aria-invalid:border-(--color-danger)"
    >
      {TIME_OPTIONS.map((minutes) => (
        <option key={minutes} value={minutes}>
          {timeLabel(minutes)}
        </option>
      ))}
    </select>
  );
}

export interface WeeklyHoursEditorProps {
  draft: WeekDraft;
  onChange: (next: WeekDraft) => void;
}

export function WeeklyHoursEditor({ draft, onChange }: WeeklyHoursEditorProps) {
  return (
    <div className="flex flex-col gap-2">
      {DISPLAY_ORDER.map((dayOfWeek) => {
        const ranges = draft[dayOfWeek] ?? [];
        const invalid = invalidRanges(ranges);
        const closed = ranges.length === 0;

        return (
          <div key={dayOfWeek} className="vg-panel p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold">
                  {strings.weekday.long[dayOfWeek]}
                </span>
                {closed && (
                  <span className="rounded-full bg-(--color-inactive-bg) px-2 py-0.5 text-xs text-(--color-inactive-text)">
                    تعطیل
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1">
                {!closed && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onChange(copyDayToAll(draft, dayOfWeek))}
                  >
                    اعمال به همه روزها
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<PlusIcon />}
                  aria-label={`افزودن بازه به ${strings.weekday.long[dayOfWeek]}`}
                  onClick={() => onChange(addRange(draft, dayOfWeek))}
                >
                  بازه
                </Button>
              </span>
            </div>

            {ranges.length > 0 && (
              <div className="mt-3 flex flex-col gap-2">
                {ranges.map((range, rangeIndex) => {
                  const bad = invalid.has(rangeIndex);
                  return (
                    <div
                      key={rangeIndex}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <TimeSelect
                        value={range.start}
                        invalid={bad}
                        label="ساعت شروع"
                        onChange={(start) =>
                          onChange(
                            updateRange(draft, dayOfWeek, rangeIndex, { start }),
                          )
                        }
                      />
                      <span className="text-(--color-text-faint)">تا</span>
                      <TimeSelect
                        value={range.end}
                        invalid={bad}
                        label="ساعت پایان"
                        onChange={(end) =>
                          onChange(
                            updateRange(draft, dayOfWeek, rangeIndex, { end }),
                          )
                        }
                      />
                      <span className="text-xs text-(--color-text-faint)">
                        {range.end > range.start
                          ? formatDuration(range.end - range.start)
                          : '—'}
                      </span>
                      <button
                        type="button"
                        aria-label="حذف بازه"
                        onClick={() =>
                          onChange(removeRange(draft, dayOfWeek, rangeIndex))
                        }
                        className="ms-auto grid size-8 place-items-center rounded-(--radius-sm) text-(--color-text-faint) transition-colors duration-(--duration-fast) hover:bg-(--color-danger-bg) hover:text-(--color-danger)"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  );
                })}
                {invalid.size > 0 && (
                  <p role="alert" className="text-xs text-(--color-danger)">
                    بازه‌های این روز با هم تداخل دارند یا پایان قبل از شروع است.
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      <p className="px-1 text-xs text-(--color-text-soft)">
        مجموع ساعات کاری هفته: {formatDuration(totalOpenMinutes(draft))}
      </p>
    </div>
  );
}
