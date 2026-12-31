"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createGameDeck } from "@/lib/poker/deck";
import { calculateTotalScore, evaluateSlots } from "@/lib/poker/evaluator";
import { decodeChallenge, encodeChallenge } from "@/lib/challenge";
import { logEvent, logGameComplete } from "@/lib/analytics";
import { markTutorialPrompted } from "@/lib/tutorial";
import { shareResult } from "@/lib/share";
import { useT } from "@/lib/i18n/useT";
import { comboKey } from "@/lib/i18n/combo";
import { useAuthStore } from "@/stores/authStore";
import type { SlotIndex } from "@/types/game";
import { queueRound } from "./PendingRound";
import { Board } from "./Board";
import { GameCard } from "./Card";

export function InstantGame({ code }: { code: string | null }) {
  const t = useT();
  const router = useRouter();
  const loggedIn = useAuthStore(s => s.isLoggedIn);
  const [challenge] = useState(() => decodeChallenge(code));
  const [deck, setDeck] = useState(() => challenge?.deck ?? createGameDeck());
  const [moves, setMoves] = useState<SlotIndex[]>([]);
  const [notice, setNotice] = useState("");
  const opened = useRef(false);
  const mode = challenge ? "challenge" : "instant";
  const done = moves.length === deck.length;
  const slots = deck.map((_, i) => ({
    index: i as SlotIndex,
    card: deck[moves.indexOf(i as SlotIndex)] ?? null,
  }));
  const combos = evaluateSlots(slots);
  const score = calculateTotalScore(combos);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (challenge) void logEvent("challenge_open");
    void logEvent("game_start", { mode });
  }, [challenge, mode]);

  function place(index: SlotIndex) {
    if (done || slots[index].card) return;
    if (!moves.length) void logEvent("first_card_placed", { mode });
    if (moves.length === deck.length - 1) {
      markTutorialPrompted();
      const final = slots.map(s => s.index === index ? { ...s, card: deck[moves.length] } : s);
      const points = calculateTotalScore(evaluateSlots(final));
      void logGameComplete(mode, points);
      if (challenge) void logEvent("challenge_complete", { score: points, target: challenge.target });
    }
    setMoves([...moves, index]);
  }

  function restart() {
    void logEvent("game_restart", { mode });
    if (!challenge) setDeck(createGameDeck());
    setMoves([]);
    setNotice("");
    void logEvent("game_start", { mode });
  }

  async function share() {
    const url = new URL("/", window.location.origin);
    url.searchParams.set("challenge", encodeChallenge(deck, moves));
    const outcome = await shareResult(t("quick.invite", { score }), url.href);
    if (outcome === "shared" || outcome === "copied") {
      void logEvent("challenge_share", { mode, method: outcome });
    }
    setNotice(outcome === "copied" || outcome === "failed" ? t("result.toast." + outcome) : "");
  }

  function save() {
    try {
      queueRound(slots);
      void logEvent("score_save_requested", { mode });
      router.push(loggedIn ? "/lobby" : "/login");
    } catch {
      setNotice(t("quick.error"));
    }
  }

  return (
    <section id="play" className="scroll-mt-16 mx-auto max-w-3xl px-3 py-5 grid gap-5 items-center text-center min-[680px]:grid-cols-2 min-[680px]:py-10">
      <div className="flex flex-col items-center gap-3">
        <h2 className="font-bold text-neon-cyan text-sm">
          {challenge ? t("quick.target", { score: challenge.target }) : t("quick.title")}
        </h2>
        {code && !challenge && <p role="alert">{t("quick.invalid")}</p>}
        {done ? (
          <>
            <strong className="text-4xl font-black tabular-nums">{score.toLocaleString()} {t("result.pointSuffix")}</strong>
            {challenge && <p>{t(score === challenge.target ? "quick.draw" : score > challenge.target ? "quick.win" : "quick.loss")}</p>}
            <div className="grid w-full max-w-xs gap-2 text-sm font-bold">
              <button onClick={restart} className="rounded-xl bg-neon-cyan text-void p-3">{t("quick.again")}</button>
              <button onClick={share} className="rounded-xl border border-neon-cyan text-neon-cyan p-3">{t("quick.share")}</button>
              {!challenge && <button onClick={save} className="rounded-xl bg-panel p-3">{t(loggedIn ? "quick.save" : "quick.login")}</button>}
              {challenge && <Link href="/" className="p-2">{t("quick.new")}</Link>}
            </div>
            <span role="status" className="text-sm">{notice}</span>
          </>
        ) : (
          <>
            <GameCard key={moves.length} card={deck[moves.length]} size="md" />
            <p className="text-lg font-bold">{t("quick.place")}</p>
            <p className="text-sm text-haze">{t("quick.hint")}</p>
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-[340px]">
        <div className="flex justify-between mb-3 font-bold tabular-nums">
          <span>{moves.length} / 10</span>
          <span aria-live="polite" className="text-neon-cyan">{score.toLocaleString()} {t("result.pointSuffix")}</span>
        </div>
        <Board slots={slots} isActive={!done} onPlace={place} size="xs" combinations={combos} showHeader={false} showComboLabels={false} />
        <div className="mt-2 text-sm text-haze min-h-6">
          {combos.map(c => t(comboKey(c.type)) + " +" + c.score).join(" · ")}
        </div>
      </div>
    </section>
  );
}
