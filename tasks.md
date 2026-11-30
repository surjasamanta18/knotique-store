# Master Tasks Checklist: Knotique Handmade Crochet E-Commerce Revision

## Design System & Open Architecture Decisions

### Open Decision Recommendations
1. **Our Story Navigation Link**:
   - *Choice*: Section anchor on Homepage (`#handmade-story` on `index.html` and `../index.html#handmade-story` from inner pages).
   - *Rationale*: Keeps story-driven brand discovery seamless without routing users away to a sparse secondary page.

2. **Shop by Mood Placement**:
   - *Choice*: Dual placement — Homepage grid section (after Shop by Category) AND top filter bar on `pages/shop.html`.
   - *Rationale*: Drives emotional discovery on homepage ("For Her", "For Everyday", "For Gifting", "Made-to-Order") while giving shop visitors instant mood-based filtering.

3. **Bespoke Page Form Fields**:
   - *Choice*: Updated to crochet accessories & lifestyle items:
     1. `clientName` (Full Name — Required text)
     2. `clientEmail` (Email Address — Required email)
     3. `clientPhone` (Phone Number — Optional tel)
     4. `itemCategory` (Garment / Item Category — Dropdown: Hair Bows & Clips, Keychains & Bag Charms, Flower Bouquets, Room Garlands, Custom Accessories)
     5. `itemDimensions` (Desired Size & Dimensions — e.g. "6-inch bow", "12-stem bouquet")
     6. `colorPreference` (Color & Yarn Material Preference — e.g. "Blush pink cotton", "Cream linen")
     7. `itemOccasion` (Occasion / Usage — Dropdown: Personal Gift, Birthday / Anniversary, Wedding / Party Favors, Home Decor, Everyday Wear)
     8. `budgetRange` (Budget Tier — Dropdown: $25–$50, $50–$100, $100–$200, $200+)
     9. `timeline` (Target Completion Timeline — Dropdown: Flexible (2-3 weeks), Rush (10 days), Event Date)
     10. `referencePhoto` (Reference Photo / Inspiration — File upload)
     11. `specialNotes` (Custom Fitting & Special Instructions — Textarea)

---

## Phase 1: Design System Pivot ("Soft Editorial Handmade")
- [x] **Top Code Comment**: Update top header comment in `css/style.css` explicitly stating shift from black/white swimwear to cream & soft pink handmade-editorial design system.
- [x] **CSS Custom Properties (`:root` in `css/style.css`)**:
  - [x] Replace swimwear variables (terracotta, olive, sand) with soft handmade palette.
  - [x] Backgrounds: Cream `#FAF7F2`, Soft Warm Linen `#F5EFE9`, Off-White Ivory `#FFFDF9`.
  - [x] Accents: Soft Dusty Pink `#C88A7E`, Deep Mauve Pink `#B5776B`, Soft Rose `#F4E8E5`.
  - [x] Text & Dividers: Deep Warm Charcoal `#2C2523`, Muted Espresso `#625550`, Delicate Hairline `#E8E1D7`.
- [x] **Typography System**:
  - [x] Preserve `Playfair Display` serif headlines & `Inter` sans-serif UI font.
  - [x] Add `.eyebrow-label` uppercase letter-spaced style (`HANDMADE • SLOW CRAFT`, 0.75rem, tracking 2.8px).
- [x] **Shape & Elevation Language**:
  - [x] Update border-radius to soft minimal 4px–8px ceiling (`--radius-soft: 6px`) across cards, buttons, inputs, popovers.
  - [x] Add soft layered box-shadow (`--shadow-soft: 0 8px 24px rgba(44, 37, 35, 0.06)`).
  - [x] Subtle paper-grain texture cue & delicate stitched-line section dividers (`.stitched-divider`).
- [x] **Motion & Accessibility**:
  - [x] Add smooth transitions (`--transition-zoom: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)`).
  - [x] Ensure full `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## Phase 2: Data Schema & Products Catalog Update (`data/products.json`)
- [x] Replace swimwear products dataset with handmade crochet accessories dataset:
  - Categories: Bows, Keychains, Bouquets, Garlands.
- [x] Implement required product schema fields on all items:
  - `id` (string e.g. "knot-001")
  - `name` (string e.g. "The Heirloom Velvet Crochet Bow")
  - `descriptor` (string e.g. "Handmade to order with organic cotton & velvet ribbon trim")
  - `price` (number e.g. 28.00)
  - `category` (string e.g. "Bows")
  - `subCategory` (string e.g. "bows")
  - `image` (string path e.g. "assets/images/heirloom-bow.svg")
  - `description` (string)
  - `variants` (object e.g. `{ "color": ["Blush Pink", "Cream Ivory", "Sage Green"], "size": ["Standard", "Large"] }`)
  - `inStock` (boolean)
  - `featured` (boolean)
  - `dateAdded` (ISO date string e.g. "2026-08-25")
  - `isBestseller` (boolean)
  - `mood` (array of strings e.g. `["For Her", "For Everyday", "For Gifting"]`)

---

## Phase 3: Navigation & Header Update across all HTML pages
- [x] Update Navigation Links on `index.html`, `pages/shop.html`, `pages/bespoke.html`:
  - **Left/Center**: `Shop` (`pages/shop.html`), `Collections` (`pages/shop.html#categories`), `Custom` (`pages/bespoke.html`), `Our Story` (`#handmade-story`)
  - **Right**: Search Icon (front-end modal/input placeholder), Account Icon (placeholder link), Bag trigger (existing cart drawer hook `cartTriggerBtn`)
- [x] Brand wordmark update: **Knotique** (with subtitle "Handmade Crochet").

---

## Phase 4: Homepage Restructure (`index.html`)
Rebuild section order to exact specification:
- [x] **1. Hero Section**:
  - Full-bleed lifestyle background image placeholder (`assets/images/hero-crochet.svg`).
  - Eyebrow: `HANDMADE • SLOW CRAFT`
  - Serif Headline: `Made to be kept.`
  - Supporting Copy: `Crochet pieces made by hand, one stitch at a time.`
  - Single primary CTA button: `EXPLORE COLLECTION` -> `pages/shop.html`
  - Subtler secondary text link: `Discover our story →` -> `#handmade-story`
- [x] **2. New Arrivals Section**:
  - Horizontal 4-item product row sorted by `dateAdded` descending from `data/products.json`.
- [x] **3. Shop by Category Section**:
  - Visual category grid tiles (Bows, Keychains, Bouquets, Garlands) linking to `pages/shop.html?category=bows`.
- [x] **4. Shop by Mood Section ("Find your little something")**:
  - Visual tiles: "For Her", "For Everyday", "For Gifting", "Made-to-Order" with emoji/icon accents linking to `pages/shop.html?mood=for-her`.
- [x] **5. Featured Product (Asymmetrical Editorial Layout)**:
  - CSS Grid two-column block: 1 small product tile beside 1 large featured product tile with editorial description and CTA.
- [x] **6. The Handmade Story ("Made by Hand") Section (`#handmade-story`)**:
  - Looping video/image placeholder of maker crocheting.
  - Serif headline: `Every piece starts with a thread.`
  - Copy: `Designed slowly. Crocheted by hand. Made especially for you.`
  - 3 understated inline stats: `100% Handmade` | `Made to Order` | `Small-Batch`.
- [x] **7. Short Process Video Section**:
  - 5–8 second looping, muted, autoplay, vertical `<video loop muted playsinline autoplay poster="...">`.
  - Heading: `A little piece of the process`.
  - Code comments indicating real video drop-in location in `/assets/video/`.
- [x] **8. Bestsellers Section**:
  - 4-item product row filtered by `isBestseller: true`.
- [x] **9. Custom Orders Teaser Section**:
  - Warm invitation card teasing bespoke custom orders with CTA to `pages/bespoke.html`.
- [x] **10. Customer / Instagram Gallery Section ("Loved by you ♡")**:
  - 3–4 square placeholder image grid with testimonial quotes and handles (`@knotique.craft`).
  - Clear developer placeholder comment for real photos.
- [x] **11. Newsletter Section**:
  - Warm restyled email input & submit button.
- [x] **12. Footer**:
  - Updated brand copy, links, contact email `hello@knotique.com`.

---

## Phase 5: Product Card Redesign (`js/products.js` + `css/style.css`)
- [x] **Card Layout & Typography**:
  - Display Product Name and Short Descriptor Line together (**"The Heirloom Velvet Crochet Bow"**, *"Handmade to order..."* in muted italic style).
  - Price rendered cleanly beneath descriptor.
- [x] **Desktop Quick Add Affordance**:
  - On hover: Image zoom (`transform: scale(1.04)` transition).
  - Fade-in overlay **"Quick Add +"** affordance button.
  - Clicking "Quick Add +": Adds item directly to cart (or pops up inline swatch selection if variant selection is needed), calling `addToCart()`.
- [x] **Mobile Responsive Fallback**:
  - Permanent, visible "Quick Add" / "Add to Bag" button below card for touch devices (no hover required).
- [x] **URL Query Parameter Filtering**:
  - Update `js/products.js` to parse URL query params (`?category=bows` or `?mood=for-her`) on load and automatically apply corresponding filter tabs/grids.
- [x] **Keyboard Accessibility**:
  - Ensure Quick Add button is focusable via Tab key (`:focus-visible`) and operable with Enter/Space.

---

## Phase 6: Bespoke Page Tone & Copy Revision (`pages/bespoke.html` & `js/form.js`)
- [x] **Page Copy & Heading**:
  - Main H1: `Made Just For You`
  - Subhead: *`Have something special in mind? Choose your colours, size and details, and we'll create a piece especially for you.`*
  - Primary CTA Label: `Create Something Custom →`
- [x] **Form Fields Update**:
  - Replace bust/underbust/waist/hip fields with crochet accessory parameters (Item Type, Dimensions, Colors, Occasion, Budget, Timeline, File Upload, Special Notes).
- [x] **Form Logic (`js/form.js`)**:
  - Update validation and mailto generator string to handle the new accessory fields cleanly.

---

## Phase 7: QA, Responsiveness & Verification
- [x] **WCAG AA Compliance**: Verify high contrast ratios for deep charcoal text over cream backgrounds and dusty-pink CTA accents.
- [x] **Responsive Audit**: Check breakpoint behavior at 375px (mobile touch targets), 768px (tablet grid scaling), and 1440px+ (desktop container alignment).
- [x] **Keyboard & Focus Navigation**: Confirm search placeholder modal, Quick Add popovers, cart drawer, and bespoke form are 100% operable via keyboard.
- [x] **Cart State & LocalStorage Verification**: Ensure adding items from Quick Add or Catalog preserves cart line items, quantity adjustments, and checkout hooks in `js/cart.js`.

---

## Phase 8: Final Summary & Asset Flagging (Post-Implementation)
- [x] Document all modified files with a one-line description of changes.
- [x] Flag placeholder media assets (video, lookbook photos, Instagram gallery items, testimonials) requiring replacement prior to production launch.
