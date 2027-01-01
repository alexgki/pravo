// Working drafts only. The inspector selects the procedure and supplies its grounds.
const procedures = {
  request: {
    name: "Запрос пояснений и документов",
    law: "ч. 3 ст. 58",
    path: "dee88c51a4c36c9dad2dfb50beffa3f5dcd1af1f",
    note: "На стадии оценки достоверности сведений пояснения контролируемого лица добровольны. Для обязательного требования выберите истребование в рамках мероприятия.",
    fields: {
      items: "Вопросы и материалы для пояснений",
      channel: "Способ направления ответа",
    },
    paragraphs: (v) => [
      "В целях оценки достоверности поступивших сведений предлагаем представить пояснения по следующим вопросам и при наличии приложить подтверждающие документы.",
      v.items,
      "Представление пояснений и иных документов не является обязательным.",
      "Ответ можно направить следующим способом — " + v.channel,
    ],
  },
  demand: {
    name: "Требование о представлении документов",
    law: "ст. 80",
    path: "cdee33c1e7d9415bcd061f03a47342bc43838fbd",
    note: "Только в рамках процедуры, допускающей истребование документов. Исключите ранее представленные и доступные в порядке межведомственного обмена сведения.",
    fields: {
      act: "Вид мероприятия и реквизиты решения",
      items: "Необходимые документы и их связь с предметом контроля",
      deadline: "Срок представления",
      channel: "Порядок представления",
    },
    paragraphs: (v) => [
      "Контрольное мероприятие — " + v.act,
      "В пределах предмета мероприятия требуется представить следующие документы или их копии.",
      v.items,
      "Срок представления — " + v.deadline,
      "Порядок представления — " + v.channel,
    ],
  },
  caution: {
    name: "Предостережение о недопустимости нарушения обязательных требований",
    law: "ст. 49",
    path: "e7e448e9be40f1a9e43e8e60f331aa3c79010f4a",
    note: "Проверьте условия объявления предостережения. Не требуйте документы и не назначайте срок устранения последствий. При применимости добавьте ссылку на самообследование.",
    fields: {
      rule: "Обязательное требование и конкретная норма",
      conduct: "Действия или бездействие, способные привести к нарушению",
      proposal: "Предлагаемые профилактические меры",
      appeal: "Порядок подачи возражения",
    },
    paragraphs: (v) => [
      "Обязательное требование — " + v.rule,
      "Получены сведения о следующих действиях (бездействии), которые могут привести к нарушению обязательных требований.",
      v.conduct,
      "Объявляется предостережение о недопустимости нарушения указанных требований. Предлагается принять следующие меры по обеспечению их соблюдения.",
      v.proposal,
      "Порядок подачи возражения — " + v.appeal,
    ],
  },
  order: {
    name: "Предписание об устранении выявленного нарушения",
    law: "ст. 90, 90.1",
    path: "b7e6eaecdd9b8f7fb903e9c7dd3a8a33983a357b",
    note: "Для одного установленного нарушения, не устранённого к завершению предусмотренной законом процедуры. Проверьте применимость специальных правил для государственных и муниципальных организаций.",
    fields: {
      act: "Вид, дата и реквизиты акта по итогам процедуры",
      conduct: "Установленное и не устранённое нарушение",
      rule: "Нарушенное требование и точный пункт нормативного акта",
      due: "Конкретная дата устранения",
      proposal: "Рекомендуемые мероприятия",
      proof: "Рекомендуемые сведения для подтверждения устранения",
      appeal: "Порядок обжалования",
    },
    paragraphs: (v) => [
      "Основание — " + v.act,
      "К завершению процедуры не устранено следующее нарушение.",
      v.conduct,
      "Нарушенное требование — " + v.rule,
      "Предписывается устранить указанное нарушение в срок до " +
        v.due +
        " включительно.",
      "Рекомендуемые мероприятия — " + v.proposal,
      "Рекомендуемые сведения для подтверждения устранения — " + v.proof,
      "Порядок обжалования — " + v.appeal,
    ],
  },
  memo: {
    name: "Мотивированное представление",
    law: "ст. 57–60",
    path: "a5788fc7916097eb3c0ddbdc2b399ff3fe584976",
    note: "Внутренний проект для уполномоченного должностного лица. Проверьте применимость формы, вид контроля и основания предлагаемой меры.",
    fields: {
      act: "Источники сведений и результаты оценки достоверности",
      conduct: "Характер возможного вреда или иные значимые обстоятельства",
      rule: "Правовое основание предлагаемой меры",
      proposal: "Предлагаемая мера и обоснование её необходимости",
    },
    paragraphs: (v) => [
      "Результаты рассмотрения материалов",
      v.act,
      v.conduct,
      "Правовая оценка",
      v.rule,
      "Предлагается рассмотреть вопрос о принятии следующей меры.",
      v.proposal,
    ],
  },
  decision: {
    name: "Решение о проведении контрольного (надзорного) мероприятия",
    law: "ст. 64",
    path: "28b08b53912a04acfce8f5a3d985551a167eec24",
    note: "Проверьте основание, необходимость согласования с прокуратурой, регистрацию и действующую форму решения по виду контроля.",
    fields: {
      act: "Основание и подтверждающие документы",
      kind: "Вид контроля и вид мероприятия",
      staff: "Инспекторы и привлечённые лица, должности и ФИО",
      rule: "Предмет мероприятия и проверяемые требования",
      steps: "Контрольные действия и применимые проверочные листы",
      deadline: "Дата проведения, продолжительность и срок взаимодействия",
      items: "Необходимые документы либо указание об их отсутствии",
      other: "Иные сведения по положению о виде контроля",
    },
    paragraphs: (v) => [
      "Основание проведения — " + v.act,
      "Принято решение о проведении мероприятия.",
      "Вид контроля и мероприятие — " + v.kind,
      "Состав участников — " + v.staff,
      "Предмет — " + v.rule,
      "Действия и проверочные листы — " + v.steps,
      "Дата и сроки — " + v.deadline,
      "Документы — " + v.items,
      v.other,
    ],
  },
};
let measureSnapshot = "",
  measureEdited = false;
const types = $("measureType"),
  issues = $("measureIssue");
for (const [key, p] of Object.entries(procedures))
  types.add(new Option(p.name, key));
function clearMeasure() {
  invalidateMeasure();
  measureSnapshot = "";
  measureEdited = false;
  $("measureText").value = "";
  $("measureFields").replaceChildren();
  $("measureContext").replaceChildren();
  $("measureNotice").textContent = "";
  issues.replaceChildren();
  types.value = "request";
}
function measureContext() {
  const id = +issues.value;
  const review = assessments.get(id);
  const docs = materialEntries
    .filter((e) => e.issue.value === issues.value && e.confirm.checked)
    .map((e) => e.statement.value.trim());
  const items = [];
  for (const tick of $("needs").querySelectorAll("input:checked")) {
    const section = tick.closest("section");
    const who = section.querySelector("h3").textContent;
    const [labels, what] = tick.nextElementSibling.children;
    if (who === internal || review?.checked.has(what.textContent)) continue;
    if (tick.dataset.topicIds.split(",").includes(issues.value))
      items.push([who, what.textContent]);
  }
  return {
    id,
    docs,
    items,
    opinion: review?.approved ? review.wording : "",
    agency: $("agency").value,
    signer: $("signer").value,
    appeal: $("appeal").value,
  };
}
function invalidateMeasure() {
  $("measureWord").disabled = $("measureSave").disabled = true;
  $("measureVerified").checked = false;
  $("measureVerified").disabled = true;
  if ($("measureText").value)
    $("measureNotice").textContent =
      "Данные изменились. Обновите проект и повторно проверьте его.";
}
function measurePage() {
  showPlan();
  const selected = issues.value;
  const ids = new Set(
    analyse()
      .map((r) => r.id)
      .filter((i) => i >= 0),
  );
  if (+$("topic").value >= 0) ids.add(+$("topic").value);
  issues.replaceChildren();
  for (const id of ids) issues.add(new Option(data[id][0], id));
  $("measureEmpty").hidden = !!ids.size;
  $("measureWorkspace").hidden = !ids.size;
  if (!ids.size) {
    invalidateMeasure();
    measureSnapshot = "";
    return;
  }
  if (selected && ids.has(+selected)) issues.value = selected;
  else if (ids.has(selectedIssue)) issues.value = selectedIssue;
  issues.dataset.previous = issues.value;
  types.dataset.previous = types.value;
  const key = JSON.stringify(measureContext());
  if (key !== measureSnapshot) {
    if (measureSnapshot && (measureEdited || $("measureText").value)) {
      invalidateMeasure();
      $("measureNotice").textContent =
        "Исходные данные изменились. Прежний текст оставлен для сверки. Проверьте поля и сформируйте новый проект.";
      measureEdited = false;
    }
    const previous = measureSnapshot ? JSON.parse(measureSnapshot) : null;
    const keep =
      previous?.id === +issues.value && previous.appeal === $("appeal").value;
    const saved = keep ? new FormData($("measureForm")) : null;
    loadMeasure();
    if (saved) {
      for (const [key, value] of saved) {
        if (["items", "person", "agency", "signer"].includes(key)) continue;
        $("measureForm").elements.namedItem(key).value = value;
      }
      measureEdited = true;
    }
  }
}
function loadMeasure() {
  const ctx = measureContext(),
    spec = procedures[types.value];
  measureSnapshot = JSON.stringify(ctx);
  invalidateMeasure();
  const context = $("measureContext"),
    form = $("measureFields");
  context.replaceChildren();
  form.replaceChildren();
  node("p", spec.note, context);
  link(
    "Закон № 248-ФЗ · " + spec.law + " ↗",
    "https://www.consultant.ru/document/cons_doc_LAW_358750/" + spec.path + "/",
    context,
  );
  const details = node("details", "", context);
  node("summary", "Материалы и нормы по вопросу", details);
  node("p", legalText(ctx.id), details);
  node("p", ctx.opinion || "Вывод экспертизы не подтверждён.", details);
  for (const doc of ctx.docs) node("p", doc, details);
  node(
    "small",
    "Материалы показаны для сверки. Переносите только необходимые сведения без данных заявителя.",
    details,
  );
  const asking = ["request", "demand"].includes(types.value);
  const choices = new Map();
  if (asking)
    for (const [who, what] of ctx.items) {
      if (!choices.has(who)) choices.set(who, []);
      choices.get(who).push(what);
    }
  function field(key, label, value = "") {
    const wrapper = node("label", label, form);
    const el = node(
      ["agency", "person", "object", "signer", "due", "date"].includes(key)
        ? "input"
        : "textarea",
      "",
      wrapper,
    );
    el.name = key;
    el.required = true;
    if (key === "due") el.type = "date";
    el.value = value;
    return el;
  }
  field("agency", "Наименование органа", ctx.agency);
  field("date", "Дата, время, место и номер проекта");
  const person = field(
    "person",
    types.value === "memo"
      ? "Должностное лицо — адресат"
      : types.value === "decision"
        ? "Контролируемое лицо и идентификатор"
        : "Адресат",
  );
  field("object", "Объект, адрес и рассматриваемый период");
  for (const [key, label] of Object.entries(spec.fields)) {
    const el = field(key, label);
    if (key === "rule") el.placeholder = legalText(ctx.id);
    if (key === "items" && asking) {
      if (!choices.size)
        node(
          "small",
          "В плане нет выбранных внешних запросов по вопросу. Перечень можно внести вручную.",
          context,
        );
      for (const [who, what] of choices) {
        const button = node("button", "Вставить из запросов · " + who, context);
        button.className = "link";
        button.onclick = () => {
          if (
            (person.value || el.value) &&
            !confirm("Заменить адресата и перечень документов?")
          )
            return;
          person.value = who;
          el.value = what.map((line, i) => i + 1 + ". " + line).join("\n");
          el.dispatchEvent(new Event("input", { bubbles: true }));
        };
      }
    }
  }
  field("signer", "Должность и ФИО подписанта", ctx.signer);
}
function changeMeasure(e) {
  if (
    (measureEdited || $("measureText").value) &&
    !confirm(
      "Сменить проект? Введённые поля и текст текущего проекта будут очищены.",
    )
  ) {
    e.target.value = e.target.dataset.previous;
    return;
  }
  $("measureText").value = "";
  $("measureNotice").textContent = "";
  measureEdited = false;
  loadMeasure();
}
for (const control of [types, issues]) {
  control.onchange = (e) => {
    changeMeasure(e);
    control.dataset.previous = control.value;
  };
}
$("measureFields").oninput = () => {
  measureEdited = true;
  invalidateMeasure();
};
$("measureForm").onsubmit = (e) => {
  e.preventDefault();
  const spec = procedures[types.value];
  const v = Object.fromEntries(
    [...new FormData(e.target)].map(([key, val]) => [key, val.trim()]),
  );
  if (Object.values(v).some((value) => !value))
    return ($("measureNotice").textContent = "Заполните все реквизиты.");
  if (v.due) v.due = v.due.split("-").reverse().join(".");
  if (
    $("measureText").value &&
    !confirm("Заменить имеющийся проект новой редакцией?")
  )
    return;
  $("measureText").value = [
    "ПРОЕКТ",
    v.agency,
    v.date,
    spec.name,
    types.value === "decision"
      ? "Контролируемое лицо — " + v.person
      : "Кому — " + v.person,
    "Объект и период — " + v.object,
    "По вопросу " + matters[+issues.value] + ".",
    "Процедурное основание — " +
      spec.law +
      " Федерального закона от 31.07.2020 № 248-ФЗ.",
    ...spec.paragraphs(v),
    v.signer,
  ].join("\n\n");
  $("measureVerified").disabled = false;
  $("measureText").dispatchEvent(new Event("input"));
  $("measureText").scrollIntoView({ block: "nearest" });
};
$("measureText").oninput = () => {
  $("measureVerified").checked = false;
  $("measureNotice").textContent =
    "Сверьте реквизиты, правовое основание и действующую форму.";
  $("measureVerified").onchange();
};
$("measureVerified").onchange = () => {
  $("measureWord").disabled = $("measureSave").disabled =
    !$("measureVerified").checked || !$("measureText").value.trim();
};
$("measureWord").onclick = () =>
  downloadWord($("measureText").value, "Проект меры.docx", "measureNotice");
$("measureSave").onclick = () => {
  const a = document.createElement("a");
  a.download = "Проект меры.txt";
  a.href = URL.createObjectURL(
    new Blob([$("measureText").value], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
