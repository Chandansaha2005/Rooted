# Testing and quality gates

## Unit tests
Money integer arithmetic, negative balance, opening balance, income/expense edits/deletes; ordered thresholds, boundary equality, max stage, progress fractions; milestone retention after spending vs correction replay; distinct coding days, streaks, duplicate imports, timezone boundaries; study duration and custom units; invalid inputs/import schema; deterministic replay.

## Integration
Create/switch/rename/archive/delete trees; activity logging and history; refresh persistence; demo isolation; export/import round trip; storage failure; GitHub success, unavailable profile, rate limit, offline and deduplication; no secrets in client bundle.

## UI / E2E
Onboarding, log sheet, keyboard, touch orbit/pinch, explicit controls, milestone feedback, reduced motion, sound toggle, WebGL fallback. Test 320/360/375/390/414/430/768/1024/1440 widths; portrait/landscape; keyboard navigation and contrast. Inspect screenshots for overflow, clipping and hierarchy.

## Performance
Measure frame rate and responsiveness on available devices; target 60 FPS capable, 30 FPS lower tier. Test hidden tab pause, context loss, scene switching and memory/resource cleanup. Report actual device/browser and results, not assumptions.

## Release gate
Run configured unit tests and production build; E2E where available; verify public deployment on separate browser/device. Record failures and skipped tests in MEMORY. No broken essential controls or fake functionality.
