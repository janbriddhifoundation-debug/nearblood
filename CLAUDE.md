# NearBlood — project guide

NearBlood connects blood requesters, donors and NGOs (India-focused: Indian phone regex, INR/UPI). Four roles, each with its own dashboard area: `admin` (set in DB only), `ngo`, `user` (blood requester), `donor`. Development stage: NGO onboarding is live; public blood requests are not yet active.

**Roles vs capabilities:** `User.role` is one value and only decides the default dashboard (`utils/roleRoutes.ts → getDashboardPath`). `user` and `donor` are both *personal* accounts (`isPersonalRole`): they can always use `/user/*` (request blood) and can use `/donor/*` once a `Donor` row is linked via `Donor.userId`. So one person can be requester and donor. Session carries `donorId` + `donorStatus` (PENDING → NGO approves → APPROVED; REJECTED can re-apply). Donors added by an NGO have no `userId` until the person signs up with the same email and "links" (claims) the record.

## Stack

- **Next.js 15 App Router** + React 19 + TypeScript (strict). Dev server: `npm run dev` → http://localhost:3002
- **UI:** Ant Design v5 (primary components) + Tailwind CSS v4 (layout/spacing/typography). `@ant-design/icons` for icons.
- **Auth:** NextAuth v5 (beta) with Google only — `src/auth.ts`. Role, `organisationId`, `isApprovedNgo` are put on the session via `/api/auth/get-user` (Prisma can't run in the edge auth callbacks).
- **DB:** PostgreSQL + PostGIS via Prisma (`prisma/schema.prisma`, client in `prisma/prisma.ts`). `location` columns are `geography`, set with raw SQL (`ST_SetSRID(ST_MakePoint(lng, lat), 4326)`). Request IDs come from the DB function `generate_request_id()` (`doc/dbFunctions.txt`).
- **Files:** S3-compatible store via AWS S3 SDK (`src/utils/s3Client.ts`, `/api/v1/upload-file`, `/api/s3/[...path]`). In production it's the `nearblood-files` container on the VPS (`S3_ENDPOINT`); without `S3_ENDPOINT` the client falls back to Cloudflare R2 (`R2_*` vars).
- **Client state:** zustand (`src/stores/useUserStore.ts`). **HTTP:** axios. **Dates:** dayjs.
- **Validation:** zod for API bodies (`src/validationSchema/requestSchema.ts`), yup + formik for forms (`NgoSchema.ts`, `NgoEventSchema.ts`).
- **Maps:** leaflet / react-leaflet; place search via LocationIQ (`LocationAutoComplete`).
- Also present: recharts, react-countup, qrcode, html2canvas, Sentry (prod only), next-nprogress-bar.
- **Hosting:** Docker on the VPS (app + PostgreSQL/PostGIS + file store), nginx + certbot in front. How to deploy, back up and move: `doc/DEPLOY.md`.

## Layout of `src/`

```
app/
  page.tsx                  public home page (currently a placeholder — being rebuilt)
  layout.tsx                root: AntdRegistry > ConfigProvider(colorPrimary #ff0000) > SessionProvider > Providers > antd App
  user/ ngo/ admin/ donor/  role areas, each with a client layout.tsx (Sider + Header + Content); onboarding pages render without the chrome
  view-certificate/[n]/     public certificate verification
  api/auth/...              NextAuth + get-user/upsert-user
  api/v1/{user,ngo,admin,public}/...   REST route handlers
components/   reusable client components (PascalCase, one per file, default export)
views/        large page bodies pulled out of page.tsx (UserRequestView, ...)
services/     server-side helpers returning {error, response, ...} (userService.getActiveUser, donorService.getActiveDonor)
hooks/        client hooks (useJoinAs — role-aware "Become a donor" / "Register NGO" CTAs)
utils/        pure helpers (getErrorMessage, showValidationErrors, bigintUtils, s3Client)
types/        shared interfaces, `I` prefix (IBloodRequest, IDonor) + next-auth augmentation
data/         constants (BLOOD_GROUPS, NGO_TYPES)
validationSchema/  zod / yup schemas
stores/       zustand stores
middleware.ts role-based route guard for /user, /ngo, /admin
```

## Coding conventions (follow these for all new code)

The codebase has two formatting styles. **New code uses the original style** (the one in `services/`, `utils/`, `stores/`, layouts, `views/`), which `.prettierrc` encodes:

- Tabs for indentation, double quotes, semicolons, trailing commas.
- **No spaces inside braces:** `import {Button} from "antd";`, `const {data} = await axios.get(...)`.
- Long lines are fine (printWidth 200) — keep JSX props on one line unless it hurts readability.
- No blank line between every statement; group related lines.
- Don't reformat existing files you aren't otherwise changing.

Patterns to copy (these are the good-quality examples):

- **API route handler** — see `api/v1/ngo/events/route.ts`, `api/v1/user/requests/route.ts`:
  1. `const {error, response, user} = await getActiveUser(); if (error) return response;`
  2. role check → `403` with `{error: "..."}`
  3. validate body with zod `safeParse`; on failure return `{success: false, errors: flattened.fieldErrors, formErrors}` with 400 (the client's `showValidationErrors` understands this shape)
  4. Prisma query; for lists use `Promise.all([findMany, count])` and return `{success: true, data, pagination: {page, pageSize, total, totalPages}}`
  5. `catch (error) { return NextResponse.json({error: getErrorMessage(error)}, {status: 500}); }`
  - Type `where` objects with `Prisma.XxxWhereInput`; validate enum query params against the Prisma enum.
  - Raw SQL returning counts → run through `convertBigIntToNumber`.
  - Import Prisma as `import {prisma} from "../../../prisma/prisma"` (relative — the `@/` alias only covers `src/`).
- **Forms** — formik; when the API validates with zod, validate the form with the same schema via `zodFormikValidate(schema)` (see `views/DonorRegistrationView.tsx`).
- **Client data fetching** — `useState` for `loading`/data, `useCallback` fetch fn + `useEffect`, `try { setLoading(true) ... } catch (e) { message.error(getErrorMessage(e)) } finally { setLoading(false) }`. Use `showValidationErrors(e)` after form submits.
- **Tables** — a separate `components/XxxTable.tsx` with an exported `XxxRecord` interface, typed props (`data, loading, page, pageSize, total, onTableChange, ...`), `ColumnsType<XxxRecord>`, server-side pagination (see `NgoEventsTable.tsx`).
- **Conditional rendering** — `<Show IF={cond}>...</Show>` from `components/Show.tsx` is the house idiom.
- **Navigation** — inside dashboards use `useRouter` from `next-nprogress-bar` (shows the progress bar).
- **Constants** go in `data/`, shared types in `types/` — don't redefine `BLOOD_GROUPS` etc. inline.
- **Role checks** — admin routes use `requireAdmin("<permission>")` (permissions per staff role in `utils/adminPermissions.ts`); other roles `requireRole([...])`, donor routes `getActiveDonor()`. For NGOs, `user.organisationId` is only set once the NGO is approved, so `if (!user.organisationId)` also blocks pending NGOs.
- **Files** — upload via `/api/v1/upload-file` (add new `type` → folder there), serve via `/api/s3/<folder>/<file>`. Any new folder must be added to `services/fileAccessService.ts` (public / signed-in / restricted) or it 404s.
- **Audit** — admin and other sensitive actions call `logAudit(user, {action, entityType, entityId, summary})` from `services/auditService.ts` (never throws). Shown on admin → Logs.
- **Settings** — tunable numbers/switches live in `PlatformSetting` via `getPlatformSettings()` (`services/settingsService.ts`, defaults in `validationSchema/settingsSchema.ts`). Don't hard-code radii, donation gaps or certificate text.
- **Charts** — recharts inside `components/ChartCard.tsx` (chart/table toggle, validated `CHART_COLORS`; single series in brand red, max 24px bars, 4px rounded ends).
- **Money** — always integer **paise** (`amountPaise`), computed on the server (`services/payments/donationService.ts`). Every gateway path marks success through the idempotent `markDonationSucceeded()`. Payers never see the platform/NGO split.
- **Secrets** — gateway keys, SMTP password, WhatsApp token and bank account numbers are encrypted with `utils/encryption.ts` (`SETTINGS_ENCRYPTION_KEY`, never change it once set). Integration settings: `services/integrationService.ts`; the admin UI only learns which secrets are set.
- **Email / WhatsApp** — event functions in `services/messaging/emails.ts` and `whatsappMessages.ts`; call them through `runInBackground()` so the response isn't delayed. WhatsApp only goes to people who opted in (`User.whatsappOptIn`, `Organisation.whatsappOptIn`). Every send is in `MessageLog`.
- **Notifications** — after an action that someone else should know about, call `notifyUsers` / `notifyOrganisation` / `notifyDonors` / `notifyAdmins` from `services/notificationService.ts` (never throws; donors only receive them if they have a login).
- **Transactions** — the old hosted dev DB was ~400 ms per round trip. Interactive `prisma.$transaction(async (tx) => ...)` with more than ~3 queries needs a bigger timeout (see `CAMP_TRANSACTION_OPTIONS`).
- **Public pages** — home sections live in `components/Home/`; public data comes from `services/homeService.ts` (cached) and `/api/v1/public/*`. Never expose donor contacts or full names publicly (Wall of Heroes uses "First L." and respects `Donor.showOnWall`). Brand tokens in `globals.css` (`bg-brand`, `text-ink`, `font-display`). Inner public pages wrap in `components/Public/PublicShell` + `PageHero`; long text uses `.prose-nb`. Benefit copy lives once in `components/Public/Benefits.tsx`. Hide a home section when it has nothing to show (see `bands` in `views/HomeView.tsx`).
- **SEO** — every public page sets `alternates: {canonical: "/path"}` (don't set a page-level `openGraph` unless it brings its own image, or the site-wide share card is lost). Site URL, name and JSON-LD builders live in `data/Seo.ts`; render them with `components/Seo/JsonLd.tsx`. FAQ text shown on a page also goes into `faqJsonLd`.
- **Links with a background** — antd's global `a {background-color: transparent}` beats Tailwind utilities, so on `<Link>`/`<a>` write `!bg-brand`, `hover:!bg-gray-50` (same as the existing `!text-white`).
- **Shared UI** — `components/DashboardShell.tsx` is the chrome for every dashboard layout (sidebar/drawer, bell, account menu; pass `areaLabel`, `items`, no logout item). `components/StatCard.tsx` for dashboard numbers, `components/Support/SupportCenter.tsx` for tickets.
- Server-side helpers return discriminated unions `{error: true, response} | {error: false, ...}` (see `userService.ts`).

Avoid (exists in old code, don't repeat): leftover `console.log`s, placeholder dropdown items (`antgroup.com` links in layouts), `!!!` triple negation, big inline `style={{}}` objects when Tailwind classes would do, hard-coded colours that differ from the brand palette, duplicating the "find organisation for this user" query when `getActiveUser().user.organisationId` already has it.

## Design system

- **Brand:** Blood Red `#E11D2E` (`bg-brand`, antd `colorPrimary`), dark `#B91524` (`brand-dark`), tint `#FDECEE` (`brand-soft`), Ink `#1B1F2A` (`text-ink`). Fonts: Poppins for headings (`font-display`), Inter for body — both loaded in `app/layout.tsx`.
- **Neutrals:** text `gray-900` headings, `gray-600` body, `gray-500` muted; borders `#D9D9D9` / `gray-200`; white surfaces, `gray-50` page backgrounds.
- **Logo:** `/public/sitelogo.png` (black "NEAR" + red "BLOOD" with a drop in the B). Hero image `/public/bg.png` (gloved hand with blood vial, teal background) used with a dark gradient overlay.
- **Marketing/public pages** (see `app/page.tsx`, incl. its commented-out sections — they show the intended look):
  - Section: `py-16 sm:py-24`, inner `container mx-auto px-4 sm:px-6 lg:px-8`, intro block `max-w-3xl mx-auto text-center mb-12 sm:mb-16`.
  - H1 `text-4xl md:text-6xl font-extrabold uppercase tracking-tighter`; H2 `text-3xl md:text-4xl font-bold tracking-tight text-gray-900`; lead `text-lg font-medium text-gray-600`.
  - Cards: white, `rounded-xl shadow-lg border border-gray-100 p-6/8`, hover lift; icon in a `h-12 w-12 rounded-full bg-red-100` circle with `!text-red-500` icon.
  - Alternating section backgrounds: white, `bg-red-50`, dark slate gradients (`from-slate-800 via-slate-700 to-gray-800`) for stats/CTA.
  - Buttons are antd `Button`: primary `!h-[44px] !font-semibold !px-6`; ghost-on-dark `!bg-white/10 !border-white/30 !text-white`.
  - Sticky header with logo left, `AuthButtons` right; footer centered logo + tagline + copyright.
- **Dashboard pages:** antd `Layout` with 280px light `Sider`, white `Header` (bell + avatar), white `Content`. Page body: `<div className="dashboard-page">` (centred, 1320px max, less padding on phones), title `text-2xl font-semibold mb-5`, subtitle `text-sm text-gray-600 mb-10`, filter row `flex flex-wrap gap-3 mb-6`, stat cards in a responsive grid.
- Theme tokens are in the `@theme` block of `globals.css`; add new ones there rather than hard-coding colours.
- Must work on mobile: check pages at 375px. `DashboardShell` switches the sidebar to a drawer below `lg`.

## Domain notes

- Request lifecycle is a log in `RequestActivity` (latest row = status): `REQUEST_SENT` → `DONORS_ASSIGNED` → `DONATION_PROOF_SUBMITTED` → `REQUEST_CLOSED`. Add rows with `createRequestActivity`. Every step (who, when, which NGO/donor) is also kept in `RequestEvent` via `recordRequestEvent` (`services/requestEventService.ts`, wording in `data/RequestEvents.ts`): the admin request page and reports read it. Pass `requestId` to `notify*`, `sendEmail` and `sendWhatsapp` for anything about a request.
- NGO onboarding: role `ngo` without organisation → `/ngo/registration`; organisation with `approvedAt = null` → `/ngo/awaiting-approval`; admin approves via `/api/v1/admin/ngo/[id]/approve`.
- NGOs cover regions (`OrganisationRegion` with geography points) — used for geo matching of requests.
- Donors belong to an organisation; `RequestDonors` links donors to requests; `DonationCertificate` is issued per `RequestDonors` and publicly verifiable at `/view-certificate/[certificateNumber]`.
- `NgoEvent` = blood donation camps (status `ACTIVE | ONGOING | CLOSED`).

## Working rules

- Env vars: see `env.example`. Real values are kept outside the repo — never commit or print them.
- Run `npm run lint` and `npx tsc --noEmit` after changes. There is no test suite.
- **Schema changes — careful:** `prisma/migrations` is stale (only the original User/Request tables; the rest of the DB was built with `db push`/manual SQL). **Never run `prisma migrate dev` or `migrate reset`** — it would try to reset the database. Until a baseline migration exists, write the change in `schema.prisma`, show the SQL (`npx prisma migrate diff`), and get the user's OK before applying it. Then `npx prisma generate`.
- Roadmap and planned designs (donor role etc.) live in `doc/ROADMAP.md`.
- Git default branch is `main`. After `npm ci`, run `npx prisma generate` before type-checking (the generated client isn't committed).
