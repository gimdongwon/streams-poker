"use client";

import { PendingRound } from "@/components/game/PendingRound";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useRoomStore } from "@/stores/roomStore";
import { useAuthStore } from "@/stores/authStore";
import { useGameStore } from "@/stores/gameStore";
import { Leaderboard } from "@/components/game/Leaderboard";
import { HandRankingsModal } from "@/components/game/HandRankingsModal";
import { Logo } from "@/components/common/Logo";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import { TierBadge } from "@/components/common/TierBadge";
import { TierProgress } from "@/components/common/TierProgress";
import { TierUpModal } from "@/components/common/TierUpModal";
import { NoticeModal } from "@/components/common/NoticeModal";
import { getTier, TIERS, type Tier } from "@/lib/tier";
import { isTutorialDone, wasTutorialPrompted, markTutorialPrompted } from "@/lib/tutorial";
import { DailyRewardButton } from "@/components/common/DailyRewardButton";
import { Spinner } from "@/components/common/Spinner";
import { registerPushForUser } from "@/lib/native";
// import { showRewardedAd } from "@/lib/ads"; // 임시 광고 테스트 버튼용 (아래 주석 참고)
import { useT } from "@/lib/i18n/useT";
import { FullScreenLoading } from "@/components/common/FullScreenLoading";
import type { UserRankInfo } from "@/types/leaderboard";
import type { FriendRequest } from "@/lib/friends";

type Mode = "select" | "play" | "multi_create" | "multi_browse";

const LobbyPage = () => {
  const t = useT();
  const router = useRouter();
  const { setNickname, createRoom, quickMatchStart, initSocketListeners, roomCode: storeRoomCode, status: roomStatus, isConnected, resetRoom, requestRoomList, roomList, isCreatingRoom, isLoadingRoomList } = useRoomStore();
  const { user, isLoggedIn, hasHydrated } = useAuthStore();

  const [mode, setMode] = useState<Mode>("select");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState<"today" | "all" | "daily">("today");
  const [showHands, setShowHands] = useState(false);
  const [showNotice, setShowNotice] = useState(false);
  const [showTutorialPrompt, setShowTutorialPrompt] = useState(false);

  // 첫 방문이면 튜토리얼 제안 (1회만, 언제나 건너뛰기 가능)
  useEffect(() => {
    if (isTutorialDone() || wasTutorialPrompted()) return;
    const timer = setTimeout(() => setShowTutorialPrompt(true), 600);
    return () => clearTimeout(timer);
  }, []);
  const [tierUp, setTierUp] = useState<Tier | null>(null);
  const [rankInfo, setRankInfo] = useState<UserRankInfo | null>(null);
  const [rankLoading, setRankLoading] = useState(true);
  const [incomingCount, setIncomingCount] = useState(0);
  const [dailyStatus, setDailyStatus] = useState<{
    played: boolean;
    submitted: boolean;
    score: number | null;
    rank: number | null;
  } | null>(null);

  // 오늘의 덱 도전 상태 (버튼 표시용). 실패 시 무시 — 버튼은 기본 상태로 동작.
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchWithTimeout(`/api/daily/leaderboard?userId=${user.id}`);
        if (!res.ok) return;
        const data: { my: { played: boolean; submitted: boolean; score: number | null; rank: number | null } | null } =
          await res.json();
        if (!cancelled && data.my) setDailyStatus(data.my);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // 멀티 진입: 게스트도 바로 입장 (게스트 중심 모델 — 계정은 백업 옵션일 뿐).
  const enterMultiplayer = () => {
    setError("");
    setMode("multi_create");
  };

  // 로비 진입 시 진행 중이던 게임 상태를 정리한다.
  // (뒤로가기 등으로 handleBackToLobby 를 거치지 않고 로비에 온 경우,
  //  전역 게임 타이머가 계속 tick 하며 카운트다운 사운드가 나던 문제 방지)
  useEffect(() => {
    useGameStore.getState().resetGame();
  }, []);

  useEffect(() => {
    document.body.style.overflow = showLeaderboard ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showLeaderboard]);

  // 받은 친구 요청 수 (배지용). 실패 시 무시.
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const fetchCount = async () => {
      try {
        const res = await fetchWithTimeout(
          `/api/friends/requests?userId=${user.id}`
        );
        if (!res.ok) return;
        const data: FriendRequest[] = await res.json();
        if (!cancelled) setIncomingCount(Array.isArray(data) ? data.length : 0);
      } catch {
        // 친구 요청 수 조회 실패 시 무시
      }
    };
    fetchCount();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // 입구 로그인 벽 없음: 세션은 랜딩(/)의 "임시로 시작하기" 버튼이 게스트로 확보한다.
  // 익명 우선 전략 — 멀티 입구에서만 정식 계정을 요구한다.

  useEffect(() => {
    if (user?.nickname) {
      setNickname(user.nickname);
    }
  }, [user, setNickname]);

  // 네이티브 앱에서 푸시 알림 등록 (친구 요청 알림용). 브라우저에서는 no-op.
  useEffect(() => {
    if (user?.id) registerPushForUser(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const fetchRank = async () => {
      if (!cancelled) setRankLoading(true);
      try {
        const res = await fetchWithTimeout(`/api/leaderboard/rank?userId=${user.id}`);
        if (!res.ok) return;
        const data: UserRankInfo = await res.json();
        if (!cancelled) setRankInfo(data);

        // 티어 승급 감지 → 축하 레이어. 첫 방문(기록 없음)은 저장만 하고 팝업 생략.
        if (!cancelled && user?.id) {
          try {
            const tier = getTier(data.totalScore ?? 0);
            const key = `tens-tier-${user.id}`;
            const prevKey = window.localStorage.getItem(key);
            const idx = (k: string | null) => TIERS.findIndex((x) => x.key === k);
            if (prevKey == null) {
              window.localStorage.setItem(key, tier.key);
            } else if (idx(tier.key) > idx(prevKey)) {
              window.localStorage.setItem(key, tier.key);
              setTierUp(tier);
            }
          } catch {
            // ignore
          }
        }
      } catch {
        // 랭킹 정보 조회 실패 시 무시
      } finally {
        if (!cancelled) setRankLoading(false);
      }
    };
    fetchRank();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (storeRoomCode && roomStatus === "waiting" && isConnected) {
      router.push(`/room/${storeRoomCode}`);
    } else if (storeRoomCode && !isConnected) {
      resetRoom();
    }
  }, [storeRoomCode, roomStatus, isConnected, router, resetRoom]);

  const handleSinglePlay = () => {
    router.push("/game/single");
  };

  const handleDailyPlay = () => {
    // 이미 오늘 도전을 마쳤으면 → 오늘의 랭킹보드를 보여준다.
    if (dailyStatus?.submitted) {
      setLeaderboardTab("daily");
      setShowLeaderboard(true);
      return;
    }
    router.push("/game/daily");
  };

  const handleCreateRoom = () => {
    if (isCreatingRoom) return;
    const nickname = user?.nickname ?? "Player";
    initSocketListeners();
    // 소켓 연결 + 방 생성 + 로딩 플래그는 store.createRoom 이 처리한다.
    createRoom(nickname);
  };

  const handleQuickMatch = () => {
    if (isCreatingRoom) return;
    const nickname = user?.nickname ?? "Player";
    initSocketListeners();
    quickMatchStart(nickname);
  };

  const handleJoinRoom = () => {
    if (!joinCode.trim()) {
      setError(t("lobby.join.error.empty"));
      return;
    }
    router.push(`/room/${joinCode.trim().toUpperCase()}`);
  };

  const handleBrowseRooms = () => {
    setMode("multi_browse");
    setError("");
    requestRoomList();
  };

  const handleBack = () => {
    setError("");
    if (mode === "multi_browse") {
      setMode("multi_create");
      setJoinCode("");
    } else if (mode === "multi_create") {
      setMode("play");
    } else {
      setMode("select");
    }
  };

  if (!hasHydrated || !isLoggedIn || !user) return <FullScreenLoading />;

  return (
    <div className="min-h-[100dvh] bg-void flex flex-col items-center p-3 pb-16 overflow-auto safe-pad-x">
      <PendingRound id={user.id} nickname={user.nickname} />
      {/* 공지사항 (조건 충족 시 자동 노출 — 하루 보지 않기/세션 닫기 반영) */}
      <NoticeModal auto />

      {/* 공지사항 (좌측 버튼으로 수동 열기) */}
      <NoticeModal open={showNotice} onClose={() => setShowNotice(false)} />

      {/* 족보 (좌측 버튼으로 열기) */}
      <AnimatePresence>
        {showHands && <HandRankingsModal onClose={() => setShowHands(false)} />}
      </AnimatePresence>

      {/* 첫 방문 튜토리얼 제안 */}
      <AnimatePresence>
        {showTutorialPrompt && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center px-8 bg-void/70 safe-pad"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={t("tutorial.prompt.title")}
          >
            <motion.div
              className="w-full max-w-sm bg-panel border border-edge rounded-2xl shadow-2xl p-6 text-center"
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
            >
              <span className="text-4xl block mb-3">🎓</span>
              <h2 className="text-snow text-base font-extrabold mb-1.5">
                {t("tutorial.prompt.title")}
              </h2>
              <p className="text-haze text-xs leading-relaxed mb-5">
                {t("tutorial.prompt.body")}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    markTutorialPrompted();
                    setShowTutorialPrompt(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-edge text-haze hover:text-snow hover:bg-edge text-xs font-medium transition"
                >
                  {t("tutorial.prompt.skip")}
                </button>
                <button
                  onClick={() => {
                    markTutorialPrompted();
                    router.push("/tutorial");
                  }}
                  style={{ background: "linear-gradient(135deg, #2de2e6, #ff2e97)" }}
                  className="flex-1 py-2.5 rounded-xl text-void text-xs font-extrabold transition active:scale-95"
                >
                  {t("tutorial.prompt.start")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 티어 승급 축하 */}
      <TierUpModal tier={tierUp} onClose={() => setTierUp(null)} />

      {/* 리더보드 모달 */}
      <AnimatePresence>
        {showLeaderboard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-8 py-6 overflow-y-auto overscroll-contain safe-pad"
          >
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setShowLeaderboard(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setShowLeaderboard(false);
              }}
              role="button"
              tabIndex={0}
              aria-label={t("lobby.leaderboard.close")}
            />
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative z-10 w-full max-w-md my-auto max-h-[85dvh] overflow-y-auto"
            >
              <Leaderboard
                key={leaderboardTab}
                initialTab={leaderboardTab}
                highlightNickname={user.nickname}
                highlightUserId={user.id}
              />
              <button
                onClick={() => setShowLeaderboard(false)}
                className="w-full mt-2 py-2 text-haze hover:text-snow text-xs font-medium rounded-xl transition-colors bg-panel border border-edge hover:bg-edge"
                aria-label={t("lobby.modal.close")}
                tabIndex={0}
              >
                {t("lobby.modal.close")}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 상단 헤더: 로고 + 내 랭킹/점수 + 유저 정보 */}
      <div className="w-full max-w-4xl mb-4 landscape:mb-2 [@media(max-height:430px)]:mb-1 flex items-center gap-2 min-w-0">
        {/* 좌측: 로고 */}
        <div className="flex-1 flex justify-start min-w-0">
          <Logo size="sm" />
        </div>

        {/* 가운데: 내 랭킹 & 점수 */}
        {!rankInfo && rankLoading && (
          <div
            className="flex items-center gap-3 bg-panel/60 rounded-2xl border border-edge px-4 py-2 shrink-0 animate-pulse"
            aria-label={t("lobby.rank.loading")}
          >
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-2 w-6 rounded bg-edge" />
              <div className="h-5 w-12 rounded-full bg-edge" />
            </div>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-px h-7 bg-edge" />
                <div className="flex flex-col items-center gap-1.5">
                  <div className="h-2 w-8 rounded bg-edge" />
                  <div className="h-3.5 w-8 rounded bg-edge" />
                </div>
              </div>
            ))}
          </div>
        )}

        {rankInfo && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-panel/60 rounded-2xl border border-edge px-4 py-2 [@media(max-height:430px)]:py-1 shrink-0"
          >
            <button
              onClick={() => router.push("/me")}
              className="flex flex-col items-center gap-1 hover:opacity-80 active:scale-95 transition"
              aria-label={t("lobby.account.myPage")}
            >
              <p className="text-haze text-[9px] tracking-[2px] uppercase font-medium">
                {t("lobby.rank.tier")}
              </p>
              <TierBadge totalScore={rankInfo.totalScore} size="md" />
              <TierProgress
                totalScore={rankInfo.totalScore}
                bare
                className="w-14 mt-0.5 [@media(max-height:430px)]:hidden"
              />
            </button>
            <div className="w-px h-7 bg-edge" />
            {/* 내 랭킹 → 랭킹보드 열기 (로비 하단 랭킹보드 버튼 제거에 따른 진입점) */}
            <button
              onClick={() => {
                setLeaderboardTab("today");
                setShowLeaderboard(true);
              }}
              className="text-center hover:opacity-80 active:scale-95 transition"
              aria-label={t("lobby.leaderboard.view")}
            >
              <p className="text-haze text-[9px] tracking-[2px] uppercase font-medium">
                {t("lobby.rank.myRank")}
              </p>
              <p className="text-snow font-bold text-base leading-tight">
                {rankInfo.rank != null ? `#${rankInfo.rank}` : "-"}
              </p>
            </button>
            <div className="w-px h-7 bg-edge" />
            <div className="text-center">
              <p className="text-haze text-[9px] tracking-[2px] uppercase font-medium">
                {t("lobby.rank.totalScore")}
              </p>
              <p className="text-neon-cyan font-bold text-base leading-tight">
                {rankInfo.totalScore.toLocaleString()}
              </p>
            </div>
            <div className="w-px h-7 bg-edge" />
            <div className="text-center">
              <p className="text-haze text-[9px] tracking-[2px] uppercase font-medium">
                {t("lobby.rank.gamesPlayed")}
              </p>
              <p className="text-snow font-bold text-base leading-tight">
                {rankInfo.gamesPlayed}
              </p>
            </div>
            <div className="w-px h-7 bg-edge" />
            <div className="text-center">
              <p className="text-haze text-[9px] tracking-[2px] uppercase font-medium">
                {t("coins.label")}
              </p>
              <p className="text-yellow-400 font-bold text-base leading-tight whitespace-nowrap">
                🪙 {(user.coins ?? 0).toLocaleString()}
              </p>
            </div>
          </motion.div>
        )}

        {/* 우측: 마이페이지 진입 (아바타) */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 flex items-center justify-end min-w-0"
        >
          <button
            onClick={() => router.push("/me")}
            className="relative flex items-center gap-2 bg-panel/60 rounded-xl border border-edge px-3 py-2 hover:bg-edge transition-colors min-w-0 max-w-[45vw]"
            aria-label={t("lobby.account.myPage")}
            tabIndex={0}
          >
            <div
              style={{ background: "linear-gradient(135deg, #2de2e6, #ff2e97)" }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-void font-bold text-xs shrink-0"
            >
              {user.nickname[0]}
            </div>
            <div className="min-w-0 text-left">
              <p className="text-snow font-medium text-xs truncate">{user.nickname}</p>
              <p className="text-neon-cyan/80 text-[10px] truncate">{t("lobby.account.myPage")}</p>
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="text-haze shrink-0 ml-0.5"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            {incomingCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-neon-magenta text-void text-[10px] font-bold">
                {incomingCount}
              </span>
            )}
          </button>
        </motion.div>
      </div>

      {/* 가운데 영역: 에러 + 메인 콘텐츠 (상단 정렬 — 위 여백 제거, 하단 고정 아이콘과 겹침 방지) */}
      <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center">
      {/* 에러 메시지 */}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-red-400 text-xs mb-3"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {/* 메인 콘텐츠: 좌(게임규칙/랭킹보드) + 우(오늘의 덱/플레이하기) */}
      <div className="flex flex-col landscape:flex-row gap-5 landscape:gap-6 w-full max-w-4xl landscape:items-stretch items-center justify-center landscape:flex-1 landscape:min-h-0 landscape:max-h-[360px]">
        {/* 좌측: 규칙 + 랭킹보드 (모드 선택 화면에서만 노출 → 하위 화면 진입 시 스크롤 감소) */}
        {mode === "select" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="landscape:flex-1 landscape:min-w-0 w-full max-w-md landscape:max-w-none order-2 landscape:order-1 landscape:flex landscape:flex-col landscape:justify-start landscape:overflow-y-auto"
        >
          <div className="bg-panel/40 rounded-2xl p-4 [@media(max-height:430px)]:p-2.5 border border-edge mb-3 [@media(max-height:430px)]:mb-2">
            <h3 className="text-haze text-xs tracking-[2px] uppercase font-bold mb-2.5 [@media(max-height:430px)]:mb-1.5">{t("lobby.rules.title")}</h3>
            <ul className="text-haze text-xs space-y-1.5 [@media(max-height:430px)]:space-y-1">
              <li>{t("lobby.rules.item1")}</li>
              <li>{t("lobby.rules.item2")}</li>
              <li>{t("lobby.rules.item3")}</li>
              <li>{t("lobby.rules.item4")}</li>
              <li>{t("lobby.rules.item5")}</li>
            </ul>
            <button
              onClick={() => router.push("/tutorial")}
              className="mt-2.5 text-neon-cyan hover:text-neon-cyan/80 text-xs font-medium transition-colors"
              aria-label={t("tutorial.replay")}
            >
              {t("tutorial.replay")}
            </button>
          </div>

          <button
            onClick={() => {
              setLeaderboardTab("today");
              setShowLeaderboard(true);
            }}
            className="w-full py-3 [@media(max-height:430px)]:py-2 px-3 bg-panel hover:bg-edge text-snow text-sm font-medium rounded-2xl transition-all border border-edge active:scale-95"
            aria-label={t("lobby.leaderboard.view")}
            tabIndex={0}
          >
            <div className="flex items-center justify-center gap-2">
              <span>🏆</span>
              <span>{t("lobby.leaderboard.view")}</span>
            </div>
          </button>

          {/* 공지사항 / 족보 / 개인정보처리방침 (랭킹보드 버튼과 동일 스타일, 한 줄 3분할) */}
          <div className="grid grid-cols-3 gap-2 mt-3 [@media(max-height:430px)]:mt-2">
            <button
              onClick={() => setShowNotice(true)}
              className="py-3 [@media(max-height:430px)]:py-2 px-2 bg-panel hover:bg-edge text-snow text-xs font-medium rounded-2xl transition-all border border-edge active:scale-95"
              aria-label={t("notice.title")}
              tabIndex={0}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span>📢</span>
                <span className="truncate">{t("notice.title")}</span>
              </div>
            </button>
            <button
              onClick={() => setShowHands(true)}
              className="py-3 [@media(max-height:430px)]:py-2 px-2 bg-panel hover:bg-edge text-snow text-xs font-medium rounded-2xl transition-all border border-edge active:scale-95"
              aria-label={t("hands.button")}
              tabIndex={0}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span>🃏</span>
                <span className="truncate">{t("hands.title")}</span>
              </div>
            </button>
            <button
              onClick={() => router.push("/privacy")}
              className="py-3 [@media(max-height:430px)]:py-2 px-2 bg-panel hover:bg-edge text-snow text-xs font-medium rounded-2xl transition-all border border-edge active:scale-95"
              aria-label={t("hands.privacy")}
              tabIndex={0}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span>🛡️</span>
                <span className="truncate">{t("lobby.privacy.short")}</span>
              </div>
            </button>
          </div>
        </motion.div>
        )}

        {/* 우측: 모드 선택 버튼 */}
        <div
          className={`order-1 landscape:order-2 flex flex-col ${
            mode === "select"
              ? "w-full max-w-md landscape:w-80 landscape:shrink-0"
              : "w-full max-w-2xl landscape:min-h-0"
          }`}
        >
          {mode !== "select" && (
            <button
              onClick={handleBack}
              className="mb-3 inline-flex items-center gap-1 text-haze hover:text-snow text-sm transition-colors"
              aria-label={t("lobby.common.back")}
            >
              {t("lobby.common.back")}
            </button>
          )}
          <AnimatePresence mode="wait">
            {mode === "select" && (
              <motion.div
                key="select"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="flex flex-col gap-4 landscape:flex-1"
              >
                {/* 오늘의 덱 — 미도전이면 도전, 완료면 오늘의 랭킹보드 열기 */}
                <button
                  onClick={handleDailyPlay}
                  style={
                    dailyStatus && !dailyStatus.played
                      ? { background: "linear-gradient(135deg, #2de2e6, #ff2e97)" }
                      : undefined
                  }
                  className={`w-full py-4 px-5 font-bold rounded-2xl transition-all active:scale-95 landscape:flex-1 landscape:flex landscape:flex-col landscape:justify-center ${
                    dailyStatus && !dailyStatus.played
                      ? "text-void hover:scale-[1.02]"
                      : "bg-panel border border-yellow-400/50 text-snow hover:bg-edge"
                  }`}
                  aria-label={t("daily.aria")}
                >
                  <div className="flex items-center justify-start gap-2.5">
                    <span className="text-xl w-10 text-center shrink-0">🃏</span>
                    <div className="text-left">
                      <div className={`text-base ${dailyStatus && !dailyStatus.played ? "" : "text-yellow-400"}`}>
                        {t("daily.title")}
                      </div>
                      <div className={`text-xs font-normal ${dailyStatus && !dailyStatus.played ? "opacity-80" : "text-haze"}`}>
                        {dailyStatus?.submitted
                          ? t("daily.done", {
                              score: dailyStatus.score ?? 0,
                              rank: dailyStatus.rank ?? "-",
                            })
                          : t("daily.desc")}
                      </div>
                    </div>
                  </div>
                </button>

                {/* 플레이하기 — 싱글/멀티 선택 화면으로 */}
                <button
                  onClick={() => {
                    setError("");
                    setMode("play");
                  }}
                  className="w-full py-4 px-5 bg-panel border border-neon-cyan/60 text-snow font-bold rounded-2xl transition-all active:scale-95 hover:bg-neon-cyan/10 landscape:flex-1 landscape:flex landscape:flex-col landscape:justify-center"
                  aria-label={t("lobby.play.aria")}
                >
                  <div className="flex items-center justify-start gap-2.5">
                    <span className="text-xl text-neon-cyan w-10 text-center shrink-0">🎮</span>
                    <div className="text-left">
                      <div className="text-base text-neon-cyan">{t("lobby.section.play")}</div>
                      <div className="text-xs font-normal text-haze">
                        {t("lobby.play.desc")}
                      </div>
                    </div>
                  </div>
                </button>
              </motion.div>
            )}

            {mode === "play" && (
              <motion.div
                key="play"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="flex flex-col justify-center flex-1 min-h-0 w-full"
              >
                {/* 플레이하기: 싱글/멀티 정사각형 버튼 가운데 배치 */}
                <div className="grid grid-cols-2 gap-4 w-full max-w-lg mx-auto">
                  <button
                    onClick={handleSinglePlay}
                    className="aspect-square [@media(max-height:430px)]:aspect-auto [@media(max-height:430px)]:py-4 bg-panel border border-neon-cyan/60 text-snow font-bold rounded-2xl transition-all active:scale-95 hover:bg-neon-cyan/10 flex flex-col items-center justify-center gap-2.5 [@media(max-height:430px)]:gap-1 px-3"
                    aria-label={t("lobby.mode.single.aria")}
                  >
                    <span className="text-5xl [@media(max-height:430px)]:text-2xl">🎮</span>
                    <span className="text-lg text-neon-cyan">{t("lobby.mode.single.title")}</span>
                    <span className="text-xs font-normal text-haze text-center leading-tight">
                      {t("lobby.mode.single.desc")}
                    </span>
                  </button>
                  <button
                    onClick={enterMultiplayer}
                    className="aspect-square [@media(max-height:430px)]:aspect-auto [@media(max-height:430px)]:py-4 bg-panel border border-neon-magenta/60 text-snow font-bold rounded-2xl transition-all active:scale-95 hover:bg-neon-magenta/10 flex flex-col items-center justify-center gap-2.5 [@media(max-height:430px)]:gap-1 px-3"
                    aria-label={t("lobby.mode.multi.aria")}
                  >
                    <span className="text-5xl [@media(max-height:430px)]:text-2xl">👥</span>
                    <span className="text-lg text-neon-magenta">{t("lobby.mode.multi.title")}</span>
                    <span className="text-xs font-normal text-haze text-center leading-tight">
                      {t("lobby.mode.multi.desc")}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "multi_create" && (
              <motion.div
                key="multi"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="flex flex-col justify-center flex-1 min-h-0 w-full"
              >
                {/* 멀티: 정사각형 버튼 3개 가운데 배치 (코드 입력은 방 찾기 화면에 통합) */}
                <div className="grid grid-cols-3 gap-4 w-full max-w-xl landscape:max-w-3xl mx-auto">
                  {/* 바로 대전 (퀵매치) — 사람이 없으면 봇으로 채워 자동 시작 */}
                  <button
                    onClick={handleQuickMatch}
                    disabled={isCreatingRoom}
                    style={{ background: "linear-gradient(135deg, #ff2e97, #2de2e6)" }}
                    className="aspect-square [@media(max-height:430px)]:aspect-auto [@media(max-height:430px)]:py-4 text-void font-bold rounded-2xl transition-all active:scale-95 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex flex-col items-center justify-center gap-2 [@media(max-height:430px)]:gap-1 px-2"
                    aria-label={t("lobby.quick.aria")}
                  >
                    <span className="text-4xl [@media(max-height:430px)]:text-2xl flex items-center justify-center">
                      {isCreatingRoom ? <Spinner size="md" colorClassName="border-void" /> : "⚡"}
                    </span>
                    <span className="text-lg">{t("lobby.quick.title")}</span>
                    <span className="text-[11px] font-normal opacity-80 text-center leading-tight">
                      {t("lobby.quick.desc")}
                    </span>
                  </button>

                  <button
                    onClick={handleCreateRoom}
                    disabled={isCreatingRoom}
                    style={{ background: "linear-gradient(135deg, #2de2e6, #ff2e97)" }}
                    className="aspect-square [@media(max-height:430px)]:aspect-auto [@media(max-height:430px)]:py-4 text-void font-bold rounded-2xl transition-all active:scale-95 hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 flex flex-col items-center justify-center gap-2 [@media(max-height:430px)]:gap-1 px-2"
                    aria-label={t("lobby.create.aria")}
                  >
                    <span className="text-4xl [@media(max-height:430px)]:text-2xl flex items-center justify-center">
                      {isCreatingRoom ? <Spinner size="md" colorClassName="border-void" /> : "🏠"}
                    </span>
                    <span className="text-lg">
                      {isCreatingRoom ? t("lobby.create.creating") : t("lobby.create.title")}
                    </span>
                    <span className="text-[11px] font-normal opacity-80 text-center leading-tight">
                      {t("lobby.create.desc")}
                    </span>
                  </button>

                  <button
                    onClick={handleBrowseRooms}
                    className="aspect-square [@media(max-height:430px)]:aspect-auto [@media(max-height:430px)]:py-4 bg-panel border border-neon-cyan/60 text-snow font-bold rounded-2xl transition-all active:scale-95 hover:bg-neon-cyan/10 flex flex-col items-center justify-center gap-2 [@media(max-height:430px)]:gap-1 px-2"
                    aria-label={t("lobby.browse.aria")}
                  >
                    <span className="text-4xl [@media(max-height:430px)]:text-2xl">🔍</span>
                    <span className="text-lg text-neon-cyan">{t("lobby.browse.title")}</span>
                    <span className="text-[11px] font-normal text-haze text-center leading-tight">
                      {t("lobby.browse.desc")}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "multi_browse" && (
              <motion.div
                key="browse"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="flex flex-col gap-3"
              >
                {/* 코드로 참여 (기존 '방 참여하기' 통합 — 텍스트로 코드만 받은 경우의 진입로) */}
                <div className="flex gap-2">
                  <input
                    id="room-code"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleJoinRoom();
                    }}
                    placeholder={t("lobby.join.placeholder")}
                    maxLength={6}
                    aria-label={t("lobby.join.label")}
                    className="flex-1 min-w-0 px-3 py-2.5 bg-void border border-edge rounded-xl text-snow text-center text-base font-mono tracking-[0.25em] placeholder-haze/60 focus:outline-none focus:border-neon-cyan transition-colors uppercase"
                  />
                  <button
                    onClick={handleJoinRoom}
                    disabled={joinCode.length < 6}
                    style={{ background: "linear-gradient(135deg, #2de2e6, #ff2e97)" }}
                    className="shrink-0 py-2.5 px-4 text-void text-sm font-bold rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label={t("lobby.join.submitAria")}
                  >
                    {t("lobby.join.submit")}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-haze text-[10px] tracking-[2px] uppercase font-medium">
                    {t("lobby.browse.openRooms")}
                  </span>
                  <button
                    onClick={() => requestRoomList()}
                    className="text-haze hover:text-neon-cyan text-xs transition-colors px-2 py-1 rounded-lg active:scale-95"
                    aria-label={t("lobby.browse.refreshAria")}
                  >
                    {t("lobby.browse.refresh")}
                  </button>
                </div>

                <div className="flex flex-col gap-2 max-h-[50vh] landscape:max-h-[44vh] overflow-y-auto">
                  {isLoadingRoomList && roomList.length === 0 ? (
                    <div className="bg-panel/40 border border-edge rounded-xl py-10 flex items-center justify-center gap-2 text-haze text-sm">
                      <Spinner size="sm" />
                      {t("lobby.browse.loading")}
                    </div>
                  ) : roomList.length === 0 ? (
                    <div className="bg-panel/40 border border-edge rounded-xl py-10 text-center text-haze text-sm">
                      {t("lobby.browse.empty")}
                    </div>
                  ) : (
                    roomList.map((room) => (
                      <button
                        key={room.code}
                        onClick={() => router.push(`/room/${room.code}`)}
                        className="w-full bg-panel border border-edge rounded-xl px-4 py-3 transition-all active:scale-95 hover:bg-edge hover:border-neon-cyan/60 text-left"
                        aria-label={t("lobby.browse.roomJoinAria", { host: room.hostNickname })}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-snow font-medium text-sm truncate">
                              {t("lobby.browse.roomTitle", { host: room.hostNickname })}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-haze text-[10px] font-mono tracking-wider truncate">
                                {room.code}
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="text-neon-cyan font-bold text-sm">
                              {room.playerCount}
                            </span>
                            <span className="text-haze text-xs">/{room.maxPlayers}</span>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
      </div>

      {/* 우측 하단 고정: 일일 보상 받기 (추후 AdMob 리워드 광고 연결) */}
      <div
        className="fixed z-40 flex items-center gap-2"
        style={{
          bottom: "max(1rem, env(safe-area-inset-bottom))",
          right: "max(1rem, env(safe-area-inset-right))",
        }}
      >
        {/* 임시: AdMob 리워드 광고 테스트 버튼 (필요 시 위 import와 함께 주석 해제)
        <button
          onClick={async () => {
            const outcome = await showRewardedAd({ test: true });
            window.alert(`광고 결과: ${outcome}`);
          }}
          className="py-2.5 px-4 rounded-2xl text-xs font-extrabold bg-panel border border-edge text-snow active:scale-95 transition-all shadow-lg shadow-black/40"
        >
          🎬 광고 테스트
        </button>
        */}
        {/* 일일 보상은 정식 계정만 (게스트 어뷰징 방지) */}
        {!user.is_guest && <DailyRewardButton />}
      </div>
    </div>
  );
};

export default LobbyPage;
