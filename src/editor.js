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
  return composeLetter([data.indexOf(d)], formal);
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
      !fold(d[0] + " " + d[1] + " " + d[2] + " " + d[4]).includes(q);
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
function reset() {
  monitorChanged(true);
  $("danger").hidden = !/запах.{0,10}газ|пахнет газ|утечк.{0,12}газ/i.test(
    $("appeal").value,
  );
  stale();
  $("error").textContent = "";
  $("count").textContent = $("appeal").value.length + "/100000";
}
function choose(i, approved = false) {
  if (
    !approved &&
    (dirty ||
      measureEdited ||
      $("measureText").value ||
      hasAssessment() ||
      materialEntries.length ||
      ($("appeal").value && $("progress").textContent)) &&
    !confirm("Очистить карточку и загруженный текст?")
  )
    return;
  dirty = false;
  forgetMatter();
  clearMeasure();
  clearExpertise();
  monitorDraft = monitorStale = false;
  resetMaterials();
  view(false);
  $("facts").value = "";
  $("topic").value = -1;
  for (const id of [
    "reg",
    "dateIn",
    "action",
    "draft",
    "decision",
    "appealOrder",
    "greeting",
    "subject",
    "agency",
    "signer",
  ])
    $(id).value = "";
  for (const id of ["deadline", "progress", "basis", "links", "evidence"])
    $(id).replaceChildren();
  $("samples").close();
  const planning = current === 5;
  $("appeal").value = data[i]?.[2] || "";
  $("topic").value = -1;
  planKey = null;
  page(planning ? 5 : 0);
  reset();
  $("appeal").focus();
}
$("clearBtn").onclick = () => choose(-1);
$("appeal").oninput = () => {
  if (!$("appeal").value.trim()) {
    $("topic").value = -1;
  }
  reset();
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
