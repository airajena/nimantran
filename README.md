# Nimantran

The brand was called InvitesIn3D until 29 December 2026. The brief and this folder still carry the old name.

A shop for Indian wedding invitations: 3D websites, videos, function cards and welcome signs.

**Today:** every page of the interface works, against a mock that keeps its data in the browser. There is no backend, no real payment, no email and no real sign-in. Do not put it online for customers.

## Run it

Needs Node 22 and pnpm.

```text
cd web
pnpm install
pnpm dev
```

Open http://localhost:3000. To follow an order from start to end, place one with any made-up details, then open `/studio` and play the designer. Any email, any password and any six numbers get you in.

To start again with fresh sample data, clear the site data for `localhost` in the browser.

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
| What the backend will replace | `web/src/lib/api/` |

Search the code for `OWNER TO CONFIRM` to find every fact that is still missing. When they are filled in, set `termsConfirmed` to `true` in `site.ts`: the preview notice disappears and search engines are let in.

## Check it

```text
pnpm check                 types, lint, design file, unit tests
pnpm build && pnpm e2e     every page on phone and desktop, and the full order (needs Chrome)
```

More: [plan](docs/PLAN.md), [design](docs/design.md), [threat model](docs/threat-model.md), [brief](invitesin3d-build-prompt.md).
