# Feature: AI Outfit Generation

## What It Does

Generates outfit combinations from the user wardrobe for selected occasions.

## User-Facing Capabilities

- Occasion-based outfit generation (e.g., Casual, Work, Party, Formal Event).
- Multiple outfit cards per generation.
- Item-level preview with reasoning notes.
- Mark outfit as worn today.
- Save outfit to collections.
- Optional paid AI look image generation.

## Core Flow

1. User selects an occasion.
2. App requests `POST /api/generate-outfit`.
3. API fetches user wardrobe and signed image URLs.
4. API fetches recently worn items for anti-repetition context.
5. Provider (OpenAI or Ollama) returns outfit suggestions.
6. Frontend renders item cards and optional paid look images.
7. Paid users can generate high-fidelity look images.

## API Endpoints

- `POST /api/generate-outfit`
  - Enforces monthly generation limits.
  - Returns up to 3 outfits.
- `POST /api/generate-outfit-image`
  - Paid-only gate.
  - Uses OpenAI image model to generate outfit look image.
  - Returns base64 image data URL.

## Implementation Highlights

- Rate limiting:
  - Outfit generation: `2/min` per IP.
  - Outfit image generation: `1/min` per IP.
- Outfit providers:
  - `src/lib/outfit/OpenAIOutfitProvider.ts`
  - `src/lib/outfit/OllamaOutfitProvider.ts`
  - Selector: `src/lib/outfit/index.ts`
- Frontend surface:
  - `src/app/dashboard/components/GenerateSection.tsx`
