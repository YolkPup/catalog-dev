# Launch Week Plan (June 1 - June 7, 2026)

## Objective

Ship a stable production web launch of Catalog by Sunday, June 7, 2026.

## Launch Scope (V1)

- Authentication (signup/login/reset)
- Wardrobe management (add/edit/delete/filter)
- AI classification
- Outfit generation
- Save and Wear flows
- Saved and History tabs
- Paid plan gating for premium AI image features
- Razorpay subscription + webhook flow
- Legal and policy pages

Out of scope for this week:

- Native iOS/Android app store launches
- Major new UI overhauls
- Non-essential feature experiments
- Premium model/look display polish

## Day-by-Day Execution

## Day 1 - Monday, June 1

Status: Wrapping up

- [x] Create launch execution checklist
- [x] Freeze v1 scope (no major feature additions)
- [x] Confirm Save/Wear and Saved tab consistency in local browser
- [x] Confirm production-required DB columns/migrations
- [ ] Confirm environment variable checklist for prod
- [ ] Identify and close all P0 blockers

## Day 2 - Tuesday, June 2

Status: In progress

- [ ] End-to-end QA pass:
  - [x] Auth flows
  - [x] Wardrobe flows
  - [x] Classification flow
  - [x] Outfit generation flow
  - [x] Save/Wear flow
  - [x] Saved/History render correctness
- [ ] Improve user-facing error messages for known failure points
- [x] Harden launch rate limits and AI image monthly counter logic
- [ ] Verify paid/free gating logic for AI image generation
  - [x] Free-user paid image block
  - [ ] Paid-user image generation and monthly counter

## Day 3 - Wednesday, June 3

Status: Pending

- [ ] Prepare production environment
- [ ] Configure domain + SSL
- [ ] Configure Supabase production project and storage bucket
- [ ] Configure production environment variables
- [ ] Configure Razorpay production keys and callback URLs
- [ ] Smoke test against production-like environment

## Day 4 - Thursday, June 4

Status: Pending

- [ ] Final review of Terms/Privacy/Refund pages
- [ ] Add baseline analytics and error monitoring
- [ ] Performance pass (image behavior, loading states, obvious bottlenecks)
- [ ] Confirm service worker/PWA behavior is production-only and stable

## Day 5 - Friday, June 5

Status: Pending

- [ ] Soft launch to a small test cohort (5-10 users)
- [ ] Collect and triage incoming issues
- [ ] Fix P0/P1 issues from soft launch
- [ ] Re-test payment and subscription transitions

## Day 6 - Saturday, June 6

Status: Pending

- [ ] Final regression sweep
- [ ] Final pricing and onboarding copy polish
- [ ] Prepare rollback plan and backup checklist
- [ ] Create release candidate tag/commit

## Day 7 - Sunday, June 7

Status: Pending

- [ ] Production go-live
- [ ] Monitor logs/webhooks/payments for first hours
- [ ] Fix only critical post-launch issues
- [ ] Record launch notes and next-week backlog

## Immediate Blockers Log

Use this section for only P0/P1 launch blockers.

- [ ] Saved/History image persistence depends on optional DB columns (`generated_image_url`) being present in production schema.
- [x] Email signup UI no longer shows "Check your email" when Supabase immediately returns an active session.

## Production Environment Checklist

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `OPENAI_API_KEY`
- [ ] `OUTFIT_PROVIDER`
- [ ] `VISION_PROVIDER`
- [ ] `RAZORPAY_KEY_ID`
- [ ] `RAZORPAY_KEY_SECRET`
- [ ] `RAZORPAY_WEBHOOK_SECRET`
- [ ] `NEXT_PUBLIC_APP_URL`

## DB Migration Checklist

- [ ] `saved_outfits.generated_image_url` exists
- [ ] `worn_outfits.generated_image_url` exists
- [ ] Optional compatibility: `saved_outfits.outerwear_id` exists
- [ ] Optional compatibility: `worn_outfits.outerwear_id` exists
- [ ] `subscriptions.ai_images_used` exists

## Exit Criteria (Must-Have Before Launch)

- [ ] Save/Wear never fails for core schema mismatch cases
- [x] Saved and History tabs render data reliably
- [ ] Payment subscribe/verify/cancel/webhook flows verified
- [ ] No P0 and no unresolved P1 bugs
- [ ] Legal pages and contact/support path live
- [ ] Production smoke test pass
