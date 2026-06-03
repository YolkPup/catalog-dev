# Web Launch Checklist (End Of Week)

Target: Launch production website by Sunday, June 7, 2026.

## 1) Production DB SQL (Run First)

Run this in Supabase SQL Editor for your production project.

```sql
-- Subscriptions table for plans, payment state, and monthly usage counters
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'premium')),
    status TEXT NOT NULL DEFAULT 'active',
    razorpay_subscription_id TEXT,
    razorpay_payment_id TEXT,
    classifications_used INTEGER DEFAULT 0,
    generations_used INTEGER DEFAULT 0,
    ai_images_used INTEGER DEFAULT 0,
    usage_reset_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id
ON public.subscriptions(user_id);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own subscription" ON public.subscriptions;
CREATE POLICY "Users can view own subscription" ON public.subscriptions
    FOR SELECT USING (auth.uid() = user_id);

-- Compatibility columns for outfit save/wear flows
ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS generated_image_url TEXT;

ALTER TABLE public.worn_outfits
ADD COLUMN IF NOT EXISTS generated_image_url TEXT;

-- Optional compatibility with older/stale clients
ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS reasoning TEXT;

ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS outerwear_id UUID;

ALTER TABLE public.worn_outfits
ADD COLUMN IF NOT EXISTS outerwear_id UUID;

-- Monthly paid AI image usage counter
ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS ai_images_used INTEGER DEFAULT 0;
```

If you want to verify columns:

```sql
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('saved_outfits', 'worn_outfits', 'subscriptions')
ORDER BY table_name, column_name;
```

## 2) Environment Variables (Production)

Set these in your hosting platform:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `OUTFIT_PROVIDER` (`openai` recommended for production)
- `VISION_PROVIDER` (`openai` recommended for production)
- `OUTFIT_IMAGE_MODEL` (optional, default `gpt-image-1`)
- `RAZORPAY_KEY_ID`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `RAZORPAY_PRO_PLAN_ID`
- `RAZORPAY_PREMIUM_PLAN_ID`

## 3) Razorpay Production Setup

- Create production plans in Razorpay for Pro and Premium.
- Copy their IDs into:
  - `RAZORPAY_PRO_PLAN_ID`
  - `RAZORPAY_PREMIUM_PLAN_ID`
- Configure webhook endpoint:
  - `https://<your-domain>/api/razorpay/webhook`
- Subscribe webhook events:
  - `subscription.activated`
  - `subscription.charged`
  - `subscription.cancelled`
  - `subscription.halted`
  - `subscription.pending`

## 4) Deploy Build

- Connect repo to hosting (Vercel recommended for Next.js).
- Use production branch deploy.
- Confirm build succeeds.

## 5) Post-Deploy Smoke Test (Must Pass)

Use one free test account and one paid test account.

- Auth:
  - Signup/Login/Logout
- Wardrobe:
  - Add item (upload), edit item, delete item
- AI Classification:
  - Classification returns tags and saves
- Outfit Generation:
  - Generate outfits by occasion
- Save/Wear:
  - Save outfit works (no schema errors)
  - Wear Today works
- Collections:
  - Saved tab shows saved outfits
  - History tab shows worn outfits
- Paid Gating:
  - Free user blocked from paid image generation
  - Paid user can generate look image
  - Paid AI image counter increments and blocks at the monthly limit

## 6) Add To Home Screen Validation (PWA)

- Open site on mobile browser.
- Confirm install prompt behavior:
  - Android: browser prompt appears where supported.
  - iOS: user guidance text appears (Share > Add to Home Screen).
- Install app and launch from home screen.
- Confirm app opens in standalone mode and login/session works.

## 7) Launch Monitoring (First 24 Hours)

- Watch server logs and API errors.
- Watch Razorpay webhook logs.
- Track:
  - signup success
  - payment success
  - save/wear errors
  - classify/generate API failures

## 8) Hotfix Rules

- Fix only P0/P1 issues during launch window.
- Avoid non-critical UI refactors until stability window is clear.

## Go/No-Go Criteria

Go live only if all are true:

- No blocking schema errors in save/wear
- Payment verify/webhook success in production
- Smoke test pass on free + paid flows
- PWA install path validated
