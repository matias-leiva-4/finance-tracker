import { routes } from "../navigation/routes";

const { name } = routes.expenses;

/** The month's expenses, one by one. The first frame draws the same title (firstFrame.ts). */
export function ExpensesScreen() {
  return (
    <main className="frame-screen" tabIndex={-1} aria-label={name}>
      <h1 className="frame-page-title" data-frame="hero">
        {name}
      </h1>
    </main>
  );
}
