// Extract mentions only. Keep dates of cited legislation separate from events.
function caseMentions(sources) {
  const months = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(" ");
  const dates = [], fields = [], seen = new Set();
  const patterns = [
    ["Сумма", /(?<![\d.,])[-−+]?(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:₽|руб(?:лей|ля|ль)?\.?(?![а-яё]))(?:\s*\d{1,2}\s*коп\.?)?/giu],
    ["Номер", /(?:№|(?<!\p{L})N)\s*[\p{L}\d]+(?:[-–/_.][\p{L}\d]+)*/gu],
    ["Адрес", /(?<!\p{L})(?:ул\.|улица|улице|проспект|пр-т|пер\.|переулок|шоссе|наб\.)[ \t]*[^,;\n!?]{1,65}?,?\s*(?:д\.|дом(?:а|е)?)\s*\d+[а-яё]?(?:\/\d+)?(?:,?\s*(?:корп\.|корпус|к\.)\s*\d+)?/giu],
    ["Период", /(?<!\p{L})(?:за|с|по|в)\s+(?:январ[ьяе]|феврал[ьяе]|март[ае]?|апрел[ьяе]|ма[йяе]|ию[нл][ьяе]|август[ае]?|сентябр[ьяе]|октябр[ьяе]|ноябр[ьяе]|декабр[ьяе])\s+(?:19|20)\d{2}(?!\d)/giu],
    ["Период", /(?<!\p{L})с\s+\d{1,2}\.\d{1,2}\.\d{4}\s+(?:по|до)\s+\d{1,2}\.\d{1,2}\.\d{4}/giu],
  ];
  for (const [source, text] of sources) {
    function record(list, kind, match, key = "") {
      const start = Math.max(0, match.index - 68);
      const end = match.index + match[0].length + 80;
      const excerpt = (start ? "…" : "") + text.slice(start, end).replace(/\s+/g," ").trim() + (end < text.length ? "…" : "");
      const value = kind + " · " + source + "\n«" + excerpt + "»";
      if (!seen.has(value)) list.push({key, value});
      seen.add(value);
    }
    for (const m of text.matchAll(/(?<!\d)(?:(\d{1,2})[./-](\d{1,2})[./-](\d{4})|(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\s+([а-яё]+)\s+(\d{4}))(?!\d)/giu)) {
      const day = +(m[1] || m[6] || m[7]);
      const month = +(m[2] || m[5] || months.indexOf(m[8]?.toLowerCase()) + 1);
      const year = +(m[3] || m[4] || m[9]);
      if (year < 1900 || year > 2099 || month < 1 || month > 12 ||
          !day || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) continue;
      const key = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0,10);
      const label = key.split("-").reverse().join(".");
      const before = text.slice(Math.max(0, m.index - 100), m.index);
      if (/(?:постановлени|приказ|закон|кодекс|распоряжени)[^.!?\n]{0,80}\sот\s*$/iu.test(before))
        record(fields, "Возможная ссылка на акт · " + label, m);
      else record(dates, label, m, key);
    }
    for (const [name, pattern] of patterns)
      for (const m of text.matchAll(pattern)) record(fields, name + " · " + m[0], m);
  }
  dates.sort((a,b) => a.key.localeCompare(b.key));
  return {dates, fields};
}

function showChronology(report, brief) {
  const sources = [["Обращение", $("appeal").value], ["Данные проверки", $("facts").value]];
  materialEntries.forEach((entry, i) => {
    const name = "Материал " + (i+1) + (entry.issue.value ? "" : " (без привязки)");
    sources.push([name + " · реквизиты", entry.source.value], [name, entry.body.value]);
  });
  const {dates, fields} = caseMentions(sources);
  for (const [title, rows] of [["Хронология", dates], ["Суммы, периоды и реквизиты", fields]]) {
    if (!rows.length) continue;
    const card = node("details", "", report);
    card.className = "caseMentions";
    node("summary", title + " · " + rows.length, card);
    const note = "Упоминания из исходных текстов. Проверьте контекст и принадлежность к делу.";
    node("small", note, card);
    brief.push(title, note, ...rows.map(row => row.value));
    let offset = 0;
    const list = node("div", "", card);
    const more = node("button", "Показать ещё", card);
    more.onclick = () => {
      for (const row of rows.slice(offset, offset + 8)) node("p", row.value, list);
      offset += 8;
      more.hidden = offset >= rows.length;
    };
    more.onclick();
  }
  return dates.length + fields.length;
}
