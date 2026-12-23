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
    "일",
    "월",
    "화",
    "수",
    "목",
    "금",
    "토"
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

let toastTimer;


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

            ${
                backAction
                    ? `
                        <button
                            class="back-btn"
                            onclick="${backAction}"
                            aria-label="뒤로가기"
                        >
                            ${icon("back", 24)}
                        </button>
                    `
                    : ""
            }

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

function openSheet(content) {
    modalRoot.innerHTML = `
        <div
            class="overlay"
            onclick="if(event.target === this) closeModal()"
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
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});

function go(screen) {
    closeModal();

    state.screen = screen;

    render();
}

function render() {

    const pages = {
        landing: renderLanding,
        login: renderLogin,
        profile: renderProfile,
        home: renderHome,
        create: renderCreate,
        created: renderCreated,

        invite: renderInvite,
        guestLogin: renderGuestLogin,
        availability: renderAvailability,
        submitted: renderSubmitted,

        status: renderStatus,
        candidates: renderCandidates,
        confirmed: renderConfirmed,
        finalCalendar: renderFinalCalendar,

        expenses: renderExpenses,
        expenseForm: renderExpenseForm,
        results: renderResults,
        personal: renderPersonal,
        receipt: renderReceipt
    };

    if (pages[state.screen]) {
        pages[state.screen]();
    }
}

function renderKeepScroll() {
    const oldContent = $(".content");
    const scrollTop = oldContent?.scrollTop || 0;

    render();

    const newContent = $(".content");

    if (newContent) {
        newContent.scrollTop = scrollTop;
    }
}


/* ========================================
   03. 날짜 및 시간 공통 처리
======================================== */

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
    if (value === "아무 때나") {
        return value;
    }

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
        $("#dateCalendar").innerHTML = calendar("create");
    }

    if (mode === "guest") {
        $("#guestCalendar").innerHTML = calendar("guest");
    }
}

function calendar(mode) {

    const preview = mode === "preview";
    const finalMode = mode === "final";

    const year = preview
        ? 2026
        : state.calendarYear;

    const month = preview
        ? 11
        : state.calendarMonth;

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

    for (const day of weekdays) {
        html += `
            <div class="weekday">${day}</div>
        `;
    }

    for (let i = 0; i < firstDay; i++) {
        html += `<div></div>`;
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

                ${
                    preview || finalMode
                        ? "<span></span>"
                        : `
                            <button
                                class="calendar-arrow"
                                onclick="moveMonth(-1,'${mode}')"
                                ${
                                    year === 2026 &&
                                    month === 11
                                    ? "disabled"
                                    : ""
                                }
                            >
                                ${icon("back", 17)}
                            </button>
                        `
                }

                <strong class="calendar-title">
                    ${year}년 ${month + 1}월
                </strong>

                ${
                    preview || finalMode
                        ? "<span></span>"
                        : `
                            <button
                                class="calendar-arrow"
                                onclick="moveMonth(1,'${mode}')"
                            >
                                ${icon("right", 17)}
                            </button>
                        `
                }

            </div>

            <div class="calendar-grid">
                ${html}
            </div>

        </div>
    `;
}


/* ========================================
   04. 랜딩 페이지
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

                <div class="preview-paper">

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
                "go('login')"
            )}

        </main>
    `;
}


/* ========================================
   05. 간편 로그인
======================================== */

function socialButtons(guest = false) {

    const providers = [
        ["kakao", "●", "카카오로 시작하기"],
        ["naver", "N", "네이버로 시작하기"],
        ["apple", "●", "Apple로 시작하기"],
        ["google", "G", "Google로 시작하기"]
    ];

    return `
        <div class="social-list">

            ${providers.map((provider, index) => `

                <button
                    class="social ${provider[0]}"
                    onclick="
                        ${
                            guest
                                ? `guestLogin(${index})`
                                : "go('profile')"
                        }
                    "
                >

                    <span class="social-icon">
                        ${provider[1]}
                    </span>

                    ${provider[2]}

                </button>

            `).join("")}

        </div>
    `;
}

function renderLogin() {

    app.innerHTML = `
        <main class="screen">

            ${header(
                "간편 로그인",
                "go('landing')"
            )}

            <div class="content login-content">

                <div class="login-brand">

                    <span
                        class="typo-logo large"
                        role="img"
                        aria-label="옹기종기"
                    ></span>

                    <h2>친구들과 옹기종기 모여요</h2>

                    <p class="sub">
                        일정부터 정산까지 한곳에서
                    </p>

                </div>

                ${socialButtons()}

            </div>

        </main>
    `;
}


/* ========================================
   06. 프로필 만들기
======================================== */

function renderProfile() {

    app.innerHTML = `
        <main class="screen">

            ${header(
                "프로필 설정",
                state.profile.name
                    ? "go('home')"
                    : "go('login')"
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
                        alt="선택한 캐릭터"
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
        m.members[0].name = name;

        if (m.people) {
            const host = m.people.find(
                person => person.id === 0
            );

            if (host) {
                host.name = name;
            }
        }
    });

    go("home");
}


/* ========================================
   07. 내 모임
======================================== */

function renderHome() {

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

                ${
                    state.meetings.length === 0
                        ? `
                            <div class="empty-meeting">

                                <img
                                    src="./img/empty_meeting.png"
                                    alt=""
                                >

                                <h2>
                                    아직 모임이 없어요
                                </h2>

                                <p class="sub">
                                    새 모임을 만들거나 받은 링크로 참여해 보세요.
                                </p>

                            </div>
                        `
                        : `
                            <div class="meeting-list">

                                ${state.meetings.map(
                                    meetingCard
                                ).join("")}

                            </div>
                        `
                }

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

function meetingCard(m) {

    const responded = m.members.filter(
        person => person.responded
    ).length;

    let status = "일정 조율 중";
    let action = "응답 현황 보기";

    let description =
        `${m.members.length}명 중 ${responded}명 응답`;

    if (m.final) {

        status = "일정 확정";
        action = "모임 현황 보기";

        description =
            `${longDate(m.final.date)} · ${m.people.length}명`;
    }

    if (m.expenses.length) {
        status = "정산 중";
        action = "정산 내역 보기";
    }

    if (m.settled) {
        status = "결과 공유";
        action = "정산 결과 보기";
    }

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

                    <h3>${esc(m.name)}</h3>

                    <p class="sub">
                        ${description}
                    </p>

                </div>

                <span class="badge ${m.final ? "green" : ""}">
                    ${status}
                </span>

            </div>

            <button
                class="meeting-card-action"
                onclick="openMeeting(${m.id})"
            >
                ${action}
            </button>

        </article>
    `;
}

function openMeeting(id) {

    state.currentId = id;

    const m = meeting();

    if (m.settled) {
        go("results");
    } else if (m.expenses.length) {
        go("expenses");
    } else if (m.final) {
        go("confirmed");
    } else {
        go("status");
    }
}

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

    const m = state.meetings.find(
        item => value.includes(item.code)
    );

    if (!m) {
        toast("현재 생성된 모임의 링크를 입력해 주세요.");
        return;
    }

    state.currentId = m.id;

    go("invite");
}


/* ========================================
   08. 모임 만들기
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

    const draft = state.draft;

    return (
        draft.name.trim() &&
        draft.dates.length &&
        (draft.times.length || draft.anytime)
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
                            type="text"
                            maxlength="24"
                            placeholder="모임 이름을 입력해 주세요"
                            value="${esc(d.name)}"
                            oninput="updateMeetingName(this.value)"
                        >

                        <button onclick="$('#meetingName').focus()">
                            ${icon("edit", 18)}
                        </button>

                    </div>

                </div>

                <section class="create-section">

                    <div class="row">

                        <h3 class="step-title">

                            <span class="step-number">
                                1
                            </span>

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

                    ${
                        d.dates.length
                            ? `
                                <div class="chips">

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
                            `
                            : `
                                <p class="sub">
                                    날짜를 선택해 주세요.
                                </p>
                            `
                    }

                </section>

                <section class="create-section">

                    <div class="row">

                        <h3 class="step-title">

                            <span class="step-number">
                                2
                            </span>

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

                    ${
                        d.anytime || d.times.length
                            ? `
                                <div class="chips">

                                    ${
                                        d.anytime
                                            ? `
                                                <button
                                                    class="chip"
                                                    onclick="removeAnytime()"
                                                >
                                                    아무 때나 가능
                                                    <span>×</span>
                                                </button>
                                            `
                                            : d.times.map(time => `

                                                <button
                                                    class="chip"
                                                    onclick="removeTime('${time}')"
                                                >
                                                    ${time}
                                                    <span>×</span>
                                                </button>

                                            `).join("")
                                    }

                                </div>

                                <p class="sub">
                                    선택한 모든 날짜에 같은 시간 후보를 적용해요.
                                </p>
                            `
                            : `
                                <p class="sub">
                                    시간을 선택해 주세요.
                                </p>
                            `
                    }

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
   09. 후보 날짜 선택
   날짜 클릭 시 모달 재생성 방지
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
    `);

    updateDateSelection();
}

function toggleDate(date) {

    if (state.tempDates.includes(date)) {

        state.tempDates = state.tempDates.filter(
            item => item !== date
        );

    } else {

        state.tempDates.push(date);
        state.tempDates.sort();
    }

    updateDateSelection();
}

function updateDateSelection() {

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

    $("#selectedDateChips").innerHTML =
        state.tempDates.length
            ? state.tempDates.map(date => `

                <button
                    class="chip"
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
}

function applyDates() {

    state.draft.dates = [...state.tempDates];

    closeModal();
    renderKeepScroll();
}


/* ========================================
   10. 후보 시간 선택
======================================== */

function wheelHTML(id, values) {

    return `
        <div class="wheel" id="${id}">

            ${values.map((value, index) => `

                <button
                    class="wheel-item"
                    data-index="${index}"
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
    `);

    initializeWheel(
        "periodWheel",
        state.wheel.period
    );

    initializeWheel(
        "hourWheel",
        state.wheel.hour
    );

    initializeWheel(
        "minuteWheel",
        state.wheel.minute
    );

    updateTimeSelection();
}

function initializeWheel(id, initialIndex) {

    const element = document.getElementById(id);

    element.scrollTop = initialIndex * 36;

    element.addEventListener("scroll", () => {
        updateWheel();
    });

    updateWheel();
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

    const time = currentWheelTime();

    if (state.tempTimes.includes(time)) {
        toast("이미 추가한 시간이에요.");
        return;
    }

    state.tempAnytime = false;
    $("#anytimeCheck").checked = false;

    state.tempTimes.push(time);
    state.tempTimes.sort();

    updateTimeSelection();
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

function updateTimeSelection() {

    $("#selectedTimeChips").innerHTML =
        state.tempAnytime
            ? `<span class="chip">아무 때나 가능</span>`
            : state.tempTimes.length
                ? state.tempTimes.map(time => `

                    <button
                        class="chip"
                        onclick="removeTempTime('${time}')"
                    >
                        ${time}
                        <span>×</span>
                    </button>

                `).join("")
                : `<span class="sub">추가한 시간이 없어요.</span>`;

    $("#applyTimesButton").disabled =
        !state.tempAnytime &&
        !state.tempTimes.length;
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
   11. 모임 생성 및 초대 링크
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

    go("created");
}

function inviteLink() {
    return (
        location.href.split("#")[0] +
        "#invite=" +
        meeting().code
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

        let succeeded = false;

        try {
            succeeded = document.execCommand("copy");
        } catch {
            succeeded = false;
        }

        textarea.remove();

        if (succeeded) {
            toast("링크가 복사되었어요.");
        } else {
            window.prompt(
                "링크를 직접 복사해 주세요.",
                text
            );
        }
    }
}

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
                    src="./img/peep_invite.png"
                    alt=""
                >

                <h2>모임이 만들어졌어요!</h2>

                <p class="sub">${esc(m.name)}</p>

                <div class="link-section">

                    <h4>초대 링크</h4>

                    <div class="link-box">

                        <span>
                            onggijonggi.example/j/${m.code}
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
   12. 모임 초대장

   병아리 이미지
   ./img/light.png

   중앙 로고
   ./img/logo.fin.png

   편지봉투는 SVG로 제작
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

                    <!-- 병아리와 반짝이 -->

                    <img
                        class="invite-chick"
                        src="./img/light.png"
                        alt=""
                        draggable="false"
                    >

                    <!-- 편지봉투 뒷면 -->

                    <div class="envelope-back"></div>

                    <!-- 흰색 초대장 -->

                    <div class="invite-paper">

                        <h2 style="font-size:${titleSize}cqw">
                            ${esc(m.name)}
                        </h2>

                        <p>
                            ${esc(m.members[0].name)}님이 모임에 초대했어요.
                        </p>

                        <div class="invite-details">

                            <div class="row">

                                <strong>
                                    초대자
                                </strong>

                                <span>
                                    ${esc(m.members[0].name)}
                                </span>

                            </div>

                            <div class="row">

                                <strong>
                                    참여 인원
                                </strong>

                                <span>
                                    ${m.members.length}명
                                </span>

                            </div>

                        </div>

                    </div>

                    <!-- 편지봉투 앞면 -->

                    <div class="envelope-front">

                        <svg
                            viewBox="0 0 365 231"
                            preserveAspectRatio="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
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

                            <!-- 왼쪽 상단 접힘 -->

                            <path
                                d="
                                    M0 28
                                    Q0 14 15 4
                                    L15 40
                                    Z
                                "
                                fill="#FFDA73"
                            />

                            <!-- 오른쪽 상단 접힘 -->

                            <path
                                d="
                                    M365 28
                                    Q365 14 350 4
                                    L350 40
                                    Z
                                "
                                fill="#FFDA73"
                            />

                            <!-- 양쪽 봉투 -->

                            <path
                                d="
                                    M0 26
                                    L182.5 158
                                    L365 26
                                    V210
                                    Q365 231 344 231
                                    H21
                                    Q0 231 0 210
                                    Z
                                "
                                fill="url(#envelopeYellow)"
                                stroke="#FFFFFF"
                                stroke-width="1.2"
                                stroke-linejoin="round"
                            />

                            <!-- 하단 접힘 -->

                            <path
                                d="
                                    M6 225
                                    L182.5 97
                                    L359 225
                                    Q354 231 344 231
                                    H21
                                    Q11 231 6 225
                                    Z
                                "
                                fill="url(#envelopeLight)"
                                stroke="#FFFFFF"
                                stroke-width="1.2"
                                stroke-linejoin="round"
                            />

                        </svg>

                    </div>

                    <!-- 옹기종기 중앙 로고 -->

                    <div
                        class="invite-seal"
                        role="img"
                        aria-label="옹기종기"
                    ></div>

                </div>

            </div>

            ${bottom(
                "모임 참여하기",
                "go('guestLogin')"
            )}

        </main>
    `;
}


/* ========================================
   13. 참여자 간편 로그인
======================================== */

function renderGuestLogin() {

    const m = meeting();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "간편 로그인",
                "go('invite')"
            )}

            <div class="content login-content">

                <div class="login-brand">

                    <span
                        class="typo-logo large"
                        role="img"
                        aria-label="옹기종기"
                    ></span>

                    <h2>
                        ${esc(m.members[0].name)}님께 초대받은 모임으로
                    </h2>

                    <p class="sub">
                        ${esc(m.name)}
                    </p>

                </div>

                ${socialButtons(true)}

            </div>

        </main>
    `;
}

function guestLogin(index) {

    const m = meeting();

    state.guestId = index + 1;

    const guest = m.members.find(
        person => person.id === state.guestId
    );

    state.availability = JSON.parse(
        JSON.stringify(guest.answers)
    );

    const date = parseDate(m.dates[0]);

    state.calendarYear = date.getFullYear();
    state.calendarMonth = date.getMonth();

    go("availability");
}


/* ========================================
   14. 가능한 일정 선택
======================================== */

function renderAvailability() {

    const m = meeting();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "가능한 일정 선택",
                "go('guestLogin')"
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

    $("#guestTimes").innerHTML =
        dates.length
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
                <p
                    class="sub"
                    style="margin-top:14px"
                >
                    먼저 가능한 날짜를 선택해 주세요.
                </p>
            `;

    const count = Object.values(
        state.availability
    ).reduce(
        (total, times) => total + times.length,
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

    for (const [date, times] of Object.entries(
        state.availability
    )) {

        if (times.length) {
            guest.answers[date] = [...times];
        }
    }

    guest.responded = true;

    go("submitted");
}


/* ========================================
   15. 일정 제출 완료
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

                <h2>
                    가능한 일정을 보냈어요
                </h2>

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
   16. 응답 현황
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

    const target = m.refreshStep === 1
        ? Math.min(6, m.members.length)
        : m.members.length;

    let count = m.members.filter(
        member => member.responded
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

                                ${
                                    member.id === 0
                                        ? `
                                            <span class="host-badge">
                                                총무
                                            </span>
                                        `
                                        : ""
                                }

                                ${
                                    responded
                                        ? `
                                            <span class="sub">
                                                ${answerCount(member)}개 선택
                                            </span>

                                            ${icon(
                                                expanded ? "up" : "down",
                                                15
                                            )}
                                        `
                                        : ""
                                }

                            </button>

                            ${
                                expanded && responded
                                    ? `
                                        <div class="member-detail">

                                            ${
                                                Object.entries(member.answers)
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
                                    `
                                    : ""
                            }

                        </div>
                    `;
                }).join("")}

            </div>

        </section>
    `;
}

function renderStatus() {

    const m = meeting();

    const done = m.members.filter(
        member => member.responded
    );

    const waiting = m.members.filter(
        member => !member.responded
    );

    const total = m.members.length;

    const percentage = Math.round(
        done.length / total * 100
    );

    const title =
        done.length === 0
            ? "아직 응답한 사람이 없어요"
            : done.length === total
                ? `${total}명 모두 응답했어요!`
                : `${total}명 중 ${done.length}명이 응답했어요`;

    app.innerHTML = `
        <main class="screen">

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

                <div class="progress-card">

                    <h3>${title}</h3>

                    <p>
                        ${
                            waiting.length
                                ? `${waiting.length}명의 응답을 기다리고 있어요.`
                                : "후보별 인원을 비교해 보세요."
                        }
                    </p>

                    <img
                        class="
                            progress-chick
                            ${done.length === 0 ? "waiting" : ""}
                        "
                        src="./img/peep.png"
                        alt=""
                    >

                    <div class="progress-bottom">

                        <div class="progress-track">

                            <div
                                class="progress-fill"
                                style="width:${percentage}%"
                            ></div>

                        </div>

                        <strong>${percentage}%</strong>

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
   17. 후보별 인원 및 일정 확정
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

    if (state.sort === "count") {

        candidates.sort(
            (a, b) =>
                b.count - a.count ||
                a.key.localeCompare(b.key)
        );
    }

    return candidates;
}

function openCandidates() {

    state.sort = "date";
    state.expandedCandidate = null;

    const candidates = getCandidates();

    const recommended = [...candidates].sort(
        (a, b) => b.count - a.count
    )[0];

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

    const recommended = [...candidates].sort(
        (a, b) => b.count - a.count
    )[0];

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
                        ${responded}명이 응답했어요.
                    </p>

                    <img
                        class="progress-chick"
                        src="./img/peep.png"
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

                                        <button
                                            class="candidate-select"
                                            onclick="selectCandidate('${item.key}')"
                                            ${item.count === 0 ? "disabled" : ""}
                                        >

                                            <input
                                                type="radio"
                                                ${checked ? "checked" : ""}
                                                ${item.count === 0 ? "disabled" : ""}
                                                tabindex="-1"
                                                style="pointer-events:none"
                                            >

                                            ${shortDate(item.date)}
                                            ${item.time}

                                            ${
                                                recommended.key === item.key
                                                    ? `
                                                        <span class="badge green">
                                                            추천
                                                        </span>
                                                    `
                                                    : ""
                                            }

                                        </button>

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

                                    ${
                                        expanded
                                            ? `
                                                <div class="attendee-grid">

                                                    ${item.people.map(person => `

                                                        <span>
                                                            ${esc(person.name)}
                                                        </span>

                                                    `).join("")}

                                                </div>
                                            `
                                            : ""
                                    }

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
   18. 모임 현황 및 일정 공유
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
                    src="./img/peep.png"
                    alt=""
                >

                <div class="ticket">

                    <div class="ticket-top">

                        <span class="badge">
                            일정 확정
                        </span>

                        <h2>
                            ${esc(m.name)}
                        </h2>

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

                            <h3>
                                확정 참석자
                            </h3>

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

                                    ${
                                        person.id === 0
                                            ? `
                                                <span class="host-badge">
                                                    총무
                                                </span>
                                            `
                                            : ""
                                    }

                                </div>

                            `).join("")}

                        </div>

                    </div>

                </div>

            </div>

            ${bottom(
                "공유하기",
                "openShareSheet('schedule')",
                false,
                button(
                    "확정된 일정 확인",
                    "openFinalCalendar()",
                    "secondary"
                )
            )}

        </main>
    `;
}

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

                <strong>
                    링크로 공유
                </strong>

                <p>
                    ${
                        schedule
                            ? "확정된 일정 링크 보내기"
                            : "정산 결과 링크 보내기"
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

                <strong>
                    이미지로 공유
                </strong>

                <p>
                    ${
                        schedule
                            ? "확정된 일정"
                            : "정산 결과"
                    }
                    <br>
                    한 장으로 보내기
                </p>

            </button>

        </div>
    `);
}

function shareByLink(type) {

    const m = meeting();

    const data = {
        name: m.name,
        host: m.members[0].name,
        final: m.final,
        people: m.people,

        expenses: type === "settlement"
            ? m.expenses
            : []
    };

    const link =
        location.href.split("#")[0] +
        `#${type}=` +
        encodeURIComponent(JSON.stringify(data));

    closeModal();

    copyText(link);
}

async function shareImage(type) {

    const m = meeting();

    const canvas = document.createElement("canvas");

    const lines = [];

    if (type === "schedule") {

        lines.push(
            `${longDate(m.final.date)} ${koreanTime(m.final.time)}`
        );

        lines.push(
            `총무 ${m.members[0].name}`
        );

        lines.push(
            `참석 인원 ${m.final.attendees.length}명`
        );

        m.members
            .filter(person =>
                m.final.attendees.includes(person.id)
            )
            .forEach(person => {
                lines.push(`✓ ${person.name}`);
            });

    } else {

        const result = calculateSettlement();

        lines.push(
            `총 지출 ${money(result.total)}`
        );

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
    }

    canvas.width = 900;
    canvas.height = Math.max(
        850,
        390 + lines.length * 65
    );

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#fff8e3";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        45,
        45,
        canvas.width - 90,
        canvas.height - 90
    );

    ctx.textAlign = "center";

    ctx.fillStyle = "#ff933e";
    ctx.font = "bold 40px sans-serif";

    ctx.fillText(
        "옹기종기",
        450,
        130
    );

    ctx.fillStyle = "#1b1814";
    ctx.font = "bold 44px sans-serif";

    ctx.fillText(
        m.name,
        450,
        215,
        740
    );

    ctx.font = "bold 32px sans-serif";

    ctx.fillText(
        type === "schedule"
            ? "일정 확정"
            : "정산 결과",
        450,
        285
    );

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

    const file = new File(
        [blob],
        "ongijongi.png",
        { type: "image/png" }
    );

    closeModal();

    if (
        navigator.canShare &&
        navigator.canShare({ files: [file] })
    ) {

        try {

            await navigator.share({
                title: m.name,
                files: [file]
            });

            return;

        } catch (error) {

            if (error.name === "AbortError") return;
        }
    }

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = "ongijongi.png";
    a.click();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);

    toast("이미지를 저장했어요.");
}


/* ========================================
   19. 확정 일정 캘린더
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
   20. 모임별 지출 내역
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

function renderExpenses() {

    const m = meeting();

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

                        <button
                            class="small-btn"
                            onclick="startExpense()"
                        >
                            ${icon("plus", 15)}
                            차수 추가
                        </button>

                    </div>

                    ${
                        m.expenses.length === 0
                            ? `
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
                            `
                            : `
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

                                            <div class="row">

                                                <span class="sub">
                                                    결제자
                                                </span>

                                                <strong>
                                                    ${esc(personName(expense.payer))}
                                                </strong>

                                            </div>

                                            <div class="row">

                                                <span class="sub">
                                                    1인당
                                                </span>

                                                <strong>
                                                    약 ${money(
                                                        Math.floor(
                                                            expense.amount /
                                                            expense.participants.length
                                                        )
                                                    )}
                                                </strong>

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

                                <button
                                    class="add-expense"
                                    onclick="startExpense()"
                                >
                                    ＋ 차수 추가
                                </button>
                            `
                    }

                </section>

            </div>

            ${bottom(
                "정산 결과 보기",
                "go('results')",
                !m.expenses.length
            )}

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
   21. 차수별 지출 입력
======================================== */

function startExpense(index = null) {

    const m = meeting();

    state.editingExpense = index;

    if (index !== null) {

        state.expenseDraft = JSON.parse(
            JSON.stringify(m.expenses[index])
        );

    } else {

        state.expenseDraft = {
            name: "",
            amount: 0,
            payer: m.people[0].id,

            participants: m.people.map(
                person => person.id
            )
        };
    }

    go("expenseForm");
}

function renderExpenseForm() {

    const m = meeting();
    const d = state.expenseDraft;

    const round = state.editingExpense === null
        ? m.expenses.length + 1
        : state.editingExpense + 1;

    app.innerHTML = `
        <main class="screen">

            ${header(
                "지출 내역 입력",
                "go('expenses')"
            )}

            <div class="content">

                <h2 class="page-title">
                    ${round}차 지출을 입력해요
                </h2>

                <label class="field-label">
                    차수 이름
                </label>

                <input
                    class="input"
                    maxlength="24"
                    placeholder="예) 저녁 식사"
                    value="${esc(d.name)}"
                    oninput="
                        state.expenseDraft.name = this.value;
                        updateExpensePreview();
                    "
                >

                <label class="field-label">
                    결제 금액
                </label>

                <div class="amount-wrap">

                    <input
                        class="input"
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

                <label class="field-label">
                    결제자
                </label>

                <select
                    class="input"
                    onchange="
                        state.expenseDraft.payer = Number(this.value)
                    "
                >

                    ${m.people.map(person => `

                        <option
                            value="${person.id}"
                            ${d.payer === person.id ? "selected" : ""}
                        >
                            ${esc(person.name)}
                        </option>

                    `).join("")}

                </select>

                <div class="row" style="margin-top:26px">

                    <h3 class="section-title">
                        참여 인원
                    </h3>

                    <button
                        class="small-btn"
                        onclick="toggleAllParticipants()"
                    >
                        전체 선택 / 해제
                    </button>

                </div>

                <div
                    class="participant-list"
                    id="participantList"
                ></div>

                <div class="participant-add">

                    <input
                        class="input"
                        id="extraParticipant"
                        maxlength="10"
                        placeholder="추가 참여자 이름"
                    >

                    <button
                        class="small-btn"
                        onclick="addParticipant()"
                    >
                        ＋ 추가
                    </button>

                </div>

                <div
                    class="split-preview"
                    id="splitPreview"
                ></div>

            </div>

            ${bottom(
                state.editingExpense === null
                    ? "지출 내역 추가하기"
                    : "수정 완료",
                "saveExpense()",
                true,
                "",
                "saveExpenseButton"
            )}

        </main>
    `;

    updateParticipantList();
    updateExpensePreview();
}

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

function updateParticipantList() {

    const m = meeting();
    const d = state.expenseDraft;

    $("#participantList").innerHTML =
        m.people.map(person => {

            const selected = d.participants.includes(
                person.id
            );

            return `
                <label class="
                    participant
                    ${selected ? "selected" : ""}
                ">

                    <input
                        type="checkbox"
                        ${selected ? "checked" : ""}
                        onchange="toggleParticipant(${person.id})"
                    >

                    ${esc(person.name)}

                </label>
            `;
        }).join("");
}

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

function toggleAllParticipants() {

    const m = meeting();
    const d = state.expenseDraft;

    d.participants =
        d.participants.length === m.people.length
            ? []
            : m.people.map(person => person.id);

    updateParticipantList();
    updateExpensePreview();
}

function addParticipant() {

    const name = $("#extraParticipant").value.trim();

    if (!name) {
        toast("이름을 입력해 주세요.");
        return;
    }

    const m = meeting();

    if (m.people.some(person => person.name === name)) {
        toast("이미 추가된 참여자예요.");
        return;
    }

    const id = Math.max(
        ...m.members.map(person => person.id),
        ...m.people.map(person => person.id)
    ) + 1;

    m.people.push({
        id,
        name
    });

    state.expenseDraft.participants.push(id);

    renderKeepScroll();

    toast("참여자를 추가했어요.");
}

function updateExpensePreview() {

    const d = state.expenseDraft;
    const count = d.participants.length;

    const amount = count
        ? Math.floor(d.amount / count)
        : 0;

    const remainder = count
        ? d.amount % count
        : 0;

    $("#splitPreview").innerHTML = `
        <div class="row">

            <strong>
                1인당 예상 금액
            </strong>

            <strong>
                ${money(amount)}
            </strong>

        </div>

        <p
            class="sub"
            style="margin-top:8px"
        >
            ${
                remainder
                    ? `${count}명 중 ${remainder}명에게 1원씩 추가 배분해요.`
                    : `${count}명이 동일하게 나누어요.`
            }
        </p>
    `;

    $("#saveExpenseButton").disabled = !(
        d.name.trim() &&
        d.amount > 0 &&
        count > 0
    );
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
   22. 정산 계산

   차수별 1/N 계산
   나머지 금액 자동 배분
   서로 주고받을 금액 상계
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

        summary[expense.payer].paid +=
            expense.amount;

        const count = expense.participants.length;

        const base = Math.floor(
            expense.amount / count
        );

        const remainder =
            expense.amount % count;

        expense.participants.forEach((id, i) => {

            const amount =
                base + (i < remainder ? 1 : 0);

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
   23. 전체 정산 결과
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

function renderResults() {

    const m = meeting();

    const result = calculateSettlement();

    app.innerHTML = `
        <main class="screen">

            ${header(
                "정산 결과",
                "go('expenses')"
            )}

            <div class="content">

                <h2 class="page-title">
                    ${esc(m.name)}
                </h2>

                <p class="sub">
                    차수별 지출을 한 번에 정산했어요.
                </p>

                <div class="result-total">

                    <p class="sub">
                        총 지출 금액
                    </p>

                    <h2>
                        ${money(result.total)}
                    </h2>

                    <p class="sub">
                        총 ${m.expenses.length}차
                        · ${m.people.length}명 참여
                    </p>

                </div>

                <div
                    class="row"
                    style="margin-bottom:13px"
                >

                    <h3 class="section-title">
                        개인별 정산 금액
                    </h3>

                    <button
                        class="small-btn"
                        onclick="openAllExpenses()"
                    >
                        전체 내역
                    </button>

                </div>

                ${m.people.map(person => {

                    const info = result.summary[person.id];

                    const expanded =
                        state.expandedResult === person.id;

                    return `
                        <section class="result-person">

                            <button
                                class="result-person-header"
                                onclick="toggleResult(${person.id})"
                            >

                                <strong>
                                    ${esc(person.name)}
                                </strong>

                                <div class="row">

                                    <span
                                        class="${
                                            info.balance > 0
                                                ? "receive"
                                                : info.balance < 0
                                                    ? "send"
                                                    : "sub"
                                        }"
                                        style="font-size:13px"
                                    >
                                        ${balanceText(info.balance)}
                                    </span>

                                    ${icon(
                                        expanded ? "up" : "down",
                                        17
                                    )}

                                </div>

                            </button>

                            ${
                                expanded
                                    ? `
                                        <div class="result-detail">

                                            <div class="row">

                                                <span>
                                                    결제한 금액
                                                </span>

                                                <strong>
                                                    ${money(info.paid)}
                                                </strong>

                                            </div>

                                            <div class="row">

                                                <span>
                                                    실제 분담 금액
                                                </span>

                                                <strong>
                                                    ${money(info.share)}
                                                </strong>

                                            </div>

                                            ${button(
                                                "개인 정산 결과 보기",
                                                `openPersonal(${person.id})`,
                                                "secondary"
                                            )}

                                        </div>
                                    `
                                    : ""
                            }

                        </section>
                    `;
                }).join("")}

                <section class="section">

                    <h3 class="section-title">
                        송금 내역
                    </h3>

                    ${transferHTML(result.transfers)}

                </section>

            </div>

            ${bottom(
                "정산 결과 공유하기",
                "finishSettlement()"
            )}

        </main>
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
   24. 개인별 정산 결과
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
                                : "최종 보낼 금액"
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

                        <strong>
                            총 분담 금액
                        </strong>

                        <strong>
                            ${money(info.share)}
                        </strong>

                    </div>

                </section>

                ${
                    outgoing.length
                        ? `
                            <section class="section">

                                <h3 class="section-title">
                                    보낼 금액
                                </h3>

                                ${transferHTML(outgoing)}

                            </section>
                        `
                        : ""
                }

                ${
                    incoming.length
                        ? `
                            <section class="section">

                                <h3 class="section-title">
                                    받을 금액
                                </h3>

                                ${transferHTML(incoming)}

                            </section>
                        `
                        : ""
                }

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
   25. 정산 결과 공유 및 영수증
======================================== */

function finishSettlement() {

    meeting().settled = true;

    go("receipt");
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

                    <h2>
                        ${esc(m.name)}
                    </h2>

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

                        <strong>
                            총 지출 금액
                        </strong>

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

                    ${
                        !result.transfers.length
                            ? `
                                <p
                                    class="sub"
                                    style="margin-top:12px"
                                >
                                    송금할 금액이 없어요.
                                </p>
                            `
                            : ""
                    }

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
   26. 공유 링크로 진입
======================================== */

function openSharedPage() {

    const hash = location.hash.slice(1);

    if (!hash) return false;

    const separator = hash.indexOf("=");

    if (separator < 0) return false;

    const type = hash.slice(0, separator);

    const value = hash.slice(separator + 1);

    if (type === "invite") {

        const found = state.meetings.find(
            item => item.code === value
        );

        if (found) {

            state.currentId = found.id;

            go("invite");

            return true;
        }

        return false;
    }

    if (
        type !== "schedule" &&
        type !== "settlement"
    ) {
        return false;
    }

    try {

        const data = JSON.parse(
            decodeURIComponent(value)
        );

        if (
            typeof data.name !== "string" ||
            typeof data.host !== "string" ||
            !Array.isArray(data.people) ||
            !Array.isArray(data.expenses) ||
            !data.final ||
            !/^\d{4}-\d{2}-\d{2}$/.test(data.final.date) ||
            !/^(?:\d{2}:\d{2}|아무 때나)$/.test(data.final.time) ||
            !Array.isArray(data.final.attendees)
        ) {
            return false;
        }

        if (!data.people.every(person =>
            Number.isSafeInteger(person.id) &&
            person.id >= 0 &&
            typeof person.name === "string"
        )) {
            return false;
        }

        const ids = new Set(
            data.people.map(person => person.id)
        );

        if (!data.expenses.every(expense =>
            typeof expense.name === "string" &&
            Number.isSafeInteger(expense.amount) &&
            expense.amount > 0 &&
            ids.has(expense.payer) &&
            Array.isArray(expense.participants) &&
            expense.participants.length > 0 &&
            expense.participants.every(id => ids.has(id))
        )) {
            return false;
        }

        const members = data.people.map(person => ({
            ...person,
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

        members.sort(
            (a, b) => a.id - b.id
        );

        const m = {
            id: Date.now(),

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
        state.profile.name = data.host;

        go(
            type === "settlement"
                ? "receipt"
                : "confirmed"
        );

        return true;

    } catch {

        return false;
    }
}


/* ========================================
   27. 최초 실행
======================================== */

window.addEventListener("hashchange", () => {

    if (!openSharedPage()) {
        go("landing");
    }
});

if (!openSharedPage()) {
    go("landing");
}