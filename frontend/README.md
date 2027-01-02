# Finanzas — frontend

React + TypeScript (strict) app built with Vite. It reads the Django API through a client typed from `../schema.yml`.

## Commands

| Command              | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `npm install`        | Install dependencies                                      |
| `npm run dev`        | Dev server on http://localhost:5173 (proxies to Django)   |
| `npm run build`      | Type-check and build to `dist/`                           |
| `npm run preview`    | Serve the production build locally                        |
| `npm test`           | Run the Vitest suite once                                 |
| `npm run lint`       | ESLint                                                    |
| `npm run format`     | Prettier, writes changes                                  |
| `npm run typecheck`  | `tsc -b` without building                                 |
| `npm run gen:api`    | Regenerate `src/api/schema.d.ts` from `../schema.yml`     |
| `npm run sync:login` | Copy the ink waves, GSAP and Bebas Neue to Django's login |

Run `npm run gen:api` after the Django API schema changes, and commit the generated file.

## Running against local Django

1. Start Django on port 8000 from the repo root: activate the virtualenv, `export DJANGO_DEBUG=True`, make sure Postgres is up (`docker start finance-db`), then `python manage.py runserver`.
2. In `frontend/`, run `npm run dev` and open http://localhost:5173.

The Vite dev server proxies `/api`, `/accounts`, `/admin` and `/static` to `http://localhost:8000`, so the Django session cookie stays same-origin. If you are not logged in, the API answers 403 and the app sends you to Django's login, which brings you back to the page you were on.
