# Feature: AI Clothing Classification

## What It Does

Analyzes uploaded clothing images and auto-fills rich apparel metadata.

## User-Facing Capabilities

- One-click automatic tagging after upload/capture.
- Populates wardrobe form fields from AI response.
- Manual review/edit before final save.

## API

- Route: `POST /api/classify-item`
- Inputs:
  - `imageUrl` (required)
  - `userId` (optional but used for subscription limits)
- Output:
  - Structured clothing attributes JSON.

## Implementation Highlights

- Rate limiting per IP:
  - Key: `classify:<ip>`
  - Limit: `3` requests per minute.
- Provider strategy:
  - OpenAI vision is the only classification provider.
- Usage metering:
  - Enforced by `checkUsageLimit(userId, 'classifications')`.
  - Incremented by `incrementUsage(userId, 'classifications')` on success.

## Provider Files

- `src/lib/vision/index.ts`
- `src/lib/vision/OpenAIVisionProvider.ts`
- `src/lib/vision/VisionProvider.ts`
