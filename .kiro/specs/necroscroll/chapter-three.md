# Chapter Three: The Living Debt (feature spec)

Feature spec for one bounded Kiro Web request. The requester pastes this spec into a Kiro Web chat; it is not a run of Kiro's native spec workflow.

## Goal
Add a third chapter to NecroScroll that continues coherently from all three Chapter Two endings and upgrades the signature mechanic: the memory sacrifice becomes a player-chosen bargain. Silas picks WHICH named memory to give, and later scenes echo the specific loss.

## Canon and voice (must preserve)
- Existing scenes, choices, endings, flags and replay semantics in necroscroll/story.js stay byte-identical except the two additions listed under "Allowed edits to existing data".
- Voice: short declarative gothic sentences, present-tense narration, one italic-style quote line per scene, names already established (Silas Vale, Ada, the Registrar, Orris, the bell, the bridge of saints, the seventh shelf).
- Original fiction only. No external text, no LLM calls at runtime, no new artwork: reuse existing image keys 1-7.

## Continuity rules
- `state.ch1` already records the Chapter One ending on continuation. Add `state.ch2` (null initially) recording the Chapter Two ending id when continuing into Chapter Three. Chapter Three opening text varies by `state.ch2`:
  - `c2_end_closed`: the city has forgotten; Silas alone remembers.
  - `c2_end_keeper`: Silas keeps the ledger; the seventh shelf is filling.
  - `c2_end_forgiven`: the archive doors stand open; the dead answer for themselves.
- Respect prior flags where natural: `summon`, `mercy`, `freedom`, `mother`, `reclaimed`, `burned`, `learned`, `adaPage`. Ada may appear only if `summon` is true; if `freedom` was granted she appears as a visitor, not a servant.

## New mechanic: the bargain
- Add `state.offered` (null initially): the id of the memory Silas chooses to give in Chapter Three.
- Named memory catalog (ids): `kitchen` (childhood kitchen), `voice` (his mother's voice), `bell` (the first bell he ever rang), `friend` (a friend's laugh).
- A memory already lost cannot be offered: `kitchen` is unavailable if the Chapter One sacrifice happened (`summon` path spent it; model: unavailable when `state.summon===true && state.reclaimed!==true`). If `reclaimed` is true it may be offered again.
- The bargain scene offers the available memories as choice buttons. Offering sets `offered` and applies `effect:{memories:-1}` through the existing effect pipeline (so the counter, ledger card and replay stay consistent). The existing memories<0 guard rejects an offer with no memories left.
- At least two later scenes must reference `state.offered` with distinct echo text per memory id (use the existing sceneText/state-conditional pattern). At least one choice must be gated on a specific offered memory via the `available()` requirement pattern (add a req kind such as `req:'offeredVoice'` or a generic `req:'memory:<id>'`).

## Scene skeleton (7 scenes + 3 endings)
- c3_morning (entry, chapter:3): dawn after the ledger; text branches on ch2.
- c3_errand: a task that follows from the ch2 ending (closed: find what the city forgot; keeper: a page goes missing from the seventh shelf; forgiven: a dead petitioner refuses to decide).
- c3_bargain: the offer scene. Uses the hold-to-cast pattern already established (data-hold buttons with the tap-to-cast accessibility alternative), one hold button per available memory.
- c3_price: immediate consequence, echo text keyed to `offered`.
- c3_underside: the antagonist scene (the Registrar's own debt, or the bell's first ringer) with at least one requirement-gated choice.
- c3_reckoning: final decision scene with three choices into three endings.
- Endings: c3_end_silence, c3_end_chorus, c3_end_debt — each with `ending` title and distinct closing detail via endingFor(). No `continues` on these.
- Numbering continues from 15 upward; chapter field 3; images reuse keys 1-7.

## Functional requirements
- initial() gains `ch2:null, offered:null` only; no other state shape changes.
- choose(), replayChoices(), validateSaved(), rewind(), endingFor(), available() keep their contracts; journeys saved before Chapter Three must still validate and replay identically (regression requirement).
- All new scenes reachable; every new ending reachable; at least one path requires having offered a specific memory.
- Export journey / rewind / import keep working with Chapter Three choices.

## Tests required (node:test, extend tests for necroscroll)
- Story graph: all scenes reachable from arrival; all endings (old and new) reachable.
- Continuity: each ch2 ending leads into c3_morning with distinct text.
- Bargain: offering sets `offered`, decrements memories, is rejected when memories would go below 0, and `kitchen` is unavailable exactly when summon&&!reclaimed.
- Replay: a recorded Chapter Three journey replays deterministically; a pre-Chapter-Three saved journey still validates.
- Requirements: the gated choice is hidden and rejected without the required offered memory.

## Out of scope
No new art, no audio, no external services, no changes to Chapters One and Two scene text, no Chapter Four hooks beyond the three endings.
