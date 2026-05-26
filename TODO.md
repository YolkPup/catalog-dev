# TODO - Dataset upload authenticity + random import

- [ ] Inspect `scripts/test-dataset.js` end-to-end and identify where to plug in Storage upload + random sampling.
- [ ] Update script to randomly sample 100–150 HuggingFace rows.
- [ ] Implement download -> upload to Supabase Storage bucket `wardrobe`.
- [ ] Verify authenticity via signed URL (and optional fetch/HEAD).
- [ ] Insert DB row into `clothing_items` using the actual storage path.
- [ ] Add logging + CLI flags: `--random`, `--limit`, optional `--offset`.
- [ ] Run the script for 120 rows and confirm DB + Storage consistency.

