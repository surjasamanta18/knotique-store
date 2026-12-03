# Knotique Handmade Crochet

Knotique is a customer-facing handmade crochet marketplace connected to Supabase and a separate seller portal.

## Live services

- Customer storefront: https://surjasamanta18.github.io/knotique-store/
- Seller Studio: https://knotique-seller-studio.vercel.app/
- Seller Studio source repository: https://github.com/surjasamanta18/knotique-seller-studio

## Customer website features

- Product catalogue from `data/products.json`, with published seller listings loaded from Supabase.
- Category and mood filtering, product variants, and a browser-persisted shopping bag.
- Customer accounts with Google OAuth and email/password authentication.
- Customer profile and delivery details stored in `customer_profiles`.
- Checkout that saves orders through the `place_customer_order` database function.
- Customer order history and pending/completed order counts.
- Custom-order requests routed to a selected maker, with customer contact details saved to the request.
- Existing static catalogue prices are retained; seller-uploaded products use the seller's saved INR price.

## Seller website connection

Seller Studio is a separate application. It shares the same Supabase project, `seller_products`, `seller_profiles`, `account_roles`, `orders`, `order_items`, `custom_order_requests`, and `product-images` storage bucket with the customer website. Published seller listings can appear in the customer catalogue. Seller access depends on the seller role being approved and assigned.

The seller repository is private, so viewers need GitHub permission to open its source code. The deployed Seller Studio URL is separate from the customer storefront.

## Important payment limitation

Checkout currently records an order and the selected payment arrangement. It does not process UPI, cards, or online payments and does not collect money. Payment and delivery arrangements must be confirmed with the seller.

## Project structure

```text
knotique-store/
├── index.html
├── pages/
├── css/
├── js/
├── data/
├── assets/
└── docs/
```

## Run locally

The catalogue is loaded with `fetch`, so serve the repository over HTTP rather than opening an HTML file directly:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deployment

The customer storefront is published through GitHub Pages from the configured repository source. Check the repository's Pages settings and Actions history before changing the production branch or deployment source. Seller Studio is deployed separately on Vercel; changes to its source repository do not necessarily deploy automatically unless Git integration is configured.
