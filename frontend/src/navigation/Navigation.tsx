import { useLayoutEffect, useState } from "react";
import { navigationIcons } from "../frame/navigationIcons";
import { isSidebarCollapsed, setSidebarCollapsed } from "../frame/sidebar";
import { LineIcon } from "../icons/LineIcon";
import { AppLink } from "./AppLink";
import { routes, type Route } from "./routes";

export type NavigationActions = {
  onAddExpense?: () => void;
  onSignOut?: () => void;
};

const pages: Route[] = ["summary", "expenses"];

/**
 * A bar at the bottom of the phone, a sidebar on the Mac (frame.css). One markup for both, so the order and the
 * names are the same everywhere. An action without a handler has no button. Must match navigationHtml().
 */
export function Navigation({
  route,
  onAddExpense,
  onSignOut,
}: { route: Route } & NavigationActions) {
  const [isCollapsed, setCollapsed] = useState(isSidebarCollapsed);
  useLayoutEffect(() => setSidebarCollapsed(isCollapsed), [isCollapsed]);

  return (
    <nav className="frame-nav" aria-label="Principal">
      <span className="frame-nav-plate frame-glass" data-frame="nav" />
      <div className="frame-nav-head" data-frame="nav">
        <span className="frame-nav-brand">Finanzas</span>
        <button
          type="button"
          className="frame-nav-toggle"
          aria-expanded={!isCollapsed}
          onClick={() => setCollapsed(!isCollapsed)}
        >
          <LineIcon path={navigationIcons.collapse} />
          <span className="frame-nav-label">Barra lateral</span>
        </button>
      </div>
      <ul className="frame-nav-pages frame-glass" data-frame="nav">
        {pages.map((page) => (
          <li key={page}>
            <AppLink
              to={page}
              className="frame-nav-item"
              aria-current={page === route ? "page" : undefined}
            >
              <LineIcon path={navigationIcons[page]} />
              <span className="frame-nav-label">{routes[page].name}</span>
            </AppLink>
          </li>
        ))}
      </ul>
      {onAddExpense && (
        <button
          type="button"
          className="frame-nav-item frame-nav-add frame-glass"
          data-frame="nav"
          onClick={({ currentTarget }) => {
            // Safari does not focus a pressed button, and the form gives the focus back to what had it.
            currentTarget.focus();
            onAddExpense();
          }}
        >
          <LineIcon path={navigationIcons.add} />
          <span className="frame-nav-label">Agregar gasto</span>
        </button>
      )}
      {onSignOut && (
        <button
          type="button"
          className="frame-nav-item frame-nav-out"
          data-frame="nav"
          onClick={onSignOut}
        >
          <LineIcon path={navigationIcons.signOut} />
          <span className="frame-nav-label">Cerrar sesión</span>
        </button>
      )}
    </nav>
  );
}
