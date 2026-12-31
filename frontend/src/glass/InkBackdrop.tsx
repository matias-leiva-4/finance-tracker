import { inkWaves, type SceneSize } from "./inkWaves";

/** The waves of ink behind the whole dashboard. Decorative: no name, no pointer events. */
export function InkBackdrop({ scene }: { scene: SceneSize | null }) {
  if (scene === null) {
    return null;
  }
  return (
    <svg
      className="frame-backdrop"
      style={{ position: "absolute" }}
      width={scene.width}
      height={scene.height}
      aria-hidden="true"
      focusable="false"
    >
      {inkWaves(scene).map(({ tone, path }, index) => (
        <path
          key={index}
          d={path}
          style={{ fill: `var(--color-backdrop-wave-${tone})` }}
        />
      ))}
    </svg>
  );
}
