// Use the same evidence and conflict rules in the brief and approval gate.
function compareSources(id, docs) {
  const sources = [
    ["Обращение", $("appeal").value],
    ...docs.map((e, i) => [
      "Материал " + (i + 1) + " · " + (e.source.value.trim() || "без названия")
        + (e.confirm.checked ? " (сверен)" : " (не сверен)"), e.body.value,
    ]),
  ].map(([label, text]) => [label, evidenceUnits(text, [id])]);
  return comparisonIndicators.filter(rule => rule.ids.includes(id)).map(rule => {
    const values = new Set();
    const lines = [];
    let documented = false;
    sources.forEach(([label, units], index) => {
      for (const [value, raw] of extractIndicators(units, id, rule)) {
        values.add(value);
        if (index) documented = true;
        lines.push(label + " — " + value + " · «" + raw + "»");
      }
    });
    return { label: rule.label, lines, differs: documented && values.size > 1 };
  }).filter(group => group.lines.length);
}

function showAssistant() {
  const box = $("assistantBox"), report = $("assistantReport");
  report.replaceChildren();
  const rows = analyse();
  const manual = +$("topic").value;
  if (manual >= 0 && !rows.some(r => r.id === manual))
    rows.push({id: manual, text: ""});
  const ids = [...new Set(rows.map(r => r.id).filter(id => id >= 0))];
  const unknown = [...new Set(rows.filter(r => r.id < 0).map(r => r.text))];
  const unlinked = materialEntries.filter(e => !e.issue.value || !ids.includes(+e.issue.value));
  const brief = ["СЛУЖЕБНАЯ СПРАВКА · ПРОЕКТ", "Автоматический разбор. Требуется проверка инспектором. Различия не доказывают нарушение."];
  function line(parent, text, style = "") {
    node("p", text, parent).className = style;
    brief.push(text);
  }
  if (!ids.length) line(report, "Введите обращение или выберите тему в данных проверки.");
  if (unknown.length) line(report, "Требуют ручного разбора\n" + unknown.join("\n"), "reviewWarning");
  if (unlinked.length) line(report, "Без привязки к вопросам — " + unlinked.length + ". Сверьте материалы проверки.", "reviewWarning");
  const stats = node("b", "", report);
  const mentions = showChronology(report, brief);
  let pending = 0;
  ids.forEach((id, i) => {
    const relevant = rows.filter(r => r.id === id);
    const docs = materialEntries.filter(e => e.issue.value === String(id));
    const state = assessment(id);
    const groups = compareSources(id, docs);
    const conflict = groups.some(g => g.differs) && !state.resolved;
    if (conflict) pending++;
    const needs = [];
    for (const [recipient, items] of inquiryPlan(relevant).groups) {
      for (const [what, {why}] of items)
        if (!state.checked.has(what)) needs.push(recipient + " — " + what + ". " + why);
    }
    const next = conflict ? "Сопоставьте расхождения по источникам."
      : docs.some(e => !e.confirm.checked) ? "Сверьте материалы с оригиналами."
      : needs.length ? "Проверьте сведения и определите, что требуется запросить."
      : state.approved ? "Вывод согласован для проекта ответа."
      : "Оцените достаточность доказательств и подготовьте вывод.";
    const title = (i+1) + ". " + data[id][0];
    const card = node("details", "", report);
    card.open = ids.length === 1;
    node("summary", title + (conflict ? " · Расхождение" : "") + " · Осталось проверить " + needs.length, card);
    brief.push(title);
    line(card, next, conflict ? "reviewWarning" : "actionNote");
    const texts = [...new Set(relevant.map(r => r.text).filter(Boolean))];
    line(card, texts.join("\n") || "Тема указана вручную.");
    line(card, legalTests.get(id) || data[id][6]);
    line(card, legalText(id), "muted");
    for (const group of groups)
      line(card, group.label + (group.differs ? (state.resolved ? " · различия оценены" : " · разные сведения") : "") + "\n" + group.lines.join("\n"));
    if (!docs.length) line(card, "Документы не привязаны.");
    for (const e of docs.filter(e => e.confirm.checked))
      line(card, "Сверено · " + e.source.value + " — " + e.statement.value);
    if (needs.length) line(card, "Проверка не отмечена\n" + needs.join("\n"));
    if (state.approved) line(card, "Проверенный вывод инспектора\n" + state.wording);
    const open = node("button", "К экспертизе вопроса →", card);
    open.className = "link";
    open.onclick = () => { box.close(); selectedIssue = id; page(6); };
  });
  stats.textContent = "Тем — " + ids.length + " · С неоценёнными расхождениями — " + pending;
  $("assistantFile").disabled = !ids.length && !mentions;
  $("assistantFile").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF", brief.join("\n\n")], {type:"text/plain;charset=utf-8"}));
    a.download = "Служебная справка.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  box.showModal();
  box.scrollTop = 0;
}
$("assistantOpen").onclick = $("assistantReview").onclick = showAssistant;
$("assistantRequest").onclick = () => { $("assistantBox").close(); page(5); };
$("assistantMeasure").onclick = () => { $("assistantBox").close(); page(7); };
$("assistantBox").onclose = () => {
  $("assistantReport").replaceChildren();
  $("assistantFile").onclick = null;
};
