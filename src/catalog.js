let current = 0;
const fold = (s) => s.toLowerCase().replaceAll("ё", "е").replace(/№\s*/g, "n ");
function node(tag, text, parent) {
  const item = document.createElement(tag);
  item.textContent = text;
  parent.append(item);
  return item;
}
function link(text, url, parent) {
  const a = node("a", text, parent);
  a.href = url;
  a.target = "_blank";
  a.rel = "noreferrer";
}
function references(i) {
  const box = $("links");
  box.replaceChildren();
  const number = [491, 354, 290, 290][i] || data[i][4].match(/№ (\d+)/)?.[1];
  const point = data[i][8] || [12, 22, 15, 15][i];
  for (const d of catalog) {
    if (
      d.title.startsWith("Постановление Правительства") &&
      d.title.includes(" N " + number + " ")
    )
      link("ПП РФ № " + number, d.url, box);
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
let scope = 0;
function showGuidance(q, list) {
  const bar = $("filters");
  bar.replaceChildren();
  ["Все материалы", "Нормы ЖК РФ", "Разъяснения ВС РФ"].forEach((name, i) => {
    const button = node("button", name, bar);
    button.setAttribute("aria-pressed", i === scope);
    button.onclick = () => {
      scope = i;
      render();
    };
  });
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
  if (!current) return;
  if (current === 4) return showGuidance(q, list);
  if (current === 3) {
    data.forEach((d, i) => {
      const text = reply(d, false);
      if (!fold(d[0] + text).includes(q)) return;
      const card = node("details", "", list);
      node("summary", d[0], card);
      node("p", text, card).style.whiteSpace = "pre-line";
      const btn = node("button", "Открыть пример →", card);
      btn.className = "link";
      btn.onclick = () => choose(i);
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
  current = i;
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("active", i === j));
  $("heading").textContent = [
    "Конструктор ответа",
    "Правовая база",
    "Судебная практика",
    "Шаблоны ответов",
    "Разъяснения",
  ][i];
  $("sub").textContent = [
    "Подготовьте ответ жителю с опорой на нормы ЖКХ",
    "Федеральная подборка и указатель статей ЖК РФ",
    "Выборка актов Верховного и Конституционного судов РФ",
    "Выберите тему для просмотра текста",
    "Нормы закона и разъяснения Пленума Верховного суда РФ",
  ][i];
  $("formPage").hidden = !!i;
  $("library").hidden = !i;
  $("query").value = "";
  render();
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
page(0);
reset();
