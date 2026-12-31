import { createDeck } from "./poker/deck";
import { calculateTotalScore, evaluateSlots } from "./poker/evaluator";
import type { Card } from "@/types/card";
import type { SlotIndex } from "@/types/game";

const cards = createDeck();
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Encode the draw order and the sender's moves, never a claimed score.
// These replayable games are for comparison only, outside the leaderboard.
export function encodeChallenge(deck: Card[], moves: SlotIndex[]) {
  return deck.map(card => alphabet[cards.findIndex(c => c.id === card.id)]).join("") + moves.join("");
}

export function decodeChallenge(code: string | null) {
  if (!code || !/^[A-Za-z0-9_-]{10}[0-9]{10}$/.test(code)) return null;
  const deck = [...code.slice(0, 10)].map(c => cards[alphabet.indexOf(c)]);
  const moves = [...code.slice(10)].map(Number);
  if (deck.some(c => !c) || new Set(deck).size !== 10 || new Set(moves).size !== 10) return null;
  const board = deck.map((_, i) => ({ index: i as SlotIndex, card: deck[moves.indexOf(i)] }));
  return { deck, target: calculateTotalScore(evaluateSlots(board)) };
}
