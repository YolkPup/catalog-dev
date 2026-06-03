# Feature: Subscriptions, Limits, And Razorpay Billing

## What It Does

Controls plan entitlements and usage limits, and manages paid billing flows.

## Plan Model

Defined in `src/lib/subscription.ts` with tier limits:

- `free`
- `pro`
- `premium`

Tracked limits include:

- Wardrobe item capacity
- Classifications per month
- Outfit generations per month
- Saved outfits count
- AI image access toggle

## Usage Control

- `checkUsageLimit(userId, feature)`
- `incrementUsage(userId, feature)`
- Monthly reset logic using `usage_reset_at`
- AI image entitlement via `canUseAIImages(userId)`

## Billing Integration (Razorpay)

API routes:

- `POST /api/razorpay/create-subscription`
- `POST /api/razorpay/verify`
- `POST /api/razorpay/cancel`
- `POST /api/razorpay/webhook`

Implementation highlights:

- Signature verification for payment and webhook authenticity.
- Supabase subscription row updates on verify/webhook events.
- Renewal webhook resets usage counters each billing cycle.
- Cancel flow downgrades user to free plan.

Helper library:

- `src/lib/razorpay.ts`
