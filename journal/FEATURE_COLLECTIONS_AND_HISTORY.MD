# Feature: Saved Outfits And Outfit History

## What It Does

Stores and displays user outfit collections:

- Saved outfits (favorites for reuse)
- Worn outfit history (what user wore)

## User-Facing Capabilities

- Save generated outfits.
- Mark saved outfits as worn.
- View saved and history in tabbed collections UI.
- Delete outfits from either list.
- Regenerate look image from collection cards.

## Data Tables Used

- `saved_outfits`
- `worn_outfits`

Common stored fields:

- `user_id`
- `occasion`
- `top_id`
- `bottom_id`
- `shoes_id`
- `generated_image_url` (if available)
- `created_at`

## Implementation Highlights

- UI component: `src/app/dashboard/components/SavedOutfitsSection.tsx`
- Item IDs are resolved to live wardrobe item metadata for display.
- Generated look images are signed from Supabase Storage for rendering.
- Collections show clothing item thumbnails when no generated image exists.
