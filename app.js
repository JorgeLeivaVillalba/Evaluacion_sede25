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

  const out1 = document.getElementById("total-cuadro1");
  const out2 = document.getElementById("total-cuadro2");
  if (out1) out1.textContent = String(total1);
  if (out2) out2.textContent = String(total2);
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
  const { sectionKey, groupName } = options;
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

  try {
    const res = await fetch("datos.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} al cargar datos.json`);

    const data = await res.json();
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
