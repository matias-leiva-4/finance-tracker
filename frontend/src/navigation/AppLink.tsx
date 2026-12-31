import type { ComponentProps } from "react";
import { routes, type Route } from "./routes";
import { openRoute } from "./useRoute";

type AppLinkProps = Omit<ComponentProps<"a">, "href" | "onClick"> & {
  to: Route;
};

/** A real link, so the browser can still open it in a new tab; only a plain click stays in the app. */
export function AppLink({ to, ...props }: AppLinkProps) {
  return (
    <a
      href={routes[to].path}
      {...props}
      onClick={(event) => {
        const isPlain =
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey;
        if (isPlain) {
          event.preventDefault();
          openRoute(to);
        }
      }}
    />
  );
}
