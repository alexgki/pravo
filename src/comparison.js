// Local indicators only. A difference does not establish a violation.
const comparisonIndicators = [
  {
    ids: [1],
    label: "температура воздуха в помещении",
    unit: "°C",
    key: /температур.{0,15}воздух|отоплен|в (комнате|квартире)|батаре/,
    exclude: /горяч.{0,8}вод|гвс|теплоносител|на улице|поверхност|наружн/,
    pattern: /(\d{1,2}(?:[.,]\d+)?)\s*(?:°\s*[сc]?|градус)/giu,
  },
  {
    ids: [13],
    label: "температура горячей воды",
    unit: "°C",
    key: /горяч.{0,8}вод|гвс|точке водоразбора/,
    exclude: /температур.{0,10}воздух/,
    pattern: /(\d{1,2}(?:[.,]\d+)?)\s*(?:°\s*[сc]?|градус)/giu,
  },
  {
    ids: [44, 35, 40, 26],
    label: "площадь помещения",
    unit: "м²",
    key: /площадь (?:жилого |нежилого |моей |общая )?(?:квартир|помещени[яе](?: |$))/,
    pattern: /(\d{1,5}(?:[.,]\d+)?)\s*(?:м²|м2|кв\.?\s*м(?:\.|\s|$))/giu,
  },
  {
    ids: [0, 66, 64],
    label: "начисленная сумма",
    unit: "руб.",
    key: /начисл|взыскан|предъявлен|плата за/,
    pattern: /(\d{1,7}(?:[.,]\d{1,2})?)\s*(?:руб|₽)/giu,
  },
  {
    ids: [3],
    label: "выполнение уборки",
    key: /уборк|подъезд|лестничн/,
    states: [
      [
        /уборк[аиу].{0,14}не (?:проводил|проведен|выполн)|не (?:мыли|убирали|убирают)/,
        "не выполнена",
      ],
      [/уборка (?:была )?(?:выполнена|проведена)/, "выполнена"],
    ],
  },
  {
    ids: [4],
    label: "состояние лифта",
    key: /лифт/,
    states: [
      [/лифт (?:не работает|неисправен|остановлен)/, "не работает"],
      [/лифт (?:работает|исправен|запущен)/, "работает"],
    ],
  },
  {
    ids: [2],
    label: "протечка кровли",
    key: /крыш|кровл/,
    states: [
      [/протеч.{0,18}(?:не обнаруж|не выяв|отсутств)|течи нет/, "не выявлена"],
      [
        /течет крыш|протекает крыш|крыш[аи] (?:течет|протекает)|выявлена протечк/,
        "выявлена",
      ],
    ],
  },
];
function evidenceUnits(text, ids) {
  const units = [];
  for (const raw of text.split(/\n+|(?<=[!?;])\s+|(?<=\.)\s+(?=[А-ЯЁ])/u)) {
    const s = normal(raw);
    if (!s) continue;
    const matches = new Set(ids.filter((i) => data[i][3](s)));
    for (const indicator of comparisonIndicators) {
      if (!indicator.key.test(s) || indicator.exclude?.test(s)) continue;
      for (const id of indicator.ids) {
        if (!ids.includes(id)) continue;
        if (indicator.unit === "руб." && !data[id][3](s)) continue;
        if (indicator.unit === "°C" && !/градус|°/i.test(raw)) continue;
        matches.add(id);
      }
    }
    units.push({ raw: raw.trim(), s, matches });
  }
  return units;
}
function extractIndicators(units, id, indicator) {
  const values = new Map();
  for (const { raw, s, matches } of units) {
    if (
      !matches.has(id) ||
      !indicator.key.test(s) ||
      indicator.exclude?.test(s)
    )
      continue;
    if (
      raw.endsWith("?") ||
      /предстоит|запланир|должн|необходимо|требуется|будет|нужно|следует/.test(
        s,
      )
    )
      continue;
    if (indicator.states) {
      for (const [test, label] of indicator.states)
        if (test.test(s)) {
          values.set(label, raw);
          break;
        }
    } else {
      if (
        /норматив|не менее|не более|допустим|должн|по норме|не ниже|не выше|(?:от|до) \d/.test(
          s,
        )
      )
        continue;
      for (const match of raw.matchAll(indicator.pattern)) {
        const prefix = raw.slice(0, match.index);
        if (/[\d.,−–—-]$|\d\s+$/.test(prefix)) continue;
        if (
          indicator.unit === "руб." &&
          (/за (?:день|месяц|кв)|тариф|копе|за метр/.test(s) ||
            /\d\s*(?:руб|₽)\.?\s*\//i.test(raw))
        )
          continue;
        const value =
          Number(match[1].replace(",", ".")).toLocaleString("ru-RU", {
            maximumFractionDigits: 4,
          }) +
          " " +
          indicator.unit;
        values.set(value, raw);
      }
    }
  }
  return values;
}
function compareMaterial(entry, box, topic, allowSelection) {
  box.replaceChildren();
  const ids = Array.from(topic.options)
    .filter((o) => o.value)
    .map((o) => +o.value);
  const units = evidenceUnits(entry.body.value, ids);
  const matched = ids.filter((i) => units.some((u) => u.matches.has(i)));
  if (allowSelection && matched.length === 1 && !entry.statement.value.trim())
    topic.value = matched[0];
  if (!units.length) return;
  const info = node(
    "div",
    matched.length
      ? "Совпадение по теме · " + matched.map((i) => data[i][0]).join(", ")
      : "Явных совпадений по теме нет. Проверьте связь вручную.",
    box,
  );
  info.className = "matchNote";
  if (!topic.value) return;
  const id = +topic.value;
  const appeal = evidenceUnits($("appeal").value, ids);
  const linked = units.filter((u) => u.matches.has(id));
  const excerpts = node("details", "", box);
  node("summary", "Сопоставить фрагменты", excerpts);
  for (const [label, source] of [
    ["Обращение", appeal],
    ["Документ", linked],
  ]) {
    node("b", label, excerpts);
    const fragments = source.filter((u) => u.matches.has(id));
    node(
      "p",
      fragments
        .slice(0, 4)
        .map((u) => u.raw.slice(0, 450))
        .join("\n") || "Совпадающий фрагмент не найден.",
      excerpts,
    );
  }
  for (const indicator of comparisonIndicators.filter((rule) =>
    rule.ids.includes(id),
  )) {
    const values = extractIndicators(linked, id, indicator);
    if (!values.size) continue;
    const original = extractIndicators(appeal, id, indicator);
    const panel = node("section", "", box);
    node(
      "b",
      indicator.label[0].toUpperCase() + indicator.label.slice(1),
      panel,
    );
    const display = (m) => [...m.keys()].join(", ");
    if (original.size) node("p", "В обращении — " + display(original), panel);
    node("p", "В документе — " + display(values), panel);
    const different =
      original.size &&
      [...new Set([...original.keys(), ...values.keys()])].length > 1;
    if (different || values.size > 1) {
      panel.className = "divergence";
      node(
        "p",
        "Возможное расхождение. Сверьте объект, даты, период и условия проверки. Различие сведений не доказывает нарушение.",
        panel,
      );
    }
    if (values.size !== 1 || original.size > 1) continue;
    const use = node("button", "Предложить формулировку", panel);
    use.className = "link";
    use.onclick = () => {
      if (
        entry.statement.value.trim() &&
        !window.confirm("Заменить текущую формулировку предложенной?")
      )
        return;
      const subject =
        indicator.unit === "руб."
          ? "сумма начисления по вопросу " + matters[id]
          : indicator.label;
      if (indicator.unit) {
        entry.statement.value = original.size
          ? "Согласно обращению, " +
            subject +
            " составляет " +
            display(original).replace(/\.$/, "") +
            ". В представленном документе по этому же показателю указано значение " +
            display(values) +
            "."
          : "Согласно представленному документу, " +
            subject +
            " составляет " +
            display(values).replace(/\.$/, "") +
            ".";
      } else {
        const noun = { 2: "протечка кровли", 3: "уборка подъезда", 4: "лифт" }[
          id
        ];
        entry.statement.value =
          (original.size
            ? "По сведениям заявителя, " + noun + " " + display(original) + ". "
            : "") +
          "Согласно представленному документу, " +
          noun +
          " " +
          display(values) +
          ".";
      }
      entry.suggestion = entry.statement.value;
      entry.statement.dispatchEvent(new Event("input", { bubbles: true }));
      entry.statement.focus();
    };
  }
}
