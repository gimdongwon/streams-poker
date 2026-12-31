import type { Namespace } from "./common";

// 루트(/) 마케팅 랜딩 페이지 문자열.
export const landing: Namespace = {
  ko: {
    "quick.account": "로그인",
    "quick.lobby": "로비",
    "quick.title": "카드 10장 · 시간 제한 없음",
    "quick.place": "빈칸을 눌러 카드를 놓아보세요",
    "quick.hint": "같은 숫자를 옆에 놓으면 페어! 놓은 카드는 옮길 수 없어요.",
    "quick.target": "친구 기록 {score}점 · 같은 카드로 도전",
    "quick.draw": "무승부예요",
    "quick.win": "친구 기록을 넘었어요!",
    "quick.loss": "다시 도전해 보세요",
    "quick.again": "한 판 더",
    "quick.share": "친구에게 도전장 보내기",
    "quick.save": "기록 저장",
    "quick.login": "로그인 또는 게스트로 기록 저장",
    "quick.saved": "기록을 저장했어요",
    "quick.error": "기록을 저장하지 못했어요",
    "quick.new": "새 카드로 시작",
    "quick.invalid": "도전 링크가 잘못되어 새 게임을 열었어요.",
    "quick.invite": "🃏 나는 {score}점! 같은 카드 10장으로 이길 수 있어?",
    "landing.hero.title1": "같은 카드,",
    "landing.hero.title2": "다른 전략.",
    "landing.hero.sub":
      "매 라운드 공개되는 카드를 10칸 보드 어디에 놓을지 — 그 선택이 승부를 가릅니다. 포커 족보를 완성해 최고 점수에 도전하세요.",
    "landing.cta.play": "웹에서 바로 플레이",
    "landing.cta.playSub": "설치·회원가입 없이 시작",
    "landing.cta.appstore": "App Store에서 받기",
    "landing.cta.googleplay": "Google Play (심사 중)",
    "landing.cta.googleplayReady": "Google Play에서 받기",

    "landing.features.title": "가볍게 시작해서, 진지하게 겨루기",
    "landing.feat.daily.title": "오늘의 덱",
    "landing.feat.daily.desc":
      "매일 전 세계 모두에게 같은 덱이 주어져요. 하루 한 번, 같은 조건에서 순수하게 전략만으로 겨루고 그날의 랭킹에 오르세요.",
    "landing.feat.multi.title": "실시간 대전",
    "landing.feat.multi.desc":
      "최대 15명이 같은 카드로 동시에 승부해요. 초대 링크 하나면 친구가 바로 방에 들어옵니다. 퀵챗으로 인사도 잊지 말고요.",
    "landing.feat.strategy.title": "배치가 곧 실력",
    "landing.feat.strategy.desc":
      "조합은 인접한 슬롯에서만 성립해요. 지금 좋은 자리와 나중을 위한 자리 — 되돌릴 수 없는 선택이 쌓여 점수가 됩니다.",
    "landing.feat.rank.title": "랭킹, 업적, 보상",
    "landing.feat.rank.desc":
      "티어를 올리고, 15종 업적을 모으고, 매일 출석 보상을 받으세요. 코인은 쌓이기만 하고 절대 잃지 않아요.",

    "landing.how.title": "10라운드, 딱 1분",
    "landing.how.1.title": "카드를 받아요",
    "landing.how.1.desc": "매 라운드 한 장씩, 모두에게 같은 카드가 공개돼요.",
    "landing.how.2.title": "자리를 정해요",
    "landing.how.2.desc": "10초 안에 10칸 중 하나에 배치해요. 배치하면 끝 — 되돌릴 수 없어요.",
    "landing.how.3.title": "족보로 겨뤄요",
    "landing.how.3.desc": "인접한 카드로 완성된 포커 조합이 점수가 됩니다. 최고 총점이 승리!",

    "landing.faq.title": "자주 묻는 질문",
    "landing.faq.1.q": "무료인가요?",
    "landing.faq.1.a": "네, 완전 무료예요. 게임 내 결제가 없고 가벼운 광고로 운영됩니다.",
    "landing.faq.2.q": "회원가입이 필요한가요?",
    "landing.faq.2.a":
      "아니요. 웹이든 앱이든 게스트로 바로 시작할 수 있어요. 실시간 멀티플레이와 랭킹 등록에만 간단한 계정(Apple/Google 로그인 지원)이 필요합니다.",
    "landing.faq.3.q": "어디서 플레이할 수 있나요?",
    "landing.faq.3.a": "웹 브라우저, iPhone(App Store), Android(Google Play)에서 즐길 수 있어요. 계정 하나로 기록이 이어집니다.",
    "landing.faq.4.q": "코인을 잃을 수도 있나요?",
    "landing.faq.4.a":
      "아니요. 참가비나 베팅이 없어요. 순위 보상, 일일 출석, 업적으로 코인이 쌓이기만 합니다.",

    "landing.shots.gameplay": "10칸 보드에 카드를 배치하는 실제 게임 화면",
    "landing.shots.multi": "친구와 실시간 대전 — 초대 링크로 바로 참여",
    "landing.shots.ranking": "랭킹보드 — 누적·오늘의 덱 순위 경쟁",
    "landing.guide.title": "더 높은 점수를 위한 전략",
    "landing.guide.read": "읽어보기",
    "landing.guide.scoring.title": "포커 족보 점수 계산, 이렇게 됩니다",
    "landing.guide.scoring.desc":
      "12종 조합의 점수표부터 인접 슬롯 규칙, 조커 자동 배정과 동점 처리까지 — TENTENS 점수의 모든 것.",
    "landing.guide.strategy.title": "고수들의 카드 배치 전략",
    "landing.guide.strategy.desc":
      "초반 슬롯 설계, 중반 리스크 관리, 막판 조커 활용까지 — 평균 점수를 끌어올리는 실전 배치 요령.",
    "landing.bottom.title": "오늘의 덱, 아직 안 하셨죠?",
    "landing.bottom.sub": "지금 시작하면 1분 뒤엔 첫 판이 끝나 있어요.",
    "landing.footer.privacy": "개인정보처리방침",
  },
  en: {
    "quick.account": "Sign in",
    "quick.lobby": "Lobby",
    "quick.title": "10 cards · No timer",
    "quick.place": "Tap an empty slot to place this card",
    "quick.hint": "Put matching ranks side by side for a pair. Cards stay where you place them.",
    "quick.target": "Beat {score} pts with the same cards",
    "quick.draw": "A tie!",
    "quick.win": "You beat your friend!",
    "quick.loss": "Try again!",
    "quick.again": "Play again",
    "quick.share": "Challenge a friend",
    "quick.save": "Save score",
    "quick.login": "Sign in or save as guest",
    "quick.saved": "Score saved",
    "quick.error": "Could not save your score",
    "quick.new": "Play a new deck",
    "quick.invalid": "Invalid challenge. Starting a new game.",
    "quick.invite": "🃏 I scored {score}! Can you beat me with the same 10 cards?",
    "landing.hero.title1": "Same cards,",
    "landing.hero.title2": "different strategy.",
    "landing.hero.sub":
      "Each round reveals one card — where you place it on the 10-slot board decides everything. Build poker hands, chase the top score.",
    "landing.cta.play": "Play now on the web",
    "landing.cta.playSub": "No install, no sign-up",
    "landing.cta.appstore": "Download on the App Store",
    "landing.cta.googleplay": "Google Play (in review)",
    "landing.cta.googleplayReady": "Get it on Google Play",

    "landing.features.title": "Easy to start, serious to master",
    "landing.feat.daily.title": "Daily Deck",
    "landing.feat.daily.desc":
      "Everyone in the world gets the same deck every day. One attempt, pure strategy, and a fresh daily ranking to climb.",
    "landing.feat.multi.title": "Real-time matches",
    "landing.feat.multi.desc":
      "Up to 15 players battle with identical cards. One invite link brings friends straight into your room — say hi with quick chat.",
    "landing.feat.strategy.title": "Placement is skill",
    "landing.feat.strategy.desc":
      "Hands only count on adjacent slots. Every irreversible placement is a bet on now versus later.",
    "landing.feat.rank.title": "Rankings and achievements",
    "landing.feat.rank.desc":
      "Climb tiers, collect 15 achievements, claim daily streak rewards. Coins only ever go up — you can't lose them.",

    "landing.how.title": "10 rounds, about a minute",
    "landing.how.1.title": "Get a card",
    "landing.how.1.desc": "One card per round, identical for every player.",
    "landing.how.2.title": "Pick a slot",
    "landing.how.2.desc": "Place it within 10 seconds. No take-backs.",
    "landing.how.3.title": "Score with hands",
    "landing.how.3.desc": "Adjacent cards form poker hands. Highest total wins!",

    "landing.faq.title": "Frequently asked questions",
    "landing.faq.1.q": "Is it free?",
    "landing.faq.1.a": "Yes, completely free. No in-app purchases — supported by light ads.",
    "landing.faq.2.q": "Do I need an account?",
    "landing.faq.2.a":
      "No. Start instantly as a guest on web or app. A simple account (Apple/Google sign-in) is only needed for multiplayer and rankings.",
    "landing.faq.3.q": "Where can I play?",
    "landing.faq.3.a": "Web browser, iPhone (App Store), and Android (Google Play). One account carries your progress everywhere.",
    "landing.faq.4.q": "Can I lose coins?",
    "landing.faq.4.a":
      "No. There are no entry fees or betting. Coins only accumulate — from rank rewards, daily streaks, and achievements.",

    "landing.shots.gameplay": "Actual gameplay — placing cards on the 10-slot board",
    "landing.shots.multi": "Real-time matches — friends join with one invite link",
    "landing.shots.ranking": "Ranking board — all-time and Daily Deck competition",
    "landing.guide.title": "Strategy for higher scores",
    "landing.guide.read": "Read",
    "landing.guide.scoring.title": "How poker hand scoring works",
    "landing.guide.scoring.desc":
      "The 12-hand score table, adjacency rule, joker auto-assignment and tiebreakers — everything about TENTENS scoring.",
    "landing.guide.strategy.title": "Card placement strategy",
    "landing.guide.strategy.desc":
      "Early slot planning, mid-game risk control, and late-game joker play — practical tips to raise your average.",
    "landing.bottom.title": "Today's deck is waiting.",
    "landing.bottom.sub": "Start now — your first game will be done in a minute.",
    "landing.footer.privacy": "Privacy Policy",
  },
};
