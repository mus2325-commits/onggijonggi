/* ========================================
   01. 기본 설정
======================================== */

const app = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const toastElement = document.getElementById("toast");

const $ = selector => document.querySelector(selector);

const characters = [
    "peep",
    "bear",
    "rabbit",
    "dog",
    "cat"
];

const demoMembers = [
    "지희",
    "소빈",
    "유선",
    "미주",
    "혜원",
    "효정",
    "아민",
    "예은"
];

const weekdays = [
    "일", "월", "화", "수", "목", "금", "토"
];

const state = {

    screen: "landing",

    profile: {
        name: "",
        character: "peep"
    },

    meetings: [],
    currentId: null,

    draft: {
        name: "",
        dates: [],
        times: [],
        anytime: false
    },

    tempDates: [],
    tempTimes: [],
    tempAnytime: false,

    calendarYear: 2026,
    calendarMonth: 11,

    guestId: 1,
    availability: {},

    expandedMember: null,
    expandedCandidate: null,
    selectedCandidate: null,

    sort: "date",

    expenseDraft: null,
    editingExpense: null,

    expandedResult: null,
    personalId: 0,

    wheel: {
        period: 1,
        hour: 7,
        minute: 30
    }
};

let isInviteLogin = false;
let authMode = "login";
let lockedSheet = false;
let toastTimer;
let resettingPrototype = false;

const STORAGE_KEY = "ongijongi_prototype_v1";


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

function pad(value) {

    return String(value).padStart(2, "0");
}

function money(value) {

    return Number(value || 0)
        .toLocaleString("ko-KR") + "원";
}

function meeting() {

    return state.meetings.find(
        item => item.id === state.currentId
    );
}

function toast(message) {

    clearTimeout(toastTimer);

    toastElement.textContent = message;

    toastElement.classList.add("show");

    toastTimer = setTimeout(() => {

        toastElement.classList.remove("show");

    }, 2200);
}

function icon(name, size = 20) {

    const paths = {

        back: `
            <path d="M15 4L7 12L15 20"/>
        `,

        right: `
            <path d="M9 4L17 12L9 20"/>
        `,

        down: `
            <path d="M5 9L12 16L19 9"/>
        `,

        up: `
            <path d="M5 15L12 8L19 15"/>
        `,

        close: `
            <path d="M5 5L19 19M19 5L5 19"/>
        `,

        plus: `
            <path d="M12 5V19M5 12H19"/>
        `,

        calendar: `
            <rect x="3" y="5" width="18" height="16" rx="3"/>
            <path d="M7 3V7M17 3V7M3 10H21"/>
            <path d="M8 14H10M14 14H16"/>
        `,

        edit: `
            <path d="M14 5L19 10"/>
            <path d="M4 20L9 19L20 8Q22 6 19 3Q17 1 15 3L4 14Z"/>
        `,

        link: `
            <path d="M10 13A5 5 0 0 0 17 13L20 10A5 5 0 0 0 13 3L11 5"/>
            <path d="M14 11A5 5 0 0 0 7 11L4 14A5 5 0 0 0 11 21L13 19"/>
        `,

        image: `
            <rect x="3" y="3" width="18" height="18" rx="3"/>
            <circle cx="8" cy="8" r="2"/>
            <path d="M3 18L9 12L13 16L17 12L21 16"/>
        `,

        receipt: `
            <path d="M5 3L8 5L12 3L16 5L19 3V21L16 19L12 21L8 19L5 21Z"/>
            <path d="M8 9H16M8 13H16M8 17H13"/>
        `,

        download: `
            <path d="M12 3V15"/>
            <path d="M7 10L12 15L17 10"/>
            <path d="M4 16V20H20V16"/>
        `,

        share: `
            <circle cx="18" cy="5" r="3"/>
            <circle cx="6" cy="12" r="3"/>
            <circle cx="18" cy="19" r="3"/>
            <path d="M8.6 10.5L15.4 6.5"/>
            <path d="M8.6 13.5L15.4 17.5"/>
        `
    };

    return `
        <svg
            width="${size}"
            height="${size}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            ${paths[name] || ""}
        </svg>
    `;
}

function header(title, backAction, right = "") {

    return `
        <header class="header">

            ${backAction ? `
                <button
                    class="back-btn"
                    onclick="${backAction}"
                    aria-label="뒤로가기"
                >
                    ${icon("back", 24)}
                </button>
            ` : ""}

            <h1>${esc(title)}</h1>

            ${right}

        </header>
    `;
}

function button(
    text,
    action,
    type = "primary",
    disabled = false,
    id = ""
) {

    return `
        <button
            type="button"
            class="btn ${type}"
            ${id ? `id="${id}"` : ""}
            onclick="${action}"
            ${disabled ? "disabled" : ""}
        >
            ${esc(text)}
        </button>
    `;
}

function bottom(
    text,
    action,
    disabled = false,
    extra = "",
    id = ""
) {

    return `
        <footer class="bottom">

            ${button(
                text,
                action,
                "primary",
                disabled,
                id
            )}

            ${extra}

        </footer>
    `;
}


/* ========================================
   03. 바텀시트 관리
======================================== */

function openSheet(content, locked = false) {

    lockedSheet = locked;

    modalRoot.innerHTML = `
        <div
            class="overlay"
            onclick="if(event.target === this) dismissSheet()"
        >

            <section
                class="sheet opening"
                role="dialog"
                aria-modal="true"
            >

                <div class="sheet-handle"></div>

                ${content}

            </section>

        </div>
    `;

    app.inert = true;
}

function sheetHeader(title) {

    return `
        <div class="sheet-header">

            <h2>${esc(title)}</h2>

            <button
                class="close-btn"
                onclick="closeModal()"
                aria-label="닫기"
            >
                ${icon("close", 21)}
            </button>

        </div>
    `;
}

function closeModal() {

    modalRoot.innerHTML = "";

    lockedSheet = false;

    app.inert = false;
}

function dismissSheet() {

    if (lockedSheet) return;

    closeModal();
}

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        dismissSheet();
    }
});


/* ========================================
   04. 화면 이동
   확정 일정 이미지 미리보기 추가
======================================== */

function go(screen) {

    closeModal();

    state.screen = screen;

    render();

    saveCurrentState();
}

function render() {

    const pages = {

        landing: renderLanding,

        login: renderLogin,
        signup: renderSignup,

        profile: renderProfile,
        home: renderHome,

        create: renderCreate,
        created: renderCreated,

        invite: renderInvite,

        availability: renderAvailability,
        submitted: renderSubmitted,

        status: renderStatus,
        candidates: renderCandidates,

        confirmed: renderConfirmed,

        scheduleImage: renderScheduleImage,

        finalCalendar: renderFinalCalendar,

        expenses: renderExpenses,
        expenseForm: renderExpenseForm,

        results: renderResults,
        personal: renderPersonal,
        receipt: renderReceipt,
        settlementImage: renderSettlementImage,
        receiptImage: renderReceiptImage
    };

    if (Object.hasOwn(pages, state.screen)) {

        pages[state.screen]();

    } else {

        state.screen = "landing";

        renderLanding();
    }
}

function renderKeepScroll() {

    const scrollTop = $(".content")?.scrollTop || 0;

    render();

    const content = $(".content");

    if (content) {

        content.scrollTop = scrollTop;
    }

    saveCurrentState();
}


/* ========================================
   05. 날짜 및 시간 공통 함수
======================================== */

function koreaToday() {

    return new Date(
        Date.now() + 9 * 3600000
    ).toISOString().slice(0, 10);
}

function dateKey(year, month, day) {

    return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseDate(key) {

    const [year, month, day] = key
        .split("-")
        .map(Number);

    return new Date(year, month - 1, day);
}

function shortDate(key) {

    const date = parseDate(key);

    return (
        `${date.getMonth() + 1}.` +
        `${pad(date.getDate())} ` +
        `(${weekdays[date.getDay()]})`
    );
}

function longDate(key) {

    const date = parseDate(key);

    return (
        `${date.getMonth() + 1}월 ` +
        `${date.getDate()}일 ` +
        `(${weekdays[date.getDay()]})`
    );
}

function koreanTime(value) {

    if (value === "아무 때나") return value;

    const [hour, minute] = value
        .split(":")
        .map(Number);

    const period = hour >= 12 ? "오후" : "오전";

    return (
        `${period} ${hour % 12 || 12}시` +
        (minute ? ` ${minute}분` : "")
    );
}

function moveMonth(direction, mode) {

    const date = new Date(
        state.calendarYear,
        state.calendarMonth + direction,
        1
    );

    state.calendarYear = date.getFullYear();

    state.calendarMonth = date.getMonth();

    if (mode === "create") {

        $("#dateCalendar").innerHTML =
            calendar("create");

    } else if (mode === "guest") {

        $("#guestCalendar").innerHTML =
            calendar("guest");
    }
}

function calendar(mode) {

    const preview = mode === "preview";

    const finalMode = mode === "final";

    const year = preview ? 2026 : state.calendarYear;

    const month = preview ? 11 : state.calendarMonth;

    const firstDay = new Date(
        year,
        month,
        1
    ).getDay();

    const lastDay = new Date(
        year,
        month + 1,
        0
    ).getDate();

    const m = meeting();

    let html = "";

    weekdays.forEach(day => {

        html += `<div class="weekday">${day}</div>`;
    });

    for (let i = 0; i < firstDay; i++) {

        html += "<div></div>";
    }

    for (let day = 1; day <= lastDay; day++) {

        const key = dateKey(year, month, day);

        let disabled = false;
        let selected = false;
        let candidate = false;
        let action = "";

        if (mode === "create") {

            disabled = key < "2026-12-21";

            selected = state.tempDates.includes(key);

            action = `toggleDate('${key}')`;
        }

        if (mode === "guest") {

            candidate = m.dates.includes(key);

            disabled = !candidate;

            selected = Object.hasOwn(
                state.availability,
                key
            );

            action = `toggleGuestDate('${key}')`;
        }

        if (preview) {

            candidate = day >= 22;

            disabled = day < 22;

            selected = [26, 27].includes(day);
        }

        if (finalMode) {

            selected = key === m.final.date;

            disabled = true;
        }

        html += `
            <button
                class="
                    day
                    ${candidate ? "candidate" : ""}
                    ${selected ? "selected" : ""}
                    ${finalMode && selected ? "final" : ""}
                "
                data-date="${key}"
                aria-pressed="${selected}"
                ${disabled ? "disabled" : ""}
                ${action ? `onclick="${action}"` : ""}
            >
                ${day}
            </button>
        `;
    }

    return `
        <div class="calendar">

            <div class="calendar-header">

                ${preview || finalMode ? "<span></span>" : `

                    <button
                        class="calendar-arrow"
                        onclick="moveMonth(-1,'${mode}')"
                        ${
                            year === 2026 && month === 11
                                ? "disabled"
                                : ""
                        }
                    >
                        ${icon("back", 17)}
                    </button>

                `}

                <strong class="calendar-title">

                    ${year}년 ${month + 1}월

                </strong>

                ${preview || finalMode ? "<span></span>" : `

                    <button
                        class="calendar-arrow"
                        onclick="moveMonth(1,'${mode}')"
                    >
                        ${icon("right", 17)}
                    </button>

                `}

            </div>

            <div class="calendar-grid">
                ${html}
            </div>

        </div>
    `;
}


/* ========================================
   06. 랜딩 페이지
======================================== */

function renderLanding() {

    app.innerHTML = `
        <main class="screen landing">

            <div class="landing-hero">

                <h2>일정부터 정산까지,</h2>

                <div class="landing-brand">

                    <span
                        class="typo-logo"
                        role="img"
                        aria-label="옹기종기"
                    ></span>

                    <strong>여기서!</strong>

                </div>

                <p>친구들과 링크 하나로 모여요.</p>

            </div>

            <div class="landing-preview">

                <div class="preview-paper" inert>

                    <div class="preview-header">

                        <span>${icon("back", 16)}</span>

                        가능한 일정 선택

                    </div>

                    <h3>우리들의 연말 모임</h3>

                    <p class="sub">
                        참석할 수 있는 날짜와 시간을 모두 골라 주세요.
                    </p>

                    <h4>가능한 날짜를 골라요</h4>

                    ${calendar("preview")}

                    <h4>가능한 시간을 골라요</h4>

                    <div class="time-card">

                        <strong>12월 26일 (토)</strong>

                        <div class="time-options">

                            <span class="time-option">
                                17:00
                            </span>

                            <span class="time-option selected">
                                18:00
                            </span>

                            <span class="time-option selected">
                                19:00
                            </span>

                        </div>

                    </div>

                </div>

            </div>

            ${bottom(
                "간편하게 시작하기",
                "startLogin()"
            )}

        </main>
    `;
}


/* ========================================
   07. 로그인 및 회원가입
======================================== */

function startLogin() {

    isInviteLogin = false;

    go("login");
}

function startInviteLogin() {

    isInviteLogin = true;

    go("login");
}

function socialButtons(mode) {

    const isSignup = mode === "signup";

    const providers = [

        {
            name: "kakao",
            label: "카카오로",

            icon: `
                <svg viewBox="0 0 32 32">

                    <path
                        fill="#3C1E1E"
                        d="
                            M16 3
                            C8.3 3 2 7.9 2 14
                            C2 18 4.8 21.5 9 23.4
                            L7.5 29L14 24.8
                            Q15 25 16 25
                            C23.7 25 30 20.1 30 14
                            C30 7.9 23.7 3 16 3Z
                        "
                    />

                    <text
                        x="16"
                        y="16.8"
                        text-anchor="middle"
                        fill="white"
                        font-size="7"
                        font-weight="700"
                        font-family="Arial"
                    >TALK</text>

                </svg>
            `
        },

        {
            name: "naver",
            label: "네이버로",

            icon: `
                <svg viewBox="0 0 32 32">

                    <path
                        fill="white"
                        d="
                            M5 5H12L20 16V5H27
                            V27H20L12 16V27H5Z
                        "
                    />

                </svg>
            `
        },

        {
            name: "apple",
            label: "Apple로",

            icon: `
                <svg viewBox="0 0 24 24">

                    <path
                        fill="white"
                        d="
                            M17.05 12.54
                            C17.02 9.75 19.33 8.39 19.43 8.33
                            C18.12 6.42 16.09 6.16 15.38 6.14
                            C13.68 5.96 12.03 7.16 11.16 7.16
                            C10.27 7.16 8.93 6.16 7.49 6.19
                            C5.64 6.22 3.9 7.29 2.95 8.95
                            C0.99 12.34 2.45 17.31 4.33 20.05
                            C5.27 21.39 6.36 22.89 7.8 22.84
                            C9.21 22.78 9.73 21.94 11.43 21.94
                            C13.12 21.94 13.61 22.84 15.08 22.81
                            C16.6 22.78 17.55 21.46 18.46 20.11
                            C19.54 18.58 19.97 17.06 19.99 16.98
                            C19.95 16.97 17.08 15.87 17.05 12.54Z
                            M14.28 4.34
                            C15.03 3.4 15.54 2.13 15.4 0.83
                            C14.31 0.88 12.95 1.59 12.17 2.51
                            C11.48 3.31 10.86 4.63 11.02 5.88
                            C12.25 5.97 13.51 5.26 14.28 4.34Z
                        "
                    />

                </svg>
            `
        },

        {
            name: "google",
            label: "Google로",

            icon: `
                <svg viewBox="0 0 48 48">

                    <path
                        fill="#4285F4"
                        d="
                            M46 24.5Q46 22 45.6 20H24V28.5H36.3
                            Q35.2 33 31.6 35.3L38.5 40.6
                            Q46 34 46 24.5Z
                        "
                    />

                    <path
                        fill="#34A853"
                        d="
                            M24 47Q32.7 47 38.5 40.6L31.6 35.3
                            Q28.5 37.5 24 37.5Q14.8 37.5 11.6 28.3
                            L4.5 33.8Q10.5 47 24 47Z
                        "
                    />

                    <path
                        fill="#FBBC05"
                        d="
                            M11.6 28.3Q10 24 11.6 19.7
                            L4.5 14.2Q0 24 4.5 33.8Z
                        "
                    />

                    <path
                        fill="#EA4335"
                        d="
                            M24 10.5Q29 10.5 33 14.2L39.7 7.5
                            Q33.5 1 24 1Q10.5 1 4.5 14.2
                            L11.6 19.7Q14.8 10.5 24 10.5Z
                        "
                    />

                </svg>
            `
        }
    ];

    return `
        <div class="social-list">

            ${providers.map((provider, index) => `

                <button
                    class="social ${provider.name}"
                    onclick="handleSocialAuth('${mode}',${index})"
                >

                    <span class="social-icon">

                        ${provider.icon}

                    </span>

                    <span>

                        ${provider.label}

                        ${isSignup ? "시작하기" : "계속하기"}

                    </span>

                </button>

            `).join("")}

        </div>
    `;
}

function renderLogin() {

    authMode = "login";

    app.innerHTML = `
        <main class="screen">

            ${header(
                "로그인",
                isInviteLogin
                    ? "go('invite')"
                    : "go('landing')"
            )}

            <div class="content auth-content">

                <div class="auth-brand">

                    <span
                        class="typo-logo large"
                        role="img"
                        aria-label="옹기종기"
                    ></span>

                    <h2>만나서 반가워요</h2>

                    <p>사용할 계정을 선택해 주세요.</p>

                </div>

                ${socialButtons("login")}

                <div class="auth-guide">

                    <span>처음 이용하나요?</span>

                    <button
                        class="auth-link"
                        onclick="go('signup')"
                    >
                        회원가입
                    </button>

                </div>

            </div>

        </main>
    `;
}

function renderSignup() {

    authMode = "signup";

    app.innerHTML = `
        <main class="screen">

            ${header(
                "회원가입",
                "go('login')"
            )}

            <div class="content auth-content">

                <div class="auth-brand">

                    <span
                        class="typo-logo large"
                        role="img"
                        aria-label="옹기종기"
                    ></span>

                    <h2>옹기종기에 오신 걸 환영해요</h2>

                    <p>사용할 계정을 선택해 주세요.</p>

                </div>

                ${socialButtons("signup")}

                <div class="auth-guide">

                    <span>이미 가입했나요?</span>

                    <button
                        class="auth-link"
                        onclick="go('login')"
                    >
                        로그인
                    </button>

                </div>

            </div>

        </main>
    `;
}

function handleSocialAuth(mode, index) {

    if (isInviteLogin) {

        guestLogin(index);

        return;
    }

    if (mode === "signup") {

        go("profile");

        return;
    }

    if (state.profile.name.trim()) {

        go("home");

    } else {

        go("profile");
    }
}


/* ========================================
   08. 프로필 설정
======================================== */

function renderProfile() {

    app.innerHTML = `
        <main class="screen">

            ${header(
                "프로필 설정",
                state.profile.name
                    ? "go('home')"
                    : `go('${authMode}')`
            )}

            <div class="content">

                <h2 class="page-title">
                    프로필 만들기
                </h2>

                <p class="sub">
                    모임에서 사용할 이름과 캐릭터를 정해요.
                </p>

                <div class="profile-preview">

                    <img
                        id="profileImage"
                        src="./img/${state.profile.character}.png"
                        alt="프로필 캐릭터"
                    >

                    <div>

                        <p class="sub">
                            프로필 미리보기
                        </p>

                        <strong id="profileName">
                            ${esc(state.profile.name || "닉네임")}
                        </strong>

                    </div>

                </div>

                <label
                    class="field-label"
                    for="nickname"
                >
                    닉네임
                </label>

                <input
                    id="nickname"
                    class="input"
                    type="text"
                    maxlength="10"
                    autocomplete="off"
                    placeholder="닉네임을 입력해 주세요"
                    value="${esc(state.profile.name)}"
                    oninput="updateNickname(this.value)"
                >

                <div class="field-label">
                    프로필 캐릭터
                </div>

                <div class="character-list">

                    ${characters.map(item => `

                        <button
                            class="
                                character
                                ${
                                    state.profile.character === item
                                        ? "active"
                                        : ""
                                }
                            "
                            data-character="${item}"
                            onclick="selectCharacter('${item}')"
                        >

                            <img
                                src="./img/${item}.png"
                                alt="${item}"
                            >

                        </button>

                    `).join("")}

                </div>

            </div>

            ${bottom(
                "설정 완료",
                "saveProfile()",
                !state.profile.name.trim(),
                "",
                "profileSave"
            )}

        </main>
    `;
}

function updateNickname(value) {

    $("#profileName").textContent =
        value.trim() || "닉네임";

    $("#profileSave").disabled = !value.trim();
}

function selectCharacter(character) {

    state.profile.character = character;

    $("#profileImage").src =
        `./img/${character}.png`;

    document
        .querySelectorAll(".character")
        .forEach(element => {

            element.classList.toggle(
                "active",
                element.dataset.character === character
            );
        });
}

function saveProfile() {

    const name = $("#nickname").value.trim();

    if (!name) {

        toast("닉네임을 입력해 주세요.");

        return;
    }

    state.profile.name = name;

    state.meetings.forEach(m => {

        if (m.shared) return;

        m.members[0].name = name;

        const host = m.people.find(
            person => person.id === 0
        );

        if (host) host.name = name;
    });

    go("home");
}


/* ========================================
   09. 내 모임
======================================== */

function renderHome() {

    isInviteLogin = false;

    app.innerHTML = `
        <main class="screen">

            <div class="home-header">

                <span
                    class="typo-logo small"
                    role="img"
                    aria-label="옹기종기"
                ></span>

                <button
                    class="home-profile"
                    onclick="go('profile')"
                >

                    <img
                        src="./img/${state.profile.character}.png"
                        alt="프로필"
                    >

                </button>

            </div>

            <div class="content home-content">

                <h2 class="section-title">
                    내 모임
                </h2>

                ${state.meetings.length === 0 ? `

                    <div class="empty-meeting">

                        <img
                            src="./img/empty_meeting.png"
                            alt=""
                        >

                        <h2>아직 모임이 없어요</h2>

                        <p class="sub">
                            새 모임을 만들거나 받은 링크로 참여해 보세요.
                        </p>

                    </div>

                ` : `

                    <div class="meeting-list">

                        ${state.meetings.map(
                            meetingCard
                        ).join("")}

                    </div>

                `}

            </div>

            ${bottom(
                "새 모임 만들기",
                "startMeeting()",
                false,

                button(
                    "초대 링크로 참여",
                    "openJoinSheet()",
                    "secondary"
                )
            )}

        </main>
    `;
}

function meetingView(m, today = koreaToday()) {

    if (m.settled) {

        return [
            "결과 공유",
            "정산 내역 보기",
            "results",
            "#EAF4ED"
        ];
    }

    if (m.expenses.length > 0) {

        return [
            "정산 중",
            "정산 과정 보기",
            "expenses",
            "#FFEDE3"
        ];
    }

    if (m.final) {

        const past = m.final.date < today;

        return [

            "일정 확정",

            past
                ? "정산하러 가기"
                : "확정된 일정 보기",

            past
                ? "expenses"
                : "confirmed",

            "#EAF0F4"
        ];
    }

    return [
        "일정 조율 중",
        "응답 현황 보기",
        "status",
        "#FFF8E3"
    ];
}

function meetingCard(m) {

    const [
        status,
        action,
        page,
        color
    ] = meetingView(m);

    const count = m.members.filter(
        person => person.responded
    ).length;

    let description =
        `${m.members.length}명 중 ${count}명 응답`;

    if (m.final) {

        const date = parseDate(m.final.date);

        const people = m.expenses.length
            ? m.people.length
            : m.final.attendees.length;

        description =
            `${date.getMonth() + 1}월 ` +
            `${date.getDate()}일 · ${people}명`;
    }

    return `
        <article class="card meeting-card">

            <div class="meeting-card-top">

                <div
                    class="meeting-icon"
                    style="
                        background:
                        ${
                            page === "status"
                                ? "#FFE9E6"
                                : "#F6F5F0"
                        };
                    "
                >

                    ${icon(
                        m.expenses.length
                            ? "receipt"
                            : "calendar",
                        21
                    )}

                </div>

                <div class="meeting-card-info">

                    <h3>${esc(m.name)}</h3>

                    <p class="sub">
                        ${description}
                    </p>

                </div>

                <span
                    class="badge"
                    style="background:${color};color:#423C32"
                >
                    ${status}
                </span>

            </div>

            <div class="meeting-actions">

    ${page === "status" ? `

        <button
            class="invite-copy"
            onclick="copyText(inviteLink(state.meetings.find(item => item.id === ${m.id})))"
        >

            ${icon("link", 16)}
            초대 링크 복사

        </button>

    ` : ""}

    <button
        class="meeting-card-action"
        onclick="openMeeting(${m.id})"
    >

        ${action}

    </button>

</div>

        </article>
    `;
}

function openMeeting(id) {

    state.currentId = id;

    const m = meeting();

    if (!m) return;

    state.expandedMember = null;

    state.expandedResult = null;

    go(meetingView(m)[2]);
}

let lastHomeDate = koreaToday();

function refreshHomeDate() {

    const today = koreaToday();

    if (today === lastHomeDate) return;

    lastHomeDate = today;

    if (state.screen === "home") {

        renderKeepScroll();
    }
}

setInterval(refreshHomeDate, 1000);

document.addEventListener(
    "visibilitychange",
    refreshHomeDate
);

function openJoinSheet() {

    openSheet(`

        ${sheetHeader("초대 링크로 참여")}

        <p class="sub">
            전달받은 모임 초대 링크를 입력해 주세요.
        </p>

        <input
            id="joinLink"
            class="input"
            style="margin-top:18px"
            placeholder="초대 링크를 입력해 주세요"
        >

        ${button(
            "모임 확인하기",
            "joinByLink()"
        )}

    `);
}

function joinByLink() {

    const value = $("#joinLink").value.trim();

    if (!value) {

        toast("초대 링크를 입력해 주세요.");

        return;
    }

    const hash = value.split("#")[1];

    if (hash && openSharedPage(hash)) return;

    const m = state.meetings.find(
        item =>
            value === item.code ||
            value.endsWith("/" + item.code)
    );

    if (m) {

        state.currentId = m.id;

        go("invite");

        return;
    }

    toast("초대 링크를 확인해 주세요.");
}


/* ========================================
   10. 모임 만들기
======================================== */

function startMeeting() {

    state.draft = {

        name: "",
        dates: [],
        times: [],
        anytime: false
    };

    state.calendarYear = 2026;
    state.calendarMonth = 11;

    go("create");
}

function canCreate() {

    const d = state.draft;

    return Boolean(

        d.name.trim() &&

        d.dates.length &&

        (d.times.length || d.anytime)
    );
}

function renderCreate() {

    const d = state.draft;

    app.innerHTML = `
        <main class="screen">

            ${header(
                "모임 만들기",
                "go('home')"
            )}

            <div class="content">

                <div class="meeting-name-box">

                    <label for="meetingName">
                        모임 이름
                    </label>

                    <div class="row">

                        <input
                            id="meetingName"
                            class="meeting-name-input"
                            maxlength="24"
                            placeholder="모임 이름을 입력해 주세요"
                            value="${esc(d.name)}"
                            oninput="updateMeetingName(this.value)"
                        >

                        <button
                            onclick="$('#meetingName').focus()"
                        >
                            ${icon("edit", 18)}
                        </button>

                    </div>

                </div>

                <section class="create-section">

                    <div class="row">

                        <h3 class="step-title">

                            <span class="step-number">1</span>

                            후보 날짜를 골라요

                        </h3>

                        <button
                            class="small-btn"
                            onclick="openDateSheet()"
                        >

                            ${icon("calendar", 15)}

                            날짜 선택

                        </button>

                    </div>

                    ${d.dates.length ? `

                        <div class="chips applied-dates">

                            ${d.dates.map(date => `

                                <button
                                    class="chip"
                                    onclick="removeDate('${date}')"
                                >

                                    ${shortDate(date)}

                                    <span>×</span>

                                </button>

                            `).join("")}

                        </div>

                    ` : `

                        <p class="sub">
                            날짜를 선택해 주세요.
                        </p>

                    `}

                </section>

                <section class="create-section">

                    <div class="row">

                        <h3 class="step-title">

                            <span class="step-number">2</span>

                            후보 시간을 골라요

                        </h3>

                        <button
                            class="small-btn"
                            onclick="openTimeSheet()"
                        >

                            ${icon("plus", 15)}

                            시간 선택

                        </button>

                    </div>

                    ${d.anytime || d.times.length ? `

                        <div class="chips applied-times">

                            ${d.anytime ? `

                                <button
                                    class="chip anytime"
                                    onclick="removeAnytime()"
                                >

                                    아무 때나 가능

                                    <span>×</span>

                                </button>

                            ` : d.times.map(time => `

                                <button
                                    class="chip"
                                    onclick="removeTime('${time}')"
                                >

                                    ${time}

                                    <span>×</span>

                                </button>

                            `).join("")}

                        </div>

                        <p class="sub">

                            선택한 모든 날짜에 같은 시간 후보를 적용해요.

                        </p>

                    ` : `

                        <p class="sub">
                            시간을 선택해 주세요.
                        </p>

                    `}

                </section>

            </div>

            ${bottom(
                "초대 링크 만들기",
                "createMeeting()",
                !canCreate(),
                "",
                "createButton"
            )}

        </main>
    `;
}

function updateMeetingName(value) {

    state.draft.name = value;

    $("#createButton").disabled = !canCreate();
}

function removeDate(date) {

    state.draft.dates = state.draft.dates.filter(
        item => item !== date
    );

    renderKeepScroll();
}

function removeTime(time) {

    state.draft.times = state.draft.times.filter(
        item => item !== time
    );

    renderKeepScroll();
}

function removeAnytime() {

    state.draft.anytime = false;

    renderKeepScroll();
}


/* ========================================
   11. 날짜 및 시간 가로 슬라이드
======================================== */

function enableTimeDrag(container) {

    if (container.dataset.dragReady === "true") {
        return;
    }

    container.dataset.dragReady = "true";

    let isDown = false;
    let dragging = false;

    let startX = 0;
    let startScroll = 0;

    let suppressClick = false;

    container.addEventListener(
        "pointerdown",
        event => {

            if (
                event.pointerType !== "mouse" ||
                event.button !== 0
            ) return;

            isDown = true;
            dragging = false;
            suppressClick = false;

            startX = event.clientX;
            startScroll = container.scrollLeft;
        }
    );

    container.addEventListener(
        "pointermove",
        event => {

            if (!isDown) return;

            if (event.pointerType !== "mouse") return;

            const distance = event.clientX - startX;

            if (!dragging && Math.abs(distance) > 5) {

                dragging = true;

                container.classList.add("dragging");

                container.setPointerCapture(
                    event.pointerId
                );
            }

            if (dragging) {

                event.preventDefault();

                container.scrollLeft =
                    startScroll - distance;
            }
        }
    );

    function stopDrag(event) {

        if (!isDown) return;

        isDown = false;

        if (dragging) {

            suppressClick = true;

            setTimeout(() => {

                suppressClick = false;

            }, 0);
        }

        dragging = false;

        container.classList.remove("dragging");

        if (
            container.hasPointerCapture(
                event.pointerId
            )
        ) {

            container.releasePointerCapture(
                event.pointerId
            );
        }
    }

    container.addEventListener("pointerup", stopDrag);

    container.addEventListener("pointercancel", stopDrag);

    container.addEventListener(
        "pointerleave",
        event => {

            if (!dragging) stopDrag(event);
        }
    );

    container.addEventListener(
        "click",
        event => {

            if (suppressClick) {

                event.preventDefault();

                event.stopImmediatePropagation();

                suppressClick = false;
            }
        },
        true
    );

    container.addEventListener(
        "wheel",
        event => {

            if (
                container.scrollWidth <=
                container.clientWidth
            ) return;

            if (
                Math.abs(event.deltaX) >
                Math.abs(event.deltaY)
            ) return;

            const maxScroll =
                container.scrollWidth -
                container.clientWidth;

            if (
                event.deltaY < 0 &&
                container.scrollLeft <= 0
            ) return;

            if (
                event.deltaY > 0 &&
                container.scrollLeft >= maxScroll - 1
            ) return;

            event.preventDefault();

            container.scrollLeft += event.deltaY;
        },
        { passive: false }
    );
}

function scrollToChip(container, value) {

    if (!value) return;

    requestAnimationFrame(() => {

        const target = container.querySelector(
            `[data-value="${value}"]`
        );

        if (!target) return;

        const box = container.getBoundingClientRect();

        const chip = target.getBoundingClientRect();

        let nextScroll = container.scrollLeft;

        if (chip.right > box.right) {

            nextScroll += chip.right - box.right + 8;
        }

        if (chip.left < box.left) {

            nextScroll -= box.left - chip.left + 8;
        }

        container.scrollTo({

            left: nextScroll,
            behavior: "smooth"
        });
    });
}


/* ========================================
   12. 후보 날짜 선택
======================================== */

function openDateSheet() {

    state.tempDates = [...state.draft.dates];

    openSheet(`

        ${sheetHeader("후보 날짜를 골라요")}

        <div class="meeting-name-box">

            <label>모임 이름</label>

            <strong>

                ${esc(state.draft.name || "모임 이름 미입력")}

            </strong>

        </div>

        <p
            class="sub"
            style="margin:20px 0 13px"
        >
            여러 날짜를 선택할 수 있어요.
        </p>

        <div id="dateCalendar">

            ${calendar("create")}

        </div>

        <div class="sheet-selection">

            <h4>선택한 날짜</h4>

            <div
                id="selectedDateChips"
                class="chips"
            ></div>

        </div>

        ${button(
            "선택한 날짜 적용하기",
            "applyDates()",
            "primary",
            !state.tempDates.length,
            "applyDatesButton"
        )}

    `, true);

    updateDateSelection();
}

function toggleDate(date) {

    if (state.tempDates.includes(date)) {

        state.tempDates = state.tempDates.filter(
            item => item !== date
        );

        updateDateSelection();

    } else {

        state.tempDates.push(date);

        state.tempDates.sort();

        updateDateSelection(date);
    }
}

function updateDateSelection(addedDate = null) {

    document
        .querySelectorAll("#dateCalendar .day")
        .forEach(element => {

            const selected = state.tempDates.includes(
                element.dataset.date
            );

            element.classList.toggle(
                "selected",
                selected
            );

            element.setAttribute(
                "aria-pressed",
                selected
            );
        });

    const container = $("#selectedDateChips");

    const previousScroll = container.scrollLeft;

    container.innerHTML = state.tempDates.length

        ? state.tempDates.map(date => `

            <button
                class="chip"
                data-value="${date}"
                onclick="toggleDate('${date}')"
            >

                ${shortDate(date)}

                <span>×</span>

            </button>

        `).join("")

        : `
            <span class="sub">

                선택한 날짜가 없어요.

            </span>
        `;

    $("#applyDatesButton").disabled =
        !state.tempDates.length;

    enableTimeDrag(container);

    container.scrollLeft = previousScroll;

    scrollToChip(container, addedDate);
}

function applyDates() {

    state.draft.dates = [...state.tempDates];

    closeModal();

    renderKeepScroll();
}


/* ========================================
   13. 후보 시간 선택
======================================== */

function wheelHTML(id, values) {

    return `
        <div class="wheel" id="${id}">

            ${values.map((value, index) => `

                <button
                    class="wheel-item"
                    onclick="moveWheel('${id}',${index})"
                >
                    ${value}
                </button>

            `).join("")}

        </div>
    `;
}

function openTimeSheet() {

    state.tempTimes = [...state.draft.times];

    state.tempAnytime = state.draft.anytime;

    openSheet(`

        ${sheetHeader("후보 시간을 골라요")}

        <p class="sub">

            휠을 돌려 시간을 고르고 하나씩 추가해 주세요.

        </p>

        <div class="wheel-wrap">

            ${wheelHTML(
                "periodWheel",
                ["오전", "오후"]
            )}

            ${wheelHTML(
                "hourWheel",
                Array.from(
                    { length: 12 },
                    (_, i) => `${i + 1}시`
                )
            )}

            ${wheelHTML(
                "minuteWheel",
                Array.from(
                    { length: 60 },
                    (_, i) => `${pad(i)}분`
                )
            )}

        </div>

        ${button(
            "시간 추가하기",
            "addTime()",
            "secondary",
            false,
            "addTimeButton"
        )}

        <label class="checkbox-label">

            <input
                type="checkbox"
                id="anytimeCheck"
                ${state.tempAnytime ? "checked" : ""}
                onchange="toggleAnytime(this.checked)"
            >

            아무 때나 가능

        </label>

        <div class="sheet-selection">

            <h4>추가한 후보 시간</h4>

            <div
                id="selectedTimeChips"
                class="chips"
            ></div>

        </div>

        ${button(
            "선택한 시간 적용하기",
            "applyTimes()",
            "primary",
            true,
            "applyTimesButton"
        )}

    `, true);

    const initial = { ...state.wheel };

    initializeWheel("periodWheel", initial.period);

    initializeWheel("hourWheel", initial.hour);

    initializeWheel("minuteWheel", initial.minute);

    updateWheel();

    updateTimeSelection();
}

function initializeWheel(id, initialIndex) {

    const element = document.getElementById(id);

    element.scrollTop = initialIndex * 36;

    element.addEventListener("scroll", updateWheel);
}

function moveWheel(id, index) {

    document.getElementById(id).scrollTo({

        top: index * 36,
        behavior: "smooth"
    });
}

function updateWheel() {

    const wheels = [
        ["periodWheel", "period"],
        ["hourWheel", "hour"],
        ["minuteWheel", "minute"]
    ];

    wheels.forEach(([id, key]) => {

        const element = document.getElementById(id);

        if (!element) return;

        const index = Math.round(
            element.scrollTop / 36
        );

        state.wheel[key] = index;

        element
            .querySelectorAll(".wheel-item")
            .forEach((item, i) => {

                item.classList.toggle(
                    "active",
                    i === index
                );
            });
    });

    if ($("#addTimeButton")) {

        $("#addTimeButton").textContent =
            `${currentWheelTime()} 추가하기`;
    }
}

function currentWheelTime() {

    const hour =
        ((state.wheel.hour + 1) % 12) +
        state.wheel.period * 12;

    return `${pad(hour)}:${pad(state.wheel.minute)}`;
}

function addTime() {

    updateWheel();

    const time = currentWheelTime();

    if (state.tempTimes.includes(time)) {

        toast("이미 추가한 시간이에요.");

        return;
    }

    state.tempAnytime = false;

    $("#anytimeCheck").checked = false;

    state.tempTimes.push(time);

    state.tempTimes.sort();

    updateTimeSelection(time);
}

function toggleAnytime(checked) {

    state.tempAnytime = checked;

    updateTimeSelection();
}

function removeTempTime(time) {

    state.tempTimes = state.tempTimes.filter(
        item => item !== time
    );

    updateTimeSelection();
}

function updateTimeSelection(addedTime = null) {

    const container = $("#selectedTimeChips");

    const previousScroll = container.scrollLeft;

    container.innerHTML = state.tempAnytime

        ? `<span class="chip">아무 때나 가능</span>`

        : state.tempTimes.length

            ? state.tempTimes.map(time => `

                <button
                    class="chip"
                    data-value="${time}"
                    onclick="removeTempTime('${time}')"
                >

                    ${time}

                    <span>×</span>

                </button>

            `).join("")

            : `
                <span class="sub">

                    추가한 시간이 없어요.

                </span>
            `;

    $("#applyTimesButton").disabled =
        !state.tempAnytime &&
        !state.tempTimes.length;

    enableTimeDrag(container);

    container.scrollLeft = previousScroll;

    scrollToChip(container, addedTime);
}

function applyTimes() {

    state.draft.anytime = state.tempAnytime;

    state.draft.times = state.tempAnytime
        ? []
        : [...state.tempTimes];

    closeModal();

    renderKeepScroll();
}


/* ========================================
   14. 모임 생성
======================================== */

function createMeeting() {

    if (!canCreate()) return;

    const names = [

        state.profile.name,

        ...demoMembers
            .filter(name => name !== state.profile.name)
            .slice(0, 7)
    ];

    const id = Date.now();

    const newMeeting = {

        id,

        code: Math.random()
            .toString(36)
            .slice(2, 8)
            .toUpperCase(),

        name: state.draft.name.trim(),

        dates: [...state.draft.dates],

        times: state.draft.anytime
            ? ["아무 때나"]
            : [...state.draft.times],

        members: names.map((name, index) => ({

            id: index,
            name,

            responded: false,
            answers: {}
        })),

        refreshStep: 0,

        final: null,

        people: [],
        expenses: [],

        settled: false
    };

    state.meetings.unshift(newMeeting);

    state.currentId = id;

    state.selectedCandidate = null;

    state.expandedMember = null;

    state.expandedResult = null;

    go("created");
}

function inviteLink(m = meeting()) {

    const data = {

        code: m.code,
        name: m.name,
        dates: m.dates,
        times: m.times,

        members: m.members.map(person => ({

            id: person.id,
            name: person.name
        }))
    };

    return (
        location.href.split("#")[0] +
        "#invite=" +
        encodeURIComponent(JSON.stringify(data))
    );
}

async function copyText(text) {

    try {

        await navigator.clipboard.writeText(text);

        toast("링크가 복사되었어요.");

    } catch {

        const textarea = document.createElement("textarea");

        textarea.value = text;

        textarea.style.position = "fixed";

        textarea.style.left = "-9999px";

        document.body.appendChild(textarea);

        textarea.select();

        let copied = false;

        try {

            copied = document.execCommand("copy");

        } catch {

            copied = false;
        }

        textarea.remove();

        if (copied) {

            toast("링크가 복사되었어요.");

        } else {

            window.prompt(
                "링크를 직접 복사해 주세요.",
                text
            );
        }
    }
}


/* ========================================
   15. 모임 생성 완료
======================================== */

function renderCreated() {

    const m = meeting();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "모임 만들기",
                "go('home')"
            )}

            <div class="content complete-content">

                <img
                    class="complete-illustration"
                    src="./img/meeting_created.png"
                    alt="편지봉투에서 나온 병아리"
                >

                <h2>모임이 만들어졌어요!</h2>

                <p class="sub">
                    ${esc(m.name)}
                </p>

                <div class="link-section">

                    <h4>초대 링크</h4>

                    <div class="link-box">

                        <span>
                            ${esc(inviteLink(m))}
                        </span>

                        <button
                            class="copy-btn"
                            onclick="copyText(inviteLink())"
                        >
                            복사하기
                        </button>

                    </div>

                </div>

            </div>

            ${bottom(
                "공유하기",
                "go('invite')"
            )}

        </main>
    `;
}


/* ========================================
   16. 모임 초대장
======================================== */

function renderInvite() {

    const m = meeting();

    const titleSize =
        m.name.length > 17
            ? 4.4
            : m.name.length > 12
                ? 5.4
                : m.name.length > 10
                    ? 6.4
                    : 8;

    app.innerHTML = `
        <main class="screen">

            ${header(
                "모임 초대",
                "go('home')"
            )}

            <div class="content invite-content">

                <div class="invite-card">

                    <img
                        class="invite-chick"
                        src="./img/light.png"
                        alt=""
                        draggable="false"
                    >

                    <div class="envelope-back"></div>

                    <div class="invite-paper">

                        <h2 style="font-size:${titleSize}cqw">

                            ${esc(m.name)}

                        </h2>

                        <p>

                            ${esc(m.members[0].name)}님이 모임에 초대했어요.

                        </p>

                        <div class="invite-details">

                            <div class="row">

                                <strong>초대자</strong>

                                <span>

                                    ${esc(m.members[0].name)}

                                </span>

                            </div>

                            <div class="row">

                                <strong>참여 인원</strong>

                                <span>

                                    ${m.members.length}명

                                </span>

                            </div>

                        </div>

                    </div>

                    <div class="envelope-front">

                        <svg
                            viewBox="0 0 365 231"
                            preserveAspectRatio="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >

                            <defs>

                                <linearGradient
                                    id="envelopeYellow"
                                    x1="0%"
                                    y1="0%"
                                    x2="0%"
                                    y2="100%"
                                >

                                    <stop
                                        offset="0%"
                                        stop-color="#FFE58F"
                                    />

                                    <stop
                                        offset="100%"
                                        stop-color="#FFDF80"
                                    />

                                </linearGradient>

                                <linearGradient
                                    id="envelopeLight"
                                    x1="0%"
                                    y1="0%"
                                    x2="0%"
                                    y2="100%"
                                >

                                    <stop
                                        offset="0%"
                                        stop-color="#FFF0BF"
                                    />

                                    <stop
                                        offset="100%"
                                        stop-color="#FFEBAE"
                                    />

                                </linearGradient>

                            </defs>

                            <path
                                d="M0 28Q0 14 15 4L15 40Z"
                                fill="#FFDA73"
                            />

                            <path
                                d="M365 28Q365 14 350 4L350 40Z"
                                fill="#FFDA73"
                            />

                            <path
                                d="
                                    M0 26
                                    L182.5 158
                                    L365 26
                                    V210
                                    Q365 231 344 231
                                    H21
                                    Q0 231 0 210Z
                                "
                                fill="url(#envelopeYellow)"
                                stroke="#FFFFFF"
                                stroke-width="1.2"
                                stroke-linejoin="round"
                            />

                            <path
                                d="
                                    M6 225
                                    L182.5 97
                                    L359 225
                                    Q354 231 344 231
                                    H21
                                    Q11 231 6 225Z
                                "
                                fill="url(#envelopeLight)"
                                stroke="#FFFFFF"
                                stroke-width="1.2"
                                stroke-linejoin="round"
                            />

                        </svg>

                    </div>

                    <div
                        class="invite-seal"
                        role="img"
                        aria-label="옹기종기"
                    ></div>

                </div>

            </div>

            ${bottom(
                "모임 참여하기",
                "startInviteLogin()"
            )}

        </main>
    `;
}


/* ========================================
   17. 참여자 로그인 처리
======================================== */

function guestLogin(index) {

    const m = meeting();

    const guest =
        m.members[index + 1] ||
        m.members[1];

    if (!guest) {

        toast("참여자 정보를 확인해 주세요.");

        return;
    }

    state.guestId = guest.id;

    state.availability = JSON.parse(
        JSON.stringify(guest.answers)
    );

    const date = parseDate(m.dates[0]);

    state.calendarYear = date.getFullYear();

    state.calendarMonth = date.getMonth();

    go("availability");
}


/* ========================================
   18. 가능한 일정 선택
======================================== */

function renderAvailability() {

    const m = meeting();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "가능한 일정 선택",
                `go('${authMode}')`
            )}

            <div class="content availability-content">

                <h2 class="page-title">

                    ${esc(m.name)}

                </h2>

                <p class="sub">

                    참석할 수 있는 날짜와 시간을 모두 골라 주세요.

                </p>

                <section class="section">

                    <div class="row">

                        <h3 class="section-title">
                            가능한 날짜를 골라요
                        </h3>

                        <span class="sub">
                            후보 ${m.dates.length}일
                        </span>

                    </div>

                    <div id="guestCalendar">

                        ${calendar("guest")}

                    </div>

                </section>

                <section class="section">

                    <h3 class="section-title">
                        가능한 시간을 골라요
                    </h3>

                    <div id="guestTimes"></div>

                </section>

            </div>

            <footer class="bottom">

                <p
                    class="selection-count"
                    id="availabilityCount"
                ></p>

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

    const m = meeting();

    if (Object.hasOwn(state.availability, date)) {

        delete state.availability[date];

    } else {

        state.availability[date] =
            m.times[0] === "아무 때나"
                ? [...m.times]
                : [];
    }

    const element = document.querySelector(
        `#guestCalendar [data-date="${date}"]`
    );

    if (element) {

        const selected = Object.hasOwn(
            state.availability,
            date
        );

        element.classList.toggle(
            "selected",
            selected
        );

        element.setAttribute(
            "aria-pressed",
            selected
        );
    }

    updateGuestTimes();
}

function toggleGuestTime(date, time) {

    const list = state.availability[date];

    if (list.includes(time)) {

        state.availability[date] = list.filter(
            item => item !== time
        );

    } else {

        list.push(time);

        list.sort();
    }

    updateGuestTimes();
}

function toggleGuestAll(date, checked) {

    state.availability[date] = checked
        ? [...meeting().times]
        : [];

    updateGuestTimes();
}

function updateGuestTimes() {

    const m = meeting();

    const dates = Object.keys(
        state.availability
    ).sort();

    $("#guestTimes").innerHTML = dates.length

        ? dates.map(date => {

            const selected =
                state.availability[date];

            const allSelected =
                selected.length === m.times.length;

            return `
                <div class="time-card">

                    <div class="row">

                        <strong>
                            ${longDate(date)}
                        </strong>

                        <label class="checkbox-label">

                            <input
                                type="checkbox"
                                ${allSelected ? "checked" : ""}
                                onchange="
                                    toggleGuestAll(
                                        '${date}',
                                        this.checked
                                    )
                                "
                            >

                            이날은 아무 때나

                        </label>

                    </div>

                    <div class="time-options">

                        ${m.times.map(time => `

                            <button
                                class="
                                    time-option
                                    ${
                                        selected.includes(time)
                                            ? "selected"
                                            : ""
                                    }
                                "
                                onclick="
                                    toggleGuestTime(
                                        '${date}',
                                        '${time}'
                                    )
                                "
                            >

                                ${time}

                            </button>

                        `).join("")}

                    </div>

                </div>
            `;
        }).join("")

        : `
            <p class="sub" style="margin-top:14px">

                먼저 가능한 날짜를 선택해 주세요.

            </p>
        `;

    const count = Object.values(
        state.availability
    ).reduce(
        (sum, times) => sum + times.length,
        0
    );

    $("#availabilityCount").textContent =
        `선택한 일정 ${count}개`;

    $("#submitAvailabilityButton").disabled =
        count === 0;
}

function submitAvailability() {

    const m = meeting();

    const guest = m.members.find(
        person => person.id === state.guestId
    );

    guest.answers = {};

    for (
        const [date, times]
        of Object.entries(state.availability)
    ) {

        if (times.length) {

            guest.answers[date] = [...times];
        }
    }

    guest.responded = true;

    go("submitted");
}


/* ========================================
   19. 일정 제출 완료
======================================== */

function renderSubmitted() {

    const m = meeting();

    const person = m.members.find(
        member => member.id === state.guestId
    );

    app.innerHTML = `
        <main class="screen">

            ${header(
                "일정 응답",
                "go('availability')"
            )}

            <div class="content response-complete">

                <img
                    src="./img/peep_invite.png"
                    alt=""
                >

                <span class="badge">
                    제출 완료
                </span>

                <h2>가능한 일정을 보냈어요</h2>

                <p class="sub">

                    확정된 일정은 모임 현황에서 확인할 수 있어요.

                </p>

                <div class="card response-summary">

                    <h3 class="section-title">

                        ${esc(m.name)}

                    </h3>

                    ${
                        Object.entries(person.answers)
                            .sort()
                            .map(([date, times]) => `

                                <div class="summary-row">

                                    <span>
                                        ${longDate(date)}
                                    </span>

                                    <strong>

                                        ${
                                            times.length === m.times.length
                                                ? "후보 시간 모두 가능"
                                                : times.join(" · ")
                                        }

                                    </strong>

                                </div>

                            `).join("")
                    }

                </div>

            </div>

            ${bottom(
                "응답 현황 보기",
                "go('status')"
            )}

        </main>
    `;
}


/* ========================================
   20. 응답 현황 데이터
======================================== */

function answerCount(person) {

    return Object.values(person.answers)
        .reduce(
            (sum, times) => sum + times.length,
            0
        );
}

function allSlots(m) {

    return m.dates.flatMap(date =>

        m.times.map(time => ({

            date,
            time,

            key: `${date}|${time}`
        }))
    );
}

function refreshResponses() {

    const m = meeting();

    const slots = allSlots(m);

    m.refreshStep++;

    // 첫 번째 새로고침 5명
    // 두 번째 새로고침 8명

    const target = m.refreshStep === 1

        ? Math.min(5, m.members.length)

        : m.members.length;

    let count = m.members.filter(
        person => person.responded
    ).length;

    for (const member of m.members) {

        if (count >= target) break;

        if (member.responded) continue;

        member.answers = {};

        slots.forEach((slot, index) => {

            const available =
                index === Math.min(1, slots.length - 1) ||
                (index + member.id) % 3 !== 0;

            if (!available) return;

            if (!member.answers[slot.date]) {

                member.answers[slot.date] = [];
            }

            member.answers[slot.date].push(
                slot.time
            );
        });

        member.responded = true;

        count++;
    }

    renderKeepScroll();

    toast("응답 현황을 새로고침했어요.");
}

function toggleMember(id) {

    state.expandedMember =
        state.expandedMember === id
            ? null
            : id;

    renderKeepScroll();
}


/* ========================================
   21. 응답자 및 미응답자 목록
======================================== */

function memberGroup(title, members, responded) {

    if (!members.length) return "";

    return `
        <section class="member-section">

            <h3>

                ${title}

                <span class="
                    count-badge
                    ${responded ? "done" : ""}
                ">

                    ${members.length}

                </span>

            </h3>

            <div class="member-box">

                ${members.map(member => {

                    const expanded =
                        state.expandedMember === member.id;

                    return `
                        <div class="member-item">

                            <button
                                class="member-line"
                                ${
                                    responded
                                        ? `onclick="toggleMember(${member.id})"`
                                        : "disabled"
                                }
                            >

                                <span class="
                                    dot
                                    ${responded ? "done" : ""}
                                "></span>

                                <strong>

                                    ${esc(member.name)}

                                </strong>

                                ${member.id === 0 ? `

                                    <span class="host-badge">
                                        총무
                                    </span>

                                ` : ""}

                                ${responded ? `

                                    <span class="sub">

                                        ${answerCount(member)}개 선택

                                    </span>

                                    ${icon(
                                        expanded ? "up" : "down",
                                        15
                                    )}

                                ` : ""}

                            </button>

                            ${expanded && responded ? `

                                <div class="member-detail">

                                    ${
                                        Object.entries(member.answers)
                                            .sort()
                                            .map(([date, times]) => `

                                                <div class="row">

                                                    <span>
                                                        ${longDate(date)}
                                                    </span>

                                                    <span>
                                                        ${times.join(" · ")}
                                                    </span>

                                                </div>

                                            `).join("")
                                    }

                                </div>

                            ` : ""}

                        </div>
                    `;

                }).join("")}

            </div>

        </section>
    `;
}


/* ========================================
   22. 응답 현황 화면
======================================== */

function renderStatus() {

    const m = meeting();

    const done = m.members.filter(
        person => person.responded
    );

    const waiting = m.members.filter(
        person => !person.responded
    );

    const total = m.members.length;

    const percentage = total

        ? Math.round(done.length / total * 100)

        : 0;

    let characterImage = "";

    let characterClass = "";

    // 응답자 0~1명

    if (done.length <= 1) {

        characterImage = "./img/0_per.webp";

        characterClass = "progress-zero";

    } else if (done.length === total) {

        characterImage = "./img/100_per.webp";

        characterClass = "progress-complete";

    } else {

        characterImage = "./img/50_per.webp";

        characterClass = "progress-middle";
    }

    const title =
        done.length === 0

            ? "아직 응답한 사람이 없어요"

            : done.length === total

                ? `${total}명 모두 응답했어요!`

                : `${total}명 중 ${done.length}명이 응답했어요`;

    const description =
        waiting.length > 0

            ? `${waiting.length}명의 응답을 기다리고 있어요.`

            : "후보별 인원을 비교해 보세요.";

    app.innerHTML = `
        <main class="screen response-status-screen">

            ${header(
                "응답 현황",
                "go('home')",

                `
                    <button
                        class="header-right"
                        onclick="refreshResponses()"
                    >
                        새로고침
                    </button>
                `
            )}

            <div class="content status-content">

                <h2 class="page-title">
                    ${esc(m.name)}
                </h2>

                ${!m.shared ? `

    <button
        class="invite-copy"
        onclick="copyText(inviteLink())"
    >

        ${icon("link", 16)}
        초대 링크 복사

    </button>

` : ""}
                <div class="progress-card">

                    <h3>${title}</h3>

                    <p>${description}</p>

                    <img
                        class="status-character ${characterClass}"
                        src="${characterImage}"
                        alt=""
                        draggable="false"
                    >

                    <div class="progress-bottom">

                        <div
                            class="progress-track"
                            role="progressbar"
                            aria-valuemin="0"
                            aria-valuemax="100"
                            aria-valuenow="${percentage}"
                        >

                            <div
                                class="progress-fill"
                                style="width:${percentage}%"
                            ></div>

                        </div>

                        <strong>

                            ${percentage}%

                        </strong>

                    </div>

                </div>

                ${memberGroup(
                    "미응답",
                    waiting,
                    false
                )}

                ${memberGroup(
                    "응답",
                    done,
                    true
                )}

            </div>

            ${bottom(
                "후보별 인원 보기",
                "openCandidates()",
                done.length === 0
            )}

        </main>
    `;
}


/* ========================================
   23. 후보별 참석 인원 비교
======================================== */

function getCandidates() {

    const m = meeting();

    const candidates = allSlots(m).map(slot => {

        const people = m.members.filter(member =>

            member.responded &&

            member.answers[slot.date]?.includes(
                slot.time
            )
        );

        return {

            ...slot,

            people,

            count: people.length
        };
    });

    candidates.sort((a, b) => {

    const difference =

        state.sort === "count"

            ? b.count - a.count

            : 0;

    return difference ||
        a.key.localeCompare(b.key);

});

    return candidates;
}

function openCandidates() {

    state.sort = "date";

    state.expandedCandidate = null;

    const recommended = [...getCandidates()]
        .sort((a, b) => b.count - a.count)[0];

    state.selectedCandidate =
        recommended?.key || null;

    go("candidates");
}

function changeSort(value) {

    state.sort = value;

    renderKeepScroll();
}

function selectCandidate(key) {

    state.selectedCandidate = key;

    renderKeepScroll();
}

function toggleCandidate(key) {

    state.expandedCandidate =
        state.expandedCandidate === key
            ? null
            : key;

    renderKeepScroll();
}

function renderCandidates() {

    const m = meeting();

    const candidates = getCandidates();

    const recommended = [...candidates]
        .sort((a, b) => b.count - a.count)[0];

    const selected = candidates.find(
        item => item.key === state.selectedCandidate
    );

    const responded = m.members.filter(
        member => member.responded
    ).length;

    app.innerHTML = `
        <main class="screen">

            ${header(
                "일정 확정",
                "go('status')"
            )}

            <div class="content status-content">

                <h2 class="page-title">

                    ${esc(m.name)}

                </h2>

                <div class="progress-card">

                    <h3>언제 가장 많이 모일까요?</h3>

                    <p>

                        ${
                            responded === m.members.length

                                ? `${responded}명 모두 응답했어요.`

                                : `${responded}명이 응답했어요.`
                        }

                    </p>

                    <img
                        class="progress-chick"
                        src="./img/quset.webp"
                        alt=""
                    >

                </div>

                <section class="section">

                    <div class="row">

                        <h3 class="section-title">
                            후보 일정
                        </h3>

                        <select
                            class="sort-select"
                            onchange="changeSort(this.value)"
                        >

                            <option
                                value="date"
                                ${state.sort === "date" ? "selected" : ""}
                            >
                                날짜순
                            </option>

                            <option
                                value="count"
                                ${state.sort === "count" ? "selected" : ""}
                            >
                                참석 인원순
                            </option>

                        </select>

                    </div>

                    <div class="candidate-list">

                        ${candidates.map(item => {

                            const checked =
                                state.selectedCandidate === item.key;

                            const expanded =
                                state.expandedCandidate === item.key;

                            return `
                                <div class="
                                    candidate-card
                                    ${checked ? "selected" : ""}
                                ">

                                    <div class="candidate-main">

                                        <label class="candidate-select">

                                            <input
                                                type="radio"
                                                name="candidate"
                                                ${checked ? "checked" : ""}
                                                ${item.count === 0 ? "disabled" : ""}
                                                onchange="selectCandidate('${item.key}')"
                                            >

                                            ${shortDate(item.date)}

                                            ${item.time}

                                            ${recommended.key === item.key ? `

                                                <span class="badge green">

                                                    추천

                                                </span>

                                            ` : ""}

                                        </label>

                                        <button
                                            class="candidate-count"
                                            onclick="toggleCandidate('${item.key}')"
                                        >

                                            ${item.count}명

                                            ${icon(
                                                expanded ? "up" : "down",
                                                17
                                            )}

                                        </button>

                                    </div>

                                    ${expanded ? `

                                        <div class="attendee-grid">

                                            ${item.people.map(person => `

                                                <span>
                                                    ${esc(person.name)}
                                                </span>

                                            `).join("")}

                                        </div>

                                    ` : ""}

                                </div>
                            `;

                        }).join("")}

                    </div>

                </section>

            </div>

            ${bottom(
                selected
                    ? `${longDate(selected.date)} ${koreanTime(selected.time)}로 확정`
                    : "일정 확정하기",

                "confirmSchedule()",

                !selected || !selected.count
            )}

        </main>
    `;
}

function confirmSchedule() {

    const m = meeting();

    const selected = getCandidates().find(
        item => item.key === state.selectedCandidate
    );

    if (!selected || !selected.count) return;

    m.final = {

        date: selected.date,

        time: selected.time,

        attendees: selected.people.map(
            person => person.id
        )
    };

    m.people = selected.people.map(person => ({

        id: person.id,

        name: person.name
    }));

    go("confirmed");
}


/* ========================================
   24. 확정된 모임 현황
   확정된 일정 확인 버튼 제거
======================================== */

function renderConfirmed() {

    const m = meeting();

    const attendees = m.members.filter(
        member => m.final.attendees.includes(
            member.id
        )
    );

    app.innerHTML = `
        <main class="screen">

            ${header(
                "모임 현황",
                "go('home')"
            )}

            <div class="content ticket-content">

                <img
                    class="ticket-chick"
                    src="./img/100_per.webp"
                    alt=""
                >

                <div class="ticket">

                    <div class="ticket-top">

                        <span class="badge">

                            일정 확정

                        </span>

                        <h2>${esc(m.name)}</h2>

                        <h3>

                            ${longDate(m.final.date)}

                            ${koreanTime(m.final.time)}

                        </h3>

                        <p>

                            총무 ${esc(m.members[0].name)}
                            · 참석 ${attendees.length}명

                        </p>

                    </div>

                    <div class="ticket-bottom">

                        <div class="row">

                            <h3>확정 참석자</h3>

                            <strong class="receive">

                                ${attendees.length}명

                            </strong>

                        </div>

                        <div class="ticket-members">

                            ${attendees.map(person => `

                                <div class="ticket-member">

                                    <span class="check-circle">
                                        ✓
                                    </span>

                                    ${esc(person.name)}

                                    ${person.id === 0 ? `

                                        <span class="host-badge">
                                            총무
                                        </span>

                                    ` : ""}

                                </div>

                            `).join("")}

                        </div>

                    </div>

                </div>

            </div>

            ${bottom(
                "공유하기",
                "openShareSheet('schedule')"
            )}

        </main>
    `;
}


/* ========================================
   25. 공유 바텀시트
======================================== */

function openShareSheet(type) {

    const schedule = type === "schedule";

    openSheet(`

        ${sheetHeader(
            schedule
                ? "일정 확정 공유"
                : "정산 결과 공유"
        )}

        <div class="share-options">

            <button
                class="share-option"
                onclick="shareByLink('${type}')"
            >

                <span class="share-icon">

                    ${icon("link", 27)}

                </span>

                <strong>링크로 공유</strong>

                <p>

                    ${
                        schedule
                            ? "확정된 일정 링크 보내기"
                            : "최신 내역 링크 보내기"
                    }

                </p>

            </button>

            <button
                class="share-option"
                onclick="shareImage('${type}')"
            >

                <span class="share-icon image">

                    ${icon("image", 27)}

                </span>

                <strong>이미지로 공유</strong>

                <p>

                   ${
                        schedule
                            ? "확정된 일정<br>한 장으로 보내기"
                            : "결과를 한 장으로 보내기"
                    }
                </p>

            </button>

        </div>

    `);
}

/* ========================================
   링크로 공유
======================================== */

async function shareByLink(type) {

    const m = meeting();

    // 정산 결과 링크 공유

    if (type === "settlement") {

        closeModal();

        go("settlementImage");

        await copySettlementPreviewLink();

        return;

    }

    // 기존 일정 확정 링크 공유

    const data = {
        name: m.name,
        host: m.members[0].name,
        final: m.final,
        people: m.people,
        expenses: []
    };

    const link =
        location.href.split("#")[0] +
        `#${type}=` +
        encodeURIComponent(JSON.stringify(data));

    closeModal();

    copyText(link);

}


/* ========================================
   이미지로 공유
======================================== */

async function shareImage(type) {

    // 기존 확정 일정 이미지 공유 유지

    if (type === "schedule") {

        go("scheduleImage");

        return;

    }

    // 정산 영수증 이미지만 공유

    if (type === "settlement") {

        closeModal();

        go("receiptImage");

        return;

    }

}


/* 정산 링크 복사 */

async function copySettlementPreviewLink() {

    const m = meeting();

    const data = {
        name: m.name,
        host: m.members[0].name,
        final: m.final,
        people: m.people,
        expenses: m.expenses
    };

    const link =
        location.href.split("#")[0] +
        "#settlement=" +
        encodeURIComponent(JSON.stringify(data));

    const title = $("#settlementCopyTitle");

    const guide = $("#settlementCopyGuide");

    let copied = false;

    try {

        await navigator.clipboard.writeText(link);

        copied = true;

    } catch {

        const input = document.createElement("textarea");

        input.value = link;

        input.style.position = "fixed";
        input.style.left = "-9999px";

        document.body.appendChild(input);

        input.select();

        try {

            copied = document.execCommand("copy");

        } catch {

            copied = false;

        }

        input.remove();

    }

    if (copied) {

    m.settled = true;

    saveCurrentState();

}

    title.textContent = copied
        ? "정산 링크를 복사했어요!"
        : "정산 결과가 준비됐어요!";

    guide.textContent = copied
        ? "참석자에게 링크를 보내 주세요."
        : "아래에서 정산 결과를 공유해 주세요.";

}


/* ========================================
   기존 이미지 다운로드 함수 유지
======================================== */

async function downloadLegacyImage(type) {

    // 확정 일정 이미지 미리보기로 이동

    if (type === "schedule") {

        go("scheduleImage");

        return;
    }

    // 정산 결과 이미지 생성

    const m = meeting();

    const canvas = document.createElement("canvas");

    const result = calculateSettlement();

    const lines = [

        `총 지출 ${money(result.total)}`
    ];

    result.transfers.forEach(item => {

        lines.push(

            `${personName(item.from)} → ` +

            `${personName(item.to)}  ` +

            `${money(item.amount)}`
        );
    });

    if (!result.transfers.length) {

        lines.push("추가로 송금할 금액이 없어요.");
    }

    canvas.width = 900;

    canvas.height = Math.max(
        850,
        420 + lines.length * 65
    );

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#FFF8E3";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle = "#FFFFFF";

    ctx.fillRect(
        45,
        45,
        canvas.width - 90,
        canvas.height - 90
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#FF933E";

    ctx.font = "bold 40px sans-serif";

    ctx.fillText("옹기종기", 450, 130);

    ctx.fillStyle = "#1B1814";

    ctx.font = "bold 44px sans-serif";

    ctx.fillText(m.name, 450, 215, 740);

    ctx.font = "bold 32px sans-serif";

    ctx.fillText("정산 결과", 450, 285);

    ctx.font = "30px sans-serif";

    lines.forEach((line, index) => {

        ctx.fillText(
            line,
            450,
            365 + index * 65,
            730
        );
    });

    const blob = await new Promise(resolve => {

        canvas.toBlob(resolve, "image/png");
    });

    if (!blob) {

        toast("이미지 생성에 실패했어요.");

        return;
    }

    closeModal();

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = "옹기종기_정산결과.png";

    document.body.appendChild(a);

    a.click();

    a.remove();

    setTimeout(() => {

        URL.revokeObjectURL(url);

    }, 30000);

    toast("이미지 다운로드를 시작했어요.");
}


/* ========================================
   27. 확정 일정 이미지 미리보기
======================================== */

function renderScheduleImage() {

    const m = meeting();

    if (!m || !m.final) {

        go("home");

        return;
    }

    app.innerHTML = `

        <main class="screen schedule-image-screen">

            ${header(
                "확정 일정 이미지",
                "go('confirmed')"
            )}

            <div class="content schedule-image-content">

                <div class="schedule-image-preview">

                    <div
                        class="schedule-image-loading"
                        id="scheduleImageLoading"
                    >

                        이미지를 만들고 있어요.

                    </div>

                    <canvas
                        id="scheduleImageCanvas"
                        width="1179"
                        height="1980"
                        aria-label="확정 일정 이미지"
                    ></canvas>

                </div>

            </div>

            <footer class="schedule-image-bottom">

                <button
                    class="btn schedule-save-btn"
                    id="scheduleSaveButton"
                    onclick="saveScheduleImage()"
                    disabled
                >

                    ${icon("download", 19)}

                    이미지 저장

                </button>

                <button
                    class="btn schedule-share-btn"
                    id="scheduleShareButton"
                    onclick="simulateScheduleShare()"
                    disabled
                >

                    ${icon("share", 19)}

                    이미지 공유

                </button>

            </footer>

        </main>

    `;

    createScheduleImage();
}


/* ========================================
   28. 이미지 불러오기
======================================== */

function loadScheduleAsset(src) {

    return new Promise((resolve, reject) => {

        const image = new Image();

        image.onload = () => {

            resolve(image);
        };

        image.onerror = () => {

            reject(
                new Error(
                    `이미지를 불러올 수 없습니다. ${src}`
                )
            );
        };

        image.src = src;
    });
}


/* ========================================
   29. 캔버스 둥근 사각형
======================================== */

function drawScheduleRoundRect(
    ctx,
    x,
    y,
    width,
    height,
    radius
) {

    ctx.beginPath();

    ctx.moveTo(x + radius, y);

    ctx.lineTo(x + width - radius, y);

    ctx.quadraticCurveTo(
        x + width,
        y,
        x + width,
        y + radius
    );

    ctx.lineTo(
        x + width,
        y + height - radius
    );

    ctx.quadraticCurveTo(
        x + width,
        y + height,
        x + width - radius,
        y + height
    );

    ctx.lineTo(
        x + radius,
        y + height
    );

    ctx.quadraticCurveTo(
        x,
        y + height,
        x,
        y + height - radius
    );

    ctx.lineTo(
        x,
        y + radius
    );

    ctx.quadraticCurveTo(
        x,
        y,
        x + radius,
        y
    );

    ctx.closePath();
}


/* ========================================
   30. 이미지 텍스트 크기 조절
======================================== */

function drawScheduleText(
    ctx,
    text,
    x,
    y,
    maxWidth,
    fontSize,
    fontWeight,
    color
) {

    let size = fontSize;

    const fontFamily =
        '"Noto Sans KR", "Malgun Gothic", sans-serif';

    ctx.textAlign = "center";

    ctx.textBaseline = "middle";

    ctx.fillStyle = color;

    ctx.font =
        `${fontWeight} ${size}px ${fontFamily}`;

    while (
        ctx.measureText(text).width > maxWidth &&
        size > 28
    ) {

        size -= 2;

        ctx.font =
            `${fontWeight} ${size}px ${fontFamily}`;
    }

    ctx.fillText(
        text,
        x,
        y,
        maxWidth
    );
}


/* ========================================
   31. 참석자 이름 줄바꿈
======================================== */

function getScheduleNameLines(
    ctx,
    names,
    maxWidth
) {

    const lines = [];

    let currentLine = "";

    names.forEach(name => {

        const nextLine = currentLine

            ? `${currentLine}, ${name}`

            : name;

        if (
            ctx.measureText(nextLine).width > maxWidth &&
            currentLine
        ) {

            lines.push(currentLine);

            currentLine = name;

        } else {

            currentLine = nextLine;
        }
    });

    if (currentLine) {

        lines.push(currentLine);
    }

    return lines;
}

function scheduleImageTime(time) {

    if (time === "아무 때나") {

        return "아무 때나";
    }

    const [hour, minute] = time
        .split(":")
        .map(Number);

    const period = hour >= 12
        ? "오후"
        : "오전";

    const displayHour = hour % 12 || 12;

    return `${period} ${displayHour}:${pad(minute)}`;
}


/* ========================================
   32. 확정 일정 이미지 생성
======================================== */

async function createScheduleImage() {

    const m = meeting();

    const canvas = document.getElementById(
        "scheduleImageCanvas"
    );

    if (!canvas || !m || !m.final) return;

    const ctx = canvas.getContext("2d");

    try {

        if (document.fonts) {

            await Promise.all([

                document.fonts.load(
                    '400 46px "Noto Sans KR"',
                    "참여 인원"
                ),

                document.fonts.load(
                    '700 70px "Noto Sans KR"',
                    "옹기종기"
                ),

                document.fonts.load(
                    '800 370px "Noto Sans KR"',
                    "23"
                )

            ]).catch(() => {});
        }

        const [
            chickImage,
            logoImage
        ] = await Promise.all([

            loadScheduleAsset("./img/light.png"),

            loadScheduleAsset("./img/logo.fin.png")
        ]);

        if (!canvas.isConnected) return;

        const date = parseDate(m.final.date);

        const year = date.getFullYear();

        const month = date.getMonth() + 1;

        const day = date.getDate();

        const weekday = weekdays[date.getDay()];

        const time = scheduleImageTime(
            m.final.time
        );

        const attendees = m.members.filter(
            person => m.final.attendees.includes(
                person.id
            )
        );

        const names = attendees.map(
            person => person.name
        );

        ctx.font =
            '400 46px "Noto Sans KR", sans-serif';

        const nameLines = getScheduleNameLines(
            ctx,
            names,
            990
        );

        canvas.width = 1179;

        canvas.height =
            1980 +
            Math.max(0, nameLines.length - 1) * 70;

        const width = canvas.width;

        const height = canvas.height;

        const centerX = width / 2;

        ctx.imageSmoothingEnabled = true;

        ctx.imageSmoothingQuality = "high";


        // 전체 흰색 배경

        ctx.fillStyle = "#FFFFFF";

        ctx.fillRect(
            0,
            0,
            width,
            height
        );


        // 모임 이름

        drawScheduleText(
            ctx,
            m.name,
            centerX,
            108,
            1060,
            72,
            800,
            "#211708"
        );


        // 달력 카드

        const cardX = 80;

        const cardY = 583;

        const cardWidth = 1019;

        const cardHeight = 912;

        const cardRadius = 86;

        drawScheduleRoundRect(
            ctx,
            cardX,
            cardY,
            cardWidth,
            cardHeight,
            cardRadius
        );

        ctx.fillStyle = "#FFFFFF";

        ctx.fill();


        // 노란색 년월 영역

        ctx.save();

        drawScheduleRoundRect(
            ctx,
            cardX,
            cardY,
            cardWidth,
            cardHeight,
            cardRadius
        );

        ctx.clip();

        ctx.fillStyle = "#FFEFBF";

        ctx.fillRect(
            cardX,
            cardY,
            cardWidth,
            233
        );

        ctx.restore();


        // 달력 테두리

        drawScheduleRoundRect(
            ctx,
            cardX,
            cardY,
            cardWidth,
            cardHeight,
            cardRadius
        );

        ctx.strokeStyle = "#EEDDA8";

        ctx.lineWidth = 3;

        ctx.stroke();


        // 병아리 캐릭터

        ctx.drawImage(

            chickImage,

            chickImage.naturalWidth * 0.0884,

            chickImage.naturalHeight * 0.0844,

            chickImage.naturalWidth * 0.8263,

            chickImage.naturalHeight * 0.8716,

            45,
            210,
            1089,
            435
        );


        // 연도 및 월

        drawScheduleText(
            ctx,

            `${year}년 ${month}월`,

            centerX,

            720,

            860,

            82,

            700,

            "#211708"
        );


        // 큰 날짜

        drawScheduleText(
            ctx,

            String(day),

            centerX,

            1015,

            840,

            370,

            800,

            "#211708"
        );


        // 요일 배지

        const badgeWidth = 214;

        const badgeHeight = 104;

        const badgeX =
            centerX - badgeWidth / 2;

        const badgeY = 1278;

        drawScheduleRoundRect(

            ctx,

            badgeX,

            badgeY,

            badgeWidth,

            badgeHeight,

            52
        );

        ctx.fillStyle = "#FFF8E3";

        ctx.fill();

        drawScheduleText(
            ctx,

            `${weekday}요일`,

            centerX,

            badgeY + badgeHeight / 2,

            185,

            43,

            500,

            "#211708"
        );


        // 옹기종기 로고

        ctx.drawImage(

            logoImage,

            logoImage.naturalWidth * 0.296875,

            logoImage.naturalHeight * 0.19140625,

            logoImage.naturalWidth * 0.40495,

            logoImage.naturalHeight * 0.61328,

            857,
            1279,
            134,
            135
        );


        // 확정 날짜 및 시간

        const fullDateText =
            `${year}년 ` +
            `${month}월 ` +
            `${day}일 ` +
            `(${weekday}) · ${time}`;

        drawScheduleText(
            ctx,

            fullDateText,

            centerX,

            1638,

            1060,

            52,

            700,

            "#211708"
        );


        // 구분선

        ctx.beginPath();

        ctx.moveTo(174, 1715);

        ctx.lineTo(1005, 1715);

        ctx.strokeStyle = "#EDE7D9";

        ctx.lineWidth = 3;

        ctx.stroke();


        // 참여 인원

        drawScheduleText(
            ctx,

            `참여 인원 ${attendees.length}명`,

            centerX,

            1770,

            980,

            43,

            700,

            "#211708"
        );


        // 참석자 이름

        nameLines.forEach((line, index) => {

            drawScheduleText(
                ctx,

                line,

                centerX,

                1844 + index * 70,

                990,

                46,

                400,

                "#746F69"
            );
        });


        // 이미지 생성 완료

        const loading = document.getElementById(
            "scheduleImageLoading"
        );

        if (loading) {

            loading.remove();
        }

        const saveButton = document.getElementById(
            "scheduleSaveButton"
        );

        const shareButton = document.getElementById(
            "scheduleShareButton"
        );

        if (saveButton) {

            saveButton.disabled = false;
        }

        if (shareButton) {

            shareButton.disabled = false;
        }

    } catch (error) {

        console.error(
            "확정 일정 이미지 생성 오류",
            error
        );

        const loading = document.getElementById(
            "scheduleImageLoading"
        );

        if (loading && canvas.isConnected) {

            loading.textContent =
                "이미지를 불러오지 못했어요.";

            toast(
                "light.png와 logo.fin.png 경로를 확인해 주세요."
            );
        }
    }
}


/* ========================================
   33. 확정 일정 이미지 저장
======================================== */

function saveScheduleImage() {

    const canvas = document.getElementById(
        "scheduleImageCanvas"
    );

    const m = meeting();

    if (!canvas || !m?.final) return;

    const safeName = m.name.replace(
        /[\\/:*?"<>|]/g,
        "_"
    );

    try {

        canvas.toBlob(blob => {

            if (!blob) {

                toast("이미지를 저장하지 못했어요.");

                return;
            }

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                `옹기종기_${safeName}_확정일정.png`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);

            toast("이미지 다운로드를 시작했어요.");

        }, "image/png");

    } catch (error) {

        console.error(
            "이미지 저장 실패",
            error
        );

        toast("이미지 저장에 실패했어요. 로컬 서버에서 실행해 주세요.");
    }
}


/* ========================================
   34. 이미지 공유 시연
======================================== */

function simulateScheduleShare() {

    const shareButton = document.getElementById(
        "scheduleShareButton"
    );

    if (!shareButton || shareButton.disabled) return;

    const originalHTML = shareButton.innerHTML;

    shareButton.disabled = true;

    shareButton.textContent = "공유 중...";

    setTimeout(() => {

        if (!shareButton.isConnected) return;

        shareButton.innerHTML = originalHTML;

        shareButton.disabled = false;

        toast("이미지를 공유했어요.");

    }, 800);
}


/* ========================================
   35. 확정 일정 캘린더
======================================== */

function openFinalCalendar() {

    const date = parseDate(
        meeting().final.date
    );

    state.calendarYear = date.getFullYear();

    state.calendarMonth = date.getMonth();

    go("finalCalendar");
}

function renderFinalCalendar() {

    const m = meeting();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "확정된 일정",
                "go('confirmed')"
            )}

            <div class="content">

                <h2 class="page-title">

                    ${esc(m.name)}

                </h2>

                <p class="sub">

                    모두의 일정이 확정되었어요.

                </p>

                <div class="final-calendar">

                    ${calendar("final")}

                </div>

                <div class="final-info">

                    <span class="badge green">

                        일정 확정

                    </span>

                    <h3>

                        ${longDate(m.final.date)}

                        ${koreanTime(m.final.time)}

                    </h3>

                    <p class="sub">

                        총무 ${esc(m.members[0].name)}
                        · 참석 ${m.final.attendees.length}명

                    </p>

                </div>

            </div>

            ${bottom(
                "모임 보러가기",
                "go('expenses')"
            )}

        </main>
    `;
}


/* ========================================
   36. 차수별 지출 내역
======================================== */

function personName(id) {

    const person = meeting().people.find(
        item => item.id === id
    );

    return person?.name || "참여자";
}

function expenseTotal() {

    return meeting().expenses.reduce(
        (sum, expense) => sum + expense.amount,
        0
    );
}
function getRemainderRecipients(expense) {

    const participants = [...expense.participants];

    const count = participants.length;

    if (!count) return [];

    const remainder = expense.amount % count;

    const key = JSON.stringify([
        expense.amount,
        [...participants].sort((a, b) => a - b)
    ]);

    const previous = expense.randomRemainderRecipients;

    if (
        expense.randomRemainderKey === key &&
        Array.isArray(previous) &&
        previous.length === remainder &&
        previous.every(id => participants.includes(id)) &&
        new Set(previous).size === remainder
    ) {

        return previous;

    }

    const shuffled = [...participants];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];

    }

    expense.randomRemainderRecipients =
        shuffled.slice(0, remainder);

    expense.randomRemainderKey = key;

    saveCurrentState();

    return expense.randomRemainderRecipients;

}


function remainderNote(expense) {

    if (!expense.participants.length) return "";

    const remainder =
        expense.amount % expense.participants.length;

    if (!remainder) return "";

    const names = getRemainderRecipients(expense)

        .map(id => `${personName(id)}님`)

        .join(", ");

    if (remainder === 1) {

        return `남은 1원은 가장 귀여운 ${names}에게 랜덤 배정했어요!`;

    }

    return `남은 ${remainder}원은 가장 귀여운 ${names}에게 1원씩 랜덤 배정했어요!`;

}
function renderExpenses() {

    const m = meeting();

    // 등록된 지출이 없는 경우
    if (m.expenses.length === 0) {

        app.innerHTML = `
            <main class="screen expense-empty-screen">

                ${header(
                    "지출 내역",
                    "go('home')"
                )}

                <div class="content expense-empty-content">

                    <h2 class="page-title">
                        ${esc(m.name)}
                    </h2>

                    <div class="expense-empty-message">

                        <h3>
                            아직 등록한 지출이 없어요.
                        </h3>

                        <p>
                            1차 지출부터 기록해 주세요.
                        </p>

                    </div>

                </div>

                <footer class="bottom expense-empty-bottom">

                    ${button(
                        "＋ 차수 추가",
                        "startExpense()",
                        "secondary"
                    )}

                    ${button(
                        "정산 결과 보기",
                        "go('results')",
                        "primary",
                        true
                    )}

                </footer>

            </main>
        `;

        return;
    }

    app.innerHTML = `
        <main class="screen">

            ${header(
                "모임 정산",
                "go('home')"
            )}

            <div class="content">

                <h2 class="page-title">

                    ${esc(m.name)}

                </h2>

                <p class="sub">

                    ${longDate(m.final.date)}
                    · 참여 ${m.people.length}명

                </p>

                <div class="expense-total">

                    <p>총 지출 금액</p>

                    <h2>${money(expenseTotal())}</h2>

                    <p>

                        총 ${m.expenses.length}차
                        · ${m.people.length}명

                    </p>

                </div>

                <section class="section">

                    <div class="row">

                        <h3 class="section-title">

                            차수별 지출 내역

                        </h3>

        

                    </div>

                    ${m.expenses.length === 0 ? `

                        <div class="empty-expense">

                            <img
                                src="./img/peep.png"
                                alt=""
                            >

                            <h3>

                                아직 지출 내역이 없어요

                            </h3>

                            <p class="sub">

                                차수를 추가하고 지출 금액을 입력해 주세요.

                            </p>

                        </div>

                    ` : `

                        <div class="expense-list">

                            ${m.expenses.map((expense, index) => `

                                <article class="expense-card">

                                    <div class="row">

                                        <h3>

                                            ${index + 1}차
                                            ${esc(expense.name)}

                                        </h3>

                                        <span class="badge">

                                            ${expense.participants.length}명

                                        </span>

                                    </div>

                                    <div class="expense-price">

                                        ${money(expense.amount)}

                                    </div>

                                   <div class="expense-detail-info">

    <!-- 결제자 및 부담 인원 -->

    <div class="expense-payment-info">

        <strong>
            ${esc(personName(expense.payer))}
        </strong>

        결제 · ${expense.participants.length}명 부담

    </div>

    <!-- 비용을 나눌 사람 -->

    <div class="expense-participant-info">

        <span>
            비용을 나눌 사람 ·
        </span>

        <strong>
            ${expense.participants.map(id =>
                esc(personName(id))
            ).join(", ")}
        </strong>

    </div>

    <!-- 1인당 부담액 -->

    <div class="expense-individual-price">

        <span>
            1인당 부담액
        </span>

        <strong>
            ${
                expense.amount % expense.participants.length
                    ? "약 "
                    : ""
            }
            ${money(
                Math.floor(
                    expense.amount /
                    expense.participants.length
                )
            )}
        </strong>
        ${expense.amount % expense.participants.length ? `

    <p class="random-remainder-note">

        ${esc(remainderNote(expense))}

    </p>

` : ""}

    </div>

</div>

                                    <div class="expense-actions">

                                        <button
                                            onclick="startExpense(${index})"
                                        >
                                            수정하기
                                        </button>

                                        <button
                                            class="delete-btn"
                                            onclick="deleteExpense(${index})"
                                        >
                                            삭제하기
                                        </button>

                                    </div>

                                </article>

                            `).join("")}

                        </div>


                    `}

                </section>

            </div>

           <footer class="bottom expense-empty-bottom">

    ${button(
        "＋ 차수 추가",
        "startExpense()",
        "secondary"
    )}

    ${button(
        "정산 결과 보기",
        "go('results')",
        "primary",
        !m.expenses.length
    )}

</footer>

        </main>
    `;
}

function deleteExpense(index) {

    openSheet(`

        ${sheetHeader("지출 내역 삭제")}

        <p class="sub">

            ${index + 1}차 지출 내역을 삭제할까요?

        </p>

        ${button(
            "삭제하기",
            `confirmDeleteExpense(${index})`
        )}

        ${button(
            "취소",
            "closeModal()",
            "secondary"
        )}

    `);
}

function confirmDeleteExpense(index) {

    const m = meeting();

    m.expenses.splice(index, 1);

    m.settled = false;

    closeModal();

    renderKeepScroll();

    toast("지출 내역을 삭제했어요.");
}


/* ========================================
   37. 지출 내역 입력 및 수정
======================================== */

/* ========================================
   37. 차수별 지출 입력 바텀시트
======================================== */

let expensePeople = [];

function startExpense(index = null) {

    const m = meeting();

    state.editingExpense = index;

    expensePeople = m.people.map(person => ({
        ...person
    }));

    if (index !== null) {

        state.expenseDraft = JSON.parse(
            JSON.stringify(m.expenses[index])
        );

    } else {

        state.expenseDraft = {
            name: "",
            amount: 0,
            payer: null,
            participants: []
        };

    }

    renderExpenseForm();
}


/* ========================================
   지출 입력 바텀시트
======================================== */

function renderExpenseForm() {

    const m = meeting();

    const d = state.expenseDraft;

    if (!d) {
        go("expenses");
        return;
    }

    if (!expensePeople.length) {
        expensePeople = m.people.map(p => ({ ...p }));
    }

    const round = state.editingExpense === null
        ? m.expenses.length + 1
        : state.editingExpense + 1;

    const isEdit = state.editingExpense !== null;

    openSheet(`

        <div class="expense-sheet">

            ${sheetHeader(
                isEdit
                    ? `${round}차 지출 수정`
                    : `${round}차 지출 입력`
            )}

            <p class="expense-sheet-guide">
                ${
                    isEdit
                    ? "등록한 지출 내역을 수정할 수 있어요."
                    : `${round}차를 저장하면 ${round + 1}차를 추가할 수 있어요.`
                }
            </p>

            <!-- 지출 이름 -->

            <div class="expense-field">

                <label for="expenseName">
                    지출 이름
                </label>

                <input
                    type="text"
                    id="expenseName"
                    class="expense-input"
                    maxlength="24"
                    placeholder="예. 저녁 식사"
                    value="${esc(d.name)}"
                    oninput="
                        state.expenseDraft.name = this.value;
                        updateExpensePreview();
                    "
                >

            </div>

            <!-- 결제 금액 -->

            <div class="expense-field">

                <label for="expenseAmount">
                    결제 금액
                </label>

                <div class="expense-amount-box">

                    <input
                        type="text"
                        id="expenseAmount"
                        class="expense-input"
                        inputmode="numeric"
                        placeholder="0"
                        value="${
                            d.amount
                            ? d.amount.toLocaleString("ko-KR")
                            : ""
                        }"
                        oninput="updateAmount(this)"
                    >

                    <span>원</span>

                </div>

            </div>



            <!-- 결제자 -->

                <div class="expense-field">

                    <label for="expensePayer">
                        결제자
                    </label>

                    <div class="payer-dropdown" id="payerDropdown">

                        <button
                            type="button"
                            class="payer-trigger"
                            id="expensePayer"
                            onclick="togglePayerDropdown()"
                            aria-expanded="false"
                        >

                            <span id="payerSelectedName">
                                ${
                                    esc(
                                        expensePeople.find(
                                            p => p.id === d.payer
                                        )?.name || "이름 선택"
                                    )
                                }
                            </span>

                            <span class="payer-arrow">
                                ${icon("down", 16)}
                            </span>

                        </button>

                        <div
                            class="payer-options"
                            id="payerOptions"
                            hidden
                        >

                            ${expensePayerOptions()}

                        </div>

                    </div>

                </div>

            <!-- 비용을 나눌 사람 -->

            <section class="expense-members">

                <div class="expense-members-header">

                    <div class="expense-members-title">

                        <strong>
                            비용을 나눌 사람
                        </strong>

                        <span id="expenseMemberCount">
                            0/${expensePeople.length}명
                        </span>

                    </div>

                    <button
                        type="button"
                        id="expenseSelectAll"
                        onclick="toggleAllParticipants()"
                    >
                        전체 선택
                    </button>

                </div>

                <p class="expense-members-guide">
                    확정된 일정의 참석자
                    ${m.people.length}명을 불러왔어요.
                </p>

                <div
                    class="expense-member-grid"
                    id="participantList"
                ></div>

                <!-- 인원 추가 -->

                <button
                    type="button"
                    class="expense-add-person"
                    onclick="toggleExpensePersonInput()"
                >
                    <span>＋</span>
                    인원 추가
                </button>

                <div
                    class="expense-extra-person"
                    id="expenseExtraPerson"
                    hidden
                >

                    <input
                        type="text"
                        class="expense-input"
                        id="extraParticipant"
                        maxlength="10"
                        placeholder="이름을 입력해 주세요."
                        onkeydown="
                            if (
                                event.key === 'Enter' &&
                                !event.isComposing
                            ) {
                                addParticipant();
                            }
                        "
                    >

                    <button
                        type="button"
                        onclick="addParticipant()"
                    >
                        추가
                    </button>

                </div>

            </section>

            <!-- 1인당 부담액 -->

            <div class="expense-share-preview">

                <span>
                    1인당 부담액
                </span>

                <strong id="splitPreview">
                    —
                </strong>

            </div>

            <!-- 저장 버튼 -->

            ${button(
                isEdit ? "수정하기" : "저장하기",
                "submitExpenseSheet()",
                "primary",
                true,
                "saveExpenseButton"
            )}

        </div>

    `, true);

    updateParticipantList();

    updateExpensePreview();
}


/* ========================================
   결제자 목록
======================================== */

/* ========================================
   결제자 드롭다운
======================================== */

function expensePayerOptions() {

    const d = state.expenseDraft;

    return expensePeople.map(person => `

        <button
            type="button"
            class="payer-option
                ${d.payer === person.id ? "selected" : ""}"
            onclick="selectExpensePayer(${person.id})"
        >

            ${esc(person.name)}

        </button>

    `).join("");
}


/* 드롭다운 열기 및 닫기 */

function togglePayerDropdown() {

    const dropdown = $("#payerDropdown");

    const options = $("#payerOptions");

    const trigger = $("#expensePayer");

    const isOpen = options.hidden;

    options.hidden = !isOpen;

    dropdown.classList.toggle("open", isOpen);

    trigger.setAttribute(
        "aria-expanded",
        String(isOpen)
    );

    if (isOpen) {

        const selected = options.querySelector(".selected");

        if (selected) {

            selected.scrollIntoView({
                block: "nearest"
            });

        }

    }

}


/* 결제자 선택 */

function selectExpensePayer(id) {

    const person = expensePeople.find(
        person => person.id === id
    );

    if (!person) return;

    state.expenseDraft.payer = id;

    $("#payerSelectedName").textContent = person.name;

    $("#payerOptions").innerHTML =
        expensePayerOptions();

    closePayerDropdown();

    updateExpensePreview();
}


/* 드롭다운 닫기 */

function closePayerDropdown() {

    const dropdown = $("#payerDropdown");

    if (!dropdown) return;

    $("#payerOptions").hidden = true;

    dropdown.classList.remove("open");

    $("#expensePayer").setAttribute(
        "aria-expanded",
        "false"
    );

}


/* 다른 영역 클릭 시 드롭다운만 닫기 */

document.addEventListener("click", event => {

    const dropdown = $("#payerDropdown");

    if (
        dropdown &&
        !dropdown.contains(event.target)
    ) {

        closePayerDropdown();

    }

});

/* ========================================
   결제 금액 자동 콤마
======================================== */

function updateAmount(input) {

    const digits = input.value
        .replace(/\D/g, "")
        .slice(0, 10);

    state.expenseDraft.amount = Number(digits);

    input.value = digits
        ? Number(digits).toLocaleString("ko-KR")
        : "";

    updateExpensePreview();
}


/* ========================================
   참여 인원 목록
======================================== */

function updateParticipantList() {

    const d = state.expenseDraft;

    const count = d.participants.length;

    const total = expensePeople.length;

    $("#participantList").innerHTML =
        expensePeople.map(person => {

            const selected =
                d.participants.includes(person.id);

            return `

                <button
                    type="button"
                    class="expense-person-chip
                        ${selected ? "selected" : ""}"
                    aria-pressed="${selected}"
                    onclick="toggleParticipant(${person.id})"
                >

                    ${esc(person.name)}

                </button>

            `;

        }).join("");

    $("#expenseMemberCount").textContent =
        `${count}/${total}명`;

    $("#expenseSelectAll").textContent =
        count === total && total > 0
            ? "전체 해제"
            : "전체 선택";
}


/* ========================================
   개인 선택 및 해제
======================================== */

function toggleParticipant(id) {

    const d = state.expenseDraft;

    if (d.participants.includes(id)) {

        d.participants = d.participants.filter(
            item => item !== id
        );

    } else {

        d.participants.push(id);

    }

    updateParticipantList();

    updateExpensePreview();
}


/* ========================================
   전체 선택 및 해제
======================================== */

function toggleAllParticipants() {

    const d = state.expenseDraft;

    d.participants =
        d.participants.length === expensePeople.length
        ? []
        : expensePeople.map(person => person.id);

    updateParticipantList();

    updateExpensePreview();
}


/* ========================================
   인원 추가 입력창
======================================== */

function toggleExpensePersonInput() {

    const box = $("#expenseExtraPerson");

    box.hidden = !box.hidden;

    if (!box.hidden) {

        $("#extraParticipant").focus();

        box.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }

}


/* ========================================
   인원 추가
======================================== */

function addParticipant() {

    const m = meeting();

    const input = $("#extraParticipant");

    const name = input.value.trim();

    if (!name) {

        toast("이름을 입력해 주세요.");
        return;

    }

    if (
        expensePeople.some(person =>
            person.name === name
        )
    ) {

        toast("이미 추가된 참여자예요.");
        return;

    }

    const id = Math.max(
        0,
        ...m.members.map(person => person.id),
        ...expensePeople.map(person => person.id)
    ) + 1;

    expensePeople.push({
        id,
        name
    });

    state.expenseDraft.participants.push(id);

    input.value = "";

    $("#expenseExtraPerson").hidden = true;

    $("#payerOptions").innerHTML =
    expensePayerOptions();

    updateParticipantList();

    updateExpensePreview();

    toast("참여자를 추가했어요.");
}


/* ========================================
   1인당 부담액 실시간 계산
======================================== */

function updateExpensePreview() {

    const d = state.expenseDraft;

    const count = d.participants.length;

    const amount = d.amount;

    const preview = $("#splitPreview");

    if (amount > 0 && count > 0) {

        const share = Math.floor(amount / count);

        const remainder = amount % count;

        preview.textContent = remainder
            ? `${money(share)} ~ ${money(share + 1)}`
            : money(share);

    } else {

        preview.textContent = "—";

    }

    $("#saveExpenseButton").disabled = !(

        d.name.trim() &&
        amount > 0 &&
        d.payer !== null &&
        d.payer !== undefined &&
        count > 0

    );
}


/* ========================================
   바텀시트 저장
======================================== */

function submitExpenseSheet() {

    const m = meeting();

    const d = state.expenseDraft;

    if (
        !d.name.trim() ||
        d.amount <= 0 ||
        d.payer == null ||
        !d.participants.length
    ) {

        toast("입력 항목을 확인해 주세요.");
        return;

    }

    m.people = expensePeople.map(person => ({
        ...person
    }));

    saveExpense();
}

function saveExpense() {

    const m = meeting();

    const d = state.expenseDraft;

    if (
        !d.name.trim() ||
        d.amount <= 0 ||
        !d.participants.length
    ) {

        toast("입력 항목을 확인해 주세요.");

        return;
    }

    const expense = {

        ...d,

        name: d.name.trim(),

        participants: [...d.participants]
    };

    if (state.editingExpense === null) {

        m.expenses.push(expense);

    } else {

        m.expenses[state.editingExpense] = expense;
    }

    m.settled = false;

    go("expenses");
}


/* ========================================
   38. 정산 계산
======================================== */

function calculateSettlement() {

    const m = meeting();

    const summary = {};

    m.people.forEach(person => {

        summary[person.id] = {

            id: person.id,

            name: person.name,

            paid: 0,

            share: 0,

            balance: 0,

            details: []
        };
    });

    const debts = {};

    let total = 0;

    m.expenses.forEach((expense, index) => {

        total += expense.amount;

        summary[expense.payer].paid += expense.amount;

        const count = expense.participants.length;

        const base = Math.floor(
            expense.amount / count
        );

        const remainder = expense.amount % count;

       const recipients = getRemainderRecipients(expense);

expense.participants.forEach(id => {

    const amount =
        base + (recipients.includes(id) ? 1 : 0);

            summary[id].share += amount;

            summary[id].details.push({

                round: index + 1,

                name: expense.name,

                payer: expense.payer,

                amount
            });

            if (id !== expense.payer) {

                const key = `${id}:${expense.payer}`;

                debts[key] =
                    (debts[key] || 0) + amount;
            }
        });
    });

    Object.values(summary).forEach(person => {

        person.balance =
            person.paid - person.share;
    });

    const transfers = [];

    const processed = new Set();

    for (const key of Object.keys(debts)) {

        const [from, to] = key
            .split(":")
            .map(Number);

        const pair = [

            Math.min(from, to),

            Math.max(from, to)

        ].join(":");

        if (processed.has(pair)) continue;

        processed.add(pair);

        const reverse =
            debts[`${to}:${from}`] || 0;

        const difference =
            debts[key] - reverse;

        if (difference > 0) {

            transfers.push({

                from,

                to,

                amount: difference
            });

        } else if (difference < 0) {

            transfers.push({

                from: to,

                to: from,

                amount: Math.abs(difference)
            });
        }
    }

    return {

        total,

        summary,

        transfers
    };
}


/* ========================================
   39. 전체 정산 결과
======================================== */

function toggleResult(id) {

    state.expandedResult =
        state.expandedResult === id
            ? null
            : id;

    renderKeepScroll();
}

function balanceText(balance) {

    if (balance > 0) {

        return `받을 금액 ${money(balance)}`;
    }

    if (balance < 0) {

        return `보낼 금액 ${money(Math.abs(balance))}`;
    }

    return "정산 금액 없음";
}

/* ========================================
   39. 정산 결과 화면
======================================== */

function renderResults() {

    const m = meeting();

    const result = calculateSettlement();

    app.innerHTML = `

        <main class="screen settlement-result-screen">

            ${header(
                "정산 결과",
                m.settled ? "go('home')" : "go('expenses')"
            )}

            <div class="content settlement-result-content">

                <!-- 모임 이름 -->

                <h2 class="page-title">
                    ${esc(m.name)}
                </h2>

                <!-- 정산 결과 / 총무 -->

                <div class="settlement-result-heading">

                    <span>
                        정산 결과
                    </span>

                    <span class="settlement-host-badge">
                        총무
                    </span>

                </div>

                <!-- 개인별 정산 결과 -->

                <div class="settlement-person-list">

                    ${m.people.map(person => {

                        const expanded =
                            state.expandedResult === person.id;

                        return `

                            <section
                                class="settlement-person-card
                                ${expanded ? "expanded" : ""}"
                            >

                                <button
                                    type="button"
                                    class="settlement-person-header"
                                    onclick="toggleResult(${person.id})"
                                    aria-expanded="${expanded}"
                                >

                                    <strong>
                                        ${esc(person.name)}
                                    </strong>

                                    <span class="settlement-arrow">

                                        ${icon(
                                            expanded ? "up" : "down",
                                            16
                                        )}

                                    </span>

                                </button>

                                ${
                                    expanded
                                    ? renderSettlementDetail(
                                        person,
                                        result
                                    )
                                    : ""
                                }

                            </section>

                        `;

                    }).join("")}

                </div>

            </div>

            <!-- 하단 고정 버튼 -->

            <footer class="bottom settlement-result-bottom">

                ${button(
                    "전체 정산 내역",
                    "finishSettlement()",
                    "secondary"
                )}

                ${button(
                    "공유하기",
                    "openSettlementShareOptions()",
                    "primary"
                )}

            </footer>

        </main>

    `;
}


/* ========================================
   개인별 정산 상세 내역
======================================== */

function renderSettlementDetail(person, result) {

    const id = person.id;

    const sendMap = new Map();

    const receiveMap = new Map();

    /*
       상계 전 금액 계산

       기존 정산 계산 결과의 details를 활용하여
       차수별 부담액과 나머지 금액 배분을 유지
    */

    Object.values(result.summary).forEach(member => {

        member.details.forEach(detail => {

            if (member.id === detail.payer) return;

            if (detail.amount <= 0) return;

            // 내가 보내야 하는 금액

            if (member.id === id) {

                sendMap.set(
                    detail.payer,
                    (sendMap.get(detail.payer) || 0)
                    + detail.amount
                );

            }

            // 내가 받아야 하는 금액

            if (detail.payer === id) {

                receiveMap.set(
                    member.id,
                    (receiveMap.get(member.id) || 0)
                    + detail.amount
                );

            }

        });

    });


    // 상계 전 보낼 금액

    const sendList = [...sendMap.entries()];


    // 상계 전 받을 금액

    const receiveList = [...receiveMap.entries()];


    // 상계 후 최종 보낼 금액

    const finalSend = result.transfers.filter(
        transfer => transfer.from === id
    );


    // 상계 후 최종 받을 금액

    const finalReceive = result.transfers.filter(
        transfer => transfer.to === id
    );


    // 서로 주고받는 금액이 있는 경우 상계 차액 계산

    const offsetList = [];

    sendMap.forEach((sendAmount, otherId) => {

        if (!receiveMap.has(otherId)) return;

        const receiveAmount = receiveMap.get(otherId);

        const difference = sendAmount - receiveAmount;

        const otherName = personName(otherId);

        if (difference > 0) {

            offsetList.push(
                `${esc(person.name)} → ${esc(otherName)} ${money(difference)}`
            );

        } else if (difference < 0) {

            offsetList.push(
                `${esc(otherName)} → ${esc(person.name)} ${money(Math.abs(difference))}`
            );

        } else {

            offsetList.push(
                `${esc(otherName)}님과 상계 완료 · 0원`
            );

        }

    });


    return `

        <div class="settlement-detail">

            <!-- 상계 전 내역 -->

            <div class="settlement-before">

                <p class="settlement-before-title">
                    상계 전 내역
                </p>

                <!-- 보낼 금액 -->

                <div class="settlement-money-group">

                    <h4>
                        보낼 금액
                    </h4>

                    ${
                        sendList.length

                        ? sendList.map(([otherId, amount]) => `

                            <div class="settlement-money-row">

                                <span>
                                    ${esc(personName(otherId))}에게
                                </span>

                                <strong>
                                    ${money(amount)}
                                </strong>

                            </div>

                        `).join("")

                        : `

                            <p class="settlement-no-money">
                                보낼 금액이 없어요.
                            </p>

                        `
                    }

                </div>


                <!-- 받을 금액 -->

                <div class="settlement-money-group">

                    <h4>
                        받을 금액
                    </h4>

                    ${
                        receiveList.length

                        ? receiveList.map(([otherId, amount]) => `

                            <div class="settlement-money-row">

                                <span>
                                    ${esc(personName(otherId))}에게서
                                </span>

                                <strong>
                                    ${money(amount)}
                                </strong>

                            </div>

                        `).join("")

                        : `

                            <p class="settlement-no-money">
                                받을 금액이 없어요.
                            </p>

                        `
                    }

                </div>

            </div>


            <!-- 최종 송금 내역 -->

            <div class="settlement-final">

                <h4>
                    최종 송금 내역
                </h4>

                ${
                    finalSend.map(transfer => `

                        <div class="settlement-money-row">

                            <span>
                                ${esc(personName(transfer.to))}에게 보내기
                            </span>

                            <strong>
                                ${money(transfer.amount)}
                            </strong>

                        </div>

                    `).join("")
                }

                ${
                    finalReceive.map(transfer => `

                        <div class="settlement-money-row">

                            <span>
                                ${esc(personName(transfer.from))}에게서 받기
                            </span>

                            <strong>
                                ${money(transfer.amount)}
                            </strong>

                        </div>

                    `).join("")
                }

                ${
                    !finalSend.length &&
                    !finalReceive.length

                    ? `

                        <div class="settlement-money-row">

                            <span>
                                정산할 금액이 없어요.
                            </span>

                            <strong>
                                0원
                            </strong>

                        </div>

                    `

                    : ""
                }


                <!-- 상계 차액 -->

                ${
                    offsetList.length

                    ? `

                        <div class="settlement-offset">

                            ${offsetList.map(text => `

                                <p>
                                    상계 차액 · ${text}
                                </p>

                            `).join("")}

                        </div>

                    `

                    : ""
                }

            </div>

        </div>

    `;
}

function transferHTML(transfers) {

    if (!transfers.length) {

        return `
            <p
                class="sub"
                style="margin-top:12px"
            >

                추가로 송금할 금액이 없어요.

            </p>
        `;
    }

    return transfers.map(item => `

        <div class="transfer-card">

            <div class="row">

                <span>

                    ${esc(personName(item.from))}

                    →

                    ${esc(personName(item.to))}

                </span>

                <strong>

                    ${money(item.amount)}

                </strong>

            </div>

        </div>

    `).join("");
}

function openAllExpenses() {

    const m = meeting();

    openSheet(`

        ${sheetHeader("전체 정산 내역")}

        ${m.expenses.map((expense, index) => `

            <div
                class="expense-card"
                style="margin-bottom:12px"
            >

                <div class="row">

                    <strong>

                        ${index + 1}차
                        ${esc(expense.name)}

                    </strong>

                    <strong>

                        ${money(expense.amount)}

                    </strong>

                </div>

                <p
                    class="sub"
                    style="margin-top:10px"
                >

                    결제자 ${esc(personName(expense.payer))}

                </p>

                <p class="sub">

                    참여자

                    ${
                        expense.participants.map(id =>
                            esc(personName(id))
                        ).join(", ")
                    }

                </p>

            </div>

        `).join("")}

        <div class="split-preview">

            <div class="row">

                <strong>총 지출 금액</strong>

                <strong>
                    ${money(expenseTotal())}
                </strong>

            </div>

        </div>

        ${button(
            "확인",
            "closeModal()"
        )}

    `);
}


/* ========================================
   40. 개인별 정산 결과
======================================== */

function openPersonal(id) {

    state.personalId = id;

    go("personal");
}

function renderPersonal() {

    const m = meeting();

    const result = calculateSettlement();

    const info = result.summary[state.personalId];

    const outgoing = result.transfers.filter(
        item => item.from === info.id
    );

    const incoming = result.transfers.filter(
        item => item.to === info.id
    );

    app.innerHTML = `
        <main class="screen">

            ${header(
                "개인 정산 결과",
                "go('results')"
            )}

            <div class="content">

                <h2 class="page-title">

                    ${esc(info.name)}님의 정산 결과

                </h2>

                <p class="sub">

                    ${esc(m.name)}

                </p>

                <div class="result-total">

                    <p class="sub">

                        ${
                            info.balance > 0
                                ? "최종 받을 금액"
                                : info.balance < 0
                                    ? "최종 보낼 금액"
                                    : "최종 정산 금액"
                        }

                    </p>

                    <h2 class="${
                        info.balance > 0
                            ? "receive"
                            : "send"
                    }">

                        ${money(Math.abs(info.balance))}

                    </h2>

                    <p class="sub">

                        실제 분담 금액 ${money(info.share)}

                    </p>

                </div>

                <section class="card">

                    <h3 class="section-title">

                        차수별 분담 내역

                    </h3>

                    ${info.details.map(detail => `

                        <div class="summary-row">

                            <span>

                                ${detail.round}차

                                ${esc(detail.name)}

                            </span>

                            <strong>

                                ${money(detail.amount)}

                            </strong>

                        </div>

                    `).join("")}

                    <div class="summary-row">

                        <strong>총 분담 금액</strong>

                        <strong>
                            ${money(info.share)}
                        </strong>

                    </div>

                </section>

                ${outgoing.length ? `

                    <section class="section">

                        <h3 class="section-title">
                            보낼 금액
                        </h3>

                        ${transferHTML(outgoing)}

                    </section>

                ` : ""}

                ${incoming.length ? `

                    <section class="section">

                        <h3 class="section-title">
                            받을 금액
                        </h3>

                        ${transferHTML(incoming)}

                    </section>

                ` : ""}

                <button
                    class="text-link"
                    onclick="openAllExpenses()"
                >

                    전체 정산 내역 보기

                </button>

            </div>

            ${bottom(
                "확인",
                "go('results')"
            )}

        </main>
    `;
}


/* ========================================
   41. 정산 결과 공유
======================================== */

/* ========================================
   41. 전체 정산 내역 바텀시트
======================================== */

function finishSettlement() {

    const m = meeting();

    const result = calculateSettlement();

    // 돈을 받는 사람 기준으로 송금 내역 그룹화

    const receivers = m.people.map(person => {

        const transfers = result.transfers.filter(
            transfer => transfer.to === person.id
        );

        const total = transfers.reduce(
            (sum, transfer) => sum + transfer.amount,
            0
        );

        return {
            id: person.id,
            name: person.name,
            transfers,
            total
        };

    }).filter(person => person.total > 0);


    // 실제 상계 차액 계산 예시

    const example = getSettlementExample(result);


    openSheet(`

        <div class="all-settlement-sheet">

            ${sheetHeader("전체 정산 내역")}


            <!-- 모임 전체 지출 -->

            <div class="all-settlement-total">

                <div>

                    <strong>
                        모임 전체 지출
                    </strong>

                    <p>
                        ${esc(m.name)}
                    </p>

                </div>

                <h2>
                    ${money(result.total)}
                </h2>

            </div>


            <!-- 최종 송금 내역 -->

            <section class="all-settlement-section">

                <h3>
                    최종 송금 내역
                </h3>

                <p class="all-settlement-guide">
                    서로 주고받을 돈을 빼고 남은 금액이에요.
                </p>

                <div class="receiver-list">

                    ${
                        receivers.length

                        ? receivers.map(receiver => `

                            <article class="receiver-card">

                                <div class="receiver-header">

                                    <div>

                                        <strong>
                                            ${esc(receiver.name)}
                                        </strong>님이 받아요

                                    </div>

                                    <strong class="receiver-total">
                                        총 ${money(receiver.total)}
                                    </strong>

                                </div>


                                <!-- 송금하는 사람 -->

                                <div class="receiver-transfer-list">

                                    ${
                                        receiver.transfers.map(
                                            transfer => `

                                            <div class="receiver-transfer">

                                                <span>
                                                    ${esc(
                                                        personName(
                                                            transfer.from
                                                        )
                                                    )}
                                                </span>

                                                <strong>
                                                    ${money(
                                                        transfer.amount
                                                    )}
                                                </strong>

                                            </div>

                                        `
                                        ).join("")
                                    }

                                </div>

                            </article>

                        `).join("")

                        : `

                            <div class="receiver-empty">
                                추가로 송금할 금액이 없어요.
                            </div>

                        `
                    }

                </div>

            </section>


            <!-- 차액 계산 예시 -->

            ${
                example

                ? `

                    <div class="settlement-example-box">

                        <h4>
                            차액 계산 예시
                        </h4>

                        <p>
                            ${esc(example.from)}
                            → ${esc(example.to)}
                            ${money(example.send)}

                            /

                            ${esc(example.to)}
                            → ${esc(example.from)}
                            ${money(example.receive)}
                        </p>

                        <strong>
                            ${
                                example.difference > 0

                                ? `${esc(example.from)}${koreanSubject(example.from)}
                                   ${esc(example.to)}에게
                                   ${money(example.difference)}만 보내요.`

                                : "서로 보낼 금액이 같아서 송금하지 않아도 돼요."
                            }
                        </strong>

                    </div>

                `

                : ""
            }


            <!-- 참여자별 금액 -->

            <section class="all-settlement-section">

                <h3>
                    참여자별 금액
                </h3>

                <p class="all-settlement-guide">
                    내 이름을 찾아 먼저 낸 돈과 부담할 돈을 비교해요.
                </p>

                <div class="settlement-member-grid">

                    ${m.people.map(person => {

                        const info =
                            result.summary[person.id];

                        return `

                            <article class="settlement-member-card">

                                <h4>
                                    ${esc(person.name)}
                                </h4>

                                <div class="settlement-member-row">

                                    <span>
                                        먼저 낸 금액
                                    </span>

                                    <strong>
                                        ${money(info.paid)}
                                    </strong>

                                </div>

                                <div class="settlement-member-row">

                                    <span>
                                        부담할 금액
                                    </span>

                                    <strong class="member-share-amount">
                                        ${money(info.share)}
                                    </strong>

                                </div>

                            </article>

                        `;

                    }).join("")}

                </div>

            </section>


           

        </div>

    `, true);

}


/* ========================================
   이름 뒤에 이 / 가 자동 적용
======================================== */

function koreanSubject(name) {

    const code = name.charCodeAt(name.length - 1);

    if (code < 0xAC00 || code > 0xD7A3) {

        return "이";

    }

    return (code - 0xAC00) % 28 === 0
        ? "가"
        : "이";
}


/* ========================================
   실제 상계 차액 계산 예시
======================================== */

function getSettlementExample(result) {

    const debts = new Map();

    Object.values(result.summary).forEach(person => {

        person.details.forEach(detail => {

            if (person.id === detail.payer) return;

            if (detail.amount <= 0) return;

            const key = `${person.id}:${detail.payer}`;

            debts.set(
                key,
                (debts.get(key) || 0) + detail.amount
            );

        });

    });

    for (const [key, amount] of debts.entries()) {

        const [from, to] = key
            .split(":")
            .map(Number);

        const reverseKey = `${to}:${from}`;

        const reverseAmount = debts.get(reverseKey);

        if (!reverseAmount) continue;

        if (amount >= reverseAmount) {

            return {
                from: personName(from),
                to: personName(to),
                send: amount,
                receive: reverseAmount,
                difference: amount - reverseAmount
            };

        }

        return {
            from: personName(to),
            to: personName(from),
            send: reverseAmount,
            receive: amount,
            difference: reverseAmount - amount
        };

    }

    return null;

}


/* ========================================
   정산 공유 방식 선택
======================================== */

function openSettlementShareOptions() {

    openShareSheet("settlement");

}

function renderReceipt() {

    const m = meeting();

    const result = calculateSettlement();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "정산 결과 공유",
                "go('results')"
            )}

            <div class="content">

                <div class="center">

                    <img
                        src="./img/peep.png"
                        alt=""
                        style="
                            width:110px;
                            height:110px;
                            object-fit:contain;
                            margin:0 auto 12px;
                        "
                    >

                    <span class="badge green">

                        정산 완료

                    </span>

                    <h2
                        class="page-title"
                        style="margin-top:12px"
                    >

                        정산 결과가 만들어졌어요!

                    </h2>

                    <p class="sub">

                        친구들에게 정산 결과를 공유해 보세요.

                    </p>

                </div>

                <div class="receipt">

                    <h2>${esc(m.name)}</h2>

                    <p class="sub center">

                        ${longDate(m.final.date)}
                        · ${m.people.length}명

                    </p>

                    <div class="dashed"></div>

                    ${m.expenses.map((expense, index) => `

                        <div class="receipt-line">

                            <span>

                                ${index + 1}차

                                ${esc(expense.name)}

                            </span>

                            <strong>

                                ${money(expense.amount)}

                            </strong>

                        </div>

                    `).join("")}

                    <div class="dashed"></div>

                    <div class="receipt-line">

                        <strong>총 지출 금액</strong>

                        <strong style="font-size:21px">

                            ${money(result.total)}

                        </strong>

                    </div>

                    <div class="dashed"></div>

                    <h3 class="section-title">

                        최종 송금 내역

                    </h3>

                    ${result.transfers.map(item => `

                        <div class="receipt-line">

                            <span>

                                ${esc(personName(item.from))}

                                →

                                ${esc(personName(item.to))}

                            </span>

                            <strong>

                                ${money(item.amount)}

                            </strong>

                        </div>

                    `).join("")}

                    ${!result.transfers.length ? `

                        <p
                            class="sub"
                            style="margin-top:12px"
                        >

                            송금할 금액이 없어요.

                        </p>

                    ` : ""}

                </div>

                <button
                    class="text-link"
                    onclick="go('results')"
                >

                    개인별 정산 결과 확인하기

                </button>

            </div>

            ${bottom(
                "공유하기",
                "openShareSheet('settlement')",
                false,

                button(
                    "내 모임으로",
                    "go('home')",
                    "secondary"
                )
            )}

        </main>
    `;
}


/* ========================================
   42. 공유 링크 데이터 확인
======================================== */

function validDate(value) {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) return false;

    const date = parseDate(value);

    return dateKey(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    ) === value;
}

function validTime(value) {

    return (

        value === "아무 때나" ||

        (
            typeof value === "string" &&
            /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
        )
    );
}

function validPeople(people) {

    if (
        !Array.isArray(people) ||
        !people.length ||
        people.length > 100
    ) return false;

    const ids = new Set();

    return people.every(person => {

        if (
            !person ||
            !Number.isSafeInteger(person.id) ||
            person.id < 0 ||
            typeof person.name !== "string" ||
            person.name.length > 30 ||
            ids.has(person.id)
        ) return false;

        ids.add(person.id);

        return true;
    });
}


/* ========================================
   43. 초대 및 공유 링크 진입
======================================== */

function openSharedPage(
    hash = location.hash.slice(1)
) {

    if (!hash) return false;

    const separator = hash.indexOf("=");

    if (separator < 0) return false;

    const type = hash.slice(0, separator);

    const value = hash.slice(separator + 1);

    try {

        const data = JSON.parse(
            decodeURIComponent(value)
        );

        if (
            !data ||
            typeof data.name !== "string" ||
            data.name.length > 100
        ) return false;

        if (type === "invite") {

            if (
                typeof data.code !== "string" ||
                !/^[A-Z0-9]{1,12}$/.test(data.code) ||

                !Array.isArray(data.dates) ||
                !data.dates.length ||
                !data.dates.every(validDate) ||

                !Array.isArray(data.times) ||
                !data.times.length ||
                !data.times.every(validTime) ||

                !validPeople(data.members) ||
                data.members.length < 2 ||
                data.members[0].id !== 0
            ) return false;

            const existing = state.meetings.find(
                item => item.code === data.code
            );

            if (existing) {

                state.currentId = existing.id;

                go("invite");

                return true;
            }

            const m = {

                id: Date.now(),

                shared: true,

                code: data.code,

                name: data.name,

                dates: data.dates,

                times: data.times,

                members: data.members.map(person => ({

                    id: person.id,

                    name: person.name,

                    responded: false,

                    answers: {}
                })),

                refreshStep: 0,

                final: null,

                people: [],

                expenses: [],

                settled: false
            };

            state.meetings.unshift(m);

            state.currentId = m.id;

            go("invite");

            return true;
        }

        if (
            type !== "schedule" &&
            type !== "settlement"
        ) return false;

        if (
            typeof data.host !== "string" ||

            !validPeople(data.people) ||

            !Array.isArray(data.expenses) ||

            !data.final ||

            !validDate(data.final.date) ||

            !validTime(data.final.time) ||

            !Array.isArray(data.final.attendees)
        ) return false;

        const ids = new Set(
            data.people.map(person => person.id)
        );

        if (
            !data.final.attendees.every(
                id => ids.has(id)
            )
        ) return false;

        if (!data.expenses.every(expense =>

            typeof expense.name === "string" &&

            Number.isSafeInteger(expense.amount) &&

            expense.amount > 0 &&

            ids.has(expense.payer) &&

            Array.isArray(expense.participants) &&

            expense.participants.length > 0 &&

            expense.participants.every(
                id => ids.has(id)
            )
        )) return false;

        const members = data.people.map(person => ({

            id: person.id,

            name: person.name,

            responded: true,

            answers: {}
        }));

        if (!members.some(person => person.id === 0)) {

            members.unshift({

                id: 0,

                name: data.host,

                responded: true,

                answers: {}
            });
        }

        members.sort((a, b) => a.id - b.id);

        const m = {

            id: Date.now(),

            shared: true,

            name: data.name,

            code: "SHARED",

            members,

            people: data.people,

            dates: [data.final.date],

            times: [data.final.time],

            final: data.final,

            expenses: data.expenses,

            settled: type === "settlement",

            refreshStep: 2
        };

        state.meetings.unshift(m);

        state.currentId = m.id;

        go(
            type === "settlement"
                ? "receipt"
                : "confirmed"
        );

        return true;

    } catch (error) {

        console.warn("공유 링크 확인 실패", error);

        return false;
    }
}


/* ========================================
   44. 현재 화면 및 데이터 저장
======================================== */

function saveCurrentState() {

    if (resettingPrototype) return;

    try {

        const savedData = {

            state,

            isInviteLogin,

            authMode,

            hash: location.hash,

            scrollTop:
                document.querySelector(".content")
                    ?.scrollTop || 0
        };

        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(savedData)
        );

    } catch (error) {

        console.warn("화면 저장 실패", error);
    }
}


/* ========================================
   45. 저장된 화면 복원
======================================== */

function restoreCurrentState() {

    try {

        const saved = sessionStorage.getItem(
            STORAGE_KEY
        );

        if (!saved) return false;

        const data = JSON.parse(saved);

        if (!data.state) return false;

        if (data.hash !== location.hash) {

            return false;
        }

        Object.assign(
            state,
            data.state
        );

        isInviteLogin =
            data.isInviteLogin ?? false;

        authMode =
            data.authMode || "login";

        render();

        requestAnimationFrame(() => {

            const content =
                document.querySelector(".content");

            if (content) {

                content.scrollTop =
                    data.scrollTop || 0;
            }
        });

        return true;

    } catch (error) {

        console.warn("화면 복원 실패", error);

        try {

            sessionStorage.removeItem(STORAGE_KEY);

        } catch {

            // 저장소 사용이 제한된 환경
        }

        return false;
    }
}


/* ========================================
   46. 새로고침 및 자동 저장
======================================== */

window.addEventListener(
    "pagehide",
    saveCurrentState
);

window.addEventListener(
    "beforeunload",
    saveCurrentState
);

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.visibilityState === "hidden") {

            saveCurrentState();
        }
    }
);


/* ========================================
   47. 공유 링크 변경 감지
======================================== */

window.addEventListener("hashchange", () => {

    if (!openSharedPage()) {

        go("landing");
    }

    saveCurrentState();
});


/* ========================================
   48. 프로토타입 초기화
======================================== */

function resetPrototype() {

    resettingPrototype = true;

    window.removeEventListener(
        "pagehide",
        saveCurrentState
    );

    window.removeEventListener(
        "beforeunload",
        saveCurrentState
    );

    try {

        sessionStorage.removeItem(STORAGE_KEY);

    } catch (error) {

        console.warn("초기화 실패", error);
    }

    history.replaceState(
        null,
        "",
        location.pathname + location.search
    );

    location.reload();
}


/* ========================================
   49. 최초 실행
======================================== */

if (!restoreCurrentState()) {

    if (!openSharedPage()) {

        go("landing");
    }
}

/* ========================================
   49. 정산 결과 이미지 공유 화면
======================================== */

function renderSettlementImage() {

    const m = meeting();

    const result = calculateSettlement();

    const count = m.people.length;

    app.innerHTML = `

        <main class="screen settlement-image-screen">

            ${header(
                "정산 결과 공유",
                "go('results')"
            )}

            <div class="content settlement-image-content">

                <!-- 상단 안내 문구 -->

                <div class="settlement-image-heading">

                    <h2 id="settlementCopyTitle">
                        정산 결과가 준비됐어요!
                    </h2>

                    <p id="settlementCopyGuide">
                        참석자에게 정산 결과를 공유해 주세요.
                    </p>

                </div>


                <!-- 영수증 전체 영역 -->

                <div
                    class="settlement-receipt-art"
                    id="settlementReceiptArt"
                >

                    <!-- 병아리 및 반짝이 -->

                    <div class="receipt-chick-wrap">

                        <img
                            src="./img/light.png"
                            class="receipt-chick-image"
                            alt="반짝이는 병아리"
                        >

                    </div>


                    <!-- 영수증 출력기 -->

                    <div class="receipt-printer">

                        <div class="receipt-printer-light">
                        </div>

                        <div class="receipt-printer-slot">
                        </div>

                    </div>


                    <!-- 영수증 종이 -->

                    <div class="receipt-paper">

                        <div class="receipt-paper-inner">

                            <!-- 모임 이름 -->

                            <h3 class="receipt-meeting-name">
                                ${esc(m.name)}
                            </h3>

                            <div class="receipt-dashed-line">
                            </div>


                            <!-- 정산 인원 및 총 지출 -->

                            <div class="receipt-summary">

                                <div class="receipt-summary-row">

                                    <span>
                                        정산 인원
                                    </span>

                                    <span>
                                        ${count}명
                                    </span>

                                </div>

                                <div class="receipt-summary-row">

                                    <span>
                                        총 지출
                                    </span>

                                    <strong>
                                        ${money(result.total)}
                                    </strong>

                                </div>

                            </div>

                            <div class="receipt-dashed-line">
                            </div>


                            <!-- 옹기종기 로고 -->

                            <div class="receipt-brand">

                                <img
                                    src="./img/logo.fin.png"
                                    alt="옹기종기"
                                >

                            </div>

                        </div>


                        <!-- 영수증 하단 톱니 모양 -->

                        <svg
                            class="receipt-zigzag"
                            viewBox="0 0 300 14"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                        >

                            <path
                                d="
                                    M0 0
                                    L0 3
                                    L15 13
                                    L30 3
                                    L45 13
                                    L60 3
                                    L75 13
                                    L90 3
                                    L105 13
                                    L120 3
                                    L135 13
                                    L150 3
                                    L165 13
                                    L180 3
                                    L195 13
                                    L210 3
                                    L225 13
                                    L240 3
                                    L255 13
                                    L270 3
                                    L285 13
                                    L300 3
                                    L300 0
                                    Z
                                "
                                fill="#FFFFFF"
                            />

                            <path
                                d="
                                    M0 0
                                    L0 3
                                    L15 13
                                    L30 3
                                    L45 13
                                    L60 3
                                    L75 13
                                    L90 3
                                    L105 13
                                    L120 3
                                    L135 13
                                    L150 3
                                    L165 13
                                    L180 3
                                    L195 13
                                    L210 3
                                    L225 13
                                    L240 3
                                    L255 13
                                    L270 3
                                    L285 13
                                    L300 3
                                    L300 0
                                "
                                fill="none"
                                stroke="#B9ACA5"
                                stroke-width="1.4"
                                stroke-linejoin="round"
                            />

                        </svg>

                    </div>

                </div>

            </div>


            <!-- 하단 고정 버튼 -->

            <footer class="bottom settlement-image-bottom">

                ${button(
                    "공유하기",
                    "simulateSettlementImageShare()",
                    "primary",
                    false,
                    "settlementShareButton"
                )}

                ${button(
                    "모임 홈으로",
                    "go('home')",
                    "secondary"
                )}

            </footer>

        </main>

    `;

}


/* ========================================
   50. 정산 이미지 공유 시뮬레이션
======================================== */

function simulateSettlementImageShare() {

    const btn = $("#settlementShareButton");

    if (!btn || btn.disabled) return;

    const m = meeting();

    btn.disabled = true;

    btn.textContent = "공유 중...";

    setTimeout(() => {

        m.settled = true;

        saveCurrentState();

        if (!btn.isConnected) return;

        btn.disabled = false;

        btn.textContent = "공유하기";

        toast("공유가 완료되었습니다.")

    }, 800);

}

/* ========================================
   51. 정산 결과 이미지 미리보기
======================================== */

function renderReceiptImage() {

    const m = meeting();

    if (!m) {

        go("home");

        return;

    }

    app.innerHTML = `

        <main class="screen schedule-image-screen">

            ${header(
                "정산 결과 이미지",
                "go('results')"
            )}

            <div class="content schedule-image-content">

                <div class="schedule-image-preview">

                    <div
                        class="schedule-image-loading"
                        id="receiptImageLoading"
                    >
                        이미지를 만들고 있어요.
                    </div>

                    <canvas
                        id="receiptImageCanvas"
                        width="1170"
                        height="1530"
                        aria-label="정산 결과 영수증 이미지"
                    ></canvas>

                </div>

            </div>


            <!-- 이미지 저장 / 이미지 공유 -->

            <footer class="schedule-image-bottom">

                <button
                    type="button"
                    class="btn schedule-save-btn"
                    id="receiptSaveButton"
                    onclick="saveReceiptImage()"
                    disabled
                >

                    ${icon("download", 19)}

                    이미지 저장

                </button>

                <button
                    type="button"
                    class="btn schedule-share-btn"
                    id="receiptShareButton"
                    onclick="simulateReceiptShare()"
                    disabled
                >

                    ${icon("share", 19)}

                    이미지 공유

                </button>

            </footer>

        </main>

    `;

    createReceiptImage();

}


/* ========================================
   52. 정산 영수증 이미지 생성
======================================== */

async function createReceiptImage() {

    const m = meeting();

    const result = calculateSettlement();

    const canvas = document.getElementById(
        "receiptImageCanvas"
    );

    const loading = document.getElementById(
        "receiptImageLoading"
    );

    const saveButton = document.getElementById(
        "receiptSaveButton"
    );

    const shareButton = document.getElementById(
        "receiptShareButton"
    );

    if (!canvas) return;

    try {

        const ctx = canvas.getContext("2d");

        const scale = 3;

        canvas.width = 390 * scale;

        canvas.height = 510 * scale;

        ctx.scale(scale, scale);

        ctx.imageSmoothingEnabled = true;

        ctx.imageSmoothingQuality = "high";


        /* 배경 */

        ctx.fillStyle = "#FFFFFF";

        ctx.fillRect(0, 0, 390, 510);


        /* 이미지 불러오기 */

        const [chick, logo] = await Promise.all([

            loadScheduleAsset("./img/light.png"),

            loadScheduleAsset("./img/logo.fin.png")

        ]);

        await document.fonts.ready;

        if (!canvas.isConnected) return;


        /* 둥근 사각형 */

        function roundBox(
            x,
            y,
            width,
            height,
            radius,
            color
        ) {

            ctx.beginPath();

            ctx.roundRect(
                x,
                y,
                width,
                height,
                radius
            );

            ctx.fillStyle = color;

            ctx.fill();

        }


        /* ========================================
           노란색 영수증 출력기
        ======================================== */

        const gradient = ctx.createLinearGradient(
            0, 125, 0, 257
        );

        gradient.addColorStop(0, "#FFD36B");

        gradient.addColorStop(0.55, "#FFC746");

        gradient.addColorStop(1, "#FFCA53");

        roundBox(
            15,
            125,
            360,
            132,
            42,
            gradient
        );


        /* 오른쪽 표시등 */

        ctx.beginPath();

        ctx.arc(
            333,
            150,
            7,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#FFF1C5";

        ctx.fill();

        ctx.strokeStyle = "#EBB64C";

        ctx.lineWidth = 1;

        ctx.stroke();


        /* 영수증 출력구 */

        roundBox(
            40,
            187,
            310,
            18,
            9,
            "#45200A"
        );


        /* ========================================
           병아리 및 반짝이
        ======================================== */

        const chickWidth = 290;

        const chickHeight =
            chickWidth *
            (chick.naturalHeight * 0.87) /
            (chick.naturalWidth * 0.83);

        ctx.drawImage(

            chick,

            chick.naturalWidth * 0.088,

            chick.naturalHeight * 0.084,

            chick.naturalWidth * 0.83,

            chick.naturalHeight * 0.87,

            (390 - chickWidth) / 2,

            142 - chickHeight,

            chickWidth,

            chickHeight

        );


        /* ========================================
           영수증 종이
        ======================================== */

        ctx.beginPath();

        ctx.moveTo(55, 196);

        ctx.lineTo(335, 196);

        ctx.quadraticCurveTo(
            342, 215,
            342, 244
        );

        ctx.lineTo(342, 484);


        /* 하단 톱니 모양 */

        const left = 48;

        const right = 342;

        const teeth = 10;

        const step = (right - left) / teeth;

        for (let i = 0; i < teeth; i++) {

            const x = right - i * step;

            ctx.lineTo(
                x - step / 2,
                494
            );

            ctx.lineTo(
                x - step,
                484
            );

        }

        ctx.lineTo(48, 244);

        ctx.quadraticCurveTo(
            48, 215,
            55, 196
        );

        ctx.closePath();

        ctx.fillStyle = "#FFFFFF";

        ctx.fill();

        ctx.strokeStyle = "#B9ACA5";

        ctx.lineWidth = 1.3;

        ctx.lineJoin = "round";

        ctx.stroke();


        /* ========================================
           모임 이름
        ======================================== */

        ctx.textAlign = "center";

        ctx.textBaseline = "middle";

        ctx.fillStyle = "#211B11";

        ctx.font =
            '700 23px "Noto Sans KR", sans-serif';

        ctx.fillText(
            m.name,
            195,
            260,
            248
        );


        /* ========================================
           점선 구분선
        ======================================== */

        function drawReceiptLine(y) {

            ctx.save();

            ctx.beginPath();

            ctx.setLineDash([5, 5]);

            ctx.strokeStyle = "#B9B2AA";

            ctx.lineWidth = 1;

            ctx.moveTo(70, y);

            ctx.lineTo(320, y);

            ctx.stroke();

            ctx.restore();

        }

        drawReceiptLine(285);


        /* ========================================
           정산 인원
        ======================================== */

        ctx.textAlign = "left";

        ctx.fillStyle = "#211B11";

        ctx.font =
            '400 18px "Noto Sans KR", sans-serif';

        ctx.fillText(
            "정산 인원",
            98,
            325
        );

        ctx.textAlign = "right";

        ctx.fillText(
            `${m.people.length}명`,
            292,
            325
        );


        /* ========================================
           총 지출
        ======================================== */

        ctx.textAlign = "left";

        ctx.font =
            '400 18px "Noto Sans KR", sans-serif';

        ctx.fillText(
            "총 지출",
            98,
            363
        );

        ctx.textAlign = "right";

        ctx.font =
            '700 21px "Noto Sans KR", sans-serif';

        ctx.fillText(
            money(result.total),
            292,
            363,
            120
        );

        drawReceiptLine(398);


        /* ========================================
           옹기종기 로고
        ======================================== */

        ctx.drawImage(

            logo,

            logo.naturalWidth * 0.29,

            logo.naturalHeight * 0.18,

            logo.naturalWidth * 0.42,

            logo.naturalHeight * 0.64,

            169,

            415,

            52,

            52

        );


        /* 이미지 생성 완료 */

        loading.style.display = "none";

        saveButton.disabled = false;

        shareButton.disabled = false;


    } catch (error) {

        console.error(
            "정산 영수증 이미지 생성 실패",
            error
        );

        if (loading) {

            loading.textContent =
                "이미지를 불러오지 못했어요.";

        }

        toast(
            "light.png와 logo.fin.png 경로를 확인해 주세요."
        );

    }

}


/* ========================================
   53. 정산 영수증 이미지 저장
======================================== */

function saveReceiptImage() {

    const canvas = document.getElementById(
        "receiptImageCanvas"
    );

    const m = meeting();

    if (!canvas || !m) return;

    const safeName = m.name.replace(
        /[\\/:*?"<>|]/g,
        "_"
    );

    try {

        canvas.toBlob(blob => {

            if (!blob) {

                toast("이미지를 저장하지 못했어요.");

                return;

            }

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                `옹기종기_${safeName}_정산결과.png`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {

                URL.revokeObjectURL(url);

            }, 30000);

            toast("이미지 다운로드를 시작했어요.");

        }, "image/png");

    } catch (error) {

        console.error(
            "정산 이미지 저장 실패",
            error
        );

        toast("이미지를 저장하지 못했어요.");

    }

}


/* ========================================
   54. 정산 이미지 공유 시뮬레이션
======================================== */

function simulateReceiptShare() {

    const btn = document.getElementById(
        "receiptShareButton"
    );

    if (!btn || btn.disabled) return;

    const m = meeting();

    btn.disabled = true;

    btn.textContent = "공유 중...";

    setTimeout(() => {

        m.settled = true;

        saveCurrentState();

        if (!btn.isConnected) return;

        btn.disabled = false;

        btn.innerHTML = `

            ${icon("share", 19)}

            이미지 공유

        `;

        toast("공유가 완료되었습니다.");

    }, 800);

}

/* ========================================
   옹기종기 추가 기능
   프론트엔드 전용
======================================== */

(() => {

    if (window.ongijongiUpdated) return;

    window.ongijongiUpdated = true;

    const old = {

        go,

        render,

        renderExpenses,

        renderResults,

        startMeeting,

        renderCreate,

        createMeeting,

        openSharedPage,

        guestLogin,

        renderReceiptImage,

        renderConfirmed
    };

    let shareFile = null;


    /* ========================================
       01. 모임 진행 상태
    ======================================== */

    meetingView = function (
        m,
        today = koreaToday()
    ) {

        if (m.settled) {

            return [
                "결과 공유",
                "정산 내역 보기",
                "personal",
                "result"
            ];

        }

        if (
            m.settlementStarted ||
            m.expenses.length
        ) {

            return [
                "정산 중",
                "정산 과정 보기",
                "expenses",
                "settling"
            ];

        }

        if (m.final) {

            const past = m.final.date < today;

            return [

                "일정 확정",

                past
                    ? "정산하러 가기"
                    : "확정된 일정 보기",

                past
                    ? "expenses"
                    : "confirmed",

                "confirmed"
            ];

        }

        return [
            "일정 조율 중",
            "응답 현황 보기",
            "status",
            "scheduling"
        ];

    };


    /* ========================================
       02. 내 모임 카드
    ======================================== */

    meetingCard = function (m) {

        const [
            status,
            action,
            page,
            color
        ] = meetingView(m);

        const count = m.members.filter(
            person => person.responded
        ).length;

        const description = m.final

            ? `${longDate(m.final.date)} · ${m.final.attendees.length}명`

            : `${m.members.length}명 중 ${count}명 응답`;

        return `

            <article class="card meeting-card">

                <div class="meeting-card-top">

                    <div class="meeting-icon">

                        ${icon(
                            m.expenses.length
                                ? "receipt"
                                : "calendar",
                            21
                        )}

                    </div>

                    <div class="meeting-card-info">

                        <h3>
                            ${esc(m.name)}
                        </h3>

                        <p class="sub">
                            ${description}
                        </p>

                    </div>

                    <span
                        class="badge og-status og-${color}"
                    >

                        ${status}

                    </span>

                    <button
                        class="og-menu"
                        aria-label="모임 관리"
                        onclick="ogMeetingMenu(${m.id})"
                    >

                        ⋯

                    </button>

                </div>

               <div class="meeting-actions">

    ${page === "status" && !m.shared ? `

        <button
            class="invite-copy"
            onclick="copyText(inviteLink(state.meetings.find(item => item.id === ${m.id})))"
        >

            ${icon("link", 16)}
            초대 링크 복사

        </button>

    ` : ""}

    <button
        class="meeting-card-action"
        onclick="openMeeting(${m.id})"
    >

        ${action}

    </button>

</div>
            </article>

        `;

    };


    /* ========================================
       03. 모임 진입
    ======================================== */

    openMeeting = function (id) {

        state.currentId = id;

        const m = meeting();

        if (!m) return;

        state.expandedMember = null;

        state.expandedResult = null;

        if (m.settled) {

            ogEnterPersonal();

        } else {

            go(meetingView(m)[2]);

        }

    };


    /* ========================================
       04. 정산 완료 상태 자동 변경
    ======================================== */

    go = function (page) {

        const m = meeting();

        if (
            m &&
            page === "expenses" &&
            !m.settled
        ) {

            m.settlementStarted = true;

        }

        if (
            m &&
            page === "results" &&
            state.screen === "expenses" &&
            m.expenses.length
        ) {

            m.settlementStarted = true;

            m.settled = true;

        }

        old.go(page);

    };


    /* ========================================
       05. 개인 결제 내역 페이지 연결
    ======================================== */

    render = function () {

        if (
            state.screen === "personalPayments"
        ) {

            ogRenderPayments();

            return;

        }

        old.render();

    };


    /* ========================================
       06. 정산 시작 상태
    ======================================== */

    renderExpenses = function () {

        const m = meeting();

        if (m && !m.settled) {

            m.settlementStarted = true;

        }

        old.renderExpenses();

    };


    /* ========================================
       07. 총무용 정산 결과
    ======================================== */

    renderResults = function () {

    old.renderResults();

};


    /* ========================================
       08. 개인별 정산 결과 진입
    ======================================== */

    window.ogEnterPersonal = function () {

        const m = meeting();

        if (!m) {

            go("home");

            return;

        }

        const person = m.shared

            ? m.people.find(
                p => p.id === m.viewerId
            )

            ||

            m.people.find(
                p => state.profile.name &&
                p.name === state.profile.name
            )

            : m.people.find(
                p => p.id === 0
            );

        state.personalId = person?.id ?? null;

        go("personal");

    };


    /* ========================================
       09. 시연용 참여자 선택
    ======================================== */

    window.ogChoosePerson = function () {

        openSheet(`

            ${sheetHeader("참여자 화면 보기")}

            <p class="sub">

                확인할 참여자를 선택해 주세요.

            </p>

            ${meeting().people.map(person =>

                button(
                    person.name,
                    `openPersonal(${person.id})`,
                    "secondary"
                )

            ).join("")}

        `, true);

    };


    /* ========================================
       10. 개인 화면 선택
    ======================================== */

    openPersonal = function (id) {

        const m = meeting();

        if (
            !m ||
            !m.people.some(p => p.id === id)
        ) return;

        state.personalId = id;

        if (m.shared) {

            m.viewerId = id;

        }

        go("personal");

    };


    /* ========================================
       11. 참여자 개인별 정산 결과
    ======================================== */

    renderPersonal = function () {

        const m = meeting();

        if (!m) {

            go("home");

            return;

        }

        const result = calculateSettlement();

        const person = m.people.find(
            p => p.id === state.personalId
        );

        const info =
            person &&
            result.summary[person.id];


        /* 참여자를 선택하지 않은 경우 */

        if (!info) {

            app.innerHTML = `

                <main class="screen">

                    ${header(
                        "정산 결과",
                        "go('home')"
                    )}

                    <div class="content">

                        <h2 class="page-title">

                            ${esc(m.name)}

                        </h2>

                        <p class="sub">

                            내 이름을 선택해 주세요.

                        </p>

                        <div class="og-list">

                            ${m.people.map(p =>

                                button(
                                    p.name,
                                    `openPersonal(${p.id})`,
                                    "secondary"
                                )

                            ).join("")}

                        </div>

                    </div>

                </main>

            `;

            return;

        }


        /* 결제 여부 확인 */

        const paid = m.expenses.some(

            expense =>
                expense.payer === person.id &&
                expense.amount > 0

        );


        /* 개인별 정산 결과 화면 */

        app.innerHTML = `

            <main
                class="screen settlement-result-screen"
            >

                ${header(
                    "정산 결과",
                    "go('home')"
                )}

                <div
                    class="content settlement-result-content"
                >

                    <h2 class="page-title">

                        ${esc(m.name)}

                    </h2>

                    <div class="settlement-result-heading">

                        <span>

                            정산 결과

                        </span>

                        <span
                            class="badge og-status og-result"
                        >

                            내 결과

                        </span>

                    </div>

                    <section
                        class="settlement-person-card og-personal"
                    >

                        <h3>

                            ${esc(person.name)}님의 정산 결과

                        </h3>

                        <p class="og-paid">

                            ${esc(person.name)}님은 이번 모임에서

                            ${money(info.paid)}을 결제했어요.

                        </p>

                        ${renderSettlementDetail(
                            person,
                            result
                        )}

                    </section>

                </div>

                <footer class="bottom">

                    ${button(
                        "전체 정산 내역",
                        "finishSettlement()",
                        "secondary"
                    )}

                    ${paid

                        ? button(
                            "내 결제 내역 수정",
                            "go('personalPayments')",
                            "secondary"
                        )

                        : ""

                    }

                </footer>

            </main>

        `;

    };


    /* ========================================
       12. 결제자 전용 결제 내역 수정 페이지
    ======================================== */

    window.ogRenderPayments = function () {

        const m = meeting();

        if (!m) {

            go("home");

            return;

        }

        const entries = m.expenses

            .map((expense, index) => ({

                e: expense,

                index

            }))

            .filter(({ e }) =>

                e.payer === state.personalId

            );


        /* 미결제자 수정 기능 접근 방지 */

        if (!entries.length) {

            go("personal");

            return;

        }

        app.innerHTML = `

            <main class="screen">

                ${header(
                    "내 결제 내역 수정",
                    "go('personal')"
                )}

                <div class="content">

                    <h2 class="page-title">

                        ${esc(m.name)}

                    </h2>

                    <p class="sub">

                        ${esc(personName(state.personalId))}님이
                        결제한 내역만 수정할 수 있어요.

                    </p>

                    <div class="og-list">

                        ${entries.map(({ e, index }) => `

                            <article class="card og-payment">

                                <div class="row">

                                    <div>

                                        <p class="sub">

                                            ${index + 1}차

                                        </p>

                                        <h3>

                                            ${esc(e.name)}

                                        </h3>

                                    </div>

                                    <strong>

                                        ${money(e.amount)}

                                    </strong>

                                </div>

                                <p class="sub">

                                    분담 인원

                                    ${e.participants.length}명

                                </p>

                                ${button(
                                    "결제 내역 수정",
                                    `ogEditPayment(${index})`,
                                    "secondary"
                                )}

                            </article>

                        `).join("")}

                    </div>

                </div>

                ${bottom(
                    "정산 결과로 돌아가기",
                    "go('personal')"
                )}

            </main>

        `;

    };


    /* ========================================
       13. 결제 내역 수정 바텀시트
    ======================================== */

    window.ogEditPayment = function (index) {

        const m = meeting();

        const e = m.expenses[index];

        if (
            !e ||
            e.payer !== state.personalId
        ) return;

        openSheet(`

            ${sheetHeader(
                `${index + 1}차 결제 내역 수정`
            )}

            <label
                class="field-label"
                for="ogExpenseName"
            >

                지출 이름

            </label>

            <input
                class="input"
                id="ogExpenseName"
                maxlength="24"
                value="${esc(e.name)}"
            >

            <label
                class="field-label"
                for="ogExpenseAmount"
            >

                결제 금액 (원)

            </label>

            <input
                class="input"
                id="ogExpenseAmount"
                type="number"
                min="1"
                step="1"
                value="${e.amount}"
            >

            <label class="field-label">

                결제자

            </label>

            <p>

                ${esc(personName(e.payer))}

            </p>

            <label class="field-label">

                비용을 나눌 사람

            </label>

            <div class="og-checks">

                ${m.people.map(person => `

                    <label>

                        <input
                            type="checkbox"
                            name="ogSplit"
                            value="${person.id}"
                            ${e.participants.includes(person.id)

                                ? "checked"

                                : ""
                            }
                        >

                        ${esc(person.name)}

                    </label>

                `).join("")}

            </div>

            ${button(
                "수정하기",
                `ogSavePayment(${index})`
            )}

        `, true);

    };


    /* ========================================
       14. 결제 내역 수정 저장
       정산 금액 자동 재계산
    ======================================== */

    window.ogSavePayment = function (index) {

        const m = meeting();

        const e = m.expenses[index];

        if (
            !e ||
            e.payer !== state.personalId
        ) return;

        const name =
            $("#ogExpenseName").value.trim();

        const amount =
            Number($("#ogExpenseAmount").value);

        const participants = [

            ...document.querySelectorAll(
                'input[name="ogSplit"]:checked'
            )

        ]

        .map(input => Number(input.value))

        .filter(id =>

            m.people.some(p => p.id === id)

        );


        if (

            !name ||

            !Number.isSafeInteger(amount) ||

            amount <= 0 ||

            !participants.length

        ) {

            toast(
                "지출 이름, 금액, 분담 인원을 확인해 주세요."
            );

            return;

        }


        Object.assign(e, {

            name,

            amount,

            participants

        });


        /* 정산 완료 상태 유지 */

        m.settled = true;

        m.settlementStarted = true;

        go("personal");

        toast(
            "정산 금액을 다시 계산했어요."
        );

    };


    /* ========================================
       15. 참여자 로그인 정보 유지
    ======================================== */

    guestLogin = function (index) {

        old.guestLogin(index);

        const m = meeting();

        if (

            m?.shared &&

            state.screen === "availability"

        ) {

            m.viewerId = state.guestId;

            saveCurrentState();

        }

    };


    /* ========================================
       16. 정산 링크로 접근할 경우
    ======================================== */

    openSharedPage = function (

        hash = location.hash.slice(1)

    ) {

        const success =
            old.openSharedPage(hash);

        if (

            success &&

            hash.startsWith("settlement=")

        ) {

            ogEnterPersonal();

        }

        return success;

    };


    /* ========================================
       17. 모임 관리 바텀시트
    ======================================== */

    window.ogMeetingMenu = function (id) {

        state.currentId = id;

        const m = meeting();

        if (!m) return;

        openSheet(`

            ${sheetHeader("모임 관리")}

            <p class="sub">

                ${esc(m.name)}

            </p>

            ${!m.shared

                ? button(
                    "모임 일정 수정",
                    "ogEditMeeting()",
                    "secondary"
                )

                : ""

            }

            ${m.settled && !m.shared

                ? button(
                    "총무 정산 결과 보기",
                    "go('results')",
                    "secondary"
                )

                : ""

            }

            ${m.settled && !m.shared

                ? button(
                    "참여자 화면 보기",
                    "ogChoosePerson()",
                    "secondary"
                )

                : ""

            }

            <button
                class="btn secondary og-delete"
                onclick="ogAskDelete()"
            >

                ${m.shared

                    ? "내 모임에서 삭제"

                    : "모임 삭제"
                }

            </button>

        `, true);

    };


    /* ========================================
       18. 확정 일정 화면 관리 버튼
    ======================================== */

    renderConfirmed = function () {

        old.renderConfirmed();

        const m = meeting();

        if (!m.shared) {

            app.innerHTML = app.innerHTML.replace(

                "</header>",

                `
                    <button
                        class="header-right"
                        onclick="ogMeetingMenu(${m.id})"
                    >

                        관리

                    </button>

                    </header>
                `

            );

        }

    };


    /* ========================================
       19. 새 모임 생성 시 수정 모드 초기화
    ======================================== */

    startMeeting = function () {

        state.editingMeetingId = null;

        old.startMeeting();

    };


    /* ========================================
       20. 모임 일정 수정
    ======================================== */

    window.ogEditMeeting = function () {

        const m = meeting();

        if (!m || m.shared) return;


        /* 확정된 모임 일정 수정 */

        if (m.final) {

            const anytime =

                m.final.time === "아무 때나";

            openSheet(`

                ${sheetHeader("확정 일정 수정")}

                <p class="sub">

                    기존 참석자와 정산 내역은 유지돼요.

                </p>

                <label class="field-label">

                    모임 이름

                </label>

                <input
                    class="input"
                    id="ogMeetingName"
                    maxlength="24"
                    value="${esc(m.name)}"
                >

                <label class="field-label">

                    모임 날짜

                </label>

                <input
                    class="input"
                    type="date"
                    id="ogMeetingDate"
                    value="${esc(m.final.date)}"
                >

                <label class="field-label">

                    모임 시간

                </label>

                <input
                    class="input"
                    type="time"
                    id="ogMeetingTime"
                    value="${anytime

                        ? "18:00"

                        : esc(m.final.time)
                    }"

                    ${anytime ? "disabled" : ""}
                >

                <label class="og-check">

                    <input
                        type="checkbox"
                        id="ogAnytime"
                        ${anytime ? "checked" : ""}

                        onchange="
                            $('#ogMeetingTime').disabled =
                                this.checked
                        "
                    >

                    아무 때나 가능

                </label>

                ${button(
                    "수정 내용 저장",
                    "ogSaveConfirmed()"
                )}

            `, true);

            return;

        }


        /* 일정 조율 중인 모임 수정 */

        state.editingMeetingId = m.id;

        state.draft = {

            name: m.name,

            dates: [...m.dates],

            times: m.times.filter(

                time => time !== "아무 때나"

            ),

            anytime: m.times.includes(
                "아무 때나"
            )

        };

        const date = parseDate(

            m.dates[0] || koreaToday()

        );

        state.calendarYear =

            date.getFullYear();

        state.calendarMonth =

            date.getMonth();

        go("create");

    };


    /* ========================================
       21. 모임 수정 화면 제목 변경
    ======================================== */

    renderCreate = function () {

        old.renderCreate();

        if (state.editingMeetingId != null) {

            app.innerHTML = app.innerHTML

                .replace(

                    "<h1>모임 만들기</h1>",

                    "<h1>모임 일정 수정</h1>"

                )

                .replace(

                    "초대 링크 만들기",

                    "수정 내용 저장"

                );

        }

    };


    /* ========================================
       22. 후보 일정 수정 저장
    ======================================== */

    createMeeting = function () {

        if (state.editingMeetingId == null) {

            return old.createMeeting();

        }

        const m = state.meetings.find(

            person =>
                person.id === state.editingMeetingId

        );

        if (

            !m ||

            m.shared ||

            m.final ||

            !canCreate()

        ) return;

        const dates = [...state.draft.dates];

        const times = state.draft.anytime

            ? ["아무 때나"]

            : [...state.draft.times];


        /* 후보 일정 변경 여부 확인 */

        const changed =

            JSON.stringify([...dates].sort())

            !==

            JSON.stringify([...m.dates].sort())

            ||

            JSON.stringify([...times].sort())

            !==

            JSON.stringify([...m.times].sort());


        m.name = state.draft.name.trim();

        m.dates = dates;

        m.times = times;


        /* 일정 변경 시 재응답 처리 */

        if (changed) {

            m.members.forEach(person => {

                person.answers = Object.fromEntries(

                    Object.entries(person.answers || {})

                        .filter(([date]) =>

                            dates.includes(date)

                        )

                        .map(([date, choices]) => [

                            date,

                            choices.filter(time =>

                                times.includes(time)

                            )

                        ])

                        .filter(([, choices]) =>

                            choices.length

                        )

                );

                person.responded = false;

            });

            m.refreshStep = 0;

        }

        state.editingMeetingId = null;

        state.selectedCandidate = null;

        go("home");

        toast(

            changed

                ? "일정을 수정했어요. 응답을 다시 받아 주세요."

                : "모임 정보를 수정했어요."

        );

    };


    /* ========================================
       23. 확정 일정 수정 저장
    ======================================== */

    window.ogSaveConfirmed = function () {

        const m = meeting();

        if (
            !m ||
            m.shared ||
            !m.final
        ) return;

        const name =

            $("#ogMeetingName").value.trim();

        const date =

            $("#ogMeetingDate").value;

        const time =

            $("#ogAnytime").checked

                ? "아무 때나"

                : $("#ogMeetingTime").value;


        if (

            !name ||

            !validDate(date) ||

            !validTime(time)

        ) {

            toast("일정을 확인해 주세요.");

            return;

        }

        m.name = name;

        m.final.date = date;

        m.final.time = time;

        if (!m.dates.includes(date)) {

            m.dates.push(date);

        }

        if (!m.times.includes(time)) {

            m.times.push(time);

        }

        go("home");

        toast("확정 일정을 수정했어요.");

    };


    /* ========================================
       24. 모임 삭제 확인
    ======================================== */

    window.ogAskDelete = function () {

        openSheet(`

            ${sheetHeader("모임 삭제")}

            <h3>

                ${esc(meeting().name)}

            </h3>

            <p class="sub">

                이 브라우저에서 모임의 일정,
                응답, 정산 내역을 삭제해요.

                되돌릴 수 없어요.

            </p>

            <button
                class="btn og-danger"
                onclick="ogDeleteMeeting()"
            >

                삭제하기

            </button>

            ${button(
                "취소",
                "closeModal()",
                "secondary"
            )}

        `, true);

    };


    /* ========================================
       25. 모임 삭제
    ======================================== */

    window.ogDeleteMeeting = function () {

        const id = state.currentId;

        state.meetings = state.meetings.filter(

            m => m.id !== id

        );

        state.currentId = null;

        state.personalId = null;

        state.editingMeetingId = null;

        if (location.hash) {

            history.replaceState(

                null,

                "",

                location.pathname + location.search

            );

        }

        go("home");

        toast("모임을 삭제했어요.");

    };


    /* ========================================
       26. 전체 정산 결과 이미지 생성
    ======================================== */

    createReceiptImage = async function () {

        const m = meeting();

        const result = calculateSettlement();

        const canvas = $("#receiptImageCanvas");

        if (!canvas) return;

        shareFile = null;

        const loading = $("#receiptImageLoading");

        const save = $("#receiptSaveButton");

        const share = $("#receiptShareButton");

        try {

            if (document.fonts?.ready) {

                await Promise.race([

                    document.fonts.ready,

                    new Promise(resolve =>

                        setTimeout(resolve, 1800)

                    )

                ]);

            }

            if (!canvas.isConnected) return;


            const W = 480;

            const M = 20;

            const BW = W - M * 2;


            /* 받을 사람별 송금 내역 */

            const receivers = m.people.map(person => {

                const transfers = result.transfers.filter(

                    transfer => transfer.to === person.id

                );

                return {

                    name: person.name,

                    transfers,

                    total: transfers.reduce(

                        (sum, transfer) =>
                            sum + transfer.amount,

                        0

                    )

                };

            }).filter(

                person => person.total > 0

            );


            const example =
                getSettlementExample(result);


            /* 이미지 레이아웃 */

            function draw(ctx, paint) {

                let y = 20;


                /* 글꼴 */

                const font = (size, weight) => {

                    ctx.font =

                        `${weight} ${size}px "Noto Sans KR", "Malgun Gothic", sans-serif`;

                };


                /* 한 줄 텍스트 */

                function text(

                    value,

                    x,

                    top,

                    size = 15,

                    weight = 400,

                    color = "#211B11",

                    max = BW,

                    align = "left"

                ) {

                    font(size, weight);

                    ctx.fillStyle = color;

                    ctx.textAlign = align;

                    ctx.textBaseline = "top";

                    if (paint) {

                        ctx.fillText(

                            String(value),

                            x,

                            top,

                            max

                        );

                    }

                }


                /* 긴 텍스트 줄바꿈 */

                function lines(

                    value,

                    max,

                    size = 15,

                    weight = 400

                ) {

                    font(size, weight);

                    const list = [];

                    let line = "";

                    for (const ch of String(value)) {

                        if (

                            line &&

                            ctx.measureText(line + ch).width > max

                        ) {

                            list.push(
                                line.trimEnd()
                            );

                            line = ch.trimStart();

                        } else {

                            line += ch;

                        }

                    }

                    if (line || !list.length) {

                        list.push(line);

                    }

                    return list;

                }


                /* 여러 줄 텍스트 */

                function para(

                    value,

                    x,

                    top,

                    max,

                    size = 15,

                    weight = 400,

                    color = "#211B11",

                    lh = size + 7

                ) {

                    const list = lines(

                        value,

                        max,

                        size,

                        weight

                    );

                    list.forEach((line, i) =>

                        text(

                            line,

                            x,

                            top + i * lh,

                            size,

                            weight,

                            color,

                            max

                        )

                    );

                    return list.length * lh;

                }


                /* 둥근 카드 */

                function box(

                    x,

                    top,

                    w,

                    h,

                    fill = "#FFF8E3",

                    stroke = null

                ) {

                    if (!paint) return;

                    ctx.beginPath();

                    ctx.roundRect(

                        x,

                        top,

                        w,

                        h,

                        10

                    );

                    ctx.fillStyle = fill;

                    ctx.fill();

                    if (stroke) {

                        ctx.strokeStyle = stroke;

                        ctx.lineWidth = 1;

                        ctx.stroke();

                    }

                }


                /* 섹션 제목 */

                function section(title, guide) {

                    text(

                        title,

                        M,

                        y,

                        22,

                        700

                    );

                    y += 31;

                    y += para(

                        guide,

                        M,

                        y,

                        BW,

                        13,

                        400,

                        "#746F69",

                        19

                    ) + 10;

                }


                /* 이미지 제목 */

                text(

                    "전체 정산 내역",

                    M,

                    y,

                    25,

                    700

                );

                y += 52;


                /* ========================================
                   모임 전체 지출
                ======================================== */

                const h = 58 +

                    lines(

                        m.name,

                        BW - 28,

                        17,

                        500

                    ).length * 23;

                box(

                    M,

                    y,

                    BW,

                    h

                );

                text(

                    "모임 전체 지출",

                    M + 14,

                    y + 12,

                    15,

                    700

                );

                text(

                    money(result.total),

                    W - M - 14,

                    y + 10,

                    25,

                    700,

                    "#211B11",

                    BW - 185,

                    "right"

                );

                para(

                    m.name,

                    M + 14,

                    y + 45,

                    BW - 28,

                    17,

                    500,

                    "#746F69",

                    23

                );

                y += h + 23;


                /* ========================================
                   최종 송금 내역
                ======================================== */

                section(

                    "최종 송금 내역",

                    "서로 주고받을 돈을 빼고 남은 금액이에요."

                );

                if (!receivers.length) {

                    box(

                        M,

                        y,

                        BW,

                        48

                    );

                    text(

                        "추가로 송금할 금액이 없어요.",

                        M + 12,

                        y + 14

                    );

                    y += 59;

                }


                receivers.forEach(receiver => {

                    const gap = 7;

                    const cw =

                        (BW - 24 - gap * 2) / 3;

                    const rows = Math.ceil(

                        receiver.transfers.length / 3

                    );

                    const hh = Math.max(

                        35,

                        lines(

                            receiver.name + "님이 받아요",

                            BW - 168,

                            16,

                            700

                        ).length * 22 + 10

                    );

                    const rh =

                        hh +

                        24 +

                        rows * 44 +

                        (rows - 1) * gap;


                    box(

                        M,

                        y,

                        BW,

                        rh,

                        "#FFFFFF",

                        "#E5E2DD"

                    );


                    para(

                        receiver.name + "님이 받아요",

                        M + 12,

                        y + 12,

                        BW - 168,

                        16,

                        700,

                        "#211B11",

                        22

                    );


                    text(

                        "총 " + money(receiver.total),

                        W - M - 12,

                        y + 12,

                        16,

                        700,

                        "#674A12",

                        146,

                        "right"

                    );


                    /* 송금자별 카드 */

                    receiver.transfers.forEach(

                        (transfer, i) => {

                            const x =

                                M + 12 +

                                (i % 3) * (cw + gap);

                            const top =

                                y + hh + 12 +

                                Math.floor(i / 3) *

                                (44 + gap);


                            box(

                                x,

                                top,

                                cw,

                                44

                            );


                            text(

                                personName(transfer.from),

                                x + 7,

                                top + 5,

                                12,

                                500,

                                "#504C45",

                                cw - 14

                            );


                            text(

                                money(transfer.amount),

                                x + cw - 7,

                                top + 24,

                                13,

                                700,

                                "#211B11",

                                cw - 14,

                                "right"

                            );

                        }

                    );

                    y += rh + 9;

                });


                /* ========================================
                   차액 계산 예시
                ======================================== */

                if (example) {

                    const a =

                        `${example.from} → ${example.to} ${money(example.send)} / ${example.to} → ${example.from} ${money(example.receive)}`;

                    const b =

                        example.difference > 0

                            ? `${example.from}${koreanSubject(example.from)} ${example.to}에게 ${money(example.difference)}만 보내요.`

                            : "서로 보낼 금액이 같아서 송금하지 않아도 돼요.";

                    const eh =

                        42 +

                        lines(

                            a,

                            BW - 24,

                            13

                        ).length * 19

                        +

                        lines(

                            b,

                            BW - 24,

                            15,

                            700

                        ).length * 22;


                    box(

                        M,

                        y,

                        BW,

                        eh

                    );


                    text(

                        "차액 계산 예시",

                        M + 12,

                        y + 10,

                        15,

                        700,

                        "#674A12"

                    );


                    const used = para(

                        a,

                        M + 12,

                        y + 33,

                        BW - 24,

                        13,

                        400,

                        "#746F69",

                        19

                    );


                    para(

                        b,

                        M + 12,

                        y + 33 + used,

                        BW - 24,

                        15,

                        700,

                        "#211B11",

                        22

                    );


                    y += eh + 18;

                } else {

                    y += 8;

                }


                /* ========================================
                   참여자별 금액
                ======================================== */

                section(

                    "참여자별 금액",

                    "내 이름을 찾아 먼저 낸 돈과 부담할 돈을 비교해요."

                );

                const cw = (BW - 10) / 2;

                for (

                    let i = 0;

                    i < m.people.length;

                    i += 2

                ) {

                    const row =

                        m.people.slice(i, i + 2);

                    const nh = Math.max(

                        ...row.map(person =>

                            lines(

                                person.name,

                                cw - 20,

                                16,

                                700

                            ).length

                        )

                    ) * 22;


                    const ch = nh + 65;


                    row.forEach((person, j) => {

                        const x =

                            M + j * (cw + 10);

                        const info =

                            result.summary[person.id];


                        /* 참여자 카드 */

                        box(

                            x,

                            y,

                            cw,

                            ch,

                            "#FFFCF2"

                        );


                        para(

                            person.name,

                            x + 10,

                            y + 9,

                            cw - 20,

                            16,

                            700,

                            "#211B11",

                            22

                        );


                        text(

                            "먼저 낸 금액",

                            x + 10,

                            y + nh + 15,

                            12,

                            400,

                            "#746F69",

                            80

                        );


                        text(

                            money(info.paid),

                            x + cw - 10,

                            y + nh + 15,

                            14,

                            700,

                            "#211B11",

                            cw - 100,

                            "right"

                        );


                        text(

                            "부담할 금액",

                            x + 10,

                            y + nh + 39,

                            12,

                            400,

                            "#746F69",

                            80

                        );


                        text(

                            money(info.share),

                            x + cw - 10,

                            y + nh + 39,

                            14,

                            700,

                            "#674A12",

                            cw - 100,

                            "right"

                        );

                    });


                    y += ch + 10;

                }

                return y + 12;

            }


            /* ========================================
               실제 이미지 크기 자동 계산
            ======================================== */

            const height = draw(

                canvas.getContext("2d"),

                false

            );

            const scale = Math.min(

                3,

                16000 / height

            );

            canvas.width =

                Math.ceil(W * scale);

            canvas.height =

                Math.ceil(height * scale);


            const ctx = canvas.getContext("2d");

            ctx.scale(scale, scale);

            ctx.fillStyle = "#FFFFFF";

            ctx.fillRect(

                0,

                0,

                W,

                height

            );

            draw(ctx, true);


            /* ========================================
               PNG 파일 생성
            ======================================== */

            const blob = await new Promise(

                resolve => canvas.toBlob(

                    resolve,

                    "image/png"

                )

            );

            if (!canvas.isConnected) return;

            if (!blob) {

                throw new Error("이미지 생성 실패");

            }

            shareFile = new File(

                [blob],

                "옹기종기_전체정산내역.png",

                {

                    type: "image/png"

                }

            );

            loading.hidden = true;

            save.disabled = false;

            share.disabled = false;

        } catch (error) {

            console.error(error);

            if (loading.isConnected) {

                loading.textContent =

                    "이미지를 생성하지 못했어요.";

            }

        }

    };


    /* ========================================
       27. 전체 정산 이미지 미리보기 화면
    ======================================== */

    renderReceiptImage = function () {

        old.renderReceiptImage();

        app.querySelector(

            ".schedule-image-screen"

        )?.classList.add(

            "og-full-image"

        );

    };


    /* ========================================
       28. 전체 정산 이미지 공유
    ======================================== */

    simulateReceiptShare = async function () {

        if (!shareFile) return;

        try {

            if (

                navigator.canShare?.({

                    files: [shareFile]

                })

            ) {

                await navigator.share({

                    files: [shareFile],

                    title: "전체 정산 내역"

                });

                toast("이미지를 공유했어요.");

            } else {

                saveReceiptImage();

                toast(

                    "직접 공유를 지원하지 않아 PNG 이미지로 저장해요."

                );

            }

        } catch (error) {

            if (

                error.name !== "AbortError"

            ) {

                toast(

                    "이미지 저장을 이용해 주세요."

                );

            }

        }

    };


    /* ========================================
       29. 새로고침 시 개인 화면 복원
    ======================================== */

    try {

        const saved = JSON.parse(

            sessionStorage.getItem(STORAGE_KEY)

            ||

            "null"

        );

        if (

            saved?.hash === location.hash &&

            saved.state?.screen === "personalPayments" &&

            meeting()

        ) {

            state.screen = "personalPayments";

        }

    } catch {}


    /* ========================================
       30. 정산 공유 링크 화면 연결
    ======================================== */

    if (

        state.screen === "receipt" &&

        meeting()?.shared &&

        meeting().settled

    ) {

        ogEnterPersonal();

    } else {

        render();

    }

})();
