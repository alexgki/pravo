// Inputs are inspector attestations, never inferred from the complaint.
let monitorDraft = false, monitorStale = false;
function monitorChanged(clear = false) {
  const box = $("gisCheck");
  if (clear) {
    for (const field of box.querySelectorAll("input,select")) field.value = "";
    const text = normal($("appeal").value);
    box.hidden = !data[30][3](text);
  }
  const absent = $("gisResult").value === "absent";
  $("gisMeasure").hidden = !absent;
  if (!absent) $("gisResponse").value = "";
  $("gisNotice").hidden = $("gisResponse").value !== "issued";
  if ($("gisNotice").hidden) $("gisNumber").value = $("gisIssued").value = "";
  if (monitorDraft && $("draft").value) {
    monitorStale = true;
    syncMaterialExport();
  }
  $("error").textContent = "";
}
function monitorConclusion(formal) {
  const result = $("gisResult").value;
  const day = $("gisDate").value;
  const year = +$("gisYear").value;
  const response = $("gisResponse").value;
  const issued = $("gisIssued").value;
  const number = $("gisNumber").value.trim().replace(/^№\s*/, "");
  const fmt = date => date.split("-").reverse().join(".");
  if (!result) return {error:"Укажите результат мониторинга ГИС ЖКХ. Сведения из жалобы требуют проверки."};
  if (!day || day > todayISO() || !Number.isInteger(year) || year < 2025 || year >= +day.slice(0,4))
    return {error:"Укажите прошедший отчётный год с 2025 года и фактическую дату мониторинга не позднее сегодняшней. Для более ранних периодов требуется отдельная проверка редакции закона."};
  const absent = result === "absent";
  const late = day > (year + 1) + "-03-31";
  if (absent && !response) return {error:"Укажите, объявлено ли предостережение по факту отсутствия отчёта."};
  if (absent && response === "issued") {
    if (!late) return {error:"На дату мониторинга первый квартал ещё не завершён. Отсутствие отчёта не подтверждает просрочку."};
    if (!number || !issued || issued < day || issued > todayISO())
      return {error:"Проверьте номер и дату предостережения. Для этой меры дата должна быть не ранее мониторинга и не позднее сегодняшней."};
  }
  const report = "отчёт управляющей организации о деятельности по управлению Вашим многоквартирным домом за " + year + " год";
  const finding = formal
    ? "По результатам мониторинга ГИС ЖКХ, проведённого " + fmt(day) + ", установлено, что " + report + (absent ? " в системе не размещён." : " размещён в системе.")
    : fmt(day) + " Инспекция проверила сведения в ГИС ЖКХ. На эту дату " + report + (absent ? " в системе отсутствовал." : " был размещён в системе.");
  let conclusion = "Таким образом, на дату мониторинга довод об отсутствии отчёта в ГИС ЖКХ " + (absent ? "подтвердился." : "не подтвердился.");
  if (!absent) conclusion += " Наличие отчёта на указанную дату не позволяет судить о своевременности его размещения без проверки даты публикации.";
  else if (!late) conclusion += " Вместе с тем срок размещения отчёта истекает 31 марта " + (year + 1) + " года. На дату мониторинга этот срок ещё не истёк.";
  else conclusion += " Установленный срок размещения отчёта истёк 31 марта " + (year + 1) + " года.";
  let measure = "";
  if (absent && response === "issued") {
    measure = formal
      ? "Согласно части 1 статьи 8 Федерального закона от 31.07.2020 № 248-ФЗ профилактические мероприятия, направленные на снижение риска причинения вреда (ущерба), имеют приоритет перед контрольными (надзорными) мероприятиями."
      : "По закону меры по предупреждению нарушений имеют приоритет перед контрольными мероприятиями (часть 1 статьи 8 Федерального закона от 31.07.2020 № 248-ФЗ).";
    measure += "\n\nВ связи с выявленными признаками нарушения обязательных требований на основании части 1 статьи 49 указанного Федерального закона управляющей организации объявлено предостережение о недопустимости нарушения обязательных требований от " + fmt(issued) + " № " + number + ".";
  }
  return {finding, conclusion, measure};
}
$("gisCheck").addEventListener("input", () => monitorChanged());
