# Feature: Wardrobe Management

## What It Does

Lets users build and maintain a digital wardrobe with images and metadata.

## User-Facing Capabilities

- Add wardrobe items by:
  - File upload
  - Camera capture
- Edit item details.
- Delete single or bulk items.
- Mark items as favourites.
- View by category and item list.
- Search, filter, sort, and favourites-only view.
- Assign suitable occasions per item.

## Stored Item Attributes

- Type and subcategory
- Color, season, pattern
- Gender, fit, material
- Neckline, sleeve length
- Occasion tags
- Favourite state
- Image path in Supabase Storage bucket (`wardrobe`)

## Implementation Highlights

- Main UI logic: `src/app/dashboard/components/WardrobeSection.tsx`
- Image compression before upload: `src/lib/imageCompression.ts`
- Signed URLs are generated for item preview rendering.
- Deleting an item also removes dependent saved/worn outfit entries that reference the item IDs.
