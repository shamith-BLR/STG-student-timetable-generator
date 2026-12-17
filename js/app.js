/* STG – Student Timetable Generator
   Plain JavaScript, no dependencies. Data is stored in the browser (localStorage). */
(() => {
  "use strict";

  /* ───────── Helpers ───────── */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  // Muted earthy tones, ordered so neighbouring subjects look clearly different.
  const SUBJECT_COLORS = ["#7a4a2e", "#4f6a8f", "#4f7a5a", "#b0793a", "#7b5a8f", "#3f7a7a", "#a64f5f", "#8a8a3c", "#75706a", "#c0653f", "#3f5d4a", "#a08a2c"];
  const STORE_KEY = "stg:v2";
  const CUR = window.STG_CURRICULUM;

  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const fmtTime = (min) => {
    const h24 = Math.floor(min / 60) % 24, m = min % 60;
    const h = h24 % 12 || 12;
    return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
  };
  const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const daysUntil = (iso) => {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((new Date(iso + "T00:00:00") - t) / 86400000);
  };
  const countdown = (iso) => {
    const d = daysUntil(iso);
    if (d < 0) return "Exam has passed";
    if (d === 0) return "Today";
    if (d === 1) return "Tomorrow";
    return `In ${d} days`;
  };

  /* ───────── State ───────── */
  const defaults = () => ({ profile: null, subjects: [], timetable: null });
  let state = (() => {
    try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(STORE_KEY)) || {}); }
    catch { return defaults(); }
  })();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } };

  let editing = false;
  let currentTab = "subjects";

  const yearLabel = (y) => CUR.years[y - 1];
  const branchName = (code) => (CUR.branches.find((b) => b.code === code) || {}).name || code;

  // First palette colour not already used, so every subject looks different.
  function nextColor() {
    const used = new Set(state.subjects.map((s) => s.color));
    return SUBJECT_COLORS.find((c) => !used.has(c)) || SUBJECT_COLORS[state.subjects.length % SUBJECT_COLORS.length];
  }

  // Built-in subjects for the student's branch and year.
  const suggestedFor = (p) => (p && CUR.subjects[p.branch] && CUR.subjects[p.branch][p.year]) || [];

  function addSuggested(p) {
    const have = new Set(state.subjects.map((s) => s.name.toLowerCase()));
    let added = 0;
    suggestedFor(p).forEach((name) => {
      if (have.has(name.toLowerCase())) return;
      state.subjects.push({ id: uid(), name, teacher: "", exam: "", color: nextColor(), builtin: true });
      added++;
    });
    return added;
  }

  /* ───────── Custom drop-downs (themed replacement for native <select>) ─────────
     The real <select> stays in the DOM (hidden) so the rest of the code can keep
     reading and setting `.value`; the custom UI mirrors it. */
  const dropdowns = [];
  function enhanceSelect(sel, opts = {}) {
    const wrap = document.createElement("div");
    wrap.className = "dd" + (opts.wide ? " dd-wide" : "");
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add("dd-native");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dd-trigger";
    btn.setAttribute("role", "combobox");
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", `${sel.id}-list`);
    const lab = sel.getAttribute("aria-label") || (sel.labels && sel.labels[0] && sel.labels[0].textContent);
    if (lab) btn.setAttribute("aria-label", lab);
    btn.innerHTML = '<span class="dd-value"></span><span class="dd-chev" aria-hidden="true"></span>';
    const valueEl = btn.firstChild;

    const list = document.createElement("ul");
    list.className = "dd-list";
    list.id = `${sel.id}-list`;
    list.setAttribute("role", "listbox");
    list.hidden = true;
    wrap.append(btn, list);

    const options = [...sel.options].filter((o) => !o.disabled);
    list.innerHTML = options.map((o, i) => {
      const [a, b] = o.text.split(" – ");
      return `<li role="option" id="${sel.id}-o${i}" data-i="${i}">${b ? `<b>${esc(a)}</b><small>${esc(b)}</small>` : esc(o.text)}</li>`;
    }).join("");
    const items = [...list.children];

    let isOpen = false, active = -1, typed = "", typedTimer;

    function sync() {
      const cur = sel.selectedOptions[0];
      valueEl.textContent = cur ? cur.text : "";
      btn.classList.toggle("placeholder", !sel.value);
      items.forEach((li, i) => li.setAttribute("aria-selected", String(options[i].value === sel.value)));
    }
    function setActive(i, scroll = true) {
      active = Math.max(0, Math.min(items.length - 1, i));
      items.forEach((li, k) => li.classList.toggle("active", k === active));
      btn.setAttribute("aria-activedescendant", items[active].id);
      if (scroll && items[active].scrollIntoView) items[active].scrollIntoView({ block: "nearest" });
    }
    function openList() {
      if (isOpen) return;
      dropdowns.forEach((d) => d.close());
      const r = btn.getBoundingClientRect();
      const below = window.innerHeight - r.bottom;
      wrap.classList.toggle("up", below < 300 && r.top > below);
      isOpen = true; list.hidden = false;
      wrap.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
      const sIdx = options.findIndex((o) => o.value === sel.value);
      setActive(sIdx >= 0 ? sIdx : 0);
    }
    function closeList() {
      if (!isOpen) return;
      isOpen = false; list.hidden = true;
      wrap.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
      btn.removeAttribute("aria-activedescendant");
    }
    function choose(i) {
      sel.value = options[i].value;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      sync(); closeList(); btn.focus();
    }

    btn.addEventListener("click", () => (isOpen ? closeList() : openList()));
    btn.addEventListener("keydown", (e) => {
      const k = e.key;
      if (!isOpen) {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(k)) { e.preventDefault(); openList(); }
        return;
      }
      if (k === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (k === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (k === "Home") { e.preventDefault(); setActive(0); }
      else if (k === "End") { e.preventDefault(); setActive(items.length - 1); }
      else if (k === "Enter" || k === " ") { e.preventDefault(); choose(active); }
      else if (k === "Escape") { e.preventDefault(); closeList(); }
      else if (k === "Tab") closeList();
      else if (k.length === 1) {
        typed += k.toLowerCase(); clearTimeout(typedTimer); typedTimer = setTimeout(() => (typed = ""), 600);
        const hit = options.findIndex((o) => o.text.toLowerCase().startsWith(typed));
        if (hit >= 0) setActive(hit);
      }
    });
    list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on the trigger
    list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) choose(+li.dataset.i); });
    list.addEventListener("mousemove", (e) => { const li = e.target.closest("li"); if (li && +li.dataset.i !== active) setActive(+li.dataset.i, false); });
    document.addEventListener("pointerdown", (e) => { if (isOpen && !wrap.contains(e.target)) closeList(); });
    sel.addEventListener("focus", () => btn.focus()); // label clicks and error focus land on the visible control

    const api = { sync, close: closeList };
    dropdowns.push(api);
    sync();
    return api;
  }
  const refreshDropdowns = () => dropdowns.forEach((d) => d.sync());

  /* ───────── 12-hour time pickers ───────── */
  function mountTimePicker(id) {
    const hours = Array.from({ length: 12 }, (_, i) => i + 1);
    const mins = Array.from({ length: 12 }, (_, i) => i * 5);
    $("#" + id).innerHTML =
      `<select aria-label="Hour" data-p="h">${hours.map((h) => `<option value="${h}">${h}</option>`).join("")}</select>` +
      `<select aria-label="Minutes" data-p="m">${mins.map((m) => `<option value="${m}">${String(m).padStart(2, "0")}</option>`).join("")}</select>` +
      `<select aria-label="AM or PM" data-p="a"><option>AM</option><option>PM</option></select>`;
  }
  function setTimePicker(id, hhmm) {
    const [h24, m] = hhmm.split(":").map(Number);
    const box = $("#" + id);
    $('[data-p="h"]', box).value = h24 % 12 || 12;
    $('[data-p="m"]', box).value = m - (m % 5);
    $('[data-p="a"]', box).value = h24 < 12 ? "AM" : "PM";
  }
  function getTimePicker(id) {
    const box = $("#" + id);
    const h = +$('[data-p="h"]', box).value % 12, m = +$('[data-p="m"]', box).value;
    const pm = $('[data-p="a"]', box).value === "PM";
    return `${String(h + (pm ? 12 : 0)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  /* ───────── Toast ───────── */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ───────── Login / profile ───────── */
  const loginForm = $("#login-form");

  function buildDayPicker(selected) {
    $("#day-picker").innerHTML = DAYS.map((d, i) =>
      `<input type="checkbox" id="d-${i}" value="${i}" ${selected.includes(i) ? "checked" : ""}><label for="d-${i}" title="${DAYS_LONG[i]}">${d}</label>`
    ).join("");
  }

  function paintSlider(input) {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }

  function bindSliders() {
    const study = $("#f-study"), brk = $("#f-break");
    const upd = () => {
      $("#o-study").textContent = `${study.value} min`;
      $("#o-break").textContent = `${brk.value} min`;
      paintSlider(study); paintSlider(brk);
    };
    study.addEventListener("input", upd);
    brk.addEventListener("input", upd);
    upd();
  }

  function buildSelects() {
    $("#f-branch").insertAdjacentHTML("beforeend", CUR.branches.map((b) => `<option value="${b.code}">${b.code} – ${b.name}</option>`).join(""));
    $("#f-year").insertAdjacentHTML("beforeend", CUR.years.map((y, i) => `<option value="${i + 1}">${y}</option>`).join(""));
    mountTimePicker("tp-start"); mountTimePicker("tp-end");
    $$("#login-form select").forEach((sel) => enhanceSelect(sel, { wide: sel.id === "f-branch" }));
  }

  function fillLogin() {
    const p = state.profile;
    buildDayPicker(p ? p.days : [0, 1, 2, 3, 4, 5]);
    if (p) {
      loginForm.elements.name.value = p.name;
      loginForm.elements.branch.value = p.branch;
      loginForm.elements.year.value = p.year;
      loginForm.elements.institution.value = p.institution;
      loginForm.elements.studyMin.value = p.studyMin;
      loginForm.elements.breakMin.value = p.breakMin;
    }
    setTimePicker("tp-start", p ? p.start : "16:00");
    setTimePicker("tp-end", p ? p.end : "20:00");
    $("#login-submit").textContent = p ? "Save changes" : "Continue";
    $("#login-cancel").hidden = !p;
    $("#login-reset").hidden = !p;
    $("#login-error").hidden = true;
    refreshDropdowns();
    $("#o-study").textContent = `${loginForm.elements.studyMin.value} min`;
    $("#o-break").textContent = `${loginForm.elements.breakMin.value} min`;
    paintSlider($("#f-study")); paintSlider($("#f-break"));
  }

  function showLogin() {
    $("#view-main").hidden = true;
    $("#view-login").hidden = false;
    fillLogin();
    window.scrollTo(0, 0);
  }

  function showError(msg, field) {
    const el = $("#login-error");
    el.textContent = msg; el.hidden = false;
    if (field) { field.classList.add("invalid"); field.focus(); }
  }

  loginForm.addEventListener("input", (e) => e.target.classList.remove("invalid"));
  loginForm.addEventListener("change", (e) => e.target.classList.remove("invalid"));

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = loginForm.elements;
    const name = f.name.value.trim(), institution = f.institution.value.trim();
    if (!name) return showError("Enter your name to continue.", f.name);
    if (!f.branch.value) return showError("Choose your branch.", f.branch);
    if (!f.year.value) return showError("Choose your year.", f.year);
    if (!institution) return showError("Enter your college name.", f.institution);

    const days = $$("#day-picker input:checked").map((i) => +i.value);
    if (!days.length) return showError("Choose at least one study day.");

    const studyMin = +f.studyMin.value, breakMin = +f.breakMin.value;
    const start = getTimePicker("tp-start"), end = getTimePicker("tp-end");
    if (toMin(end) < toMin(start) + studyMin) return showError("Your study day is shorter than one session. Move the end time later, or shorten the session.", $("#tp-end select"));

    const profile = { name, branch: f.branch.value, year: +f.year.value, institution, start, end, studyMin, breakMin, days };

    // If the schedule shape changed, the old timetable no longer fits.
    const shape = (p) => p && JSON.stringify([p.start, p.end, p.studyMin, p.breakMin, p.days]);
    if (shape(state.profile) !== shape(profile)) { state.timetable = null; editing = false; }

    // New branch or year: swap the built-in subjects, keep any the student added themselves.
    const old = state.profile;
    const curChanged = !old || old.branch !== profile.branch || old.year !== profile.year;
    if (curChanged) {
      state.subjects = state.subjects.filter((s) => !s.builtin);
      state.timetable = null; editing = false;
    }
    state.profile = profile;
    const added = curChanged ? addSuggested(profile) : 0;
    save();
    showMain();
    toast(added ? `${added} ${profile.branch} subjects loaded` : "Profile saved");
  });

  $("#login-cancel").addEventListener("click", showMain);
  $("#login-reset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!b.dataset.sure) {
      b.dataset.sure = "1"; b.textContent = "Tap again to erase everything";
      setTimeout(() => { delete b.dataset.sure; b.textContent = "Erase all data"; }, 3000);
      return;
    }
    delete b.dataset.sure; b.textContent = "Erase all data";
    state = defaults(); editing = false; save();
    loginForm.reset(); showLogin();
  });

  /* ───────── Main shell ───────── */
  function showMain() {
    if (!state.profile) return showLogin();
    $("#view-login").hidden = true;
    $("#view-main").hidden = false;
    const p = state.profile;
    $("#who-name").textContent = p.name;
    $("#who-meta").textContent = `${p.branch}, ${yearLabel(p.year)}, ${p.institution}`;
    $("#suggest-text").innerHTML = `Suggested subjects for <strong>${esc(branchName(p.branch))}, ${yearLabel(p.year)}</strong> are ready. Tap a card to flip it, then edit to add your teacher and exam date.`;
    renderCards();
    renderTimetable();
    switchTab(currentTab, true);
  }

  $("#btn-profile").addEventListener("click", showLogin);

  function moveInk() {
    const sel = $(`.tab[aria-selected="true"]`);
    const ink = $(".tab-ink");
    if (!sel || !sel.offsetWidth) return;
    ink.style.width = sel.offsetWidth + "px";
    ink.style.transform = `translateX(${sel.offsetLeft}px)`;
  }

  function switchTab(tab, instant) {
    currentTab = tab;
    $$(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === tab)));
    $("#tab-subjects").hidden = tab !== "subjects";
    $("#tab-timetable").hidden = tab !== "timetable";
    if (instant) { const ink = $(".tab-ink"); ink.style.transition = "none"; moveInk(); ink.offsetWidth; ink.style.transition = ""; }
    else moveInk();
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  window.addEventListener("resize", moveInk);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);

  /* ───────── Subjects & flash cards ───────── */
  $("#subject-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const nameEl = $("#s-name");
    const name = nameEl.value.trim();
    if (!name) { nameEl.classList.add("invalid"); nameEl.focus(); return; }
    if (state.subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      toast(`${name} is already on your list`); nameEl.focus(); return;
    }
    state.subjects.push({
      id: uid(), name,
      teacher: $("#s-teacher").value.trim(),
      exam: $("#s-exam").value || "",
      color: nextColor(),
    });
    save();
    e.target.reset();
    nameEl.focus();
    renderCards();
    renderTimetable();
  });
  $("#s-name").addEventListener("input", (e) => e.target.classList.remove("invalid"));

  function slotCounts() {
    const counts = {};
    const t = state.timetable;
    if (t) Object.values(t.cells).forEach((id) => { if (id) counts[id] = (counts[id] || 0) + 1; });
    return counts;
  }

  function renderCards() {
    const counts = slotCounts();
    const have = new Set(state.subjects.map((s) => s.name.toLowerCase()));
    $("#btn-restore").hidden = suggestedFor(state.profile).every((n) => have.has(n.toLowerCase()));
    $("#cards").innerHTML = state.subjects.map((s, i) => `
      <article class="card" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(s.name)} – flip card" data-id="${s.id}" style="--accent:${s.color}; animation-delay:${Math.min(i, 8) * 50}ms">
        <div class="card-tilt"><div class="card-inner">
          <div class="face front">
            <h3>${esc(s.name)}</h3>
            <div>
              ${counts[s.id] ? `<p class="count">${counts[s.id]} ${counts[s.id] === 1 ? "session" : "sessions"} a week</p>` : ""}
              <p class="hint">Tap to flip</p>
            </div>
          </div>
          <div class="face back">
            <dl>
              <div><dt>Teacher</dt><dd>${s.teacher ? esc(s.teacher) : '<span class="none">Not added</span>'}</dd></div>
              <div><dt>Exam</dt><dd>${s.exam ? `${fmtDate(s.exam)}<br><small class="none">${countdown(s.exam)}</small>` : '<span class="none">No date set</span>'}</dd></div>
            </dl>
            <div class="back-actions">
              <button type="button" class="edit" data-edit>Edit details</button>
              <button type="button" class="remove" data-remove>Remove</button>
            </div>
          </div>
        </div></div>
      </article>`).join("");
  }

  const cards = $("#cards");

  function flip(card) {
    const on = card.classList.toggle("flipped");
    card.setAttribute("aria-pressed", String(on));
    card.classList.remove("tracking");
    card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
  }

  cards.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    if (e.target.closest("[data-edit]")) { e.stopPropagation(); openEdit(card.dataset.id); return; }
    const rm = e.target.closest("[data-remove]");
    if (rm) {
      e.stopPropagation();
      if (!rm.classList.contains("confirm")) {
        rm.classList.add("confirm"); rm.textContent = "Tap again";
        setTimeout(() => { if (rm.isConnected) { rm.classList.remove("confirm"); rm.textContent = "Remove"; } }, 2500);
        return;
      }
      removeSubject(card.dataset.id, card);
      return;
    }
    flip(card);
  });

  cards.addEventListener("keydown", (e) => {
    const card = e.target.closest(".card");
    if (card && e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); flip(card); }
  });

  // Touch / mouse feedback: card dips under a finger, and tilts toward the pointer on desktop.
  cards.addEventListener("pointerdown", (e) => { const c = e.target.closest(".card"); if (c && !e.target.closest("[data-remove],[data-edit]")) c.classList.add("pressed"); });
  const unpress = () => $$(".card.pressed", cards).forEach((c) => c.classList.remove("pressed"));
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => cards.addEventListener(ev, unpress, true));
  cards.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest(".card");
    if (!c || c.classList.contains("flipped")) return;
    const r = c.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    c.classList.add("tracking");
    c.style.setProperty("--ry", (px * 10).toFixed(2) + "deg");
    c.style.setProperty("--rx", (-py * 10).toFixed(2) + "deg");
  });
  cards.addEventListener("pointerout", (e) => {
    const c = e.target.closest(".card");
    if (c && !c.contains(e.relatedTarget)) { c.classList.remove("tracking"); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); }
  });

  /* Edit dialog */
  const dlg = $("#edit-dialog");
  let editId = null;
  function openEdit(id) {
    const s = state.subjects.find((x) => x.id === id);
    if (!s) return;
    editId = id;
    $("#e-name").value = s.name; $("#e-teacher").value = s.teacher || ""; $("#e-exam").value = s.exam || "";
    $("#e-name").classList.remove("invalid");
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    $("#e-teacher").focus();
  }
  const closeEdit = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); editId = null; };
  $("#e-cancel").addEventListener("click", closeEdit);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeEdit(); });
  $("#edit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const s = state.subjects.find((x) => x.id === editId);
    const name = $("#e-name").value.trim();
    if (!s) return closeEdit();
    if (!name) { $("#e-name").classList.add("invalid"); $("#e-name").focus(); return; }
    if (state.subjects.some((x) => x.id !== s.id && x.name.toLowerCase() === name.toLowerCase())) { toast(`${name} is already on your list`); return; }
    s.name = name; s.teacher = $("#e-teacher").value.trim(); s.exam = $("#e-exam").value || "";
    save(); closeEdit(); renderCards(); renderTimetable();
    toast("Subject updated");
  });

  $("#btn-restore").addEventListener("click", () => {
    const n = addSuggested(state.profile);
    save(); renderCards(); renderTimetable();
    toast(n ? `${n} ${n === 1 ? "subject" : "subjects"} restored. Regenerate to include ${n === 1 ? "it" : "them"}` : "Nothing to restore");
  });

  function removeSubject(id, card) {
    card.classList.add("removing");
    setTimeout(() => {
      state.subjects = state.subjects.filter((s) => s.id !== id);
      if (state.timetable) Object.keys(state.timetable.cells).forEach((k) => { if (state.timetable.cells[k] === id) state.timetable.cells[k] = null; });
      save(); renderCards(); renderTimetable();
    }, 380);
  }

  /* ───────── Timetable generation ───────── */
  function buildSlots(p) {
    const slots = [];
    const end = toMin(p.end);
    let t = toMin(p.start);
    while (t + p.studyMin <= end) {
      slots.push({ type: "study", start: t, end: t + p.studyMin });
      t += p.studyMin;
      if (t + p.breakMin + p.studyMin <= end) { slots.push({ type: "break", start: t, end: t + p.breakMin }); t += p.breakMin; }
      else break;
    }
    return slots;
  }

  // Subjects with nearer exams receive more sessions.
  function weightOf(s) {
    if (!s.exam) return 2;
    const d = daysUntil(s.exam);
    if (d < 0) return .25;
    return 1 + 5 / (1 + d / 10);
  }

  function generate() {
    const p = state.profile, subs = state.subjects;
    const slots = buildSlots(p);
    const days = [...p.days].sort((a, b) => a - b);
    const studyIdx = slots.map((s, i) => (s.type === "study" ? i : -1)).filter((i) => i >= 0);
    const total = studyIdx.length * days.length;

    // Quotas by largest remainder
    const weights = subs.map(weightOf), wSum = weights.reduce((a, b) => a + b, 0);
    const raw = weights.map((w) => (w / wSum) * total);
    const quota = raw.map(Math.floor);
    let left = total - quota.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { quota[i]++; left--; } });
    const remaining = [...quota];

    const cells = {};
    const usedToday = days.map(() => subs.map(() => 0));
    const prev = days.map(() => -1);

    studyIdx.forEach((si) => {
      days.forEach((d, di) => {
        let best = -1, bestScore = -Infinity;
        subs.forEach((s, i) => {
          if (remaining[i] <= 0) return;
          let score = remaining[i] / Math.max(quota[i], 1) - usedToday[di][i] * 0.45 + Math.random() * 0.12;
          if (i === prev[di] && subs.length > 1) score -= 5;
          if (score > bestScore) { bestScore = score; best = i; }
        });
        if (best < 0) best = (si + di) % subs.length;
        remaining[best]--; usedToday[di][best]++; prev[di] = best;
        cells[`${d}-${si}`] = subs[best].id;
      });
    });

    state.timetable = { days, slots, cells, generatedAt: Date.now() };
    save();
  }

  $("#btn-generate").addEventListener("click", () => {
    if (!state.subjects.length) { toast("Add at least one subject first"); switchTab("subjects"); $("#s-name").focus(); return; }
    editing = false;
    generate();
    renderTimetable(true);
    renderCards();
    toast(state.timetable ? "Timetable generated" : "");
  });

  $("#btn-print").addEventListener("click", () => window.print());

  /* ───────── Timetable rendering ───────── */
  const subjectById = (id) => state.subjects.find((s) => s.id === id);

  function chipHTML(id, key) {
    const s = subjectById(id);
    if (!s) return `<div class="empty-slot" aria-hidden="true">·</div>`;
    return `<div class="chip" style="--chip:${s.color}" ${editing ? `data-drag="cell:${key}"` : ""}>
      <span class="nm">${esc(s.name)}</span>
      ${editing ? `<button type="button" class="x" data-clear="${key}" aria-label="Clear ${esc(s.name)} from this slot">×</button>` : ""}
    </div>`;
  }

  function renderGrid(animate) {
    const t = state.timetable, grid = $("#tt-grid");
    const n = t.days.length;
    grid.style.setProperty("--n", n);
    grid.classList.toggle("editing", editing);
    let html = `<div class="row head" style="--n:${n}"><div></div>${t.days.map((d) => `<div class="dayh" role="columnheader">${DAYS[d]}</div>`).join("")}</div>`;
    t.slots.forEach((s, si) => {
      const time = `<div class="time">${fmtTime(s.start)}<small>${fmtTime(s.end)}</small></div>`;
      const i = animate ? ` style="--n:${n};--i:${si + 1}"` : ` style="--n:${n};animation:none"`;
      if (s.type === "break") {
        html += `<div class="row brk-row"${i}>${time}<div class="brk-cell">Break, ${s.end - s.start} min</div></div>`;
      } else {
        html += `<div class="row"${i} role="row">${time}${t.days.map((d) => {
          const key = `${d}-${si}`;
          return `<div class="slot" role="cell" data-key="${key}" aria-label="${DAYS_LONG[d]} ${fmtTime(s.start)}">${chipHTML(t.cells[key], key)}</div>`;
        }).join("")}</div>`;
      }
    });
    grid.innerHTML = html;
  }

  function renderLegend() {
    const counts = slotCounts();
    $("#legend").innerHTML = state.subjects.map((s) => `
      <div class="chip" style="--chip:${s.color}" ${editing ? `data-drag="subj:${s.id}"` : ""}>
        <span class="nm">${esc(s.name)}</span>
        <small>${counts[s.id] || 0} ${(counts[s.id] || 0) === 1 ? "session" : "sessions"} a week</small>
      </div>`).join("");
  }

  function renderTimetable(animate) {
    const p = state.profile;
    if (!p) return;
    const t = state.timetable;
    const slotCount = buildSlots(p).filter((s) => s.type === "study").length;
    $("#tt-sub").textContent = `${slotCount} study ${slotCount === 1 ? "session" : "sessions"} a day, ${p.studyMin} min each with ${p.breakMin} min breaks. ${fmtTime(toMin(p.start))} to ${fmtTime(toMin(p.end))}.`;

    $("#btn-generate").textContent = t ? "Regenerate" : "Generate timetable";
    $("#btn-generate").classList.toggle("ghost", !!t);
    $("#btn-generate").classList.toggle("primary", !t);
    $("#btn-print").hidden = !t;
    $("#tt-scroll").hidden = !t;
    $("#edit-panel").hidden = !t;
    $("#tt-empty").hidden = !!t;
    if (!t) {
      $("#tt-empty").textContent = state.subjects.length
        ? "Your subjects are ready. Generate a timetable and sessions will be shared out, giving more time to the nearest exams."
        : "Add your subjects first, then come back to generate your timetable.";
      return;
    }
    renderGrid(animate);
    renderLegend();
    syncEditUI();
  }

  function syncEditUI() {
    const panel = $("#edit-panel");
    panel.classList.toggle("editing", editing);
    $("#btn-edit").textContent = editing ? "Done editing" : "Edit timetable";
    $("#btn-edit").classList.toggle("on", editing);
    $("#edit-hint").textContent = editing
      ? "Drag a session onto another slot to swap them, or drag a subject from below onto any slot. Use × to empty a slot."
      : "Open edit mode to rearrange your week.";
  }

  $("#btn-edit").addEventListener("click", () => {
    editing = !editing;
    renderGrid(false);
    renderLegend();
    syncEditUI();
    if (!editing) { save(); renderCards(); toast("Timetable saved"); }
  });

  // Clear a slot
  $("#tt-grid").addEventListener("click", (e) => {
    const x = e.target.closest("[data-clear]");
    if (!x) return;
    state.timetable.cells[x.dataset.clear] = null;
    save(); renderGrid(false); renderLegend();
    const slot = $(`.slot[data-key="${x.dataset.clear}"]`); if (slot) slot.classList.add("settle");
  });

  /* ───────── Drag and drop (pointer events: works with mouse, touch and pen) ───────── */
  let drag = null;

  function onPointerDown(e) {
    if (!editing || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target.closest("[data-clear]")) return;
    const chip = e.target.closest("[data-drag]");
    if (!chip) return;
    const rect = chip.getBoundingClientRect();
    drag = {
      chip, id: e.pointerId, source: chip.dataset.drag,
      sx: e.clientX, sy: e.clientY, ox: e.clientX - rect.left, oy: e.clientY - rect.top,
      w: rect.width, started: false, ghost: null, over: null,
    };
    try { chip.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    chip.addEventListener("pointermove", onPointerMove);
    chip.addEventListener("pointerup", onPointerUp);
    chip.addEventListener("pointercancel", onPointerCancel);
  }

  function startDrag() {
    const d = drag;
    d.started = true;
    const ghost = d.chip.cloneNode(true);
    ghost.removeAttribute("data-drag");
    ghost.classList.add("ghost-chip");
    ghost.style.width = d.w + "px";
    document.body.appendChild(ghost);
    d.ghost = ghost;
    d.chip.classList.add("dragging");
    document.body.classList.add("is-dragging");
  }

  function placeGhost(x, y) {
    const d = drag;
    d.ghost.style.transform = `translate(${x - d.ox}px, ${y - d.oy}px) scale(1.06) rotate(-2deg)`;
  }

  function setOver(slot) {
    if (drag.over === slot) return;
    if (drag.over) drag.over.classList.remove("over");
    drag.over = slot;
    if (slot) slot.classList.add("over");
  }

  function onPointerMove(e) {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.started) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      startDrag();
    }
    e.preventDefault();
    placeGhost(e.clientX, e.clientY);
    const el = document.elementFromPoint(e.clientX, e.clientY);
    setOver(el ? el.closest(".slot[data-key]") : null);

    // Scroll when dragging near the edges of the viewport / grid.
    const m = 70, vh = window.innerHeight;
    d.scrollY = e.clientY < m ? -14 : e.clientY > vh - m ? 14 : 0;
    const sc = $("#tt-scroll"), sr = sc.getBoundingClientRect();
    d.scrollX = e.clientX < sr.left + m ? -14 : e.clientX > sr.right - m ? 14 : 0;
    if (!d.raf) d.raf = requestAnimationFrame(autoScroll);
  }

  function autoScroll() {
    const d = drag;
    if (!d || !d.started) return;
    if (d.scrollY) window.scrollBy(0, d.scrollY);
    if (d.scrollX) $("#tt-scroll").scrollLeft += d.scrollX;
    d.raf = (d.scrollX || d.scrollY) ? requestAnimationFrame(autoScroll) : 0;
  }

  function endDrag(apply) {
    const d = drag;
    if (!d) return;
    d.chip.removeEventListener("pointermove", onPointerMove);
    d.chip.removeEventListener("pointerup", onPointerUp);
    d.chip.removeEventListener("pointercancel", onPointerCancel);
    try { d.chip.releasePointerCapture(d.id); } catch { /* ignore */ }
    if (d.raf) cancelAnimationFrame(d.raf);
    let touched = [];
    if (d.started) {
      const target = d.over;
      if (d.ghost) d.ghost.remove();
      d.chip.classList.remove("dragging");
      if (target) target.classList.remove("over");
      document.body.classList.remove("is-dragging");
      if (apply && target) touched = applyDrop(d.source, target.dataset.key);
    }
    drag = null;
    if (touched.length) {
      save(); renderGrid(false); renderLegend();
      touched.forEach((k) => { const el = $(`.slot[data-key="${k}"]`); if (el) el.classList.add("settle"); });
    }
  }
  const onPointerUp = () => endDrag(true);
  const onPointerCancel = () => endDrag(false);

  function applyDrop(source, targetKey) {
    const cells = state.timetable.cells;
    const [kind, ref] = [source.slice(0, source.indexOf(":")), source.slice(source.indexOf(":") + 1)];
    if (kind === "cell") {
      if (ref === targetKey) return [];
      [cells[ref], cells[targetKey]] = [cells[targetKey] || null, cells[ref] || null];
      return [ref, targetKey];
    }
    if (kind === "subj") {
      if (cells[targetKey] === ref) return [];
      cells[targetKey] = ref;
      return [targetKey];
    }
    return [];
  }

  $("#tt-grid").addEventListener("pointerdown", onPointerDown);
  $("#legend").addEventListener("pointerdown", onPointerDown);
  // Prevent the browser's native image/text drag from interfering.
  document.addEventListener("dragstart", (e) => { if (editing) e.preventDefault(); });

  /* ───────── Boot ───────── */
  buildSelects();
  bindSliders();
  state.profile ? showMain() : showLogin();
})();
