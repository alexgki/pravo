const $ = (id) => document.getElementById(id);
$("houses").innerHTML = [
  [34, 82, 50],
  [88, 44, 55],
  [143, 68, 45],
  [201, 19, 66],
  [267, 53, 43],
  [310, 78, 67],
]
  .map(
    ([x, y, w]) =>
      `<path d="M${x} 135V${y}h${w}v${135 - y}z"/><rect x="${x + 4}" y="${y + 5}" width="${w - 8}" height="${126 - y}" fill="url(#win)" stroke="none"/>`,
  )
  .join("");
function reply(d, formal) {
  return (
    (formal
      ? "По существу Вашего обращения сообщаем следующее."
      : "Здравствуйте!") +
    "\n\n" +
    d[5] +
    "\n\nОснование — " +
    d[4] +
    "." +
    (d === data[0] ? "\n\n" + ruling : "")
  );
}
groups.forEach((name, i) => $("group").add(new Option(name, i)));
function filterExamples() {
  const q = fold($("find").value.trim()),
    g = +$("group").value;
  let count = 0;
  document.querySelectorAll(".example").forEach((btn, i) => {
    const d = data[i];
    btn.hidden =
      !!(g && categories[i] !== g) ||
      !fold(d[0] + " " + d[2] + " " + d[4]).includes(q);
    if (!btn.hidden) count++;
  });
  $("total").textContent = count + " / " + data.length;
  $("examples").scrollTop = 0;
}
$("group").onchange = $("find").oninput = filterExamples;
data.forEach((d, i) => {
  $("topic").add(new Option(d[0], i));
  $("examples").insertAdjacentHTML(
    "beforeend",
    `<button class="example" onclick="choose(${i})"><span class="icon"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="${d[7]}"/></svg></span><span><b>${d[0]}</b><small>${d[1]}</small></span><span class="arrow">›</span></button>`,
  );
});
function detect() {
  const s = $("appeal")
    .value.toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^а-я0-9]+/g, " ")
    .trim();
  return s ? data.filter((d) => d[3](s)) : [];
}
function reset() {
  $("danger").hidden = !/запах.{0,10}газ|пахнет газ|утечк.{0,12}газ/i.test(
    $("appeal").value,
  );
  const matches = detect(),
    manual = $("topic").value !== "-1";
  $("topic").options[0].textContent =
    matches.length === 1
      ? "Авто — " + matches[0][0]
      : "Определить автоматически";
  $("hint").textContent = manual
    ? "Тема выбрана вручную. Для автоматического подбора выберите первый пункт."
    : !$("appeal").value.trim()
      ? "Тема появится при вводе текста."
      : matches.length === 1
        ? "Тема определена автоматически. Вы можете изменить её в списке."
        : matches.length
          ? "Найдено несколько тем — " +
            matches.map((d) => d[0]).join(", ") +
            ". Выберите одну для ответа."
          : "Совпадений пока нет. Уточните вопрос или выберите подходящую тему из списка.";
  $("result").hidden = true;
  $("error").textContent = "";
  $("count").textContent = $("appeal").value.length + "/8000";
}
function choose(i) {
  page(0);
  $("appeal").value = data[i]?.[2] || "";
  $("topic").value = -1;
  reset();
  $("appeal").focus();
}
$("clearBtn").onclick = () => choose(-1);
$("appeal").oninput = () => {
  if (!$("appeal").value.trim()) $("topic").value = -1;
  reset();
};
for (let id of ["topic", "tone"]) $(id).oninput = reset;
$("make").onclick = () => {
  let s = $("appeal").value.trim().toLowerCase(),
    matches = detect(),
    d = data[$("topic").value] || (matches.length === 1 && matches[0]);
  if (!s || !d) {
    $("error").textContent = !s
      ? "Введите текст обращения."
      : "Выберите одну тему вручную. Для других вопросов шаблон пока не загружен.";
    return;
  }
  $("basis").textContent = d[0] + ". " + d[6];
  references(data.indexOf(d));
  $("draft").value = reply(d, $("tone").selectedIndex);
  $("result").hidden = false;
  $("result").scrollIntoView({ behavior: "smooth" });
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("draft").value);
    $("copy").textContent = "Скопировано";
  } catch {
    $("draft").select();
    $("copy").textContent = "Нажмите Ctrl+C";
  }
  setTimeout(() => ($("copy").textContent = "Копировать"), 2000);
};
$("save").onclick = () => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([$("draft").value], { type: "text/plain;charset=utf-8" }),
  );
  a.download = "Ответ.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
