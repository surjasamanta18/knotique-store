# Knotique Handmade Crochet

Knotique is a static storefront for handmade crochet accessories and home decor. It includes a product catalog, category and mood filters, a browser-persisted shopping bag, and a custom-order inquiry form.

## Project structure

```text
knotique-store/
├── index.html
├── pages/
│   ├── shop.html
│   └── bespoke.html
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── cart.js
│   ├── products.js
│   └── form.js
├── data/
│   └── products.json
└── assets/
    └── images/
        ├── Crochet product illustrations
        ├── Category tiles
        ├── Homepage and story illustrations
        └── Gallery placeholders
```

For the design decisions, catalog conventions, and implementation limits distilled from the original project checklist, see [Project Notes](docs/project-notes.md).

## Run locally

The product catalog is loaded with `fetch`, so serve the repository over HTTP rather than opening an HTML file directly:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Stop the server with Ctrl+C.

## Edit products

Edit `data/products.json` to add or update catalog items. Every current product record includes `id`, `name`, `descriptor`, `price`, `category`, `subCategory`, `type`, `image`, `description`, `variants`, `inStock`, `featured`, `dateAdded`, `isBestseller`, and `mood`. Keep each field's existing JSON type when editing the data; `type` is currently `"single"` and is retained in the catalog schema, though the product renderer does not currently use it.

Put product illustrations in `assets/images/` and use a repository-relative path such as `"assets/images/heirloom-bow.svg"` for `image`. Use the lowercase category keys `bows`, `keychains`, `bouquets`, or `garlands` in `subCategory` to match the shop filters. The homepage selects up to four new arrivals and bestsellers from the product data. Its Heirloom Bow editorial spotlight is currently static; the `featured` field is not used to render a dynamic homepage grid.

## Current functionality and limits

- The shop renders products from `data/products.json` and supports category and mood query filters.
- The shopping bag supports variants, quantity changes, removal, subtotal display, and `localStorage` persistence in the current browser.
- Checkout is only a demonstration hook; no payment provider or order processing is configured.
- The bespoke form validates required fields and opens a prefilled email draft. The optional reference image is not uploaded or attached.
- Search and customer-account controls are placeholders. The newsletter form only displays a confirmation message.
- The homepage process section uses the existing Knotique illustration as a fallback; no process video is included.
- Homepage gallery images and customer quotes are illustrative placeholders, not actual customer submissions.

## Deployment

This is a static site and needs no build step or backend. To publish it, configure the chosen static host to serve the repository root as the site root so `index.html`, `pages/`, `css/`, `js/`, `data/`, and `assets/` remain together. For GitHub Pages, select the intended branch and repository root in the repository's Pages settings, then verify the published homepage and shop URLs. Do not publish directly from a review branch unless that is the intended production source.
