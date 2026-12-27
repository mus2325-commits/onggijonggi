/* ========================================
   01. 기본 설정
======================================== */

const app = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const toastElement = document.getElementById("toast");

const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const characters = ["peep", "bear", "rabbit", "dog", "cat"];
const ORGANIZER_URL =
    "https://ongijongi-meet.speedyshell4096.chatgpt.site/";

const MAX_ROUNDS = 10;

let toastTimer = null;
let expenseDraft = null;
let editingExpense = null;
let addingPerson = false;
let draftPeople = [];
let draftEligibleIds = new Set();

/* ========================================
   02. 공통 함수
======================================== */

function esc(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function money(value) {
    return Number(value || 0).toLocaleString("ko-KR") + "원";
}

function pad(value) {
    return String(value).padStart(2, "0");
}

function dateKey(year, month, day) {
    return `${year}-${pad(month)}-${pad(day)}`;
}

function parseDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function validDate(value) {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const date = parseDate(value);

    return dateKey(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
    ) === value;
}

function validTime(value) {
    return value === "아무 때나" ||
        (typeof value === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
}

function longDate(value) {
    const date = parseDate(value);
    return `${date.getMonth() + 1}월 ${date.getDate()}일 (${weekdays[date.getDay()]})`;
}

function koreanTime(value) {
    if (value === "아무 때나") return value;

    const [hour, minute] = value.split(":").map(Number);
    return `${hour >= 12 ? "오후" : "오전"} ${hour % 12 || 12}시${minute ? ` ${minute}분` : ""}`;
}

function finalTimePassed(final) {
    if (!final?.date) return false;

    if (final.time === "아무 때나") {
        return Date.now() >=
            Date.parse(`${final.date}T00:00:00+09:00`) + 86400000;
    }

    return Date.now() >=
        Date.parse(`${final.date}T${final.time}:00+09:00`);
}

function toast(message) {
    clearTimeout(toastTimer);
    toastElement.textContent = message;
    toastElement.classList.add("show");

    toastTimer = setTimeout(() => {
        toastElement.classList.remove("show");
    }, 2200);
}

/* ========================================
   03. 공통 아이콘
======================================== */

function icon(name, size = 20) {
    const paths = {
        back: '<path d="M15 4L7 12L15 20"/>',
        right: '<path d="M9 4L17 12L9 20"/>',
        close: '<path d="M5 5L19 19M19 5L5 19"/>',
        plus: '<path d="M12 5V19M5 12H19"/>',
        home: '<path d="M3 10L12 3L21 10V21H15V14H9V21H3Z"/>',
        link: `
            <path d="M10 13A5 5 0 0 0 17 13L20 10A5 5 0 0 0 13 3L11 5"/>
            <path d="M14 11A5 5 0 0 0 7 11L4 14A5 5 0 0 0 11 21L13 19"/>
        `,
        flag: '<path d="M5 21V4H20L16 10L20 15H5"/>',
        calendar: `
            <rect x="3" y="5" width="18" height="16" rx="3"/>
            <path d="M7 3V7M17 3V7M3 10H21M8 14H10M14 14H16"/>
        `,
        logout: '<path d="M10 4H4V20H10M14 8L19 12L14 16M8 12H19"/>',
        check: '<path d="M5 12L10 17L19 7"/>'
    };

    return `
        <svg width="${size}" height="${size}"
            viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.5"
            stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">
            ${paths[name] || ""}
        </svg>
    `;
}

/* ========================================
   04. 초대 및 정산 링크
======================================== */

function settlementRecordKey(code) {
    return "ongijongi-settlement-v2-" + String(code);
}

function readSettlementRecord(code) {
    try {
        const data = JSON.parse(
            localStorage.getItem(settlementRecordKey(code)) || "null"
        );

        return data &&
            data.code === String(code) &&
            typeof data.name === "string" ? data : null;
    } catch {
        return null;
    }
}

function getSharedData() {
    const hash = location.hash.slice(1);
    const separator = hash.indexOf("=");

    if (separator < 0) return null;

    const type = hash.slice(0, separator);

    if (!["invite", "schedule", "settlement"].includes(type)) {
        return null;
    }

    try {
        const data = JSON.parse(
            decodeURIComponent(hash.slice(separator + 1))
        );

        if (type === "settlement" &&
            data && typeof data.code === "string") {

            const latest = readSettlementRecord(data.code);

            if (latest) return { type, data: latest };

            if (typeof data.name !== "string") {
                return { type, data: null, unavailable: true };
            }
        }

        if (!data || typeof data.name !== "string") return null;

        return { type, data };
    } catch {
        return null;
    }
}

const shared = getSharedData();
const sharedData = shared?.data || null;
const isDemo = !sharedData;

/* ========================================
   05. 모임 및 시연 데이터
======================================== */

const demoMembers = [
    { id: 0, name: "효빈" },
    { id: 1, name: "지희" },
    { id: 2, name: "소빈" },
    { id: 3, name: "미주" },
    { id: 4, name: "유선" },
    { id: 5, name: "혜원" },
    { id: 6, name: "아민" },
    { id: 7, name: "효정" }
];

const demoExpenses = [
    {
        name: "저녁 식사",
        amount: 80000,
        payer: 0,
        participants: [0, 1, 2, 3]
    },
    {
        name: "카페",
        amount: 18000,
        payer: 1,
        participants: [0, 1, 7]
    },
    {
        name: "디저트",
        amount: 24000,
        payer: 6,
        participants: [6, 7]
    }
];

function normalizeMembers(list) {
    if (!Array.isArray(list)) return [];

    const ids = new Set();

    return list.filter(person => {
        if (!person ||
            !Number.isSafeInteger(person.id) ||
            typeof person.name !== "string" ||
            ids.has(person.id)) return false;

        ids.add(person.id);
        return true;
    }).map(person => ({
        id: person.id,
        name: person.name.trim().slice(0, 30)
    }));
}

const linkedMembers = normalizeMembers(
    sharedData?.members || sharedData?.people
);

const members = isDemo ? clone(demoMembers) : linkedMembers;

const organizer = members.find(person => person.id === 0)
    || members[0] || { id: 0, name: "" };

const demoDates = Array.from(
    { length: 10 },
    (_, index) => dateKey(2026, 12, 22 + index)
);

const dates = Array.isArray(sharedData?.dates)
    ? sharedData.dates.filter(validDate)
    : validDate(sharedData?.final?.date)
        ? [sharedData.final.date]
        : isDemo ? demoDates : [];

const times = Array.isArray(sharedData?.times)
    ? sharedData.times.filter(validTime)
    : validTime(sharedData?.final?.time)
        ? [sharedData.final.time]
        : ["17:00", "18:00", "19:00", "20:30", "21:00"];

const meeting = {
    code: sharedData?.code || sharedData?.name || "OGJG2026",
    name: sharedData?.name || "우리들의 연말 모임",
    host: sharedData?.host || organizer.name,
    dates: [...new Set(dates)].sort(),
    times: [...new Set(times)].sort(),
    participantCount:
        Number.isInteger(sharedData?.participantCount) &&
        sharedData.participantCount > 0
            ? sharedData.participantCount
            : members.length
};

function normalizeExpenses(list, people) {
    if (!Array.isArray(list)) return [];

    const ids = people.map(person => person.id);

    return list.filter(expense =>
        expense &&
        typeof expense.name === "string" &&
        Number.isSafeInteger(expense.amount) &&
        expense.amount > 0 &&
        ids.includes(expense.payer) &&
        Array.isArray(expense.participants) &&
        expense.participants.length &&
        expense.participants.every(id => ids.includes(id))
    ).map(expense => ({
        name: expense.name,
        amount: expense.amount,
        payer: expense.payer,
        participants: [...new Set(expense.participants)],
        remainderIds: Array.isArray(expense.remainderIds)
            ? [...new Set(expense.remainderIds)] : []
    })).slice(0, MAX_ROUNDS);
}

const linkedExpenses = normalizeExpenses(
    sharedData?.expenses, members
);

/* ========================================
   06. 참여자 구분
======================================== */

const requestedRole = params.get("role");

const availableMembers = members.filter(
    person => person.id !== organizer.id
);

const demoViewerId = requestedRole === "member" ? 7 : 1;

let viewer = availableMembers.find(person =>
    params.has("user") &&
    person.id === Number(params.get("user"))
) || availableMembers.find(person => person.id === demoViewerId)
    || availableMembers[0]
    || { id: -1, name: "참여자" };

let role = requestedRole === "member" ? "member"
    : requestedRole === "payer" ? "payer"
    : shared?.type === "settlement"
        ? linkedExpenses.some(e => e.payer === viewer.id)
            ? "payer" : "member"
        : "payer";

const entry = params.get("entry") === "settlement"
    ? "settlement" : shared?.type || "invite";

const firstDate = meeting.dates.length
    ? parseDate(meeting.dates[0]) : new Date();

let storageKey =
    `ongijongi-guest-${meeting.code}-${viewer.id}-${role}`;

/* ========================================
   07. 상태 관리
======================================== */

const initialState = {
    screen: "invite",
    entry,
    provider: null,
    profile: {
        name: viewer.name,
        character: "peep"
    },
    members: clone(members),
    availability: {},
    calendarYear: firstDate.getFullYear(),
    calendarMonth: firstDate.getMonth(),
    final: null,
    expenses: clone(linkedExpenses),
    settlementViewed: false
};

if (sharedData?.final &&
    validDate(sharedData.final.date) &&
    validTime(sharedData.final.time)) {

    initialState.final = {
        date: sharedData.final.date,
        time: sharedData.final.time,
        attendees: Array.isArray(sharedData.final.attendees)
            ? sharedData.final.attendees.filter(id =>
                members.some(person => person.id === id))
            : members.map(person => person.id)
    };
}

if (isDemo && entry === "settlement" && !shared?.unavailable) {
    initialState.final = {
        date: "2026-12-26",
        time: "19:00",
        attendees: members.map(person => person.id)
    };

    initialState.expenses = role === "member"
        ? clone(demoExpenses)
        : clone(demoExpenses.filter(
            expense => expense.payer !== viewer.id
        ));
}

if (entry === "schedule" && initialState.final) {
    initialState.screen = "confirmed";
}

if (entry === "settlement") {
    initialState.screen = shared?.type === "settlement"
        ? "login"
        : role === "member" ? "personal" : "expenses";
}

const state = clone(initialState);

const accessIds = Array.isArray(sharedData?.accessIds)
    ? sharedData.accessIds.filter(id =>
        members.some(person => person.id === id))
    : members.map(person => person.id);

let published =
    shared?.type === "settlement" && !shared?.unavailable;

function isOrganizer() {
    return Boolean(state.provider && viewer.id === organizer.id);
}

function canRecordExpense() {
    return role === "payer" || isOrganizer();
}

function canEditExpense(expense) {
    return !!expense && (
        isOrganizer() ||
        (role === "payer" && expense.payer === viewer.id)
    );
}

function mayViewSettlement() {
    if (shared?.type !== "settlement") return true;

    return !shared.unavailable &&
        Boolean(state.provider) &&
        accessIds.includes(viewer.id) &&
        (!state.final || state.final.attendees.includes(viewer.id));
}

/* ========================================
   08. 원 단위 랜덤 배정
======================================== */

function ensureRemainder(expense) {
    const people = expense.participants;
    const count = people.length ? expense.amount % people.length : 0;
    const old = expense.remainderIds || [];

    if (old.length === count &&
        new Set(old).size === count &&
        old.every(id => people.includes(id))) {
        return expense;
    }

    const order = [...people];

    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }

    expense.remainderIds = order.slice(0, count);

    return expense;
}

state.expenses.forEach(ensureRemainder);

function publishSettlement() {
    if (!mayViewSettlement()) return false;

    state.expenses.forEach(ensureRemainder);

    try {
        localStorage.setItem(
            settlementRecordKey(meeting.code),
            JSON.stringify({
                code: String(meeting.code),
                name: meeting.name,
                host: meeting.host,
                final: state.final,
                people: state.members,
                expenses: state.expenses,
                accessIds,
                participantCount: meeting.participantCount
            })
        );

        published = true;
        return true;
    } catch {
        return false;
    }
}

function refreshPublishedSettlement() {
    if (!published || !mayViewSettlement()) return;

    const data = readSettlementRecord(String(meeting.code));
    if (!data) return;

    const people = normalizeMembers(data.people || data.members);

    if (!people.length) return;

    state.members = people;
    state.expenses = normalizeExpenses(data.expenses, people)
        .map(ensureRemainder);
}

function saveState() {
    try {
        state.sharedHash = location.hash;
        localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {}
}

function getPerson(id) {
    return state.members.find(person => person.id === id)
        || { id, name: "참여자" };
}

function getAttendees() {
    if (!state.final?.attendees) return state.members;

    return state.members.filter(person =>
        state.final.attendees.includes(person.id)
    );
}

function getProfileCharacter() {
    return characters.includes(state.profile?.character)
        ? state.profile.character : "peep";
}

/* ========================================
   09. 화면 이동 및 공통 UI
======================================== */

function go(screen) {
    closeModal();

    const settlementScreens = [
        "expenses",
        "personal",
        "payerOwn",
        "allSettlement",
        "settlementShare"
    ];

    if (settlementScreens.includes(screen) && !mayViewSettlement()) {
        state.screen = "login";
        saveState();
        render();
        toast("모임에 참여한 사용자만 정산 결과를 확인할 수 있어요.");
        return;
    }

    state.screen = screen;
    saveState();
    render();
}

function header(title, back = null, showProfile = false) {
    return `
        <header class="header">
            ${back ? `
                <button class="back-btn"
                    onclick="${back}" aria-label="뒤로가기">
                    ${icon("back", 21)}
                </button>
            ` : ""}

            <h1>${esc(title)}</h1>

            ${showProfile ? `
                <button class="header-profile-btn"
                    onclick="openMyPage()" aria-label="마이페이지">
                    <img src="./img/${getProfileCharacter()}.png"
                        alt="프로필">
                </button>
            ` : ""}
        </header>
    `;
}

function button(
    label, action, type = "primary", disabled = false, id = ""
) {
    return `
        <button type="button" class="btn ${type}"
            onclick="${action}"
            ${disabled ? "disabled" : ""}
            ${id ? `id="${id}"` : ""}>
            ${esc(label)}
        </button>
    `;
}

function bottom(label, action, type = "primary") {
    return `
        <footer class="bottom">
            ${button(label, action, type)}
        </footer>
    `;
}

function openSheet(content, extraClass = "") {
    modalRoot.innerHTML = `
        <div class="sheet-overlay">
            <section class="sheet ${extraClass}"
                role="dialog" aria-modal="true">
                <div class="sheet-handle"></div>
                ${content}
            </section>
        </div>
    `;
}

function sheetHeader(title) {
    return `
        <div class="sheet-header">
            <h2>${esc(title)}</h2>
            <button class="close-btn"
                onclick="closeModal()" aria-label="닫기">
                ${icon("close", 20)}
            </button>
        </div>
    `;
}

function closeModal() {
    modalRoot.innerHTML = "";
}

/* ========================================
   10. 모임 초대
======================================== */

function renderInvite() {
    const titleSize = meeting.name.length > 17 ? 4.4
        : meeting.name.length > 12 ? 5.4
        : meeting.name.length > 10 ? 6.4 : 8;

    app.innerHTML = `
        <main class="screen">
            ${header("모임 초대")}

            <div class="content invite-content">
                <div class="invite-card">
                    <img class="invite-chick"
                        src="./img/light.png" alt="">

                    <div class="envelope-back"></div>

                    <div class="invite-paper">
                        <h2 style="font-size:${titleSize}cqw">
                            ${esc(meeting.name)}
                        </h2>

                        <p>${esc(meeting.host)}님이 모임에 초대했어요.</p>

                        <div class="invite-details">
                            <div class="row">
                                <strong>초대자</strong>
                                <span>${esc(meeting.host)}</span>
                            </div>
                            <div class="row">
                                <strong>참여 인원</strong>
                                <span>${meeting.participantCount}명</span>
                            </div>
                        </div>
                    </div>

                    <div class="envelope-front">
                        <svg viewBox="0 0 365 231"
                            preserveAspectRatio="none"
                            xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="envelopeYellow"
                                    x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#FFE58F"/>
                                    <stop offset="100%" stop-color="#FFDF80"/>
                                </linearGradient>
                                <linearGradient id="envelopeLight"
                                    x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#FFF0BF"/>
                                    <stop offset="100%" stop-color="#FFEBAE"/>
                                </linearGradient>
                            </defs>
                            <path d="M0 28Q0 14 15 4L15 40Z"
                                fill="#FFDA73"/>
                            <path d="M365 28Q365 14 350 4L350 40Z"
                                fill="#FFDA73"/>
                            <path d="M0 26L182.5 158L365 26V210Q365 231 344 231H21Q0 231 0 210Z"
                                fill="url(#envelopeYellow)"
                                stroke="white" stroke-width="1.2"
                                stroke-linejoin="round"/>
                            <path d="M6 225L182.5 97L359 225Q354 231 344 231H21Q11 231 6 225Z"
                                fill="url(#envelopeLight)"
                                stroke="white" stroke-width="1.2"
                                stroke-linejoin="round"/>
                        </svg>
                    </div>

                    <div class="invite-seal"
                        role="img" aria-label="옹기종기"></div>
                </div>
            </div>

            ${bottom("모임 참여하기", "go('login')")}
        </main>
    `;
}

/* ========================================
   11. 간편 로그인
   카카오 = 결제자 / 네이버 = 비결제자
======================================== */

function socialButtons() {
    const providers = [
        {
            name: "kakao",
            label: "카카오로",
            icon: `
                <svg viewBox="0 0 32 32">
                    <path fill="#3C1E1E"
                        d="M16 3C8.3 3 2 7.9 2 14C2 18 4.8 21.5 9 23.4L7.5 29L14 24.8Q15 25 16 25C23.7 25 30 20.1 30 14C30 7.9 23.7 3 16 3Z"/>
                    <text x="16" y="16.8"
                        text-anchor="middle" fill="white"
                        font-size="7" font-weight="700"
                        font-family="Arial">TALK</text>
                </svg>
            `
        },
        {
            name: "naver",
            label: "네이버로",
            icon: `
                <svg viewBox="0 0 32 32">
                    <path fill="white"
                        d="M5 5H12L20 16V5H27V27H20L12 16V27H5Z"/>
                </svg>
            `
        },
        {
            name: "apple",
            label: "Apple로",
            icon: `
                <svg viewBox="0 0 24 24">
                    <path fill="white"
                        d="M17.05 12.54C17.02 9.75 19.33 8.39 19.43 8.33C18.12 6.42 16.09 6.16 15.38 6.13C13.68 5.96 12.03 7.16 11.16 7.16C10.27 7.16 8.93 6.16 7.49 6.19C5.64 6.22 3.9 7.29 2.95 8.95C0.99 12.34 2.45 17.31 4.33 20.05C5.27 21.39 6.38 22.86 7.81 22.81C9.21 22.75 9.73 21.91 11.42 21.91C13.11 21.91 13.58 22.81 15.05 22.78C16.56 22.75 17.5 21.39 18.44 20.02C19.52 18.45 19.96 16.92 19.98 16.84C19.95 16.83 17.08 15.73 17.05 12.54ZM14.28 4.34C15.03 3.4 15.54 2.13 15.4 0.83C14.31 0.88 12.94 1.59 12.15 2.55C11.45 3.37 10.83 4.66 11 5.92C12.23 6.02 13.49 5.29 14.28 4.34Z"/>
                </svg>
            `
        },
        {
            name: "google",
            label: "Google로",
            icon: `
                <svg viewBox="0 0 48 48">
                    <path fill="#4285F4"
                        d="M46 24.5Q46 22 45.6 20H24V28.5H36.3Q35.2 33 31.6 35.3L38.5 40.6Q46 34 46 24.5Z"/>
                    <path fill="#34A853"
                        d="M24 47Q32.7 47 38.5 40.6L31.6 35.3Q28.5 37.5 24 37.5Q14.8 37.5 11.6 28.3L4.5 33.8Q10.5 47 24 47Z"/>
                    <path fill="#FBBC05"
                        d="M11.6 28.3Q10 24 11.6 19.7L4.5 14.2Q0 24 4.5 33.8Z"/>
                    <path fill="#EA4335"
                        d="M24 10.5Q29 10.5 33 14.2L39.7 7.5Q33.5 1 24 1Q10.5 1 4.5 14.2L11.6 19.7Q14.8 10.5 24 10.5Z"/>
                </svg>
            `
        }
    ];

    return `
        <div class="social-list">
            ${providers.map(provider => `
                <button class="social ${provider.name}"
                    onclick="handleSocialAuth('${provider.name}')">
                    <span class="social-icon">${provider.icon}</span>
                    <span>${provider.label} 시작하기</span>
                </button>
            `).join("")}
        </div>
    `;
}

function renderLogin() {
    app.innerHTML = `
        <main class="screen">
            ${header("간편 로그인", "go('invite')")}

            <div class="content auth-content">
                <div class="auth-brand">
                    <span class="typo-logo large"
                        role="img" aria-label="옹기종기"></span>

                    <h2>
                        ${shared?.type === "settlement"
                            ? "정산 결과를 확인해 주세요"
                            : esc(meeting.host) + "님께 초대받은 모임으로"}
                    </h2>

                    <p>${esc(meeting.name)}</p>
                </div>

                ${socialButtons()}

                <div class="auth-guide">
                    <span>처음 이용하나요?</span>
                    <button class="auth-link"
                        onclick="go('signup')">회원가입</button>
                </div>
            </div>
        </main>
    `;
}

function renderSignup() {
    app.innerHTML = `
        <main class="screen">
            ${header("회원가입", "go('login')")}

            <div class="content auth-content">
                <div class="auth-brand">
                    <span class="typo-logo large"
                        role="img" aria-label="옹기종기"></span>
                    <h2>옹기종기에 오신 걸 환영해요</h2>
                    <p>사용할 계정을 선택해 주세요.</p>
                </div>

                ${socialButtons()}

                <div class="auth-guide">
                    <span>이미 가입했나요?</span>
                    <button class="auth-link"
                        onclick="go('login')">로그인</button>
                </div>
            </div>
        </main>
    `;
}

function handleSocialAuth(provider) {
    const route = {
        kakao: { role: "payer", demoId: 1 },
        naver: { role: "member", demoId: 7 }
    }[provider];

    if (shared?.type === "settlement" && shared.unavailable) {
        toast("이 브라우저에서 공유 정산 내역을 찾을 수 없어요.");
        return;
    }

    if (shared?.type === "settlement" &&
        params.has("user") &&
        !accessIds.includes(Number(params.get("user")))) {

        toast("모임에 참여한 사용자만 정산 결과를 확인할 수 있어요.");
        return;
    }

    if (route) {
        const nextViewer = availableMembers.find(person =>
            !isDemo && params.has("user") &&
            person.id === Number(params.get("user"))
        ) || availableMembers.find(
            person => person.id === route.demoId
        ) || (
            route.role === "member"
                ? availableMembers[availableMembers.length - 1]
                : availableMembers[0]
        );

        if (!nextViewer) {
            toast("참여자 정보를 확인해 주세요.");
            return;
        }

        if (viewer.id !== nextViewer.id) {
            state.profile = {
                name: nextViewer.name,
                character: "peep"
            };
        }

        viewer = nextViewer;
        role = route.role;
        storageKey =
            `ongijongi-guest-${meeting.code}-${viewer.id}-${role}`;
    }

    if (viewer.id < 0) {
        toast("참여자 정보를 확인해 주세요.");
        return;
    }

    state.provider = provider;

    if (shared?.type === "settlement") {
        if (!mayViewSettlement()) {
            state.provider = null;
            toast("모임에 참여한 사용자만 정산 결과를 확인할 수 있어요.");
            return;
        }

        refreshPublishedSettlement();
        go(role === "payer" ? "payerOwn" : "personal");
        return;
    }

    go(state.final ? "confirmed" : "availability");
}

/* ========================================
   12. 달력 및 가능한 일정 선택
======================================== */

function calendar() {
    const year = state.calendarYear;
    const month = state.calendarMonth;
    const first = new Date(year, month, 1).getDay();
    const last = new Date(year, month + 1, 0).getDate();

    let cells = weekdays.map(day =>
        `<div class="weekday">${day}</div>`
    ).join("");

    for (let i = 0; i < first; i++) {
        cells += "<div></div>";
    }

    for (let day = 1; day <= last; day++) {
        const date = dateKey(year, month + 1, day);
        const candidate = meeting.dates.includes(date);
        const selected = Object.hasOwn(state.availability, date);

        cells += `
            <button class="day
                ${candidate ? "candidate" : ""}
                ${selected ? "selected" : ""}"
                data-date="${date}"
                aria-pressed="${selected}"
                onclick="toggleGuestDate('${date}')"
                ${candidate ? "" : "disabled"}>
                ${day}
            </button>
        `;
    }

    return `
        <div class="calendar">
            <div class="calendar-header">
                <button class="calendar-arrow"
                    onclick="changeMonth(-1)" aria-label="이전 달">
                    ${icon("back", 17)}
                </button>

                <strong class="calendar-title">
                    ${year}년 ${month + 1}월
                </strong>

                <button class="calendar-arrow"
                    onclick="changeMonth(1)" aria-label="다음 달">
                    ${icon("right", 17)}
                </button>
            </div>

            <div class="calendar-grid">${cells}</div>
        </div>
    `;
}

function changeMonth(amount) {
    const next = new Date(
        state.calendarYear,
        state.calendarMonth + amount,
        1
    );

    state.calendarYear = next.getFullYear();
    state.calendarMonth = next.getMonth();

    $("#guestCalendar").innerHTML = calendar();
    saveState();
}

function renderAvailability() {
    app.innerHTML = `
        <main class="screen">
            ${header("가능한 일정 선택", "go('login')", false)}

            <div class="content availability-content">
                <h2 class="page-title">${esc(meeting.name)}</h2>

                <p class="sub">
                    참석할 수 있는 날짜와 시간을 모두 골라 주세요.
                </p>

                <section class="section">
                    <div class="row">
                        <h3 class="section-title">가능한 날짜를 골라요</h3>
                        <span class="sub">후보 ${meeting.dates.length}일</span>
                    </div>

                    <div id="guestCalendar">${calendar()}</div>
                </section>

                <section class="section">
                    <h3 class="section-title">가능한 시간을 골라요</h3>
                    <div id="guestTimes"></div>
                </section>
            </div>

            <footer class="bottom">
                <p class="selection-count" id="availabilityCount"></p>
                ${button(
                    "일정 제출하기",
                    "submitAvailability()",
                    "primary",
                    true,
                    "submitAvailabilityButton"
                )}
            </footer>
        </main>
    `;

    updateGuestTimes();
}

function toggleGuestDate(date) {
    if (!meeting.dates.includes(date)) return;

    if (Object.hasOwn(state.availability, date)) {
        delete state.availability[date];
    } else {
        state.availability[date] =
            meeting.times[0] === "아무 때나" ? [...meeting.times] : [];
    }

    const element = document.querySelector(
        `#guestCalendar [data-date="${date}"]`
    );

    const selected = Object.hasOwn(state.availability, date);

    if (element) {
        element.classList.toggle("selected", selected);
        element.setAttribute("aria-pressed", selected);
    }

    updateGuestTimes();
}

function toggleGuestTime(date, time) {
    if (!state.availability[date] || !meeting.times.includes(time)) return;

    const selected = state.availability[date];

    if (selected.includes(time)) {
        state.availability[date] = selected.filter(item => item !== time);
    } else {
        selected.push(time);
        selected.sort();
    }

    updateGuestTimes();
}

function toggleGuestAll(date, checked) {
    if (!meeting.dates.includes(date)) return;

    state.availability[date] = checked ? [...meeting.times] : [];
    updateGuestTimes();
}

function updateGuestTimes() {
    const previousScroll = Object.fromEntries(
        Array.from(document.querySelectorAll(".time-options"))
            .map(element => [element.dataset.date, element.scrollLeft])
    );

    const selectedDates = Object.keys(state.availability).sort();

    $("#guestTimes").innerHTML = selectedDates.length
        ? selectedDates.map(date => {
            const selected = state.availability[date];

            return `
                <div class="time-card">
                    <div class="row">
                        <strong>${longDate(date)}</strong>

                        <label class="checkbox-label">
                            <input type="checkbox"
                                ${selected.length === meeting.times.length
                                    ? "checked" : ""}
                                onchange="toggleGuestAll('${date}', this.checked)">
                            이날은 아무 때나
                        </label>
                    </div>

                    <div class="time-options" data-date="${date}">
                        ${meeting.times.map(time => `
                            <button class="time-option
                                ${selected.includes(time) ? "selected" : ""}"
                                onclick="toggleGuestTime('${date}', '${time}')">
                                ${esc(time)}
                            </button>
                        `).join("")}
                    </div>
                </div>
            `;
        }).join("")
        : '<p class="sub" style="margin-top:14px">먼저 가능한 날짜를 선택해 주세요.</p>';

    document.querySelectorAll(".time-options").forEach(element => {
        element.scrollLeft = previousScroll[element.dataset.date] || 0;
    });

    const count = Object.values(state.availability)
        .reduce((sum, list) => sum + list.length, 0);

    $("#availabilityCount").textContent = `선택한 일정 ${count}개`;
    $("#submitAvailabilityButton").disabled = count === 0;

    saveState();
}

function submitAvailability() {
    const answers = Object.fromEntries(
        Object.entries(state.availability)
            .filter(([date, times]) => times.length > 0)
    );

    if (!Object.keys(answers).length) {
        toast("가능한 일정을 선택해 주세요.");
        return;
    }

    state.availability = answers;
    go("submitted");
}

/* ========================================
   13. 일정 응답 완료
======================================== */

function renderSubmitted() {
    app.innerHTML = `
        <main class="screen">
            ${header("일정 응답", "", true)}

            <div class="content response-complete">
                <div class="submitted-hero">
                    <span class="badge submitted-badge">제출 완료</span>

                    <img class="submitted-character"
                        src="./img/peep_invite.png" alt="">

                    <h2 class="submitted-title">
                        가능한 일정을 보냈어요
                    </h2>

                    <p class="submitted-description">
                        확정된 일정은 모임 현황에서 확인할 수 있어요.
                    </p>
                </div>

                <div class="card response-summary">
                    <h3 class="section-title">${esc(meeting.name)}</h3>

                    ${Object.entries(state.availability)
                        .sort()
                        .filter(([date, times]) => times.length)
                        .map(([date, times]) => `
                            <div class="summary-row">
                                <span>${longDate(date)}</span>
                                <strong>
                                    ${times.length === meeting.times.length
                                        ? "후보 시간 모두 가능"
                                        : times.map(esc).join(" · ")}
                                </strong>
                            </div>
                        `).join("")}
                </div>
            </div>

            ${bottom("응답 현황 보기", "openConfirmed()")}
        </main>
    `;
}

/* ========================================
   14. 일정 확정
======================================== */

function openConfirmed() {
    if (state.final) {
        go("confirmed");
        return;
    }

    if (!isDemo) {
        toast("모임장이 일정을 확정하면 확인할 수 있어요.");
        return;
    }

    const availableDates = Object.keys(state.availability)
        .filter(date => state.availability[date].length)
        .sort();

    const date = availableDates.includes("2026-12-26")
        ? "2026-12-26" : availableDates[0];

    const selectedTimes = state.availability[date] || [];

    const time = selectedTimes.includes("19:00")
        ? "19:00" : selectedTimes[0];

    if (!date || !time) {
        toast("가능한 일정을 선택해 주세요.");
        return;
    }

    state.final = {
        date,
        time,
        attendees: state.members.map(person => person.id)
    };

    go("confirmed");
}

/* ========================================
   15. 모임 현황
======================================== */

function renderConfirmed() {
    if (!state.final) {
        go("submitted");
        return;
    }

    const attendees = getAttendees();
    const passed = finalTimePassed(state.final);

    app.innerHTML = `
        <main class="screen">
            ${header("모임 현황", "go('home')", true)}

            <div class="content ticket-content">
                <img class="ticket-chick"
                    src="./img/100_per.webp" alt="">

                <div class="ticket">
                    <div class="ticket-top">
                        <span class="badge">일정 확정</span>
                        <h2>${esc(meeting.name)}</h2>
                        <h3>
                            ${longDate(state.final.date)}
                            ${koreanTime(state.final.time)}
                        </h3>
                        <p>
                            총무 ${esc(meeting.host)}
                            · 참석 ${attendees.length}명
                        </p>
                    </div>

                    <div class="ticket-bottom">
                        <div class="row">
                            <h3>확정 참석자</h3>
                            <strong class="receive">${attendees.length}명</strong>
                        </div>

                        <div class="ticket-members">
                            ${Array.from(
                                { length: Math.ceil(attendees.length / 2) },
                                (_, index) => `
                                    <div class="ticket-member-row">
                                        ${attendees.slice(index * 2, index * 2 + 2)
                                            .map(person => `
                                                <div class="ticket-member">
                                                    <span class="check-circle">✓</span>
                                                    <span class="ticket-member-name">
                                                        ${esc(person.name)}
                                                    </span>
                                                    ${person.id === organizer.id
                                                        ? '<span class="host-badge">총무</span>'
                                                        : ""}
                                                </div>
                                            `).join("")}
                                    </div>
                                `
                            ).join("")}
                        </div>
                    </div>
                </div>
            </div>

            ${passed ? `
                <footer class="bottom">
                    ${button(
                        published || role === "member"
                            ? "정산 내역 보기"
                            : "정산하러 가기",
                        "enterSettlement()"
                    )}
                </footer>
            ` : ""}
        </main>
    `;
}

/* ========================================
   16. 내 모임
======================================== */

function renderMyMeetings() {
    let status = "일정 조율 중";
    let statusButton = "응답 현황 보기";
    let statusClass = "scheduling";

    const hasResponded = Object.values(state.availability)
        .some(times => times.length > 0);

    if (state.final) {
        status = "일정 확정";
        statusButton = "확정된 일정 보기";
        statusClass = "confirmed";
    }

    if (state.final && finalTimePassed(state.final)) {
        status = "정산 중";
        statusClass = "settling";
        statusButton = role === "payer"
            ? "정산하러 가기" : "정산 내역 보기";
    }

    if (state.expenses.length &&
        (published || shared?.type === "settlement" ||
            state.settlementViewed)) {

        status = role === "member" && state.settlementViewed
            ? "정산 완료" : "결과 공유";

        statusButton = "정산 내역 보기";
        statusClass = "result";
    }

    const description = state.final
        ? `${longDate(state.final.date)} · ${getAttendees().length}명`
        : `${meeting.participantCount}명 · ${hasResponded ? "응답 완료" : "응답 전"}`;

    app.innerHTML = `
        <main class="screen participant-home">
            <header class="home-header">
                <span class="typo-logo"
                    role="img" aria-label="옹기종기"></span>

                <button class="home-profile-btn"
                    onclick="openMyPage()" aria-label="마이페이지">
                    <img src="./img/${getProfileCharacter()}.png"
                        alt="프로필">
                </button>
            </header>

            <div class="content my-meetings-content">
                <h2 class="my-meetings-title">내 모임</h2>

                <div class="meeting-search">
                    <svg width="18" height="18"
                        viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="1.8"
                        stroke-linecap="round">
                        <circle cx="10.5" cy="10.5" r="6.5"/>
                        <path d="M16 16L21 21"/>
                    </svg>

                    <input id="meetingSearch" type="search"
                        placeholder="모임 이름 검색"
                        oninput="filterParticipantMeetings(this.value)">
                </div>

                <div class="participant-meeting-list">
                    <article class="card participant-meeting-card"
                        id="participantMeetingCard">

                        <div class="participant-meeting-top">
                            <div class="participant-meeting-icon">
                                ${icon("calendar", 21)}
                            </div>

                            <div class="participant-meeting-info">
                                <h3>${esc(meeting.name)}</h3>
                                <p>${esc(description)}</p>
                            </div>

                            <span class="participant-status participant-${statusClass}">
                                ${status}
                            </span>
                        </div>

                        <div class="participant-meeting-actions">
                            <button class="participant-meeting-action"
                                onclick="openMyMeeting()">
                                ${statusButton}
                            </button>
                        </div>
                    </article>

                    <div id="meetingSearchEmpty"
                        class="meeting-search-empty" hidden>
                        검색 결과가 없어요.
                    </div>
                </div>

                <div class="participant-home-buttons">
                    ${button("새 모임 만들기", "", "primary", true)}
                    ${button("초대 링크로 참여", "openInviteInput()", "secondary")}
                </div>
            </div>
        </main>
    `;
}

function filterParticipantMeetings(value) {
    const query = value.trim().toLowerCase();
    const matched = meeting.name.toLowerCase().includes(query);

    $("#participantMeetingCard").hidden = !matched;
    $("#meetingSearchEmpty").hidden = matched;
}

function openMyMeeting() {
    closeModal();

    if (published) refreshPublishedSettlement();

    if (published || shared?.type === "settlement" ||
        state.settlementViewed) {
        go(role === "payer" ? "payerOwn" : "personal");
        return;
    }

    if (state.final) {
        if (finalTimePassed(state.final)) {
            enterSettlement();
        } else {
            go("confirmed");
        }
        return;
    }

    if (Object.values(state.availability).some(times => times.length)) {
        go("submitted");
        return;
    }

    go("availability");
}

/* ========================================
   17. 마이페이지
======================================== */

function openMyPage() {
    const profileName = state.profile?.name || viewer.name;

    modalRoot.innerHTML = `
        <div class="mypage-overlay">
            <section class="mypage-drawer"
                role="dialog" aria-modal="true"
                aria-label="마이페이지">

                <div class="mypage-header">
                    <h2>마이페이지</h2>
                    <button class="mypage-close"
                        onclick="closeModal()" aria-label="닫기">
                        ${icon("close", 22)}
                    </button>
                </div>

                <div class="mypage-body">
                    <button class="mypage-profile-card"
                        onclick="openProfileSettings()">
                        <img src="./img/${getProfileCharacter()}.png"
                            alt="프로필">

                        <div class="mypage-profile-info">
                            <strong>${esc(profileName)}</strong>
                            <span>프로필 설정</span>
                        </div>

                        ${icon("right", 19)}
                    </button>

                    <nav class="mypage-nav">
                        <button class="mypage-menu active"
                            onclick="go('home')">
                            ${icon("home")}
                            <span>내 모임</span>
                            <span class="mypage-menu-check">${icon("check")}</span>
                        </button>

                        <button class="mypage-menu" disabled>
                            ${icon("plus")}
                            <span>새 모임 만들기</span>
                        </button>

                        <button class="mypage-menu"
                            onclick="openInviteInput()">
                            ${icon("link")}
                            <span>초대 링크로 참여</span>
                        </button>

                        <button class="mypage-menu"
                            onclick="openOrganizerSite()">
                            ${icon("flag")}
                            <span>시작 화면</span>
                        </button>
                    </nav>

                    <div class="mypage-divider"></div>
                    <div class="mypage-section-title">모임 바로가기</div>

                    <div class="mypage-meeting-list">
                        <button class="mypage-menu" onclick="openMyMeeting()">
                            ${icon("calendar")}
                            <span>${esc(meeting.name)}</span>
                        </button>
                    </div>

                    <div class="mypage-divider"></div>
                    <div class="mypage-section-title">계정</div>

                    <button class="mypage-menu logout"
                        onclick="logoutParticipant()">
                        ${icon("logout")}
                        <span>로그아웃</span>
                    </button>
                </div>
            </section>
        </div>
    `;
}

/* ========================================
   18. 프로필 설정
======================================== */

function openProfileSettings() {
    const selectedCharacter = getProfileCharacter();

    modalRoot.innerHTML = `
        <div class="mypage-overlay">
            <section class="mypage-drawer">
                <div class="mypage-header">
                    <h2>프로필 설정</h2>
                    <button class="mypage-close"
                        onclick="openMyPage()" aria-label="닫기">
                        ${icon("close", 22)}
                    </button>
                </div>

                <div class="mypage-body">
                    <div class="profile-edit-preview">
                        <img id="myProfileImage"
                            src="./img/${selectedCharacter}.png"
                            alt="프로필 캐릭터">

                        <strong id="profilePreviewName">
                            ${esc(state.profile?.name || viewer.name)}
                        </strong>
                    </div>

                    <div class="expense-field">
                        <label for="myProfileName">닉네임</label>
                        <input id="myProfileName" class="expense-input"
                            maxlength="10"
                            value="${esc(state.profile?.name || viewer.name)}"
                            oninput="updateProfilePreview(this.value)">
                    </div>

                    <div class="expense-field">
                        <label>프로필 캐릭터</label>

                        <div class="profile-character-list">
                            ${characters.map(character => `
                                <button class="profile-character
                                    ${character === selectedCharacter ? "selected" : ""}"
                                    data-character="${character}"
                                    onclick="changeProfileCharacter('${character}')">
                                    <img src="./img/${character}.png"
                                        alt="${character}">
                                </button>
                            `).join("")}
                        </div>
                    </div>

                    <div class="profile-save">
                        ${button("설정 완료", "saveMyProfile()")}
                    </div>
                </div>
            </section>
        </div>
    `;
}

function updateProfilePreview(name) {
    $("#profilePreviewName").textContent = name.trim() || "닉네임";
}

function changeProfileCharacter(character) {
    if (!characters.includes(character)) return;

    $("#myProfileImage").src = `./img/${character}.png`;

    document.querySelectorAll(".profile-character").forEach(element => {
        element.classList.toggle(
            "selected",
            element.dataset.character === character
        );
    });
}

function saveMyProfile() {
    const name = $("#myProfileName").value.trim();

    if (!name) {
        toast("닉네임을 입력해 주세요.");
        return;
    }

    const selected = document.querySelector(".profile-character.selected");

    state.profile = {
        name,
        character: selected?.dataset.character || "peep"
    };

    saveState();
    render();
    openMyPage();
    toast("프로필을 저장했어요.");
}

/* ========================================
   19. 초대 링크 참여 및 로그아웃
======================================== */

function openInviteInput() {
    openSheet(`
        ${sheetHeader("초대 링크로 참여")}

        <div class="expense-field">
            <label for="inviteLinkInput">초대 링크</label>
            <input id="inviteLinkInput"
                class="expense-input" type="url"
                placeholder="초대 링크를 입력해 주세요">
        </div>

        <div class="profile-save">
            ${button("모임 참여하기", "joinByInviteLink()")}
        </div>
    `);
}

function joinByInviteLink() {
    const value = $("#inviteLinkInput").value.trim();

    try {
        const inviteURL = new URL(value);

        if (!inviteURL.hash.startsWith("#invite=")) {
            throw new Error("Invalid invite");
        }

        const data = JSON.parse(
            decodeURIComponent(inviteURL.hash.slice(8))
        );

        if (typeof data.name !== "string" ||
            !Array.isArray(data.members) ||
            !data.members.length) {

            throw new Error("Invalid data");
        }

        const url = new URL(location.href);
        url.search = "";
        url.hash = inviteURL.hash;

        location.href = url.href;
        location.reload();
    } catch {
        toast("올바른 초대 링크를 입력해 주세요.");
    }
}

function openOrganizerSite(action = "landing") {
    const url = new URL(ORGANIZER_URL);

    if (action === "create") {
        url.hash = "create=" + encodeURIComponent(
            JSON.stringify({
                name: state.profile.name,
                character: getProfileCharacter()
            })
        );
    }

    location.href = url.href;
}

function logoutParticipant() {
    state.provider = null;
    saveState();
    go("login");
    toast("로그아웃했어요.");
}

/* ========================================
   20. 정산 진입
======================================== */

function enterSettlement() {
    if (state.final &&
        !state.final.attendees.includes(viewer.id)) {

        toast("확정 참석자만 정산에 참여할 수 있어요.");
        return;
    }

    if (published) refreshPublishedSettlement();

    if (isDemo && !state.expenses.length) {
        state.expenses = role === "member"
            ? clone(demoExpenses)
            : clone(demoExpenses.filter(
                expense => expense.payer !== viewer.id
            ));

        state.expenses.forEach(ensureRemainder);
    }

    go(role === "payer"
        ? (published || state.settlementViewed ||
            shared?.type === "settlement"
                ? "payerOwn" : "expenses")
        : "personal");
}

/* ========================================
   21. 1인당 부담액 및 차액 안내
======================================== */

function shareAmount(expense) {
    const count = expense.participants.length;

    if (!count) return "—";

    const base = Math.floor(expense.amount / count);

    return expense.amount % count
        ? `${money(base)} ~ ${money(base + 1)}`
        : money(base);
}

function expenseRemainderNotice(expense) {
    const ids = expense.remainderIds || [];

    if (!ids.length) return "";

    const names = ids.map(
        id => esc(getPerson(id).name) + "님"
    ).join(", ");

    return `
        <div class="expense-remainder-notice">
            <h4>귀여운 사람에게 1원 더!</h4>
            <p>
                랜덤으로 뽑힌 ${names}에게
                ${ids.length === 1 ? "1원을" : "1원씩"} 더 배정했어요.
            </p>
        </div>
    `;
}

/* ========================================
   22. 지출 내역
======================================== */

function renderExpenses() {
    state.expenses.forEach(ensureRemainder);

    const total = state.expenses.reduce(
        (sum, expense) => sum + expense.amount, 0
    );

    app.innerHTML = `
        <main class="screen">
            ${header(
                "지출 내역",
                state.final ? "go('confirmed')" : "go('home')",
                true
            )}

            <div class="content
                ${!state.expenses.length ? "expense-empty-content" : ""}">

                <h2 class="page-title">${esc(meeting.name)}</h2>

                ${state.expenses.length ? `
                    <div class="expense-total">
                        <p>총 지출 · ${state.expenses.length}건</p>
                        <h2>${money(total)}</h2>
                    </div>

                    <div class="expense-list">
                        ${state.expenses.map((expense, index) => `
                            <div class="expense-card">
                                <div class="row">
                                    <h3>${index + 1}차 · ${esc(expense.name)}</h3>

                                    ${canEditExpense(expense) ? `
                                        <button class="expense-edit"
                                            onclick="startExpense(${index})">
                                            수정
                                        </button>
                                    ` : ""}
                                </div>

                                <div class="expense-detail-info">
                                    <div>
                                        <p class="expense-payment-info">
                                            ${esc(getPerson(expense.payer).name)}
                                            결제 · ${expense.participants.length}명 부담
                                        </p>

                                        <p class="expense-participant-info">
                                            비용을 나눌 사람 ·
                                            ${expense.participants.map(
                                                id => esc(getPerson(id).name)
                                            ).join(", ")}
                                        </p>
                                    </div>

                                    <strong class="expense-price">
                                        ${money(expense.amount)}
                                    </strong>
                                </div>

                                <div class="expense-individual-price">
                                    <span>1인당 부담액</span>
                                    <strong>${shareAmount(expense)}</strong>
                                </div>

                                ${expenseRemainderNotice(expense)}
                            </div>
                        `).join("")}
                    </div>
                ` : `
                    <div class="expense-empty-message">
                        <h3>아직 등록한 지출이 없어요.</h3>
                        <p class="sub">1차 지출부터 기록해 주세요.</p>
                    </div>
                `}
            </div>

            <footer class="bottom">
                ${canRecordExpense() ? button(
                    "+ 차수 추가",
                    "startExpense()",
                    "secondary",
                    state.expenses.length >= MAX_ROUNDS
                ) : ""}

                ${state.expenses.length >= MAX_ROUNDS
                    ? '<p class="sub round-limit-guide">최대 10차까지 등록할 수 있어요.</p>'
                    : ""}

                ${button(
                    "정산 결과 보기",
                    "go('personal')",
                    "primary",
                    !state.expenses.length
                )}
            </footer>
        </main>
    `;

    saveState();
}

/* ========================================
   23. 지출 입력 및 수정
======================================== */

function startExpense(index = null) {
    if (!canRecordExpense()) return;

    if (index === null && state.expenses.length >= MAX_ROUNDS) {
        toast("최대 10차까지 등록할 수 있어요.");
        return;
    }

    if (index !== null && !canEditExpense(state.expenses[index])) {
        toast("본인 결제 내역만 수정할 수 있어요.");
        return;
    }

    editingExpense = index;
    addingPerson = false;
    draftPeople = clone(state.members);

    expenseDraft = index === null
        ? {
            name: "",
            amount: 0,
            payer: null,
            participants: [],
            remainderIds: []
        }
        : clone(state.expenses[index]);

    draftEligibleIds = new Set([
        ...getAttendees().map(person => person.id),
        ...state.expenses.flatMap(expense =>
            [expense.payer, ...expense.participants]
        ),
        ...expenseDraft.participants
    ]);

    renderExpenseForm();
}

function expensePeople() {
    return draftPeople.filter(
        person => draftEligibleIds.has(person.id)
    );
}

/* ========================================
   24. 결제자 드롭다운
======================================== */

function expensePayerOptions() {
    const people = editingExpense !== null && !isOrganizer()
        ? expensePeople().filter(person => person.id === viewer.id)
        : expensePeople();

    return people.map(person => `
        <button type="button"
            class="expense-payer-option
                ${expenseDraft.payer === person.id ? "selected" : ""}"
            data-payer-id="${person.id}"
            aria-pressed="${expenseDraft.payer === person.id}"
            onclick="updateExpensePayer(${person.id})">
            ${esc(person.name)}
        </button>
    `).join("");
}

function expensePayerDropdown() {
    const person = draftPeople.find(
        person => person.id === expenseDraft.payer
    );

    return `
        <div class="expense-payer-dropdown">
            <button type="button"
                class="expense-input expense-payer-trigger"
                id="expensePayerTrigger"
                aria-controls="expensePayerMenu"
                aria-expanded="false"
                onclick="toggleExpensePayerMenu()">

                <span id="expensePayerLabel">
                    ${person ? esc(person.name) : "이름 선택"}
                </span>

                ${icon("right", 18)}
            </button>

            <div id="expensePayerMenu"
                class="expense-payer-menu" hidden>
                ${expensePayerOptions()}
            </div>
        </div>
    `;
}

function toggleExpensePayerMenu() {
    const menu = $("#expensePayerMenu");
    const trigger = $("#expensePayerTrigger");

    if (!menu || !trigger) return;

    menu.hidden = !menu.hidden;
    trigger.setAttribute("aria-expanded", String(!menu.hidden));
}

function closeExpensePayerMenu() {
    const menu = $("#expensePayerMenu");
    const trigger = $("#expensePayerTrigger");

    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute("aria-expanded", "false");
}

function updateExpensePayer(id) {
    if (!canRecordExpense() || !expenseDraft) return;

    if (editingExpense !== null &&
        !isOrganizer() && id !== viewer.id) return;

    const person = expensePeople().find(item => item.id === id);

    if (!person) return;

    expenseDraft.payer = id;

    $("#expensePayerLabel").textContent = person.name;

    document.querySelectorAll(".expense-payer-option").forEach(element => {
        const checked = Number(element.dataset.payerId) === id;
        element.classList.toggle("selected", checked);
        element.setAttribute("aria-pressed", String(checked));
    });

    closeExpensePayerMenu();
    updateExpensePreview();
}

/* ========================================
   25. 지출 입력 바텀시트
======================================== */

function renderExpenseForm() {
    const draft = expenseDraft;
    const people = expensePeople();

    const round = editingExpense === null
        ? state.expenses.length + 1
        : editingExpense + 1;

    openSheet(`
        <div class="expense-sheet">
            ${sheetHeader(
                `${round}차 지출 ${editingExpense === null ? "입력" : "수정"}`
            )}

            ${!state.expenses.length ? `
                <p class="expense-sheet-guide">
                    1차를 저장하면 2차를 추가할 수 있어요.
                </p>
            ` : ""}

            <div class="expense-field">
                <label for="expenseName">지출 이름</label>
                <input id="expenseName" class="expense-input"
                    placeholder="예. 저녁 식사" maxlength="50"
                    value="${esc(draft.name)}"
                    oninput="updateExpenseName(this.value)">
            </div>

            <div class="expense-field">
                <label for="expenseAmount">결제 금액</label>

                <div class="expense-amount-box">
                    <input id="expenseAmount" class="expense-input"
                        inputmode="numeric" placeholder="0"
                        value="${draft.amount
                            ? draft.amount.toLocaleString("ko-KR") : ""}"
                        oninput="updateExpenseAmount(this)">
                    <span>원</span>
                </div>
            </div>

            <div class="expense-field">
                <label>결제자</label>
                ${expensePayerDropdown()}
            </div>

            <div class="expense-members">
                <div class="row">
                    <div class="expense-members-title">
                        비용을 나눌 사람
                        <strong id="expenseSelectedCount">
                            ${draft.participants.length}/${people.length}명
                        </strong>
                    </div>

                    <button type="button" class="expense-select-all"
                        onclick="selectAllPeople()">
                        ${draft.participants.length === people.length
                            ? "전체 해제" : "전체 선택"}
                    </button>
                </div>

                <p class="expense-members-guide">
                    확정된 일정의 참석자 ${getAttendees().length}명을 불러왔어요.
                </p>

                <div class="expense-member-grid">
                    ${people.map(person => `
                        <button type="button"
                            class="expense-person-chip
                                ${draft.participants.includes(person.id)
                                    ? "selected" : ""}"
                            data-person-id="${person.id}"
                            aria-pressed="${draft.participants.includes(person.id)}"
                            onclick="toggleExpensePerson(${person.id})">
                            ${esc(person.name)}
                        </button>
                    `).join("")}
                </div>

                ${!isOrganizer() ? "" : addingPerson ? `
                    <div class="expense-extra-person">
                        <label for="extraPersonName">이름</label>
                        <div class="row">
                            <input id="extraPersonName"
                                class="expense-input"
                                placeholder="이름 입력" maxlength="30">
                            <button type="button"
                                onclick="addExpensePerson()">추가</button>
                        </div>
                    </div>
                ` : `
                    <button type="button" class="expense-add-person"
                        onclick="openAddPerson()">
                        ${icon("plus", 15)} 인원 추가
                    </button>
                `}
            </div>

            <div class="expense-share-preview">
                <span>1인당 부담액</span>
                <strong id="expenseShareAmount">
                    ${shareAmount(draft)}
                </strong>
            </div>

            ${button(
                "저장하기",
                "saveExpense()",
                "primary",
                !validExpenseDraft(),
                "saveExpenseButton"
            )}
        </div>
    `);
}

/* ========================================
   26. 지출 입력 데이터 처리
======================================== */

function updateExpenseName(value) {
    expenseDraft.name = value;
    updateExpensePreview();
}

function updateExpenseAmount(input) {
    const digits = input.value.replace(/\D/g, "");

    expenseDraft.amount = Math.min(
        Number(digits || 0), 999999999
    );

    input.value = expenseDraft.amount
        ? expenseDraft.amount.toLocaleString("ko-KR") : "";

    updateExpensePreview();
}

function validExpenseDraft() {
    return Boolean(
        expenseDraft &&
        expenseDraft.name.trim() &&
        Number.isSafeInteger(expenseDraft.amount) &&
        expenseDraft.amount > 0 &&
        draftPeople.some(person => person.id === expenseDraft.payer) &&
        expenseDraft.participants.length
    );
}

function updateExpensePreview() {
    if (!expenseDraft) return;

    const share = $("#expenseShareAmount");
    const save = $("#saveExpenseButton");

    if (share) share.textContent = shareAmount(expenseDraft);
    if (save) save.disabled = !validExpenseDraft();
}

/* ========================================
   27. 부담 인원 선택
   화면 재렌더링 없이 버튼만 변경
======================================== */

function toggleExpensePerson(id) {
    if (!canRecordExpense() ||
        !expenseDraft ||
        !draftEligibleIds.has(id)) return;

    const selected = expenseDraft.participants;

    expenseDraft.participants = selected.includes(id)
        ? selected.filter(personId => personId !== id)
        : [...selected, id];

    updateExpenseSelection();
}

function selectAllPeople() {
    if (!canRecordExpense() || !expenseDraft) return;

    const people = expensePeople();

    expenseDraft.participants =
        expenseDraft.participants.length === people.length
            ? [] : people.map(person => person.id);

    updateExpenseSelection();
}

function updateExpenseSelection() {
    if (!expenseDraft) return;

    const people = expensePeople();
    const selected = expenseDraft.participants;

    document.querySelectorAll(".expense-person-chip").forEach(element => {
        const checked = selected.includes(Number(element.dataset.personId));

        element.classList.toggle("selected", checked);
        element.setAttribute("aria-pressed", String(checked));
    });

    const count = $("#expenseSelectedCount");

    if (count) {
        count.textContent = `${selected.length}/${people.length}명`;
    }

    const all = $(".expense-select-all");

    if (all) {
        all.textContent = selected.length === people.length
            ? "전체 해제" : "전체 선택";
    }

    updateExpensePreview();
}

/* ========================================
   28. 인원 추가
   생성자 권한
======================================== */

function openAddPerson() {
    if (!isOrganizer() || !expenseDraft || addingPerson) return;

    const addButton = $(".expense-add-person");

    if (!addButton) return;

    addingPerson = true;

    addButton.outerHTML = `
        <div class="expense-extra-person">
            <label for="extraPersonName">이름</label>

            <div class="row">
                <input id="extraPersonName" class="expense-input"
                    placeholder="이름 입력" maxlength="30">

                <button type="button" onclick="addExpensePerson()">
                    추가
                </button>
            </div>
        </div>
    `;
}

function addExpensePerson() {
    if (!isOrganizer() || !expenseDraft) return;

    const input = $("#extraPersonName");
    const grid = $(".expense-member-grid");
    const addArea = $(".expense-extra-person");

    if (!input || !grid || !addArea) return;

    const name = input.value.trim();

    if (!name) {
        toast("이름을 입력해 주세요.");
        return;
    }

    if (draftPeople.some(person => person.name === name)) {
        toast("이미 등록된 참여자예요.");
        return;
    }

    const id = Math.max(-1, ...draftPeople.map(person => person.id)) + 1;

    draftPeople.push({ id, name });
    draftEligibleIds.add(id);
    expenseDraft.participants.push(id);

    const chip = document.createElement("button");

    chip.type = "button";
    chip.className = "expense-person-chip selected";
    chip.dataset.personId = id;
    chip.textContent = name;
    chip.setAttribute("aria-pressed", "true");
    chip.onclick = () => toggleExpensePerson(id);

    grid.appendChild(chip);

    const menu = $("#expensePayerMenu");

    if (menu) menu.innerHTML = expensePayerOptions();

    addingPerson = false;

    addArea.outerHTML = `
        <button type="button" class="expense-add-person"
            onclick="openAddPerson()">
            ${icon("plus", 15)} 인원 추가
        </button>
    `;

    updateExpenseSelection();
}

/* ========================================
   29. 지출 저장
======================================== */

function saveExpense() {
    if (!canRecordExpense() || !validExpenseDraft()) {
        toast("입력 항목을 확인해 주세요.");
        return;
    }

    if (editingExpense === null &&
        state.expenses.length >= MAX_ROUNDS) {

        toast("최대 10차까지 등록할 수 있어요.");
        return;
    }

    if (editingExpense !== null &&
        (!canEditExpense(state.expenses[editingExpense]) ||
        (!isOrganizer() && expenseDraft.payer !== viewer.id))) {

        toast("본인 결제 내역만 수정할 수 있어요.");
        return;
    }

    const expense = {
        ...clone(expenseDraft),
        name: expenseDraft.name.trim(),
        payer: expenseDraft.payer
    };

    ensureRemainder(expense);
    state.members = clone(draftPeople);

    if (editingExpense === null) {
        state.expenses.push(expense);
    } else {
        state.expenses[editingExpense] = expense;
    }

    expenseDraft = null;
    editingExpense = null;
    state.settlementViewed = published;

    if (published && !publishSettlement()) {
        go("expenses");
        toast("공유 내역 갱신에 실패했어요.");
        return;
    }

    go("expenses");
    toast("지출 내역을 저장했어요.");
}

/* ========================================
   30. 균등 정산 및 상계 계산
======================================== */

function calculateSettlement() {
    const ids = state.members.map(person => person.id);
    const paid = {};
    const burden = {};
    const debts = {};

    ids.forEach(id => {
        paid[id] = 0;
        burden[id] = 0;
        debts[id] = {};

        ids.forEach(other => {
            debts[id][other] = 0;
        });
    });

    state.expenses.forEach(ensureRemainder);

    const expenses = normalizeExpenses(state.expenses, state.members);

    expenses.forEach(expense => {
        const people = expense.participants;

        paid[expense.payer] += expense.amount;

        const base = Math.floor(expense.amount / people.length);
        const remainderIds = new Set(expense.remainderIds);

        people.forEach(id => {
            const share = base + (remainderIds.has(id) ? 1 : 0);

            burden[id] += share;

            if (id !== expense.payer) {
                debts[id][expense.payer] += share;
            }
        });
    });

    const transfers = [];
    const offsets = [];

    for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
            const a = ids[i];
            const b = ids[j];

            const ab = debts[a][b];
            const ba = debts[b][a];
            const difference = ab - ba;

            if (ab > 0 && ba > 0) {
                offsets.push({ a, b, ab, ba, difference });
            }

            if (difference > 0) {
                transfers.push({
                    from: a,
                    to: b,
                    amount: difference
                });
            } else if (difference < 0) {
                transfers.push({
                    from: b,
                    to: a,
                    amount: Math.abs(difference)
                });
            }
        }
    }

    return {
        paid,
        burden,
        debts,
        transfers,
        offsets,
        total: Object.values(paid).reduce(
            (sum, value) => sum + value, 0
        )
    };
}

/* ========================================
   31. 참석 차수 및 개인별 부담액
======================================== */

function guestRoundDetails(result) {
    const rounds = normalizeExpenses(state.expenses, state.members)
        .map((expense, index) => {
            if (!expense.participants.includes(viewer.id)) return null;

            const amount = Math.floor(
                expense.amount / expense.participants.length
            ) + (expense.remainderIds.includes(viewer.id) ? 1 : 0);

            return {
                round: index + 1,
                name: expense.name,
                amount
            };
        }).filter(Boolean);

    return `
        <section class="card guest-round-card">
            <h3 class="section-title">
                참석 차수
                <span>${rounds.length}개</span>
            </h3>

            ${rounds.length ? rounds.map(item => `
                <div class="summary-row">
                    <span>${item.round}차 · ${esc(item.name)}</span>
                    <strong>${money(item.amount)}</strong>
                </div>
            `).join("") : '<p class="sub">부담할 차수가 없어요.</p>'}

            <div class="summary-row guest-round-total">
                <strong>개인별 부담액</strong>
                <strong>${money(result.burden[viewer.id] || 0)}</strong>
            </div>
        </section>
    `;
}

function settlementAccordionRows(items, side, emptyText) {
    return items.length ? items.map(item => `
        <div class="settlement-money-row">
            <span>${esc(getPerson(item.personId).name)}${side}</span>
            <strong>${money(item.amount)}</strong>
        </div>
    `).join("") : `<p class="sub">${emptyText}</p>`;
}

/* ========================================
   32. 결제자 전체 정산 결과
   본인 항목만 기본 펼침
======================================== */

function renderPayerSettlement(result) {
    const people = state.members.filter(person =>
        !state.final ||
        state.final.attendees.includes(person.id) ||
        state.expenses.some(expense =>
            expense.payer === person.id ||
            expense.participants.includes(person.id)
        )
    );

    const cards = people.map(person => {
        const id = person.id;

        const send = people.filter(p =>
            p.id !== id && result.debts[id]?.[p.id] > 0
        ).map(p => ({
            personId: p.id,
            amount: result.debts[id][p.id]
        }));

        const receive = people.filter(p =>
            p.id !== id && result.debts[p.id]?.[id] > 0
        ).map(p => ({
            personId: p.id,
            amount: result.debts[p.id][id]
        }));

        const finalSend = result.transfers
            .filter(item => item.from === id)
            .map(item => ({
                personId: item.to,
                amount: item.amount
            }));

        const finalReceive = result.transfers
            .filter(item => item.to === id)
            .map(item => ({
                personId: item.from,
                amount: item.amount
            }));

        const offsets = result.offsets.filter(
            item => item.a === id || item.b === id
        );

        return `
            <details class="settlement-person-accordion"
                name="settlement-person"
                ${id === viewer.id ? "open" : ""}>

                <summary class="settlement-accordion-header">
                    <strong>${esc(person.name)}</strong>
                    ${icon("right", 17)}
                </summary>

                <div class="settlement-accordion-body">
                    <p class="settlement-before-title">상계 전 내역</p>

                    <div class="settlement-money-group">
                        <h4>보낼 금액</h4>
                        ${settlementAccordionRows(send, "에게", "보낼 금액 없음")}
                    </div>

                    <div class="settlement-money-group">
                        <h4>받을 금액</h4>
                        ${settlementAccordionRows(receive, "에게서", "받을 금액 없음")}
                    </div>

                    <div class="settlement-final">
                        <h4>최종 송금 내역</h4>

                        ${finalSend.length
                            ? settlementAccordionRows(finalSend, "에게 보내기", "")
                            : ""}

                        ${finalReceive.length
                            ? settlementAccordionRows(finalReceive, "에게서 받기", "")
                            : ""}

                        ${!finalSend.length && !finalReceive.length
                            ? "<p>주고받을 금액이 없어요.</p>" : ""}

                        ${offsets.map(item => `
                            <p class="settlement-offset">
                                상계 차액 ·
                                ${item.difference === 0
                                    ? "서로 보낼 금액 없음"
                                    : esc(getPerson(
                                        item.difference > 0 ? item.a : item.b
                                    ).name) + " → " + esc(getPerson(
                                        item.difference > 0 ? item.b : item.a
                                    ).name) + " " + money(Math.abs(item.difference))}
                            </p>
                        `).join("")}
                    </div>
                </div>
            </details>
        `;
    }).join("");

    app.innerHTML = `
        <main class="screen">
            ${header("정산 결과", "go('expenses')", true)}

            <div class="content settlement-result-content payer-settlement-content">
                <h2 class="page-title">${esc(meeting.name)}</h2>

                <div class="settlement-result-heading">
                    <span>정산 결과</span>
                    <span class="badge">결제자</span>
                </div>

                ${state.expenses.length
                    ? `<div class="settlement-accordion-list">${cards}</div>`
                    : '<div class="card center"><h3>아직 정산 내역이 없어요.</h3></div>'}
            </div>

            <footer class="bottom">
                ${button(
                    "전체 정산 내역",
                    "openAllSettlement()",
                    "secondary",
                    !state.expenses.length
                )}

                ${button("결제 내역 수정", "editMyExpenses()", "secondary")}

                ${button(
                    "공유하기",
                    "openGuestSettlementShare()",
                    "primary",
                    !state.expenses.length
                )}
            </footer>
        </main>
    `;
}

function renderPersonal() {
    if (role === "payer") {
        renderPayerSettlement(calculateSettlement());
        return;
    }

    renderOwnSettlement();
}

/* ========================================
   33. 개인 정산 결과
======================================== */

function renderOwnSettlement() {
    const result = calculateSettlement();
    const ownPayer = role === "payer";
    const id = viewer.id;
    const paid = result.paid[id] || 0;

    const send = state.members.filter(person =>
        person.id !== id && result.debts[id]?.[person.id] > 0
    ).map(person => ({
        personId: person.id,
        amount: result.debts[id][person.id]
    }));

    const receive = state.members.filter(person =>
        person.id !== id && result.debts[person.id]?.[id] > 0
    ).map(person => ({
        personId: person.id,
        amount: result.debts[person.id][id]
    }));

    const finalSend = result.transfers.filter(item => item.from === id);
    const finalReceive = result.transfers.filter(item => item.to === id);
    const offsets = result.offsets.filter(item =>
        item.a === id || item.b === id
    );

    app.innerHTML = `
        <main class="screen">
            ${header("정산 결과", "go('home')", true)}

            <div class="content settlement-result-content">
                <h2 class="page-title">${esc(meeting.name)}</h2>

                <div class="settlement-result-heading">
                    <span>정산 결과</span>
                    <span class="badge green">내 결과</span>
                </div>

                ${state.expenses.length ? `
                    ${ownPayer ? "" : guestRoundDetails(result)}

                    <section class="settlement-person-card">
                        <h3>${esc(viewer.name)}님의 정산 결과</h3>

                        <p class="og-paid">
                            ${esc(viewer.name)}님은 이번 모임에서
                            ${money(paid)}을 결제했어요.
                        </p>

                        <p class="settlement-before-title">상계 전 내역</p>

                        <div class="settlement-money-group">
                            <h4>보낼 금액</h4>
                            ${settlementAccordionRows(send, "에게", "보낼 금액 없음")}
                        </div>

                        <div class="settlement-money-group">
                            <h4>받을 금액</h4>
                            ${settlementAccordionRows(receive, "에게서", "받을 금액 없음")}
                        </div>

                        <div class="settlement-final">
                            <h4>최종 송금 내역</h4>

                            ${finalSend.map(item => `
                                <p>
                                    ${esc(getPerson(item.to).name)}님에게
                                    <strong>${money(item.amount)}</strong>을 보내면 돼요.
                                </p>
                            `).join("")}

                            ${finalReceive.map(item => `
                                <p>
                                    ${esc(getPerson(item.from).name)}님에게서
                                    <strong>${money(item.amount)}</strong>을 받으면 돼요.
                                </p>
                            `).join("")}

                            ${!finalSend.length && !finalReceive.length
                                ? "<p>주고받을 금액이 없어요.</p>" : ""}

                            <p class="settlement-offset">
                                ${offsets.length
                                    ? (!ownPayer
                                        ? "서로 주고받을 금액을 상계했어요."
                                        : offsets.map(item =>
                                            item.difference === 0
                                                ? "상계 차액 · 서로 보낼 금액 없음"
                                                : "상계 차액 · " +
                                                    esc(getPerson(
                                                        item.difference > 0 ? item.a : item.b
                                                    ).name) + "가 " +
                                                    esc(getPerson(
                                                        item.difference > 0 ? item.b : item.a
                                                    ).name) + "에게 " +
                                                    money(Math.abs(item.difference))
                                        ).join(" · "))
                                    : "상계 내역 없음"}
                            </p>
                        </div>
                    </section>
                ` : `
                    <div class="card center">
                        <h3>아직 정산 내역이 없어요.</h3>
                        <p class="sub" style="margin-top:8px">
                            정산 내역이 등록되면 확인할 수 있어요.
                        </p>
                    </div>
                `}
            </div>

            <footer class="bottom">
                ${button(
                    "전체 정산 내역",
                    "openAllSettlement()",
                    "secondary",
                    !state.expenses.length
                )}

                ${role === "payer" && state.expenses.length
                    ? button("내 결제 내역 수정", "editMyExpenses()", "secondary")
                    : ""}

                ${role === "member" && state.expenses.length
                    ? button("정산 완료", "completeGuestSettlement()", "primary")
                    : ""}
            </footer>
        </main>
    `;
}

/* ========================================
   34. 내 결제 내역 수정
======================================== */

function editMyExpenses() {
    if (role !== "payer") return;

    go("expenses");

    const owned = state.expenses.map((expense, index) =>
        canEditExpense(expense) ? index : -1
    ).filter(index => index >= 0);

    if (owned.length === 1) {
        startExpense(owned[0]);
    }
}

/* ========================================
   35. 전체 정산 내역
   독립 페이지
======================================== */

let allSettlementBack = "personal";

function openAllSettlement() {
    allSettlementBack = state.screen === "payerOwn"
        ? "payerOwn" : "personal";

    go("allSettlement");
}

function renderAllSettlement() {
    const result = calculateSettlement();

    const groups = state.members.map(person => {
        const items = result.transfers.filter(
            item => item.to === person.id
        );

        return {
            person,
            items,
            total: items.reduce(
                (sum, item) => sum + item.amount, 0
            )
        };
    }).filter(group => group.items.length);

    const example = result.offsets[0];

    app.innerHTML = `
        <main class="screen">
            ${header(
                "전체 정산 내역",
                "go('" + allSettlementBack + "')"
            )}

            <div class="content all-settlement-content">
                <div class="all-settlement-total row">
                    <div>
                        <h3>모임 전체 지출</h3>
                        <p>${esc(meeting.name)}</p>
                    </div>

                    <strong>${money(result.total)}</strong>
                </div>

                <h3 class="all-settlement-heading">최종 송금 내역</h3>
                <p class="sub">
                    서로 주고받을 돈을 빼고 남은 금액이에요.
                </p>

                ${groups.map(group => `
                    <div class="all-transfer-card">
                        <div class="row">
                            <strong>${esc(group.person.name)}님이 받아요</strong>
                            <strong>총 ${money(group.total)}</strong>
                        </div>

                        <div class="transfer-chips">
                            ${group.items.map(item => `
                                <div class="transfer-chip">
                                    ${esc(getPerson(item.from).name)}
                                    <strong>${money(item.amount)}</strong>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                `).join("")}

                ${!groups.length
                    ? '<p class="sub" style="padding:12px 0">송금할 금액이 없어요.</p>'
                    : ""}

                ${example ? `
                    <div class="offset-example">
                        <h4>차액 계산 예시</h4>

                        <p>
                            ${esc(getPerson(example.a).name)}
                            → ${esc(getPerson(example.b).name)}
                            ${money(example.ab)}
                            /
                            ${esc(getPerson(example.b).name)}
                            → ${esc(getPerson(example.a).name)}
                            ${money(example.ba)}
                        </p>

                        <strong>
                            ${example.difference === 0
                                ? "서로 보낼 금액이 없어요."
                                : example.difference > 0
                                    ? `${esc(getPerson(example.a).name)}님이
                                        ${esc(getPerson(example.b).name)}님에게
                                        ${money(example.difference)}만 보내요.`
                                    : `${esc(getPerson(example.b).name)}님이
                                        ${esc(getPerson(example.a).name)}님에게
                                        ${money(Math.abs(example.difference))}만 보내요.`}
                        </strong>
                    </div>
                ` : '<div style="height:20px"></div>'}

                <h3 class="all-settlement-heading">참여자별 금액</h3>

                <p class="sub">
                    내 이름을 찾아 먼저 낸 돈과 부담할 돈을 비교해요.
                </p>

                <div class="personal-money-grid">
                    ${state.members.map(person => `
                        <div class="personal-money-card">
                            <h4>${esc(person.name)}</h4>

                            <div class="row">
                                <span>먼저 낸 금액</span>
                                <strong>${money(result.paid[person.id])}</strong>
                            </div>

                            <div class="row">
                                <span>부담할 금액</span>
                                <strong>${money(result.burden[person.id])}</strong>
                            </div>
                        </div>
                    `).join("")}
                </div>
            </div>
        </main>
    `;
}

/* ========================================
   36. 비결제자 정산 완료
======================================== */

function completeGuestSettlement() {
    if (role !== "member" || !state.expenses.length) return;

    state.settlementViewed = true;
    go("home");
    toast("정산이 완료되었어요.");
}

/* ========================================
   37. 정산 결과 공유 바텀시트
   링크 공유만 제공
======================================== */

function openGuestSettlementShare() {
    if (role !== "payer" || !state.expenses.length) return;

    openSheet(`
        ${sheetHeader("정산 결과 공유")}

        <div class="guest-share-options guest-share-single">
            <button type="button"
                class="guest-share-option"
                onclick="shareGuestLink()">

                <span class="guest-share-icon">
                    ${icon("link", 27)}
                </span>

                <strong>링크로 공유</strong>
                <p>최신 내역 링크 보내기</p>
            </button>
        </div>
    `);
}

function guestSettlementLink() {
    const url = new URL(location.href);

    url.search = "";
    url.hash = "settlement=" + encodeURIComponent(
        JSON.stringify({ code: String(meeting.code) })
    );

    return url.href;
}

async function copyGuestSettlementLink() {
    const link = guestSettlementLink();

    try {
        await navigator.clipboard.writeText(link);
        return true;
    } catch {
        const field = document.createElement("textarea");

        field.value = link;
        field.style.cssText =
            "position:fixed;left:-9999px;top:0;opacity:0";

        document.body.appendChild(field);
        field.select();

        let copied = false;

        try {
            copied = document.execCommand("copy");
        } catch {}

        field.remove();

        if (!copied) {
            window.prompt("정산 링크를 복사해 주세요.", link);
        }

        return copied;
    }
}

async function shareGuestLink() {
    if (role !== "payer" || !state.expenses.length) return;

    if (!publishSettlement()) {
        toast("정산 내역을 저장하지 못했어요.");
        return;
    }

    if (!(await copyGuestSettlementLink())) return;

    state.settlementViewed = true;

    go("settlementShare");
    toast("링크가 복사되었습니다");
}

async function sendGuestSettlementLink() {
    if (role !== "payer" || !state.expenses.length) return;

    if (navigator.share) {
        try {
            await navigator.share({
                title: meeting.name,
                text: "옹기종기 정산 결과",
                url: guestSettlementLink()
            });

            toast("공유가 완료되었습니다");
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
        }
    }

    if (await copyGuestSettlementLink()) {
        toast("공유가 완료되었습니다");
    }
}

/* ========================================
   38. 정산 결과 공유 완료 화면
======================================== */

function renderGuestSettlementShare() {
    if (role !== "payer" || !state.settlementViewed) {
        go("personal");
        return;
    }

    app.innerHTML = `
        <main class="screen">
            ${header("정산 결과 공유", "go('personal')")}

            <div class="content guest-share-content">
                <div class="guest-share-heading">
                    <h2>정산 링크를 복사했어요!</h2>

                    <p class="sub">
                        참석자에게 링크를 보내 주세요.
                    </p>
                </div>

                <canvas id="guestReceiptCanvas"
                    aria-label="정산 결과 영수증"></canvas>
            </div>

            <footer class="bottom">
                ${button("공유하기", "sendGuestSettlementLink()")}
                ${button("모임 홈으로", "go('home')", "secondary")}
            </footer>
        </main>
    `;

    drawGuestReceipt();
}

/* ========================================
   39. 영수증 이미지 생성
======================================== */

function loadGuestReceiptAsset(src) {
    return new Promise(resolve => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
}

async function drawGuestReceipt() {
    const canvas = $("#guestReceiptCanvas");

    if (!canvas) return;

    try {
        const [chick, logo] = await Promise.all([
            loadGuestReceiptAsset("./img/light.png"),
            loadGuestReceiptAsset("./img/logo.fin.png")
        ]);

        if (!canvas.isConnected) return;

        const result = calculateSettlement();

        const W = 365;
        const H = 490;
        const scale = 3;

        canvas.width = W * scale;
        canvas.height = H * scale;

        const ctx = canvas.getContext("2d");

        if (!ctx) throw new Error("Canvas unavailable");

        ctx.scale(scale, scale);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, W, H);

        function box(x, y, w, h, r, color) {
            ctx.beginPath();

            if (typeof ctx.roundRect === "function") {
                ctx.roundRect(x, y, w, h, r);
            } else {
                ctx.rect(x, y, w, h);
            }

            ctx.fillStyle = color;
            ctx.fill();
        }

        function write(
            value, x, y, size, weight = 400, align = "left"
        ) {
            ctx.fillStyle = "#211B11";
            ctx.font = `${weight} ${size}px 'Noto Sans KR', sans-serif`;
            ctx.textAlign = align;
            ctx.fillText(String(value), x, y, 260);
        }

        function dashed(y) {
            ctx.beginPath();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = "#B9B2AA";
            ctx.lineWidth = 1;
            ctx.moveTo(56, y);
            ctx.lineTo(309, y);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        box(0, 112, 365, 132, 40, "#FFCE58");
        box(26, 172, 313, 18, 9, "#45200A");

        ctx.beginPath();
        ctx.arc(322, 137, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#FFF1C5";
        ctx.fill();

        if (chick && chick.naturalWidth && chick.naturalHeight) {
            const chickScale = Math.min(
                321 / chick.naturalWidth,
                132 / chick.naturalHeight
            );

            const cw = chick.naturalWidth * chickScale;
            const ch = chick.naturalHeight * chickScale;

            ctx.drawImage(
                chick,
                (W - cw) / 2,
                130 - ch,
                cw,
                ch
            );
        }

        ctx.beginPath();
        ctx.moveTo(34, 181);
        ctx.lineTo(331, 181);
        ctx.lineTo(331, 473);

        for (let i = 19; i >= 0; i--) {
            ctx.lineTo(
                34 + 297 * i / 20,
                473 + (i % 2 ? 9 : 0)
            );
        }

        ctx.closePath();
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();

        ctx.strokeStyle = "#B9ACA5";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        write(meeting.name, W / 2, 253, 23, 700, "center");

        dashed(271);

        /* 실제 정산 인원 */
        const count = new Set(
            state.expenses.flatMap(expense => [
                expense.payer,
                ...expense.participants
            ])
        ).size;

        write("정산 인원", 70, 315, 17);
        write(count + "명", 295, 315, 17, 500, "right");

        /* 실제 총 지출 */
        write("총 지출", 70, 352, 17);
        write(money(result.total), 295, 352, 21, 700, "right");

        dashed(376);

        if (logo && logo.naturalWidth && logo.naturalHeight) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(W / 2 - 29, 393, 58, 58);
            ctx.clip();

            const logoWidth = 128;
            const logoHeight =
                logo.naturalHeight * logoWidth / logo.naturalWidth;

            ctx.drawImage(
                logo,
                (W - logoWidth) / 2,
                422 - logoHeight / 2,
                logoWidth,
                logoHeight
            );

            ctx.restore();
        } else {
            ctx.fillStyle = "#E77217";
            ctx.font = "700 20px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("옹기종기", W / 2, 428);
        }
    } catch {
        if (!canvas.isConnected) return;

        const result = calculateSettlement();

        const count = new Set(state.expenses.flatMap(
            expense => [expense.payer, ...expense.participants]
        )).size;

        canvas.outerHTML = `
            <div class="guest-receipt-fallback">
                <h2>${esc(meeting.name)}</h2>

                <div class="row">
                    <span>정산 인원</span>
                    <strong>${count}명</strong>
                </div>

                <div class="row">
                    <span>총 지출</span>
                    <strong>${money(result.total)}</strong>
                </div>
            </div>
        `;
    }
}

/* ========================================
   40. 전체 화면 렌더링
======================================== */

function render() {
    const pages = {
        invite: renderInvite,
        login: renderLogin,
        signup: renderSignup,
        availability: renderAvailability,
        submitted: renderSubmitted,
        confirmed: renderConfirmed,
        home: renderMyMeetings,
        expenses: renderExpenses,
        personal: renderPersonal,
        payerOwn: renderOwnSettlement,
        settlementShare: renderGuestSettlementShare,
        allSettlement: renderAllSettlement
    };

    if (Object.hasOwn(pages, state.screen)) {
        pages[state.screen]();
    } else {
        state.screen = "invite";
        renderInvite();
    }
}

/* ========================================
   41. 추가 스타일
======================================== */

const prototypeStyle = document.createElement("style");

prototypeStyle.textContent = `

/* 로그인 및 제출 완료 */

.auth-link {
    color: #E77217 !important;
}

.submitted-badge {
    background: #BBFFC2 !important;
}

/* 내 모임 하단 버튼 */

.participant-home:has(.participant-meeting-card)
.my-meetings-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
}

.participant-home .my-meetings-title,
.participant-home .meeting-search {
    flex-shrink: 0;
}

.participant-home .participant-meeting-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: none;
}

.participant-home .participant-home-buttons {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    margin-top: auto;
    padding-top: 16px;
    gap: 8px;
}

.participant-home .participant-home-buttons .btn {
    width: 100%;
    flex-shrink: 0;
}

/* 결제자 드롭다운 */

.expense-payer-dropdown {
    position: relative;
}

.expense-payer-trigger.expense-input {
    height: 54px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    color: #888888;
    background: #FFFFFF;
    border: 1px solid #E5E5E5;
    border-radius: 8px;
    font: inherit;
    font-size: 14px;
    text-align: left;
    cursor: pointer;
}

.expense-payer-trigger svg {
    color: #888888;
    transform: rotate(90deg);
    flex-shrink: 0;
}

.expense-payer-trigger[aria-expanded="true"] svg {
    transform: rotate(-90deg);
}

.expense-payer-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 20;
    padding: 5px;
    background: #FFFFFF;
    border: 1px solid #E5E5E5;
    border-radius: 12px;
    box-shadow: 0 5px 18px rgba(0,0,0,.08);
    max-height: 228px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}

.expense-payer-menu[hidden] {
    display: none !important;
}

.expense-payer-option {
    display: block;
    width: 100%;
    text-align: left;
    min-height: 42px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: #FFFFFF;
    color: #888888;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
}

.expense-payer-option:hover {
    background: #F7F7F7;
}

.expense-payer-option.selected {
    background: #F2F2F2;
    color: #444444;
}

/* 원 단위 차액 안내 */
/* 지출 카드 내부 하단 */
/* 제목: 브랜드 오렌지 */

.expense-remainder-notice {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #E5E5E5;
    background: transparent;
    color: #777777;
    font-size: 12px;
    line-height: 1.6;
}

.expense-remainder-notice h4 {
    margin: 0 0 4px;
    color: #E77217;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.5;
}

.expense-remainder-notice p {
    margin: 0;
    color: #777777;
    font-size: 12px;
    font-weight: 400;
    line-height: 1.6;
    word-break: keep-all;
    overflow-wrap: anywhere;
}

.round-limit-guide {
    font-size: 12px;
    text-align: center;
    margin: 0;
    color: #888888;
}

/* 정산 결과 아코디언 */

.payer-settlement-content .settlement-result-heading {
    margin: 9px 0 14px;
}

.settlement-accordion-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.settlement-person-accordion {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #E5E5E5;
    border-radius: 12px;
    background: #FFFFFF;
}

.settlement-accordion-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    padding: 0 13px;
    list-style: none;
    cursor: pointer;
    font-size: 16px;
    color: #211B11;
    font-weight: 700;
}

.settlement-accordion-header::-webkit-details-marker {
    display: none;
}

.settlement-accordion-header svg {
    transform: rotate(90deg);
    color: #888888;
    flex-shrink: 0;
}

.settlement-person-accordion[open] .settlement-accordion-header svg {
    transform: rotate(-90deg);
}

.settlement-accordion-body {
    padding: 0 13px 12px;
}

.settlement-accordion-body .settlement-before-title {
    padding: 7px 0 5px;
    color: #888888;
}

.settlement-accordion-body .settlement-money-group {
    border: 0;
    padding: 5px 0 7px;
}

.settlement-accordion-body .settlement-money-row {
    margin: 4px 0;
}

.settlement-accordion-body .settlement-money-row strong {
    flex-shrink: 0;
    text-align: right;
}

.settlement-accordion-body .settlement-money-group h4 {
    margin-bottom: 4px;
}

/* 최종 송금 내역: 회색 구분선 */

.settlement-final {
    background: transparent !important;
    border-radius: 0;
    border-top: 1px solid #E5E5E5;
    margin-top: 10px;
    padding: 10px 0 0;
}

.settlement-money-group:has(+ .settlement-final) {
    border-bottom: 0;
}

.settlement-offset {
    border-top: 1px solid #E5E5E5;
    color: #888888;
}

/* 전체 정산 내역 독립 페이지 */

.all-settlement-content {
    padding: 8px 18px 24px;
    overflow-y: auto;
    min-height: 0;
    background: #FFFFFF;
    flex: 1;
}

.all-settlement-content .all-settlement-total {
    margin-top: 10px;
}

/* 참여자별 금액: 노란색 배경 제거 */

.all-settlement-content .personal-money-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
    margin-top: 12px;
    background: #FFFFFF;
}

.all-settlement-content .personal-money-card {
    padding: 12px 8px;
    background: transparent;
    border: 0;
    border-bottom: 1px solid #E5E5E5;
    border-radius: 0;
    box-shadow: none;
    min-width: 0;
}

.all-settlement-content .personal-money-card:nth-child(odd) {
    padding-left: 0;
    padding-right: 12px;
}

.all-settlement-content .personal-money-card:nth-child(even) {
    padding-left: 12px;
    padding-right: 0;
}

.all-settlement-content .personal-money-card h4 {
    margin-bottom: 8px;
    color: #211B11;
    font-size: 14px;
    font-weight: 700;
}

.all-settlement-content .personal-money-card .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
}

.all-settlement-content .personal-money-card span {
    color: #888888;
    font-size: 12px;
}

.all-settlement-content .personal-money-card strong {
    color: #211B11;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    text-align: right;
}

/* 링크 공유 단일 버튼 */

.guest-share-options.guest-share-single {
    grid-template-columns: 1fr;
    justify-items: center;
    margin: 25px 0 8px;
}

.guest-share-single .guest-share-option {
    width: 100%;
    padding: 0 8px;
    border: 0;
}

/* 영수증 예외 처리 */

.guest-receipt-fallback {
    width: 100%;
    max-width: 320px;
    border: 1px solid #DDDDDD;
    border-radius: 12px;
    padding: 24px;
    background: #FFFFFF;
    text-align: center;
}

.guest-receipt-fallback .row {
    padding: 14px 0;
    border-top: 1px dashed #DDDDDD;
}

`;

document.head.appendChild(prototypeStyle);

/* ========================================
   42. 공유 내역 실시간 갱신
======================================== */

window.addEventListener("storage", event => {
    if (event.key !== settlementRecordKey(String(meeting.code))) {
        return;
    }

    if (![
        "home",
        "payerOwn",
        "personal",
        "allSettlement"
    ].includes(state.screen)) {
        return;
    }

    if (!published || !mayViewSettlement()) return;

    refreshPublishedSettlement();
    render();
});

/* ========================================
   43. 드롭다운 외부 클릭 처리
======================================== */

document.addEventListener("click", event => {
    if (!event.target.closest(".expense-payer-dropdown")) {
        closeExpensePayerMenu();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeExpensePayerMenu();
    }
});

/* ========================================
   44. 최초 실행
======================================== */

saveState();
render();