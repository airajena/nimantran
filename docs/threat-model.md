# Threat model

Written before any code. The checklist is OWASP ASVS Level 2. We will never claim that the system has no vulnerabilities. Each phase report states what was checked, how, and what was not.

## What exists, 29 December 2026

Built in `api/`, with an automatic test on a real database: rows 1 to 6, 8 to 13, 15 (expiry and deletion), 16, 17, 21, and 28 (the app's user cannot change the schema). Row 14 is tested for the names; the generic preview belongs to the website.

Built with a difference:

- **7, refunds:** also need a fresh code from the owner's authenticator app each time. This replaces signing in again (row 19).
- **16, uploads:** the file is checked in a temporary place, and only a newly written JPEG is ever stored. Memory is limited by a 50 megapixel limit and by opening one photo at a time. There is no time limit yet.
- **17, downloads:** the API itself hands out the photo after checking the order. There are no temporary links to share.
- **18, staff sign-in:** the wait after wrong tries can be used to lock someone else out for up to an hour.
- **23, map links:** kept as plain text. The website must not turn one into a link unless it starts with https and leads to a known map.
- **24, forwarded address:** accepted only from the addresses in `TRUSTED_PROXIES`. Not tested behind the real proxy.
- **25, logs:** one test looks for an address after a failed email. The whole log has not been searched.

Not built: the content security policy of the website (20), the separate hostname (22), backups (26). The scans in CI (27) exist but no planted secret was tried. Nobody from outside has reviewed any of this.

## Assets, most harmful to lose first

1. **Where and when a wedding happens**, with family names, phone numbers and photos. A leak is a physical safety problem.
2. **Money:** captured payments, refunds, prices.
3. **Admin access**, which reaches both of the above.
4. **Secrets:** Razorpay, AWS, database, encryption keys.
5. **Trust in our links.** Families open them on WhatsApp without checking.

## Attackers

| Who | Wants | Can do |
|---|---|---|
| Curious or hostile relative | Another family's details, or to change a shortlist | Has a real shortlist link |
| Another customer | Someone else's order | Has a real session |
| Fraudster | Free orders, false refunds | Can call every public endpoint and forge webhooks |
| Scammer | To spread links under our name | Can create shortlists with any text |
| Password guesser or bot | Studio access | Leaked passwords, many IPs |
| Malicious file sender | To run code or crash the server | Can upload as a paying customer |
| Someone holding a designer's laptop | Customer data | A live Studio session |
| Compromised package | Anything | Runs in our build or server |

## Entry points and defences

| # | Entry point | Threat | Defence | Test |
|---|---|---|---|---|
| 1 | Order creation | Changed price | Server takes a package ID and works out the price. Unknown fields rejected | Request with an amount is refused |
| 2 | Order creation | Double order | Idempotency key, unique in the database | Two parallel requests make one order |
| 3 | Browser payment callback | Fake success | Signature checked on the server. Never marks paid by itself without a captured payment confirmed with Razorpay | Forged callback leaves the order unpaid |
| 4 | Webhook | Forged event | HMAC-SHA256 over the raw body, constant-time comparison, then parsing | Bad signature gives 400 and stores nothing |
| 5 | Webhook | Replay, reordering, two events for one payment | Unique event ID, unique payment ID, forward-only status | One test for each case |
| 6 | Webhook | Real payment, wrong amount or order | Match amount, currency and Razorpay order ID. Otherwise flag for a person | Mismatch is not marked paid |
| 7 | Refund | Too much, or by the wrong person | `OWNER` only, reason, row lock, total cannot pass captured, audit log | Parallel refunds cannot exceed the capture |
| 8 | Magic link | Guessing or theft from the database | 128 random bits or more, stored as a hash, 15 minutes, single use | Used and expired links fail |
| 9 | Magic link | Email scanner uses it up | Opening shows a button. Only the POST uses the link | GET leaves it valid |
| 10 | Link request | Learning who is a customer | Same answer and similar timing either way. Sending happens afterwards | Both responses are identical |
| 11 | Link renewal | Using an old link to get in | Sends only to the address on the order. Rate limited | Response never contains the address |
| 12 | Order, brief, draft, file | Customer A reads customer B | Order comes from the session. Ownership checked on each object | A to B test for every endpoint |
| 13 | Shortlist link | Relative edits or deletes | Separate owner token in an `HttpOnly` cookie | View token refused on owner actions |
| 14 | Shortlist names | Scam text under our name | Length limit, letters and marks only, no links or digits, escaped on output, generic preview | Table of hostile names |
| 15 | Shortlist link | Appears in search or leaks by referrer | `noindex`, `no-referrer`, 30-day expiry, deletion | Header test, expiry test |
| 16 | Upload | Disguised or hostile file | Quarantine, real type check, pixel limit, re-encode with time and memory limits, metadata removed | Polyglot, huge-pixel, wrong-type and GPS files |
| 17 | File download | Shared or guessed link | Ownership check, then a link valid for minutes. Bucket fully private | Direct object URL is refused |
| 18 | Studio sign-in | Guessing, reuse of leaked passwords | Argon2id, required TOTP, throttling by IP and account, no default account | Lockout and TOTP replay tests |
| 19 | Studio session | Unattended laptop | Short idle timeout, sign in again before a refund or export | Old session is refused |
| 20 | Every page | Script injection | React escaping, a CSP that allows scripts only from us and Razorpay (inline scripts are still allowed, so the CSP alone would not stop injected ones), no `dangerouslySetInnerHTML` except escaped JSON-LD | CSP on during all browser tests, payment included |
| 21 | Every write | Cross-site request | CSRF token, `SameSite=Lax`, `__Host-` cookies | Missing token is refused |
| 22 | Demos and invitations | Their code attacks the store | Separate registrable domain, sandboxed frame or new tab | Demo cannot read a store cookie |
| 23 | Map links in briefs | Staff or guests sent to a bad site | HTTPS and an allowed list of map hosts. The server never fetches them | Other hosts refused |
| 24 | Forwarded headers | False IP to avoid limits | Trust only our own Caddy | Spoofed header ignored |
| 25 | Logs, errors, analytics | Personal data leaks | Structured logs with allowed fields, masked tokens, generic errors | Test run searched for known names and tokens |
| 26 | Backups | Stolen copy | Encrypted before leaving the server, separate credentials | Restore drill |
| 27 | Build | Compromised package or leaked key | Lockfiles, scans, pinned CI actions, few dependencies | CI fails on a planted test secret |
| 28 | Server | One break-in reaches all | Non-root containers, database not exposed, app user cannot change the schema | Migration attempt as app user fails |

## Limits by IP and by target

Starting values, to be tuned with real traffic.

| Action | Limit |
|---|---|
| Magic link request | 5 per hour per email, 20 per hour per IP |
| Studio sign-in | 5 failures, then growing delays |
| Shortlist creation | 10 per hour per IP |
| Shortlist choice | 30 per hour per link per IP |
| Order creation | 10 per hour per IP |
| Upload form | 60 per hour per order |

Indian mobile networks put many people behind one address, so the IP limits are deliberately loose and the target limits do most of the work. Counters are kept in PostgreSQL.

## Personal data

| Data | Why | Deleted |
|---|---|---|
| Name, email, WhatsApp number | Contact and invoice | With financial records `[LAWYER TO CONFIRM]` |
| Brief, venues, photos, drafts | To make the order | 90 days after the event |
| Shortlist names and choices | Family choice | 30 days, or when the couple deletes it |
| Raw payment event | Disputes | 90 days |
| Finished invitation | The product itself | `[OWNER TO CONFIRM]` how long links stay live |

Backups keep deleted data until they expire, so the privacy notice must state the backup period.

`[LAWYER TO CONFIRM]`: consent wording, retention of financial records, breach notice duties, children's photos in briefs, transfer of data outside India by any supplier, and grievance contact, all under the Digital Personal Data Protection Act and its rules.

## Risks we accept for now

- **One server.** An outage takes the store down. Backups and a tested restore limit the loss.
- **A forwarded shortlist link** can be opened by anyone who has it. We say so before sharing, and it shows only names and designs.
- **A finished invitation link** has the same weakness, and it does show venue and time. Whether to offer a guest passcode is `[OWNER TO CONFIRM]`.
- **Email account takeover** gives access to that order.
