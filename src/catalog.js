let current = 0;
const fold = (s) => s.toLowerCase().replaceAll("ё", "е").replace(/№\s*/g, "n ");
function node(tag, text, parent) {
  const item = document.createElement(tag);
  item.textContent = text;
  parent.append(item);
  return item;
}
function link(text, url, parent) {
  if ([...parent.querySelectorAll("a")].some((a) => a.textContent === text))
    return;
  const a = node("a", text, parent);
  a.href = url;
  a.target = "_blank";
  a.rel = "noreferrer";
}
function references(i, box = $("links")) {
  for (const [key, n] of [
    ["248-ФЗ", 358750],
    ["59-ФЗ", 59999],
    ["КоАП РФ", 34661],
    ["ГК РФ", 9027],
  ]) {
    if (data[i][4].includes(key))
      link(
        key,
        "https://www.consultant.ru/document/cons_doc_LAW_" + n + "/",
        box,
      );
  }
  const number = [491, 354, 290, 290][i] || data[i][4].match(/№ (\d+)/)?.[1];
  const point = courtPoint(i);
  if (data[i][4].includes("209-ФЗ"))
    link("ГИС ЖКХ ↗", "https://dom.gosuslugi.ru/", box);
  for (const d of catalog) {
    if (data[i][4].includes("209-ФЗ") && d.title.includes(" N 209-ФЗ"))
      link("Закон № 209-ФЗ", d.url, box);
    if (
      d.title.startsWith("Постановление Правительства") &&
      d.title.includes(" N " + number + " ")
    )
      link("ПП РФ № " + number, d.url, box);
    if (
      i === 67 &&
      d.title.startsWith("Постановление Правительства") &&
      / N (354|416) /.test(d.title)
    )
      link("ПП РФ № " + d.title.match(/ N (354|416) /)[1], d.url, box);
    if (point && d.title.includes("27.06.2017 N 22 "))
      link("Пленум ВС № 22 · п. " + point, d.url, box);
    if (data[i][4].includes("ЖК РФ") && d.title.startsWith("ЖК РФ ·"))
      link("ЖК РФ", d.url, box);
  }
}
const guidance = [
  [36, "Что входит в общее имущество"],
  [39, "Кто несёт расходы на содержание дома"],
  [44, "Роль общего собрания"],
  [153, "Обязанность вносить плату"],
  [157, "Как рассчитывается объём услуг"],
  [161, "Задачи управления домом"],
  [166, "Какие работы входят в капремонт"],
  [169, "Кто платит взносы на капремонт"],
];
const practice = [
  [12, "Плата за лифт и другое общее имущество"],
  [14, "Содержание дома"],
  [15, "Минимальный перечень работ"],
  [17, "Повышение платы управляющей организацией"],
  [20, "Снижение платы за некачественные услуги"],
  [22, "Доказательства нарушения качества услуг"],
  [27, "Доли собственников"],
  [32, "Реквизиты квитанции"],
  [37, "Временное отсутствие"],
  [38, "Пени за просрочку"],
  [39, "Уменьшение пеней судом"],
  [40, "Ограничение услуг за долги"],
  [41, "Исковая давность"],
];
const caseNames = {
  "73-КГ26-9-К8": "Плата за отопление помещений жилого дома",
  "51-КГПР25-9-К8": "Выкуп помещения в аварийном доме коридорного типа",
  "309-ЭС25-9580": "Оплата ресурса в специализированном жилом фонде",
  "18-КГ24-10-К4": "Размещение отходов на муниципальной земле",
  "70-КГ24-4-К7": "Права бывшего члена семьи при изъятии жилья",
  "305-ЭС24-20(2)": "Изменение нормативов состава сточных вод",
  "307-ЭС23-21942": "Учёт электроэнергии в аварийных домах",
  "305-ЭС24-351": "Обоснование расчётного способа учёта ресурса",
  "309-ЭС23-23873": "Временная управляющая организация и реестр лицензий",
};
let scope = 4;
function showGuidance(q, list) {
  const bar = $("filters");
  bar.replaceChildren();
  const directory = node("button", "Перечень вопросов", bar);
  directory.setAttribute("aria-pressed", scope === 4);
  directory.onclick = () => {
    scope = 4;
    render();
  };
  ["Все источники", "Нормы ЖК РФ", "Пленум ВС РФ", "Обзоры ВС РФ"].forEach(
    (name, i) => {
      const button = node("button", name, bar);
      button.setAttribute("aria-pressed", i === scope);
      button.onclick = () => {
        scope = i;
        render();
      };
    },
  );
  if (scope === 4) return questionList(q, list);
  for (const [kind, items] of [guidance, practice].entries()) {
    if (scope && scope !== kind + 1) continue;
    for (const [num, name] of items) {
      const doc = catalog.find((d) =>
        kind
          ? d.title.includes("27.06.2017 N 22 ")
          : d.title.startsWith("ЖК РФ Статья " + num + "."),
      );
      const text = doc?.rows.find((r) => r.startsWith((kind ? num : 1) + ". "));
      const label = kind
        ? "Пленум ВС РФ от 27.06.2017 № 22 · п. " + num
        : "ЖК РФ · ст. " + num + " · ч. 1";
      if (!text || !fold(name + " " + label + " " + text).includes(q)) continue;
      const card = node("details", "", list);
      const title = node("summary", name, card);
      node("small", label, title);
      node("p", text, card);
      link("Читать документ полностью ↗", doc.url, card);
    }
  }
  if (scope === 0 || scope === 3) {
    for (const doc of catalog.filter((d) =>
      d.url.includes("/sud/obzor-sudebnoi-"),
    )) {
      let start = 0;
      doc.rows.forEach((row, i) => {
        if (!row.startsWith("Определение N ")) return;
        const text = doc.rows[start];
        start = i + 1;
        const number = row.replace("Определение N ", "");
        const name = caseNames[number] || row;
        if (!fold([doc.title, text, row, name].join(" ")).includes(q)) return;
        const card = node("details", "", list);
        const title = node("summary", name, card);
        node(
          "small",
          row + " · " + doc.title.match(/N [0-9]+ .[0-9]{4}./)?.[0],
          title,
        );
        node("p", text, card);
        link("Открыть обзор ВС РФ ↗", doc.url, card);
      });
    }
  }
  $("stats").textContent =
    "Материалов — " +
    list.childElementCount +
    " · Приведены выдержки. Перед применением проверьте полный текст и редакцию на дату события.";
}
function render() {
  const list = $("list"),
    q = fold($("query").value.trim());
  list.replaceChildren();
  $("filters").hidden = current !== 4;
  $("sampleStyle").hidden = current !== 3;
  if (!current) return;
  if (current === 4) return showGuidance(q, list);
  if (current === 3) {
    data.forEach((d, i) => {
      const text = reply(d, $("sampleTone").selectedIndex === 0);
      if (!fold(d[0] + text).includes(q)) return;
      const card = node("details", "", list);
      node("summary", d[0], card);
      node("p", text, card).style.whiteSpace = "pre-line";
      const btn = node("button", "Открыть пример →", card);
      btn.className = "link";
      btn.onclick = () => {
        choose(i);
        $("tone").selectedIndex = 1 - $("sampleTone").selectedIndex;
      };
    });
  } else
    for (const d of catalog) {
      if (d.kind !== (current === 1 ? "law" : "court")) continue;
      const rows =
        !q || fold(d.title).includes(q)
          ? d.rows
          : d.rows.filter((x) => fold(Array.isArray(x) ? x[0] : x).includes(q));
      if (!rows.length) continue;
      const card = node("details", "", list);
      node("summary", d.title, card);
      link("Открыть источник ↗", d.url, card);
      node("p", "Строк в выборке — " + rows.length, card).className = "muted";
      const reader = node("div", "", card);
      reader.className = "reader";
      card.ontoggle = () => {
        reader.replaceChildren();
        if (card.open)
          for (const r of rows) {
            if (Array.isArray(r)) link(r[0], r[1], node("p", "", reader));
            else node("p", r, reader);
          }
      };
    }
  $("stats").textContent =
    "Найдено документов — " +
    list.childElementCount +
    (current === 3
      ? ""
      : " · Загрузка " +
        checked +
        " · Текстовая выборка. Формулы, таблицы и приложения могут отсутствовать. Сверяйте редакцию и силу акта на дату события по официальной публикации.");
}
function page(i) {
  if (i === 4 && current !== 4) {
    scope = 4;
    guideMatched = false;
    guideGroup = 0;
  }
  current = i;
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("active", i === j));
  $("heading").textContent = [
    "Конструктор ответа",
    "Правовая база",
    "Судебная практика",
    "Шаблоны ответов",
    "Разъяснения законодателя и правоприменителя",
    "Запросы",
    "Правовая экспертиза",
    "Меры реагирования",
    "Рабочий стол инспектора",
  ][i];
  $("sub").textContent = [
    "Внесите текст обращения и выберите стиль письма",
    "Федеральная подборка и указатель статей ЖК РФ",
    "Выборка актов Верховного и Конституционного судов РФ",
    "Выберите тему для просмотра текста",
    "Вопросы по ЖКХ, правовые основания и судебная практика",
    "План сбора сведений по доводам обращения",
    "Проверка материалов и подготовка вывода по каждому вопросу",
    "Проекты документов по выбранному вопросу обращения",
    "Дела, сроки и результаты рассмотрения",
  ][i];
  $("desk").hidden = i !== 8;
  if (i === 8) deskPage();
  const planning = i === 5;
  $("formPage").hidden = !!i && !planning;
  $("formPage").classList.toggle("planning", planning);
  $("plan").hidden = $("returnEditor").hidden = !planning;
  $("library").hidden = !i || i >= 5;
  $("measures").hidden = i !== 7;
  if (i === 7) measurePage();
  $("expertise").hidden = i !== 6;
  if (i === 6) reviewPage();
  if (planning) {
    view(false);
    showPlan();
  }

  $("query").value = "";
  if (i < 5) render();
  scrollTo(0, 0);
}
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => page(i)));
let timer;
$("query").oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(render, 180);
};
filterExamples();
$("sampleTone").onchange = render;
page(0);
reset();
