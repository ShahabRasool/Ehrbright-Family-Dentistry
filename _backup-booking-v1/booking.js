(() => {
  const byId = id => document.getElementById(id);
  const form = byId("bookingForm");
  const quick = byId("quickBook");
  const reason = byId("visitReason");
  const quickReason = byId("qbReason");
  const quickTime = byId("qbTime");
  const detailsStep = byId("detailsStep");
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 60);

  let month = new Date(start.getFullYear(), start.getMonth(), 1);
  let day = null;
  let time = "";

  function timesFor(date) {
    const hours = HOURS[date.getDay()];
    if (!hours || date < start || date > end) return [];
    const times = [];
    for (let m = hours[0]; m <= hours[1] - 30; m += 30) {
      if (date > start || m > mins + 60) times.push(fmt(m));
    }
    return times;
  }

  function dayLabel(date) {
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }

  function updateSummary() {
    byId("sumReason").textContent = reason.value || "Choose a service";
    byId("sumDay").textContent = day ? dayLabel(day) : "Choose a day";
    byId("sumTime").textContent = time || "Choose a time";
    byId("visitError").hidden = true;
    byId("formSuccess").hidden = true;
  }

  function renderCalendar() {
    byId("calMonth").textContent = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const cells = [];
    for (let i = 0; i < month.getDay(); i++) cells.push("<span></span>");
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const date = new Date(month.getFullYear(), month.getMonth(), n);
      cells.push(`<button type="button" data-day="${n}" aria-label="${dayLabel(date)}" aria-pressed="${day?.getTime() === date.getTime()}" ${timesFor(date).length ? "" : "disabled"}>${n}</button>`);
    }
    byId("calGrid").innerHTML = cells.join("");
    byId("calPrev").disabled = month <= start;
    byId("calNext").disabled = new Date(month.getFullYear(), month.getMonth() + 1, 1) > end;
  }

  function renderTimes() {
    byId("timeSlots").innerHTML = timesFor(day).map(label =>
      `<button type="button" data-time="${label}" aria-pressed="${label === time}">${label}</button>`
    ).join("");
  }

  function markPressed(group, selection) {
    group.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button === selection)));
  }

  byId("calGrid").addEventListener("click", event => {
    const button = event.target.closest("[data-day]");
    if (!button || button.disabled) return;
    const chosen = new Date(month.getFullYear(), month.getMonth(), Number(button.dataset.day));
    if (chosen.getTime() !== day?.getTime()) time = "";
    day = chosen;
    markPressed(event.currentTarget, button);
    renderTimes();
    updateSummary();
  });
  byId("timeSlots").addEventListener("click", event => {
    const button = event.target.closest("[data-time]");
    if (!button) return;
    time = button.dataset.time;
    markPressed(event.currentTarget, button);
    updateSummary();
  });
  function moveMonth(offset) {
    month.setMonth(month.getMonth() + offset);
    renderCalendar();
  }
  byId("calPrev").addEventListener("click", () => moveMonth(-1));
  byId("calNext").addEventListener("click", () => moveMonth(1));

  function showStep(details) {
    byId("visitStep").hidden = details;
    detailsStep.hidden = !details;
    detailsStep.disabled = !details;
    document.querySelectorAll(".booking-steps li").forEach((item, i) => {
      if (i === Number(details)) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    byId("formSuccess").hidden = true;
    byId(details ? "details-title" : "visit-title").focus({ preventScroll: true });
    form.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function continueToDetails() {
    if (!reason.reportValidity()) return;
    if (!day || !time) {
      const error = byId("visitError");
      error.textContent = day ? "Choose a preferred time to continue." : "Choose a preferred day and time to continue.";
      error.hidden = false;
      const first = document.querySelector(day ? "#timeSlots button" : "#calGrid button:enabled");
      (first || byId("calPrev")).focus();
      return;
    }
    showStep(true);
  }

  byId("toDetails").addEventListener("click", continueToDetails);
  byId("backToVisit").addEventListener("click", () => showStep(false));
  form.addEventListener("input", updateSummary);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (detailsStep.hidden) {
      continueToDetails();
      return;
    }
    const fields = form.elements;
    const name = fields.namedItem("name").value.trim();
    const phone = fields.phone.value.trim();
    if (!name || !phone) {
      const empty = name ? fields.phone : fields.namedItem("name");
      empty.value = "";
      empty.reportValidity();
      return;
    }
    const body = [
      "Appointment request", "",
      "Patient type: " + fields.patientType.value,
      "Name: " + name,
      "Phone: " + phone,
      "Email: " + (fields.email.value.trim() || "-"),
      "Reason: " + reason.value,
      "Preferred day: " + dayLabel(day),
      "Preferred time: " + time,
      "Notes: " + (fields.notes.value.trim() || "-")
    ].join("\n");
    window.location.href = "mailto:office@ehrbrightfamilydentistry.com?subject=" +
      encodeURIComponent("Appointment request – " + name) + "&body=" + encodeURIComponent(body);
    byId("formSuccess").hidden = false;
  });

  reason.add(new Option("Select a service", ""));
  for (const service of reasons) {
    reason.add(new Option(service));
    quickReason.add(new Option(service));
  }
  const wanted = new URLSearchParams(location.search).get("reason");
  if (reasons.includes(wanted)) reason.value = quickReason.value = wanted;

  const quickDays = [];
  for (const date = new Date(start); quickDays.length < 5; date.setDate(date.getDate() + 1)) {
    if (timesFor(date).length) quickDays.push(new Date(date));
  }
  byId("qbDays").innerHTML = quickDays.map((date, i) =>
    `<label><input type="radio" name="qbDay" value="${i}" aria-label="${dayLabel(date)}" ${i === 0 ? "checked" : ""}><span><small>${date.toLocaleDateString("en-US", { weekday: "short" })}</small><strong>${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</strong></span></label>`
  ).join("");
  function quickDay() {
    return quickDays[Number(quick.elements.qbDay.value)];
  }
  function fillQuickTimes() {
    const previous = quickTime.value;
    const times = timesFor(quickDay());
    quickTime.replaceChildren(...times.map(label => new Option(label)));
    if (times.includes(previous)) quickTime.value = previous;
  }
  function applyQuickChoices() {
    reason.value = quickReason.value;
    day = quickDay();
    time = quickTime.value;
    month = new Date(day.getFullYear(), day.getMonth(), 1);
    renderCalendar();
    renderTimes();
    updateSummary();
  }
  quick.addEventListener("submit", event => {
    event.preventDefault();
    applyQuickChoices();
    showStep(true);
  });
  quick.querySelector(".full-calendar").addEventListener("click", () => {
    applyQuickChoices();
    showStep(false);
  });
  byId("qbDays").addEventListener("change", fillQuickTimes);
  fillQuickTimes();
  renderCalendar();
  updateSummary();
})();
