// Documents stay in this tab. The only exportable content is a reviewed statement.
const materialEntries = [];
let materialVersion = 0;
function resetMaterials() {
  draftMaterials = [];
  syncMaterialExport();
  materialVersion++;
  materialEntries.length = 0;
  $("materialList").replaceChildren();
  $("materialStatus").textContent = "";
  materialCount();
}
function materialCount() {
  syncMaterialExport();
  const count = materialEntries.filter((entry) => entry.confirm.checked).length;
  $("materialButton").textContent =
    "Материалы проверки" +
    (materialEntries.length
      ? " · " + count + "/" + materialEntries.length
      : "");
}
function discardSuggestion(entry) {
  if (entry.suggestion && entry.suggestion === entry.statement.value)
    entry.statement.value = "";
  entry.suggestion = null;
}
function revokeMaterials() {
  invalidateOpinions();
  for (const entry of materialEntries) {
    entry.confirm.checked = false;
    discardSuggestion(entry);
  }
  materialCount();
}
function reviewedStatements() {
  return materialEntries
    .filter(
      (entry) =>
        entry.confirm.checked &&
        entry.appeal === $("appeal").value &&
        entry.topic === $("topic").value,
    )
    .map((entry) => entry.statement.value.trim())
    .filter(Boolean);
}
function addMaterial(text = "", name = "") {
  const card = node("details", "", $("materialList"));
  card.open = true;
  const title = node("summary", "", card);
  function field(label, tag, value) {
    const wrapper = node("label", label, card);
    const el = node(tag, "", wrapper);
    el.value = value;
    return el;
  }
  const source = field("Документ и реквизиты", "input", name);
  source.placeholder = "Например, акт замеров от 10 февраля";
  const body = field("Текст документа или выдержка", "textarea", text);
  body.placeholder = "Вставьте обезличенный текст. В письмо он не переносится.";
  const topic = field("Довод обращения", "select", "");
  const hint = node("p", "", card);
  hint.className = "muted";
  const comparison = node("div", "", card);
  comparison.className = "comparison";
  const statement = field("Формулировка для ответа", "textarea", "");
  statement.placeholder =
    "Укажите источник, дату и подтверждённое обстоятельство полным предложением";
  const label = node("label", "", card);
  label.className = "reviewCheck";
  const confirm = node("input", "", label);
  confirm.type = "checkbox";
  node("span", "Сверено с документом. Включить формулировку в ответ", label);
  const remove = node("button", "Удалить материал", card);
  remove.className = "link";
  const entry = { card, source, body, statement, confirm, issue: topic };
  materialEntries.push(entry);
  invalidateOpinions();
  function refresh() {
    title.textContent =
      (source.value.trim() || "Новый материал") +
      (confirm.checked ? " · подтверждено" : " · на проверке");
    confirm.disabled = !(
      source.value.trim() &&
      body.value.trim() &&
      statement.value.trim() &&
      topic.value &&
      $("appeal").value.trim()
    );
    const rule = topic.value && inquiryRules.get(+topic.value);
    hint.textContent = rule
      ? "Проверить — " + rule.what + ". " + rule.why
      : "Выберите довод или уточните тему в данных проверки.";
    materialCount();
  }
  let comparisonTimer;
  entry.options = () => {
    const selected = topic.value;
    const ids = new Set(
      analyse()
        .map((r) => r.id)
        .filter((i) => i >= 0),
    );
    if (+$("topic").value >= 0) ids.add(+$("topic").value);
    topic.replaceChildren(new Option("Выберите вопрос", ""));
    for (const id of ids) topic.add(new Option(data[id][0], id));
    if (selected && ids.has(+selected)) topic.value = selected;
    else if (ids.size === 1) topic.selectedIndex = 1;
    else confirm.checked = false;
    compareMaterial(entry, comparison, topic, !selected);
    refresh();
  };
  card.oninput = (e) => {
    invalidateOpinions();
    if (e.target === body || e.target === topic || e.target === source)
      discardSuggestion(entry);
    if (e.target === body || e.target === topic) {
      clearTimeout(comparisonTimer);
      comparison.replaceChildren();
      if (e.target === topic) compareMaterial(entry, comparison, topic, false);
      else
        comparisonTimer = setTimeout(() => {
          if (!card.isConnected) return;
          compareMaterial(entry, comparison, topic, !confirm.checked);
          refresh();
        }, 200);
    }
    if (e.target !== confirm) confirm.checked = false;
    else {
      entry.appeal = $("appeal").value;
      entry.topic = $("topic").value;
    }
    refresh();
    stale();
  };
  remove.onclick = () => {
    if (
      (source.value || body.value || statement.value) &&
      !window.confirm("Удалить материал и его формулировку?")
    )
      return;
    materialEntries.splice(materialEntries.indexOf(entry), 1);
    card.remove();
    invalidateOpinions();
    materialCount();
    stale();
  };
  entry.options();
  card.scrollIntoView({ block: "nearest" });
}
$("materialButton").onclick = () => {
  materialEntries.forEach((entry) => entry.options());
  $("materials").showModal();
};
$("manualMaterial").onclick = () => addMaterial();
$("appeal").addEventListener("input", revokeMaterials);
$("topic").addEventListener("change", revokeMaterials);
$("materialFiles").onchange = async (e) => {
  const version = materialVersion;
  const files = Array.from(e.target.files);
  e.target.value = "";
  const controls = [$("materialFiles"), $("files"), $("materialOcr")];
  controls.forEach((c) => (c.disabled = true));
  const status = $("materialStatus"),
    notes = [];
  try {
    for (const file of files) {
      if (version !== materialVersion) break;
      status.textContent = "Распознавание · " + file.name;
      try {
        const text = (
          await extract(file, status, $("materialOcr").checked)
        ).trim();
        if (version !== materialVersion) break;
        if (!text || text.length > 100000)
          throw Error("Требуется читаемый текст до 100 000 знаков");
        addMaterial(text, file.name);
        notes.push(file.name + " · " + text.length + " знаков");
      } catch (error) {
        notes.push(file.name + " · " + error.message);
      }
    }
  } finally {
    controls.forEach((c) => (c.disabled = false));
    if (worker) {
      worker.terminate();
      worker = null;
    }
    status.textContent = version === materialVersion ? notes.join("\n") : "";
  }
};

// A previously generated draft may still contain a statement that was withdrawn.
let draftMaterials = [];
function syncMaterialExport() {
  const outdated = monitorStale ||
    exportedOpinions.some((t) => !approvedOpinions().includes(t)) ||
    draftMaterials.some((text) => !reviewedStatements().includes(text));
  for (const id of ["copy", "word", "save", "print"]) $(id).disabled = outdated;
  if (outdated)
    $("basis").textContent =
      "Подтверждение сведений изменилось. Сформируйте ответ заново перед выгрузкой.";
}
