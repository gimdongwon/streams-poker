// 네이티브는 Firebase, 웹은 GA4. 초기 스크립트 로딩 전 이벤트도 순서대로 보관한다.
// Apple 5.1.1(iv) 참고: IDFA 미사용 1차 분석이라 ATT 동의와 무관하게 허용된다.
// 개인정보 라벨에는 "제품 상호 작용(분석 목적, 사용자와 연결되지 않음)"으로 신고.
import { Capacitor } from "@capacitor/core";

type EventParams = Record<string, string | number>;

const pending: [string, EventParams][] = [];
export function flushWebEvents() {
  for (const [name, params] of pending.splice(0)) void logEvent(name, params);
}

// 이벤트 기록. 실패해도 앱 흐름에 영향을 주지 않는다.
export const logEvent = async (
  name: string,
  params?: EventParams
): Promise<void> => {
  if (typeof window === "undefined") return;
  try {
    if (!Capacitor.isNativePlatform()) {
      const web = window as Window & { gtag?: (...args: unknown[]) => void };
      if (web.gtag) web.gtag("event", name, params ?? {});
      else pending.push([name, params ?? {}]);
      return;
    }
    const { FirebaseAnalytics } = await import("@capacitor-firebase/analytics");
    await FirebaseAnalytics.logEvent({ name, params });
  } catch (e) {
    console.warn("[Analytics] logEvent 실패:", e);
  }
};

// --- 주요 이벤트 헬퍼 (이름 오타 방지용) ---

export const logGameComplete = (mode: "single" | "multi" | "daily" | "instant" | "challenge", score?: number) =>
  logEvent("game_complete", score != null ? { mode, score } : { mode });

export const logRoomCreate = () => logEvent("room_create");
export const logRoomJoin = () => logEvent("room_join");

export const logDailyRewardClaim = () => logEvent("daily_reward_claim");

export const logAdShown = (type: "rewarded" | "interstitial") =>
  logEvent("ad_shown", { type });

export const logLogin = (method: "guest" | "username" | "apple" | "google") =>
  logEvent("login", { method });
