# Nimantran: build plan

**Status, 29 December 2026:** version 1 works from start to end: the site talks to the API in `api/`, and one browser test follows an order from the design page to the delivered links. Real Razorpay keys, a real email provider and a real server have not been tried. See the [README](../README.md) and [api/README.md](../api/README.md).

## Version 1, as the owner decided on 29 December 2026

Where this differs from the plan below, this section is right.

- **The customer pays in full** through Razorpay. There is one `payment_request` for each order and no instalments.
- **The team makes everything by hand** from its own templates. The program takes the order and the details, keeps them safe and tells the team by email. Making and sending invitations without a person is version 2. The site must not promise ten minutes before that exists.
- **Each guest group gets its own link.** Every function in the brief has `guestGroups`. The finished links are entered in Studio, one for each group. The invitations themselves live elsewhere.
- **Two calls to pay:** `POST /api/orders`, then `POST /api/my-order/payment`, so a failed payment can be tried again on the same order.
- **Prices and designs** change in `R__catalog_entries.sql`, not in Studio. A design can have named colours, at the same price.
- **Photos** are kept in a private folder behind `FileStore`. S3 can take its place. JPEG, PNG and WebP only: no HEIC yet.
- **New:** enquiries, for questions and custom work.
- **Not built yet:** a holiday list, catalogue editing in Studio, an email link to manage a shortlist from another device, export and erasure of one customer on request, staff recovery codes (an account is reset from the command line instead), Caddy, backups and monitoring.
- **The exact API** is in [api/openapi.json](../api/openapi.json). A test fails when that file is out of date.

Written in phase 0, 29 December 2026, from `invitesin3d-build-prompt.md`, which stays the source of truth. This file records how we will meet it, where it needs a decision, and where we suggest a change.

Related: [threat-model.md](threat-model.md), [design.md](design.md), [images.md](images.md).

## 1. Questions for the owner

**Answered on 29 December 2026:**

- Question 1: customers pay in full, through Razorpay.
- Question 3: each guest group gets its own link. The lighter version for older phones is still open.
- Question 4: the team makes every website, video and PDF from its own templates. **Version 1** only takes the order and the details, keeps them safely and tells the team. **Version 2** makes and sends everything without a person, in about ten minutes, by email and WhatsApp. The site must not promise that speed before version 2 exists.
- Question 5: there are no real designs yet. The shop shows a few samples, marked as samples.

Question 2 is still open. The questions as they were asked:

1. **Full payment or 50% first?** It changes checkout, the order page, reminders and when delivery is blocked. The schema supports both. *Suggested: full payment for cards, signs and video; full or 50% for the 3D website.*
2. **Do the shown prices include GST, and is the business GST-registered?** It changes the price model, the invoice and the "total including tax" line. *Suggested: show GST-inclusive prices everywhere, so the price never grows at checkout.*
3. **Do finished invitations really support separate guest links and a lighter version for older phones?** If not, two of the four special features cannot be advertised.
4. **How is a finished 3D invitation made and hosted today?** One folder of static files per couple, or an existing system? It decides what "upload a draft" means in Studio and how the separate hostname works.
5. **Which real designs exist now, for which traditions?** It decides which designs can be ordered at launch.

## 2. Problems found in the brief, and what we suggest

| # | Problem | Suggestion |
|---|---|---|
| 1 | The magic link lasts 15 minutes, but customers are told to finish the brief "later through an emailed link". Most will open a dead link. | Keep 15 minutes and single use. An expired link shows one button, "Send me a new link", which emails the address already on the order. It never shows or asks for the address, so it reveals nothing. |
| 2 | "Names everywhere" and "Try it on their phone" meet a privacy rule: no names in URLs. A demo opened by QR code on another phone cannot know the names. | Demos show the design's sample names, and the page says so. Names travel only through a family shortlist, which stores them properly. |
| 3 | Marigold on ivory has a contrast of 2.6:1. WCAG 2.2 AA needs 3:1 for a mark that carries meaning. | The marigold corner is never the only signal. It always comes with a wine outline and the word "Selected", "Done" or "Approved". |
| 4 | `gold` on `blush` is 2.8:1. | No meaningful gold line or numeral on blush. Decoration only. |
| 5 | A strict CSP needs a fresh nonce for each response, so store pages cannot be fully static. | Render store pages on request, with catalogue data cached on the server. Measure in phase 2. If LCP misses 2.5 s, move to hash-based CSP. **Built instead:** one policy for every page, in `web/next.config.ts`, that allows inline scripts, because the shop pages are ready-made files. Row 20 of the threat model has the risk that is left. |
| 6 | Name position and size are set per design, which needs inline `style` attributes. A strict CSP blocks them too. | Allow inline style **attributes** only (`style-src-attr`). Scripts stay strict. Nameplate values are numbers and enums checked by the server, never free text. |
| 7 | Four font files at first load leaves no room for each design's own lettering. | First load: Cormorant Garamond regular and italic, Plus Jakarta Sans `latin` and `latin-ext`. A design's own font loads when that design comes near the screen. |
| 8 | "Current stable major" of PostgreSQL is 19, which has only had its `.0` release, last month. | Start on 18 (18.7 today). Move to 19 after a few patch releases. The schema uses nothing specific to either. |
| 9 | HEIC photos must be re-encoded, but Java cannot decode HEIC by itself. | Use the `libvips` command-line tool in the api container, with time, memory and pixel limits, on files already in quarantine. Prove it in a spike at the start of phase 4. |
| 10 | This folder is inside OneDrive. Syncing `node_modules`, Gradle output and `.git` causes locked files and can corrupt the repository. | Move the project to a plain folder such as `C:\dev\invitesin3d` before phase 1. |

## 3. Assumptions

- **Currency and country:** INR and India only in the interface. Orders from Indians abroad pay in INR.
- **Working days:** Monday to Saturday, India time, minus a holiday list the owner edits in Studio.
- **Delivery clock:** starts when the brief is submitted, not when payment is made. The design page says so.
- **One order, one design package.** `order_item` allows more later. There is no cart.
- **Unpaid orders** expire after 48 hours. A payment captured after expiry is flagged for a person, never dropped.
- **Change rounds** are used up when a round is submitted, not for each request inside it.
- **Date too close:** checkout warns and offers a contact link. It does not take payment for a date we cannot meet.
- **Shortlist updates** by asking the server every 20 seconds while the page is visible. No live connection.
- **Emails** are in English at launch. The shortlist page is in English and Hindi, after a native reader has checked the Hindi.
- **Analytics:** none until the owner chooses a tool. No cookie banner is needed before then.
- **Placeholder prices** from the brief are used in development and marked `[OWNER TO CONFIRM]`.

## 4. Versions

Checked on 29 December 2026 against release pages, npm and endoflife.date. Recheck when phase 1 starts.

| Item | Version | Note |
|---|---|---|
| Java | 25 LTS (Temurin 25.0.5) | This computer has 17. Gradle can download 25 for the build without a system install |
| Spring Boot | 4.2.1 | Supports Java 17 to 27 |
| Spring Modulith | 2.2.0 | Built on Boot 4.2, so ArchUnit is not needed as a fallback |
| springdoc-openapi | 3.3.1 | The 3.x line is for Boot 4 |
| PostgreSQL | 18.7 | See section 2, item 8 |
| Node.js | 26.15 LTS in containers | This computer has 22.15, which Next.js accepts |
| Next.js / React | 16.5.3 / 19.3.1 | |
| Tailwind CSS | 4.3.5 | Pairing with Next 16.5 to be proved in phase 1 |

To check in phase 1: whether View Transitions in Next.js is still experimental (if so, use the browser API directly with a plain fallback), and how the AWS SDK for Java signs an upload form with a fixed size and key.

## 5. Architecture

```text
                    [OWNER TO CONFIRM]                   separate hostname [OWNER TO CONFIRM]
                          |                                       |
                        Caddy ------------------------------------+
              /api/* |          | everything else                 |
                   api (Spring)   web (Next.js)          demos and finished invitations
                     |     |
             PostgreSQL    +--> Razorpay, S3, SES   (never inside a database transaction)
```

The demo hostname is a different registrable domain, not a subdomain, so a script in an invitation cannot set or read anything for the store.

### Module boundaries

| Module | Offers to others | Reacts to |
|---|---|---|
| `catalog` | Find a sellable package and its current price | |
| `ordering` | Place order, order summary, move status | `PaymentCaptured`, `BriefSubmitted`, `DraftSent`, `DraftApproved` |
| `payment` | Start payment, refund | `OrderPlaced` |
| `shortlist` | | |
| `briefing` | Read a submitted brief | `OrderPaid` |
| `delivery` | | `BriefSubmitted` |
| `media` | Upload form, signed link | `CustomerDataExpired` |
| `access` | Current customer or admin, send link | `OrderPaid` |
| `notification` | | Every event that sends an email |
| `shared` | `Money`, IDs, `Clock`, errors | |

Events use Spring Modulith's event publication table. It is written in the same transaction as the change and retried afterwards, so no separate outbox is needed. The payment webhook has its own table, `payment_event`, because we must keep exactly what Razorpay sent.

## 6. Data model

Conventions: `id bigint` identity keys stay internal. `public_id` is random and unique. Times are `timestamptz` in UTC. Money is `bigint` paise with `currency char(3)`. `version int` marks optimistic locking. All foreign keys are enforced inside a module. **Between modules we store the other side's `public_id` without a foreign key**, because no module may depend on another's tables. The exceptions would be listed here; there are none.

### Catalogue
| Table | Columns | Constraints |
|---|---|---|
| `event_type` | code, name, active | code unique. Only `WEDDING` active |
| `product` | public_id, event_type_id, slug, name, kind, active | slug unique; kind in `WEBSITE, VIDEO, CARDS, SIGNS` |
| `design` | public_id, product_id, slug, name, tradition, style, summary, status, is_sample, sample_name_one, sample_name_two, demo_url | slug unique; status in `DRAFT, PUBLISHED, RETIRED` |
| `design_language` | design_id, language | primary key on both |
| `design_media` | design_id, role, image_key, position, alt_text | unique (design_id, position); role in `POSTER, STILL, VIDEO, SHARE` |
| `design_nameplate` | design_id, script, length_class, x, y, width, font_key, size_max, size_min, colour, align | unique (design_id, script, length_class); 0 to 100 checks on x, y, width; size_min ≤ size_max |
| `package` | public_id, design_id, name, price_paise, currency, tax_rate_bp, tax_included, delivery_working_days, change_rounds, includes, excludes, active_from, active_to | price > 0; rounds ≥ 0; days > 0; active_to > active_from; no overlapping dates for one design and name |
| `holiday` | day, name | day unique |

A design marked `is_sample` cannot be ordered in production. The server enforces this, not only the button.

### Orders
| Table | Columns | Constraints |
|---|---|---|
| `customer_order` | public_id, reference, idempotency_key, status, customer_name, email, phone_e164, event_date, event_time_zone, total_paise, currency, change_rounds_total, change_rounds_used, brief_due_at, draft_due_on, placed_at, expires_at, version | reference unique; idempotency_key unique; used ≤ total; status check |
| `order_item` | order_id, package_public_id, design_public_id, **copied:** design_name, package_name, price_paise, tax_paise, tax_rate_bp, tax_included, delivery_working_days, change_rounds | No update after insert, enforced by a trigger |
| `order_status_change` | order_id, from_status, to_status, actor_kind, actor_id, at | Insert only |

### Payments
| Table | Columns | Constraints |
|---|---|---|
| `payment_instalment` | order_public_id, number, amount_paise, currency, due_when, status, razorpay_order_id | unique (order_public_id, number); number in 1, 2; razorpay_order_id unique |
| `payment` | instalment_id, razorpay_payment_id, status, amount_paise, currency, method, captured_at | razorpay_payment_id unique; one captured payment per instalment (partial unique index) |
| `refund` | payment_id, razorpay_refund_id, amount_paise, reason, status, requested_by, idempotency_key | amount > 0; reason required; sum ≤ captured, checked while the payment row is locked |
| `payment_event` | razorpay_event_id, type, raw_body, received_at, processed_at, outcome, attempts | razorpay_event_id unique |
| `payment_review` | payment_event_id, problem, details, resolved_by, resolved_at | Mismatches and late captures for a person to settle |

`method` holds only `upi`, `card` and so on. `raw_body` can contain an email and a phone number, so it is deleted after 90 days while the financial fields stay.

### Brief, drafts and files
| Table | Columns | Constraints |
|---|---|---|
| `brief` | public_id, order_public_id, status, content jsonb, submitted_at, delete_after, version | order unique |
| `brief_function` | brief_id, position, name, starts_on, local_time, time_zone, venue_name, address, map_url, guest_groups | unique (brief_id, position), deferrable for reordering |
| `brief_file` | brief_id, media_public_id, purpose, position | |
| `media_file` | public_id, owner_public_id, state, storage_key, kind, bytes, width, height, sha256, created_at | state in `QUARANTINED, READY, REJECTED, DELETED` |
| `draft` | public_id, order_public_id, number, kind, link_or_media_id, note, sent_at, version | unique (order_public_id, number) |
| `change_round` | draft_id, submitted_at | draft unique |
| `change_request` | change_round_id, position, area, wish, media_public_id | |
| `approval` | draft_id, approved_at, names_checked, dates_checked, venues_checked | draft unique; all three checks true |
| `final_file` | order_public_id, media_public_id or link, label | |

`change_round` is an addition to the brief's list. Without it, "submit as one round" has no home.

### Shortlist
| Table | Columns | Constraints |
|---|---|---|
| `shortlist` | public_id, view_token_hash, owner_token_hash, name_one, name_two, language, expires_at | both hashes unique |
| `shortlist_item` | shortlist_id, design_public_id, position | unique (shortlist_id, design_public_id); position 1 to 4 |
| `shortlist_choice` | shortlist_id, item_id, browser_hash, first_name, chosen_at | unique (shortlist_id, browser_hash) |

### Access and records
| Table | Columns | Constraints |
|---|---|---|
| `admin_user` | public_id, email, password_hash, totp_secret_encrypted, role, failed_attempts, locked_until, disabled_at | email unique; role in `OWNER, DESIGNER` |
| `admin_recovery_code` | admin_user_id, code_hash, used_at | |
| `access_link` | order_public_id, token_hash, expires_at, used_at | token_hash unique |
| `consent_record` | subject_public_id, notice_version, purpose, at | Insert only |
| `audit_log` | at, actor_kind, actor_id, action, target_public_id, details jsonb | Insert only for the app's database user; no personal data in details |

Spring Session and Spring Modulith tables are created by our own Flyway migrations too, because the app's database user cannot change the schema.

### Order status

| From | To | Who or what | Also required |
|---|---|---|---|
| AWAITING_PAYMENT | PAID | First instalment captured | Amount, currency and Razorpay order match |
| AWAITING_PAYMENT | EXPIRED | Scheduled job | Razorpay asked first; no captured payment |
| AWAITING_PAYMENT | CANCELLED | Customer or owner | |
| PAID | BRIEF_RECEIVED | Customer submits the brief | Required sections complete |
| BRIEF_RECEIVED | IN_DESIGN | Designer starts | |
| IN_DESIGN | DRAFT_READY | Designer sends a draft | A draft newer than the last round |
| DRAFT_READY | CHANGES_REQUESTED | Customer submits a round | Rounds left > 0 |
| CHANGES_REQUESTED | IN_DESIGN | Designer starts | |
| DRAFT_READY | APPROVED | Customer approves | Names, dates and venues ticked |
| APPROVED | DELIVERED | Designer | Final files present; every instalment captured |
| PAID to APPROVED | CANCELLED | Owner only | Reason; the refund is a separate decision |

Anything not listed is illegal, and a test covers every illegal pair.

## 7. API

All under `/api`. Errors are Problem Details with a stable `code`. Lists take `cursor` and `size` (maximum 50).

**Public**
| Method and path | Purpose |
|---|---|
| GET `/catalog/products` | Products and starting prices |
| GET `/catalog/designs?product&tradition&style&language` | Listing |
| GET `/catalog/designs/{slug}` | Design page |
| GET `/catalog/packages/{id}/delivery?eventDate` | Whether we can deliver in time |
| POST `/shortlists` | Create. Returns the view link once and sets the owner cookie |
| GET `/shortlists/view/{token}` | What a relative sees |
| PUT `/shortlists/view/{token}/choice` | Choose, or change the choice |
| GET, DELETE `/shortlists/mine` | Owner cookie only |
| POST `/shortlists/mine/manage-link` | Email a link to manage it elsewhere |
| POST `/shortlists/manage` | Exchange that link for the owner cookie |
| POST `/orders` | Place an order. Needs `Idempotency-Key`. Takes a package ID, never an amount |
| POST `/payments/verify` | Browser callback. A hint only |
| POST `/payments/webhook` | Razorpay. Signed, exempt from CSRF |
| POST `/access/links` | Ask for an order link. Always the same answer |
| POST `/access/links/renew` | Expired link asks for a new one |
| POST `/access/sessions` | "View my order" uses the link |

**Customer, for the one order in the session.** No order ID appears in these paths, so there is none to tamper with.
| Method and path | Purpose |
|---|---|
| GET `/my-order` | Status, next step, who must act |
| POST `/my-order/instalments/{number}/payment` | Pay the second part, or retry |
| GET, PATCH `/my-order/brief` | Read and autosave, with version |
| POST `/my-order/brief/submission` | Submit |
| POST `/my-order/uploads` | Signed upload form |
| POST `/my-order/uploads/{id}/completion` | Check the uploaded file |
| GET `/my-order/files/{id}` | Short-lived link |
| GET `/my-order/drafts` | Drafts and rounds left |
| POST `/my-order/drafts/{id}/change-round` | Submit a round |
| POST `/my-order/drafts/{id}/approval` | Approve |
| DELETE `/access/sessions/current` | Sign out |

**Studio.** `DESIGNER` unless marked.
| Method and path | Purpose |
|---|---|
| POST `/studio/sessions`, `/studio/sessions/totp` | Sign in, two steps |
| GET `/studio/orders`, `/studio/orders/{id}` | Queue by due date, and detail |
| POST `/studio/orders/{id}/start`, `/drafts`, `/delivery` | Move the work forward |
| POST `/studio/orders/{id}/cancellation`, `/refunds` | **OWNER** |
| GET, POST `/studio/payment-reviews` | **OWNER**. Mismatched payments |
| GET, POST, PATCH `/studio/designs` | Catalogue |
| POST, PATCH `/studio/packages` | **OWNER**. Prices |
| POST `/studio/customers/{orderId}/export`, `/erasure` | **OWNER** |

## 8. Payment sequence

```text
Browser            api                         Razorpay
  | POST /orders     |                            |
  |----------------->| tx: order + instalment     |
  |                  | commit                     |
  |                  |-- create order ----------->|
  |                  | tx: save razorpay_order_id |
  |<-- checkout data-|                            |
  |== customer pays in Razorpay's own window ====>|
  |-- verify ------->| check signature, show "confirming"
  |                  |<------------ webhook ------|
  |                  | verify raw body, insert payment_event, 200
  |                  | later: match amounts, tx: capture + PaymentCaptured
  |                  | later: order PAID, email sent
```

If the create-order call fails, the order stays `AWAITING_PAYMENT` and the customer can try again on the same order. A job asks Razorpay about pending instalments every 10 minutes. Verified callbacks, webhooks and the job all end in the same `applyCapturedPayment` rule, so a payment is applied once whichever arrives first.

## 9. Phase breakdown

| Phase | Steps, in commit order |
|---|---|
| 1. Foundation | Move out of OneDrive. Repo, Compose, CI with secret and dependency scans. Empty modules with boundary test. Tokens, fonts, type. Button, field, dialog, accordion. Image list and `docs/images.md`. The remaining 11 pictures, three versions each. Home hero. Compare with the reference |
| 2. Store | Catalogue schema and API. Listing and design page. Nameplates and names everywhere. Shortlist. Step inside with guest switch. Remaining home sections. Speed and accessibility checks |
| 3. Orders and payment | Order domain and tests. Razorpay test mode, webhook, reconciliation. Checkout. Magic links. Order page. Emails |
| 4. Making the order | HEIC spike. Uploads. Brief. Drafts, rounds, approval. Studio with two-factor sign-in. Full journey test |
| 5. Launch | ASVS review. Restore drill. Monitoring. Legal pages. Runbook. Replace every sample design |

## 10. Owner to confirm

Launch is blocked while any of these is open.

- Prices, GST, full or split payment, delivery days, change rounds, refund rules
- Business name, address, contact person, WhatsApp number
- Real designs for launch, by tradition
- Separate guest links and lighter version exist in the finished product
- Hostname for demos and finished invitations
- Holiday list and working days
- Legal review of terms, privacy notice, refund policy, consent wording and retention periods
- Native-reader check of Hindi and every other script shown
