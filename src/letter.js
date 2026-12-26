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
function officialLetter(ids, fields = {}, details = []) {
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
  const header = [agency, subject || "О рассмотрении обращения"]
    .filter(Boolean)
    .join("\n\n");
  sections.push(header);
  if (greeting) sections.push(greeting.replace(/[!,.]+$/, "") + "!");
  const registration = [date, reg && "за № " + reg.replace(/^№\s*/, "")]
    .filter(Boolean)
    .join(" ");
  sections.push(
    "Ваше обращение" +
      (registration ? ", зарегистрированное " + registration + "," : "") +
      " рассмотрено. По существу поставленных вопросов сообщаем следующее.",
  );
  if (decision) sections.push(decision);
  if (facts) sections.push("Установленные обстоятельства\n" + facts);
  const norms = new Set(),
    points = new Set(),
    body = [];
  for (const id of ids) {
    const point = courtPoint(id);
    norms.add(legalText(id));
    if (point) points.add(point);
    body.push(official[id]);
  }
  if (body.length) {
    if (points.has(12))
      body.push(
        "В пункте 12 постановления Пленума Верховного Суда Российской Федерации от 27.06.2017 № 22 разъяснено, что обязанность по оплате содержания и текущего ремонта общего имущества не зависит от фактического пользования им.",
      );
    const text = [...new Set([...body, ...details])].join("\n\n");
    sections.push(
      (decision || facts || ids.length > 1
        ? "Разъяснения по существу обращения\n"
        : "") + text,
    );
    const other = [...points].filter((n) => n !== 12);
    if (other.length)
      norms.add(
        (other.length > 1 ? "пп. " : "п. ") +
          other.sort((a, b) => a - b).join(", ") +
          " постановления Пленума Верховного Суда Российской Федерации от 27.06.2017 № 22",
      );
    sections.push("Правовые основания\n" + [...norms].join(";\n") + ".");
  }
  if (action) sections.push("Принятые меры\n" + action);
  if (appealOrder) sections.push("Порядок обжалования\n" + appealOrder);
  if (signer) sections.push(signer);
  return sections.join("\n\n");
}
