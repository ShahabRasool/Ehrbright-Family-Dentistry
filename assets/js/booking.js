// Uses now, mins, HOURS and fmt from the script in index.html
(() => {
  /* ---------- Booking: four-step request ---------- */
  const $ = id => document.getElementById(id);
  const form = $("bookingForm"), F = form.elements;
  const state = { step: 1, max: 1, date: null, time: "" };
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  const maxDate = new Date(startOfToday); maxDate.setDate(maxDate.getDate() + 60);
  const sameDay = (a, b) => a && b && a.getTime() === b.getTime();
  const longDay = d => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  // Bookable times on a date (at least an hour from now)
  const slotsFor = date => {
    const h = HOURS[date.getDay()], out = [];
    if (!h || date < startOfToday || date > maxDate) return out;
    for (let m = h[0]; m <= h[1] - 30; m += 30) if (!sameDay(date, startOfToday) || m > mins + 60) out.push(m);
    return out;
  };

  /* Calendar */
  let viewMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1);
  function renderCalendar() {
    const y = viewMonth.getFullYear(), mo = viewMonth.getMonth();
    $("calMonth").textContent = viewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    let html = "<span></span>".repeat(viewMonth.getDay());
    for (let d = 1, n = new Date(y, mo + 1, 0).getDate(); d <= n; d++) {
      const date = new Date(y, mo, d), free = slotsFor(date).length;
      html += `<button type="button" data-d="${d}" ${free ? "" : "disabled"} aria-label="${longDay(date)}" aria-pressed="${!!sameDay(date, state.date)}" class="day${sameDay(date, startOfToday) ? " is-today" : ""}">${d}</button>`;
    }
    $("calGrid").innerHTML = html;
    $("calPrev").disabled = viewMonth <= startOfToday;
    $("calNext").disabled = new Date(y, mo + 1, 1) > maxDate;
  }
  const turn = n => { viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + n, 1); renderCalendar(); };
  $("calPrev").addEventListener("click", () => turn(-1));
  $("calNext").addEventListener("click", () => turn(1));
  $("calGrid").addEventListener("click", e => {
    const b = e.target.closest(".day"); if (!b) return;
    state.date = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), +b.dataset.d);
    if (!slotsFor(state.date).map(fmt).includes(state.time)) state.time = "";
    renderCalendar(); renderSlots(); update();
    $("calGrid").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
  });

  function renderSlots() {
    const wrap = $("timeSlots");
    if (!state.date) { $("slotTitle").textContent = "Times"; wrap.innerHTML = `<p class="slot-empty">Choose a day to see times.</p>`; return; }
    $("slotTitle").textContent = state.date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
    const all = slotsFor(state.date), group = (name, list) => list.length ? `<p class="slot-group">${name}</p><div class="slots">${list.map(m => `<button type="button" data-time="${fmt(m)}" aria-pressed="${state.time === fmt(m)}" class="slot">${fmt(m)}</button>`).join("")}</div>` : "";
    wrap.innerHTML = group("Morning", all.filter(m => m < 720)) + group("Afternoon", all.filter(m => m >= 720));
  }
  $("timeSlots").addEventListener("click", e => {
    const b = e.target.closest("[data-time]"); if (!b) return;
    state.time = b.dataset.time;
    $("timeSlots").querySelectorAll(".slot").forEach(s => s.setAttribute("aria-pressed", s === b));
    update();
  });

  /* Validation */
  const setErr = (n, msg) => { $("e-" + n).textContent = msg; F[n].toggleAttribute("aria-invalid", !!msg); return msg; };
  const digits = v => v.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const checks = {
    fullname: () => F.fullname.value.trim() ? "" : "Please enter your name.",
    phone: () => digits(F.phone.value).length === 10 ? "" : "Please enter a 10-digit phone number.",
    email: () => {
      const v = F.email.value.trim();
      if (!v) return F.contactBy.value === "Email" ? "Please enter your email so we can confirm there." : "";
      return F.email.validity.valid ? "" : "Please check your email address.";
    }
  };
  // What is missing on a step ("" when complete)
  function problem(step) {
    if (step === 1) return F.reason.value ? "" : "Please choose a service.";
    if (step === 2) return !state.date ? "Please choose a day." : !state.time ? "Please choose a time." : "";
    if (step === 3) return Object.values(checks).some(c => c()) ? "Please check the highlighted fields." : "";
    return "";
  }
  function showProblem(step) {
    const msg = problem(step), box = $("formError");
    box.textContent = msg; box.classList.remove("shake");
    if (!msg) return false;
    void box.offsetWidth; box.classList.add("shake");
    if (step === 3) { const bad = Object.keys(checks).filter(n => setErr(n, checks[n]())); F[bad[0]].focus(); }
    return true;
  }
  Object.keys(checks).forEach(n => F[n].addEventListener("blur", () => { if (F[n].value.trim()) setErr(n, checks[n]()); }));
  F.phone.addEventListener("input", e => {
    if (e.inputType?.startsWith("delete") || F.phone.selectionStart < F.phone.value.length) return;
    const d = digits(F.phone.value).slice(0, 10);
    F.phone.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d;
  });

  /* Steps */
  function go(step, focus = true) {
    state.step = step;
    if (step <= 4) state.max = Math.max(state.max, step);
    form.querySelectorAll(".panel").forEach(p => p.hidden = +p.dataset.step !== step);
    $("formError").textContent = "";
    $("bookNav").hidden = step === 5;
    $("backBtn").style.visibility = step === 1 ? "hidden" : "";
    $("nextBtn").firstElementChild.textContent = step === 4 ? "Send request" : "Continue";
    if (step === 4) renderReview();
    update();
    if (focus) {
      $("h-" + step).focus({ preventScroll: true });
      const top = form.getBoundingClientRect().top;
      if (top < 90 || top > innerHeight * .6) scrollTo({ top: scrollY + top - 104 });
    }
  }
  form.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    const to = +b.dataset.go;
    for (let s = 1; s < to; s++) if (problem(s)) { if (state.step !== s) go(s); showProblem(s); return; }
    go(to);
  });
  $("backBtn").addEventListener("click", () => go(state.step - 1));
  $("againBtn").addEventListener("click", () => go(4));

  function update() {
    const put = (id, v) => { $(id).textContent = v || "Not chosen yet"; $(id).classList.toggle("is-empty", !v); };
    put("sumReason", F.reason.value);
    put("sumDay", state.date && state.date.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" }));
    put("sumTime", state.time);
    put("sumName", F.fullname.value.trim() || (state.max > 1 ? F.patientType.value : ""));
    $("painNote").hidden = F.reason.value !== "Tooth pain";
    [...$("stepper").children].forEach((li, i) => {
      const n = i + 1, b = li.firstElementChild;
      li.classList.toggle("is-done", state.step === 5 || (n !== state.step && n < 4 && n <= state.max && !problem(n)));
      n === state.step ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
    });
    if (!problem(state.step)) $("formError").textContent = "";
  }
  form.addEventListener("input", e => {
    const n = e.target.name;
    if (checks[n] && F[n].hasAttribute("aria-invalid")) setErr(n, checks[n]());
    if (n === "contactBy") setErr("email", "");
    update();
  });

  const details = () => [
    ["Service", F.reason.value], ["Date", longDay(state.date)], ["Time", state.time], ["Name", F.fullname.value.trim()], ["Patient", F.patientType.value],
    ["Phone", F.phone.value.trim()], ["Email", F.email.value.trim()], ["Confirm by", F.contactBy.value], ["Notes", F.notes.value.trim()]
  ].filter(r => r[1]);
  function renderReview() {
    $("review").replaceChildren(...details().map(([k, v]) => {
      const d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd");
      a.textContent = k; b.textContent = v; d.append(a, b); return d;
    }));
  }
  const asText = () => "Appointment request\n\n" + details().map(r => r.join(": ")).join("\n");
  $("copyBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(asText()); $("copyBtn").textContent = "Copied"; } catch { $("copyBtn").textContent = "Couldn't copy"; }
    setTimeout(() => $("copyBtn").textContent = "Copy details", 2500);
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (state.step < 4) { if (!showProblem(state.step)) go(state.step + 1); return; }
    for (let s = 1; s < 4; s++) if (problem(s)) { go(s); showProblem(s); return; }
    location.href = "mailto:office@ehrbrightfamilydentistry.com?subject=" + encodeURIComponent("Appointment request: " + F.fullname.value.trim()) + "&body=" + encodeURIComponent(asText());
    go(5);
  });

  /* ---------- Hero quick booking (hands its choices to the form above) ---------- */
  const pickReason = r => { const el = [...F.reason].find(x => x.value === r); if (el) el.checked = true; };
  const qbReason = $("qbReason"), qbTime = $("qbTime"), qbDays = $("qbDays");
  qbReason.innerHTML = [...F.reason].map(r => `<option>${r.value.replace("&", "&amp;")}</option>`).join("");
  const nextDays = [];
  for (let i = 0; nextDays.length < 5 && i < 30; i++) {
    const d = new Date(startOfToday); d.setDate(d.getDate() + i);
    if (slotsFor(d).length) nextDays.push(d);
  }
  const qbDay = () => nextDays[+qbDays.querySelector("input:checked").value];
  const fillTimes = () => {
    const keep = qbTime.value, s = slotsFor(qbDay()).map(fmt);
    qbTime.innerHTML = s.map(x => `<option>${x}</option>`).join("");
    if (s.includes(keep)) qbTime.value = keep;
  };
  qbDays.innerHTML = nextDays.map((d, i) => `<label><input type="radio" name="qbDay" value="${i}" ${i ? "" : "checked"}><span><small>${d.toLocaleDateString("en-US", { weekday: "short" })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("en-US", { month: "short" })}</small></span></label>`).join("");
  qbDays.addEventListener("change", fillTimes);
  fillTimes();
  $("quickBook").addEventListener("submit", e => {
    e.preventDefault();
    pickReason(qbReason.value);
    state.date = qbDay(); state.time = qbTime.value;
    viewMonth = new Date(state.date.getFullYear(), state.date.getMonth(), 1);
    renderCalendar(); renderSlots();
    go(3, false);
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    F.fullname.focus({ preventScroll: true });
  });

  // Service pages link here as index.html?reason=...#appointment
  const wanted = new URLSearchParams(location.search).get("reason");
  if (wanted) { pickReason(wanted); if (F.reason.value) qbReason.value = wanted; }
  renderCalendar(); renderSlots();
  go(1, false);
})();
