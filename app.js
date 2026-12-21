/* =========================
   01. 기본 설정 및 이미지 경로
========================= */

const app = document.getElementById("app");
const header = document.getElementById("header");
const nav = document.getElementById("navigation");

const KEY = "ongijonggi_mobile_v3";

const clone = value =>
    JSON.parse(JSON.stringify(value));

const has = (obj, key) =>
    Object.prototype.hasOwnProperty.call(obj, key);


/* 실제 이미지 폴더 경로 */

const IMAGES = {
    logo: "./img/logo.png",
    typo: "./img/typo.png",
    bear: "./img/bear.png",
    cat: "./img/cat.png",
    dog: "./img/dog.png",
    peep: "./img/peep.png",
    rabbit: "./img/rabbit.png"
};


const characters = [
    ["peep", "병아리", "🐥"],
    ["bear", "곰", "🐻"],
    ["rabbit", "토끼", "🐰"],
    ["dog", "강아지", "🐶"],
    ["cat", "고양이", "🐱"]
];


const friends = [
    { id: 2, name: "지희", character: "bear" },
    { id: 3, name: "서현", character: "rabbit" },
    { id: 4, name: "민지", character: "dog" }
];


const initial = {

    user: {
        name: "",
        character: "peep"
    },

    loggedIn: false,
    profileCreated: false,

    meeting: {

        name: "우리들의 연말 모임",

        dates: {
            "2026-12-24": ["18:00", "19:00"],
            "2026-12-26": ["18:00", "19:00"],
            "2026-12-27": ["18:00", "19:00"]
        },

        confirmed: null
    },

    response: {},
    submitted: false,
    rounds: {},
    expenses: [],
    completed: false

};


let state;

try {

    state = JSON.parse(localStorage.getItem(KEY))
        || clone(initial);

} catch {

    state = clone(initial);

}


if (
    !state.user ||
    !state.meeting?.dates ||
    !state.response ||
    !state.rounds ||
    !Array.isArray(state.expenses)
) {

    state = clone(initial);

}


let current = "landing";
let trail = [];
let invited = false;

let draftName = "";
let draftDates = {};

let nickname = "";
let character = "peep";

let year = 2026;
let month = 11;

let round = 1;
let editing = -1;
let viewing = 1;


/* =========================
   02. 공통 함수
========================= */

const esc = value => String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char])
);


const money = number =>
    Number(number).toLocaleString("ko-KR") + "원";


const members = () => [

    {
        id: 1,
        name: state.user.name || "닉네임",
        character: state.user.character
    },

    ...friends

];


const memberName = id =>
    members().find(member => member.id === id)?.name || "";


function formatDate(date) {

    const d = new Date(date + "T00:00:00");

    return (
        (d.getMonth() + 1) + "월 " +
        d.getDate() + "일 (" +
        "일월화수목금토"[d.getDay()] + ")"
    );

}


function save() {

    try {

        localStorage.setItem(KEY, JSON.stringify(state));

    } catch {}

}


let toastTimer;


function toast(text) {

    const element = document.getElementById("toast");

    element.textContent = text;

    element.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        element.classList.remove("show");

    }, 2200);

}


/* =========================
   03. 프로필 이미지 및 로고
========================= */

function avatar(id, large = false) {

    const c = characters.find(item => item[0] === id)
        || characters[0];

    return `

        <span class="avatar ${large ? "avatar-large" : ""}">

            <img
                src="${IMAGES[c[0]]}"
                alt="${c[1]}"
                onerror="this.hidden=true;
                this.nextElementSibling.hidden=false">

            <span hidden
                  style="font-size:${large ? 64 : 27}px">

                ${c[2]}

            </span>

        </span>

    `;

}


function brand(className = "auth-brand") {

    return `

        <div class="${className}">

            <img
                class="symbol-logo"
                src="${IMAGES.logo}"
                alt="옹기종기 심볼">

            <img
                class="typo-logo"
                src="${IMAGES.typo}"
                alt="옹기종기">

        </div>

    `;

}


/* =========================
   04. 공통 컴포넌트
========================= */

function btn(label, action, outline = false) {

    return `

        <button
            type="button"
            class="btn ${outline ? "btn-outline" : ""}"
            onclick="${action}">

            ${label}

        </button>

    `;

}


function actions(...items) {

    return '<div class="actions">'
        + items.join("")
        + '</div>';

}


/* 브라우저 기본 속성과 충돌하지 않도록 함수명 변경 */

function renderTopBar(title) {

    return `

        <div class="top-bar">

            <button class="back-button"
                    onclick="back()">

                ‹ 뒤로

            </button>

            <strong>${title}</strong>

            <span></span>

        </div>

    `;

}


function page(title, heading, desc, body) {

    return `

        <section class="page">

            ${renderTopBar(title)}

            ${heading ? `

                <div class="page-header">

                    <h2>${heading}</h2>

                    ${desc ? `<p>${desc}</p>` : ""}

                </div>

            ` : ""}

            ${body}

        </section>

    `;

}


function go(name) {

    if (current !== name) {

        trail.push(current);

    }

    current = name;

    render();

    window.scrollTo(0, 0);

}


function back() {

    current = trail.pop() || "landing";

    render();

    window.scrollTo(0, 0);

}


function goHome() {

    invited = false;

    go(
        state.loggedIn && state.profileCreated
            ? "home"
            : "landing"
    );

}


function logout() {

    state.loggedIn = false;

    invited = false;

    save();

    trail = [];

    current = "landing";

    render();

}


/* =========================
   05. 캘린더
========================= */

function calendar(mode) {

    const y = mode === "preview" ? 2026 : year;

    const m = mode === "preview" ? 11 : month;

    const selected =
        mode === "create"
            ? draftDates
            : mode === "response"
            ? state.response
            : {
                "2026-12-26": [],
                "2026-12-27": []
            };

    let cells = [..."일월화수목금토"]
        .map(day => `
            <span class="weekday">${day}</span>
        `).join("");

    cells += "<span></span>".repeat(
        new Date(y, m, 1).getDay()
    );

    for (
        let day = 1;
        day <= new Date(y, m + 1, 0).getDate();
        day++
    ) {

        const date =
            `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const candidate =
            mode === "response"
                ? has(state.meeting.dates, date)
                : mode === "preview" &&
                  date === "2026-12-24";

        cells += `

            <button
                class="day
                    ${has(selected, date)
                        ? "selected"
                        : candidate
                        ? "candidate"
                        : ""}"

                ${mode === "response" && !candidate
                    ? "disabled"
                    : ""}

                onclick="selectDate('${date}', '${mode}')"

                aria-label="${formatDate(date)}">

                ${day}

            </button>

        `;

    }

    return `

        <div class="calendar">

            <div class="calendar-header">

                <button
                    aria-label="이전 달"
                    onclick="changeMonth(-1, '${mode}')">

                    ‹ 이전

                </button>

                <strong>
                    ${y}년 ${m + 1}월
                </strong>

                <button
                    aria-label="다음 달"
                    onclick="changeMonth(1, '${mode}')">

                    다음 ›

                </button>

            </div>

            <div class="calendar-grid">

                ${cells}

            </div>

        </div>

    `;

}


function changeMonth(amount, mode) {

    if (mode === "preview") return;

    const date = new Date(year, month + amount, 1);

    year = date.getFullYear();

    month = date.getMonth();

    render();

}


function selectDate(date, mode) {

    if (mode === "preview") return;

    const target = mode === "create"
        ? draftDates
        : state.response;

    if (has(target, date)) {

        delete target[date];

    } else {

        target[date] = mode === "create"
            ? ["18:00", "19:00"]
            : [];

    }

    if (mode === "response") {

        state.submitted = false;

        save();

    }

    render();

}


/* =========================
   06. 랜딩 페이지
========================= */

function landingPage() {

    return `

        <section class="landing">

            ${brand("landing-brand")}

            <div class="landing-title">

                일정부터 정산까지,

                <strong>옹기종기 여기서!</strong>

            </div>

            <p class="landing-description">

                친구들과 링크 하나로 모여요.

            </p>

            <div class="hero-preview">

                <div class="preview-card">

                    <div class="center">

                        <strong>가능한 일정 선택</strong>

                    </div>

                    <h3>우리들의 연말 모임</h3>

                    <p>

                        참석할 수 있는 날짜와 시간을 모두 골라 주세요.

                    </p>

                    ${calendar("preview")}

                    <div class="stack">

                        <div class="date-time-row">

                            <strong>12월 26일 (토)</strong>

                            <div class="chip-list">

                                <span class="chip active">
                                    ✓ 18:00
                                </span>

                                <span class="chip active">
                                    ✓ 19:00
                                </span>

                            </div>

                        </div>

                        <div class="date-time-row">

                            <strong>12월 27일 (일)</strong>

                            <div class="chip-list">

                                <span class="chip">
                                    18:00
                                </span>

                                <span class="chip active">
                                    ✓ 19:00
                                </span>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

            ${actions(

                btn("시작하기", "startApp()"),

                '<p class="muted">카카오 · Apple · Google로 간편하게 시작해요.</p>'

            )}

        </section>

    `;

}


function startApp() {

    if (state.loggedIn && state.profileCreated) {

        goHome();

    } else if (state.loggedIn) {

        openProfile();

    } else {

        go("login");

    }

}


/* =========================
   07. 소셜 로그인 아이콘
========================= */

const icons = {

    kakao: `
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3C6 3 2 6.5 2 11c0 3 2 5.5 5 7l-1 4 5-3h1c6 0 10-3.5 10-8s-4-8-10-8z"/>
        </svg>
    `,

    apple: `
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M17 2c-2 0-4 2-4 4 2 0 4-2 4-4zM19 13c0-3 2-4 2-4-1-2-3-3-5-3-2 0-3 1-4 1s-2-1-4-1c-4 0-6 3-6 7 0 5 3 9 6 9 2 0 3-1 4-1s2 1 4 1c3 0 5-4 6-7-2-1-3-2-3-2z"/>
        </svg>
    `,

    google: `
        <svg viewBox="0 0 48 48">

            <path fill="#4285F4"
                  d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v8h11a9.4 9.4 0 0 1-4.1 6.1v5.2h6.7c3.9-3.6 6-8.9 6-15.2z"/>

            <path fill="#34A853"
                  d="M24 44c5.5 0 10.1-1.8 13.5-4.3l-6.7-5.2c-1.8 1.2-4.1 1.9-6.8 1.9-5.3 0-9.8-3.6-11.4-8.4H5.7v5.4A20 20 0 0 0 24 44z"/>

            <path fill="#FBBC05"
                  d="M12.6 28a12 12 0 0 1 0-8V14.6H5.7a20 20 0 0 0 0 18.8z"/>

            <path fill="#EA4335"
                  d="M24 11.6c3 0 5.6 1 7.7 3l5.8-5.8A19 19 0 0 0 24 4 20 20 0 0 0 5.7 14.6l6.9 5.4c1.6-4.8 6.1-8.4 11.4-8.4z"/>

        </svg>
    `

};


/* =========================
   08. 로그인 및 회원가입
========================= */

function authPage(type) {

    const signup = type === "signup";

    const invite = type === "inviteLogin";

    return `

        <section class="auth-page">

            ${renderTopBar(

                invite
                    ? "간편 로그인"
                    : signup
                    ? "회원가입"
                    : "로그인"

            )}

            ${brand()}

            <div class="auth-copy">

                <h2>

                    ${invite
                        ? "초대받은 모임으로 돌아가요"
                        : signup
                        ? "옹기종기에 오신 걸 환영해요"
                        : "다시 만나서 반가워요!"}

                </h2>

                <p>

                    ${invite
                        ? esc(state.meeting.name)
                        : "사용할 계정을 선택해 주세요."}

                </p>

            </div>

            <div class="stack">

                ${[

                    ["kakao", "카카오"],

                    ["apple", "Apple"],

                    ["google", "Google"]

                ].map(([id, name]) => `

                    <button
                        class="social-button ${id}"
                        onclick="mockLogin('${name}', '${type}')">

                        <span class="social-icon">
                            ${icons[id]}
                        </span>

                        ${name}로 계속하기

                    </button>

                `).join("")}

            </div>

            ${invite ? "" : `

                <div class="auth-footer">

                    ${signup
                        ? "이미 가입했나요?"
                        : "처음 이용하나요?"}

                    <button
                        class="text-button"
                        onclick="go('${signup ? "login" : "signup"}')">

                        ${signup ? "로그인" : "회원가입"}

                    </button>

                </div>

            `}

        </section>

    `;

}


function mockLogin(provider, type) {

    state.loggedIn = true;

    invited = type === "inviteLogin";

    save();

    toast(provider + " 간편 로그인 완료");

    if (!state.profileCreated || type === "signup") {

        openProfile();

    } else if (invited) {

        openResponse();

    } else {

        goHome();

    }

}


/* =========================
   09. 프로필 만들기
========================= */

function openProfile() {

    nickname = state.user.name;

    character = state.user.character;

    go("profile");

}


function profilePage() {

    return page(

        "프로필 만들기",

        "프로필 만들기",

        "모임에서 사용할 이름과 캐릭터를 정해요.",

        `

            <div class="card profile-preview row">

                ${avatar(character)}

                <div>

                    <p class="muted">
                        프로필 미리보기
                    </p>

                    <strong id="profilePreview">

                        ${esc(nickname || "닉네임")}

                    </strong>

                </div>

            </div>

            <div class="field section">

                <label for="nickname">
                    닉네임
                </label>

                <input

                    id="nickname"

                    maxlength="12"

                    placeholder="닉네임을 입력해 주세요."

                    value="${esc(nickname)}"

                    oninput="updateNickname(this.value)">

            </div>

            <h3>프로필 캐릭터</h3>

            <div class="character-list section">

                ${characters.map(c => `

                    <button

                        class="character-option
                        ${c[0] === character ? "selected" : ""}"

                        aria-label="${c[1]}"

                        aria-pressed="${c[0] === character}"

                        onclick="chooseCharacter('${c[0]}')">

                        ${avatar(c[0])}

                    </button>

                `).join("")}

            </div>

            ${actions(`

                <button

                    class="btn"

                    id="profileSaveButton"

                    onclick="saveProfile()"

                    ${nickname.trim() ? "" : "disabled"}>

                    프로필 저장

                </button>

            `)}

        `

    );

}


function updateNickname(value) {

    nickname = value;

    document.getElementById("profilePreview").textContent =
        value.trim() || "닉네임";

    document.getElementById("profileSaveButton").disabled =
        !value.trim();

}


function chooseCharacter(id) {

    character = id;

    render();

}


function saveProfile() {

    if (!nickname.trim()) {

        return toast("닉네임을 입력해 주세요.");

    }

    state.user = {

        name: nickname.trim(),

        character

    };

    state.profileCreated = true;

    save();

    toast("프로필이 저장되었어요!");

    if (invited) {

        openResponse();

    } else {

        goHome();

    }

}


/* =========================
   10. 홈 화면
========================= */

function homePage() {

    const status =

        state.completed
            ? "정산 완료"
            : state.meeting.confirmed
            ? "일정 확정"
            : "일정 조율 중";

    return `

        <section class="page">

            <div class="page-header">

                <p>친구들과 모임 준비를 해요.</p>

                <h1>

                    ${esc(state.user.name)}님, 누구랑<br>

                    옹기종기 모일까요?

                </h1>

            </div>

            <button
                class="card card-highlight clickable"
                onclick="startCreate()">

                <div class="between">

                    <div>

                        <h2>새 모임 만들기</h2>

                        <p class="muted">

                            우리 모임의 시간을 정해요.

                        </p>

                        <strong>→</strong>

                    </div>

                    ${avatar("peep", true)}

                </div>

            </button>

            <div class="section">

                ${btn(

                    "초대 링크로 참여",

                    "go('join')",

                    true

                )}

            </div>

            <div class="section">

                <h3>내 모임</h3>

                <button
                    class="card clickable section"
                    onclick="openMeeting()">

                    <div class="between">

                        <div class="row">

                            ${avatar("peep")}

                            <div>

                                <strong>

                                    ${esc(state.meeting.name)}

                                </strong>

                                <p class="muted">

                                    참여 인원 4명

                                </p>

                            </div>

                        </div>

                        <span class="badge">

                            ${status}

                        </span>

                    </div>

                </button>

            </div>

            ${actions(

                '<button class="text-button" onclick="logout()">로그아웃</button>'

            )}

        </section>

    `;

}


function openMeeting() {

    go(

        state.completed
            ? "result"
            : state.meeting.confirmed
            ? "confirmed"
            : "status"

    );

}


/* =========================
   11. 모임 만들기
========================= */

function startCreate() {

    draftName = "";

    draftDates = {};

    const now = new Date();

    year = now.getFullYear();

    month = now.getMonth();

    go("create");

}


function createPage() {

    return page(

        "모임 만들기",

        "",

        "",

        `

            <div class="field">

                <label for="meetingName">모임 이름</label>

                <input

                    id="meetingName"

                    maxlength="50"

                    placeholder="우리들의 연말 모임"

                    value="${esc(draftName)}"

                    oninput="draftName=this.value">

            </div>

            <h3>후보 날짜</h3>

            ${calendar("create")}

            <h3>날짜별 후보 시간</h3>

            <div class="stack section">

                ${Object.keys(draftDates).sort().map(date => `

                    <div class="card">

                        <strong>${formatDate(date)}</strong>

                        <div class="chip-list section">

                            ${draftDates[date].map(time => `

                                <button
                                    class="chip active"
                                    onclick="removeTime('${date}', '${time}')">

                                    ${time} ×

                                </button>

                            `).join("")}

                        </div>

                        <div class="row section">

                            <input

                                aria-label="후보 시간"

                                type="time"

                                id="time-${date}"

                                value="20:00">

                            <button
                                class="chip"
                                onclick="addTime('${date}')">

                                추가

                            </button>

                        </div>

                    </div>

                `).join("") || `

                    <p class="muted">

                        캘린더에서 후보 날짜를 선택해 주세요.

                    </p>

                `}

            </div>

            ${actions(

                btn("초대 링크 만들기 →", "createMeeting()")

            )}

        `

    );

}


function addTime(date) {

    const time = document.getElementById(
        "time-" + date
    ).value;

    if (!time) {

        return toast("시간을 선택해 주세요.");

    }

    if (!draftDates[date].includes(time)) {

        draftDates[date].push(time);

    }

    draftDates[date].sort();

    render();

}


function removeTime(date, time) {

    draftDates[date] = draftDates[date].filter(
        item => item !== time
    );

    render();

}


function resetMeeting(meeting) {

    state.meeting = meeting;

    state.response = {};

    state.submitted = false;

    state.rounds = {};

    state.expenses = [];

    state.completed = false;

    save();

}


function createMeeting() {

    if (!draftName.trim()) {

        return toast("모임 이름을 입력해 주세요.");

    }

    if (

        !Object.keys(draftDates).length ||

        Object.values(draftDates).some(times => !times.length)

    ) {

        return toast("모든 후보 날짜에 시간을 선택해 주세요.");

    }

    resetMeeting({

        name: draftName.trim(),

        dates: clone(draftDates),

        confirmed: null

    });

    invited = false;

    go("share");

}


/* =========================
   12. 초대 링크
========================= */

function inviteURL() {

    const url = new URL(location.href);

    url.search = "";

    url.hash = "";

    url.searchParams.set("invite", "demo");

    url.searchParams.set(
        "meeting",
        JSON.stringify(state.meeting)
    );

    return url.href;

}


async function copyText(text, message) {

    try {

        await navigator.clipboard.writeText(text);

        toast(message);

    } catch {

        prompt("아래 내용을 복사해 주세요.", text);

    }

}


function completion(image, title, desc) {

    return `

        <div class="complete-character">

            ${avatar(image, true)}

        </div>

        <div class="center">

            <h2>${title}</h2>

            <p>${desc}</p>

        </div>

    `;

}


function sharePage() {

    return page(

        "모임 만들기",

        "",

        "",

        completion(

            "peep",

            "모임이 만들어졌어요!",

            esc(state.meeting.name)

        )

        + `

            <div class="field section">

                <label>초대 링크</label>

                <input readonly value="${esc(inviteURL())}">

            </div>

        `

        + actions(

            btn(

                "초대 링크 복사하기",

                "copyText(inviteURL(),'초대 링크를 복사했어요!')"

            ),

            btn(

                "응답 현황 보기 →",

                "go('status')",

                true

            ),

            btn(

                "참여자 화면 체험하기",

                "go('invitation')",

                true

            )

        )

    );

}


/* =========================
   13. 초대 링크로 참여
========================= */

function joinPage() {

    return page(

        "모임 참여",

        "초대 링크로 참여",

        "친구에게 받은 초대 링크를 입력해 주세요.",

        '<div class="field"><input id="joinLink" placeholder="초대 링크 입력" aria-label="초대 링크"></div>'

        + actions(
            btn("모임 참여하기 →", "joinMeeting()")
        )

    );

}


function parseInvite(url) {

    if (!url.searchParams.has("invite")) {

        throw Error();

    }

    const meeting = JSON.parse(
        url.searchParams.get("meeting")
    );

    if (

        !meeting ||

        typeof meeting.name !== "string" ||

        !meeting.name.trim() ||

        !meeting.dates ||

        !Object.keys(meeting.dates).length

    ) {

        throw Error();

    }

    const dates = {};

    for (
        const [date, times]
        of Object.entries(meeting.dates)
    ) {

        if (

            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||

            !Array.isArray(times) ||

            !times.length ||

            !times.every(time =>

                typeof time === "string" &&

                /^([01]\d|2[0-3]):[0-5]\d$/.test(time)

            )

        ) {

            throw Error();

        }

        dates[date] = [...new Set(times)];

    }

    return {

        name: meeting.name,

        dates,

        confirmed: null

    };

}


function joinMeeting() {

    try {

        resetMeeting(

            parseInvite(

                new URL(

                    document.getElementById("joinLink")
                        .value.trim()

                )

            )

        );

        go("invitation");

    } catch {

        toast("올바른 초대 링크를 입력해 주세요.");

    }

}


function invitationPage() {

    const dates = Object.keys(state.meeting.dates).sort();

    return page(

        "모임 초대",

        "",

        "",

        completion(

            "peep",

            esc(state.meeting.name),

            "친구들이 모임에 초대했어요."

        )

        + `

            <div class="card section">

                <div class="between">

                    <span>후보 날짜</span>

                    <strong>

                        ${formatDate(dates[0])}

                        ~

                        ${formatDate(dates[dates.length - 1])}

                    </strong>

                </div>

                <div class="between section">

                    <span>현재 참여 인원</span>

                    <strong>3명</strong>

                </div>

            </div>

        `

        + actions(

            btn("모임 참여하기 →", "acceptInvitation()")

        )

    );

}


function acceptInvitation() {

    invited = true;

    if (!state.loggedIn) {

        go("inviteLogin");

    } else if (!state.profileCreated) {

        openProfile();

    } else {

        openResponse();

    }

}


/* =========================
   14. 일정 응답
========================= */

function openResponse() {

    const date = Object.keys(state.meeting.dates).sort()[0];

    year = Number(date.slice(0, 4));

    month = Number(date.slice(5, 7)) - 1;

    go("response");

}


function responsePage() {

    return page(

        "가능한 일정 선택",

        esc(state.meeting.name),

        "참석할 수 있는 날짜와 시간을 모두 골라 주세요.",

        calendar("response")

        + `

            <div class="stack">

                ${Object.keys(state.response).sort().map(date => `

                    <div class="date-time-row">

                        <strong>${formatDate(date)}</strong>

                        <div class="chip-list">

                            ${state.meeting.dates[date].map(time => `

                                <button

                                    class="chip
                                    ${state.response[date].includes(time)
                                        ? "active"
                                        : ""}"

                                    onclick="toggleResponse('${date}', '${time}')">

                                    ${state.response[date].includes(time)
                                        ? "✓ "
                                        : ""}

                                    ${time}

                                </button>

                            `).join("")}

                        </div>

                    </div>

                `).join("")}

            </div>

        `

        + actions(

            btn("✓ 일정 제출하기", "submitResponse()")

        )

    );

}


function toggleResponse(date, time) {

    const times = state.response[date];

    state.response[date] = times.includes(time)

        ? times.filter(item => item !== time)

        : [...times, time];

    state.submitted = false;

    save();

    render();

}


function submitResponse() {

    if (!Object.values(state.response).flat().length) {

        return toast("가능한 시간을 선택해 주세요.");

    }

    state.submitted = true;

    save();

    go("responseComplete");

}


function responseCompletePage() {

    return page(

        "일정 조율",

        "",

        "",

        completion(

            state.user.character,

            "가능한 일정을 보냈어요!",

            "친구들의 응답을 기다려 주세요."

        )

        + `

            <div class="card section">

                ${Object.entries(state.response)

                    .filter(([, times]) => times.length)

                    .map(([date, times]) => `

                        <div class="between expense-row">

                            <strong>${formatDate(date)}</strong>

                            <span>${times.join(", ")}</span>

                        </div>

                    `).join("")}

            </div>

        `

        + actions(

            btn("모임 현황 보기 →", "go('status')")

        )

    );

}


/* =========================
   15. 응답 현황
========================= */

function statusPage() {

    const count = state.submitted ? 4 : 3;

    return page(

        "응답 현황",

        esc(state.meeting.name),

        "친구들의 일정 응답을 확인해요.",

        `

            <div class="summary-card">

                <div class="between">

                    <strong>응답한 친구</strong>

                    <strong>${count} / 4명</strong>

                </div>

                <div class="progress-track">

                    <div class="progress-bar"

                         style="width:${count * 25}%">

                    </div>

                </div>

            </div>

            <h3 class="section">참여자별 응답</h3>

            <div class="stack section">

                ${members().map(member => `

                    <div class="card between">

                        <div class="row">

                            ${avatar(member.character)}

                            <strong>${esc(member.name)}</strong>

                        </div>

                        <span class="badge">

                            ${member.id === 1 && !state.submitted

                                ? "미응답"

                                : "응답 완료"}

                        </span>

                    </div>

                `).join("")}

            </div>

            ${actions(

                btn("후보별 현황 보기 →", "go('confirm')"),

                btn("내 일정 응답하기", "openResponse()", true),

                btn(

                    "초대 링크 복사",

                    "copyText(inviteURL(),'복사했어요!')",

                    true

                )

            )}

        `

    );

}


/* =========================
   16. 일정 확정
========================= */

function candidates() {

    return Object.entries(state.meeting.dates)

        .flatMap(([date, times]) =>

            times.map((time, index) => {

                const attending = index % 2 === 0
                    ? [2, 3, 4]
                    : [2, 3];

                if (

                    state.submitted &&

                    state.response[date]?.includes(time)

                ) {

                    attending.unshift(1);

                }

                return {

                    date,

                    time,

                    attending,

                    count: attending.length

                };

            })

        )

        .sort((a, b) => b.count - a.count);

}


function confirmPage() {

    return page(

        "일정 확정",

        "언제 가장 많이 모일까요?",

        "응답 결과를 확인하고 최종 일정을 확정해요.",

        `

            <div class="stack">

                ${candidates().map((candidate, index) => `

                    <label class="card
                        ${index === 0 ? "card-highlight" : ""}">

                        <div class="between">

                            <div class="row">

                                <input

                                    type="radio"

                                    name="finalDate"

                                    value="${index}"

                                    ${index === 0 ? "checked" : ""}>

                                <div>

                                    <strong>

                                        ${formatDate(candidate.date)}

                                        ${candidate.time}

                                    </strong>

                                    <p class="muted">

                                        ${candidate.attending.map(

                                            id => esc(memberName(id))

                                        ).join(", ")}

                                    </p>

                                </div>

                            </div>

                            <span class="badge">

                                ${candidate.count}명

                            </span>

                        </div>

                    </label>

                `).join("")}

            </div>

            ${actions(

                btn("선택한 일정 확정", "confirmMeeting()")

            )}

        `

    );

}


function confirmMeeting() {

    const choice = document.querySelector(
        'input[name=finalDate]:checked'
    );

    if (!choice) {

        return toast("일정을 선택해 주세요.");

    }

    const next = candidates()[Number(choice.value)];

    const old = state.meeting.confirmed;

    if (

        old &&

        (old.date !== next.date || old.time !== next.time) &&

        state.expenses.length &&

        !confirm("일정을 변경할까요? 기존 지출 내역은 유지됩니다.")

    ) {

        return;

    }

    state.meeting.confirmed = next;

    if (!state.expenses.length) {

        state.rounds = {};

    }

    save();

    go("confirmed");

}


/* =========================
   17. 모임 현황
========================= */

const confirmedMembers = () =>

    state.meeting.confirmed?.attending ||

    members().map(member => member.id);


function confirmedPage() {

    const confirmed = state.meeting.confirmed;

    return page(

        "모임 현황",

        "",

        "",

        `

            <div class="summary-card">

                <span class="badge">일정 확정</span>

                <h2 class="section">

                    ${esc(state.meeting.name)}

                </h2>

                <h3>

                    ${confirmed

                        ? formatDate(confirmed.date) + " " + confirmed.time

                        : "일정 미확정"}

                </h3>

            </div>

            <div class="section between">

                <h3>확정 참석자</h3>

                <strong>${confirmedMembers().length}명</strong>

            </div>

            <div class="member-list section">

                ${members().filter(

                    member => confirmedMembers().includes(member.id)

                ).map(member => `

                    <div class="member">

                        ${avatar(member.character)}

                        <div>${esc(member.name)}</div>

                    </div>

                `).join("")}

            </div>

            <div class="notice section">

                모임이 끝나면 함께한 비용을 정산해요.

            </div>

            ${actions(

                btn("이 모임 정산 시작 →", "openRounds()"),

                btn("일정 변경", "go('confirm')", true)

            )}

        `

    );

}


/* =========================
   18. 차수별 참석자
========================= */

function roundName(r) {

    return r === 1
        ? "저녁 식사"
        : r === 2
        ? "카페"
        : "추가 모임";

}


function openRounds() {

    if (!Object.keys(state.rounds).length) {

        state.rounds = {

            1: [...confirmedMembers()],

            2: confirmedMembers().slice(0, 3)

        };

        save();

    }

    go("rounds");

}


function roundsPage() {

    return page(

        "정산 준비",

        "차수별로 누가 함께했나요?",

        "비용을 함께 부담할 친구를 선택해 주세요.",

        `

            <div class="stack">

                ${Object.entries(state.rounds).map(([r, ids]) => `

                    <div class="card">

                        <div class="between">

                            <strong>

                                ${r}차 · ${roundName(Number(r))}

                            </strong>

                            <span>${ids.length}명</span>

                        </div>

                        <div class="chip-list section">

                            ${members().map(member => `

                                <button

                                    class="chip
                                    ${ids.includes(member.id)
                                        ? "active"
                                        : ""}"

                                    onclick="toggleRound(${r}, ${member.id})">

                                    ${ids.includes(member.id) ? "✓ " : ""}

                                    ${esc(member.name)}

                                </button>

                            `).join("")}

                        </div>

                    </div>

                `).join("")}

                ${btn("+ 차수 추가", "addRound()", true)}

            </div>

            ${actions(

                btn("지출 입력하기 →", "beginExpenses()")

            )}

        `

    );

}


function toggleRound(r, id) {

    const ids = state.rounds[r];

    state.rounds[r] = ids.includes(id)

        ? ids.filter(item => item !== id)

        : [...ids, id];

    save();

    render();

}


function addRound() {

    state.rounds[

        Math.max(

            0,

            ...Object.keys(state.rounds).map(Number)

        ) + 1

    ] = [...confirmedMembers()];

    save();

    render();

}


function beginExpenses() {

    if (Object.values(state.rounds).some(ids => !ids.length)) {

        return toast("차수별 참석자를 선택해 주세요.");

    }

    const next = Object.keys(state.rounds)

        .map(Number)

        .find(r => !state.expenses.some(

            expense => expense.round === r

        ));

    if (next) {

        startExpense(next);

    } else {

        go("expenseList");

    }

}


/* =========================
   19. 지출 입력
========================= */

function startExpense(r) {

    round = r;

    editing = -1;

    go("expense");

}


function expensePage() {

    const existing = state.expenses[editing];

    const ids =

        existing?.participants ||

        state.rounds[round] ||

        confirmedMembers();

    const payer =

        existing?.payer ||

        ids[0] ||

        1;

    return page(

        "지출 입력",

        round + "차 · " + esc(existing?.name || roundName(round)),

        "결제 금액과 결제자를 입력해 주세요.",

        `

            <div class="field">

                <label for="expenseName">지출 이름</label>

                <input

                    id="expenseName"

                    value="${esc(existing?.name || roundName(round))}">

            </div>

            <div class="field">

                <label for="expenseAmount">결제 금액</label>

                <input

                    id="expenseAmount"

                    type="number"

                    min="1"

                    step="1"

                    value="${existing?.amount ??

                        (round === 1

                            ? 80000

                            : round === 2

                            ? 18000

                            : "")}"

                    oninput="updateShare()">

            </div>

            <div class="field">

                <label for="payer">결제자</label>

                <select id="payer">

                    ${members().map(member => `

                        <option

                            value="${member.id}"

                            ${member.id === payer ? "selected" : ""}>

                            ${esc(member.name)}

                        </option>

                    `).join("")}

                </select>

            </div>

            <h3>비용을 나눌 사람</h3>

            <div class="chip-list section">

                ${members().map(member => `

                    <label class="chip
                        ${ids.includes(member.id) ? "active" : ""}">

                        <input

                            type="checkbox"

                            name="expenseMember"

                            value="${member.id}"

                            ${ids.includes(member.id) ? "checked" : ""}

                            onchange="updateShare()">

                        ${esc(member.name)}

                    </label>

                `).join("")}

            </div>

            <div class="summary-card section">

                <p>1인당 예상 부담액</p>

                <div class="amount" id="sharePreview">

                    0원

                </div>

            </div>

            ${actions(

                btn(

                    editing >= 0
                        ? "수정하고 다시 계산"
                        : "저장하고 다음 →",

                    "saveExpense()"

                )

            )}

        `

    );

}


function updateShare() {

    const amount =

        Number(document.getElementById("expenseAmount").value) || 0;

    const inputs = [

        ...document.querySelectorAll('input[name=expenseMember]')

    ];

    inputs.forEach(input =>

        input.parentElement.classList.toggle("active", input.checked)

    );

    const count = inputs.filter(input => input.checked).length;

    document.getElementById("sharePreview").textContent =

        count
            ? money(Math.floor(Math.max(0, amount) / count))
            : "0원";

}


function saveExpense() {

    const name = document.getElementById("expenseName").value.trim();

    const amount = Number(

        document.getElementById("expenseAmount").value

    );

    const payer = Number(

        document.getElementById("payer").value

    );

    const participants = [

        ...document.querySelectorAll("input[name=expenseMember]:checked")

    ].map(input => Number(input.value));

    if (!name || !Number.isSafeInteger(amount) || amount <= 0) {

        return toast("지출 이름과 올바른 금액을 입력해 주세요.");

    }

    if (!participants.length) {

        return toast("비용을 나눌 사람을 선택해 주세요.");

    }

    const expense = {

        round,

        name,

        amount,

        payer,

        participants

    };

    state.completed = false;

    if (editing >= 0) {

        state.expenses[editing] = expense;

        editing = -1;

        save();

        go("expenseList");

        return;

    }

    state.expenses.push(expense);

    save();

    beginExpenses();

}


/* =========================
   20. 지출 내역
========================= */

const total = () =>

    state.expenses.reduce(

        (sum, expense) => sum + expense.amount,

        0

    );


function expenseListPage() {

    return page(

        "지출 내역",

        esc(state.meeting.name),

        "",

        `

            <div class="summary-card">

                <p>총 지출 금액</p>

                <div class="amount">${money(total())}</div>

            </div>

            <div class="card section">

                ${state.expenses.map((expense, index) => `

                    <div class="expense-row">

                        <div class="between">

                            <strong>

                                ${expense.round}차 · ${esc(expense.name)}

                            </strong>

                            <strong>${money(expense.amount)}</strong>

                        </div>

                        <p class="muted">

                            결제자 ${esc(memberName(expense.payer))}

                            · ${expense.participants.length}명

                        </p>

                        <button
                            class="text-button"
                            onclick="editExpense(${index})">

                            수정

                        </button>

                        <button
                            class="text-button"
                            onclick="deleteExpense(${index})">

                            삭제

                        </button>

                    </div>

                `).join("") || "<p>등록된 지출이 없어요.</p>"}

            </div>

            <div class="section">

                ${btn("+ 지출 추가", "addExpense()", true)}

            </div>

            ${actions(

                btn("정산 결과 보기 →", "openResult()")

            )}

        `

    );

}


function editExpense(index) {

    editing = index;

    round = state.expenses[index].round;

    go("expense");

}


function deleteExpense(index) {

    if (confirm("이 지출을 삭제할까요?")) {

        const removed = state.expenses.splice(index, 1)[0];

        if (!state.expenses.some(

            expense => expense.round === removed.round

        )) {

            delete state.rounds[removed.round];

        }

        state.completed = false;

        save();

        render();

    }

}


function addExpense() {

    const next = Math.max(

        0,

        ...Object.keys(state.rounds).map(Number),

        ...state.expenses.map(expense => expense.round)

    ) + 1;

    state.rounds[next] = [...confirmedMembers()];

    save();

    startExpense(next);

}


/* =========================
   21. 1/N 및 상계 정산
========================= */

function shareFor(expense, id) {

    const index = expense.participants.indexOf(id);

    const count = expense.participants.length;

    return index < 0

        ? 0

        : Math.floor(expense.amount / count) +

          (index < expense.amount % count ? 1 : 0);

}


function calculateSettlement() {

    const result = members().map(member => ({

        id: member.id,

        paid: 0,

        share: 0,

        balance: 0

    }));

    for (const expense of state.expenses) {

        result.find(

            member => member.id === expense.payer

        ).paid += expense.amount;

        for (const id of expense.participants) {

            result.find(

                member => member.id === id

            ).share += shareFor(expense, id);

        }

    }

    for (const member of result) {

        member.balance = member.paid - member.share;

    }

    const debtors = result

        .filter(member => member.balance < 0)

        .map(member => ({

            id: member.id,

            amount: -member.balance

        }));

    const creditors = result

        .filter(member => member.balance > 0)

        .map(member => ({

            id: member.id,

            amount: member.balance

        }));

    const transfers = [];

    let i = 0;

    let j = 0;

    while (i < debtors.length && j < creditors.length) {

        const amount = Math.min(

            debtors[i].amount,

            creditors[j].amount

        );

        transfers.push({

            from: debtors[i].id,

            to: creditors[j].id,

            amount

        });

        debtors[i].amount -= amount;

        creditors[j].amount -= amount;

        if (!debtors[i].amount) i++;

        if (!creditors[j].amount) j++;

    }

    return { result, transfers };

}


/* =========================
   22. 개인별 정산 결과
========================= */

function openResult() {

    if (!state.expenses.length) {

        return toast("지출 내역을 먼저 등록해 주세요.");

    }

    viewing = 1;

    go("result");

}


function changeMember(id) {

    viewing = Number(id);

    render();

}


function resultPage() {

    const { result, transfers } = calculateSettlement();

    const me = result.find(member => member.id === viewing);

    return page(

        "정산 결과",

        "내 정산 결과",

        esc(state.meeting.name),

        `

            <div class="field">

                <label>시연용 참여자 전환</label>

                <select onchange="changeMember(this.value)">

                    ${members().map(member => `

                        <option

                            value="${member.id}"

                            ${member.id === viewing ? "selected" : ""}>

                            ${esc(member.name)}

                        </option>

                    `).join("")}

                </select>

            </div>

            <div class="summary-card">

                <p>

                    ${me.balance > 0

                        ? "내가 받을 금액"

                        : me.balance < 0

                        ? "내가 보낼 금액"

                        : "정산할 금액"}

                </p>

                <div class="amount">

                    ${money(Math.abs(me.balance))}

                </div>

                ${transfers.filter(

                    transfer => transfer.from === viewing ||

                                transfer.to === viewing

                ).map(transfer => `

                    <div class="between expense-row">

                        <span>

                            ${transfer.from === viewing

                                ? esc(memberName(transfer.to)) + "에게"

                                : esc(memberName(transfer.from)) + "에게서"}

                        </span>

                        <strong>${money(transfer.amount)}</strong>

                    </div>

                `).join("")}

            </div>

            <div class="card section">

                <div class="between">

                    <strong>내 결제 금액</strong>

                    <strong>${money(me.paid)}</strong>

                </div>

                <div class="between section">

                    <strong>내 부담액</strong>

                    <strong>${money(me.share)}</strong>

                </div>

            </div>

            <h3 class="section">차수별 지출 내역</h3>

            ${state.expenses.filter(

                expense => expense.participants.includes(viewing)

            ).map(expense => `

                <div class="between expense-row">

                    <span>

                        ${expense.round}차 · ${esc(expense.name)}

                    </span>

                    <strong>

                        ${money(shareFor(expense, viewing))}

                    </strong>

                </div>

            `).join("")}

            <div class="between section">

                <button class="text-button"
                        onclick="go('allResults')">

                    전체 정산 내역 ›

                </button>

                <button class="text-button"
                        onclick="go('expenseList')">

                    내역 수정

                </button>

            </div>

            ${actions(

                btn("정산 결과 공유하기 →", "go('resultShare')"),

                btn("결과 확인 완료 ✓", "finishMeeting()", true)

            )}

        `

    );

}


/* =========================
   23. 전체 정산 내역
========================= */

function allResultsPage() {

    const { result, transfers } = calculateSettlement();

    return page(

        "전체 정산 내역",

        "총 " + money(total()) + "을 나눴어요",

        esc(state.meeting.name),

        `

            <div class="card">

                <div class="between">

                    <strong>이름</strong>

                    <strong>결제액 / 부담액</strong>

                </div>

                ${result.map(member => `

                    <div class="expense-row between">

                        <strong>${esc(memberName(member.id))}</strong>

                        <div style="text-align:right">

                            <div>${money(member.paid)}</div>

                            <p class="muted">${money(member.share)}</p>

                        </div>

                    </div>

                `).join("")}

            </div>

            <h3 class="section">최종 송금 내역</h3>

            <div class="card section">

                ${transfers.map(transfer => `

                    <div class="between expense-row">

                        <span>

                            ${esc(memberName(transfer.from))}

                            →

                            ${esc(memberName(transfer.to))}

                        </span>

                        <strong>${money(transfer.amount)}</strong>

                    </div>

                `).join("") || "<p>추가로 송금할 금액이 없어요.</p>"}

            </div>

            ${actions(

                btn("내 결과로 돌아가기 →", "go('result')")

            )}

        `

    );

}


/* =========================
   24. 정산 결과 공유
========================= */

function settlementText() {

    return [

        "[옹기종기 정산 결과]",

        state.meeting.name,

        "총 지출: " + money(total()),

        ...calculateSettlement().transfers.map(

            transfer =>

                memberName(transfer.from) +

                " → " +

                memberName(transfer.to) +

                " : " +

                money(transfer.amount)

        )

    ].join("\n");

}


function resultSharePage() {

    return page(

        "정산 결과 공유",

        "",

        "",

        completion(

            state.user.character,

            "정산 결과를 공유해요!",

            "친구들에게 정산 내역을 보내 주세요."

        )

        + `

            <div class="card section">

                <div class="between">

                    <strong>${esc(state.meeting.name)}</strong>

                    <span class="badge">계산 완료</span>

                </div>

                <div class="between section">

                    <span>총 지출</span>

                    <strong>${money(total())}</strong>

                </div>

            </div>

        `

        + actions(

            btn(

                "정산 내역 복사",

                "copyText(settlementText(),'정산 내역을 복사했어요!')",

                true

            ),

            btn("모임 홈으로 →", "goHome()")

        )

    );

}


/* =========================
   25. 정산 완료
========================= */

function finishMeeting() {

    state.completed = true;

    save();

    go("complete");

}


function completePage() {

    return page(

        "정산 결과",

        "",

        "",

        completion(

            state.user.character,

            "정산 결과를 확인했어요!",

            "함께한 시간만큼 즐거운 하루였길 바라요."

        )

        + `

            <div class="member-list section"

                 style="justify-content:center">

                ${members().map(

                    member => avatar(member.character)

                ).join("")}

            </div>

        `

        + actions(

            btn("정산 내역 다시 보기", "go('result')", true),

            btn("홈으로 돌아가기 →", "goHome()")

        )

    );

}


/* =========================
   26. 화면 렌더링
========================= */

function render() {

    header.hidden = current !== "home";

    nav.innerHTML = `

        <button
            class="logo-button"
            onclick="openProfile()"
            aria-label="프로필">

            ${avatar(state.user.character)}

        </button>

    `;

    const views = {

        landing: landingPage,

        login: () => authPage("login"),

        signup: () => authPage("signup"),

        inviteLogin: () => authPage("inviteLogin"),

        profile: profilePage,

        home: homePage,

        create: createPage,

        share: sharePage,

        join: joinPage,

        invitation: invitationPage,

        response: responsePage,

        responseComplete: responseCompletePage,

        status: statusPage,

        confirm: confirmPage,

        confirmed: confirmedPage,

        rounds: roundsPage,

        expense: expensePage,

        expenseList: expenseListPage,

        result: resultPage,

        allResults: allResultsPage,

        resultShare: resultSharePage,

        complete: completePage

    };

    app.innerHTML = (

        views[current] || landingPage

    )();

    if (current === "expense") {

        updateShare();

    }

}


/* =========================
   27. 초기 실행
========================= */

if (new URLSearchParams(location.search).has("invite")) {

    try {

        resetMeeting(

            parseInvite(

                new URL(location.href)

            )

        );

        current = "invitation";

        invited = true;

    } catch {

        toast("초대 링크를 확인해 주세요.");

    }

}

render();