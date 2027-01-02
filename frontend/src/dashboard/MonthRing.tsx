import { RING_BOX, RING_RADIUS } from "../frame/ringShape";
import { RING_LENGTH, type Segment } from "./ring";

const circle = { cx: RING_BOX / 2, cy: RING_BOX / 2, r: RING_RADIUS };

/** The month's categories around the total. Hidden from screen readers: the rows say the same in words. */
export function MonthRing({ segments }: { segments: readonly Segment[] }) {
  return (
    <svg
      className="frame-ring"
      viewBox={`0 0 ${RING_BOX} ${RING_BOX}`}
      aria-hidden="true"
      focusable="false"
    >
      {segments.length === 0 && (
        <circle className="frame-ring-track" {...circle} />
      )}
      {segments.map(({ tone, start, length }) => (
        <circle
          key={tone}
          data-enter="segment"
          {...circle}
          style={{ stroke: `var(--color-chart-${tone})` }}
          strokeDasharray={`${length} ${RING_LENGTH}`}
          strokeDashoffset={-start}
        />
      ))}
    </svg>
  );
}
