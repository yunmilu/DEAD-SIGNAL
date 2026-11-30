const SAVE_KEY = "dead_signal_hard_v1";

/* 내부 설정 진범: "seodoyun" (서도윤 — 시립 분석실·중계 서버 권한 보유자, 약물 유통 경로 설계자)
   단, 게임 화면/심문/추리에서는 플레이어가 직접 단서와 진술 모순을 대조해 찾아내야 함 */
const SECRET_CASE_CONFIG = {
  trueCulpritId: "seodoyun",
  drugMechanism: "변형 신경계 약물(갈증 증폭 + 물공포증 유발)",
  relayHub: "해담만 창고 7번 중계 노드 & 분석실 계정 로그",
  decisiveClueId: "c9"
};

const AudioSys = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  function beep(freq, dur, type = "sine", gainVal = 0.04) {
    ensure();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function sfx(name) {
    if (name === "click") beep(640, 0.06, "square", 0.025);
    else if (name === "collect") {
      beep(523.25, 0.1, "sine", 0.045);
      setTimeout(() => beep(783.99, 0.18, "sine", 0.045), 80);
    } else if (name === "wrong") {
      beep(165, 0.28, "sawtooth", 0.045);
    } else if (name === "success") {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        setTimeout(() => beep(f, 0.25, "triangle", 0.045), i * 85);
      });
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return {
    sfx,
    toggleMute,
    get muted() {
      return muted;
    }
  };
})();

const PROLOGUE_LINES = [
  { who: "시스템", text: "03:17 AM · 해담시 경찰청 강력반 긴급 수신. 폐모텔 2층 라이브 신호 두절.", type: "sys" },
  { who: "신고자", text: "바닥에 사람이 쓰러져 있어요... 숨을 안 쉬는 것 같습니다.", type: "chat" },
  { who: "한태린", text: "오빠(한태건 경감)가 위장 수사로 들어가던 곳이 폐모텔이었어. 먼저 가야 해.", type: "tarin" },
  { who: "시스템", text: "현장 확인: 한태건 경감 사망. 6개월간 이어진 물가 연쇄 탈수사와 연결 의심.", type: "sys" },
  { who: "한태린", text: "누군가 사건을 탈수사로 덮고, 신호까지 조작했어. 겉모습만 보고 속지 말자.", type: "tarin" }
];

/* 구역 4곳: 단서를 모을수록 다음 구역이 열리지만,
   다른 구역에 있는 핵심 단서와 교란 단서를 함께 조합해야 진실이 드러남 */
const LOCATIONS = [
  {
    id: "dock",
    name: "해담만 부두",
    icon: "⚓",
    x: 20,
    y: 68,
    unlocked: true,
    desc: "연쇄 탈수 사망자가 발견된 해담만 일대. 물가 바로 앞인데도 체내 수분이 극도로 고갈되어 있다."
  },
  {
    id: "motel",
    name: "외곽 폐모텔",
    icon: "🏚️",
    x: 46,
    y: 32,
    unlocked: false,
    desc: "한태건 경감이 마지막으로 접속했던 폐모텔 2층. 스트림 녹화 파일과 출입 흔적이 남아 있다."
  },
  {
    id: "lab",
    name: "시립 분석실",
    icon: "🔬",
    x: 72,
    y: 44,
    unlocked: false,
    desc: "독극물·약물 성분 분석과 디지털 포렌식 로그를 다루는 구역. 접근 권한 기록이 민감하다."
  },
  {
    id: "warehouse",
    name: "항만 7번 창고",
    icon: "📦",
    x: 82,
    y: 72,
    unlocked: false,
    desc: "물류 보관과 외부 중계 장비가 설치되어 있던 구역. 삭제하려다 남은 흔적이 있다."
  }
];

/* 10개 단서: 진실과 연결되는 핵심 단서 + 혼선을 주는 교란/부수 단서 */
const CLUES = [
  {
    id: "c1", loc: "dock", icon: "💧",
    title: "물가 앞 극단 탈수 시신",
    desc: "담수와 해수가 인접한 지점에서 발견됨. 외부 열원 노출이 적은데도 심한 탈수·신부전 소견."
  },
  {
    id: "c2", loc: "dock", icon: "🎣",
    title: "낚시꾼의 낡은 쿨러",
    desc: "부두 난간 옆에 방치된 아이스박스. 오래된 미끼 냄새 외에 특이 반응 없음."
  },
  {
    id: "c3", loc: "motel", icon: "📹",
    title: "03:14 AM 라이브 녹화 조각",
    desc: "방송 끊기기 직전 '내부 키로 중계 우회했지?'라는 한태건 경감의 음성과 발소리 기록."
  },
  {
    id: "c4", loc: "motel", icon: "🪪",
    title: "박진우 명의 구형 출입증",
    desc: "3주 전 분실 신고가 접수된 카드. 사건 당일 밤에는 사용 이력이 없다."
  },
  {
    id: "c5", loc: "lab", icon: "🧪",
    title: "신경계 변형 약물 리포트",
    desc: "피해자 혈액에서 미량 검출. 강한 갈증과 함께 물 접촉·섭취 시 급성 공포(물공포증)를 유발."
  },
  {
    id: "c6", loc: "lab", icon: "📋",
    title: "주말 당직 교대표",
    desc: "분석실 야간 근무자 명단. 일부 시간대 로그가 수기 정정되어 있다."
  },
  {
    id: "c7", loc: "warehouse", icon: "📡",
    title: "중계 서버 패킷 로그",
    desc: "폐모텔 라이브 영상이 외부 스트리밍 서버 대신 내부 분석망 인증 토큰을 거쳐 송출된 기록."
  },
  {
    id: "c8", loc: "warehouse", icon: "🔋",
    title: "방전된 보조 배터리",
    desc: "창고 구석에서 발견된 일반 시중 제품. 사건 시각과 직접적인 연관성은 낮다."
  },
  {
    id: "c9", loc: "warehouse", icon: "🗝️",
    title: "서도윤 사번의 복호화 키",
    desc: "7번 창고 중계 노드와 분석실 약물 반출 로그를 잠금 해제하는 개인 관리자 키."
  },
  {
    id: "c10", loc: "lab", icon: "🧾",
    title: "유튜버 후원 정산 내역",
    desc: "어반캠 채널의 최근 수익 내역. 자극적 콘텐츠 유입은 많으나 사건 공모 정황은 없음."
  }
];

/* 2단계 조합 시스템:
   1단계(단서 2개 -> 중간 추론 3종)
   2단계(중간 추론 2개 -> 핵심 진실 1종) */
const STAGE1_COMBINATIONS = [
  {
    a: "c1", b: "c5",
    id: "inf_water",
    icon: "🧠",
    tag: "1차 추론",
    title: "추론: 약물 유도 물공포증 탈수사",
    sub: "변형 약물이 갈증과 물공포증을 일으켜 물가에서도 물을 마시지 못하게 만든 사인 구조."
  },
  {
    a: "c3", b: "c7",
    id: "inf_relay",
    icon: "📡",
    tag: "1차 추론",
    title: "추론: 내부 인증망 우회 중계",
    sub: "폐모텔 방송 신호가 단순 사고가 아니라 내부 인증 토큰을 거쳐 의도적으로 우회·송출됨."
  },
  {
    a: "c6", b: "c9",
    id: "inf_insider",
    icon: "🕵️",
    tag: "1차 추론",
    title: "추론: 분석실 내부자 권한 개입",
    sub: "수기 정정된 당직 기록과 서도윤 사번 복호화 키가 약물·중계 로그 접근선과 일치."
  }
];

const STAGE2_COMBINATIONS = [
  {
    a: "inf_water", b: "inf_relay",
    id: "truth_method",
    icon: "⚡",
    tag: "핵심 진실",
    title: "진실: 약물 위장살인과 신호 조작의 결합",
    sub: "갈증·물공포증 약물로 피해자를 탈수사시키고, 중계 우회로 현장 상황을 통제한 범행."
  },
  {
    a: "inf_relay", b: "inf_insider",
    id: "truth_culprit",
    icon: "🎯",
    tag: "결정적 진실",
    title: "진실: 내부 관리자 서도윤의 이중 관여",
    sub: "출입증이 분실된 박진우가 아니라, 복호화 키와 분석실 권한을 쥔 서도윤이 핵심 연결고리."
  }
];

/* 심문 대상 3명: 겉보기 용의자 2명 + 핵심 단서/추론으로 허점을 찔러야 하는 1명 */
const SUSPECTS = [
  {
    id: "urban",
    name: "어반캠",
    role: "폐가 탐험 유튜버 · 최초 신고자",
    icon: "🎥",
    base: "저는 3시 넘어서 폐모텔 갔다가 쓰러진 분 보고 바로 신고했어요! 방송 끄지도 못했다고요.",
    replies: {
      c3: "어? 그 목소리... 저는 그때 계단 내려오던 중이라 제 목소리가 아니에요.",
      c7: "내부 인증망이요? 저는 그냥 스마트폰 앱으로 라이브만 켰을 뿐이에요.",
      c10: "후원 내역까지 보셨네요... 조회수 욕심은 있었지만 사람을 해칠 일은 없어요."
    }
  },
  {
    id: "park",
    name: "박진우",
    role: "항만 물류 관리책 · 출입증 분실자",
    icon: "🧥",
    base: "내 출입증이 거기서 나왔다고요? 3주 전에 잃어버렸다고 보고했잖아요! 난 물가 사건이랑 상관없어요.",
    replies: {
      c4: "분실 신고가 늦은 건 제 실수 맞아요. 하지만 그날 밤 창고 구역은 다른 사람이 출입했어요.",
      c9: "서도윤 씨 키가 거기서 나왔다고요? 그 사람은 분석실 쪽이라 부두 창고는 원래 제 소관이 아니었는데...",
      inf_insider: "아... 이제 알겠어요. 제 분실 출입증을 방패로 삼고 실제 키는 서도윤 씨가 썼던 거군요."
    }
  },
  {
    id: "seodoyun",
    name: "서도윤",
    role: "시립 분석실 수석 분석관 · 로그 관리자",
    icon: "🩺",
    base: "부검·독극물 데이터는 절차대로 처리했습니다. 한태건 경감님 건은 안타깝지만 저는 분석실 업무만 했습니다.",
    replies: {
      c5: "그 약물 성분이 희귀하긴 하죠. 하지만 분석실에 들어온 시료는 익명 코드라 누가 썼는진 모릅니다.",
      c7: "내부 인증망 우회라니... 그건 보안팀이나 시스템 키를 가진 사람만 만질 수 있는 영역 아닌가요?",
      c9: "제 사번 복호화 키를 어떻게 찾으셨죠? ...그 키는 분실된 적이 없습니다. 누군가 제 계정을 도용한 겁니다.",
      inf_insider: "(잠시 침묵하다 시선을 피하며) 당직표 정정 건은... 실수가 아니라 데이터 정합성을 맞추려던 것뿐입니다.",
      truth_culprit: "(표정이 굳어지며) ...한태건 경감이 그 우회 경로를 눈치챘다는 걸, 당신이 어떻게 안 거죠?"
    }
  }
];

const DOSSIERS = [
  {
    icon: "🕵️‍♀️",
    name: "한태린",
    tag: "강력반 형사",
    info: "사망한 한태건 경감의 동생. 단서 간의 모순과 기록의 빈틈을 추적한다."
  },
  {
    icon: "🎥",
    name: "어반캠",
    tag: "최초 신고자",
    info: "폐모텔 라이브 방송 중 이상 상황을 신고한 유튜버. 자극적인 방송 성향 탓에 의심을 받았다."
  },
  {
    icon: "🧥",
    name: "박진우",
    tag: "항만 물류 관리책",
    info: "분실된 구형 출입증 때문에 초기 용의선상에 올랐으나 당일 동선과 권한에 의문이 남는다."
  },
  {
    icon: "🩺",
    name: "서도윤",
    tag: "시립 분석실 수석 분석관",
    info: "약물 분석 및 내부 시스템 접근 권한을 가진 인물. 차분한 태도 뒤에 감춘 기록이 있다."
  }
];

/* 최종 추리 4단계:
   1. 진범 지목 (서도윤)
   2. 사망 원인 메커니즘 (갈증 + 물공포증 유도 약물)
   3. 은폐·중계 거점 (항만 7번 창고 & 분석실 인증 로그)
   4. 결정적 물증 (서도윤 사번 복호화 키) */
const QUIZZES = [
  {
    tag: "추리 1/4 · 범인 특정",
    q: "출입증 분실자나 유튜버의 배후에서 약물 분석·내부 우회 중계와 맞물리는 핵심 인물은 누구인가?",
    opts: [
      { label: "어반캠 (폐가 탐험 유튜버)", correct: false },
      { label: "박진우 (항만 물류 관리책)", correct: false },
      { label: "서도윤 (시립 분석실 수석 분석관)", correct: true }
    ],
    okFb: "정답입니다. 분석실 권한과 중계 우회 기록이 맞물리는 지점은 서도윤입니다.",
    noFb: "다시 생각해 보세요. 겉으로 드러난 용의자보다 시스템·분석 기록의 접점을 추적해야 합니다."
  },
  {
    tag: "추리 2/4 · 사인 메커니즘",
    q: "피해자들이 물가 바로 앞에서도 극심한 탈수로 사망한 직접적 메커니즘은 무엇인가?",
    opts: [
      { label: "고의적인 염분 강제 섭취", correct: false },
      { label: "변형 약물로 인한 갈증 증폭 및 물공포증 유발", correct: true },
      { label: "저체온증으로 인한 수분 손실", correct: false }
    ],
    okFb: "정답입니다. 갈증과 물공포증을 유발하는 약물 탓에 물가에서도 물을 섭취하지 못했습니다.",
    noFb: "부검 소견과 약물 리포트를 떠올려 보세요. 물이 있음에도 거부하게 만든 원인이 핵심입니다."
  },
  {
    tag: "추리 3/4 · 중계 및 은폐 경로",
    q: "폐모텔 라이브 신호와 사건 기록이 숨겨져 있던 주요 경로·거점은 어디인가?",
    opts: [
      { label: "해담만 7번 창고 중계 노드와 분석실 내부 인증 로그", correct: true },
      { label: "시립 도서관 열람실 단말기", correct: false },
      { label: "외곽 고속도로 CCTV 관제실", correct: false }
    ],
    okFb: "정답입니다. 7번 창고의 중계 패킷과 분석실 기록이 사건을 은폐하던 통로였습니다.",
    noFb: "녹화 조각과 중계 패킷 로그가 가리킨 위치를 다시 확인하세요."
  },
  {
    tag: "추리 4/4 · 결정적 물증",
    q: "서도윤의 개입과 기록 조작을 가장 직접적으로 뒷받침하는 결정적 단서는 무엇인가?",
    opts: [
      { label: "낚시꾼의 낡은 쿨러", correct: false },
      { label: "방전된 보조 배터리", correct: false },
      { label: "서도윤 사번의 복호화 키", correct: true }
    ],
    okFb: "정답입니다. 서도윤 사번의 복호화 키가 중계 노드와 기록 접근의 결정적 증거입니다.",
    noFb: "교란 단서(쿨러, 보조 배터리 등)를 걸러내고 핵심 권한 키를 찾으세요."
  }
];

const state = {
  screen: "title",
  storyIndex: 0,
  currentLoc: "dock",
  foundClues: [],
  unlockedLocs: ["dock"],
  boardMode: "link",
  selectedCards: [],
  links: [],
  inferences: [],
  activeSuspect: "urban",
  interrogateLog: [],
  quizIndex: 0,
  quizSolved: 0,
  trust: 100
};

const $ = (sel) => document.querySelector(sel);

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2500);
}

function applyTrustPenalty(amount, reason) {
  state.trust = Math.max(0, state.trust - amount);
  AudioSys.sfx("wrong");
  updateTrustBadges();
  if (state.trust <= 0) {
    showToast("수사 신뢰도가 0%가 되어 수사가 중단되었습니다.");
    setTimeout(() => {
      $("#exit-msg").textContent = "수사 신뢰도가 한계에 도달해 현장에서 철수했습니다. 다시 도전해 보세요.";
      showScreen("exit");
    }, 900);
    return;
  }
  showToast(`${reason} (신뢰도 -${amount}%, 현재 ${state.trust}%)`);
}

function updateTrustBadges() {
  const cls = state.trust <= 30 ? "danger" : state.trust <= 60 ? "warn" : "";
  document.querySelectorAll(".trust-badge").forEach((el) => {
    el.textContent = `신뢰도 ${state.trust}%`;
    el.classList.remove("warn", "danger");
    if (cls) el.classList.add(cls);
  });
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const target = $("#screen-" + id);
  if (target) target.classList.add("active");
  state.screen = id;
  updateTrustBadges();
  if (id === "map") renderMap();
  if (id === "location") renderLocation(state.currentLoc);
  if (id === "board") renderBoard();
  if (id === "interrogate") renderInterrogate();
  if (id === "quiz") renderQuiz();
  if (id === "ending") renderEnding();
}

function saveGame(silent = false) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    if (!silent) showToast("진행 상황을 저장했습니다.");
  } catch (e) {
    if (!silent) showToast("저장에 실패했습니다.");
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    Object.assign(state, parsed);
    return true;
  } catch (e) {
    return false;
  }
}

function resetState() {
  state.storyIndex = 0;
  state.currentLoc = "dock";
  state.foundClues = [];
  state.unlockedLocs = ["dock"];
  state.boardMode = "link";
  state.selectedCards = [];
  state.links = [];
  state.inferences = [];
  state.activeSuspect = "urban";
  state.interrogateLog = [];
  state.quizIndex = 0;
  state.quizSolved = 0;
  state.trust = 100;
}

function renderStory() {
  const total = PROLOGUE_LINES.length;
  if (state.storyIndex >= total) {
    showScreen("map");
    return;
  }
  const line = PROLOGUE_LINES[state.storyIndex];
  $("#story-chapter").textContent = "PROLOGUE · 03:17 AM";
  $("#story-step").textContent = `${state.storyIndex + 1} / ${total}`;
  const box = $("#story-text");
  box.innerHTML = `<div class="story-line ${line.type || ""}"><span class="who">${line.who}</span><span class="text">${line.text}</span></div>`;
}

function updateSignalMeter() {
  const maxScore = CLUES.length + STAGE1_COMBINATIONS.length + STAGE2_COMBINATIONS.length;
  const currentScore = state.foundClues.length + state.inferences.length;
  const pct = Math.min(100, Math.round((currentScore / maxScore) * 100));
  $("#signal-fill").style.width = pct + "%";
  $("#signal-pct").textContent = pct + "%";
  $("#map-progress").textContent = `단서 ${state.foundClues.length} / ${CLUES.length}`;
}

/* 구역 2개 이상 단서 수집 시 순차 개방 */
function checkUnlockLocations() {
  const dockFound = CLUES.filter((c) => c.loc === "dock" && state.foundClues.includes(c.id)).length;
  const motelFound = CLUES.filter((c) => c.loc === "motel" && state.foundClues.includes(c.id)).length;
  const labFound = CLUES.filter((c) => c.loc === "lab" && state.foundClues.includes(c.id)).length;

  if (dockFound >= 2 && !state.unlockedLocs.includes("motel")) {
    state.unlockedLocs.push("motel");
    showToast("[외곽 폐모텔] 구역이 개방되었습니다.");
  }
  if (motelFound >= 2 && !state.unlockedLocs.includes("lab")) {
    state.unlockedLocs.push("lab");
    showToast("[시립 분석실] 구역이 개방되었습니다.");
  }
  if (labFound >= 2 && !state.unlockedLocs.includes("warehouse")) {
    state.unlockedLocs.push("warehouse");
    showToast("[항만 7번 창고] 구역이 개방되었습니다.");
  }
}

function renderMap() {
  updateSignalMeter();
  updateTrustBadges();
  const wrap = $("#map-locations");
  wrap.innerHTML = "";

  LOCATIONS.forEach((loc) => {
    const unlocked = state.unlockedLocs.includes(loc.id);
    const locClues = CLUES.filter((c) => c.loc === loc.id);
    const foundCount = locClues.filter((c) => state.foundClues.includes(c.id)).length;
    const done = foundCount === locClues.length;

    const pin = document.createElement("div");
    pin.className = `loc-pin ${unlocked ? "" : "locked"} ${done ? "done" : ""}`;
    pin.style.left = loc.x + "%";
    pin.style.top = loc.y + "%";
    pin.innerHTML = `
      <div class="icon">${loc.icon}</div>
      <div class="badge">${unlocked ? `${foundCount}/${locClues.length}` : "🔒"}</div>
      <div class="label">${loc.name}</div>
    `;
    pin.addEventListener("click", () => {
      AudioSys.sfx("click");
      if (!unlocked) {
        showToast("이전 구역에서 단서를 2개 이상 수집해야 열립니다.");
        return;
      }
      state.currentLoc = loc.id;
      showScreen("location");
    });
    wrap.appendChild(pin);
  });

  const body = $("#case-file-body");
  const listHtml =
    state.foundClues.length === 0
      ? "<p>아직 확보한 단서가 없습니다.</p>"
      : state.foundClues
          .map((id) => {
            const c = CLUES.find((x) => x.id === id);
            return `<div>• <b>${c.title}</b></div>`;
          })
          .join("");
  body.innerHTML = `${listHtml}<div class="case-file-note">추론 ${state.inferences.length}건 확보 · 교란 단서를 구분하세요.</div>`;
}

function renderLocation(locId) {
  const loc = LOCATIONS.find((l) => l.id === locId) || LOCATIONS[0];
  const items = CLUES.filter((c) => c.loc === loc.id);
  const foundHere = items.filter((c) => state.foundClues.includes(c.id)).length;

  $("#loc-name").textContent = loc.name;
  $("#loc-count").textContent = `${foundHere} / ${items.length}`;
  $("#loc-desc").textContent = loc.desc;

  const list = $("#clue-list");
  list.innerHTML = "";
  items.forEach((c) => {
    const isFound = state.foundClues.includes(c.id);
    const card = document.createElement("div");
    card.className = `clue-card ${isFound ? "found" : ""}`;
    card.innerHTML = `
      <div class="clue-icon">${c.icon}</div>
      <div class="clue-title">${c.title}</div>
      <div class="clue-desc">${c.desc}</div>
      <div class="clue-status">${isFound ? "✓ 확보 완료" : "클릭하여 조사"}</div>
    `;
    if (!isFound) {
      card.addEventListener("click", () => {
        state.foundClues.push(c.id);
        AudioSys.sfx("collect");
        showToast(`단서 확보: ${c.title}`);
        checkUnlockLocations();
        updateSignalMeter();
        renderLocation(loc.id);
      });
    }
    list.appendChild(card);
  });
}

function getAllAvailableCards() {
  const clueCards = CLUES.filter((c) => state.foundClues.includes(c.id)).map((c) => ({
    id: c.id,
    tag: "단서",
    icon: c.icon,
    title: c.title,
    sub: c.desc,
    kind: "clue"
  }));

  const stage1Cards = STAGE1_COMBINATIONS.filter((x) => state.inferences.includes(x.id)).map((x) => ({
    id: x.id,
    tag: x.tag,
    icon: x.icon,
    title: x.title,
    sub: x.sub,
    kind: "stage1"
  }));

  const stage2Cards = STAGE2_COMBINATIONS.filter((x) => state.inferences.includes(x.id)).map((x) => ({
    id: x.id,
    tag: x.tag,
    icon: x.icon,
    title: x.title,
    sub: x.sub,
    kind: "truth"
  }));

  return [...clueCards, ...stage1Cards, ...stage2Cards];
}

function renderBoard() {
  const allCards = getAllAvailableCards();
  $("#board-count").textContent = `단서 ${state.foundClues.length} · 추론 ${state.inferences.length}`;
  $("#btn-mode-link").classList.toggle("active", state.boardMode === "link");
  $("#btn-mode-combine").classList.toggle("active", state.boardMode === "combine");
  $("#board-status").textContent =
    state.boardMode === "link"
      ? "두 카드를 선택해 연결 기록을 남기세요."
      : "두 카드를 선택한 뒤 [조합 실행]을 누르세요. (1차 추론끼리 조합 가능)";

  const grid = $("#board-cards");
  grid.innerHTML = "";

  if (allCards.length === 0) {
    grid.innerHTML = "<p style='color:var(--dim);font-size:14px'>수집한 단서가 없습니다. 현장을 조사하세요.</p>";
  }

  allCards.forEach((card) => {
    const selected = state.selectedCards.includes(card.id);
    const el = document.createElement("div");
    el.className = `board-card ${selected ? "selected" : ""} ${
      card.kind === "stage1" ? "conclusion" : card.kind === "truth" ? "truth" : ""
    }`;
    el.innerHTML = `
      <div class="bc-tag">${card.tag}</div>
      <div class="bc-icon">${card.icon}</div>
      <div class="bc-title">${card.title}</div>
      <div class="bc-sub">${card.sub}</div>
    `;
    el.addEventListener("click", () => {
      AudioSys.sfx("click");
      if (state.selectedCards.includes(card.id)) {
        state.selectedCards = state.selectedCards.filter((x) => x !== card.id);
      } else {
        state.selectedCards.push(card.id);
        if (state.selectedCards.length > 2) state.selectedCards.shift();
      }

      if (state.boardMode === "link" && state.selectedCards.length === 2) {
        const [a, b] = state.selectedCards;
        const pair = [a, b].sort().join("--");
        if (!state.links.includes(pair)) {
          state.links.push(pair);
          AudioSys.sfx("collect");
          showToast("두 항목을 연결 기록에 추가했습니다.");
        }
        state.selectedCards = [];
      }
      renderBoard();
    });
    grid.appendChild(el);
  });

  $("#btn-combine").style.display =
    state.boardMode === "combine" && state.selectedCards.length === 2 ? "inline-block" : "none";
  $("#links-summary").textContent = `연결 기록: ${state.links.length}건`;
  updateSignalMeter();
}

function doCombine() {
  if (state.selectedCards.length !== 2) return;
  const [x, y] = state.selectedCards;
  const pool = [...STAGE1_COMBINATIONS, ...STAGE2_COMBINATIONS];
  const match = pool.find((c) => (c.a === x && c.b === y) || (c.a === y && c.b === x));

  state.selectedCards = [];

  if (!match) {
    renderBoard();
    applyTrustPenalty(10, "연관성이 부족한 조합입니다");
    $("#combine-result").textContent = "유효한 추론 조합이 아닙니다. 단서의 출처와 성격을 다시 확인하세요.";
    return;
  }

  if (!state.inferences.includes(match.id)) {
    state.inferences.push(match.id);
    AudioSys.sfx("success");
    showToast(`${match.tag} 도출: ${match.title}`);
  }
  $("#combine-result").textContent = `${match.title} — ${match.sub}`;
  renderBoard();
}

function renderInterrogate() {
  const list = $("#suspect-list");
  list.innerHTML = "";
  SUSPECTS.forEach((s) => {
    const item = document.createElement("div");
    item.className = `suspect ${state.activeSuspect === s.id ? "active" : ""}`;
    item.innerHTML = `
      <div class="sicon">${s.icon}</div>
      <div>
        <div class="sname">${s.name}</div>
        <div class="srole">${s.role}</div>
      </div>
    `;
    item.addEventListener("click", () => {
      AudioSys.sfx("click");
      state.activeSuspect = s.id;
      renderInterrogate();
    });
    list.appendChild(item);
  });

  const sus = SUSPECTS.find((s) => s.id === state.activeSuspect) || SUSPECTS[0];
  $("#interrogate-dialog").innerHTML = `
    <div class="dialog-name">${sus.name} · ${sus.role}</div>
    <div class="dialog-text">"${sus.base}"</div>
  `;

  const evBox = $("#present-evidence");
  evBox.innerHTML = "";
  const cards = getAllAvailableCards();

  if (cards.length === 0) {
    evBox.innerHTML = "<span>제시할 단서나 추론이 없습니다.</span>";
  } else {
    cards.forEach((card) => {
      const chip = document.createElement("button");
      chip.className = `ev-chip ${card.kind !== "clue" ? "con-chip" : ""}`;
      chip.textContent = `[${card.tag}] ${card.title}`;
      chip.addEventListener("click", () => {
        const hitReply = sus.replies[card.id];
        if (hitReply) {
          AudioSys.sfx("collect");
          $("#interrogate-dialog").innerHTML = `
            <div class="dialog-name">${sus.name} · 압박 반응</div>
            <div class="dialog-text">"${hitReply}"</div>
          `;
          state.interrogateLog.unshift(`<b>[${sus.name}]</b> [${card.title}] 제시 → "${hitReply}"`);
          renderLog();
        } else {
          const fallback = "그 자료는 제 진술을 흔들 만한 직접적 근거가 아닙니다.";
          $("#interrogate-dialog").innerHTML = `
            <div class="dialog-name">${sus.name} · 반박</div>
            <div class="dialog-text">"${fallback}"</div>
          `;
          state.interrogateLog.unshift(`<b>[${sus.name}]</b> [${card.title}] 제시 → 반박됨`);
          renderLog();
          applyTrustPenalty(8, "핵심을 빗나간 증거 제시");
        }
      });
      evBox.appendChild(chip);
    });
  }
  renderLog();
}

function renderLog() {
  $("#interrogate-log").innerHTML = state.interrogateLog
    .map((line) => `<div class="log-line">${line}</div>`)
    .join("");
}

function renderQuiz() {
  const q = QUIZZES[state.quizIndex];
  $("#quiz-progress").textContent = `${Math.min(state.quizIndex + 1, QUIZZES.length)} / ${QUIZZES.length}`;
  const area = $("#quiz-area");
  if (!q) {
    showScreen("ending");
    return;
  }

  area.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-hint-tag">${q.tag}</div>
      <div class="quiz-q">${q.q}</div>
      <div class="quiz-options">
        ${q.opts
          .map(
            (opt, idx) =>
              `<button class="quiz-opt" data-opt="${idx}">${opt.label}</button>`
          )
          .join("")}
      </div>
      <div id="quiz-fb" class="quiz-fb"></div>
    </div>
  `;

  area.querySelectorAll(".quiz-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.opt);
      const chosen = q.opts[idx];
      const fb = $("#quiz-fb");
      area.querySelectorAll(".quiz-opt").forEach((b) => (b.disabled = true));

      if (chosen.correct) {
        btn.classList.add("correct");
        fb.className = "quiz-fb ok";
        fb.textContent = q.okFb;
        state.quizSolved += 1;
        AudioSys.sfx("success");
        setTimeout(() => {
          state.quizIndex += 1;
          renderQuiz();
        }, 1250);
      } else {
        btn.classList.add("wrong");
        fb.className = "quiz-fb no";
        fb.textContent = q.noFb;
        applyTrustPenalty(15, "추리 판단 오류");
        setTimeout(() => {
          if (state.trust > 0) {
            area.querySelectorAll(".quiz-opt").forEach((b) => {
              b.disabled = false;
              b.classList.remove("wrong");
            });
            fb.textContent = "";
          }
        }, 1200);
      }
    });
  });
}

function renderEnding() {
  const perfect = state.quizSolved === QUIZZES.length && state.trust >= 50;
  $("#ending-tag").textContent = perfect ? "TRUE VERDICT · 진상 규명" : "CASE CLOSED · 수사 종결";
  $("#ending-heading").textContent = perfect ? "SIGNAL DECODED" : "DEAD SIGNAL";
  $("#ending-text").innerHTML = `
    <p>사건의 배후와 구조를 끝까지 추적한 결과, 표면적 용의선 뒤에 감춰졌던 <b>${SECRET_CASE_CONFIG.drugMechanism}</b> 수법과 <b>${SECRET_CASE_CONFIG.relayHub}</b>의 연결고리가 드러났습니다.</p>
    <p>최종 추리 정답: <b>${state.quizSolved} / ${QUIZZES.length}</b> · 확보 단서: <b>${state.foundClues.length} / ${CLUES.length}</b> · 도출 추론: <b>${state.inferences.length}건</b> · 잔여 신뢰도: <b>${state.trust}%</b>.</p>
    <p>${
      perfect
        ? "모든 핵심 추리를 정확히 관통해 사건의 실체와 책임 소재를 명확히 확정했습니다."
        : "사건의 큰 줄기는 밝혀냈으나, 일부 검증 과정에서의 흔적이 기록으로 남았습니다."
    }</p>
  `;
}

function openDossier() {
  $("#dossier-content").innerHTML = DOSSIERS.map(
    (d) => `
      <div class="dossier">
        <div class="dossier-head">
          <span style="font-size:24px">${d.icon}</span>
          <b>${d.name}</b>
          <span style="margin-left:auto;font-size:12px;color:var(--gold)">${d.tag}</span>
        </div>
        <div class="dossier-row">${d.info}</div>
      </div>
    `
  ).join("");
  $("#modal-dossier").classList.add("open");
}

document.addEventListener("click", (e) => {
  const actionEl = e.target.closest("[data-action]");
  if (!actionEl) {
    if (state.screen === "story" && !e.target.closest(".story-foot")) {
      state.storyIndex += 1;
      renderStory();
    }
    return;
  }

  const action = actionEl.dataset.action;
  AudioSys.sfx("click");

  switch (action) {
    case "new-game":
      resetState();
      showScreen("story");
      renderStory();
      break;
    case "continue":
      if (loadGame()) {
        showScreen(state.screen === "title" ? "map" : state.screen);
        showToast("저장된 수사를 불러왔습니다.");
      } else {
        showToast("저장된 진행 데이터가 없습니다.");
      }
      break;
    case "howto":
      $("#modal-howto").classList.add("open");
      break;
    case "close-howto":
      $("#modal-howto").classList.remove("open");
      break;
    case "story-next":
      state.storyIndex += 1;
      renderStory();
      break;
    case "go-map":
      showScreen("map");
      break;
    case "go-board":
      state.selectedCards = [];
      $("#combine-result").textContent = "";
      showScreen("board");
      break;
    case "go-interrogate":
      showScreen("interrogate");
      break;
    case "go-quiz":
      state.quizIndex = 0;
      state.quizSolved = 0;
      showScreen("quiz");
      break;
    case "mode-link":
      state.boardMode = "link";
      state.selectedCards = [];
      renderBoard();
      break;
    case "mode-combine":
      state.boardMode = "combine";
      state.selectedCards = [];
      renderBoard();
      break;
    case "clear-selection":
      state.selectedCards = [];
      renderBoard();
      break;
    case "do-combine":
      doCombine();
      break;
    case "open-dossier":
      openDossier();
      break;
    case "close-dossier":
      $("#modal-dossier").classList.remove("open");
      break;
    case "to-title":
      showScreen("title");
      break;
    case "open-exit":
      $("#modal-exit").classList.add("open");
      break;
    case "exit-cancel":
      $("#modal-exit").classList.remove("open");
      break;
    case "exit-save":
      saveGame(true);
      $("#modal-exit").classList.remove("open");
      $("#exit-msg").textContent = "진행 상황을 저장하고 수사를 종료했습니다.";
      showScreen("exit");
      break;
    case "exit-nosave":
      $("#modal-exit").classList.remove("open");
      $("#exit-msg").textContent = "저장하지 않고 수사를 종료했습니다.";
      showScreen("exit");
      break;
    case "exit-to-title":
      showScreen("title");
      break;
    case "close-window":
      window.close();
      showToast("브라우저 탭을 직접 닫아주세요.");
      break;
  }
});

$("#sound-toggle").addEventListener("click", (e) => {
  e.stopPropagation();
  const muted = AudioSys.toggleMute();
  e.currentTarget.textContent = muted ? "🔇" : "🔊";
  showToast(muted ? "사운드를 껐습니다." : "사운드를 켰습니다.");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && state.screen === "story") {
    state.storyIndex += 1;
    renderStory();
  }
});

updateSignalMeter();
updateTrustBadges();
