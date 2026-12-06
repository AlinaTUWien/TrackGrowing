(() => {
  "use strict";

  const STORAGE_KEY = "hi-habit-data-v1";
  const CONTACT_EMAIL = "e12427522@student.tuwien.ac.at";
  const CATEGORIES = ["Gesundheit", "Fitness", "Lernen", "Persönliche Entwicklung", "Produktivität", "Sonstiges"];
  const CATEGORY_ICONS = {
    Gesundheit: "♡",
    Fitness: "✦",
    Lernen: "▤",
    "Persönliche Entwicklung": "✿",
    Produktivität: "◷",
    Sonstiges: "✧"
  };
  const WEEKDAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const WEEKDAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const PLANT_STAGE_NAMES = ["Samen", "Keimling", "Wachstum", "Blüte", "Gedeihen"];
  const FLOWER_PALETTES = [
    { petals: "#E89A91", light: "#F1BDB2", dark: "#D9827C", center: "#E4BD70" },
    { petals: "#A88EC1", light: "#C2ADD3", dark: "#9276AD", center: "#E6C778" },
    { petals: "#E2B95F", light: "#F0D58B", dark: "#CCA34C", center: "#A87B45" },
    { petals: "#87AFC1", light: "#B0CDD8", dark: "#6F98AD", center: "#E6C778" },
    { petals: "#D982A3", light: "#EBAFC3", dark: "#C46F92", center: "#E6C778" },
    { petals: "#D98962", light: "#ECB293", dark: "#C87551", center: "#E6C778" },
    { petals: "#91AD70", light: "#B6C994", dark: "#789456", center: "#E6C778" },
    { petals: "#C58FA7", light: "#DDB1C1", dark: "#AE758F", center: "#E6C778" },
    { petals: "#8299C4", light: "#ACBBDD", dark: "#697EAC", center: "#E6C778" },
    { petals: "#D3A45E", light: "#E7C587", dark: "#B98749", center: "#A87B45" },
    { petals: "#A68F75", light: "#C7B49B", dark: "#89745D", center: "#E6C778" },
    { petals: "#B77D75", light: "#D39E94", dark: "#9F6865", center: "#E6C778" }
  ];
  const CHALLENGES = [
    { id: "reading-7", title: "7-Tage-Lese-Challenge", days: 7, category: "Lernen", icon: "▤", description: "Nimm dir jeden Tag ein wenig Zeit für ein gutes Buch." },
    { id: "fitness-30", title: "30-Tage-Fitness-Challenge", days: 30, category: "Fitness", icon: "✦", description: "Baue dir eine regelmäßige Bewegungssituation auf." },
    { id: "meditation-14", title: "14-Tage-Meditations-Challenge", days: 14, category: "Persönliche Entwicklung", icon: "☼", description: "Finde jeden Tag einen ruhigen Moment für dich." }
  ];
  const MOTIVATIONS = [
    "Kleine Schritte bewirken Großes.",
    "Fortschritt statt Perfektion.",
    "Jeder Tag bietet eine neue Chance.",
    "Wachse weiter – in deinem eigenen Tempo.",
    "Du bist dran geblieben. Das zählt."
  ];

  const today = toISO(new Date());
  let state = loadState();
  let currentPage = "dashboard";
  let calendarMonth = new Date();
  let selectedDate = today;
  let categoryFilter = "Alle";
  let previewGrowth = 0;
  let previewMonths = 0;
  let toastTimer;
  let modalTrigger = null;
  const mobileNavigationQuery = window.matchMedia("(max-width: 760px)");

  function toISO(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function parseDate(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function addDays(value, amount) {
    const date = parseDate(value);
    date.setDate(date.getDate() + amount);
    return toISO(date);
  }

  function dateLabel(value, options = { weekday: "long", month: "long", day: "numeric", year: undefined }) {
    return parseDate(value).toLocaleDateString("de-AT", options);
  }

  function newId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function demoHabits() {
    return [
      { id: newId(), name: "Training am Morgen", category: "Fitness", frequency: "weekdays", days: [1, 2, 3, 4, 5], interval: 2, createdOn: today },
      { id: newId(), name: "20 Seiten lesen", category: "Lernen", frequency: "daily", days: [0, 1, 2, 3, 4, 5, 6], interval: 2, createdOn: today },
      { id: newId(), name: "2 l Wasser trinken", category: "Gesundheit", frequency: "daily", days: [0, 1, 2, 3, 4, 5, 6], interval: 2, createdOn: today },
      { id: newId(), name: "Meditieren", category: "Persönliche Entwicklung", frequency: "weekdays", days: [1, 2, 3, 4, 5], interval: 2, createdOn: today }
    ];
  }

  function makeInitialState() {
    return {
      version: 1,
      habits: demoHabits(),
      history: {},
      plant: { startedOn: today, deaths: [], flowers: [] },
      premium: false,
      theme: "sage",
      challenges: []
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return makeInitialState();
      const parsed = JSON.parse(saved);
      if (!parsed || !Array.isArray(parsed.habits) || !parsed.history || !parsed.plant) return makeInitialState();
      return {
        version: 1,
        habits: parsed.habits.filter(h => h && typeof h.id === "string" && typeof h.name === "string" && CATEGORIES.includes(h.category)),
        history: parsed.history,
        plant: {
          startedOn: parsed.plant.startedOn || today,
          deaths: Array.isArray(parsed.plant.deaths) ? parsed.plant.deaths : [],
          flowers: Array.isArray(parsed.plant.flowers) ? parsed.plant.flowers : []
        },
        premium: parsed.premium === true,
        theme: ["sage", "blue", "rose"].includes(parsed.theme) ? parsed.theme : "sage",
        challenges: Array.isArray(parsed.challenges) ? parsed.challenges : []
      };
    } catch (error) {
      console.error("Could not read TrackGrowing data from localStorage.", error);
      return makeInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save TrackGrowing data from localStorage.", error);
      showToast("Dein Browser konnte diese Änderung nicht speichern.");
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function isScheduled(habit, dateValue) {
    const date = parseDate(dateValue);
    const scheduleStart = habit.scheduleStart || habit.createdOn;
    if (dateValue < scheduleStart) return false;
    if (habit.frequency === "daily") return true;
    if (habit.frequency === "weekdays") return Array.isArray(habit.days) && habit.days.includes(date.getDay());
    if (habit.frequency === "custom") {
      const interval = Math.max(1, Number(habit.interval) || 1);
      const elapsed = Math.floor((date - parseDate(scheduleStart)) / 86400000);
      return elapsed >= 0 && elapsed % interval === 0;
    }
    return false;
  }

  function getDayRecord(dateValue) {
    if (!state.history[dateValue]) {
      const scheduled = state.habits.filter(habit => isScheduled(habit, dateValue)).map(habit => habit.id);
      state.history[dateValue] = { scheduled, completed: [] };
      return state.history[dateValue];
    }
    const record = state.history[dateValue];
    if (!Array.isArray(record.scheduled)) record.scheduled = [];
    if (!Array.isArray(record.completed)) record.completed = [];
    record.completed = record.completed.filter(id => record.scheduled.includes(id));
    return record;
  }

  // Capture each date once so later habit edits do not rewrite past calendar history.
  function ensureHistoryThroughToday() {
    const start = state.plant.startedOn || today;
    for (let cursor = start; cursor <= today; cursor = addDays(cursor, 1)) getDayRecord(cursor);
    saveState();
  }

  function getStatsForHabit(habit) {
    const dates = Object.keys(state.history).filter(date => date <= today).sort();
    let best = 0;
    let run = 0;
    let current = 0;
    let currentOpen = true;
    for (const date of dates) {
      const record = state.history[date];
      if (!record.scheduled.includes(habit.id)) continue;
      if (record.completed.includes(habit.id)) {
        run += 1;
        best = Math.max(best, run);
      } else {
        run = 0;
      }
    }
    // Unscheduled dates are skipped; the first missed scheduled date breaks the current streak.
    for (let cursor = today; cursor >= (state.plant.startedOn || today); cursor = addDays(cursor, -1)) {
      const record = state.history[cursor];
      if (!record || !record.scheduled.includes(habit.id)) continue;
      if (!record.completed.includes(habit.id)) {
        currentOpen = false;
        break;
      }
      if (currentOpen) current += 1;
    }
    return { current, best };
  }

  function getMonthKey(dateValue) {
    return dateValue.slice(0, 7);
  }

  function getMonthEnd(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    return toISO(new Date(year, month, 0));
  }

  function shiftMonth(monthKey, amount) {
    const [year, month] = monthKey.split("-").map(Number);
    const date = new Date(year, month - 1 + amount, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  }

  function getMonthLength(monthKey) {
    return parseDate(getMonthEnd(monthKey)).getDate();
  }

  function getMonthLabel(monthKey) {
    return parseDate(`${monthKey}-01`).toLocaleDateString("de-AT", { month: "long", year: "numeric" });
  }

  function getFlowerPalette(monthKey) {
    const monthIndex = Number(monthKey.slice(5, 7)) - 1;
    return FLOWER_PALETTES[monthIndex];
  }

  function getPlantStages(daysInMonth) {
    const sprout = Math.ceil(daysInMonth * 7 / 30);
    const growing = Math.ceil(daysInMonth * 14 / 30);
    const blooming = Math.ceil(daysInMonth * 21 / 30);
    return PLANT_STAGE_NAMES.map((name, index) => {
      const milestone = index === 0 ? 0 : [sprout, growing, blooming, daysInMonth][index - 1];
      const next = index === 4 ? daysInMonth : [sprout, growing, blooming, daysInMonth][index];
      return { name, milestone, next };
    });
  }

  function getPlantStageIndex(growth, daysInMonth = 30) {
    const stages = getPlantStages(daysInMonth);
    for (let index = stages.length - 1; index >= 0; index -= 1) {
      if (growth >= stages[index].milestone) return index;
    }
    return 0;
  }

  // Each calendar month gets a fresh flower; missed scheduled days break its activity streak.
  // Fifteen scheduled days without any completion kill and replant that month's flower.
  function getFlowerProgress(startDate, endDate, monthKey) {
    let growth = 0;
    let activityStreak = 0;
    let inactivity = 0;
    let lastDeath = "";
    const deaths = [];
    for (let cursor = startDate; cursor <= endDate; cursor = addDays(cursor, 1)) {
      const record = state.history[cursor];
      if (!record || !record.scheduled?.length) continue;
      const completed = (record.completed || []).filter(id => record.scheduled.includes(id)).length;
      if (completed > 0) inactivity = 0;
      else inactivity += 1;
      if (completed === record.scheduled.length) {
        growth += 1;
        activityStreak += 1;
      } else {
        activityStreak = 0;
      }
      if (inactivity >= 15) {
        deaths.push({ date: cursor, growth, month: monthKey });
        lastDeath = cursor;
        growth = 0;
        activityStreak = 0;
        inactivity = 0;
      }
    }
    const daysInMonth = getMonthLength(monthKey);
    const stageIndex = getPlantStageIndex(growth, daysInMonth);
    return { growth, activityStreak, inactivity, stageIndex, lastDeath, deaths };
  }

  function getPlantProgress() {
    const plantStart = state.plant.startedOn || today;
    const firstMonth = getMonthKey(plantStart);
    const currentMonth = getMonthKey(today);
    const flowers = [];
    const deaths = [];
    for (let month = firstMonth; month < currentMonth; month = shiftMonth(month, 1)) {
      const startDate = month === firstMonth ? plantStart : `${month}-01`;
      const progress = getFlowerProgress(startDate, getMonthEnd(month), month);
      deaths.push(...progress.deaths);
      flowers.push({
        month,
        growth: progress.growth,
        stageIndex: progress.stageIndex,
        daysInMonth: getMonthLength(month),
        deaths: progress.deaths.length,
        lastDeath: progress.lastDeath,
        withered: progress.lastDeath === getMonthEnd(month)
      });
    }

    const monthStart = currentMonth === firstMonth ? plantStart : `${currentMonth}-01`;
    const current = getFlowerProgress(monthStart, today, currentMonth);
    deaths.push(...current.deaths);
    current.daysInMonth = getMonthLength(currentMonth);
    const progress = {
      ...current,
      flowers,
      month: currentMonth,
      stage: getPlantStages(current.daysInMonth)[current.stageIndex]
    };
    if (JSON.stringify(state.plant.deaths) !== JSON.stringify(deaths) ||
        JSON.stringify(state.plant.flowers) !== JSON.stringify(flowers) ||
        JSON.stringify(state.plant.progress) !== JSON.stringify(progress)) {
      state.plant.deaths = deaths;
      state.plant.flowers = flowers;
      state.plant.progress = progress;
      saveState();
    }
    return progress;
  }

  function completionSummary(dateValue = today) {
    if (dateValue > today) {
      const scheduled = state.habits.filter(h => isScheduled(h, dateValue)).length;
      return { scheduled, completed: 0, rate: 0 };
    }
    const record = getDayRecord(dateValue);
    const scheduled = record.scheduled.length;
    const completed = record.completed.filter(id => record.scheduled.includes(id)).length;
    return { scheduled, completed, rate: scheduled ? Math.round(completed / scheduled * 100) : 0 };
  }

  function overallCompletion() {
    let scheduled = 0;
    let completed = 0;
    for (const [date, record] of Object.entries(state.history)) {
      if (date > today) continue;
      scheduled += record.scheduled.length;
      completed += record.completed.filter(id => record.scheduled.includes(id)).length;
    }
    return { scheduled, completed, rate: scheduled ? Math.round(completed / scheduled * 100) : 0 };
  }

  function stageIllustration(stageIndex, deadToday, palette = FLOWER_PALETTES[0]) {
    const leaves = stageIndex >= 1 ? `<path d="M66 100 C42 92 37 78 43 68 C59 70 68 82 66 100Z" fill="#91b482"/><path d="M68 85 C72 64 87 57 99 62 C98 77 84 87 68 85Z" fill="#a6c58e"/>` : "";
    const upperLeaves = stageIndex >= 2 ? `<path d="M68 67 C48 58 47 45 53 37 C67 42 73 53 68 67Z" fill="#86aa79"/><path d="M69 58 C75 40 88 35 99 40 C96 53 83 61 69 58Z" fill="#b3cb96"/>` : "";
    const flower = stageIndex === 1 || stageIndex === 2
      ? `<path d="M69 44 C69 38 70 34 70 30" fill="none" stroke="#73936a" stroke-width="3" stroke-linecap="round"/><path d="M70 33 C61 30 62 20 70 16 C78 20 79 30 70 33Z" fill="${palette.petals}"/><path d="M70 31 C67 28 68 23 70 20" fill="none" stroke="${palette.light}" stroke-width="2" stroke-linecap="round"/>`
      : stageIndex === 3
        ? `<path d="M69 44 C69 37 70 32 70 27" fill="none" stroke="#73936a" stroke-width="3" stroke-linecap="round"/><path d="M69 27 C62 21 62 13 68 10 C75 13 75 21 69 27Z" fill="${palette.petals}"/><path d="M71 27 C68 19 72 12 78 14 C81 20 77 25 71 27Z" fill="${palette.light}"/><path d="M70 27 C62 29 56 24 58 18 C65 15 70 20 70 27Z" fill="${palette.dark}"/><path d="M70 26 C74 21 80 22 82 27 C79 32 74 32 70 28Z" fill="${palette.light}"/><path d="M69 28 C65 34 58 34 56 29 C59 23 65 23 69 28Z" fill="${palette.petals}"/><circle cx="70" cy="26" r="4.5" fill="${palette.center}"/>`
        : stageIndex === 4
          ? `<path d="M69 44 C69 38 70 34 70 29" fill="none" stroke="#73936a" stroke-width="3" stroke-linecap="round"/><ellipse cx="70" cy="19" rx="4" ry="9" fill="${palette.petals}"/><ellipse cx="70" cy="35" rx="4" ry="9" fill="${palette.petals}"/><ellipse cx="62" cy="27" rx="9" ry="4" fill="${palette.light}"/><ellipse cx="78" cy="27" rx="9" ry="4" fill="${palette.light}"/><ellipse cx="64" cy="21" rx="4" ry="8" transform="rotate(-45 64 21)" fill="${palette.dark}"/><ellipse cx="76" cy="21" rx="4" ry="8" transform="rotate(45 76 21)" fill="${palette.petals}"/><ellipse cx="64" cy="33" rx="4" ry="8" transform="rotate(45 64 33)" fill="${palette.petals}"/><ellipse cx="76" cy="33" rx="4" ry="8" transform="rotate(-45 76 33)" fill="${palette.dark}"/><circle cx="70" cy="27" r="5" fill="${palette.center}"/><circle cx="70" cy="27" r="2" fill="#f3d996"/>`
          : "";
    const flourish = stageIndex >= 4 ? `<path d="M98 73 C112 64 120 68 122 77 C113 83 104 81 98 73Z" fill="#9dbd88"/>` : "";
    const seed = stageIndex === 0 ? `<ellipse cx="70" cy="111" rx="8" ry="11" fill="#a68559"/><path d="M70 101 C67 94 73 91 77 93" fill="none" stroke="#79966f" stroke-width="3" stroke-linecap="round"/>` : "";
    const stem = stageIndex === 0
      ? `<path d="M70 104 C70 100 71 98 73 96" fill="none" stroke="#73936a" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M70 109 C70 91 70 73 69 42" fill="none" stroke="#73936a" stroke-width="5" stroke-linecap="round"/>`;
    const plantDrawing = deadToday
      ? `<path d="M70 109 C70 91 68 75 61 63 C57 58 52 56 48 58" fill="none" stroke="#9e8d7b" stroke-width="5" stroke-linecap="round"/><path d="M68 89 C61 83 56 83 52 86 C55 92 62 94 68 89Z M69 97 C76 90 82 91 85 95 C81 101 74 102 69 97Z" fill="#b5a58e"/><path d="M49 58 C43 52 38 55 40 61 C44 64 48 62 49 58Z M49 58 C48 51 53 49 57 53 C57 58 53 60 49 58Z M49 59 C55 57 58 62 54 66 C49 66 47 63 49 59Z M48 59 C44 65 39 63 39 58 C42 54 46 55 48 59Z" fill="#bb958c"/><circle cx="48" cy="59" r="2.5" fill="#b89159"/>`
      : `${seed}${stem}${leaves}${upperLeaves}${flower}${flourish}`;
    return `<svg viewBox="0 0 140 150" role="img" aria-label="${deadToday ? "Eine ruhende Pflanze" : "Pflanze in der Stufe „" + PLANT_STAGE_NAMES[stageIndex] + "“"}">
      <ellipse cx="70" cy="127" rx="47" ry="9" fill="#e8eee2"/>
      <path d="M42 96 C45 119 52 126 70 126 C88 126 96 119 98 96Z" fill="#d7a985"/>
      <path d="M42 96 C49 102 89 102 98 96" fill="none" stroke="#bf8d69" stroke-width="3"/>
      ${plantDrawing}
      <path d="M54 109 C59 106 64 106 69 109 C75 106 81 106 86 109" fill="none" stroke="#92704f" stroke-width="2" opacity=".6"/>
      ${deadToday ? "" : `<circle cx="107" cy="103" r="2" fill="#d9e5cf"/><circle cx="35" cy="91" r="2" fill="#d9e5cf"/>`}
    </svg>`;
  }

  function habitRow(habit, record) {
    const done = record.completed.includes(habit.id);
    const streak = getStatsForHabit(habit).current;
    return `<div class="habit-row ${done ? "is-done" : ""}">
      <button class="check-btn ${done ? "checked" : ""}" data-action="toggle-completion" data-id="${escapeHTML(habit.id)}" aria-label="${done ? "Als nicht erledigt markieren:" : "Als erledigt markieren:"} ${escapeHTML(habit.name)}" aria-pressed="${done}">${done ? "✓" : ""}</button>
      <span class="habit-emoji" aria-hidden="true">${CATEGORY_ICONS[habit.category]}</span>
      <div class="habit-info"><p class="habit-name">${escapeHTML(habit.name)}</p><span class="habit-meta">${escapeHTML(habit.category)}</span></div>
      <span class="habit-streak">🔥 ${streak} ${streak === 1 ? "Tag" : "Tage"}</span>
    </div>`;
  }

  function pageHeading(eyebrow, title, subtitle, action = "") {
    return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1 tabindex="-1">${title}</h1><p class="page-subtitle">${subtitle}</p></div>${action}</div>`;
  }

  function renderPastFlowers(flowers) {
    if (!flowers.length) return "";
    return `<section class="card flower-garden"><div class="card-heading"><div><h2>Vorherige Monatsblumen</h2><p class="page-subtitle" style="margin-top:5px">Ein kleiner Garten deiner Fortschritte, Monat für Monat.</p></div></div>
      <div class="flower-garden-grid">${flowers.slice().reverse().map(flower => {
        const monthDays = flower.daysInMonth || getMonthLength(flower.month);
        const stage = getPlantStages(monthDays)[flower.stageIndex] || getPlantStages(monthDays)[0];
        const monthName = getMonthLabel(flower.month);
        const status = flower.withered ? "Verwelkt" : stage.name;
        return `<article class="past-flower"><div class="past-flower-art">${stageIllustration(flower.stageIndex, flower.withered, getFlowerPalette(flower.month))}</div><div><h3>${escapeHTML(monthName)}</h3><p>${status} · ${flower.growth}/${monthDays} erfolgreiche Tage</p>${flower.deaths ? `<span class="past-flower-note">${flower.deaths} Mal neu gepflanzt</span>` : ""}</div></article>`;
      }).join("")}</div>
    </section>`;
  }

  function renderDashboard() {
    const summary = completionSummary();
    const record = getDayRecord(today);
    const scheduledHabits = state.habits.filter(h => record.scheduled.includes(h.id));
    const progressText = summary.scheduled === 0
      ? "Heute sind keine Gewohnheiten geplant."
      : `${summary.completed} von ${summary.scheduled} Gewohnheiten heute erledigt.`;
    const weekStart = addDays(today, -((parseDate(today).getDay() + 6) % 7));
    const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
    const streakHabits = state.habits.map(h => ({ habit: h, streak: getStatsForHabit(h).current })).filter(item => item.streak > 0).sort((a, b) => b.streak - a.streak).slice(0, 4);
    const plant = getPlantProgress();
    const deadToday = plant.lastDeath === today;
    const monthStages = getPlantStages(plant.daysInMonth);
    const nextMilestone = plant.stage.next;
    const plantProgress = Math.min(100, Math.round(plant.growth / plant.daysInMonth * 100));
    const monthName = getMonthLabel(plant.month);
    const motivation = MOTIVATIONS[parseDate(today).getDate() % MOTIVATIONS.length];
    return `${pageHeading(`<span class="date-line">☀ &nbsp;${dateLabel(today)}</span>`, "Guten Tag, Grower!", "Ein neuer Anfang wartet auf dich. Nutze heute gut.")}
      <div class="dashboard-grid">
        <section class="main-column">
          <article class="card progress-card">
            <div class="progress-copy"><h2>Ziele &amp; Fortschritt</h2><p>${progressText}</p></div>
            <div class="progress-ring" style="--progress:${summary.rate * 3.6}deg"><span>${summary.rate}%</span></div>
            <div class="progress-details"><span>${summary.completed}/${summary.scheduled}</span><span>heutige Ziele</span><div class="progress-bar"><span style="width:${summary.rate}%"></span></div></div>
          </article>
          <article class="card">
            <div class="card-heading"><h2>Geplante Gewohnheiten</h2><button class="text-link" data-page="habits">Alle ansehen →</button></div>
            ${scheduledHabits.length ? `<div class="habit-list">${scheduledHabits.map(h => habitRow(h, record)).join("")}</div>` : `<div class="empty-state"><strong>Ein wenig Freiraum.</strong>Heute sind keine Gewohnheiten geplant.<button class="text-link" data-action="add-habit">Gewohnheit hinzufügen →</button></div>`}
          </article>
          <article class="card performance-card">
            <div class="card-heading"><h2>Leistung</h2><button class="text-link" data-page="statistics">Details →</button></div>
            <p class="performance-copy"><span class="performance-value">${summary.rate}%</span><span>Heute erledigt</span></p>
            <div class="week-strip">${weekDays.map(date => {
              const info = completionSummary(date);
              const day = parseDate(date);
              const kind = info.scheduled && info.completed === info.scheduled ? "good" : info.completed ? "partial" : "";
              return `<div class="week-day ${date === today ? "today" : ""}"><span>${WEEKDAY_SHORT[day.getDay()]}</span><span class="week-dot ${kind}">${info.scheduled && info.completed === info.scheduled ? "✓" : day.getDate()}</span></div>`;
            }).join("")}</div>
          </article>
        </section>
        <aside class="side-column">
          <article class="card">
            <div class="card-heading"><h2>Deine Serien</h2><button class="text-link" data-page="statistics">Alle →</button></div>
            ${streakHabits.length ? `<div class="streak-list">${streakHabits.map(({ habit, streak }) => `<div class="streak-item"><span>${escapeHTML(habit.name)}</span><span>🔥 ${streak} ${streak === 1 ? "Tag" : "Tage"}</span></div>`).join("")}</div>` : `<div class="empty-state">Erledige eine geplante Gewohnheit, um eine Serie zu beginnen.</div>`}
          </article>
          <article class="card motivation-card"><div class="quote-icon">“</div><div><h2>Tägliche Motivation</h2><p>${motivation}</p></div></article>
          <article class="card plant-card">
            <div class="card-heading"><h2>Fortschritt pflanzen <span aria-hidden="true">🌱</span></h2></div>
            <div class="plant-main"><div class="plant-illustration">${stageIllustration(plant.stageIndex, deadToday, getFlowerPalette(plant.month))}</div><div class="plant-copy"><div class="plant-stage">${deadToday ? "Ein neuer Anfang" : "Stufe " + (plant.stageIndex + 1) + " von 5"}</div><h3>${deadToday ? "Samen" : plant.stage.name}</h3><p>${deadToday ? "Deine letzte Pflanze ruht. Ein neuer Samen ist bereit." : plant.stageIndex === 4 ? "Du gedeihst. Pflege deine Gewohnheiten weiter." : `Noch ${Math.max(0, nextMilestone - plant.growth)} erfolgreiche ${nextMilestone - plant.growth === 1 ? "Tag" : "Tage"} bis ${monthStages[plant.stageIndex + 1].name}.`}</p></div></div>
            <div class="plant-progress"><div class="plant-progress-head"><span>Blume für ${monthName}</span><strong>${plant.growth}/${plant.daysInMonth} erfolgreiche Tage</strong></div><div class="plant-bar"><span style="width:${plantProgress}%"></span></div><div class="plant-milestones">${monthStages.map((stage, index) => `<span class="${plant.stageIndex >= index ? "reached" : ""}">${stage.name}</span>`).join("")}</div></div>
            <p class="plant-footer">🔥 ${plant.activityStreak} ${plant.activityStreak === 1 ? "Tag" : "Tage"} Pflanz-Serie${plant.inactivity ? ` · ${plant.inactivity}/15 geplante Tage ohne erledigte Gewohnheit` : ` · Deine Blume für ${monthName} wächst diesen Monat`}.</p>
          </article>
        </aside>
      </div>${renderPastFlowers(plant.flowers)}`;
  }

  function formatSchedule(habit) {
    if (habit.frequency === "daily") return "Täglich";
    if (habit.frequency === "weekdays") return (habit.days || []).map(day => WEEKDAYS[day]).join(", ") || "Keine Tage ausgewählt";
    return `Alle ${habit.interval} Tage`;
  }

  function renderHabits() {
    const categories = ["Alle", ...CATEGORIES];
    const visible = categoryFilter === "Alle" ? state.habits : state.habits.filter(h => h.category === categoryFilter);
    const limitText = state.premium ? "Unbegrenzte Gewohnheiten mit Premium." : `${state.habits.length} von 5 kostenlosen Gewohnheiten verwendet.`;
    const list = visible.length
      ? `<div class="habit-cards">${visible.map(h => {
        const stats = getStatsForHabit(h);
        return `<article class="card habit-card"><span class="habit-emoji" aria-hidden="true">${CATEGORY_ICONS[h.category]}</span><div class="habit-card-main"><h2>${escapeHTML(h.name)}</h2><p>${escapeHTML(h.category)} · ${escapeHTML(formatSchedule(h))} · 🔥 ${stats.current} aktuell / ${stats.best} beste</p></div><div class="habit-card-actions"><button class="icon-btn" data-action="edit-habit" data-id="${escapeHTML(h.id)}" aria-label="${escapeHTML(h.name)} bearbeiten" title="Bearbeiten">✎</button><button class="icon-btn" data-action="delete-habit" data-id="${escapeHTML(h.id)}" aria-label="${escapeHTML(h.name)} löschen" title="Löschen">⌫</button></div></article>`;
      }).join("")}</div>`
      : `<div class="card empty-state"><strong>${state.habits.length ? "In dieser Kategorie gibt es noch keine Gewohnheiten." : "Dein Gewohnheitsgarten ist bereit."}</strong>${state.habits.length ? "Wähle einen anderen Filter, um deine Gewohnheiten zu sehen." : "Beginne mit einer kleinen Sache, die du öfter tun möchtest."}</div>`;
    return `${pageHeading("DEINE ROUTINE", "Meine Gewohnheiten", limitText, `<button class="btn-primary" data-action="add-habit">＋ Gewohnheit hinzufügen</button>`)}
      <div class="filter-row" aria-label="Gewohnheiten nach Kategorie filtern">${categories.map(category => `<button class="filter-chip ${categoryFilter === category ? "active" : ""}" data-action="filter-category" data-category="${escapeHTML(category)}" aria-pressed="${categoryFilter === category}">${escapeHTML(category)}</button>`).join("")}</div>
      ${list}`;
  }

  function renderCalendar() {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const monthName = calendarMonth.toLocaleDateString("de-AT", { month: "long", year: "numeric" });
    const first = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - first.getDay());
    const days = Array.from({ length: 42 }, (_, i) => {
      const date = new Date(gridStart);
      date.setDate(date.getDate() + i);
      return toISO(date);
    });
    const dayCells = days.map(date => {
      const parsed = parseDate(date);
      const record = date <= today ? getDayRecord(date) : { scheduled: state.habits.filter(h => isScheduled(h, date)).map(h => h.id), completed: [] };
      const dots = record.scheduled.slice(0, 5).map(id => `<i class="${record.completed.includes(id) ? "complete" : date <= today ? "missed" : ""}"></i>`).join("");
      return `<button class="calendar-day ${parsed.getMonth() !== month ? "outside" : ""} ${date === today ? "today" : ""} ${date === selectedDate ? "selected" : ""}" data-action="select-date" data-date="${date}" aria-label="${dateLabel(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}"><span class="day-number">${parsed.getDate()}</span><span class="calendar-indicators">${dots}</span></button>`;
    }).join("");
    const selectedRecord = selectedDate <= today ? getDayRecord(selectedDate) : { scheduled: state.habits.filter(h => isScheduled(h, selectedDate)).map(h => h.id), completed: [] };
    const detailHabits = state.habits.filter(h => selectedRecord.scheduled.includes(h.id));
    const details = detailHabits.length
      ? detailHabits.map(habit => {
        const done = selectedRecord.completed.includes(habit.id);
        const pending = selectedDate > today;
        return `<div class="detail-habit"><span>${CATEGORY_ICONS[habit.category]} &nbsp;${escapeHTML(habit.name)}</span><span class="detail-status ${!done && !pending ? "missed" : ""}">${done ? "✓ Erledigt" : pending ? "Geplant" : "Nicht erledigt"}</span></div>`;
      }).join("")
      : `<div class="empty-state">Für diesen Tag sind keine Gewohnheiten geplant.</div>`;
    return `${pageHeading("DEINE VERLAUF", "Kalender", "Ein ruhiger Blick zurück auf die Tage, an denen du dran geblieben bist.")}
      <section class="card calendar-card">
        <div class="calendar-header"><h2>${monthName}</h2><div class="calendar-controls"><button data-action="calendar-prev" aria-label="Vorheriger Monat">‹</button><button data-action="calendar-today" aria-label="Heute – zum aktuellen Monat">Heute</button><button data-action="calendar-next" aria-label="Nächster Monat">›</button></div></div>
        <div class="calendar-grid">${WEEKDAYS.map(day => `<div class="calendar-weekday">${day.slice(0, 2)}</div>`).join("")}${dayCells}</div>
        <div class="calendar-legend"><span class="legend-item"><i class="legend-dot"></i>Erledigt</span><span class="legend-item"><i class="legend-dot missed"></i>Geplant, nicht erledigt</span></div>
        <div class="day-detail"><h3>${dateLabel(selectedDate, { weekday: "long", month: "long", day: "numeric" })}</h3>${details}</div>
      </section>`;
  }

  function renderStatistics() {
    const overall = overallCompletion();
    const stats = state.habits.map(habit => ({ habit, ...getStatsForHabit(habit) }));
    const maxCurrent = stats.reduce((max, entry) => Math.max(max, entry.current), 0);
    const maxBest = stats.reduce((max, entry) => Math.max(max, entry.best), 0);
    return `${pageHeading("DEIN FORTSCHRITT", "Statistiken", "Einfach Zahlen, stetiger Fortschritt.")}
      <div class="card-grid">
        <article class="card stat-card"><h2 class="stat-label">Gesamter Erledigungsgrad</h2><h2 class="stat-value">${overall.rate}%</h2><p class="stat-note">${overall.completed} von ${overall.scheduled} geplanten Erledigungen</p></article>
        <article class="card stat-card"><h2 class="stat-label">Aktuelle Serie</h2><h2 class="stat-value">${maxCurrent} <span aria-hidden="true" style="font-size:14px">🔥</span></h2><p class="stat-note">Längste aktive Gewohnheitsserie</p></article>
        <article class="card stat-card"><h2 class="stat-label">Beste Serie</h2><h2 class="stat-value">${maxBest} <span aria-hidden="true" style="font-size:14px">🔥</span></h2><p class="stat-note">Deine persönliche Bestleistung</p></article>
      </div>
      <section class="card" style="margin-top:17px"><div class="card-heading"><h2>Serien nach Gewohnheit</h2></div>
        ${stats.length ? `<div class="stats-habit-list">${stats.map(({ habit, current, best }) => `<div class="stats-habit"><div class="stats-habit-title"><span class="habit-emoji">${CATEGORY_ICONS[habit.category]}</span><strong>${escapeHTML(habit.name)}</strong></div><div class="stats-habit-value"><strong>${current}</strong> aktuell</div><div class="stats-habit-value"><strong>${best}</strong> beste</div></div>`).join("")}</div>` : `<div class="empty-state">Füge eine Gewohnheit hinzu, um Serien aufzubauen.</div>`}
      </section>`;
  }

  function renderChallenges() {
    const joined = id => state.challenges.find(challenge => challenge.id === id);
    return `${pageHeading("NOCH EIN WENIG MEHR", "Challenges", state.premium ? "Eine fertige Anleitung für deinen Schwung." : "Ein wenig Struktur macht eine neue Routine leichter.")}
      ${!state.premium ? `<section class="card premium-hero"><div><span class="badge">PREMIUM</span><h2 style="margin-top:12px">Mehr Platz zum Wachsen.</h2><p>Schalte geführte Challenges, unbegrenzte Gewohnheiten und beruhigende Designs frei.</p></div><div><div class="premium-price">€4,99 <small>/ Monat</small></div><button class="btn-primary" data-action="premium" style="margin-top:10px">Premium testen</button></div></section>` : `<section class="card premium-hero"><div><span class="badge">PREMIUM AKTIV</span><h2 style="margin-top:12px">Dein nächster kleiner Sieg beginnt hier.</h2><p>Wähle eine Challenge. Wir zählen die Tage, an denen du deine Gewohnheit erledigst.</p></div><button class="btn-secondary" data-action="premium-settings">Premium verwalten</button></section>`}
      <div class="challenge-grid" style="margin-top:17px">${CHALLENGES.map(challenge => {
        const entry = joined(challenge.id);
        const completedDays = entry ? Math.min(challenge.days, Object.keys(state.history).filter(date => date >= entry.startedOn && state.history[date].completed.some(id => {
          const habit = state.habits.find(h => h.id === id);
          return habit && habit.category === challenge.category;
        })).length) : 0;
        const percent = entry ? Math.round(completedDays / challenge.days * 100) : 0;
        return `<article class="card challenge-card"><div class="challenge-icon">${challenge.icon}</div><h3>${challenge.title}</h3><p>${challenge.description}</p><div class="challenge-meta">${challenge.days} Tage · ${challenge.category}</div>${entry ? `<div class="plant-bar" style="margin-bottom:10px"><span style="width:${percent}%"></span></div><button class="btn-secondary" data-action="${percent >= 100 ? "restart-challenge" : "leave-challenge"}" data-id="${challenge.id}">${percent >= 100 ? "Erledigt · Neu starten" : `${completedDays}/${challenge.days} Tage · Verlassen`}</button>` : `<button class="btn-primary" data-action="${state.premium ? "join-challenge" : "premium"}" data-id="${challenge.id}">${state.premium ? "Challenge starten" : "Mit Premium freischalten"}</button>`}</article>`;
      }).join("")}</div>`;
  }

  function renderSettings() {
    const previewMonth = shiftMonth(getMonthKey(today), previewMonths);
    const previewDays = getMonthLength(previewMonth);
    const boundedGrowth = Math.min(previewGrowth, previewDays);
    const previewStages = getPlantStages(previewDays);
    const previewStage = getPlantStageIndex(boundedGrowth, previewDays);
    return `${pageHeading("GESTALTE ES NACH DIR", "Einstellungen", "Einfach Einstellungen für dein TrackGrowing-Erlebnis.")}
      <section class="card plant-preview-card">
        <div class="card-heading"><div><h2>Pflanzenwachstum Vorschau</h2><p class="page-subtitle" style="margin-top:5px">Teste die Meilensteine, ohne deine gespeicherte Pflanze zu ändern.</p></div><span class="badge">VORSCHAU</span></div>
        <div class="plant-preview-content"><div class="plant-illustration">${stageIllustration(previewStage, false, getFlowerPalette(previewMonth))}</div>
          <div class="plant-preview-details"><div class="plant-stage">STUFE ${previewStage + 1} VON 5</div><h3 id="plant-preview-stage">${previewStages[previewStage].name}</h3>
            <label for="plant-preview-days">Erfolgreiche Tage: <strong id="plant-preview-count">${boundedGrowth}</strong> / <span id="plant-preview-limit">${previewDays}</span></label>
            <input id="plant-preview-days" class="plant-preview-slider" type="range" min="0" max="${previewDays}" step="1" value="${boundedGrowth}" aria-describedby="plant-preview-help">
            <div class="plant-bar"><span id="plant-preview-bar" style="width:${Math.round(boundedGrowth / previewDays * 100)}%"></span></div>
            <p class="form-help" id="plant-preview-help">Bewege den Regler, um zu sehen, wie erfolgreiche Tage die Anzeige und die Pflanze verändern.</p>
          </div>
        </div>
      </section>
      <section class="card monthly-preview-card">
        <div class="card-heading"><div><h2>Monatliches Blumenwachstum testen</h2><p class="page-subtitle" style="margin-top:5px">Simuliere einen neuen Monat und beobachte frühere Blumen in deinem Garten.</p></div><span class="badge">VORSCHAU</span></div>
        <label class="monthly-preview-label" for="preview-months">Vergangene Monate: <strong id="preview-month-count">${previewMonths}</strong></label>
        <input id="preview-months" class="plant-preview-slider" type="range" min="0" max="5" step="1" value="${previewMonths}">
        <div id="monthly-preview-garden">${renderMonthlyPreview()}</div>
      </section>
      <section class="card settings-list">
        <div class="setting-row"><div><h3>Dein Tarif</h3><p>${state.premium ? "Premium ist in dieser lokalen Demo aktiv." : "Kostenloser Tarif · Bis zu 5 Gewohnheiten"}</p></div><button class="btn-secondary" data-action="premium">${state.premium ? "Tarif verwalten" : "Premium entdecken"}</button></div>
        <div class="setting-row"><div><h3>Design</h3><p>${state.premium ? "Wähle eine beruhigende Farbe für deinen Bereich." : "Weitere Designs sind mit Premium verfügbar."}</p></div><div class="theme-options">${["sage", "blue", "rose"].map(theme => `<button class="theme-swatch ${theme} ${state.theme === theme ? "selected" : ""}" data-action="theme" data-theme="${theme}" aria-label="Design ${theme}" aria-pressed="${state.theme === theme}" title="${theme}${theme !== "sage" && !state.premium ? " (Premium)" : ""}"></button>`).join("")}</div></div>
        <div class="setting-row"><div><h3>Demo zurücksetzen</h3><p>Stelle die vier Ausgangsgewohnheiten wieder her, lösche den Verlauf und beginne mit einem neuen Samen.</p></div><button class="danger-btn" data-action="reset-demo">Demo zurücksetzen</button></div>
        <div class="setting-row"><div><h3>Über TrackGrowing</h3><p>Dein Gewohnheitsgarten bleibt nur in diesem Browser. Kein Konto oder persönliches Profil erforderlich.</p></div><span class="badge">LOKALE DEMO</span></div>
      </section>`;
  }

  function renderMonthlyPreview() {
    const currentMonth = shiftMonth(getMonthKey(today), previewMonths);
    const currentDays = getMonthLength(currentMonth);
    previewGrowth = Math.min(previewGrowth, currentDays);
    const currentStages = getPlantStages(currentDays);
    const currentStage = getPlantStageIndex(previewGrowth, currentDays);
    const oldFlowers = Array.from({ length: previewMonths }, (_, index) => {
      const month = shiftMonth(getMonthKey(today), index);
      const days = getMonthLength(month);
      const stages = getPlantStages(days);
      return `<article class="past-flower"><div class="past-flower-art">${stageIllustration(4, false, getFlowerPalette(month))}</div><div><h3>${escapeHTML(getMonthLabel(month))}</h3><p>${stages[4].name} · ${days}/${days} erfolgreiche Tage</p></div></article>`;
    }).join("");
    return `<div class="monthly-preview-current"><div class="plant-illustration">${stageIllustration(currentStage, false, getFlowerPalette(currentMonth))}</div><div class="plant-preview-details"><div class="plant-stage">AKTUELL · ${escapeHTML(getMonthLabel(currentMonth))}</div><h3>${currentStages[currentStage].name}</h3><p class="monthly-preview-caption">${previewGrowth} / ${currentDays} erfolgreiche Tage diesen Monat. Jeder neue Monat beginnt mit einem frischen Samen.</p><div class="plant-bar"><span style="width:${Math.round(previewGrowth / currentDays * 100)}%"></span></div></div></div>
      ${oldFlowers ? `<div class="flower-garden-grid monthly-preview-history">${oldFlowers}</div>` : `<p class="form-help">Bewege „Vergangene Monate“ vorwärts, um frühere Blumen im Garten zu sehen.</p>`}
      <p class="form-help">Nur Vorschau: Frühere Monate werden als vollständig entwickelt angezeigt. Jede Blume verwendet die tatsächliche Anzahl der Tage ihres Kalendermonats. Der gespeicherte Fortschritt bleibt unverändert.</p>`;
  }

  function updateMonthlyPreview() {
    const count = document.getElementById("preview-month-count");
    const garden = document.getElementById("monthly-preview-garden");
    const slider = document.getElementById("plant-preview-days");
    if (count) count.textContent = String(previewMonths);
    if (slider) {
      slider.max = String(getMonthLength(shiftMonth(getMonthKey(today), previewMonths)));
      slider.value = String(Math.min(previewGrowth, Number(slider.max)));
    }
    updatePlantGrowthPreview();
    if (garden) garden.innerHTML = renderMonthlyPreview();
  }

  function updatePlantGrowthPreview() {
    const month = shiftMonth(getMonthKey(today), previewMonths);
    const days = getMonthLength(month);
    previewGrowth = Math.min(previewGrowth, days);
    const stageIndex = getPlantStageIndex(previewGrowth, days);
    const stages = getPlantStages(days);
    const illustration = document.querySelector(".plant-preview-card .plant-illustration");
    const stage = document.getElementById("plant-preview-stage");
    const count = document.getElementById("plant-preview-count");
    const limit = document.getElementById("plant-preview-limit");
    const bar = document.getElementById("plant-preview-bar");
    const label = document.querySelector(".plant-preview-card .plant-stage");
    const slider = document.getElementById("plant-preview-days");
    if (illustration) illustration.innerHTML = stageIllustration(stageIndex, false, getFlowerPalette(month));
    if (stage) stage.textContent = stages[stageIndex].name;
    if (count) count.textContent = String(previewGrowth);
    if (limit) limit.textContent = String(days);
    if (bar) bar.style.width = `${Math.round(previewGrowth / days * 100)}%`;
    if (label) label.textContent = `STUFE ${stageIndex + 1} VON 5`;
    if (slider) {
      slider.max = String(days);
      slider.value = String(previewGrowth);
    }
  }

  function renderContact() {
    return `${pageHeading("WIR HELFEN GERNE", "Kontakt", "Fragen, Ideen oder Feedback? Schreib uns eine Nachricht.")}
      <div class="contact-layout">
        <section class="card contact-card">
          <div class="card-heading"><h2>Kontakt aufnehmen</h2></div>
          <p class="contact-intro">Wir freuen uns über deine Meinung zu TrackGrowing.</p>
          <a class="contact-email" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>
          <p class="form-help">Oder schreibe unten eine Nachricht. Sie öffnet sich in deinem Standard-Mailprogramm.</p>
        </section>
        <section class="card contact-card">
          <div class="card-heading"><h2>E-Mail vorbereiten</h2></div>
          <form id="contact-form" novalidate>
            <p class="required-text">Mit <strong>Pflichtfeld</strong> gekennzeichnete Felder müssen ausgefüllt werden.</p>
            <div class="form-group"><label for="contact-name">Dein Name <span class="optional-label">(optional)</span></label><input id="contact-name" name="name" class="form-control" maxlength="80" autocomplete="name" placeholder="Wie sollen wir dich ansprechen?"></div>
            <div class="form-group"><label for="contact-subject">Betreff <strong>(Pflichtfeld)</strong></label><input id="contact-subject" name="subject" class="form-control" maxlength="120" required aria-describedby="contact-error" placeholder="Worum geht es?"></div>
            <div class="form-group"><label for="contact-message">Nachricht <strong>(Pflichtfeld)</strong></label><textarea id="contact-message" name="message" class="form-control contact-message" maxlength="3000" required aria-describedby="contact-error" placeholder="Schreibe deine Nachricht hier..."></textarea></div>
            <p class="form-error" id="contact-error" role="alert" hidden></p>
            <button type="submit" class="btn-primary">Mailprogramm öffnen <span aria-hidden="true">→</span></button>
          </form>
        </section>
      </div>`;
  }

  function render() {
    document.documentElement.classList.remove("theme-blue", "theme-rose");
    if (state.theme !== "sage") document.documentElement.classList.add(`theme-${state.theme}`);
    const root = document.getElementById("view-root");
    const pages = {
      dashboard: renderDashboard,
      habits: renderHabits,
      calendar: renderCalendar,
      statistics: renderStatistics,
      challenges: renderChallenges,
      contact: renderContact,
      settings: renderSettings
    };
    getPlantProgress();
    root.innerHTML = (pages[currentPage] || renderDashboard)();
    document.querySelectorAll(".nav-item[data-page]").forEach(button => button.classList.toggle("active", button.dataset.page === currentPage));
    document.getElementById("top-date").textContent = dateLabel(today, { month: "short", day: "numeric" });
  }

  function setSidebarOpen(open, returnFocus = false) {
    const sidebar = document.querySelector(".sidebar");
    const mobileMenu = document.querySelector(".mobile-menu");
    const isOpen = mobileNavigationQuery.matches && open;
    sidebar.classList.toggle("open", isOpen);
    sidebar.inert = mobileNavigationQuery.matches && !isOpen;
    mobileMenu.setAttribute("aria-expanded", String(isOpen));
    if (returnFocus) mobileMenu.focus();
  }

  function renderAndFocusAction(action, dataKey, dataValue) {
    render();
    const control = [...document.querySelectorAll("[data-action]")].find(element =>
      element.dataset.action === action && element.dataset[dataKey] === dataValue
    );
    control?.focus();
  }

  function openHabitModal(id = "") {
    modalTrigger = document.activeElement;
    const habit = state.habits.find(item => item.id === id);
    const isEditing = Boolean(habit);
    const selectedDays = habit?.days || [1, 2, 3, 4, 5];
    const frequency = habit?.frequency === "daily" ? "daily" : habit?.frequency === "custom" ? "custom" : "weekdays";
    document.getElementById("modal-root").innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
      <div class="modal-head"><div><h2 id="habit-modal-title">${isEditing ? "Gewohnheit bearbeiten" : "Gewohnheit erstellen"}</h2><p>Kleine, wiederholbare Schritte bewirken langfristig viel.</p></div><button class="close-modal" data-action="close-modal" aria-label="Schließen">×</button></div>
      <form id="habit-form" data-id="${isEditing ? escapeHTML(habit.id) : ""}" novalidate>
        <p class="required-text">Mit <strong>Pflichtfeld</strong> gekennzeichnete Felder müssen ausgefüllt werden.</p>
        <div class="form-group"><label for="habit-name">Name der Gewohnheit <strong>(Pflichtfeld)</strong></label><input id="habit-name" name="name" class="form-control" maxlength="60" placeholder="z. B. Morgenspaziergang" required aria-describedby="habit-error" value="${isEditing ? escapeHTML(habit.name) : ""}"></div>
        <div class="form-group"><label for="habit-category">Kategorie</label><select id="habit-category" name="category" class="form-control">${CATEGORIES.map(category => `<option value="${escapeHTML(category)}" ${habit?.category === category ? "selected" : ""}>${escapeHTML(category)}</option>`).join("")}</select></div>
        <div class="form-group"><label for="habit-frequency">Häufigkeit</label><select id="habit-frequency" name="frequency" class="form-control"><option value="daily" ${frequency === "daily" ? "selected" : ""}>Täglich</option><option value="weekdays" ${frequency === "weekdays" ? "selected" : ""}>Ausgewählte Wochentage</option><option value="custom" ${frequency === "custom" ? "selected" : ""}>Eigener Rhythmus</option></select></div>
        <div class="form-group" id="weekday-field" ${frequency !== "weekdays" ? "hidden" : ""}><span class="form-label">Wiederholen an</span><div class="weekday-options">${WEEKDAY_SHORT.map((day, index) => `<label class="weekday-option"><input type="checkbox" name="days" value="${index}" ${selectedDays.includes(index) ? "checked" : ""}><span>${day}</span></label>`).join("")}</div></div>
        <div class="form-group" id="interval-field" ${frequency !== "custom" ? "hidden" : ""}><label for="habit-interval">Wiederholen alle</label><select id="habit-interval" name="interval" class="form-control">${Array.from({ length: 30 }, (_, i) => i + 2).map(days => `<option value="${days}" ${(habit?.interval || 2) === days ? "selected" : ""}>${days} Tage</option>`).join("")}</select><p class="form-help">Der erste Tag ist heute; der Rhythmus beginnt ab dann.</p></div>
        <div class="form-group"><span class="form-label">Ziel</span><p class="form-help">Einfaches Ziel · Markiere die Gewohnheit als erledigt, wenn du fertig bist.</p></div>
        <p class="form-error" id="habit-error" role="alert" hidden></p>
        <div class="modal-actions"><button type="button" class="btn-secondary" data-action="close-modal">Abbrechen</button><button class="btn-primary" type="submit">${isEditing ? "Änderungen speichern" : "Gewohnheit hinzufügen"}</button></div>
      </form>
    </section></div>`;
    document.getElementById("habit-name").focus();
  }

  function openPremiumModal() {
    modalTrigger = document.activeElement;
    const hasPremium = state.premium;
    document.getElementById("modal-root").innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="premium-title">
      <div class="modal-head"><div><span class="badge">${hasPremium ? "DEMOVERSION" : "PREMIUM-VORSCHAU"}</span><h2 id="premium-title" style="margin-top:12px">${hasPremium ? "Premium ist aktiviert" : "Noch ein wenig mehr Platz zum Wachsen."}</h2><p>In dieser lokalen Demo erfolgt keine Zahlung.</p></div><button class="close-modal" data-action="close-modal" aria-label="Schließen">×</button></div>
      <p style="font-size:14px;color:#526157;line-height:1.7">Premium umfasst unbegrenzte Gewohnheiten, fertige Challenges und zusätzliche Designs für <strong>€4,99 pro Monat</strong>.</p>
      <div class="modal-actions"><button class="btn-secondary" data-action="close-modal">Nicht jetzt</button><button class="btn-primary" data-action="toggle-premium">${hasPremium ? "Demo-Premium deaktivieren" : "Demo-Premium aktivieren"}</button></div>
    </section></div>`;
    document.querySelector("#premium-title")?.closest(".modal")?.querySelector(".close-modal")?.focus();
  }

  function closeModal() {
    document.getElementById("modal-root").innerHTML = "";
    if (modalTrigger && document.contains(modalTrigger)) modalTrigger.focus();
    modalTrigger = null;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function toggleCompletion(id) {
    const record = getDayRecord(today);
    if (!record.scheduled.includes(id)) {
      showToast("Diese Gewohnheit ist heute nicht geplant.");
      return;
    }
    if (record.completed.includes(id)) record.completed = record.completed.filter(item => item !== id);
    else record.completed.push(id);
    saveState();
    renderAndFocusAction("toggle-completion", "id", id);
  }

  function saveHabit(form) {
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const category = String(data.get("category") || "");
    const frequency = String(data.get("frequency") || "daily");
    const days = data.getAll("days").map(Number);
    const error = document.getElementById("habit-error");
    const nameInput = document.getElementById("habit-name");
    if (!name) {
      error.textContent = "Gib deiner Gewohnheit einen Namen.";
      error.hidden = false;
      nameInput.setAttribute("aria-invalid", "true");
      nameInput.focus();
      return;
    }
    if (!CATEGORIES.includes(category)) {
      error.textContent = "Wähle eine der verfügbaren Kategorien.";
      error.hidden = false;
      return;
    }
    if (frequency === "weekdays" && days.length === 0) {
      error.textContent = "Wähle mindestens einen Tag für diesen Rhythmus.";
      error.hidden = false;
      return;
    }
    const existing = state.habits.find(habit => habit.id === form.dataset.id);
    if (!existing && !state.premium && state.habits.length >= 5) {
      closeModal();
      openPremiumModal();
      showToast("Der kostenlose Tarif umfasst bis zu 5 Gewohnheiten.");
      return;
    }
    const interval = frequency === "custom" ? Math.max(2, Number(data.get("interval")) || 2) : 2;
    const scheduleChanged = existing && (
      existing.frequency !== frequency ||
      (frequency === "custom" && existing.interval !== interval)
    );
    const habit = {
      id: existing?.id || newId(),
      name,
      category,
      frequency: ["daily", "weekdays", "custom"].includes(frequency) ? frequency : "daily",
      days: frequency === "daily" ? [0, 1, 2, 3, 4, 5, 6] : frequency === "weekdays" ? days : [],
      interval,
      createdOn: existing?.createdOn || today,
      scheduleStart: !existing || scheduleChanged ? today : existing.scheduleStart || existing.createdOn
    };
    if (existing) state.habits = state.habits.map(item => item.id === existing.id ? habit : item);
    else state.habits.push(habit);
    closeModal();
    // Newly created or edited schedules apply from today; preserve completed records for habits that remain scheduled.
    const todayRecord = getDayRecord(today);
    const shouldBeScheduled = isScheduled(habit, today);
    todayRecord.scheduled = todayRecord.scheduled.filter(item => item !== habit.id);
    if (shouldBeScheduled) todayRecord.scheduled.push(habit.id);
    else todayRecord.completed = todayRecord.completed.filter(item => item !== habit.id);
    saveState();
    render();
    if (existing) {
      const editButton = [...document.querySelectorAll('[data-action="edit-habit"]')]
        .find(button => button.dataset.id === habit.id);
      const activeFilter = [...document.querySelectorAll(".filter-chip")]
        .find(button => button.dataset.category === categoryFilter);
      (editButton || activeFilter)?.focus();
    }
    showToast(existing ? "Gewohnheit aktualisiert." : "Gewohnheit hinzugefügt.");
  }

  function deleteHabit(id) {
    const habit = state.habits.find(item => item.id === id);
    if (!habit) return;
    if (!window.confirm(`„${habit.name}“ löschen? Frühere Kalendereinträge bleiben erhalten.`)) return;
    state.habits = state.habits.filter(item => item.id !== id);
    saveState();
    render();
    showToast("Gewohnheit gelöscht.");
  }

  function resetDemo() {
    if (!window.confirm("Demo zurücksetzen? Dadurch werden Gewohnheiten, Verlauf und Pflanzenfortschritt gelöscht.")) return;
    state = makeInitialState();
    saveState();
    selectedDate = today;
    calendarMonth = new Date();
    categoryFilter = "Alle";
    currentPage = "dashboard";
    closeModal();
    render();
    showToast("Dein Demo-Garten ist wieder neu.");
  }

  function handleAction(target) {
    const action = target.dataset.action;
    if (!action) return;
    if (action === "backdrop-close" && target.classList.contains("modal-backdrop")) closeModal();
    if (action === "close-modal") closeModal();
    if (action === "add-habit") openHabitModal();
    if (action === "edit-habit") openHabitModal(target.dataset.id);
    if (action === "delete-habit") deleteHabit(target.dataset.id);
    if (action === "toggle-completion") toggleCompletion(target.dataset.id);
    if (action === "filter-category") {
      categoryFilter = target.dataset.category;
      renderAndFocusAction(action, "category", categoryFilter);
    }
    if (action === "select-date") {
      selectedDate = target.dataset.date;
      calendarMonth = parseDate(selectedDate);
      renderAndFocusAction(action, "date", selectedDate);
    }
    if (action === "calendar-prev") {
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
      renderAndFocusAction(action);
    }
    if (action === "calendar-next") {
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
      renderAndFocusAction(action);
    }
    if (action === "calendar-today") {
      calendarMonth = new Date();
      selectedDate = today;
      renderAndFocusAction(action);
    }
    if (action === "premium" || action === "premium-settings") openPremiumModal();
    if (action === "toggle-premium") {
      state.premium = !state.premium;
      if (!state.premium) state.theme = "sage";
      saveState();
      closeModal();
      render();
      showToast(state.premium ? "Demo-Premium aktiviert." : "Zum kostenlosen Tarif zurückgekehrt.");
    }
    if (action === "theme") {
      const theme = target.dataset.theme;
      if (theme !== "sage" && !state.premium) {
        openPremiumModal();
        return;
      }
      state.theme = theme;
      saveState();
      render();
      showToast("Design aktualisiert.");
    }
    if (action === "reset-demo") resetDemo();
    if (action === "join-challenge") {
      if (!state.challenges.some(challenge => challenge.id === target.dataset.id)) state.challenges.push({ id: target.dataset.id, startedOn: today });
      saveState();
      render();
      showToast("Challenge gestartet. Gehen wir einen Tag nach dem anderen.");
    }
    if (action === "leave-challenge") {
      const challenge = CHALLENGES.find(item => item.id === target.dataset.id);
      if (window.confirm(`„${challenge?.title || "Diese Challenge"}“ verlassen? Der Fortschritt wird gelöscht.`)) {
        state.challenges = state.challenges.filter(item => item.id !== target.dataset.id);
        saveState();
        render();
        showToast("Challenge verlassen.");
      }
    }
    if (action === "restart-challenge") {
      const challenge = CHALLENGES.find(item => item.id === target.dataset.id);
      if (window.confirm(`„${challenge?.title || "Diese Challenge"}“ wieder ab dem ersten Tag starten?`)) {
        state.challenges = state.challenges.map(item => item.id === target.dataset.id ? { ...item, startedOn: today } : item);
        saveState();
        render();
        showToast("Challenge neu gestartet.");
      }
    }
  }

  document.addEventListener("click", event => {
    const target = event.target.closest("[data-action], [data-page]");
    if (!target) return;
    if (target.dataset.action === "backdrop-close" && event.target !== target) return;
    if (target.dataset.page) {
      currentPage = target.dataset.page;
      window.history.replaceState(null, "", `#${target.dataset.page}`);
      setSidebarOpen(false);
      render();
      document.querySelector("#view-root h1")?.focus();
      return;
    }
    handleAction(target);
  });

  document.addEventListener("submit", event => {
    if (event.target.id === "habit-form") {
      event.preventDefault();
      saveHabit(event.target);
      return;
    }
    if (event.target.id === "contact-form") {
      event.preventDefault();
      const formData = new FormData(event.target);
      const name = String(formData.get("name") || "").trim();
      const subject = String(formData.get("subject") || "").trim();
      const message = String(formData.get("message") || "").trim();
      const error = document.getElementById("contact-error");
      const subjectInput = document.getElementById("contact-subject");
      const messageInput = document.getElementById("contact-message");
      subjectInput.removeAttribute("aria-invalid");
      messageInput.removeAttribute("aria-invalid");
      if (!subject || !message) {
        if (!subject) subjectInput.setAttribute("aria-invalid", "true");
        if (!message) messageInput.setAttribute("aria-invalid", "true");
        error.textContent = !subject && !message
          ? "Gib einen Betreff und eine Nachricht ein, bevor du das Mailprogramm öffnest."
          : !subject
            ? "Gib einen Betreff ein, bevor du das Mailprogramm öffnest."
            : "Gib eine Nachricht ein, bevor du das Mailprogramm öffnest.";
        error.hidden = false;
        (!subject ? subjectInput : messageInput).focus();
        return;
      }
      const body = `${message}${name ? `\n\nVon: ${name}` : ""}`;
      const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
    }
  });

  document.addEventListener("change", event => {
    if (event.target.id === "habit-frequency") {
      document.getElementById("weekday-field").hidden = event.target.value !== "weekdays";
      document.getElementById("interval-field").hidden = event.target.value !== "custom";
    }
  });

  document.addEventListener("input", event => {
    if (event.target.id === "preview-months") {
      previewMonths = Number(event.target.value);
      updateMonthlyPreview();
      return;
    }
    if (event.target.id === "plant-preview-days") {
      previewGrowth = Number(event.target.value);
      updatePlantGrowthPreview();
      updateMonthlyPreview();
    }
  });

  document.querySelector(".mobile-menu").addEventListener("click", () => {
    const sidebar = document.querySelector(".sidebar");
    const opened = !sidebar.classList.contains("open");
    setSidebarOpen(opened);
    if (opened) sidebar.querySelector(".brand")?.focus();
  });

  mobileNavigationQuery.addEventListener("change", event => {
    const sidebar = document.querySelector(".sidebar");
    const mobileBrand = document.querySelector(".mobile-brand");
    const mobileMenu = document.querySelector(".mobile-menu");
    const activeElement = document.activeElement;
    const focusWasInSidebar = sidebar.contains(activeElement);
    const focusWasInMobileControls = activeElement === mobileBrand || activeElement === mobileMenu;
    setSidebarOpen(false, event.matches && focusWasInSidebar);
    if (!event.matches && focusWasInMobileControls) sidebar.querySelector(".brand")?.focus();
  });

  const initialPage = window.location.hash.slice(1);
  if (["dashboard", "habits", "calendar", "statistics", "challenges", "contact", "settings"].includes(initialPage)) {
    currentPage = initialPage;
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (document.querySelector("#modal-root .modal")) closeModal();
      else {
        const sidebar = document.querySelector(".sidebar");
        if (sidebar.classList.contains("open")) {
          setSidebarOpen(false, true);
        }
      }
    }
    if (event.key === "Tab" && document.querySelector("#modal-root .modal")) {
      const modal = document.querySelector("#modal-root .modal");
      const focusable = [...modal.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]")].filter(el => !el.hidden);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  ensureHistoryThroughToday();
  setSidebarOpen(false);
  render();
})();
