# Customer orders, profiles and custom requests

This feature set is implemented on the customer-facing Knotique site and uses the existing Supabase project.

## Customer experience
- Customer account keeps the existing Google and email/password authentication.
- Customers can save their name, phone number and delivery address in `customer_profiles`.
- Checkout reads the existing `knotique_cart_v1` cart and places a persisted order through the database RPC.
- The order history and total / in-progress / completed counts are read from saved database records.
- Custom requests are saved with the selected maker's `seller_id`; the customer can view their request history and status.

## Database objects
- `customer_profiles`: private customer profile and delivery details.
- `seller_profiles`: public maker display name and short bio.
- `catalog_products`: server-side price records for the eight existing static products.
- `orders` and `order_items`: persisted order headers and line-item snapshots.
- `custom_order_requests`: seller-addressed custom inquiries, including the customer's name, email and phone for seller follow-up.
- `place_customer_order(jsonb,jsonb,text,text)`: validates product IDs and prices against database records before saving an order. It requires an authenticated user; anonymous execution is revoked.
- RLS policies restrict customer data to its owner and custom requests to the customer and selected seller. Sellers may change only request / line-item status, not customer or price fields.

## Important rollout notes
- Existing catalogue prices were copied without changing their numeric values: ₹28, ₹18, ₹65, ₹48, ₹22, ₹24, ₹26 and ₹52.
- Existing static catalogue products have no seller ownership record yet. Their order items therefore have a null `seller_id` and remain Knotique-managed until the business assigns them to a seller. New seller-uploaded products retain their actual seller ID.
- The Seller Hub is being added in PR #6 at `/seller-hub/`. It reuses the existing Supabase project and seller accounts for product management, order inbox, custom-request inbox and status updates. It does not send push/email notifications.
- Online payment processing is not integrated. Checkout records an order request and a payment arrangement preference; it does not charge a customer. Cash-on-delivery is a request for the seller to confirm, not a guaranteed delivery/payment service.
- Shipping fees, stock reservation, cancellations/refunds and seller fulfillment automation are not implemented in this customer-side milestone.
- Existing seller accounts retain access. New seller accounts must be granted the `seller` role by Knotique; users can no longer self-assign that role from the public client.

## Supabase migrations already applied
- `20261203041612_customer_orders_profiles_custom_requests`
- `20261203041627_harden_customer_order_rpc_and_order_rls`
- `20261203041746_add_contact_phone_to_custom_requests`
- `20261203041806_restrict_seller_updates_and_sync_order_status`
- `20261203041832_combine_custom_request_read_policy`
- `20261203043003_seller_hub_order_visibility`
- `20261203043323_enforce_approved_seller_access`
- `20261203043554_fix_seller_order_policy_recursion`
- `20261203043710_add_custom_request_contact_details`

The order RPC was smoke-tested in a transaction and rolled back. Its implementation reads the authoritative price from the database catalogue or seller product row and ignores any client-supplied price field. Supabase's security advisor still flags the authenticated-only SECURITY DEFINER RPC. This is intentional for server-side price validation; it checks `auth.uid()`, has a fixed search path, and execution is revoked from `PUBLIC` and `anon`. Review that exception during future security audits.
