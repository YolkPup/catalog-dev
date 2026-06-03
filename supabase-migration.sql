-- ============================================
-- CATALOG: Stripe → Razorpay Migration
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 0: Ensure subscriptions table exists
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

-- Step 1: Remove old Stripe columns
ALTER TABLE public.subscriptions
DROP COLUMN IF EXISTS stripe_customer_id,
DROP COLUMN IF EXISTS stripe_subscription_id;

-- Step 2: Add Razorpay columns
ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;

-- Step 3: Ensure usage tracking columns exist
ALTER TABLE public.subscriptions
ADD COLUMN IF NOT EXISTS classifications_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS generations_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS ai_images_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS usage_reset_at TIMESTAMPTZ DEFAULT NOW();

-- Step 4: Persist generated outfit image paths
ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS generated_image_url TEXT;

ALTER TABLE public.worn_outfits
ADD COLUMN IF NOT EXISTS generated_image_url TEXT;

-- Optional compatibility with older/stale outfit clients
ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS reasoning TEXT;

ALTER TABLE public.saved_outfits
ADD COLUMN IF NOT EXISTS outerwear_id UUID;

ALTER TABLE public.worn_outfits
ADD COLUMN IF NOT EXISTS outerwear_id UUID;

-- ============================================
-- Row Level Security (RLS) Policies
-- ============================================

-- Enable RLS on all user-facing tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worn_outfits ENABLE ROW LEVEL SECURITY;

-- PROFILES: Users can only read/write their own row
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- CLOTHING_ITEMS: Users can only CRUD their own items
DROP POLICY IF EXISTS "Users can view own items" ON public.clothing_items;
CREATE POLICY "Users can view own items" ON public.clothing_items
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own items" ON public.clothing_items;
CREATE POLICY "Users can insert own items" ON public.clothing_items
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own items" ON public.clothing_items;
CREATE POLICY "Users can update own items" ON public.clothing_items
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own items" ON public.clothing_items;
CREATE POLICY "Users can delete own items" ON public.clothing_items
    FOR DELETE USING (auth.uid() = user_id);

-- SUBSCRIPTIONS: Users can only read their own subscription
DROP POLICY IF EXISTS "Users can view own subscription" ON public.subscriptions;
CREATE POLICY "Users can view own subscription" ON public.subscriptions
    FOR SELECT USING (auth.uid() = user_id);

-- SAVED_OUTFITS: Users can only CRUD their own saved outfits
DROP POLICY IF EXISTS "Users can view own saved outfits" ON public.saved_outfits;
CREATE POLICY "Users can view own saved outfits" ON public.saved_outfits
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own saved outfits" ON public.saved_outfits;
CREATE POLICY "Users can insert own saved outfits" ON public.saved_outfits
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own saved outfits" ON public.saved_outfits;
CREATE POLICY "Users can delete own saved outfits" ON public.saved_outfits
    FOR DELETE USING (auth.uid() = user_id);

-- WORN_OUTFITS: Users can only CRUD their own worn history
DROP POLICY IF EXISTS "Users can view own worn outfits" ON public.worn_outfits;
CREATE POLICY "Users can view own worn outfits" ON public.worn_outfits
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own worn outfits" ON public.worn_outfits;
CREATE POLICY "Users can insert own worn outfits" ON public.worn_outfits
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Service role key bypasses RLS, so your API routes (which use SUPABASE_SERVICE_ROLE_KEY) are unaffected.

-- Verify
-- SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public';
