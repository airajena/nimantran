# Build prompt: InvitesIn3D

You are the lead engineer and lead product designer for **InvitesIn3D** (`invitesin3d.com`), a store that sells digital invitations for Indian weddings. You own the result: architecture, security, interface, copy and tests. Work like a senior team shipping something real customers will pay on, not like someone generating a demo.

Read this whole document before writing anything. Then follow section 13, which tells you what to do first.

---

## 1. The business

**What we sell.** Four products at launch:

| Product | What the customer gets | Starting price (placeholder) | How it is made |
|---|---|---|---|
| 3D invitation website | A private link that guests open on their phone, with functions, maps, music and RSVP | ₹4,999 | Chosen design, then customised by our designer |
| Video invitation | Vertical MP4 for WhatsApp | ₹1,499 | Same |
| Function cards | Image and PDF set: haldi, mehndi, sangeet, wedding, reception | ₹799 | Same |
| Welcome sign set | Print-ready PDFs for the venue | ₹999 | Same |

These are **made-to-order services with a digital delivery**, not instant downloads. Every flow, status and message must reflect that.

**Who buys.** A bride, groom, sibling or cousin aged 22 to 38, on a mid-range Android phone, often arriving from an Instagram reel or a WhatsApp forward. They are choosing between us, cheaper Indian sellers and polished foreign template sites. Parents look over their shoulder and have a veto. A second group is Indians living abroad.

**What they need to believe before paying:**
1. This design will look good with *our* names on it.
2. It opens properly on my uncle's phone.
3. I know the full price, the delivery time and how many changes I get.
4. A real person will fix mistakes.

**Why us and not a template site:** Indian weddings first, real 3D, Indian scripts included in the normal price, a real designer who does the work, separate links for different guests, and a matching video, cards and signs. Every page should make at least one of these obvious by showing it. Any of these that the product cannot do yet must be marked `[OWNER TO CONFIRM]`, not advertised.

**The site's one job:** get a visitor from "that looks nice" to "I have paid and know what happens next" with no doubts left over.

**Later, not now:** birthdays, baby showers, housewarmings, other countries and currencies. The data model must allow them (see section 7). The interface must not show them until real designs exist.

### Hard scope rules
- **No 3D in the storefront.** No Three.js, WebGL, 3D models, tilting cards or parallax scenes. The 3D lives inside the products. The store shows products through images, short pre-rendered videos and links to live demos.
- **No customer accounts, wishlist, coupons, reviews system, blog, chat widget, AI features or multi-vendor support** in this build.
- **No microservices, Kubernetes, Kafka, Redis, GraphQL or event sourcing.** One developer will run this.

---

## 2. Tech stack

Before installing, check the current stable patch of each item in its official docs. Use the major lines below. Never use a beta, release candidate or abandoned package. If two choices are incompatible, tell me before substituting.

**Backend**
- Java 25 (LTS), Spring Boot 4.2.x, Gradle with the Kotlin DSL and a version catalogue
- Spring Web MVC, Spring Security, Spring Data JPA, Bean Validation, Actuator
- Spring Modulith to enforce module boundaries. If no stable release supports this Boot version, enforce the same rules with ArchUnit
- PostgreSQL (current stable major), Flyway migrations, Spring Session JDBC
- springdoc-openapi for the API contract
- JUnit, AssertJ, Testcontainers with real PostgreSQL. Do not test against H2

**Frontend**
- Next.js 16.x App Router, React 19.x, TypeScript in strict mode, pnpm
- Tailwind CSS, with every value coming from our own tokens
- An unstyled accessible primitive library (Radix or Base UI) for dialog, select and accordion. **Do not install a pre-styled component kit or keep any library's default look**
- React Hook Form with Zod
- API types generated from the backend's OpenAPI file. Never hand-write a type the backend already defines
- Playwright and axe for end-to-end and accessibility tests, Vitest for logic

**Infrastructure**
- Docker Compose on one small server in AWS Mumbai: Caddy, web, api, PostgreSQL
- S3 for files, CloudFront for public media, SES for email, Razorpay for payments
- GitHub Actions for CI

**Same-origin routing.** Caddy sends `/api/*` to Spring and everything else to Next.js. There is no CORS configuration because none is needed. Customer demos and finished invitations run on a **different hostname** from the store, so their code can never read store cookies.

---

## 3. Architecture

A **modular monolith**, packaged by business feature. A developer should be able to delete one module's folder and see exactly what breaks.

### Backend modules

| Module | Owns |
|---|---|
| `catalog` | Events, products, designs, packages, prices, media references |
| `ordering` | Orders, line items, price snapshot, order status |
| `payment` | Razorpay orders, payments, webhooks, refunds, reconciliation |
| `shortlist` | Family shortlists, their share links and choices |
| `briefing` | The form of names, functions, venues and wishes the customer fills in |
| `delivery` | Drafts, change requests, approval, final files and links |
| `media` | Upload, validation, private storage, signed links |
| `access` | Admin login, customer magic links, sessions |
| `notification` | Email templates and sending |
| `shared` | `Money`, clock, ID generation, error model. Nothing else |

**Rules**
- A module exposes a small public interface and events. Everything else is package-private.
- No module reads another module's tables or entities.
- Modules react to each other through domain events where the caller does not need an answer, such as `PaymentCaptured`.
- Emails and other side effects are stored in the same database transaction as the change that caused them, then sent afterwards with retries.
- Never call Razorpay, S3 or SES while holding a database transaction open.

### Folder structure

```text
invitesin3d/
├── AGENTS.md                     # short working rules for coding agents
├── README.md                     # run it locally in under 10 minutes
├── compose.yaml
├── .env.example                  # names only, never values
├── .github/workflows/ci.yml
├── docs/
│   ├── images.md                 # how each picture was made and how to replace it
│   ├── PLAN.md
│   ├── design.md
│   ├── threat-model.md
│   ├── runbook.md                # deploy, restore, rotate keys, refund
│   └── decisions/                # one short file per real decision
├── api/
│   ├── build.gradle.kts
│   ├── gradle/libs.versions.toml
│   └── src/
│       ├── main/java/com/invitesin3d/
│       │   ├── InvitesIn3dApplication.java
│       │   ├── ordering/
│       │   │   ├── OrderingApi.java        # public to other modules
│       │   │   ├── OrderPlaced.java        # public event
│       │   │   ├── web/                    # controllers, request and response records
│       │   │   ├── application/            # use cases, transaction boundaries
│       │   │   ├── domain/                 # Order, OrderStatus, business rules
│       │   │   └── persistence/            # repositories, mappings
│       │   ├── catalog/  payment/  briefing/  delivery/
│       │   ├── shortlist/  media/  access/  notification/
│       │   └── shared/
│       ├── main/resources/
│       │   ├── application.yaml
│       │   ├── db/migration/               # V001__create_catalog.sql ...
│       │   └── email/
│       └── test/java/com/invitesin3d/      # mirrors main
└── web/
    ├── src/
    │   ├── app/
    │   │   ├── (store)/                    # home, listings, design page, help, legal
    │   │   ├── (checkout)/                 # quiet layout, no navigation
    │   │   ├── (order)/                    # tracking, brief, draft review
    │   │   ├── (studio)/                   # admin
    │   │   ├── sitemap.ts  robots.ts  not-found.tsx  error.tsx
    │   │   └── layout.tsx
    │   ├── features/                       # catalog, personalise, shortlist, checkout, brief, draft-review
    │   ├── components/                     # only parts used by two or more features
    │   ├── lib/                            # api client, money, dates, analytics
    │   ├── styles/tokens.css
    │   └── content/                        # all customer-facing copy
    ├── assets/images/source/           # original pictures, see section 6
    └── e2e/
```

Small modules do not need all four layers. If a layer would hold one pass-through class, leave it out.

---

## 4. Coding principles

**Backend**
- Constructor injection only. No field injection, no static mutable state.
- Requests and responses are Java records. **Never return or accept a JPA entity in a controller.**
- Business rules live in domain classes. `order.approveDraft(...)` checks its own rules; services do not set statuses from outside.
- Money is a `long` of paise plus a currency code, wrapped in `Money`. Never `double` or `float`.
- Store times in UTC as `Instant`. Store an event's date and local time with its time zone. Inject `Clock`.
- Public IDs are random and separate from database keys. Order references are readable, such as `INV-7K4M-92QX`.
- Every list endpoint is paginated with a maximum size. No N+1 queries: assert query counts on list endpoints.
- Set `spring.jpa.open-in-view=false` and `ddl-auto=validate`. Flyway owns the schema.
- Put constraints in the database too: foreign keys, unique keys, `NOT NULL`, `CHECK`.
- Use optimistic locking on orders, briefs and drafts.
- Errors use Problem Details with a stable `code` the frontend can translate. Never leak stack traces, SQL or class names.
- Set connect and read timeouts on every outside call.

**Frontend**
- Server Components by default. Add `"use client"` to the smallest part that needs it.
- Server data stays on the server or in the URL. No global state library.
- Filters live in the URL so a listing can be shared and the back button works.
- No `any`, no unexplained `!`, no `dangerouslySetInnerHTML`, except JSON-LD that is safely serialised.
- Handle loading, empty, error and success for every view that loads data.

**Both**
- Names use the words of the business: `Design`, `Brief`, `Draft`, `ChangeRequest`. No `Manager`, `Helper`, `Util` or `Data`.
- Comments explain why. Delete comments that repeat the code.
- Do not create an interface with one implementation unless it marks a module boundary or an outside service.
- Three similar lines are better than a premature abstraction.
- No dead code, commented-out code, `console.log`, or TODO without an issue number.
- Add a dependency only when writing it ourselves would be riskier, and note why in the commit.

---

## 5. Customer journey and pages

### The flow
1. Land on a design from Instagram or on the home page.
2. Type two names and see them on every design.
3. Open the live demo on their own phone.
4. If they want, share a shortlist and let the family choose.
5. Choose a package. See the full price, delivery time and number of change rounds.
6. Pay as a guest.
7. Fill in the brief now or later through an emailed link.
8. Review the draft, ask for changes or approve.
9. Receive the final link and files.

### Pages

**Home.** The nine parts listed in section 6, in that order. Every part must look complete, using the pictures from section 6. Leave out any part whose words would have to be invented.

**Listing** (`/wedding/invitation-websites`, and one per product). Large pictures, name, starting price, delivery time. Filters only for things that differ: tradition, style, language. Show the number of results. If there are fewer than 12 designs, show no filters at all.

**Design page.** This page earns the money.
- A tall phone-shaped preview: poster first, then a short muted video. Visible thumbnails, not just dots.
- "Open the live demo", "Add to shortlist", and the "Will it open on your family's phones?" check with a QR code and share link.
- Name, one plain sentence, package choice, total price including tax, "First draft in X working days", number of change rounds.
- An event date field that says whether we can deliver in time, before they pay.
- What is included and what is not, as one scrolling page. No horizontal tabs hiding content.
- What we need from them, how changes work, refund rules in two sentences with a link.
- On mobile, a sticky bar with the price and the buy button, once the main button has scrolled away.

**Family shortlist page** (`/s/{token}`). Opened from WhatsApp by parents and relatives. Described in section 6. It must work well for someone who has never heard of us, with large text and one clear action.

**Checkout.** Guest only, one page. Ask for name, email, WhatsApp number and event date. Nothing else. Order summary always visible or one tap away. Contact details come before payment, and nobody is charged a price they have not already seen.

**Order page.** Opened by magic link. The current step in plain words, what happens next, who has to act, and when.

**Brief form.** Sections for couple, families, functions, venue, languages, music, photos, wishes. Saves by itself and says so. Can be finished later on another device. Let them reorder functions and family names, because the order matters to families. Accept Indian scripts everywhere.

**Draft review.** See the draft, write change requests as a list, submit them as one round, and see rounds left. Approving needs a clear confirmation listing the names, dates and venues to check.

**Studio (admin).** Order queue sorted by due date, order detail, brief viewer, draft upload, status changes, refund, catalogue editing. Dense and practical. No charts.

**Help, contact, terms, privacy, refunds.** Real pages with drafts clearly marked for legal review.

---

## 6. Design direction

### The feeling
**A fine stationery house, for Indian weddings.** Ivory paper, deep wine, quiet gold, elegant thin lettering and beautiful pictures. Someone who opens the site should assume the invitations are expensive before reading a price, then be pleasantly surprised.

Earlier attempts failed for two reasons: heavy rounded type with flat clip-art looked childish, and thin outline drawings looked cheap. **The pictures carry the luxury. The interface stays small and calm around them.**

### Reference, and its limits
Look at `aurelia.org.uk` for mood only: ivory and wine palette, light serif headlines, soft photography, generous space. Do **not** copy its logo, wording, artwork, photos, icons, code, or the exact arrangement of any page. Put the two home pages side by side at the end of phase 1. If a stranger could confuse them, change ours.

What must make ours recognisable:
1. Indian materials in every picture: silk, brass, marigold, mogra, sandstone, banana leaf. No roses, eucalyptus or butterflies.
2. Doors, not envelopes. Our invitations open like a palace door or a mandap curtain.
3. Indian scripts set large and beautifully, not hidden in a language menu.
4. Marigold as our own accent, used rarely.
5. The visitor's own names on every design.

### Colour

| Token | Hex | Use |
|---|---|---|
| `ivory` | `#FBF8F3` | Main page background |
| `ivory-deep` | `#F7F3ED` | Alternate sections, picture backgrounds |
| `blush` | `#F3E4DB` | One soft section per page at most |
| `white` | `#FFFFFF` | Inputs, dialogs |
| `ink` | `#181512` | Headlines and main text |
| `ink-soft` | `#5C554D` | Body and secondary text |
| `wine` | `#5A1520` | Primary buttons, links, focus, selected text |
| `wine-deep` | `#3F0D16` | Hover, pressed, the footer and one dark band |
| `gold` | `#A68352` | Hairlines, ornaments and large decorative numerals. **Never small text** |
| `gold-text` | `#7E5F33` | Small gold labels |
| `gold-pale` | `#E9D3A8` | Text and lines on wine |
| `line` | `#E4DACD` | Dividers |
| `field` | `#877B6F` | Input borders |
| `marigold` | `#D98A1F` | Our mark: selected and completed. Never text on ivory |
| `success` | `#3F5F3A` | Success text |
| `error` | `#A3261B` | Errors, always with words |

- About 80% ivory, 12% pictures, 6% wine, 2% gold and marigold.
- Families often touch turmeric to the corner of an invitation before sending the first one. Use a small marigold corner as the **selected and completed mark** on a chosen package, a finished brief section or an approved draft. Use it only for that meaning.
- No gold gradients or fake metallic shine. Gold is a flat, thin line. No dark mode in this build.

### Typography

| Role | Font | Rules |
|---|---|---|
| Headlines, design names, couple names | **Cormorant Garamond** | Weight 400, 500 at most. Tight line height (1.02 to 1.12), slight negative spacing. Turn on lining numerals, or the "3" in InvitesIn3D drops below the line |
| Body, buttons, forms, prices | **Plus Jakarta Sans** | Weight 400 and 500. Nothing in the shop is bolder than 600 |
| Hindi, Marathi, Bengali, Tamil, Telugu, Kannada, Punjabi | **Tiro** family, matching version | Weight 400, about 90% of the Latin size, more line height |
| Odia, Gujarati, Malayalam | **Noto Serif** Oriya, Gujarati, Malayalam | Same rules |

All are under the SIL Open Font License. Self-host them, load only the scripts a page needs, and include the `latin-ext` subset because it holds the ₹ sign.

Type scale, phone to desktop. Use nothing outside it:

| Step | Size | Font |
|---|---|---|
| Display | 46 → 84 px | Serif |
| Heading 1 | 36 → 60 px | Serif |
| Heading 2 | 27 → 34 px | Serif |
| Lead | 17 → 19 px | Sans |
| Body | 16 px, line height 1.65 | Sans |
| Small | 14 px | Sans |
| Label | 12 px, capitals, 0.14em spacing, `gold-text` | Sans |

- Labels are for useful facts only, such as "Odia" or "Video invitation". No more than one per section, and not above every heading.
- One italic serif phrase is allowed in the hero headline. Nowhere else.
- Prices use the sans font with tabular figures. No more than 70 characters per line.

### Pictures
This decides whether the site looks premium. **Make the pictures yourself.** I will replace them with my own later, so the site must look finished and luxurious from the first phase, with no grey boxes, no "photo needed" panels and no clip-art.

**How to make them, in this order**
1. Use an image generation tool if you have one in this environment.
2. If not, render photorealistic still scenes in Blender: real materials, soft area lighting, shallow depth of field, denoised.
3. If neither works, download photographs from Unsplash or Pexels under their licences and grade them all to match.
4. If none is possible, stop and tell me before building the hero. Do not fall back to SVG drawings, CSS art, gradients or icons.

Never sign up for or call a paid service without asking me first.

**One look for every picture.** Begin every image prompt with this block, so the site feels like a single photo shoot:

> Editorial still-life photograph for a luxury Indian wedding stationery house. Soft daylight from the upper left, long gentle shadows, warm ivory and deep wine palette with small touches of antique brass and marigold. Handloom silk, handmade paper, carved sandstone, aged brass, fresh marigold and mogra. Medium-format camera, 80mm lens, shallow depth of field, fine natural film grain, true-to-life texture, uncluttered, plenty of empty space. No text, no letters, no logos, no watermark, no people's faces, no plastic shine, no glitter, no cartoon or illustration style.

**What to make**

| File | Size | Add this to the look block |
|---|---|---|
| `hero-desktop` | 2400 × 2000 | Seen from directly above: a modern black phone with a plain blank ivory screen, lying straight on softly folded ivory raw silk. A strip of deep wine silk crosses one corner. Two marigolds, loose petals, a small brass diya, one mogra string. The left third is calm and nearly empty |
| `hero-mobile` | 1200 × 1500 | The same scene and light, phone in the centre, empty space at the top |
| `design-odia` | 1600 × 2000 | A carved stone temple doorway with a great stone wheel at its base, warm dawn light, marigold garlands, glowing empty space inside the doorway |
| `design-tamil` | 1600 × 2000 | Tall brass lamps before deep green silk with a woven gold border, jasmine and banana leaves, calm open centre |
| `design-bengali` | 1600 × 2000 | White floral floor patterns on a deep red surface, conch shell, lotus and brass, open centre |
| `design-punjabi` | 1600 × 2000 | A sunlit courtyard with mustard flowers, phulkari cloth and a carved wooden door, open centre |
| `design-marwari` | 1600 × 2000 | Layered sandstone palace arches at dusk opening to a pale glowing sky, brass lanterns, open centre |
| `design-modern` | 1600 × 2000 | A quiet white plaster archway with mogra strings and moving leaf shadows, open centre |
| `doors-closed`, `doors-inside` | 1200 × 2134 each | Straight-on carved wooden palace doors with brass studs, closed. Then the same doorway open to a softly lit courtyard, same camera and same frame |
| `family` | 2000 × 1500 | An older person's hands holding a phone with a plain blank screen, a silk sari border and glass bangles, brass tea tray out of focus |
| `set` | 2400 × 1800 | Seen from directly above on ivory paper: phone, three blank cards of handmade paper and one framed blank sign, neatly arranged, marigold petals |
| `band-silk` | 2400 × 1200 | Close view of deep wine handwoven silk, very soft folds, dark and even enough for pale text on top |
| `share` | 1200 × 630 | A crop of the hero scene with an empty left half |

Adapt these if a better idea fits the page, but keep the set consistent. Get a tradition's objects and customs right. Leave out deities and sacred texts, because families have different views on using them.

**Rules**
- **No lettering inside pictures.** Generated text comes out wrong, above all in Indian scripts. Names, dates and prices are real page text placed over the picture. Phones, cards and signs stay blank, and their position is saved so our design and the visitor's names can sit on them.
- Make at least three versions of each picture, keep the best and say why. Look at it at full size. Reject warped phones, melted petals, impossible shadows, extra fingers, repeated patterns and anything that looks computer-made.
- Put all chosen pictures side by side before using them. If one does not belong with the others in light, warmth or quality, make it again.
- Never present a generated picture as a real customer, wedding, review or team member.

**Make them easy to replace**
- Keep originals in `web/assets/images/source/` and list every picture in `web/src/content/images.ts`: file, purpose, size, alt text, focal point for phone and desktop crops, name position, how it was made, licence, and `status: "generated" | "licensed" | "owner"`.
- Components read from that list and never contain a file path. Replacing a picture means dropping in a file and editing one entry.
- Write `docs/images.md` with the final prompt or source of each picture and simple steps for me to swap in my own.

**Before launch:** generated scenery can stay in the hero, the wine band and similar places. **A design that is for sale must show stills from the real invitation**, because customers expect to receive what they see. Until then, mark those designs "Sample design" on the page and keep their order button off in production. List every picture still marked `generated` in each phase report.

### Layout
- Design for a 390 px wide phone first, then 768, 1024 and 1440. Content width up to 1240 px.
- Section spacing 88 px on a phone, 144 px on desktop. Space is what makes it feel expensive, so do not fill it.
- Vary the rhythm: a full-width picture, then a two-column section, then a grid. Never two identical sections in a row.
- Square corners on pictures and buttons, 2 px at most. Only the phone has round corners.
- Separate with space first, then a hairline, then a tint. Shadows only under real objects such as the phone, or things that float such as a dialog.
- Buttons: 52 px high, solid wine with ivory text, sentence case. Secondary is a text link with a thin underline. One primary button per screen.
- Touch targets at least 44 px.

### Home page, in order
1. **Header.** Wordmark, Designs, What you can order, How it works, Questions. On the right, "Family shortlist" with a count, once it has something in it.
2. **Hero.** Headline (starting point: "A wedding invitation they step into"), one sentence, two name fields, "See the designs". The still life fills the other half and bleeds off the edge of the screen.
3. **Three facts on one line**, no icons: starting price, first draft time, change rounds.
4. **The designs.** One large design, then a grid. Choices by tradition: Odia, Tamil, Bengali, Punjabi, Marwari and so on. During the build, use the sample designs. At launch, show only traditions that have real designs.
5. **Step inside.** The door-opening demo with the guest switch (see "Something extra").
6. **Ask the family.** The shared shortlist, shown as it looks on a parent's phone.
7. **One design, all the way to the venue.** The set picture with the four products and prices.
8. **Written the way your family writes it.** Large Indian lettering on the one dark wine band.
9. **How ordering works**, then **Questions**, then the footer.

### Something extra
Four features that give people a reason to choose us. Build them in this order. If time is short, finish the first two properly and leave the rest out.

**1. Your names, everywhere.** As the visitor types two names, they appear on the hero invitation in that design's own lettering, then on every design in the store until cleared.
- Each design stores a nameplate: position, width, font, colour, alignment, and separate settings for long names and each script.
- Names are text laid over a poster image. No image generation and no server call. Keep them in the browser until an order is placed or a shortlist is shared.
- Limit the length, count characters correctly for Indian scripts, shrink within a set minimum, then wrap to two lines. Test with "Om" and with "Venkatalakshmi Subramaniam". With no names typed, use the design's sample names.

**2. Family shortlist: "Ask the family".** In an Indian wedding the couple rarely decides alone. Let them pick up to four designs, tap "Ask the family", and share one link on WhatsApp.
- The page shows the chosen designs with the couple's names, a live demo for each, and one button: "I like this one". No login or app. A first name is optional.
- The couple sees the choices update and can go straight from the favourite to its design page.
- The text is larger here, because parents will use it. Offer the page in English and Hindi at launch, with others added as they are translated and checked.
- Say clearly before sharing: "Anyone with this link can see your names and shortlist." The couple can delete it at any time. It expires after 30 days.
- Every shared page ends with a quiet "Make a shortlist for your wedding", so it also brings in new visitors.

**3. See it as a guest.** In the "Step inside" demo, a switch changes who is looking: *Family, all functions* · *Friends, sangeet and reception* · *Office, reception only*. The functions shown change. This explains separate guest links better than any paragraph.

**4. Try it on their phone.** On each design page: "Will it open on your family's phones?" A QR code and a share link open the real demo, which says "This phone shows the full 3D version" or "This phone shows the lighter version". Both must look good.

Each of these needs a clear first-use state, an error state and a phone design before it counts as finished. The guest switch and lighter version promise things about the product itself, so mark them `[OWNER TO CONFIRM]` until real invitations support them.

### Motion
Slow, soft and rare. Motion shows what changed or lets people feel the product.
- **The doors, once per visit:** in "Step inside", two carved doors open inside the phone to show the invitation. Started by a tap. Until I supply a video of a real design, cut the `doors-closed` picture down the middle and part the two halves to reveal `doors-inside` with the visitor's names. No live 3D in the store.
- **Names** change on a design with a quick crossfade of the text only.
- **Opening a design:** the poster grows into the design page using the View Transitions API, with a plain fallback.
- **Selecting:** the marigold corner draws in.
- Feedback in 150 to 250 ms, larger moves in 400 to 700 ms with a long, soft ease-out. Animate only `transform` and `opacity`.
- One video at a time, only while visible, never with data saver or reduced motion on. With reduced motion, everything still works with instant changes.

### Do not do any of these
They make a site look cheap, childish or machine-made:
- Bold or rounded display fonts, bright primary colours, flat illustrations, stickers, emoji
- Pill buttons, badges on every card, rows of small icons with labels, rounded boxes around everything
- Sections that fade or slide up on scroll; hover lift on every card
- Floating petals, butterflies, confetti, sparkles, mandala wallpaper, elephants and peacocks as decoration
- Gold gradients, glows, glass panels, heavy shadows
- Arrows added to button text; decorative 01 / 02 / 03 numbers. Numbers are fine for the real ordering steps
- Words like "elevate", "seamless", "unforgettable", "crafted with love", "timeless"
- Default component-kit styling or default Tailwind colours

### Honesty rules
**Never invent** reviews, ratings, customer counts, press logos, "12 people are viewing", countdown timers, or crossed-out prices that were never charged. If we have no reviews, show no review section. Do not name or compare competitors on the site. Use live demos, clear terms and a named contact to build trust.

### Words
Short, plain and specific. Sentence case. A button says what happens: "Pay ₹4,999", "Ask the family", "Approve this design". The same action keeps the same name from button to confirmation. Errors say what went wrong and what to do. For example: "This photo is 32 MB. The limit is 15 MB. Try sending it to yourself on WhatsApp first to shrink it."

---

## 7. Data model

Write the full schema in `docs/PLAN.md` before coding. It must cover:

- `event_type` (wedding at launch), `product`, `design`, `design_media`, `design_nameplate`
- `package` with price in paise, currency, delivery days, change rounds, active dates
- `customer_order`, `order_item`. **Copy the name, price, tax, delivery days and change rounds into the order when it is placed.** Later catalogue edits must not alter it
- `payment_instalment` (one or two per order), `payment`, `refund`, `payment_event`
- `brief` with a version number, `brief_function`, `brief_file`
- `draft`, `change_request`, `approval`
- `shortlist` (hashed share token, hashed owner token, names, expiry), `shortlist_item`, `shortlist_choice`
- `admin_user`, `access_link`, `audit_log`, `consent_record`

**Order status**

```text
AWAITING_PAYMENT → PAID → BRIEF_RECEIVED → IN_DESIGN → DRAFT_READY
DRAFT_READY → CHANGES_REQUESTED → IN_DESIGN
DRAFT_READY → APPROVED → DELIVERED
Allowed exits: EXPIRED (unpaid), CANCELLED
```

Payment and refund states are tracked separately. Write the allowed transitions once, in the domain, and test every illegal one. If a second instalment is due, `DELIVERED` is blocked until it is captured.

---

## 8. Payments

Treat this as the most dangerous part of the system.

1. The browser sends a package ID, never an amount. The server works out the price.
2. Creating an order accepts an idempotency key, so a double tap makes one order.
3. The success callback in the browser is a hint, not proof. Verify its signature on the server.
4. **Webhook:** read the raw body, verify the HMAC signature with a constant-time comparison, and only then parse it.
5. Store the `x-razorpay-event-id` header value with a unique constraint. Also make sure one payment can be applied only once, because two different events can describe the same payment.
6. Check that the amount, currency and Razorpay order ID match our record. On a mismatch, do not mark it paid. Flag it for a person.
7. Events can arrive twice, late or out of order. Status only moves forward.
8. Save the event, answer quickly, and do the work afterwards.
9. A scheduled job compares pending payments with Razorpay, for webhooks that never arrive.
10. Refunds are made in Studio, need a reason, cannot exceed what was captured, and are written to the audit log.
11. Card, UPI and bank details never touch our server or logs.

If payment succeeds but our page fails, the customer must still get their email and order link.

---

## 9. Security and privacy

Create `docs/threat-model.md` first: assets, attackers, entry points, and the defence and test for each. Use OWASP ASVS Level 2 as the checklist. **Never claim the system has "no vulnerabilities".** Report what was checked, how, and what was not.

**Customer access**
- Magic links: at least 128 random bits, stored only as a hash, valid for 15 minutes, single use.
- Opening the link shows a "View my order" button that sends a POST. Email scanners open links and must not use them up.
- A session covers one order. Knowing an order reference or email never grants access.
- Asking for a link gives the same answer whether or not the order exists.

**Family shortlists**
- Two separate random tokens of at least 128 bits: one to view and choose, one kept by the couple to manage and delete. Store only hashes. A family member's link must never allow editing or deleting. Keep the couple's token in an `HttpOnly` cookie, never in `localStorage`, and offer to email them a link to manage it from another device.
- Show only the couple's names and the chosen designs. No dates, venues, phone numbers or order details.
- Escape names, limit their length and reject links in them, so the page cannot be used to spread scams.
- Not indexed, no-referrer, rate limited, one choice per browser that can be changed. The WhatsApp preview image and title are generic and do not contain the names.
- Delete the data when it expires or when the couple deletes it.

**Admin access**
- Argon2id password hashing, TOTP two-factor required, login throttling, roles `OWNER` and `DESIGNER`. Only `OWNER` can refund or change prices.
- No default password. Create the first owner with a one-time command.

**Every request**
- Deny by default. Check authorisation on the object, not just the route. For every order, brief, draft and file endpoint, write a test where customer A tries to reach customer B's data.
- Session cookies: `__Host-` prefix, `Secure`, `HttpOnly`, `SameSite=Lax`. Rotate the session at login. No tokens in `localStorage`.
- CSRF protection on, using Spring Security's documented setup for single-page apps. Only the signed webhook is exempt.
- Validate on the server even when the browser already did. Reject unknown fields.
- Rate limit by IP and by target on login, magic links, checkout and uploads.
- Trust forwarded headers only from our own proxy.

**Uploads**
- Upload straight to a private quarantine location with a short-lived signed form that fixes size and key.
- Allow JPEG, PNG, WebP and HEIC, up to 15 MB. No SVG, HTML or archives.
- Check the real file type, limit pixel dimensions, re-encode, and strip location metadata before use.
- Serve customer files only through short-lived signed links after an authorisation check.

**Browser**
- A strict Content Security Policy without `unsafe-inline` scripts. Allow Razorpay's domains only on checkout. Test that payment still works with it on.
- HSTS, `nosniff`, a strict referrer policy, a minimal permissions policy, and `frame-ancestors 'none'` for the store.
- Embed live demos in a sandboxed iframe from the separate hostname, or open them in a new tab.

**Personal data**
- We hold names, phone numbers, family details, photos and venue addresses. Leaking a wedding's time and place is a safety problem, so treat it that way.
- Collect only what an order needs. Record consent with the notice version.
- Never put names, phone numbers, emails or addresses in logs, URLs or analytics. Tokens appear only in the magic link and shortlist links, and are masked in logs.
- Delete briefs and photos 90 days after the event. Keep the financial records the law requires. Give the owner a way to export and delete one customer's data.
- Design for India's Digital Personal Data Protection Act. Mark the legal points a lawyer must confirm.

**Operations**
- Secrets come from the environment or a secret store. Scan commits for secrets.
- Scan dependencies and container images in CI. Fail on high or critical issues that have a fix.
- Containers run as a non-root user. The app's database user cannot change the schema.
- Expose only the health endpoint publicly. API docs are off in production.
- Take encrypted daily backups off the server and **prove a restore works** before launch.

---

## 10. Performance, accessibility and search

**Performance**, on a mid-range Android phone over 4G:
- Largest Contentful Paint under 2.5 s, Interaction to Next Paint under 200 ms, layout shift under 0.1
- Under 180 KB of compressed JavaScript on store pages
- At most four font files on first load
- AVIF or WebP images with sizes set. The hero image loads first, everything below loads later. Previews are under 1.5 MB with a poster image
- Load the Razorpay script only at checkout

**Accessibility:** WCAG 2.2 AA. Full keyboard use, visible focus, real labels, errors announced, 200% zoom, correct `lang` on Indian-script text. Test by keyboard and with a screen reader, not only with axe.

**Search**
- One useful page per product and real category. **Publish a regional page, such as Odia wedding invitations, only when at least three real designs exist for it.** No near-duplicate pages.
- Server-rendered content, unique titles and descriptions, canonical URLs, sitemap, breadcrumbs
- Product and Offer structured data that matches the visible price. No rating markup without real reviews
- Share images for every design, because links will be shared on WhatsApp
- Order, checkout, shortlist and studio pages are never indexed

---

## 11. Testing

Test behaviour that would cost money, leak data or embarrass us.

- **Domain:** every order transition, money and tax sums, change rounds, delivery dates
- **Integration, on real PostgreSQL:** repositories, migrations from empty, authorisation, the payment webhook
- **Payment cases:** forged signature, replayed event, wrong amount, out-of-order events, two events for one payment, webhook before browser callback, no webhook at all, double tap on pay
- **Shortlist:** share, choose, change a choice, delete, expire, and a viewer trying to use the owner's actions
- **Module boundaries:** checked automatically
- **End to end:** browse, personalise, share a shortlist, choose as a family member, pay in test mode, submit the brief, send a draft, request changes, approve, deliver
- **Visual:** screenshots at 390, 768 and 1440 px for the main pages

A bug fix starts with a failing test. Never weaken or delete a test to make the build pass.

---

## 12. Phases

Finish one phase completely, then **stop and wait for my approval**.

| Phase | Deliver | Done when |
|---|---|---|
| 0. Plan | `PLAN.md`, `threat-model.md`, `design.md` with phone and desktop wireframes, schema, API list | I approve it |
| 1. Foundation | Repo, Compose, CI, tokens, type, base components, the image list and the full set of generated pictures, one finished home hero | Runs from a clean clone, and the hero feels premium at 390 and 1440 px next to the reference, without looking like a copy of it |
| 2. Store | Catalogue, listings, design page, names on every design, demos, family shortlist, guest switch | Targets in section 10 are met |
| 3. Orders and payment | Checkout, Razorpay test mode, order page, emails | All payment tests pass |
| 4. Making the order | Brief, uploads, drafts, changes, approval, Studio | The full journey passes end to end |
| 5. Launch | Security review, backup restore, monitoring, legal pages, runbook | The launch checklist is complete |

**At the end of each phase, report:** what works, screenshots, test results you actually ran, anything unfinished, and the decisions you need from me. Say plainly if something failed or was not tested.

---

## 13. How to work

**Start with phase 0 only. Write no application code yet.**

1. Look at the repository. If it already has code, understand it before planning.
2. Ask me up to five questions, only where the answer changes the build. For anything else, choose a sensible default and list it under "Assumptions".
3. Write the plan, threat model and design document.
4. Review your own design document against section 6. Find the parts that could belong to any other shop, or that sit too close to the reference site, and change them. Tell me what you changed.
5. Say which method in section 6 you will use to make the pictures, and make one test version of the hero picture. Include it with the plan so I can approve the look before you make the rest.

**Throughout**
- Look at your work in a browser at all three widths and fix what looks wrong before showing me.
- Commit in small steps with clear messages. Never edit a migration that has been applied.
- Do not invent facts, prices, policies or customer content. Use the marker `[OWNER TO CONFIRM]` and list every one in your report. Launch is blocked while any remain.
- Use sample designs that are clearly marked as samples. Do not copy other sellers' designs, text or images. Use only licensed fonts, music and photos.
- Never place real keys in the repository or chat. Never use live payment keys, deploy to production, buy anything or delete data without my clear permission.
- If a rule here is wrong or conflicts with another, say so and suggest a better option. Do not quietly ignore it.

### Decisions still open for me
1. Final prices, and whether they include GST
2. Whether website orders take full payment or 50% first
3. Number of change rounds and delivery days per package
4. Refund rules before and after the first draft
5. Contact person, business name, address and WhatsApp number
6. Which real designs are ready for launch, and for which traditions
7. Whether finished invitations support separate guest links and a lighter version for older phones
8. My own pictures, which will replace the generated ones later. Do not wait for them

Begin with phase 0.
