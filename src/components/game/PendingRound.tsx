"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/useT";
import { logEvent } from "@/lib/analytics";
import { claimReferralIfPending } from "@/lib/referral";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";

import type { Slot } from "@/types/game";

const KEY = "tens-pending-round";

export function queueRound(slots: Slot[]) {
  sessionStorage.setItem(KEY, JSON.stringify({
    slots: slots.map(s => s.card),
    expires: Date.now() + 15 * 60_000,
  }));
}

export function PendingRound({ id, nickname }: { id: string; nickname: string }) {
  const t = useT();
  const [message, setMessage] = useState("");
  useEffect(() => {
    async function submit() {
      try {
        const raw = sessionStorage.getItem(KEY);
        if (!raw) return;
        // Consume before awaiting so remounts cannot submit the same board twice.
        sessionStorage.removeItem(KEY);
        const { slots, expires } = JSON.parse(raw);
        if (Date.now() > expires) return;
        const res = await fetchWithTimeout("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: id, nickname, mode: "single", slots }),
        });
        if (!res.ok) throw new Error("Save failed");
        setMessage("quick.saved");
        void logEvent("score_saved", { mode: "instant" });
        void claimReferralIfPending(id);
      } catch {
        setMessage("quick.error");
      }
    }
    void submit();
  }, [id, nickname]);
  if (!message) return null;
  return <button className="fixed top-4 z-[110] bg-panel border border-edge rounded-xl p-3 text-snow" onClick={() => setMessage("")}>{t(message)} ×</button>;
}
