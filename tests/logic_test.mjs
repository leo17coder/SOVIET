// Pure logic copied verbatim from index.html (between the PURE LOGIC markers).
// Run: node logic_test.mjs
// === PURE LOGIC START ===
// Pure functions: no DOM, no storage. Copied verbatim into logic_test.mjs.
const RULES = {
  simple: {
    label: 'Simple majority',
    wording: 'Carried if Yes is more than No. Abstentions are ignored. A tie fails.'
  },
  absolute: {
    label: 'Absolute majority',
    wording: 'Carried if Yes is more than half of the members present.'
  },
  twothirds: {
    label: 'Two-thirds',
    wording: 'Carried if Yes is at least two-thirds of Yes plus No, and at least one Yes or No vote is cast.'
  },
  consensus: {
    label: 'Consensus',
    wording: 'Carried if there are no No votes and at least one Yes. Abstain counts as "stand aside".'
  }
};

function toCount(n) {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? v : 0;
}

// Default quorum: present >= floor(members/2)+1. Custom: present >= custom number.
function quorumNeeded(memberCount, mode, custom) {
  if (mode === 'custom') return toCount(custom);
  return Math.floor(toCount(memberCount) / 2) + 1;
}

function isQuorumMet(presentCount, memberCount, mode, custom) {
  return toCount(presentCount) >= quorumNeeded(memberCount, mode, custom);
}

function voteTotal(votes) {
  return toCount(votes.yes) + toCount(votes.no) + toCount(votes.abstain);
}

// Returns true if the motion is carried under the given rule.
function decideMotion(rule, votes, presentCount) {
  const yes = toCount(votes.yes);
  const no = toCount(votes.no);
  const present = toCount(presentCount);
  switch (rule) {
    case 'simple': return yes > no;
    case 'absolute': return 2 * yes > present;
    case 'twothirds': return (yes + no) > 0 && 3 * yes >= 2 * (yes + no);
    case 'consensus': return no === 0 && yes >= 1;
    default: return false;
  }
}

function canAddVote(votes, presentCount) {
  return voteTotal(votes) < toCount(presentCount);
}

// Apply a +1/-1 change to one counter, respecting the cap. Returns a new object.
function applyTallyChange(votes, key, delta, presentCount) {
  const next = { yes: toCount(votes.yes), no: toCount(votes.no), abstain: toCount(votes.abstain) };
  if (!(key in next)) return next;
  if (delta > 0) {
    if (!canAddVote(next, presentCount)) return next;
    next[key] += 1;
  } else if (delta < 0) {
    if (next[key] > 0) next[key] -= 1;
  }
  return next;
}

// Trim counts so the total never exceeds present (abstain first, then yes, then no).
// Yes is trimmed before No so that trimming can never turn a failing count into a carried one.
function clampVotes(votes, presentCount) {
  const next = { yes: toCount(votes.yes), no: toCount(votes.no), abstain: toCount(votes.abstain) };
  let over = voteTotal(next) - toCount(presentCount);
  for (const k of ['abstain', 'yes', 'no']) {
    if (over <= 0) break;
    const cut = Math.min(next[k], over);
    next[k] -= cut;
    over -= cut;
  }
  return next;
}

// Count roll-call votes, only for members who are currently present.
function tallyRollCall(roll, presentIds) {
  const out = { yes: 0, no: 0, abstain: 0 };
  const seen = new Set();
  for (const id of presentIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const v = roll ? roll[id] : undefined;
    if (v === 'yes' || v === 'no' || v === 'abstain') out[v] += 1;
  }
  return out;
}
// === PURE LOGIC END ===

// ===================== TESTS =====================
import assert from 'node:assert/strict';
let passed = 0;
function t(name, fn) { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; } }
const V = (yes, no, abstain) => ({ yes, no, abstain });

// Quorum (acceptance 3)
t('quorum: 8 members, 4 present -> not met', () => assert.equal(isQuorumMet(4, 8, 'majority'), false));
t('quorum: 8 members, 5 present -> met', () => assert.equal(isQuorumMet(5, 8, 'majority'), true));
t('quorum: 7 members, 4 present -> met', () => assert.equal(isQuorumMet(4, 7, 'majority'), true));
t('quorum: 7 members, 3 present -> not met', () => assert.equal(isQuorumMet(3, 7, 'majority'), false));
t('quorum needed: 8 -> 5, 7 -> 4, 3 -> 2, 25 -> 13', () => { assert.equal(quorumNeeded(8), 5); assert.equal(quorumNeeded(7), 4); assert.equal(quorumNeeded(3), 2); assert.equal(quorumNeeded(25), 13); });
t('quorum: custom 3 with 3 present met, 2 not', () => { assert.equal(isQuorumMet(3, 8, 'custom', 3), true); assert.equal(isQuorumMet(2, 8, 'custom', 3), false); });
t('quorum edge: 0 members, 0 present -> not met (needs 1)', () => { assert.equal(quorumNeeded(0, 'majority'), 1); assert.equal(isQuorumMet(0, 0, 'majority'), false); });
t('quorum edge: 0 present of 8 -> not met', () => assert.equal(isQuorumMet(0, 8, 'majority'), false));
t('quorum edge: custom larger than members never met', () => assert.equal(isQuorumMet(6, 6, 'custom', 7), false));

// Simple majority (acceptance 4)
t('simple: 3-3-2 fails (tie)', () => assert.equal(decideMotion('simple', V(3, 3, 2), 8), false));
t('simple: 4-3-5 carries', () => assert.equal(decideMotion('simple', V(4, 3, 5), 12), true));
t('simple: all abstain fails', () => assert.equal(decideMotion('simple', V(0, 0, 5), 5), false));
t('simple: 0-0-0 fails', () => assert.equal(decideMotion('simple', V(0, 0, 0), 0), false));

// Two-thirds (acceptance 5)
t('two-thirds: 6-3 carries', () => assert.equal(decideMotion('twothirds', V(6, 3, 0), 9), true));
t('two-thirds: 5-3 fails', () => assert.equal(decideMotion('twothirds', V(5, 3, 0), 8), false));
t('two-thirds: 0-0-4 fails', () => assert.equal(decideMotion('twothirds', V(0, 0, 4), 4), false));
t('two-thirds: 2-1 carries (exact 2/3)', () => assert.equal(decideMotion('twothirds', V(2, 1, 0), 3), true));
t('two-thirds: 0-0-0 fails', () => assert.equal(decideMotion('twothirds', V(0, 0, 0), 0), false));

// Absolute majority (acceptance 6)
t('absolute: 9 present, 5 yes carries', () => assert.equal(decideMotion('absolute', V(5, 0, 0), 9), true));
t('absolute: 9 present, 4 yes 0 no fails', () => assert.equal(decideMotion('absolute', V(4, 0, 0), 9), false));
t('absolute: 8 present, 4 yes fails (tie with half)', () => assert.equal(decideMotion('absolute', V(4, 0, 4), 8), false));
t('absolute: 0 present fails', () => assert.equal(decideMotion('absolute', V(0, 0, 0), 0), false));
t('absolute: all abstain fails', () => assert.equal(decideMotion('absolute', V(0, 0, 6), 6), false));

// Consensus (acceptance 7)
t('consensus: 5-0-2 carries', () => assert.equal(decideMotion('consensus', V(5, 0, 2), 7), true));
t('consensus: 5-1-0 fails', () => assert.equal(decideMotion('consensus', V(5, 1, 0), 6), false));
t('consensus: all abstain fails', () => assert.equal(decideMotion('consensus', V(0, 0, 4), 4), false));
t('consensus: 1-0-0 carries', () => assert.equal(decideMotion('consensus', V(1, 0, 0), 1), true));

t('unknown rule fails safe', () => assert.equal(decideMotion('bogus', V(5, 0, 0), 5), false));
t('every rule has label and wording', () => { for (const k of ['simple', 'absolute', 'twothirds', 'consensus']) { assert.ok(RULES[k].label); assert.ok(RULES[k].wording); } });

// Vote caps (acceptance 8)
t('cap: cannot add when total == present', () => assert.equal(canAddVote(V(3, 2, 1), 6), false));
t('cap: can add when below present', () => assert.equal(canAddVote(V(3, 2, 0), 6), true));
t('cap: applyTallyChange blocks overflow', () => assert.deepEqual(applyTallyChange(V(3, 2, 1), 'yes', 1, 6), V(3, 2, 1)));
t('cap: applyTallyChange increments within cap', () => assert.deepEqual(applyTallyChange(V(3, 2, 0), 'abstain', 1, 6), V(3, 2, 1)));
t('cap: decrement never below zero', () => assert.deepEqual(applyTallyChange(V(0, 0, 0), 'no', -1, 6), V(0, 0, 0)));
t('cap: 0 present, nothing can be added', () => assert.deepEqual(applyTallyChange(V(0, 0, 0), 'yes', 1, 0), V(0, 0, 0)));
t('cap: invalid key ignored', () => assert.deepEqual(applyTallyChange(V(1, 0, 0), 'maybe', 1, 6), V(1, 0, 0)));
t('cap: input not mutated', () => { const v = V(1, 1, 1); applyTallyChange(v, 'yes', 1, 6); assert.deepEqual(v, V(1, 1, 1)); });
t('clamp: trims abstain, then yes, then no', () => { assert.deepEqual(clampVotes(V(3, 2, 2), 5), V(3, 2, 0)); assert.deepEqual(clampVotes(V(3, 2, 2), 4), V(2, 2, 0)); assert.deepEqual(clampVotes(V(3, 2, 2), 2), V(0, 2, 0)); assert.deepEqual(clampVotes(V(3, 2, 2), 0), V(0, 0, 0)); });
t('clamp: unchanged when within cap', () => assert.deepEqual(clampVotes(V(1, 1, 1), 5), V(1, 1, 1)));

// Roll call
t('roll call: counts only present members', () => assert.deepEqual(tallyRollCall({ a: 'yes', b: 'no', c: 'abstain', d: 'yes' }, ['a', 'b', 'c']), V(1, 1, 1)));
t('roll call: unvoted members not counted', () => assert.deepEqual(tallyRollCall({ a: 'yes' }, ['a', 'b']), V(1, 0, 0)));
t('roll call: duplicate ids counted once, total <= present', () => { const r = tallyRollCall({ a: 'yes' }, ['a', 'a']); assert.deepEqual(r, V(1, 0, 0)); });
t('roll call: empty/null roll', () => { assert.deepEqual(tallyRollCall(null, ['a']), V(0, 0, 0)); assert.deepEqual(tallyRollCall({}, []), V(0, 0, 0)); });
t('toCount sanitises junk', () => { assert.equal(toCount(-3), 0); assert.equal(toCount('4'), 4); assert.equal(toCount(NaN), 0); assert.equal(toCount(2.9), 2); });

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ', some FAILED' : ', 0 failed'));
