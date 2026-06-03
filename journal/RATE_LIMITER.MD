# Rate Limiter Notes

## Current Protection

The app currently uses two layers of protection:

1. Per-IP request throttling with an in-memory token bucket.
2. Monthly user usage limits stored in Supabase subscriptions.

## Current API Rate Limits

- Classification API:
  - `3` requests per minute per IP
  - Monthly user limit is enforced
- Outfit generation API:
  - `2` requests per minute per IP
  - Monthly user limit is enforced
- AI outfit image API:
  - `1` request per minute per IP
  - Paid-only gate is enforced
  - Monthly user limit is enforced when `subscriptions.ai_images_used` exists
- Razorpay APIs:
  - `5` requests per minute per IP

## Current Monthly Plan Limits

Free:

- Classifications: `10/month`
- Outfit generations: `10/month`
- AI outfit images: not allowed

Pro:

- Classifications: `100/month`
- Outfit generations: `100/month`
- AI outfit images: `25/month`

Premium:

- Classifications: `500/month`
- Outfit generations: `300/month`
- AI outfit images: `100/month`

## Launch Recommendation

For the first public web launch, use stricter limits until real usage patterns are known.

Recommended monthly limits:

Free:

- Classifications: `10/month`
- Outfit generations: `10/month`
- AI outfit images: `0/month`

Pro:

- Classifications: `100/month`
- Outfit generations: `100/month`
- AI outfit images: `25/month`

Premium:

- Classifications: `500/month`
- Outfit generations: `300/month`
- AI outfit images: `100/month`

Recommended per-minute IP limits:

- Classification: `3/min/IP`
- Outfit generation: `2/min/IP`
- AI image generation: `1/min/IP`
- Payment routes: keep `5/min/IP`

## Most Important Launch Fix

Add a monthly counter for AI outfit images.

Reason:

- AI image generation is the highest cost-risk endpoint.
- It is currently paid-only, but paid users are only limited by per-minute IP throttling.
- A paid user could repeatedly generate images until the in-memory limiter slows them down.

Suggested subscription columns:

```sql
ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS ai_images_used INTEGER DEFAULT 0;
```

Then enforce `ai_images_per_month` by plan in `src/lib/subscription.ts`.

Status: code enforcement is implemented. Run the SQL above before validating paid AI image generation in production.

## Production Note

The current rate limiter is in-memory.

This is acceptable for local development and early MVP testing, but not ideal for production because:

- Limits reset on server restart or redeploy.
- Serverless/multi-instance deployments do not share buckets.
- It cannot reliably block distributed abuse.

Longer-term production recommendation:

- Use Redis, Upstash, Vercel KV, or another shared store for IP throttling.
- Keep Supabase monthly user counters as the main cost-control layer.

## Priority For Launch Week

1. Run the `ai_images_used` SQL column in Supabase.
2. Validate free user is blocked from AI images.
3. Validate paid user can generate images until the monthly limit.
4. Lower per-minute limits for classify/generate/image endpoints.
5. Keep monthly usage counters as the primary guardrail.
6. Move IP throttling to a shared store after launch if traffic grows.
