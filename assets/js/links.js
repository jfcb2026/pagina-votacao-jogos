initPage("links.html");


let links = loadStore("links");
let colunas = loadStore("colunasLinks");
let editingLink = {};

function reloadFromStore() {
  links = loadStore("links");
  colunas = loadStore("colunasLinks");
}

function persist() { saveStore("links", links); }

function coreCol() { return colunas.find(c => c.core) || colunas[0]; }

function normalizeLinkUrl(valor) {
  const v = (valor || "").trim();
  if (!v) return v;
  return /^https?:\/\//i.test(v) ? v : "https://" + v;
}

function pareceLink(valor) {
  return /^(https?:\/\/)?[^\s]+\.[^\s]+$/i.test((valor || "").trim());
}

function renderColCell(c, item, idx) {
  const val = item[c.id] ?? "";
  if (c.id === "link" && !editingLink[idx] && pareceLink(val)) {
    return `
      <td>
        <div class="link-cell">
          <button type="button" class="small link-open-btn" data-idx="${idx}">Abrir Link${EXTERNAL_LINK_ICON}</button>
          <button type="button" class="icon-btn link-edit-btn" data-idx="${idx}" title="Editar link">${EDIT_ICON}</button>
        </div>
      </td>
    `;
  }
  const extra = c.id === "link" ? ` class="link-input" data-idx="${idx}" placeholder="Cola aqui o link"` : "";
  return `<td><input type="text" data-field="${c.id}"${extra} value="${escapeHtml(val)}"></td>`;
}

function importHintText() {
  return     `A importação de Excel acrescenta links novos e atualiza os existentes (por "${coreCol().label}"). Usa estes cabeçalhos na 1ª linha da folha: ${colunas.map(c => c.label).join(", ")}.`;
}

function renderHead() {
  const table = document.getElementById("links-table");
  let colgroup = table.querySelector("colgroup");
  if (!colgroup) {
    colgroup = document.createElement("colgroup");
    table.insertBefore(colgroup, table.firstChild);
  }
  colgroup.innerHTML = colunas.map(() => `<col style="width:330px">`).join("") +
    `<col class="col-actions" style="width:108px">`;

  document.getElementById("table-head").innerHTML =
    colunas.map(c => `<th${c.id === "link" ? " class=\"text-center\"" : ""}>${escapeHtml(c.label)}</th>`).join("") +
    `<th class="col-actions"></th>`;
}

function render() {
  renderHead();
  const body = document.getElementById("table-body");
  body.innerHTML = links.map((l, i) => `
    <tr data-idx="${i}">
      ${colunas.map(c => renderColCell(c, l, i)).join("")}
      <td class="col-actions">
        <button class="small danger remove-btn" data-idx="${i}">Remover${TRASH_ICON}</button>
      </td>
    </tr>
  `).join("");

  body.querySelectorAll("input").forEach(input => {
    input.addEventListener("input", () => {
      const idx = Number(input.closest("tr").dataset.idx);
      links[idx][input.dataset.field] = input.value;
      persist();
    });
  });

  body.querySelectorAll(".link-input").forEach(input => {
    function sair() {
      const idx = Number(input.dataset.idx);
      if (pareceLink(links[idx].link)) {
        delete editingLink[idx];
        render();
      }
    }
    input.addEventListener("blur", sair);
    input.addEventListener("keydown", e => { if (e.key === "Enter") input.blur(); });
  });

  body.querySelectorAll(".link-open-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const url = normalizeLinkUrl(links[Number(btn.dataset.idx)].link);
      if (url) window.open(url, "_blank", "noopener");
    });
  });

  body.querySelectorAll(".link-edit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      editingLink[idx] = true;
      render();
      const input = body.querySelector(`.link-input[data-idx="${idx}"]`);
      if (input) input.focus();
    });
  });

  body.querySelectorAll(".remove-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      if (!confirm(`Remover "${links[idx][coreCol().id]}"?`)) return;
      links.splice(idx, 1);
      editingLink = {};
      persist();
      render();
    });
  });

  initColumnResize(document.getElementById("links-table"), "colWidthsLinks");
  syncTableWidth();
}

function syncTableWidth() {
  const table = document.getElementById("links-table");
  const cols = table.querySelectorAll("colgroup col");
  let total = 0;
  cols.forEach(col => { total += parseFloat(col.style.width) || 0; });
  if (total > 0) table.style.width = total + "px";
}

document.getElementById("add-link-btn").addEventListener("click", () => {
  openFormModal({
    title: "Novo Link",
    fields: colunas.map(c => ({ id: c.id, label: c.label, required: c.core })),
    submitLabel: "Adicionar",
    importar: { hint: importHintText(), onClick: () => document.getElementById("import-input").click() },
    onSubmit: dados => {
      const novo = {};
      colunas.forEach(c => novo[c.id] = dados[c.id] || "");
      links.push(novo);
      persist();
      render();
    }
  });
});


document.getElementById("import-input").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  closeAllModals();
  readExcelFile(file, rows => {
    const core = coreCol();
    rows.forEach(row => {
      const nome = String(row[core.label] ?? row[core.id] ?? "").trim();
      if (!nome) return;
      let target = links.find(l => String(l[core.id] ?? "").trim().toLowerCase() === nome.toLowerCase());
      if (!target) {
        target = {};
        colunas.forEach(c => target[c.id] = "");
        links.push(target);
      }
      colunas.forEach(c => {
        if (c.id === core.id) { target[c.id] = nome; return; }
        const val = String(row[c.label] ?? row[c.id] ?? "");
        if (val) target[c.id] = val;
      });
    });
    persist();
    render();
    e.target.value = "";
  });
});

render();
