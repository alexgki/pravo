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
  const number = [491, 354, 290, 290][i];
  for (const d of catalog) {
    if (
      d.title.startsWith("Постановление Правительства") &&
      d.title.includes(" N " + number + " ")
    )
      link("ПП РФ № " + number, d.url, box);
    if (i === 0 && d.title.includes("27.06.2017 N 22 "))
      link("Пленум ВС № 22", d.url, box);
    if ((i === 0 || i === 3) && d.title.startsWith("ЖК РФ ·"))
      link("ЖК РФ", d.url, box);
  }
}
function render() {
  const list = $("list"),
    q = fold($("query").value.trim());
  list.replaceChildren();
  if (!current) return;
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
  ][i];
  $("sub").textContent = [
    "Подготовьте ответ жителю с опорой на нормы ЖКХ",
    "Федеральная подборка и указатель статей ЖК РФ",
    "Выборка актов Верховного и Конституционного судов РФ",
    "Выберите тему для просмотра текста",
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
page(0);
reset();
