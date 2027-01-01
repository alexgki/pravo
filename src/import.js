const asset = (file) => new URL("vendor/" + file, document.baseURI).href;
const loaded = new Map();
function library(file) {
  if (!loaded.has(file))
    loaded.set(
      file,
      new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = asset(file);
        tag.onload = resolve;
        tag.onerror = () => {
          loaded.delete(file);
          reject(
            Error(
              "Не удалось загрузить модуль. Откройте веб-версию приложения.",
            ),
          );
        };
        document.head.append(tag);
      }),
    );
  return loaded.get(file);
}
let worker;
async function scan(image) {
  await library("tesseract.min.js");
  worker ??= await Tesseract.createWorker("rus", 1, {
    workerPath: asset("worker.min.js"),
    corePath: asset("tesseract-core-lstm.wasm.js"),
    langPath: asset("").replace(/\/$/, ""),
    gzip: true,
    workerBlobURL: false,
    cacheMethod: "none",
  });
  return (await worker.recognize(image)).data.text.trim();
}
async function extract(
  file,
  status = $("progress"),
  force = $("forceScan").checked,
) {
  if (file.size > 20 * 1024 * 1024) throw Error("Размер файла превышает 20 МБ");
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "txt") {
    const t = await file.text();
    return t.includes("�")
      ? new TextDecoder("windows-1251").decode(await file.arrayBuffer())
      : t;
  }
  if (ext === "docx") {
    await library("fflate.js");
    const bytes = fflate.unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) =>
        f.name === "word/document.xml" && f.originalSize < 12000000,
    })["word/document.xml"];
    if (!bytes) throw Error("Не удалось извлечь основной текст DOCX");
    const xml = new DOMParser().parseFromString(
      new TextDecoder().decode(bytes),
      "application/xml",
    );
    return Array.from(xml.getElementsByTagNameNS("*", "p"), (p) =>
      Array.from(p.getElementsByTagNameNS("*", "t"), (n) => n.textContent).join(
        "",
      ),
    ).join("\n");
  }
  if (["png", "jpg", "jpeg"].includes(ext)) return scan(file);
  if (ext !== "pdf") throw Error("Неподдерживаемый тип файла");
  const pdf = await import(asset("pdf.min.mjs"));
  pdf.GlobalWorkerOptions.workerSrc = asset("pdf.worker.min.mjs");
  const documentPdf = await pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;
  const pages = [];
  try {
    if (documentPdf.numPages > 30)
      throw Error("Разделите PDF на части до 30 страниц");
    for (let n = 1; n <= documentPdf.numPages; n++) {
      status.textContent =
        "PDF · страница " + n + " из " + documentPdf.numPages;
      const page = await documentPdf.getPage(n);
      let text = (await page.getTextContent()).items
        .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      if (text.replace(/[^а-яё]/gi, "").length < 12 || force) {
        const c = document.createElement("canvas"),
          v = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: Math.min(3, 2400 / Math.max(v.width, v.height)),
        });
        c.width = viewport.width;
        c.height = viewport.height;
        await page.render({ canvasContext: c.getContext("2d"), viewport })
          .promise;
        text = (await scan(c)) || text;
      }
      pages.push(text || "[Страница " + n + " не распознана]");
      page.cleanup();
    }
    return pages.join("\n\n");
  } finally {
    await documentPdf.destroy();
  }
}
$("files").onchange = async (e) => {
  const files = Array.from(e.target.files);
  if (!files.length) return;
  const notes = [];
  const controls = document.querySelectorAll(
    "#files,#materialFiles,#forceScan,#make,#clearBtn,.example,#appeal",
  );
  controls.forEach((c) => (c.disabled = true));
  try {
    for (const f of files) {
      $("progress").textContent = "Извлечение текста · " + f.name;
      try {
        const text = (await extract(f)).trim();
        if (!text) throw Error("Не удалось распознать текст");
        const next = [$("appeal").value, text].filter(Boolean).join("\n\n");
        if (next.length > 100000)
          throw Error("Суммарный лимит 100 000 знаков. Файл не добавлен.");
        $("appeal").value = next;
        $("appeal").oninput();
        revokeMaterials();
        refreshPlan();
        notes.push(f.name + " · " + text.length + " знаков");
      } catch (err) {
        notes.push(f.name + " · Ошибка загрузки. " + err.message);
      }
    }
  } finally {
    controls.forEach((c) => (c.disabled = false));
    e.target.value = "";
    if (worker) {
      worker.terminate();
      worker = null;
    }
    $("progress").textContent =
      notes.join("\n") +
      "\nСверьте текст с оригиналом, включая приложения, даты и суммы.";
  }
};
$("word").onclick = () =>
  downloadWord($("draft").value, "Проект ответа.docx", "basis");
async function downloadWord(text, filename, status) {
  try {
    await library("fflate.js");
    const str = fflate.strToU8;
    const paras = text
      .split("\n")
      .map((s) => {
        const el = document.createElement("span");
        el.textContent = s;
        return (
          '<w:p><w:r><w:t xml:space="preserve">' +
          el.innerHTML +
          "</w:t></w:r></w:p>"
        );
      })
      .join("");
    const bytes = fflate.zipSync({
      "[Content_Types].xml": str(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      ),
      "_rels/.rels": str(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      ),
      "word/document.xml": str(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          paras +
          "</w:body></w:document>",
      ),
    });
    const a = document.createElement("a");
    a.download = filename;
    a.href = URL.createObjectURL(
      new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  } catch (e) {
    $(status).textContent = "Ошибка экспорта. " + e.message;
  }
}
