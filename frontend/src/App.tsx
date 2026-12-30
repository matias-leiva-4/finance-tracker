import { useDashboardSummary } from "./api/useDashboardSummary";
import { formatCLP } from "./format/formatCLP";

/** Unstyled placeholder. The dashboard screen replaces it later (T4). */
export default function App() {
  const { data, isPending, isError } = useDashboardSummary();

  if (isPending) {
    return <p>Cargando…</p>;
  }
  if (isError) {
    return <p>No se pudo cargar el resumen.</p>;
  }

  return (
    <main>
      <h1>Gasto del mes</h1>
      <p>{formatCLP(data.month_total)}</p>
      <ul>
        {data.category_totals.map(({ category, total }) => (
          <li key={category ?? "uncategorized"}>
            <span>{category ?? "Sin categoría"}</span>{" "}
            <span>{formatCLP(total)}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
