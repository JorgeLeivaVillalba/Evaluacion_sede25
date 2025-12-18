function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, String(value));
  }
  for (const child of children) {
    node.append(child);
  }
  return node;
}

let loadedData = null;

function getValue(id) {
  const input = document.getElementById(id);
  return (input?.value ?? "").toString().trim();
}

function getSelectedValueByName(name) {
  const selected = document.querySelector(`input[type="radio"][name="${CSS.escape(name)}"]:checked`);
  if (!selected) return null;
  const value = Number(selected.value);
  return Number.isNaN(value) ? null : value;
}

function getObservation(sectionKey, index) {
  const textarea = document.getElementById(`obs-${sectionKey}-${index}`);
  return (textarea?.value ?? "").toString().trim();
}

async function loadImageAsDataUrl(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`No se pudo cargar imagen: ${url}`);
  const blob = await res.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

function buildCategoryTableForPdf(category, selectedScore, observation) {
  const body = [
    [
      { text: "Conducta", style: "tableHeader" },
      { text: "Nota", style: "tableHeader", alignment: "center" },
      { text: "Selección", style: "tableHeader", alignment: "center" },
    ],
  ];

  const preguntas = Array.isArray(category.preguntas) ? category.preguntas : [];
  for (const item of preguntas) {
    const puntos = item?.puntos ?? "";
    const isSelected = selectedScore !== null && Number(puntos) === selectedScore;
    body.push([
      { text: item?.descripcion ?? "" },
      {
        text: String(puntos),
        alignment: "center",
      },
      {
        text: isSelected ? "X" : "",
        alignment: "center",
      },
    ]);
  }

  body.push([
    {
      text: `Observación: ${observation || ""}`,
      colSpan: 3,
      margin: [0, 6, 0, 0],
    },
    {},
    {},
  ]);

  return {
    table: {
      widths: ["*", 50, 70],
      body,
    },
    layout: "lightHorizontalLines",
  };
}

async function generatePdf() {
  try {
    if (!window.pdfMake) {
      alert("PDFMake no está cargado.");
      return;
    }
    if (!loadedData) {
      alert("Todavía no se cargaron los datos (datos.json).");
      return;
    }

  const cuadro1 = Array.isArray(loadedData?.cuadro1) ? loadedData.cuadro1 : [];
  const cuadro2 = Array.isArray(loadedData?.cuadro2) ? loadedData.cuadro2 : [];

  const total1 = sumSelectedScores("cuadro1");
  const total2 = sumSelectedScores("cuadro2");
  const totalGeneral = total1 + total2;

  const evaluado = getValue("evaluado");
  const cargoEvaluado = getValue("cargoEvaluado");
  const evaluador = getValue("evaluador");
  const cargoEvaluador = getValue("cargoEvaluador");
  const dptoUnidad = getValue("dptoUnidad");
  const fecha = getValue("fecha");

  const forta1 = (document.querySelector('input[name="forta1"]')?.value ?? "").toString().trim();
  const forta1Como = (document.querySelector('input[name="forta1_como"]')?.value ?? "").toString().trim();
  const forta1Plazo = (document.querySelector('input[name="forta1_plazo"]')?.value ?? "").toString().trim();
  const forta2 = (document.querySelector('input[name="forta2"]')?.value ?? "").toString().trim();
  const forta2Como = (document.querySelector('input[name="forta2_como"]')?.value ?? "").toString().trim();
  const forta2Plazo = (document.querySelector('input[name="forta2_plazo"]')?.value ?? "").toString().trim();
  const forta3 = (document.querySelector('input[name="forta3"]')?.value ?? "").toString().trim();
  const forta3Como = (document.querySelector('input[name="forta3_como"]')?.value ?? "").toString().trim();
  const forta3Plazo = (document.querySelector('input[name="forta3_plazo"]')?.value ?? "").toString().trim();

  let logoDataUrl = null;
  try {
    logoDataUrl = await loadImageAsDataUrl("./logo.png");
  } catch {
    logoDataUrl = null;
  }

  const content = [];

  if (logoDataUrl) {
    content.push({
      columns: [
        { image: logoDataUrl, width: 60 },
        {
          stack: [
            { text: "Herramienta de Evaluación de Desempeño", style: "title" },
            { text: "Universidad Columbia del Paraguay - sede 25 de Mayo", style: "subtitle" },
          ],
          margin: [10, 6, 0, 0],
        },
      ],
      columnGap: 10,
      margin: [0, 0, 0, 12],
    });
  } else {
    content.push(
      { text: "Herramienta de Evaluación de Desempeño", style: "title" },
      { text: "Universidad Columbia del Paraguay - sede 25 de Mayo", style: "subtitle", margin: [0, 0, 0, 12] }
    );
  }

  content.push({ text: "Datos de la evaluación", style: "h1" });
  content.push({
    table: {
      widths: ["auto", "*", "auto", "*"],
      body: [
        ["Evaluado:", evaluado, "Cargo:", cargoEvaluado],
        ["Evaluador:", evaluador, "Cargo:", cargoEvaluador],
        ["Dpto/Unidad:", dptoUnidad, "Fecha:", fecha],
      ],
    },
    layout: "lightHorizontalLines",
    margin: [0, 0, 0, 12],
  });

  if (cuadro1.length > 0) {
    content.push({ text: "Aspectos Generales", style: "h1" });
    for (let i = 0; i < cuadro1.length; i++) {
      const category = cuadro1[i];
      const selected = getSelectedValueByName(`cuadro1-${i}`);
      const obs = getObservation("cuadro1", i);
      content.push({
        unbreakable: true,
        margin: [0, 0, 0, 10],
        stack: [
          { text: category?.nombre ?? "(Sin nombre)", style: "h2" },
          { ...buildCategoryTableForPdf(category, selected, obs) },
        ],
      });
    }
    /*content.push({
      text: `Puntaje: ${total1} / 45`,
      style: "total",
      margin: [0, 6, 0, 14],
    })*/;
  }

  if (cuadro2.length > 0) {
    content.push({ text: "Aspectos Claves", style: "h1", pageBreak: "before" });
    for (let i = 0; i < cuadro2.length; i++) {
      const category = cuadro2[i];
      const selected = getSelectedValueByName(`cuadro2-${i}`);
      const obs = getObservation("cuadro2", i);
      content.push({
        unbreakable: true,
        margin: [0, 0, 0, 10],
        stack: [
          { text: category?.nombre ?? "(Sin nombre)", style: "h2" },
          { ...buildCategoryTableForPdf(category, selected, obs) },
        ],
      });
    }
    /*content.push({
      text: `Puntaje: ${total2} / 15`,
      style: "total",
      margin: [0, 6, 0, 14],
    })*/;
  }

  content.push({ text: "Resultado final", style: "h1", pageBreak: "before" });
  content.push({
    table: {
      widths: ["*", "*"],
      body: [
        [{ text: "Puntaje total: 60", bold: true }, { text: `Puntaje obtenido: ${totalGeneral}`, bold: true }],
      ],
    },
    layout: "lightHorizontalLines",
    margin: [0, 0, 0, 10],
  });

  content.push({
    table: {
      widths: ["*", "*", "auto"],
      heights: [22, 55, 55, 55],
      body: [
        [
          { text: "Oportunidades de mejora/Fortalecimiento", style: "tableHeader",alignment: "center" },
          { text: "Como", style: "tableHeader" ,alignment: "center" },
          { text: "Plazo", style: "tableHeader",alignment: "center" },
        ],
        [forta1 || " ", forta1Como || " ", forta1Plazo || " "],
        [forta2 || " ", forta2Como || " ", forta2Plazo || " "],
        [forta3 || " ", forta3Como || " ", forta3Plazo || " "],
      ],
    },
    layout: "lightHorizontalLines",
  });

  content.push({
    columns: [
      { text: "Firma del Evaluador", alignment: "left" },
      { text: "Firma del Evaluado", alignment: "right" },
    ],
    margin: [30, 150, 30, 0],
  });

  const docDefinition = {
    pageSize: "A4",
    pageMargins: [40, 40, 40, 40],
    content,
    styles: {
      title: { fontSize: 16, bold: true },
      subtitle: { fontSize: 10, color: "#555555" },
      h1: { fontSize: 13, bold: true, margin: [0, 10, 0, 6] },
      h2: { fontSize: 11, bold: true, margin: [0, 6, 0, 4] },
      tableHeader: { bold: true, fillColor: "#eeeeee" },
      total: { fontSize: 12, bold: true },
    },
    defaultStyle: { fontSize: 10 },
  };

    pdfMake.createPdf(docDefinition).download("Evaluacion_Desempeno.pdf");
  } catch (err) {
    console.error("Error al generar PDF:", err);
    alert("Error al generar PDF: " + (err?.message || String(err)));
  }
}

function sumSelectedScores(sectionKey) {
  const selected = document.querySelectorAll(
    `input[type="radio"][data-section="${sectionKey}"]:checked`
  );
  let total = 0;
  for (const input of selected) {
    const value = Number(input.value);
    if (!Number.isNaN(value)) total += value;
  }
  return total;
}

function updateTotals() {
  const total1 = sumSelectedScores("cuadro1");
  const total2 = sumSelectedScores("cuadro2");
  const totalGeneral = total1 + total2;

  const out1 = document.getElementById("total-cuadro1");
  const out2 = document.getElementById("total-cuadro2");
  const outGeneral = document.getElementById("puntajeObtenido");
  if (out1) out1.textContent = String(total1);
  if (out2) out2.textContent = String(total2);
  if (outGeneral) outGeneral.textContent = String(totalGeneral);
}

function renderSummary(sectionKey, maxScore) {
  const label = sectionKey === "cuadro1" ? "Total de puntos logrados" : "Total de puntos logrados";

  return el("div", { class: "summary" }, [
    el("div", { class: "summary-title", text: label }),
    el("div", { class: "summary-value" }, [
      el("span", { id: `total-${sectionKey}`, text: "0" }),
      document.createTextNode(` / ${maxScore}`),
    ]),
  ]);
}

function renderCategory(category, options) {
  const { sectionKey, groupName, categoryIndex } = options;
  const title = el("h2", { text: category.nombre || "(Sin nombre)" });

  const table = el("table");
  const thead = el("thead");
  const headerRow = el("tr", {}, [
    el("th", { text: "Conducta" }),
    el("th", { class: "score", text: "Nota" }),
  ]);
  thead.append(headerRow);

  const tbody = el("tbody");

  const preguntas = Array.isArray(category.preguntas) ? category.preguntas : [];
  for (const item of preguntas) {
    const radio = el("input", {
      type: "radio",
      name: groupName,
      value: item.puntos ?? "",
      "data-section": sectionKey,
    });
    radio.addEventListener("change", updateTotals);

    const row = el("tr", {}, [
      el("td", { text: item.descripcion ?? "" }),
      el("td", { class: "score" }, [
        radio,
        document.createTextNode(` ${item.puntos ?? ""}`),
      ]),
    ]);
    tbody.append(row);
  }

  const observacionInput = el("textarea", {
    class: "observacion-input",
    rows: "2",
    placeholder: "Escriba una observación...",
  });
  if (typeof categoryIndex === "number") {
    observacionInput.id = `obs-${sectionKey}-${categoryIndex}`;
  }

  const observacionCell = el(
    "td",
    { class: "observacion-cell", colspan: "2" },
    [el("div", { class: "observacion-title", text: "Observación:" }), observacionInput]
  );

  const observacionRow = el("tr", {}, [observacionCell]);
  tbody.append(observacionRow);

  table.append(thead, tbody);

  return el("section", { class: "category" }, [title, table]);
}

function findAspectosClavesHeading() {
  const headings = document.querySelectorAll("h1");
  for (const h of headings) {
    if (h.textContent?.trim() === "Aspectos Claves") return h;
  }
  return null;
}

async function main() {
  const app = document.getElementById("tablajson");
  const status = document.getElementById("status");

  const btnPdf = document.getElementById("btnPdf");
  btnPdf?.addEventListener("click", () => {
    void generatePdf();
  });

  try {
    const res = await fetch("datos.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} al cargar datos.json`);

    const data = await res.json();
    loadedData = data;
    const cuadro1 = Array.isArray(data?.cuadro1) ? data.cuadro1 : [];
    const cuadro2 = Array.isArray(data?.cuadro2) ? data.cuadro2 : [];

    status?.remove();

    if (cuadro1.length === 0 && cuadro2.length === 0) {
      app.append(
        el("div", {
          class: "error",
          text: "No se encontró 'cuadro1' ni 'cuadro2' (o están vacíos) en datos.json.",
        })
      );
      return;
    }

    for (let i = 0; i < cuadro1.length; i++) {
      const category = cuadro1[i];
      app.append(
        renderCategory(category, {
          sectionKey: "cuadro1",
          groupName: `cuadro1-${i}`,
          categoryIndex: i,
        })
      );
    }

    if (cuadro1.length > 0) {
      app.append(renderSummary("cuadro1", 45));
    }

    if (cuadro2.length > 0) {
      const anchor = findAspectosClavesHeading();
      const container = el("div", { id: "cuadro2" });

      if (anchor && anchor.parentElement) {
        anchor.insertAdjacentElement("afterend", container);
      } else {
        (document.querySelector("main") ?? document.body).append(container);
      }

      for (let i = 0; i < cuadro2.length; i++) {
        const category = cuadro2[i];
        container.append(
          renderCategory(category, {
            sectionKey: "cuadro2",
            groupName: `cuadro2-${i}`,
            categoryIndex: i,
          })
        );
      }

      container.append(renderSummary("cuadro2", 15));
    }

    updateTotals();

  } catch (err) {
    status?.remove();
    app.append(
      el("div", {
        class: "error",
        text:
          "No se pudo cargar datos.json. Abrí INDEX.HTML desde un servidor local (no doble click). Error: " +
          (err?.message || String(err)),
      })
    );
  }
}

main();
