import test from "node:test";
import assert from "node:assert/strict";
import { decodeChallenge, encodeChallenge } from "../src/lib/challenge";
import { createDeck } from "../src/lib/poker/deck";
import { calculateTotalScore, evaluateSlots } from "../src/lib/poker/evaluator";
import type { SlotIndex } from "../src/types/game";

test("share restores both jokers, exact draw order and sender score", () => {
  const deck = createDeck().slice(-10);
  const moves: SlotIndex[] = [2, 4, 0, 3, 1, 5, 9, 8, 7, 6];
  const board = deck.map((_, i) => ({ index: i as SlotIndex, card: deck[moves.indexOf(i as SlotIndex)] }));
  const target = calculateTotalScore(evaluateSlots(board));
  assert.ok(target > 0);
  assert.deepEqual(decodeChallenge(encodeChallenge(deck, moves)), { deck, target });
});

test("reject duplicate cards, impossible moves and out of range cards", () => {
  for (const code of [null, "", "ABCDEFGHIJ0123456788", "AACDEFGHIJ0123456789", "_BCDEFGHIJ0123456789"]) {
    assert.equal(decodeChallenge(code), null);
  }
});
