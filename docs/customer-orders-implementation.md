# Customer orders, profiles and custom requests

This feature set is implemented on the customer-facing Knotique site and uses the same Supabase project as the separate Knotique Seller Studio.

## Customer experience

- Customer accounts use Google and email/password authentication.
- Customers can save their name, phone number and delivery address in `customer_profiles`.
- Checkout reads the `knotique_cart_v1` cart and places a persisted order through the database RPC.
- The order history and total / in-progress / completed counts are read from saved database records.
- Custom requests are saved with the selected maker's `seller_id`, together with the customer's name, email and phone, and can be viewed by the customer in account history.

## Shared database objects

- `customer_profiles`: private customer profile and delivery details.
- `seller_profiles`: public maker display name and short bio.
- `seller_products`: seller-owned product catalogue records.
- `orders` and `order_items`: persisted order headers and line-item snapshots.
- `custom_order_requests`: seller-addressed custom inquiries and contact details.
- `place_customer_order(jsonb,jsonb,text,text)`: validates product IDs and prices against database records before saving an order. It requires an authenticated user; anonymous execution is revoked.
- `product-images`: shared storage bucket for seller product images.

RLS policies restrict customer data to its owner and custom requests to the customer and selected seller. Seller operations are restricted by seller identity and role.

## Seller Studio connection

The separate Seller Studio is deployed at https://knotique-seller-studio.vercel.app/ and uses the same Supabase project. Approved sellers can manage their own published products, receive orders containing their products, and review custom requests addressed to them. Published seller products are read by the customer storefront from `seller_products`.

New seller access is subject to application review and seller-role approval. A successful Google sign-in alone does not grant seller permissions.

## Important rollout notes

- Existing catalogue prices were copied without changing their numeric values: ₹28, ₹18, ₹65, ₹48, ₹22, ₹24, ₹26 and ₹52.
- Existing static catalogue products have no seller ownership record yet. Their order items therefore have a null `seller_id` and remain Knotique-managed until the business assigns them to a seller. New seller-uploaded products retain their actual seller ID.
- Online payment processing is not integrated. Checkout records an order request and a payment arrangement preference; it does not charge a customer. Cash-on-delivery is a request for the seller to confirm, not a guaranteed delivery/payment service.
- For seller listings with stock tracking enabled, the order RPC checks availability and decrements stock when the order is created. There is no timed stock hold or automatic stock restoration workflow for later cancellations. Shipping fees, cancellations/refunds and seller fulfillment automation are not implemented in this customer-side milestone.

## Supabase migrations

- `20261203041612_customer_orders_profiles_custom_requests`
- `20261203041627_harden_customer_order_rpc_and_order_rls`
- `20261203041746_add_contact_phone_to_custom_requests`
- `20261203041806_restrict_seller_updates_and_sync_order_status`
- `20261203041832_combine_custom_request_read_policy`

The order RPC was smoke-tested in a transaction and rolled back. Its implementation reads the authoritative price from the database catalogue or seller product row and ignores any client-supplied price field. Supabase's security advisor still flags the authenticated-only SECURITY DEFINER RPC. This is intentional for server-side price validation: it checks `auth.uid()`, has a fixed search path, and execution is revoked from `PUBLIC` and `anon`. Review that exception during future security audits.
