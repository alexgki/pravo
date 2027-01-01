const casePrefix = "zhkh-pravo:case:v1:";
const caseStates = [
  "Зарегистрировано",
  "В работе",
  "Ожидание сведений",
  "На согласовании",
  "Завершено",
];
const caseOutcomes = [
  "Не оценено",
  "Нарушение установлено",
  "Нарушение не установлено",
  "Дано разъяснение",
  "Переадресовано",
];
const todayISO = (now = new Date()) =>
  [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
const addDays = (iso, n) =>
  new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
const shortDate = (iso) => iso.split("-").reverse().join(".");
let activeMatter = null,
  editingMatter = null,
  deskTab = 0,
  monthISO = todayISO().slice(0, 7);
for (const [id, labels] of Object.entries({
  caseState: caseStates,
  caseOutcome: caseOutcomes,
  caseRequest: ["Нет запросов", "Готовится", "Направлен", "Ответ получен"],
  caseCheck: [
    "Не начата",
    "Сбор материалов",
    "Проводится",
    "Завершена",
    "Не требуется",
  ],
  deskState: ["Все статусы", "Срок нарушен", "Ближайшие 7 дней", ...caseStates],
}))
  for (const label of labels) $(id).add(new Option(label, label));
function listMatters() {
  const records = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(casePrefix)) continue;
    const item = JSON.parse(localStorage.getItem(key));
    if (
      item?.id &&
      key === casePrefix + item.id &&
      Array.isArray(item.versions)
    )
      records.push(item);
  }
  return records.sort((a, b) => a.due.localeCompare(b.due));
}
function matterButton() {
  $("saveMatter").textContent = activeMatter
    ? "Дело " + activeMatter.reg + " · сохранить"
    : "В реестр";
}
function forgetMatter() {
  activeMatter = null;
  editingMatter = null;
  matterButton();
}
const matterFields = {
  Reg: "reg",
  Date: "date",
  Due: "due",
  Owner: "owner",
  State: "state",
  Check: "check",
  Request: "request",
  RequestDue: "requestDue",
  Outcome: "outcome",
  Category: "category",
};
function editMatter(record, metadataOnly = false) {
  if (!metadataOnly && !$("appeal").value.trim()) {
    page(0);
    view(false);
    $("error").textContent = "Сначала введите обращение.";
    return;
  }
  editingMatter = { record, metadataOnly };
  const date = metadataOnly
    ? record.date
    : $("dateIn").value || record?.date || todayISO();
  const topics = metadataOnly
    ? record.topics
    : [
        ...new Set(
          [...detect().map((d) => d[0]), data[+$("topic").value]?.[0]].filter(
            Boolean,
          ),
        ),
      ];
  editingMatter.topics = topics;
  const select = $("caseCategory");
  select.replaceChildren();
  for (const t of new Set(
    [
      ...topics,
      record?.category,
      ...data.map((d) => d[0]),
      "Иной вопрос",
    ].filter(Boolean),
  ))
    select.add(new Option(t, t));
  const values = {
    date,
    due: addDays(date, 30),
    state: caseStates[0],
    check: "Не начата",
    request: "Нет запросов",
    outcome: caseOutcomes[0],
    category: topics[0] || "Иной вопрос",
    ...record,
  };
  if (!metadataOnly) {
    values.date = date;
    values.reg = $("reg").value || record?.reg;
    if (record && record.due === addDays(record.date, 30))
      values.due = addDays(date, 30);
  }
  for (const [suffix, key] of Object.entries(matterFields))
    $("case" + suffix).value = values[key] || "";
  $("caseTexts").checked = false;
  $("caseTextNotice").textContent = record?.versions.length
    ? "Ранее сохранённые версии останутся в истории. При открытии дела будет подставлена последняя сохранённая версия обращения."
    : "Без отметки сохраняются только поля реестра. Материалы проверки и служебные заметки не включаются.";
  $("caseTexts").parentElement.hidden = metadataOnly;
  $("caseError").textContent = "";
  $("caseBox").showModal();
}
$("caseDate").onchange = () => {
  if ($("caseDate").value)
    $("caseDue").value = addDays($("caseDate").value, 30);
};
$("caseForm").onsubmit = (e) => {
  e.preventDefault();
  const { record, metadataOnly, topics } = editingMatter;
  const item = Object.fromEntries(
    Object.entries(matterFields).map(([suffix, key]) => [
      key,
      $("case" + suffix).value.trim(),
    ]),
  );
  const error = (t) => ($("caseError").textContent = t);
  if (
    !item.reg ||
    item.due < item.date ||
    (item.requestDue && item.requestDue < item.date)
  )
    return error(
      "Укажите номер и проверьте даты. Срок не может предшествовать регистрации.",
    );
  try {
    const all = listMatters();
    if (
      record &&
      all.find((r) => r.id === record.id)?.revision !== record.revision
    )
      return error(
        "Дело было изменено или удалено. Обновите реестр и откройте актуальную карточку.",
      );
    if (
      all.some(
        (r) =>
          r.id !== record?.id &&
          r.reg.toLowerCase() === item.reg.toLowerCase() &&
          r.date.slice(0, 4) === item.date.slice(0, 4),
      )
    )
      return error("Такой номер за этот год уже есть в реестре.");
    item.id = record?.id || crypto.randomUUID();
    item.revision = crypto.randomUUID();
    item.topics = topics;
    item.versions = [...(record?.versions || [])];
    if (!metadataOnly && $("caseTexts").checked) {
      const documents = [
        ["Обращение", "appeal"],
        ["Проект ответа", "draft"],
        ["Проект меры", "measureText"],
      ];
      if (
        ($("draft").value && $("save").disabled) ||
        ($("measureText").value && $("measureSave").disabled)
      )
        return error(
          "Обновите и проверьте проекты перед сохранением текстов или сохраните только поля карточки.",
        );
      for (const [title, id] of documents) {
        const text = $(id).value.trim();
        if (
          text &&
          item.versions.findLast((v) => v.title === title)?.text !== text
        )
          item.versions.push({ title, text, time: new Date().toISOString() });
      }
    }
    localStorage.setItem(casePrefix + item.id, JSON.stringify(item));
    if (!metadataOnly || activeMatter?.id === item.id) {
      activeMatter = item;
      matterButton();
      const changed =
        $("reg").value !== item.reg || $("dateIn").value !== item.date;
      $("reg").value = item.reg;
      $("dateIn").value = item.date;
      $("dateIn").oninput();
      if (changed) stale();
    }
    $("caseBox").close();
    editingMatter = null;
    deskTab = 0;
    $("deskSearch").value = "";
    $("deskState").selectedIndex = 0;
    page(8);
  } catch {
    error(
      "Сохранение не выполнено. Проверьте доступ к хранилищу браузера и свободное место.",
    );
  }
};
function deskAction(parent, text, fn) {
  const b = node("button", text, parent);
  b.className = "link";
  b.onclick = fn;
  return b;
}
function loadMatter(item) {
  const replacing = $("files").disabled || $("materialFiles").disabled;
  if (replacing) {
    $("deskMessage").textContent = "Дождитесь окончания обработки файла.";
    return;
  }
  const occupied =
    $("appeal").value ||
    $("draft").value ||
    materialEntries.length ||
    hasAssessment() ||
    measureEdited;
  if (
    occupied &&
    !confirm(
      "Заменить текущую карточку? Несохранённые данные проверки и проекты будут очищены.",
    )
  )
    return;
  choose(-1, true);
  if (!item) return;
  activeMatter = item;
  matterButton();
  $("reg").value = item.reg;
  $("dateIn").value = item.date;
  $("dateIn").oninput();
  $("appeal").value =
    item.versions.findLast((v) => v.title === "Обращение")?.text || "";
  const category = data.findIndex((d) => d[0] === item.category);
  if (!$("appeal").value) $("topic").value = category;
  reset();
  $("basis").textContent = $("appeal").value
    ? "Открыта последняя сохранённая версия обращения. Сверьте сведения перед подготовкой нового ответа."
    : "Сохранены только реквизиты. Введите текст обращения.";
}
function pendingDates(item) {
  if (item.state === caseStates[4]) return [];
  const dates = [[item.due, "Ответ"]];
  if (item.requestDue && ["Готовится", "Направлен"].includes(item.request))
    dates.push([item.requestDue, "Запрос"]);
  return dates;
}
function deskPage() {
  const area = $("deskRows"),
    metrics = $("deskStats"),
    msg = $("deskMessage");
  area.replaceChildren();
  metrics.replaceChildren();
  msg.textContent = "";
  $("deskFilters").hidden = deskTab !== 0;
  $("deskMonthTools").hidden = deskTab !== 1;
  [...$("deskTabs").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", i === deskTab),
  );
  let items;
  try {
    items = listMatters();
  } catch {
    msg.textContent =
      "Не удалось прочитать реестр. Проверьте доступ к локальному хранилищу.";
    return;
  }
  const today = todayISO();
  const late = (r) => pendingDates(r).some(([d]) => d < today);
  const soon = (r) =>
    pendingDates(r).some(([d]) => d >= today && d < addDays(today, 7));
  for (const [name, value] of [
    ["Всего дел", items.length],
    ["Открыто", items.filter((r) => pendingDates(r).length).length],
    ["Просрочено", items.filter(late).length],
    ["Срок в ближайшие 7 дней", items.filter(soon).length],
  ]) {
    const card = node("div", "", metrics);
    node("small", name, card);
    node("b", value, card);
  }
  if (!items.length) {
    $("deskMonthTools").hidden = true;
    msg.textContent =
      "Реестр пуст. Заполните обращение в конструкторе и нажмите «В реестр».";
    return;
  }
  if (deskTab === 2) {
    node("h2", "Результаты рассмотрения", area);
    node(
      "p",
      "По оценке инспектора. Каждое дело учитывается один раз по выбранной теме.",
      area,
    );
    for (const label of caseOutcomes) {
      const count = items.filter((r) => r.outcome === label).length;
      const group = node("div", "", area);
      group.className = "deskBar";
      node("span", label, group);
      const bar = node("progress", "", group);
      bar.max = items.length;
      bar.value = count;
      node("b", count, group);
    }
    node("h3", "Установленные нарушения по темам", area);
    const counts = new Map();
    for (const r of items.filter((r) => r.outcome === caseOutcomes[1]))
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    if (!counts.size)
      node("p", "Нет дел с отметкой об установленном нарушении.", area);
    for (const [key, n] of [...counts].sort((a, b) => b[1] - a[1]))
      node("p", key + " — " + n, area);
    return;
  }
  if (deskTab === 1) {
    $("deskMonth").textContent = new Date(
      monthISO + "-01T12:00",
    ).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    const dates = items
      .flatMap((item) =>
        pendingDates(item).map(([day, what]) => ({ day, what, item })),
      )
      .filter((e) => e.day.startsWith(monthISO))
      .sort((a, b) => a.day.localeCompare(b.day));
    if (!dates.length)
      msg.textContent = "В выбранном месяце нет активных сроков.";
    for (const { day, what, item } of dates) {
      const line = node("div", "", area);
      line.className = "deskLine";
      node(
        "b",
        shortDate(day) +
          (day === today ? " · сегодня" : day < today ? " · просрочено" : ""),
        line,
      );
      deskAction(line, what + " · " + item.reg + " · " + item.category, () =>
        editMatter(item, true),
      );
    }
    return;
  }
  const status = $("deskState").value,
    q = fold($("deskSearch").value.trim());
  const shown = items.filter(
    (r) =>
      fold([r.reg, r.owner, r.category, ...r.topics].join(" ")).includes(q) &&
      (status === "Все статусы" ||
        r.state === status ||
        (status === "Срок нарушен" && late(r)) ||
        (status === "Ближайшие 7 дней" && soon(r))),
  );
  msg.textContent = "Найдено дел · " + shown.length;
  for (const item of shown) {
    const row = node("details", "", area);
    const title = node("summary", item.reg + " · " + item.category, row);
    node(
      "small",
      item.state +
        " · до " +
        shortDate(item.due) +
        (late(item) ? " · Есть просроченный срок" : "") +
        " · " +
        (item.owner || "Без исполнителя"),
      title,
    );
    node(
      "p",
      "Регистрация " +
        shortDate(item.date) +
        " · Проверка — " +
        item.check +
        " · Запрос — " +
        item.request +
        (item.requestDue ? " · " + shortDate(item.requestDue) : ""),
      row,
    );
    node("p", item.outcome, row);
    const actions = node("div", "", row);
    actions.className = "deskTools";
    deskAction(actions, "Открыть в конструкторе", () => loadMatter(item));
    deskAction(actions, "Реквизиты и сроки", () => editMatter(item, true));
    deskAction(actions, "Удалить", () => {
      if (
        !confirm(
          "Удалить дело " + item.reg + " и все сохранённые версии из браузера?",
        )
      )
        return;
      try {
        if (
          listMatters().find((r) => r.id === item.id)?.revision !==
          item.revision
        ) {
          msg.textContent = "Дело изменено. Откройте актуальную версию.";
          return;
        }
        localStorage.removeItem(casePrefix + item.id);
        if (activeMatter?.id === item.id) forgetMatter();
        deskPage();
      } catch {
        msg.textContent = "Удалить дело не удалось.";
      }
    });
    node("h3", "История документов · " + item.versions.length, row);
    for (const v of [...item.versions].reverse()) {
      const version = node("details", "", row);
      node(
        "summary",
        v.title + " · " + new Date(v.time).toLocaleString("ru-RU"),
        version,
      );
      node("p", v.text, version).style.whiteSpace = "pre-wrap";
      deskAction(version, "Скачать Word", () =>
        downloadWord(v.text, v.title + ".docx", "deskMessage"),
      );
    }
  }
}
$("newMatter").onclick = () => loadMatter(null);
$("saveMatter").onclick = $("registerMatter").onclick = () =>
  editMatter(activeMatter);
$("deskSearch").oninput = $("deskState").onchange = deskPage;
[...$("deskTabs").children].forEach(
  (b, i) =>
    (b.onclick = () => {
      deskTab = i;
      deskPage();
    }),
);
function moveMonth(n) {
  const d = new Date(monthISO + "-01T12:00");
  d.setMonth(d.getMonth() + n);
  monthISO = todayISO(d).slice(0, 7);
  deskPage();
}
$("prevMonth").onclick = () => moveMonth(-1);
$("nextMonth").onclick = () => moveMonth(1);
$("thisMonth").onclick = () => {
  monthISO = todayISO().slice(0, 7);
  deskPage();
};
window.addEventListener("storage", () => {
  if (current === 8) deskPage();
});
