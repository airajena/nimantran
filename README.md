# Nimantran

The brand was called InvitesIn3D until 29 December 2026. The brief and this folder still carry the old name.

A shop for Indian wedding invitations: 3D websites, videos, function cards and welcome signs.

**Today:** version 1 works from start to end on a developer's computer. The site takes the order, the payment (simulated until Razorpay test keys are set), the wedding details and the photos, and the API stores them and emails the team. The team works in Studio. Every design is a sample. Do not put it online for customers yet: see "Before launch".

## Run it

Needs Node 22, pnpm, Docker and a JDK (17 or later).

```text
docker compose up -d                                        database, and a mailbox at http://localhost:8025
cd api && ./gradlew bootRun --args='--spring.profiles.active=dev'
cd web && pnpm install && pnpm dev                          http://localhost:3000
```

To play the designer, make yourself an account once and sign in at `/studio`:

```text
cd api && ./gradlew bootRun --args='--spring.profiles.active=dev --create-owner=you@example.com'
```

The shop pages also work without the API. Ordering, shortlist links, messages and Studio need it. If it runs somewhere else, set `API_URL` when you build the site.

**Razorpay:** copy `.env.example` to `.env` and fill in the three test values from your own dashboard. Never send keys in a chat or put them in the repository. Then the real Razorpay window opens in place of the test one. For a program started with `gradlew`, set the same three names in the environment.

## Where things are

| To change | Go to |
|---|---|
| **Colours, fonts, sizes, buttons** | `web/src/styles/design.css`, the only place they exist |
| Prices, days, change rounds, what is included | `web/src/content/products.ts` |
| Designs and their sample names | `web/src/content/designs.ts` |
| Business name, address, contact | `web/src/content/site.ts` |
| Function pages, collections, guides, wording helper | `functions.ts`, `collections.ts`, `guides.ts`, `wording.ts` in `web/src/content/` |
| Questions, steps, family page wording | `web/src/content/` |
| Pictures | `web/src/content/images.ts`, and [docs/images.md](docs/images.md) |
| Prices and designs on the server | `api/src/main/resources/db/migration/R__catalog_entries.sql`. A test fails when it differs from the site |
| How the site talks to the API | `web/src/lib/api/`, and [api/README.md](api/README.md) |

Search the code for `OWNER TO CONFIRM` to find every fact that is still missing. When they are filled in, set `termsConfirmed` to `true` in `site.ts`: the preview notice disappears and search engines are let in.

## Check it

```text
pnpm check                 types, lint, design file, unit tests
pnpm build && pnpm e2e     every page on phone and desktop (needs Chrome)
cd api && ./gradlew test   the API, on a real database (needs Docker)
```

The full order, from the design page to the delivered links, runs only when the API is up and `STAFF_EMAIL`, `STAFF_PASSWORD` and `STAFF_KEY` hold an owner account. GitHub does this on every push.

## Before launch

- Fill in every `OWNER TO CONFIRM`, and let a lawyer read the terms, privacy notice and refund rules.
- Replace the sample designs. The API refuses orders for samples unless `ALLOW_SAMPLE_ORDERS` is `true`.
- Try real Razorpay test keys and a real email provider. Neither has been used yet.
- Add backups and monitoring.

More: [plan](docs/PLAN.md), [design](docs/design.md), [threat model](docs/threat-model.md), [brief](invitesin3d-build-prompt.md).
