# Knotique Seller Hub

A separate seller-facing portal that uses the existing Knotique Supabase project and seller accounts.

## Features
- Existing Google OAuth and email/password sign-in (no second registration system).
- Seller-role access gate using `account_roles`.
- Seller profile editing through `seller_profiles`.
- Product CRUD through `seller_products`, with images uploaded to the existing `product-images` bucket.
- Seller-specific order inbox and item-status updates through `orders` and `order_items`.
- Seller-specific custom request inbox and status updates through `custom_order_requests`.

## Hosting
This folder is designed to be deployed as its own Vercel project with the project root set to `seller-hub`. It can remain in the Knotique Git repository while being independently deployed and released from the customer storefront.

## Authentication setup
The portal uses the same Supabase project and public publishable key as the customer website. It never contains a service-role or secret key.

Google sign-in returns through the existing customer account page, which routes an approved seller back to Seller Hub. This reuses the existing allowed OAuth redirect and does not require adding a second callback URL.

Existing users must already have a `seller` row in `public.account_roles`. Customer accounts are not automatically promoted to sellers.

## Important
- The seller portal does not provide public seller-role self-approval or a seller application review workflow.
- Sellers can only access products, order items, and custom requests assigned to their own auth user ID; database RLS remains the authority.
- The customer-facing checkout currently supports payment arrangement preferences only; this portal does not collect payments.
- Legacy catalogue products have no seller owner, so their order items do not appear in an individual seller's inbox until assigned.
