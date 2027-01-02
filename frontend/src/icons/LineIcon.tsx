/** One icon of the family: lines only, in the colour of the text around it. Always beside a name, so never heard. */
export function LineIcon({ path }: { path: string }) {
  return (
    <svg
      className="frame-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}
