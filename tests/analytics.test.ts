import test from "node:test";
import assert from "node:assert/strict";
import { flushWebEvents, logEvent, logGameComplete } from "../src/lib/analytics";

test("web events before GA loads are delivered once, in order", async () => {
  const events: unknown[][] = [];
  const web: { gtag?: (...args: unknown[]) => void } = {};
  Object.defineProperty(globalThis, "window", { configurable: true, value: web });
  try {
    await logEvent("game_start", { mode: "instant" });
    web.gtag = (...args) => events.push(args);
    flushWebEvents();
    flushWebEvents();
    await logGameComplete("instant", 250);
    assert.deepEqual(events, [
      ["event", "game_start", { mode: "instant" }],
      ["event", "game_complete", { mode: "instant", score: 250 }],
    ]);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});
