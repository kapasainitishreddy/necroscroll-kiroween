import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import {
  initial,
  choose,
  replayChoices,
  chapterIndex,
  MAX_BOOKMARKS,
  validBookmarks,
  addBookmark,
  removeBookmark,
  bookmarkView,
  returnToBookmark,
} from '../necroscroll/story.js';

// ---------------------------------------------------------------------------
// Path helper: walk a sequence of choice ids from initial() using real choose()
// ---------------------------------------------------------------------------
function walkPath(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    if (next === state) throw new Error(`choose('${id}') returned the same state at '${state.current}'`);
    state = next;
  }
  return state;
}

// Known path: ['enter','descend','raise','offer'] reaches oath with kitchenStatus='given'
// Step breakdown:  initial(step=0,arrival) -> enter -> threshold(1) -> descend -> casting(2)
//                  -> raise -> guardian(3) -> offer -> oath(4)
const PATH_TO_KITCHEN = ['enter', 'descend', 'raise', 'offer'];

// ---------------------------------------------------------------------------
// Setup: build shared states once
// ---------------------------------------------------------------------------
let stateAtStart;      // initial()
let stateAtGuardian;   // after raise, at 'guardian', kitchen already given
let stateAtOath;       // after raise+offer, at 'oath', kitchen given

before(() => {
  stateAtStart   = initial();
  stateAtGuardian = walkPath(['enter', 'descend', 'raise']);
  stateAtOath     = walkPath(PATH_TO_KITCHEN);
});

// ---------------------------------------------------------------------------
// addBookmark
// ---------------------------------------------------------------------------
describe('addBookmark', () => {
  it('adding at start gives [{step:0, scene:"arrival"}]', () => {
    const result = addBookmark([], stateAtStart);
    assert.deepEqual(result, [{ step: 0, scene: 'arrival' }]);
  });

  it('adding the same step twice does not duplicate', () => {
    const once  = addBookmark([], stateAtStart);
    const twice = addBookmark(once, stateAtStart);
    assert.equal(twice.length, 1);
    assert.deepEqual(twice, [{ step: 0, scene: 'arrival' }]);
  });

  it('caps the list at MAX_BOOKMARKS (8)', () => {
    // Walk forward far enough to have MAX_BOOKMARKS+1 distinct steps
    const longPath = ['enter', 'descend', 'raise', 'offer', 'grant', 'release', 'continue'];
    let s = initial();
    const states = [s];
    for (const id of longPath) {
      const next = choose(s, id);
      if (next !== s) { s = next; states.push(s); }
    }
    // Fill up to MAX_BOOKMARKS
    let list = [];
    for (const st of states.slice(0, MAX_BOOKMARKS)) {
      list = addBookmark(list, st);
    }
    assert.equal(list.length, MAX_BOOKMARKS);
    // Adding one more is rejected
    if (states.length > MAX_BOOKMARKS) {
      const overflow = addBookmark(list, states[MAX_BOOKMARKS]);
      assert.equal(overflow.length, MAX_BOOKMARKS);
    }
  });

  it('list is sorted by step ascending after multiple adds in reverse order', () => {
    const s0 = initial();                        // step 0
    const s1 = walkPath(['enter']);              // step 1
    const s2 = walkPath(['enter', 'descend']);   // step 2
    let list = [];
    list = addBookmark(list, s2); // add step 2 first
    list = addBookmark(list, s0); // then step 0
    list = addBookmark(list, s1); // then step 1
    const steps = list.map(b => b.step);
    assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  });
});

// ---------------------------------------------------------------------------
// validBookmarks
// ---------------------------------------------------------------------------
describe('validBookmarks', () => {
  it('drops entries whose step is beyond choices.length', () => {
    const s = initial(); // choices.length = 0 → only step 0 is valid
    const list = [
      { step: 0, scene: 'arrival' },
      { step: 5, scene: 'guardian' },
    ];
    const result = validBookmarks(list, s);
    assert.equal(result.length, 1);
    assert.equal(result[0].step, 0);
  });

  it('drops entries whose scene does not match the scene at that step', () => {
    const s = walkPath(['enter']); // choices.length=1, step-1 scene='threshold'
    const list = [
      { step: 1, scene: 'guardian' },   // wrong scene
      { step: 1, scene: 'threshold' },  // correct
    ];
    const result = validBookmarks(list, s);
    assert.equal(result.length, 1);
    assert.equal(result[0].scene, 'threshold');
  });

  it('drops entries with non-integer step', () => {
    const s = initial();
    const list = [
      { step: 0.5,    scene: 'arrival' },
      { step: 'zero', scene: 'arrival' },
      { step: 0,      scene: 'arrival' },
    ];
    const result = validBookmarks(list, s);
    assert.equal(result.length, 1);
    assert.equal(result[0].step, 0);
  });

  it('drops duplicate steps (keeps only the first occurrence)', () => {
    const s = initial();
    const list = [
      { step: 0, scene: 'arrival' },
      { step: 0, scene: 'arrival' },
    ];
    const result = validBookmarks(list, s);
    assert.equal(result.length, 1);
  });

  it('drops null entries', () => {
    const s = initial();
    const list = [null, { step: 0, scene: 'arrival' }, null];
    const result = validBookmarks(list, s);
    assert.equal(result.length, 1);
    assert.equal(result[0].step, 0);
  });

  it('does not mutate the input array', () => {
    const s = initial();
    const list = [
      null,
      { step: 0, scene: 'arrival' },
      { step: 99, scene: 'guardian' },
    ];
    const originalLength = list.length;
    const secondEntry    = list[1];
    validBookmarks(list, s);
    assert.equal(list.length, originalLength);
    assert.equal(list[0], null);
    assert.equal(list[1], secondEntry);
  });
});

// ---------------------------------------------------------------------------
// bookmarkView — guardian fading before/after kitchen is given
// ---------------------------------------------------------------------------
describe('bookmarkView', () => {
  it('marks the guardian bookmark faded with title null and memory "kitchen" after kitchen is given', () => {
    const s = stateAtOath;
    assert.equal(s.summon, true, 'precondition: summon flag set');
    // guardian is at step 3: enter→threshold(1) descend→casting(2) raise→guardian(3)
    const guardianBm = { step: 3, scene: 'guardian' };
    const view = bookmarkView([guardianBm], s);
    assert.equal(view.length, 1);
    assert.equal(view[0].scene,  'guardian');
    assert.equal(view[0].faded,  true,     'faded should be true');
    assert.equal(view[0].title,  null,     'title should be null when faded');
    assert.equal(view[0].memory, 'kitchen','memory should be "kitchen"');
  });

  it('shows title and faded=false for the casting bookmark BEFORE the kitchen is given', () => {
    const s = walkPath(['enter', 'descend']); // at casting, step=2, kitchen not given
    const castingBm = { step: 2, scene: 'casting' };
    const view = bookmarkView([castingBm], s);
    assert.equal(view.length, 1);
    assert.equal(view[0].faded, false);
    assert.notEqual(view[0].title, null);
  });

  it('shows bookmark not faded when guardian was never raised (phase path)', () => {
    const sPhase = walkPath(['enter', 'descend', 'phase']); // at passage, step=3
    const passageBm = { step: 3, scene: 'passage' };
    const view = bookmarkView([passageBm], sPhase);
    assert.equal(view.length, 1);
    assert.equal(view[0].faded, false);
    assert.notEqual(view[0].title, null);
  });
});

// ---------------------------------------------------------------------------
// Faded bookmark can still be returned to
// ---------------------------------------------------------------------------
describe('returnToBookmark (faded)', () => {
  it('a faded guardian bookmark still rewinds state correctly', () => {
    const s = stateAtOath;
    const guardianBm = { step: 3, scene: 'guardian' };

    // Confirm it is faded before rewinding
    assert.equal(bookmarkView([guardianBm], s)[0].faded, true, 'precondition: faded');

    const rewound = returnToBookmark(s, guardianBm);
    assert.equal(rewound.current,        'guardian');
    assert.equal(rewound.choices.length, 3);
  });
});

// ---------------------------------------------------------------------------
// returnToBookmark rewinds to exactly replayChoices(choices.slice(0,step))
// ---------------------------------------------------------------------------
describe('returnToBookmark', () => {
  it('rewinds to exactly the state replayChoices(choices.slice(0,step)) gives', () => {
    const s  = stateAtOath;
    const bm = { step: 2, scene: 'casting' };
    const rewound   = returnToBookmark(s, bm);
    const expected  = replayChoices(s.choices.slice(0, 2));
    assert.deepEqual(rewound, expected);
  });

  it('keeps the earlier path (choices up to step are preserved exactly)', () => {
    const s  = stateAtOath;
    const bm = { step: 1, scene: 'threshold' };
    const rewound = returnToBookmark(s, bm);
    assert.equal(rewound.choices.length, 1);
    assert.equal(rewound.current, 'threshold');
    assert.deepEqual(rewound.choices, s.choices.slice(0, 1));
  });

  it('with an invalid bookmark (step out of range) returns the same state object', () => {
    const invalid = { step: 99, scene: 'nowhere' };
    const result  = returnToBookmark(stateAtGuardian, invalid);
    assert.equal(result, stateAtGuardian, 'should return the identical state reference');
  });

  it('with a bookmark whose scene mismatches returns the same state object', () => {
    const s       = walkPath(['enter', 'descend']); // step 1 is 'threshold'
    const mismatch = { step: 1, scene: 'guardian' };
    assert.equal(returnToBookmark(s, mismatch), s);
  });
});

// ---------------------------------------------------------------------------
// removeBookmark
// ---------------------------------------------------------------------------
describe('removeBookmark', () => {
  it('removes the entry matching the given step', () => {
    const list = [
      { step: 0, scene: 'arrival'  },
      { step: 2, scene: 'casting'  },
      { step: 3, scene: 'guardian' },
    ];
    const result = removeBookmark(list, 2);
    assert.equal(result.length, 2);
    assert.ok(result.every(b => b.step !== 2));
  });

  it('returns an equal list when step is not present', () => {
    const list   = [{ step: 0, scene: 'arrival' }];
    const result = removeBookmark(list, 5);
    assert.equal(result.length, 1);
    assert.deepEqual(result, list);
  });

  it('removes only the matching step, not others', () => {
    const list = [
      { step: 0, scene: 'arrival'   },
      { step: 1, scene: 'threshold' },
    ];
    const result = removeBookmark(list, 0);
    assert.equal(result.length, 1);
    assert.equal(result[0].step, 1);
  });
});

// ---------------------------------------------------------------------------
// After returning to an earlier step, bookmarks beyond it are not in validBookmarks
// ---------------------------------------------------------------------------
describe('validBookmarks after returnToBookmark', () => {
  it('bookmarks beyond the rewound step are excluded after returning', () => {
    const s       = stateAtOath;
    const bmStep1 = { step: 1, scene: 'threshold' };
    const bmStep3 = { step: 3, scene: 'guardian'  };
    const list    = [bmStep1, bmStep3];

    // Both are valid in the full 4-choice state
    assert.equal(validBookmarks(list, s).length, 2, 'both valid in full state');

    const rewound = returnToBookmark(s, bmStep1);
    assert.equal(rewound.choices.length, 1, 'rewound to step 1');

    const rewoundValid = validBookmarks(list, rewound);
    assert.ok(
      rewoundValid.every(b => b.step <= rewound.choices.length),
      'no bookmark step exceeds journey length'
    );
    assert.ok(
      !rewoundValid.some(b => b.step === 3),
      'step-3 guardian bookmark excluded after rewind'
    );
    assert.equal(rewoundValid.length, 1);
    assert.equal(rewoundValid[0].step, 1);
  });
});

// ---------------------------------------------------------------------------
// chapterIndex — used internally by bookmarkView
// ---------------------------------------------------------------------------
describe('chapterIndex', () => {
  it('after kitchen given, the guardian entry is faded with memory="kitchen"', () => {
    const idx          = chapterIndex(stateAtOath);
    const guardianEntry = idx.find(e => e.id === 'guardian');
    assert.ok(guardianEntry, 'guardian should appear in the index');
    assert.equal(guardianEntry.faded,  true);
    assert.equal(guardianEntry.memory, 'kitchen');
  });

  it('after kitchen given, non-memory scenes are not faded', () => {
    const idx          = chapterIndex(stateAtOath);
    const arrivalEntry = idx.find(e => e.id === 'arrival');
    assert.ok(arrivalEntry);
    assert.equal(arrivalEntry.faded,  false);
    assert.equal(arrivalEntry.memory, null);
  });
});

// ---------------------------------------------------------------------------
// replayChoices — foundational contract
// ---------------------------------------------------------------------------
describe('replayChoices', () => {
  it('reproduces the same state as sequential choose() calls', () => {
    const walked   = walkPath(PATH_TO_KITCHEN);
    const replayed = replayChoices(walked.choices);
    assert.deepEqual(walked, replayed);
  });

  it('throws on a broken sequence (wrong from field)', () => {
    const s      = walkPath(['enter']);
    const broken = [{ ...s.choices[0], from: 'nowhere' }];
    assert.throws(() => replayChoices(broken), /Broken journey sequence/);
  });

  it('throws when choices array exceeds 50', () => {
    const oversized = Array.from({ length: 51 }, () => ({ id: 'x', from: 'arrival', to: 'x' }));
    assert.throws(() => replayChoices(oversized), /Invalid journey/);
  });
});
