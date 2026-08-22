/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * MoneyBreakdown, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import type { ReactNode } from 'react';
import { formatToman } from '@/domain/money';
import { cx } from '@/ui/cx';

export interface MoneyLine {
  label: ReactNode;
  /** Integer Rial, as the API returns it. Never Toman — see the note below. */
  rial: number;
  /**
   * `debit` is money leaving the reader (a penalty, a commission), `credit`
   * is money arriving. Drives both the sign and the colour.
   *
   * `total` is the settled figure, on its own rule at the bottom.
   */
  kind?: 'plain' | 'debit' | 'credit' | 'total';
  /** Suppress the line entirely when it is zero. Defaults to true. */
  hideWhenZero?: boolean;
}

/**
 * U+200E LEFT-TO-RIGHT MARK.
 *
 * Without it, `−۵۰٬۰۰۰ تومان` renders with the minus to the RIGHT of the
 * digits. The bidi algorithm classes a bare minus as neutral, so in an RTL
 * paragraph it resolves into the surrounding RTL run instead of into the
 * number — and a deduction that reads `۵۰٬۰۰۰−` looks like a typo.
 *
 * The LRM is a strong left-to-right character, so it opens an LTR run that
 * the minus and the digits both join; the unit word after them is strongly
 * RTL and starts its own run. The minus then sits where a Persian reader
 * expects it, immediately to the left of the figure.
 *
 * Verified by screenshot, not by reasoning — bidi is the one area where
 * reasoning about the result and looking at the result routinely disagree.
 */
const LRM = '\u200E';

interface MoneyBreakdownProps {
  lines: readonly MoneyLine[];
  /** Fine print under the list — the cancellation policy, the settlement date. */
  note?: ReactNode;
  className?: string;
}

/**
 * The lines that make up a total, in a sunken well.
 *
 * This is the single most repeated structure in the product — the deposit and
 * guarantee fee at booking, the penalty and refund at cancellation, gross
 * minus commission at settlement, and the earnings on the payout screen are
 * all this component — and before it existed every one of them was laid out
 * by hand, with four different alignments and three different ways of showing
 * a deduction.
 *
 * ── TWO RULES IT ENFORCES ────────────────────────────────────────────────
 *
 * **It takes Rial and formats Toman itself.** The API speaks integer Rial;
 * users read Toman. The ÷10 lives in `formatToman` and nowhere else, and
 * accepting a pre-formatted string here would be the obvious place for a
 * second one to appear.
 *
 * **A deduction is signed as well as coloured.** The minus is in the text,
 * so the line still reads correctly to someone who cannot see the red.
 */
export function MoneyBreakdown({ lines, note, className }: MoneyBreakdownProps) {
  const visible = lines.filter(
    (line) => line.rial !== 0 || line.hideWhenZero === false || line.kind === 'total',
  );

  return (
    <div className={cx('vg-money', className)}>
      {visible.map((line, index) => {
        const kind = line.kind ?? 'plain';
        const signed =
          kind === 'debit'
            ? `${LRM}−${formatToman(Math.abs(line.rial))}`
            : formatToman(line.rial);

        return (
          <div
            // Labels are ReactNode, so index is the only stable key available.
            // The list is derived from one object per render and never
            // reordered, so this is safe here in a way it usually is not.
            key={index}
            className={cx('vg-money__row', kind !== 'plain' && `vg-money__row--${kind}`)}
          >
            <span>{line.label}</span>
            <span>{signed}</span>
          </div>
        );
      })}
      {note && <p className="vg-money__note">{note}</p>}
    </div>
  );
}
