# Deployment

## Selected managed-platform stack (Vercel + Render + MongoDB Atlas + ImageKit)

The repository includes a Vercel config (`vercel.json`) for the Vite SPA and a Render Blueprint (`render.yaml`) for the Express/Socket.IO API. The Blueprint currently selects Render's free plan for preview deployment. **Do not use that plan for live restaurant shifts:** free web services sleep after 15 minutes without inbound HTTP/WebSocket traffic, can take about a minute to wake, have an ephemeral filesystem, and may be restarted or suspended. Render documents the free service as suitable for previews and hobby projects. Upgrade the API to a paid always-on plan before onboarding restaurants.

### Domain and cookie requirement

Use two HTTPS hostnames under the same domain you control, for example `app.example.com` on Vercel and `api.example.com` on Render. The refresh cookie is `HttpOnly`, `Secure`, and `SameSite=None` in production so cross-origin Vercel-to-Render requests can include it. The cookie is session-scoped (it expires when the browser session ends); the server-side refresh session rolls forward for 14 days by default and can be configured to no less than one day. Some browsers block third-party cookies even with `SameSite=None`, so related custom domains or a same-origin API proxy provide the most reliable sign-in persistence. Set `WEB_ORIGIN` to the exact Vercel app origin (no path or trailing slash) and `FRONTEND_URL` to that same origin. Use the API origin plus `/api/v1` for the Vercel `VITE_API_URL` setting.

### Provisioning sequence

1. Commit and push the repository to the Git provider you will connect to both services. In the current local checkout, Git reports the project files as untracked, so establish a deliberate, reviewable source baseline before connecting deployments. Do not commit `.env` files, production database dumps, or generated private credentials.
2. In MongoDB Atlas, create separate staging and production databases and database users with access only to the application database. Add the Render service's outbound IP ranges from its dashboard to the Atlas network access list. Avoid `0.0.0.0/0`; for production, use the narrowest available egress allowlist and evaluate dedicated static egress if your plan supports it. Put the production connection string only in Render. `MONGODB_URI` is canonical; the server also accepts `ATLAS_MONGODB_URI` as a fallback when `MONGODB_URI` is unset. If both are set, `MONGODB_URI` takes precedence. The local `.env` keeps `MONGODB_URI` pointed at local MongoDB, so adding the Atlas alias there alone does not switch the local app to Atlas.
3. In ImageKit, create a server-side restricted API key with media read/write permission. Keep the private key in Render as `IMAGEKIT_PRIVATE_KEY`. The API uploads through ImageKit and stores only the hosted image URL and ImageKit file ID in the product record. The private key is never a Vite variable.
4. Create the Render web service from `render.yaml`. Select the repository root, and set `WEB_ORIGIN` and `FRONTEND_URL` to the final Vercel app origin. Render generates `ACCESS_TOKEN_SECRET` and `PLATFORM_ADMIN_TOKEN`; store the admin token in your secret manager. Keep `IMAGE_STORAGE_PROVIDER=imagekit` and the adapters `disabled` until Razorpay, WhatsApp Cloud API, or a reachable printer has been configured. Cash/card/UPI recorded at the POS remain available; online provider checkout, WhatsApp sends, and server-side printer jobs return a clear unavailable response while disabled.
5. Add the Render custom domain `api.example.com` and the DNS record Render requests. Wait for TLS to become active. Verify `/health` and `/ready` before publishing the frontend.
6. In Vercel, import the same repository. For a repository-root Vercel project, the root `vercel.json` builds `@restovia/web` and publishes `apps/web/dist`. If the Vercel Project Root Directory is `apps/web`, the nested `apps/web/vercel.json` builds the web package and publishes `dist`. In either case, the SPA rewrite sends deep links to `index.html`. Avoid a dashboard Output Directory override that conflicts with the selected root. Set `VITE_API_URL=https://api.example.com/api/v1` for Production and Preview/Development as appropriate. Vite variables are compiled into the frontend bundle and must never contain secrets.
7. Add the Vercel custom domain `app.example.com`; set both Render origins to `https://app.example.com`. Redeploy the API after changing those values, then deploy the frontend. The API origin, browser API URL, CORS origin, cookie site relationship, email links, invitations, and QR links must all agree.
8. Configure production email delivery before allowing signup. The app needs SMTP for verification, password-reset, and invitations; without it these actions fail closed. Render Free blocks outbound SMTP ports 25, 465, and 587, so the free Blueprint cannot provide production email through the app's current SMTP adapter. Use a paid Render service with an approved SMTP route, or implement an email HTTP API provider before launch.
9. Smoke-check registration and verification email, login/refresh/logout, direct API CORS, Socket.IO reconnect, QR link, product upload/replace/remove, and `/ready`. Use a new staging tenant and database first; never seed demo fixtures into production.

### Required Render variables

`render.yaml` selects the Resend HTTPS API by default so the Free web service can send verification, invitation, and password-reset emails without SMTP ports. Supply `RESEND_API_KEY` and `SMTP_FROM` in Render. Verify the sender domain with Resend before sending to customer addresses. Until email setup is complete, the Blueprint temporarily sets `SKIP_REGISTRATION_EMAIL_VERIFICATION=true`; this lets new workspace owners sign in without a verification email. Set it to `false` after delivery is working. This bypass applies only to public workspace registration; invitations and password resets still use the configured provider. To use SMTP on a paid Render service instead, set `EMAIL_PROVIDER=smtp` and supply `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`; set `SMTP_PORT` to the provider's supported port (typically 465 or 587). Never paste email credentials into GitHub or Vite environment variables.

For Resend, create an API key with sending access limited to the verified sender domain. The backend calls `https://api.resend.com/emails` over HTTPS with a ten-second timeout; the API key stays server-side. Resend's free transactional-email plan currently lists 3,000 emails per month with a 100-per-day limit; review its current [pricing and limits](https://resend.com/pricing) before production use.

The app currently initializes Redis only when `REDIS_URL` is supplied; the audited request paths do not use it for a cache, queue, or distributed rate limiter. You can leave it unset for this first deployment and `/ready` will report MongoDB readiness. Before scaling API instances, move auth rate limiting and Socket.IO pub/sub/session coordination to shared infrastructure and test them across instances.

### Important free-tier limits

- **Render Free:** preview only; sleeping/cold starts, ephemeral disk, one instance, and outbound SMTP restrictions make it unsuitable for restaurant shifts and production signup.
- **MongoDB Atlas Free:** useful for staging and small demos, with a hard 0.5 GB storage cap and 10 GB in/10 GB out rolling seven-day transfer limits. Use a backed-up production cluster before storing customer or financial records.
- **ImageKit:** keep a usage alert/budget and validate the selected plan's image storage, transformation, and bandwidth quota before importing a large catalog.
- **Vercel:** frontend static hosting works with this SPA; the backend remains on Render because Restrovia runs a long-lived Express/Socket.IO process.

## Local development

Use `docker compose up -d mongo redis`, then `npm install`, `npm run dev:server`, and `npm run dev:web`. Copy `apps/server/.env.example` to `apps/server/.env`. Local Compose at the repository root is for development only and uses development provider defaults.

## Production prerequisites

- Managed MongoDB replica set with automated backups and a tested restore procedure. Keep the URI private and grant the application database user only the required database privileges.
- HTTPS reverse proxy/load balancer, stable public frontend URL, and an exact `WEB_ORIGIN` allowlist.
- Independently generated `ACCESS_TOKEN_SECRET` and `PLATFORM_ADMIN_TOKEN` values, kept in a secret manager.
- Live payment/messaging credentials and a reachable ESC/POS printer only when those providers are enabled.
- Configure SMTP for account verification and security emails. Without it, development-only security links are returned in API responses.

## Production containers

Create a deployment `.env` outside version control with `WEB_ORIGIN`, `FRONTEND_URL`, `MONGODB_URI`, `ACCESS_TOKEN_SECRET`, `PLATFORM_ADMIN_TOKEN`, and provider settings. Then run `docker compose -f docker-compose.production.yml up --build -d`. The production compose file exposes only the web container; the API is on the internal Compose network and MongoDB/Redis are external services. Terminate TLS at a managed ingress and proxy WebSocket upgrades for `/socket.io/`.

Production startup rejects the development JWT secret, missing admin token, missing MongoDB URI, non-HTTPS origins, local ephemeral image storage, and development payment/messaging/printer adapters. Disabled adapters are explicit and return unavailable errors for those optional operations; configure live adapters and credentials before advertising those features. Test the container build and `/ready` endpoint in staging first.

## Security and operations

`/health` is liveness; `/ready` checks configured MongoDB and Redis dependencies. Platform administration is available at `/platform-admin`; provide `PLATFORM_ADMIN_TOKEN` in the console. Protect access to this token as a root credential, rotate it during incident response, and do not expose the API directly to the public internet.

Set backup retention and point-in-time recovery with the MongoDB provider. Schedule restore drills. Apply database indexes/migrations in a controlled release job. Monitor API logs, readiness, authentication failures, provider webhook failures, and payment reconciliation. Configure firewall rules so only the application can reach MongoDB/Redis. Keep webhook secrets and SMTP/provider credentials out of build arguments and browser variables.

Nginx sets baseline frame, MIME, referrer, and permissions headers. TLS/HSTS, WAF, rate limiting at the edge, centralized logs/metrics/alerts, secret rotation automation, external penetration testing, and formal disaster-recovery objectives remain responsibilities of the deployment environment.

## CI

`.github/workflows/ci.yml` runs on pushes and pull requests: Node 22 dependency install, web/API build, lint, and tests with a MongoDB service. Provider integration tests use mocked HTTP or local endpoints and do not need production credentials.
