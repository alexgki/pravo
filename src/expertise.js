// Service notes and evidence checks never form part of the outgoing letter.
const assessments = new Map();
let selectedIssue;
let exportedOpinions = [];
function approvedOpinions() {
  return [...assessments.values()]
    .filter((r) => r.approved)
    .map((r) => r.wording.trim());
}
function invalidateOpinions() {
  for (const state of assessments.values()) {
    state.approved = false;
    if (state.wording === state.generated) state.wording = "";
    state.checked.clear();
    state.resolved = false;
  }
  syncMaterialExport();
}
function clearExpertise() {
  assessments.clear();
  selectedIssue = undefined;
  exportedOpinions = [];
  $("reviewBody").replaceChildren();
  $("reviewIssue").replaceChildren();
}
function assessment(id) {
  if (!assessments.has(id))
    assessments.set(id, {
      checked: new Set(),
      status: "",
      wording: "",
      resolved: false,
      approved: false,
    });
  return assessments.get(id);
}
function hasAssessment() {
  return [...assessments.values()].some(
    (s) => s.wording || s.status || s.checked.size,
  );
}
const opinionTypes = {
  finding: "Итог проверки по доводу",
  explain: "Разъяснение порядка применения нормы",
  missing: "Необходимы дополнительные сведения",
  concern: "Возможны признаки нарушения",
  unproven: "Довод не подтверждён представленными материалами",
  jurisdiction: "Требуется разграничить полномочия",
};
// Conditions to investigate, not findings about the particular case.
const legalTests = new Map([
  [
    0,
    "Основание для проверки начисления возникает, если одни и те же расходы на лифт включены в итоговую плату повторно. Этаж проживания собственника размер платы не определяет.",
  ],
  [
    1,
    "Возможное нарушение качества отопления оценивается по температуре воздуха с учётом типа помещения, климатической зоны, времени суток и длительности отклонения.",
  ],
  [
    2,
    "При подтверждённой протечке проверяется своевременность принятия мер по её устранению, в том числе до проведения капитального ремонта.",
  ],
  [
    3,
    "Признаком невыполнения работ может быть пропуск обязательной уборки в конкретном подъезде. Сопоставьте фактические даты с графиком и актами.",
  ],
  [
    4,
    "Установите, когда возникла неисправность и как отреагировало ответственное лицо. Остановка по требованию безопасности и нарушение срока ремонта оцениваются отдельно.",
  ],
  [
    13,
    "Оцените замеры в точке водоразбора, условия измерения и продолжительность отклонения. Показания на вводе в дом не заменяют замеры в помещении.",
  ],
  [
    34,
    "Проверьте обязанность поставщика разместить документ и дату успешной публикации. Отсутствие квитанции у пользователя может быть связано с привязкой лицевого счёта.",
  ],
  [
    38,
    "При подтверждённом пропуске работ проверяются основания изменения платы именно за эти работы и период нарушения.",
  ],
  [
    42,
    "Проверьте применимость годовой корректировки, исключение повторного учёта уплаченных сумм и расчёт доли помещения.",
  ],
  [
    63,
    "Срок составления акта по пункту 152 Правил № 354 оценивается с учётом того, кем причинён ущерб. Отдельно установите момент обращения в диспетчерскую службу.",
  ],
  [
    67,
    "Отдельно оцените состав обязательных реквизитов платёжного документа и исполнение обязанности предоставить запрошенные сведения о потреблении ресурсов.",
  ],
]);
function reviewPage() {
  const rows = analyse();
  const manual = +$("topic").value;
  if (manual >= 0) rows.push({ id: manual, text: "" });
  const ids = [...new Set(rows.map((r) => r.id).filter((i) => i >= 0))];
  const dropdown = $("reviewIssue"),
    box = $("reviewBody");
  dropdown.replaceChildren();
  box.replaceChildren();
  $("reviewUnknown").replaceChildren();
  const unknown = new Set(rows.filter((r) => r.id < 0).map((r) => r.text));
  if (unknown.size) {
    const card = node("details", "", $("reviewUnknown"));
    node("summary", "Сверьте нераспознанные фрагменты · " + unknown.size, card);
    node("p", [...unknown].join("\n\n"), card);
  }
  $("reviewControls").hidden = !ids.length;
  if (!ids.length) {
    node(
      "p",
      "В конструкторе введите обращение. Если тема не определилась, укажите её в данных проверки.",
      box,
    );
    return;
  }
  for (const id of ids) dropdown.add(new Option(data[id][0], id));
  if (ids.includes(selectedIssue)) dropdown.value = selectedIssue;
  dropdown.onchange = () => {
    selectedIssue = +dropdown.value;
    reviewPage();
  };
  const id = (selectedIssue = +dropdown.value);
  const state = assessment(id);
  const relevant = rows.filter((r) => r.id === id);
  const texts = [...new Set(relevant.map((r) => r.text).filter(Boolean))];
  const passages = new Map([[id, texts]]);
  const left = node("section", "", box),
    right = node("section", "", box);
  node("h2", "Предмет проверки", left);
  const excerpt = node("details", "", left);
  node("summary", "Фрагменты обращения · " + texts.length, excerpt);
  node("p", texts.join("\n\n") || "Тема указана вручную.", excerpt);
  node("h3", "Требования и правовые основания", left);
  node("p", official[id], left);
  node("p", applicationFor(id), left);
  const rules = relevantRules(id, passages);
  const refs = [...new Set([legalText(id), ...rules.map((r) => r.ref)])];
  node("p", refs.join("\n"), left).className = "muted";
  const links = node("div", "", left);
  links.className = "guideLinks";
  references(id, links);
  const point = courtPoint(id),
    quote = point && courtExcerpt(point);
  const judgment = judicialAnalysis(id, passages, true);
  if (judgment) link(judgment.label, judgment.url, links);
  if (quote || judgment || rules.length || id === 67) {
    const explain = node("details", "", left);
    node("summary", "Применение норм и разъяснения", explain);
    if (quote)
      node(
        "p",
        "Пункт " +
          point +
          " постановления Пленума ВС РФ от 27.06.2017 № 22\n" +
          quote,
        explain,
      );
    if (judgment) node("p", judgment.paragraph, explain);
    if (id === 67)
      for (const part of documentAnalysis(passages, true))
        node("p", part, explain);
    for (const rule of rules)
      node("p", formalEvidence[id] ?? rule.legal, explain);
  }
  node(
    "small",
    "Сверьте редакцию норм на дату события, круг обязанных лиц и полномочия органа.",
    left,
  );
  node("h3", "Критерий правовой оценки", left);
  node("p", legalTests.get(id) || data[id][6], left);
  node("h3", "Материалы по вопросу", left);
  const docs = materialEntries.filter((e) => e.issue.value === String(id));
  const reviewed = docs.filter((e) => e.confirm.checked);
  if (!docs.length) node("p", "К этому вопросу документы не привязаны.", left);
  for (const entry of docs) {
    const doc = node("details", "", left);
    node(
      "summary",
      (entry.source.value || "Материал") +
        " · " +
        (entry.confirm.checked ? "сверено" : "на проверке"),
      doc,
    );
    if (entry.confirm.checked) node("p", entry.statement.value, doc);
    node("p", entry.body.value, doc);
  }
  const facts = $("facts").value.trim();
  if (facts) {
    const general = node("details", "", left);
    node("summary", "Общие обстоятельства дела", general);
    node("p", facts, general);
  }
  const conflict = compareSources(id, docs).some(group => group.differs);
  const panel = node("details", "", left);
  node("summary", "Правовая квалификация и проект заключения", panel);
  const memo = node("div", "", panel);
  memo.id = "qualificationMemo";
  const status = node("p", "", right);
  status.className = "reviewStatus";
  node("h2", "Достаточность сведений", right);
  node(
    "small",
    "Отметьте проверенные сведения. Отсутствие отметки означает, что проверка ещё не зафиксирована.",
    right,
  );
  const checks = [];
  for (const [recipient, items] of inquiryPlan(relevant).groups) {
    node("h3", recipient, right);
    for (const [what, { why }] of items) {
      const label = node("label", "", right);
      const tick = node("input", "", label);
      tick.type = "checkbox";
      tick.checked = state.checked.has(what);
      checks.push(what);
      node("span", what, label);
      node("p", why, right).className = "muted";
      tick.onchange = () => {
        if (tick.checked) state.checked.add(what);
        else state.checked.delete(what);
        edit();
      };
    }
  }
  if (conflict) {
    const label = node("label", "", right);
    label.className = "reviewWarning";
    const tick = node("input", "", label);
    tick.type = "checkbox";
    tick.checked = state.resolved;
    node(
      "span",
      "Обнаружены разные сведения. Даты, объект и условия сопоставлены, расхождение оценено инспектором.",
      label,
    );
    tick.onchange = () => {
      state.resolved = tick.checked;
      edit();
    };
  }
  const missing = node("p", "", right);
  const go = node("button", "Перейти к запросам →", right);
  go.className = "link";
  go.onclick = () => page(5);
  node("h3", "Предварительная оценка инспектора", right);
  const choice = node("select", "", right);
  choice.setAttribute("aria-label", "Предварительная оценка");
  choice.add(new Option("Выберите оценку", ""));
  for (const [code, label] of Object.entries(opinionTypes))
    choice.add(new Option(label, code));
  choice.value = state.status;
  const findingBox = state.status === "finding" ? findingForm(right, state, edit, id) : null;
  const propose = node("button", "Подготовить основу вывода", right);
  propose.className = "link";
  const wording = node("textarea", "", right);
  wording.setAttribute("aria-label", "Вывод по вопросу");
  wording.placeholder =
    "Укажите подтверждённые обстоятельства, основание и вывод по вопросу.";
  wording.value = state.wording;
  const label = node("label", "", right);
  const include = node("input", "", label);
  include.type = "checkbox";
  node("span", "Вывод проверен. Включить в проект ответа", label);
  const feedback = node("small", "", right);
  function update() {
    const todo = checks.filter((key) => !state.checked.has(key));
    const pending = conflict && !state.resolved;
    status.textContent =
      "Сверено материалов · " +
      reviewed.length +
      " из " +
      docs.length +
      "  /  Проверено позиций · " +
      (checks.length - todo.length) +
      " из " +
      checks.length;
    missing.textContent = pending
      ? "Необходимо оценить расхождение в материалах."
      : todo.length
        ? "Осталось проверить — " + todo.join(". ") + "."
        : "Все позиции отмечены. Достаточность доказательств оценивает инспектор.";
    const factual = ["concern", "unproven", "finding"].includes(state.status);
    if (findingBox) {
      const evidence = reviewed.map(e => e.statement.value.trim()).filter(Boolean);
      if (!evidence.length && ids.length === 1 && facts) evidence.push(facts);
      propose.hidden = true;
      wording.readOnly = true;
      wording.placeholder = "Сверьте материалы и заполните все поля результата.";
      state.wording = state.generated = wording.value = findingText(id, state.finding, evidence);
    }
    const result = qualification(id, relevant, state, docs, pending, todo, ids.length > 1);
    const blocked = factual && Boolean(result.gap);
    propose.disabled = !state.status;
    include.disabled = !state.status || !state.wording.trim() || blocked;
    if (include.disabled) state.approved = false;
    include.checked = state.approved;
    memo.replaceChildren();
    for (const paragraph of result.memo) node("p", paragraph, memo);
    feedback.textContent = findingBox && !blocked && !state.wording ? "Заполните результат, правовую оценку и сведения о мерах." : blocked
      ? result.gap + (ids.length > 1 ? " Для каждого вопроса нужен свой сверенный материал." : "")
      : state.approved
        ? "При следующем формировании в письмо войдёт только текст вывода."
        : "Служебные отметки и предварительная оценка в письмо не переносятся.";
    $("reviewProgress").textContent =
      "Проверено выводов · " +
      ids.filter((i) => assessments.get(i)?.approved).length +
      " из " +
      ids.length;
    for (const option of dropdown.options)
      option.textContent =
        (assessments.get(+option.value)?.approved ? "✓ " : "") +
        data[+option.value][0];
  }
  function edit() {
    state.approved = false;
    update();
    stale();
    syncMaterialExport();
  }
  choice.onchange = () => {
    const rebuild = state.status === "finding" || choice.value === "finding";
    if (choice.value === "finding" && state.wording && state.wording !== state.generated &&
        !confirm("Заменить введённый вывод результатом проверки?")) {
      choice.value = state.status;
      return;
    }
    if (rebuild || state.wording === state.generated) state.wording = wording.value = "";
    if (rebuild) {
      state.status = choice.value;
      state.approved = false;
      stale();
      syncMaterialExport();
      const scroll = right.scrollTop;
      reviewPage();
      $("reviewBody").lastElementChild.scrollTop = scroll;
      return;
    }
    state.status = choice.value;
    edit();
  };
  wording.oninput = () => {
    state.wording = wording.value;
    edit();
  };
  propose.onclick = () => {
    if (
      wording.value.trim() &&
      !window.confirm("Заменить текст вывода по этому вопросу?")
    )
      return;
    const topic = matters[id];
    const base = "По вопросу " + topic + " ";
    const need = checks.filter((key) => !state.checked.has(key));
    wording.value = {
      explain: formalResults[id] || conclusions[data[id][0]],
      missing:
        base +
        "для принятия обоснованного решения требуются дополнительные сведения" +
        (need.length
          ? ". Проверке подлежат следующие сведения — " + need.join(", ")
          : "") +
        ".",
      concern:
        base +
        "имеются основания для дополнительной оценки соблюдения обязательных требований. " +
        applicationFor(id),
      unproven:
        base +
        "представленные материалы не подтверждают изложенные в обращении обстоятельства. " +
        applicationFor(id),
      jurisdiction:
        base +
        "необходимо разграничить полномочия участников правоотношений. " +
        applicationFor(id),
    }[state.status];
    state.generated = wording.value;
    wording.oninput();
    wording.focus();
  };
  include.onchange = () => {
    state.approved = include.checked;
    update();
    stale();
    syncMaterialExport();
  };
  update();
}
$("reviewDocuments").onclick = () => $("materialButton").click();
$("materials").addEventListener("close", () => {
  if (current === 6) reviewPage();
});
$("record").addEventListener("input", invalidateOpinions);
$("reviewReturn").onclick = () => {
  page(0);
  view(false);
};
