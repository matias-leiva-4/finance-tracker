# Deploying React and Django as one Vercel project

`vercel.json` makes one Vercel project serve two services on the same domain:

| Path | Service | Why |
|------|---------|-----|
| `/api/*`, `/admin/*`, `/accounts/*`, `/static/*` | `django` (repo root, `config.wsgi.application`) | Django's URLs already include these prefixes, and Vercel forwards the original path. |
| everything else | `web` (`frontend/`, Vite static build in `dist`) | React owns `/` and every client route; unknown paths fall back to `index.html`. |

Both apps share one origin, so the dashboard API can authenticate with Django's session cookie.

Vercel Services is in **Beta**. Treat the first preview deploy as the real test of this file. The list of claims that only a preview can prove is in [Unverified until a preview deploy](#unverified-until-a-preview-deploy).

## Quick path

1. Check the project settings in the Vercel dashboard ([Dashboard settings](#1-dashboard-settings)).
2. Give the **Preview** environment its own variables ([Preview environment variables](#2-preview-environment-variables)).
3. Push the branch and open its preview URL. Vercel builds previews for branches other than `main`.
4. Work through the [preview checks](#3-check-a-preview-deployment).
5. Merge to `main`. Production auto-deploys from `main`.
6. Run the [production checks](#4-after-production-deploys). If anything breaks, [roll back](#5-roll-back).

## 1. Dashboard settings

Open **Project → Settings → Build and Deployment**.

| Setting | Value | Notes |
|---------|-------|-------|
| Root Directory | empty (repository root) | `vercel.json` sits at the root, and both service `root`s are relative to it. |
| Framework Preset | leave it first, then switch to **Services** if needed | The `services` docs don't ask for a preset change. Only the older `experimentalServices` docs say "Set the framework for your existing project to **Services**". If the build log doesn't show two services (`django` and `web`), set the preset to **Services** and redeploy. |
| Build Command, Output Directory, Install Command | no overrides | With `services`, Vercel doesn't accept these at the top level. Each service sets its own in `vercel.json`. |
| Node.js Version | 22.x or newer | Vite 8 needs Node 20.19+ or 22.12+. |

Under **Deployment Protection**, previews are usually protected by Vercel Authentication. You can open them in a browser where you are logged in to Vercel. `curl` needs a [Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) secret, sent as the `x-vercel-protection-bypass` header.

## 2. Preview environment variables

All services share the project's environment variables. Today the variables may exist for **Production** only. Open **Settings → Environment Variables** and give **Preview** its own values:

| Variable | Preview value | Why |
|----------|---------------|-----|
| `DJANGO_SECRET_KEY` | a new key, different from production | Settings refuse to start without it when debug is off. Generate one with `python -c "from django.core.management.utils import get_random_secret_key as g; print(g())"`. |
| `DJANGO_ALLOWED_HOSTS` | `.vercel.app` | Preview hosts change on every deploy (`<project>-<hash>-<team>.vercel.app`) and per branch (`<project>-git-<branch>-<team>.vercel.app`). The leading dot allows every subdomain. That is broad, so use it for Preview only. Production keeps its exact host. |
| `DATABASE_URL` | a **Neon branch** of the production database (pooled URL) | A preview that writes to production would mix test data into your real expenses. A Neon branch starts as a copy and is safe to throw away. |
| `DJANGO_DEBUG` | unset | Same as production. Previews then run the production security settings: HTTPS redirect, secure cookies, HSTS. |

Vercel doesn't run migrations. If the preview database is new, or the branch adds migrations, run them from your machine against that database before you test:

```sh
DATABASE_URL='<preview pooled url>' python manage.py migrate
DATABASE_URL='<preview pooled url>' python manage.py createsuperuser   # only if the branch has no user yet
```

## 3. Check a preview deployment

Open the preview URL in a browser that is logged in to Vercel, but **not** logged in to Django yet.

- [ ] **Build log**: both services build. `web` runs `npm ci` and `npm run build`. `django` runs `collectstatic`.
- [ ] **`/`** shows the React app. The tab title is `Finanzas`.
- [ ] **A deep link** such as `/cualquier/ruta` also shows the React app, not a 404. This proves the SPA fallback works.
- [ ] **`/api/dashboard/`** returns **403** with a DRF JSON body (`{"detail": ...}`). It comes from Django, not from Vercel.
- [ ] **`/admin/`** shows the Django admin login **with its CSS**. The CSS proves `/static/` reaches Django's collected files.
- [ ] **`/accounts/login/`** shows the Django login page. Log in.
- [ ] After login you land on **`/`**, which is `LOGIN_REDIRECT_URL`. The React app loads the dashboard without redirecting you back to the login page.
- [ ] **`/api/dashboard/`** now returns **200** with JSON.
- [ ] **Shortcut route** reaches Django. Without a token it must answer **401** with DRF JSON:

  ```sh
  curl -i -X POST https://<preview-host>/api/expenses/shortcut/ \
    -H 'x-vercel-protection-bypass: <bypass secret>'
  ```

  A Vercel HTML page or a React page means the request did not reach Django.

If any check fails, don't merge. Open the deployment's **Build Logs** and **Runtime Logs**. Django logs errors to stderr when debug is off.

## 4. After production deploys

Production keeps its current variables: `DATABASE_URL`, `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`.

- [ ] Repeat the checks above on https://finance-tracker-kappa-blush-24.vercel.app.
- [ ] Run the iOS Shortcut once and confirm the expense appears in `/admin/`.

## 5. Roll back

| Situation | Action |
|-----------|--------|
| Production is broken now | In **Deployments**, open the last good production deployment and choose **Instant Rollback**. Vercel builds services separately, then deploys or rolls them back together, so React and Django return to the same moment. |
| After an Instant Rollback | Vercel stops promoting new `main` deploys to production until you promote one again by hand. Promote a fixed deployment once it is ready. |
| You want the code back too | `git revert` the deploy commit on a branch, check its preview, then merge. Reverting only `vercel.json` brings back zero-config Django, which no longer serves `/` (it returns 404 since the React change). Revert the frontend change too, or keep the rollback and fix forward. |

## Unverified until a preview deploy

Nothing below could be checked locally. Only a preview deploy proves it.

1. A service `root` of `"."` (the repository root) is accepted next to a service rooted at `frontend/`. The docs say only that `root` is "relative to `vercel.json`".
2. `"framework": "django"` keeps today's zero-config behaviour inside a service: `manage.py` detection, `WSGI_APPLICATION` entrypoint, automatic `collectstatic`.
3. `/static/*`, rewritten to the `django` service, serves the collected files from the CDN. The docs describe this only for a Django-only project.
4. `frontend/` and its `node_modules` stay out of the Django function bundle, which is limited to 500 MB.
5. The per-service `installCommand` and `buildCommand` run inside `frontend/`. The docs imply it but don't say it.
6. The service-scoped rewrite `/(.*)` to `/index.html` serves real files such as `/assets/*.js` first and falls back only for unknown paths. The docs give "precedence ... to the filesystem prior to rewrites" for top-level rewrites only.
7. `/api/:path*` style sources match the bare prefix too (`/api`, `/admin`). This was checked locally with `path-to-regexp` 6, not with Vercel's router.
8. The dashboard preset needs no change for `services`.
9. Behaviour after an Instant Rollback (row two of the rollback table) comes from general Vercel behaviour, not the Services docs.

## Sources

- https://vercel.com/docs/services: "Use `services` for new projects."
- https://vercel.com/docs/services/experimental: "Vercel rejects deployments that use `experimentalServices` in projects created on or after July 6, 2026."
- https://vercel.com/docs/services/routing: "The service receives the original request path. `GET /api/users` reaches `my_backend` as `/api/users`, not `/users`."
- https://vercel.com/docs/services/config-reference: per-service `root`, `framework`, `installCommand`, `buildCommand`, `outputDirectory`, `rewrites`.
- https://vercel.com/docs/frameworks/full-stack/django: "When your Django project has `STATIC_ROOT` configured, Vercel automatically runs `collectstatic` during the build and serves the collected files from the Vercel CDN."
- https://vercel.com/docs/frameworks/frontend/vite: the SPA rewrite `{ "source": "/(.*)", "destination": "/index.html" }`.
