# Feature: Developer Scripts And Test Automation

## What It Does

Includes utility scripts for dataset seeding, targeted dataset import, and UI test captures.

## Script Coverage

- Dataset ingestion and account bootstrap:
  - `scripts/test-dataset.js`
  - Creates/uses test account
  - Imports HuggingFace dataset images
  - Classifies items via app API
- Targeted category imports:
  - `scripts/add-dataset-selection.js`
  - Focuses on bottoms, watches, and formal/traditional styles
- UI and flow diagnostics:
  - `scripts/debug-open-generate.js`
  - `scripts/debug-ui-state.js`
  - `scripts/test-occasions-ui.js`

## Artifacts

- Generated screenshots and JSON summaries are stored in:
  - `test-artifacts/`

## Typical Use Cases

- Seed realistic wardrobes fast for demo/testing.
- Validate occasion generation UX.
- Capture before/after screenshots during UI changes.
