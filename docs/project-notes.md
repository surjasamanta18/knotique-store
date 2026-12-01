# Knotique Project Notes

These notes distill the useful Knotique-specific decisions from the original project checklist and describe them against the current implementation. They are a reference, not a task checklist or a claim that every possible accessibility or browser audit has been completed.

## Brand and design direction

- Preserve the warm, soft editorial handmade identity; do not reintroduce the old resortwear/swimwear aesthetic.
- Core colors in `css/style.css`: cream `#FAF7F2`, linen `#F5EFE9`, ivory `#FFFDF9`, dusty pink `#C88A7E`, mauve-pink `#B5776B`, warm charcoal `#2C2523`, espresso `#625550`, and hairline `#E8E1D7`.
- Keep Playfair Display for serif headlines and Inter for interface text, with the CSS system-font fallbacks available if Google Fonts cannot load.
- Keep soft 6px corner radii, subtle shadows, generous whitespace, stitched dividers, visible keyboard focus, and reduced-motion styling.

## Pages, navigation, and homepage

- `index.html` is the studio homepage; `pages/shop.html` is the catalog; `pages/bespoke.html` is the custom inquiry page.
- “Our Story” links to the homepage `#handmade-story` section rather than a separate page.
- The homepage presents, in order: hero, new arrivals, categories, moods, a static Heirloom Bow spotlight, handmade story, process illustration, bestsellers, custom-order teaser, illustrative gallery, newsletter, and footer.
- Keep the hero message “Made to be kept.” with the handmade, one-stitch-at-a-time description and the “Explore Collection” call to action. The story section centers on “Every piece starts with a thread,” with the supporting idea “Designed slowly. Crocheted by hand. Made especially for you.”
- The story stats are 100% Handmade, Made to Order, and Small Batch. The custom invitation links to the bespoke page.
- Category links use `?category=bows`, `keychains`, `bouquets`, or `garlands`. Mood links use `?mood=for-her`, `for-everyday`, `for-gifting`, or `made-to-order`.
- The existing `featured` product field is retained in the data schema, but there is no `featuredProductsGrid` element on the homepage. The current editorial spotlight is static; do not describe it as a dynamically selected product section.

## Product catalog

`data/products.json` is the canonical catalog. Each product uses:

- `id`, `name`, `descriptor`, `price`, `category`, `subCategory`, `type`, `image`, `description`, `variants`, `inStock`, `featured`, `dateAdded`, `isBestseller`, and `mood`.
- Product categories are Bows, Keychains, Bouquets, and Garlands; use lowercase `subCategory` values for the shop filters.
- Keep image paths relative to the repository root, for example `assets/images/heirloom-bow.svg`. `js/products.js` resolves data and image URLs from the script location so they work from both the homepage and nested pages.
- New arrivals are ordered by `dateAdded`; the homepage shows up to four. Bestsellers are selected by `isBestseller` and likewise capped at four.
- Cards show a name, muted descriptor, and price, and expose the first variant option group as selectable swatches. Quick Add adds the selected option; mobile cards have a persistent Add to Bag button.

## Cart and commerce boundaries

- The cart stores line items in browser `localStorage` and supports quantity changes, removal, and subtotal display.
- Checkout is only a demo hook. There is no payment provider, checkout flow, order processing, or seller backend.
- Search and customer account controls are placeholders, not functional search or authentication.

## Bespoke inquiry and other forms

- The bespoke form’s required fields are name, email, item category, and color/yarn preference. Item categories are hair bows/clips, keychains/bag charms, flower bouquets, room garlands, and custom accessories. Phone, dimensions, occasion, budget (`$25–$50`, `$50–$100`, `$100–$200`, `$200+`), timeline, reference image, and special notes are optional or have defaults.
- Valid submissions open a prefilled email draft to `hello@knotique.com`; they are not sent to a backend.
- The reference-image field is only a local file input. It does not upload or attach the image, and the listed file-size guidance is not enforced by the form code.
- The newsletter form only displays a confirmation message; it does not subscribe the visitor to a mailing list.

## Media and content status

- The process section currently displays `assets/images/process-poster.svg`; no process video is included. Do not invent a video. Add one only if a real Knotique clip is supplied.
- The homepage gallery artwork, quotes, and handles are illustrative placeholders, not verified customer content. Replace them with approved real material before presenting them as testimonials.

## Responsive and accessibility maintenance

- The responsive stylesheet has mobile, tablet, desktop, and wide-desktop breakpoints (under 768px, 768–1023px, 1024px+, and 1440px+).
- Preserve the mobile navigation and touch-friendly product actions, and check narrow layouts for horizontal overflow when changing header or form content.
- The project includes `:focus-visible` and `prefers-reduced-motion` rules. Do not infer formal WCAG AA conformance or complete keyboard-operability from the old checklist’s checked boxes; perform and record an actual audit before making those claims.

## Local development and deployment

- This is a static HTML/CSS/JavaScript site with no build step or backend. Run it through a local HTTP server so the product JSON can be fetched; see the setup and hosting instructions in the repository README.
- Keep the repository folders together when hosting from a project subpath: `index.html`, `pages/`, `css/`, `js/`, `data/`, and `assets/`.
