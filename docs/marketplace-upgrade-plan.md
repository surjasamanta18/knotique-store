# Knotique Marketplace Upgrade Plan

## Goal
Keep the current Knotique storefront customer-focused and move seller operations to a separate seller portal, while sharing the existing Supabase project and authentication backend.

## Phase 1 — Customer storefront and account
- Remove Seller Studio navigation and seller-facing login entry points from the customer-facing website.
- Add a clear “Sell with Knotique” entry point that will link to the separate seller portal when it is deployed.
- Upgrade the customer account page with profile basics, cart count, and order summary.
- Keep cart count grounded in the current browser cart.
- Do not fabricate order counts: the current checkout is only a placeholder and does not create persisted orders. Order totals and statuses remain empty/zero until a real checkout and orders table are implemented.
- Investigate the reported profile 404 by checking all account/profile links and deployed paths.

## Phase 2 — Separate seller portal
- Create a separate website/repository for seller onboarding and Seller Studio.
- Reuse the existing Supabase project and public browser client configuration; never expose service-role keys.
- Support Google OAuth and email/password authentication.
- Provide seller profile/business details, product listings, stock, and seller-owned product management.
- Add seller order management and custom-order inbox only after order/request data models and customer flows exist.

## Phase 3 — Shared marketplace backend
- Review and harden seller_products and account_roles RLS policies.
- Add seller profiles and approval/onboarding state.
- Design orders, order_items, inventory reservations, fulfilment/status history, and custom_order_requests.
- Ensure customers can only read their own orders; sellers can only read orders containing their products and update only permitted fulfilment fields.
- Ensure seller identity is assigned server-side or validated by RLS, not trusted from client input.

## Existing constraints and important gaps
- Current cart is stored in browser localStorage and is not yet a persistent checkout.
- Current checkout button is a placeholder; no payment, order creation, or order status workflow exists.
- Therefore the account dashboard can show a real cart count now, but cannot honestly show real pending/completed order counts until order creation and persistence are implemented.
- Preserve the existing product prices and INR (₹) formatting.
- Preserve existing storefront, product, cart, and customer authentication behavior while splitting seller entry points.
- Work on a feature branch and open a review PR; do not merge into main without review.
