# NecroScroll Accessibility Pass — Dec 2, 2026

## Scope
Memory-choice transition (c3_bargain → c3_price): clear cost presentation without transient announcements.

## Changes

### story.js
- **c3_bargain scene:** Added "Costs one memory" to visible text  
  Readers now see the cost inline before choosing which memory to offer.

### Tests
- **necroscroll-a11y-memory-transition.test.mjs:** 10 regression tests  
  - c3_bargain visible cost label present
  - All 4 memory choices available and gated correctly
  - Hold-to-cast (e.detail===0) keyboard path works unmodified
  - Single activation per choice; no double-fire
  - Memory counter decrements exactly once
  - Reduced-motion unaffected

### Documentation
- **README.md:** Corrected "Nine endings" → "Eleven endings" (verified by test)

## Verification

```
$ npm test
1..91
# tests 109
# suites 9
# pass 109
# fail 0

$ npm run build
Built NecroScroll into public/
```

## What Was NOT Changed
- Story content, endings, branching, state machine
- Hold gesture handler or tap-to-cast pathway
- Existing keyboard activation (e.detail===0 click path retained)
- Main branch, deployment, visibility settings

## Notes
- Baseline keyboard path (`e.detail===0` in click handler) already provides accessible activation for hold buttons
- No transient live regions; existing focused heading (makeChoice) handles navigation announcement
- Visible cost text in c3_bargain scene serves as discoverable context for all users
- All 4 memory offerings gate correctly; kitchen unavailable when given + not reclaimed
