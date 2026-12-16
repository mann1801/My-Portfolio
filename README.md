# Mann Soni — portfolio

A one-page portfolio built as a scroll journey through a 3D scene. An orange
buddy made of about 700 cubes travels with you and rebuilds itself into each
section's object: a speech bubble, a laptop, a graduation cap, a rocket, one
pipeline per project, a trophy and a paper plane. Halfway down it flips a
light switch and the page goes from warm paper to glowing embers.

Every piece of content is edited from the admin panel at `/admin`.

Designed and built with Claude.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- three.js with @react-three/fiber, drei and postprocessing; Lenis for smooth scrolling
- PostgreSQL through Prisma 7
- Vitest for tests

## Running locally

Requires Node 20.12 or newer and a PostgreSQL database.

```bash
npm install
cp .env.example .env.local      # then fill in the values
npx prisma migrate deploy       # creates the tables and the default profile
npm run seed                    # creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev                     # http://localhost:3000
```

To copy the content of a running site into an empty local database, save the
JSON from its `/api/public/{projects,skills,experience,education,hackathons,certifications}`
endpoints as `<name>.json` in a folder and run `npm run seed -- --from <folder>`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build and server |
| `npm test` | Unit tests, plus database tests when `DATABASE_URL` is set |
| `npm run lint` | ESLint |
| `npm run admin:set-password` | Creates the admin account or replaces its password, from `ADMIN_EMAIL` / `ADMIN_PASSWORD` |

When the production build is served over plain `http://localhost`, sign in to
the admin with Chrome or Firefox: the session cookie is marked `Secure`, which
Safari does not accept over plain HTTP. Use `npm run dev` for Safari.

## Environment variables

See [.env.example](.env.example). `DATABASE_URL` and `JWT_SECRET` are required
everywhere. The app refuses to issue or accept admin sessions unless
`JWT_SECRET` is at least 32 characters; there is deliberately no fallback.

## Deploying (Vercel)

The `vercel-build` script runs `prisma migrate deploy` before `next build`.
Migrations in this repository only add tables, so they are safe to apply to a
database that an older deployment is still using.

The script sets `PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1`. Prisma normally takes
a session-level advisory lock while migrating, but `DATABASE_URL` goes through
a connection pooler (Neon's `-pooler` host), where a session lock can be left
held on a pooled connection after the build ends. Every later build then fails
with `P1002 ... Timed out trying to acquire a postgres advisory lock`. The
trade-off is that two builds must not migrate at the same moment, so avoid
pushing a new migration to two branches at once.

Before the first deploy of this version, in the Vercel project settings:

1. Set `JWT_SECRET` to a new random value of at least 32 characters. Earlier
   versions of this code fell back to a secret that is public in the Git
   history, so rotate it even if one is already set.
2. Make sure the admin password is not `admin`, the old seed default. To
   change it, run this once with the production connection string:
   `DATABASE_URL='...' ADMIN_EMAIL='...' ADMIN_PASSWORD='...' npm run admin:set-password`
3. Optionally set `NEXT_PUBLIC_SITE_URL` to the production address.

## How it is put together

**Content.** `lib/data.ts` loads everything the page shows in one concurrent
batch. The page is prerendered and cached; every admin write calls
`revalidatePath('/')`, so edits appear immediately without a redeploy.

**Admin.** Pages under `app/admin/(panel)` verify the session token on the
server before rendering. The six resource APIs share one implementation
(`lib/adminCrud.ts`) that authenticates, validates the body against a zod
schema in `lib/validation.ts` and writes only the validated fields. Login and
the contact form are rate limited with an atomic counter in Postgres
(`lib/rateLimit.ts`).

**Scene.** The page marks sections with `data-scene="<shape>"`. `Runtime`
measures those elements and turns the scroll offset into a stage position
(`lib/scene/store.ts`); the scene reads it every frame. Because stages come
from the DOM, adding projects in the admin adds stages to the journey with no
code change.

Shapes are functions over a unit cube (`lib/scene/shapes.ts`).
`lib/scene/voxelize.ts` compiles each one into exactly N cube positions, so any
shape can morph into any other: cube *i* simply flies to position *i* of the
next shape. The buddy is a single instanced mesh (`components/scene/Buddy.tsx`).

**Sharpness.** The canvas renders at the display's own pixel ratio, and
nothing is blurred on top of it: there is no depth-of-field pass and no CSS
`backdrop-filter` over the canvas (both soften the image, and the latter has to
be recomputed every frame). Each cube gets a darker edge line in its shader so
it stays distinct even when the whole shape glows one colour.

**Degrading gracefully.** The scene picks a quality tier from the device and
steps down if the frame rate drops (`lib/scene/quality.ts`). With
`prefers-reduced-motion` there is no loader, smooth scrolling or flying, and
shapes swap in place. Without WebGL the page is complete on its own and shows
a flat pixel buddy. Without JavaScript all content is still rendered.

## Editing content

| Admin page | Controls |
| --- | --- |
| Profile | Name, rotating roles, tagline, availability badge, About text, focus areas, contact details, CV link, search-engine title and description |
| Experience, Education | The matching sections |
| Skills | The skills list and the 3D skyline (tower height is the proficiency) |
| Projects | Featured projects. Steps in "Architecture flow", separated by `->`, become the nodes of that project's 3D pipeline |
| Hackathons, Certifications | The achievements section |

In About paragraphs, wrap words in `**double asterisks**` to emphasise them.
In descriptions, start lines with `-` or `–` to make bullet points.
