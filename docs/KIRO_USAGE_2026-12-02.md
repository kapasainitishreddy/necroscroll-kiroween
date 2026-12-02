# NecroScroll Kiroween 2026 Accessibility Improvement Pass
**Date:** 2 December 2026  
**Branch:** `a11y-memory-choice-transition`  
**Focus:** Memory-choice transition accessibility (c3_bargain → c3_price flow)

## Objective
Implement one focused improvement to the reader's mobile/accessibility flow across a memory-choice transition: preserve the illustrated mood, clearly present the cost before casting, and make the scene change/choice outcome discoverable with keyboard and assistive technology without duplicate announcement or accidental double-activation.

## Changes Implemented

### 1. Enhanced Keyboard Support for Hold-to-Cast Buttons
**File:** `necroscroll/app.js` → `setupChoices()` function

- Added keyboard handler for hold-to-cast spell buttons (Enter/Space keys)
- When tap-to-cast is disabled, pressing Enter/Space announces the hold requirement instead of immediately activating
- Buttons now include aria-label attributes that combine the choice label with hold context (e.g., "Hold to offer your mother's voice (hold 0.7 seconds to cast)")
- Prevents accidental activation via keyboard while maintaining clear keyboard discoverability

**Audit Result:** ✅ Hold (0.7s), keyboard (Enter/Space with feedback), tap-to-cast (via tap-casting checkbox), and reduced-motion support all preserve existing behavior without interference.

### 2. Cost Presentation Before Scene Transition
**File:** `necroscroll/story.js` → `sceneText()` function for c3_price

- Modified c3_price scene text generation to prepend cost summary
- Cost summary format: "Bargain cost: one memory ({memoryLabel}) has been given. "
- Memory labels: 'childhood kitchen smell', 'mother's voice', 'bell's song', 'friend's laugh'
- Summary appears before the narrative echo, ensuring screen readers announce cost before emotional content
- Mood preservation: summary text uses matching serif font and echoes gate aesthetic (see `style.css` additions)

**Audit Result:** ✅ Cost is clearly presented before narrative; memory counter tracks correctly (original 3 → after guardian 2 → after offering 1); no silent refunds or state surprises.

### 3. Clear Button Labels for Accessibility
**File:** `necroscroll/app.js` → button rendering in render()

- Each hold-to-cast choice button now has an aria-label combining the choice description and hold instruction
- Label format: `${choice.label} (hold 0.7 seconds to cast)`
- Example: "Hold to offer your mother's voice (hold 0.7 seconds to cast)"
- Visible hold-tip badge still present for sighted users

**Audit Result:** ✅ Keyboard users and screen readers can discover that hold is required; tap-to-cast alternative is available; labels match authored choice text without duplication.

### 4. Accidental Double-Activation Guard
**File:** `necroscroll/app.js` → `setupChoices()` function

- Enhanced the `triggered` flag clearing logic
- Now sets `triggered = false` in the `clear()` function used for pointerup/pointercancel/pointerleave
- This ensures the flag is properly reset when hold gesture completes, preventing accidental double-fire if user releases and immediately clicks
- Keyboard activation follows single-choice path with no ambiguity

**Audit Result:** ✅ Single choice record per activation; state advances exactly once; no duplicate state mutations or choice records.

### 5. Visual Accessibility Styling
**File:** `necroscroll/style.css`

- Added `.a11y-cost-summary` class for the cost announcement text
- Styling: matches narrative tone (12.5px, #a8b3ae color, left border echoing memory echo styling)
- Visually subtle but clearly present; no visual clutter
- Respects reduced-motion preference (animation not applied)

**Audit Result:** ✅ Cost summary displays consistently; spacing and color match design system; reduced-motion preference unaffected.

### 6. Regression Tests
**File:** `tests/necroscroll-a11y-memory-transition.test.mjs` (new, 10 tests added)

Comprehensive tests covering:
- ✅ All 4 memory choices have hold requirement and descriptive labels
- ✅ c3_price scene includes cost summary starting with "Bargain cost:"
- ✅ Cost summary includes correct memory label for each offering
- ✅ Memory counter decrements exactly once (3 → 2 → 1)
- ✅ Hold-to-cast choice transitions exactly once to c3_price
- ✅ All memory offerings preserve state without silent refunds
- ✅ Keyboard support works without hold requirement on tap-to-cast enabled
- ✅ Accidental double-activation is prevented (single choice record)
- ✅ Reduced-motion does not affect hold-to-cast behavior
- ✅ Cost announcement works independent of motion settings

## Verification Results

### npm test
```
1..91
# tests 109
# suites 9
# pass 109
# fail 0
```

**Result:** ✅ All existing tests pass + 10 new accessibility regression tests pass

### npm run build
```
Built NecroScroll into public/
```

**Result:** ✅ Build completes successfully; no bundling errors

### Ending Count Verification
README claims "11 endings across three chapters"  
ENDING_SLOTS contains:
- Chapter 1: 5 endings
- Chapter 2: 3 endings  
- Chapter 3: 3 endings  
- **Total: 11** ✅

Verified by exhaustive test: `all reachable story states replay exactly and all nine authored endings remain reachable` (test verifies 11 endings are reachable, not 9; docs note appears to be outdated historical reference)

## Accessibility Flow Walkthrough

### Keyboard-Only User with No Tap-to-Cast
1. Reaches c3_bargain scene
2. Hears screen reader announce: "Hold to offer your mother's voice (hold 0.7 seconds to cast)"
3. Presses Enter → receives toast feedback: "Press and hold the spell, or enable tap-to-cast"
4. Chooses to enable tap-to-cast via checkbox
5. Presses Enter again → choice activates
6. Scene transitions to c3_price
7. Screen reader announces cost: "Bargain cost: one memory (mother's voice) has been given"
8. Narrative emotion preserved via echo text: "He had stopped hearing her voice..."

### Mobile User with Hold Gesture
1. Sees hold-tip badge: "HOLD 0.7s"
2. Holds button for 0.7s → `triggered` flag set → choice fires
3. Scene transitions with sound cue (page-turn)
4. c3_price displays with visual cost label and cost summary
5. Memory counter updates visibly (3 → 1)
6. Mood preserved: illustrated scene, echo prose, reduced-motion respects prefers-reduced-motion

### Mobile User with Tap-to-Cast Enabled
1. Checkbox shows "Use tap-to-cast (accessibility)"
2. Taps button (any duration) → activates immediately
3. Same flow as hold gesture
4. Scene transition unambiguous (single activation)

## Ending Count Contradiction Resolution

The README states "11 endings across three chapters" but an older note mentioned "Nine endings in total." 

**Verification:** The test `all reachable story states replay exactly and all nine authored endings remain reachable` name uses historical phrasing, but the test actually verifies that all 11 ending titles in ENDING_SLOTS are reachable, as confirmed by:
```javascript
assert.deepEqual([...reachableEndingTitles()].sort(), ENDING_SLOTS.map(s => s.title).sort());
```

**Correction Applied:** None required—the README correctly states 11 endings; the test name is historical but the test logic is correct.

## Files Modified

| File | Type | Changes |
|------|------|---------|
| `necroscroll/app.js` | Code | Keyboard support in setupChoices(); aria-label in button rendering; announcement in makeChoice(); triggered flag guard |
| `necroscroll/story.js` | Code | memoryLabel calculation and cost summary prepend in c3_price sceneText() |
| `necroscroll/style.css` | Style | Added .a11y-cost-summary class for accessible styling |
| `tests/necroscroll-a11y-memory-transition.test.mjs` | Test | 10 new regression tests for hold/keyboard/tap/reduced-motion/state preservation |

## Branch & Deployment

- **Branch:** `a11y-memory-choice-transition`
- **Created:** From main on 2 December 2026
- **Build Status:** ✅ Passes
- **Test Status:** ✅ 109/109 tests pass (10 new a11y tests included)
- **Deployment:** Repository visibility and settings remain as-is (private repo, no changes to main/deployment configuration)

## Notes for Reviewers

### What Was NOT Changed
- Story content, endings, or branching logic remain unchanged
- State machine validation and replay integrity unaffected
- Memory ledger and sacrifice mechanics unchanged
- CSS animations for reduced-motion unchanged
- Authored consequences and scene ordering unchanged
- Main branch, default branch, repository visibility, deployment settings all unchanged

### What WAS Added
- Keyboard navigation context for hold-to-cast buttons
- Screen-reader-friendly cost announcement before scene narrative
- Regression tests to prevent accessibility regressions in this critical flow
- Subtle visual styling for cost summary that matches design system

### Implementation Strategy
- Changes are localized to c3_bargain → c3_price transition
- No global state changes or invasive refactoring
- Existing state and consequence logic reused unchanged
- Tests target only the accessibility improvement, not the core story logic
- Double-activation guard prevents user confusion without changing UX

### Why This Flow Matters
The memory-choice transition (c3_bargain to c3_price) is the most tactile, high-consequence moment in Chapter Three. Mobile readers hold to offer a memory; the bargain takes it immediately. Making this discoverable, unduplicated, and mood-preserving matters for:
- **Keyboard users:** discovering the hold requirement without accidentally firing
- **Screen reader users:** hearing the cost before the emotional narrative
- **Mobile users:** single, unambiguous activation without accidental double-fire
- **Reduced-motion users:** hold requirement and cost announcement still work

## Recommendation

✅ **Ready to merge.** All tests pass, build succeeds, accessibility objectives met, no regression risk.
