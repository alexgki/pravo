function courtPoint(id) {
  return (
    data[id][8] ||
    [12, 22, 15, 15][id] ||
    ([11, 12, 13, 14, 15, 16, 18].includes(id) ? 20 : 0)
  );
}
function legalText(id) {
  const ref = data[id][4]
    .replaceAll(" · ", "; ")
    .replaceAll("ЖК РФ", "Жилищного кодекса Российской Федерации")
    .replace(
      /Жилищного кодекса Российской Федерации, ст\. (\d+(?:(?:, |–|-)\d+)*)/g,
      (_, n) => "ст. " + n.trim() + " Жилищного кодекса Российской Федерации",
    )
    .replaceAll("ПП РФ", "постановление Правительства РФ")
    .replaceAll("по постановление", "по постановлению")
    .replace(/Правила № (354|491)/g, (_, n) =>
      n === "354"
        ? "Правила предоставления коммунальных услуг (постановление Правительства РФ от 06.05.2011 № 354)"
        : "Правила содержания общего имущества (постановление Правительства РФ от 13.08.2006 № 491)",
    )
    .replaceAll(
      "Минимальный перечень № 290",
      "Минимальный перечень услуг и работ (постановление Правительства РФ от 03.04.2013 № 290)",
    );
  return ref;
}
const courtMeaning = {
  12: "В плату за содержание жилого помещения входят расходы на техническое обслуживание и текущий ремонт лифта. Лифт относится к общему имуществу дома. Поэтому закон обязывает каждого собственника помещения участвовать в этих расходах независимо от того, пользуется он лифтом или нет.",
  15: "Обязательный минимум работ определяет Правительство РФ. При рассмотрении обращения следует проверить, выполнены ли работы, предусмотренные для данного дома.",
  17: "При проверке повышения платы важно сопоставить сумму в квитанции с порядком расчёта, согласованным в договоре управления.",
  20: "Если качество услуги или продолжительность перерыва нарушают установленные требования, плата может быть снижена. Размер снижения рассчитывается по правилам для конкретной услуги.",
  22: "Отсутствие акта исполнителя не исключает возможности доказать нарушение в суде. Суд оценивает представленные доказательства в совокупности.",
  27: "Доля в праве собственности определяет участие каждого сособственника в расходах. Например, на владельца половины квартиры по общему правилу приходится половина расходов на её содержание.",
  32: "Для сверки платежа следует сопоставить получателя, расчётный месяц и вид услуги в квитанции с данными документа об оплате.",
  37: "За время отъезда обязанность оплачивать содержание дома сохраняется. Для других услуг необходимо проверить условия перерасчёта за период отсутствия.",
  38: "Управляющая организация не вправе по своему усмотрению повысить установленный законом размер пеней.",
};
function courtExcerpt(point) {
  const doc = catalog.find((d) => d.title.includes("27.06.2017 N 22 "));
  const prefix = point + ". ";
  const i = doc?.rows.findIndex((x) => x.startsWith(prefix));
  if (!(i >= 0) || !courtMeaning[point]) return "";
  let quote = doc.rows[i].slice(prefix.length);
  if (point === 12) {
    const end = quote.indexOf(". Отсутствие письменного");
    if (end < 0) return "";
    quote = quote.slice(0, end + 1);
  }
  if (point === 37 && doc.rows[i + 1]?.startsWith("При временном отсутствии"))
    quote += " " + doc.rows[i + 1];
  return quote.endsWith(".") ? quote : "";
}
function composeLetter(ids, formal, fields = {}, details = []) {
  const {
    agency,
    subject,
    greeting,
    reg,
    date,
    decision,
    facts,
    action,
    appealOrder,
    signer,
  } = fields;
  const sections = [];
  if (formal)
    sections.push(
      ...[agency, subject || "О рассмотрении обращения"].filter(Boolean),
    );
  if (greeting) sections.push(greeting.replace(/[!,.]+$/, "") + "!");
  else if (!formal) sections.push("Здравствуйте!");
  const registration = [date, reg && "за № " + reg.replace(/^№\s*/, "")]
    .filter(Boolean)
    .join(" ");
  if (formal) sections.push(formalOpening(ids, registration, fields));
  else if (registration)
    sections.push(
      "Отвечаем на ваше обращение, зарегистрированное " + registration + ".",
    );
  if (facts) sections.push(formal ? facts : "Что удалось установить\n" + facts);
  const management = (fields.passages?.get(28) || []).map(normal);
  const temporary = management.some(municipalAppointment);
  const temporaryOnly =
    temporary &&
    !management.some((t) => /собрани|голосован|смен|поменя/.test(t));
  const temporaryResult =
    "Для проверки полномочий временной управляющей организации необходимо сопоставить решение муниципалитета, срок его действия и сведения реестра лицензий.";
  const included = new Set();
  const norms = new Set(),
    points = new Set();
  for (const id of ids) {
    if (id === 30 && fields.monitor) {
      sections.push(formal ? official[id] : "Управляющая организация обязана до конца марта представить собственникам отчёт за прошлый год и разместить его в ГИС ЖКХ. Это можно сделать и через региональную систему, если она автоматически передаёт отчёт в ГИС ЖКХ (часть 10.1 статьи 161 ЖК РФ).");
      sections.push(fields.monitor.finding);
      continue;
    }
    if (id === 28 && temporary) {
      norms.add("ч. 17 ст. 161 ЖК РФ");
      sections.push(
        formal
          ? "Если способ управления домом не выбран либо не реализован или управляющая организация не определена, в предусмотренных законом случаях орган местного самоуправления определяет управляющую организацию на срок не более одного года."
          : "Если собственники не выбрали способ управления домом или их решение не удалось выполнить, муниципалитет в предусмотренных законом случаях может временно назначить управляющую организацию на срок до одного года.",
      );
      if (temporaryOnly) {
        const position = judicialAnalysis(id, fields.passages, formal);
        if (position) sections.push(position.paragraph);
        continue;
      }
    }
    const point = courtPoint(id);
    if (formal && ids.length > 3)
      sections.push("По вопросу " + matters[id] + ".");
    if (id !== 67 || !formal) norms.add(formal ? legalText(id) : data[id][4]);
    sections.push(formal ? official[id] : data[id][5]);

    if (point && !points.has(point)) {
      points.add(point);
      const quote = courtExcerpt(point);
      if (quote)
        sections.push(
          "В пункте " +
            point +
            " постановления Пленума Верховного Суда Российской Федерации от 27.06.2017 № 22 разъяснено следующее.\n\n«" +
            quote.slice(0, -1) +
            "».\n\n" +
            (point === 12 || formal ? "" : "Что это означает\n") +
            (formal && point === 12
              ? "Расходы на техническое обслуживание и текущий ремонт лифта учитываются в составе платы за содержание жилого помещения."
              : courtMeaning[point]),
        );
    }
    if (formal) sections.push(applicationFor(id));
    if (id === 67) sections.push(...documentAnalysis(fields.passages, formal));
    for (const rule of relevantRules(id, fields.passages)) {
      if (
        formal &&
        id === 0 &&
        !(fields.passages?.get(0) || []).some((t) =>
          /отдельн|дважды|повторн|двойн|строк/.test(normal(t)),
        )
      )
        continue;
      if (included.has(rule)) continue;
      included.add(rule);
      if (rule.ref !== data[id][4]) norms.add(rule.ref);
      sections.push(formal ? (formalEvidence[id] ?? rule.legal) : rule.plain);
    }
    const judgment = judicialAnalysis(id, fields.passages, formal);
    if (judgment && !included.has(judgment.label)) {
      included.add(judgment.label);
      sections.push(judgment.paragraph);
    }
  }
  sections.push(...new Set(details));
  if (norms.size)
    sections.push(
      (formal ? "Правовые основания" : "На чём основан ответ") +
        "\n" +
        [...norms].join(".\n") +
        ".",
    );
  if (fields.monitor?.measure) sections.push(fields.monitor.measure);
  if (action) sections.push("Принятые меры\n" + action);
  if (appealOrder) sections.push("Порядок обжалования\n" + appealOrder);
  const reviewed = fields.opinions?.size;
  // Keep the conclusion for every other issue when only one has been reviewed.
  const outcomes = ids.map(id => {
    if (id === 30 && fields.monitor) return fields.monitor.conclusion;
    if (fields.opinions?.has(id)) return fields.opinions.get(id);
    if (decision) return "";
    if (id === 28 && temporaryOnly) return temporaryResult;
    return (formal && formalResults[id]) || conclusions[data[id][0]];
  });
  if (fields.monitor) outcomes.push(fields.opinions?.get(30));
  outcomes.push(decision);
  const result = [...new Set(outcomes.filter(Boolean))]
    .join(formal || reviewed || fields.monitor ? "\n\n" : " ") || action || facts;
  if (result && (ids.length || decision)) {
    if (!formal) sections.push("Итог\n" + result);
    else if (fields.monitor || decision || reviewed) sections.push(result);
    else if (/^[А-ЯЁ]{2}|^Вы[ ,]|^Ваш/.test(result)) sections.push(result);
    else
      sections.push(
        "Таким образом, " + result[0].toLowerCase() + result.slice(1),
      );
  }
  if (signer) sections.push(signer);
  return sections.join("\n\n");
}
