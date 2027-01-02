// Findings are supplied by the inspector, independently for each detected topic.
const findingLabels = {
  yes: "подтвердился",
  partly: "подтвердился частично",
  no: "не нашёл подтверждения в проверенных материалах",
};
function findingText(id, f, evidence) {
  if (!findingLabels[f.outcome] || !f.reason?.trim() || !f.action ||
      !f.detail?.trim() || !evidence.length) return "";
  const sentence = text => text.trim().replace(/([^.!?»])$/, "$1.");
  return [
    "По вопросу " + matters[id] + " сообщаем следующее.",
    ...new Set(evidence.map(sentence)),
    sentence(f.reason),
    (f.action === "none" ? "Меры реагирования не принимались. " : "") + sentence(f.detail),
    "Таким образом, довод по вопросу " + matters[id] + " " + findingLabels[f.outcome] + ".",
  ].join("\n\n");
}

function findingForm(parent, state, edit) {
  const box = node("div", "", parent);
  box.id = "findingForm";
  const f = state.finding ??= {};
  function field(key, label, options) {
    const wrapper = node("label", label, box);
    const el = node(options ? "select" : "textarea", "", wrapper);
    el.id = "finding-" + key;
    if (options) {
      el.add(new Option("Выберите вариант", ""));
      for (const [value, text] of Object.entries(options)) el.add(new Option(text, value));
    }
    el.value = f[key] || "";
    el.oninput = () => {
      if (key === "action") {
        f.detail = "";
        $("finding-detail").value = "";
      }
      f[key] = el.value;
      edit();
    };
  }
  node("small", "В вывод войдут сверенные формулировки материалов этого вопроса. Для одной темы можно указать обстоятельства в данных проверки.", box);
  field("outcome", "Довод заявителя", findingLabels);
  field("reason", "Правовая оценка. Как норма применяется к проверенным фактам? При частичном подтверждении укажите, в какой части.");
  field("action", "Меры по этому вопросу", {taken:"Приняты", none:"Не принимались"});
  field("detail", "Укажите принятые меры и реквизиты либо объясните причину непринятия мер.");
  node("small", "Предварительный текст для ответа", box);
  return box;
}
