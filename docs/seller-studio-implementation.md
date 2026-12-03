# Knotique Seller Studio

The seller workspace lives at `/seller-portal/` and uses the same Supabase project and browser client as the customer storefront.

## Seller access
- Existing Google/email authentication is reused; there is no duplicate seller account system.
- The portal checks `account_roles` for the authenticated user's `seller` role before loading seller data.
- Google OAuth returns through `/pages/seller.html`, the existing approved seller redirect path, then returns to Seller Studio.
- New seller access remains approval-controlled. Customer accounts cannot grant themselves the seller role.

## Seller features
- Dashboard counts for published products, open/completed order items and new custom requests.
- Product create/edit/delete, publication toggle, image upload to the existing `product-images` bucket and maker profile editing.
- Seller-specific order inbox and line-item status updates.
- Custom request inbox and status updates. Requests remain assigned to the selected seller.
- Optional inventory tracking. When enabled, the customer catalogue disables add-to-bag at zero stock, and the order RPC locks and decrements the stock row atomically.

## Database additions
- `seller_products.track_inventory boolean not null default false`
- `seller_products.stock_quantity integer not null default 0`, constrained to 0–100000.
- `place_customer_order` now locks tracked seller product rows, rejects quantities above available stock and decrements stock within the order transaction.
- Existing seller rows remain untracked by default. Existing products, users, roles, auth providers, and storage objects are not deleted.

## Deployment
The portal is hosted as a separate app path in the same GitHub Pages project: `https://surjasamanta18.github.io/knotique-store/seller-portal/`. The customer storefront remains the root site. The Seller Studio link on the customer site opens this path.
