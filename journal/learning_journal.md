# Catalog App: Developer Learning Journal

This journal serves as a historical and technical reference of the key features, architectural choices, and performance/security optimizations implemented in the **Catalog** application.

---

## 📖 Table of Contents
1. [Project Overview](#1-project-overview)
2. [AI Wardrobe Classification (Sorting)](#2-ai-wardrobe-classification-sorting)
3. [AI Outfit Generation (Stylist)](#3-ai-outfit-generation-stylist)
4. [Razorpay Subscription & Billing Integration](#4-razorpay-subscription--billing-integration)
5. [API Rate Limiting & Abuse Prevention](#5-api-rate-limiting--abuse-prevention)
6. [Key Architectural Takeaways](#6-key-architectural-takeaways)

---

## 1. Project Overview
**Catalog** is a premium digital closet manager and AI stylist application. Built using **Next.js (App Router)**, **Supabase** (auth, database, storage), and **OpenAI API**, it enables users to:
- Upload images of their physical clothing items.
- Automatically categorize, color-tag, and attribute items using AI Vision.
- Request AI-curated outfits for specific occasions from their actual digital closet.
- Subscribe to monthly Pro/Premium tier limits via **Razorpay**.

---

## 2. AI Wardrobe Classification (Sorting)
*Files: [OpenAIVisionProvider.ts](file:///f:/Work/catalog-dev/src/lib/vision/OpenAIVisionProvider.ts) | [Vision index.ts](file:///f:/Work/catalog-dev/src/lib/vision/index.ts)*

### 🔍 How it Works
When a user uploads an image of a garment, it is compressed client-side and sent to the classification API. The backend delegates the image to a vision provider:
1. **Primary/Fallback logic:** Attempts local/Ollama vision models first (if configured in development), then falls back to **OpenAI's `gpt-4o-mini`** for guaranteed production classification.
2. **Prompts:** The model analyzes the pixel data to return a structured JSON response identifying details like `type`, `subcategory`, `style`, `color` (with strict pixel-based guidelines to distinguish colors like forest green vs. navy blue), `season`, `pattern`, `occasion` compatibility, and sleeve/neckline styles.

### ⚡ Cost Optimization (Implemented Today)
By default, the OpenAI Vision API uses `detail: 'auto'`, which triggers **high-detail mode** for typical user photo sizes. For `gpt-4o-mini`, high-detail vision pricing is surprisingly high due to its token calculation structure:
- **Base Overhead:** 2,833 tokens per image.
- **Tile Overhead:** 5,667 tokens per $512\text{px} \times 512\text{px}$ tile (e.g. 4 tiles for a standard smartphone photo = 22,668 tokens).
- **Result:** ~25,500 input tokens per upload ($0.4$ cents).

**The Solution:** We set `detail: 'low'` in the image API request. Low-detail mode limits the vision calculation to a fixed **85 tokens** per image regardless of dimension.
- **Cost Reduction:** Reduces token input count per request from ~26,300 to ~885 tokens (a **96.6% reduction**).
- **Budget Impact:** Extends a $5 OpenAI credit limit from **~1,240 classifications** to **~22,400 classifications**, while maintaining high classification accuracy for basic garment shapes and colors.

---

## 3. AI Outfit Generation (Stylist)
*Files: [OpenAIOutfitProvider.ts](file:///f:/Work/catalog-dev/src/lib/outfit/OpenAIOutfitProvider.ts) | [OllamaOutfitProvider.ts](file:///f:/Work/catalog-dev/src/lib/outfit/OllamaOutfitProvider.ts)*

### 👔 Core Logic
Instead of sending the user's entire closet to the LLM (which would be slow and expensive), the stylist provider employs a **two-step filtering pipeline**:
1. **Pre-Filtering:** The system filters clothing items on the backend by matching their occasion tags (e.g. "Work", "Gym/Active", "Date Night") against the requested occasion before the prompt is built.
2. **Prompt Composition:** The LLM receives a sanitized JSON list containing only the relevant item IDs, colors, and styles. It is instructed to output exactly 3 outfits (either Top + Bottom + Shoes or Dress + Shoes) with specific reasoning matching the occasion guidelines.
3. **Repetition Avoidance:** Recent outfits are fetched from Supabase, and their IDs are passed in the prompt under a negative constraints rule (`Avoid recently worn`) to ensure style diversity.
4. **Item Locking:** Supports locking a specific item, instructing the LLM to construct outfits *around* that item.

---

## 4. Razorpay Subscription & Billing Integration
*Files: [razorpay.ts](file:///f:/Work/catalog-dev/src/lib/razorpay.ts) | [subscription.ts](file:///f:/Work/catalog-dev/src/lib/subscription.ts) | [route.ts](file:///f:/Work/catalog-dev/src/app/api/razorpay/create-subscription/route.ts) | [verify/route.ts](file:///f:/Work/catalog-dev/src/app/api/razorpay/verify/route.ts)*

The project was migrated from **Stripe** to **Razorpay** to support standard payment operations in regional markets:
- **Subscription Lifecycle:** Includes endpoints to initiate a subscription, cancel an active plan (canceling at the end of the billing period), and a verification route to cryptographically confirm signatures from the Razorpay checkout modal.
- **Supabase Synchronization:** Integrates a Postgres database layer storing the plan tier, billing reset date, and counters (`classifications_used` and `generations_used`) to enforce tier-based restrictions.
- **Middleware Usage Gateways:** API requests check user limits via `checkUsageLimit` and increment usage count upon successful API execution, protecting the developer's LLM budget from abuse.

---

## 5. API Rate Limiting & Abuse Prevention
*Files: [rateLimit.ts](file:///f:/Work/catalog-dev/src/lib/rateLimit.ts)*

### 🛡️ Token-Bucket Rate Limiter
To prevent brute-forcing, API abuse, and runaway OpenAI bills, the project uses an **in-memory token-bucket rate limiter** keyed by the client's IP address:
- **Algorithm:** Each client IP starts with a full bucket of tokens. Every request consumes a token. Tokens refill dynamically based on the time elapsed since the last request.
- **Memory Cleanup:** Stale entries (inactive for >10 minutes) are garbage-collected every 5 minutes using a background `setInterval` loop to prevent memory leaks.

### 🛡️ Endpoints Protected
1. `/api/classify-item`: Limited to **10 requests per minute per IP** (protects Vision API).
2. `/api/generate-outfit`: Limited to **5 requests per minute per IP** (protects Stylist LLM).
3. `/api/razorpay/create-subscription` *(New)*: Limited to **5 requests per minute per IP** (prevents carding/billing spam).
4. `/api/razorpay/verify` *(New)*: Limited to **5 requests per minute per IP** (prevents webhook/signature brute forcing).
5. `/api/razorpay/cancel` *(New)*: Limited to **5 requests per minute per IP** (prevents database/API spam).

---

## 6. Key Architectural Takeaways
1. **Vision Pricing Pitfalls:** Vision models like `gpt-4o-mini` are incredibly cost-efficient for text, but their image-processing token counts can silently balloon if `high-detail` is left on. For simple categorizations (like tagging clothes), `detail: 'low'` is the single most effective cost-saving decision.
2. **Serverless Rate Limiting Limits:** In-memory rate limiting is fast and requires zero external database dependencies. However, in multi-container production deployments (like Vercel serverless functions), memory is shared poorly. If scaling up, this rate-limiter can be easily swapped for an **Upstash Redis** client inside [rateLimit.ts](file:///f:/Work/catalog-dev/src/lib/rateLimit.ts) without altering route-level logic.
3. **Database-Checked Usage Limits:** Combining client IP rate limits (instant protection) with user subscription usage gates (long-term database counters) provides a defense-in-depth security model that protects API endpoints from both malicious scraping and normal customer overrun.
