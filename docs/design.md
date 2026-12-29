# Design

A fine stationery house, for Indian weddings. The brief's section 6 sets the rules. This file adds the direction the owner chose on 29 December 2026, the wireframes, and the decisions the brief left open.

## Changing how the site looks

**Edit [web/src/styles/design.css](../web/src/styles/design.css) and nothing else.** It holds every colour, font, text size, corner, shadow and speed, and the styles of headings, buttons and fields. Change a value in its section 2 and the whole site follows. `pnpm check:design` fails if a colour, a font or a text size appears in any other file.

| To change | Edit |
|---|---|
| A colour | `--color-...` in section 2 |
| The heading or body font | `--font-serif` for headings, `--font-sans` for text, `--font-invitation` for names on invitations and opening paragraphs, and the files in section 1 |
| Text sizes | `--text-...` (first number is the phone size, last is the desktop size) |
| Buttons, fields, headings | `.btn`, `.input`, `.display`, `.h1`, `.h2` in section 4 |
| Space between sections, page width | `--section`, `--page` |

The colours *inside* an invitation belong to its artwork, not to the site. They are in `web/src/content/faces.json`, written by the picture pipeline.

## 1. The direction

The first hero test (white silk, a garland and an unlit diya) felt like a funeral and was dropped. The rule since then: **every picture must look like a celebration.** Saturated silk with a gold border, peonies and marigolds in bloom, haldi and kumkum, bangles, and real Indian painting on every invitation. No white cloth on its own, no garlands, no lamps, no single flowers.

| | Reference (`aurelia.org.uk`) | Ours |
|---|---|---|
| Palette | Wine, gold, ivory | The same family, as the owner asked |
| Heading font | Cormorant Garamond | Playfair Display, chosen by the owner from twelve. Cormorant stays for opening paragraphs and the lettering on the invitations |
| Headline | Capitals | Sentence case in ink, with the last line in wine italic |
| Hero action | Two buttons | Two name fields. Every invitation in the picture changes as you type |
| Artwork | Contemporary florals | Mughal, Rajput and Deccani painting, phulkari, kantha, Kashmir shawl |
| Third colour | Pink, blue and green panels | Marigold only, and only for "selected" or "done" |
| Lines | Small gold dash beside a label | The zari rule |
| Opening | Envelope with a seal | Painted palace doors |
| Corners | Pills and rounded cards | Square |
| Proof | Star ratings and quotes | Live demos and clear terms. No reviews until real ones exist |

**Still close to the reference, and worth watching:** the same body font, a headline on the left of a tilted phone, a dash beside the small label, and a wine button on ivory. The brief asks that a stranger could not confuse the two home pages.

### The zari rule
Our signature. A sari border is usually one broad gold band with fine lines beside it. We draw that as three flat lines: 3 px, 1 px, 1 px, with 3 px gaps. It appears under the hero, above the footer and in the demo. At most two on screen at once. Ordinary dividers stay a single `line` hairline.

### Contrast, measured

| Pair | Ratio | Use |
|---|---|---|
| ink on ivory | 17.2 | Any text |
| ink-soft on ivory / blush | 6.9 / 5.9 | Any text |
| wine on ivory | 12.7 | Any text |
| gold-text on ivory / blush | 5.6 / 4.7 | Small labels |
| ivory on wine / wine-deep | 12.7 / 15.5 | Any text |
| gold-pale on wine-deep | 11.2 | Any text |
| field on ivory | 3.9 | Input borders |
| gold on ivory / blush | 3.3 / 2.8 | Lines and large numerals on ivory. Decoration only on blush |
| marigold on ivory | 2.6 | Never the only signal |

### Selected and completed
A marigold triangle in the top left corner, 24 px, **plus** a wine outline and a word: "Selected", "Done" or "Approved".

## 2. Fonts at first load

Playfair Display regular and italic, Cormorant Garamond regular and italic, and Plus Jakarta Sans (`latin`, and `latin-ext` for ₹). The wedding greeting uses small files that hold only its own letters. The full Indian fonts are downloaded only when someone's name or text needs them.

## 3. Home

In order: hero with name fields; three facts under the zari rule; one large design and three smaller ones set unevenly; the doors with the guest switch; the family shortlist as a parent sees it, over the couple's hands; one design as all four products; nine scripts on the one dark wine band; five steps; questions; footer.

On a phone, the name fields sit directly under the hero picture, so the names stay in view while typing. The four-product picture scrolls sideways.

The wireframes below are from the plan. Where they and the built pages differ, the pages are right.

## 4. Design page

Since 29 December 2026 the page is a walk through the whole invitation, not only a product page. After the top part come the doors, the couple, the functions, the photos, the replies, the other colours, the matching set and the live demo, each drawn in the design's own colours. The drawings below still describe the top part. The invitation chapters live in `web/src/features/invitation/chapters.tsx` and are the same ones the live demo uses, so the page always shows what the demo opens.

### Phone
```text
| < All designs                        |
| [ tall preview, poster then video ]  |
| [th][th][th][th]                     |  real thumbnails
| Name of design         Sample design |
| One plain sentence.                  |
| Open the live demo                   |  underlined links
| Add to shortlist                     |
| Package                              |
| |> Standard   Rs X incl. tax  Selected|
|    Full set   Rs X incl. tax         |
| Wedding date [ dd / mm / yyyy ]      |
| First draft by Tue 12 Jan. You have  |
| time for X rounds of changes.        |
| [        Order for Rs X           ]  |
| ------------------------------------ |
| What is included / not included      |
| What we need from you                |
| How changes work                     |
| Refunds, in two sentences            |
| Will it open on your family's phones?|
|   [ QR ]   Share the demo            |
+--------------------------------------+
| Rs X                      [ Order ]  |  only after the main button leaves
```

### Desktop
```text
|  [th]  [ tall preview,      ]   Name, sentence                               |
|  [th]  [ stays in view while]   Demo, shortlist                              |
|  [th]  [ the right scrolls  ]   Packages                                     |
|        [                    ]   Date check                                   |
|                                 [ Order for Rs X ]                           |
|                                 Included, not included, changes, refunds     |
```

## 5. Listing
Phone: one column of tall pictures. Desktop: three columns. Under each: name, starting price, delivery time. The number of designs is above the grid. Filters appear only from 12 designs, as three plain selects.

## 6. Family shortlist

```text
| Ananya and Rohan are choosing        |  Lead 19 px, body 18 px
| their wedding invitation             |
| Which one do you like?    हिन्दी        |
|                                      |
| [ design with their names ]          |
| Name of design                       |
| See it open                          |
| [        I like this one          ]  |  outline until chosen
|                                      |
| after choosing: marigold corner,     |
| "You chose this", optional first name|
| ------------------------------------ |
| Make a shortlist for your wedding    |
```
Only one design can be chosen, so each repeated button is an outline until chosen. This is the one exception to "one primary button per screen".

## 7. Checkout, order, brief, draft

```text
CHECKOUT                    ORDER                       BRIEF
| Your order    Rs X  v |  | Your draft is ready    |  | Saved at 4:12 pm       |
| Name                  |  | Your turn: check it    |  | > Couple        Done   |
| Email                 |  | by Thu 14 Jan          |  | > Families      Done   |
| WhatsApp number       |  | [ Review the draft ]   |  | v Functions            |
| Wedding date          |  |                        |  |   Haldi    move up/down|
| I agree to ...        |  | Paid        12 Jan     |  |   Sangeet  move up/down|
| [ Pay Rs X ]          |  | Details in  13 Jan     |  |   Add a function       |
| Refund rule, 1 line   |  | Draft ready 20 Jan     |  | [ Send to designer ]   |

DRAFT REVIEW                                    APPROVE
| [ draft ]                                  |  | Check these before you approve  |
| Changes you want                           |  | [ ] Names: Ananya, Rohan        |
| 1. Names      "Ananya with one n"  Remove  |  | [ ] Dates: 11 and 12 Feb 2027   |
| 2. Add a change                            |  | [ ] Venues: ...                 |
| Round 1 of X                               |  | After this, changes cost extra  |
| [ Send this round ]   Approve this design  |  | [ Approve this design ]         |
```
Reordering uses buttons as well as dragging. On desktop, checkout and brief stay one 560 px column with the summary beside it.

## 8. Studio
Plain tables in Plus Jakarta Sans at 14 px. Queue columns: due date, reference, couple, product, status, whose turn. Overdue is written as a word, not only coloured. No pictures, charts or serif type.
