initPage("backoffice.html");

document.getElementById("add-member-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("add-col-habituais-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("add-col-nao-jogados-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("add-col-wishlist-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("add-col-eventos-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("add-col-links-btn").innerHTML = `Adicionar${PLUS_ICON}`;
document.getElementById("clear-historico-btn").innerHTML = `Limpar Histórico${TRASH_ICON}`;
document.getElementById("clear-reactions-btn").innerHTML = `Limpar reações (Likes/Dislikes)${REFRESH_ICON}`;
document.getElementById("empty-wishlist-btn").innerHTML = `Esvaziar lista da Wishlist${TRASH_ICON}`;
document.getElementById("empty-habituais-btn").innerHTML = `Esvaziar Jogos Habituais${TRASH_ICON}`;
document.getElementById("empty-nao-jogados-btn").innerHTML = `Esvaziar Jogos ainda não jogados${TRASH_ICON}`;
document.getElementById("empty-links-btn").innerHTML = `Esvaziar Links${TRASH_ICON}`;
document.getElementById("save-password-btn").innerHTML = `Guardar Alterações${SAVE_ICON}`;

function syncPasswordFieldWidths() {
  const btn = document.getElementById("save-password-btn");
  const w = btn.getBoundingClientRect().width;
  if (!w) return;
  ["old-password", "new-password"].forEach(id => {
    document.getElementById(id).style.width = w + "px";
  });
}
syncPasswordFieldWidths();
window.addEventListener("resize", syncPasswordFieldWidths);
document.getElementById("save-site-name-btn").innerHTML = `Guardar${SAVE_ICON}`;
document.getElementById("save-horario-jogo-btn").innerHTML = `Guardar${SAVE_ICON}`;
document.getElementById("sync-push-btn").innerHTML = `Enviar dados deste browser para a Nuvem${CLOUD_UPLOAD_ICON}`;
function syncToggleLabel() {
  return isCloudSyncPaused()
    ? `Retomar Ligação com a Nuvem${UNLOCK_ICON}`
    : `Parar Ligação com a Nuvem${STOP_ICON}`;
}
function atualizarBotaoSyncToggle() {
  const btn = document.getElementById("sync-toggle-btn");
  btn.innerHTML = syncToggleLabel();
  btn.classList.toggle("danger", !isCloudSyncPaused());
}
atualizarBotaoSyncToggle();
document.getElementById("export-backup-btn").innerHTML = `Exportar Backup${EXPORT_ICON}`;
document.getElementById("import-backup-btn").innerHTML = `Importar Backup${IMPORT_ICON}`;
document.getElementById("force-unlock-votacao-btn").innerHTML = `Forçar Desbloqueio da Votação${UNLOCK_ICON}`;
document.getElementById("clear-votacao-atual-btn").innerHTML = `Reiniciar Votação Atual${ROTATE_ICON}`;
document.getElementById("reset-votacao-dia-btn").innerHTML = `Reiniciar Votação do Dia${ROTATE_ICON}`;

function atualizarEstadoLigacao() {
  const dot = document.getElementById("sync-status-dot");
  const label = document.getElementById("sync-status-label");
  if (!dot || !label) return;

  if (isCloudSyncPaused()) {
    dot.className = "status-dot status-dot-gray";
    label.textContent = "Ligação interrompida";
    return;
  }
  if (typeof firebase === "undefined" || !firebase.apps || !firebase.apps.length) {
    dot.className = "status-dot status-dot-red";
    label.textContent = "Sincronização não configurada neste site";
    return;
  }
  if (!navigator.onLine) {
    dot.className = "status-dot status-dot-red";
    label.textContent = "Sem ligação à internet";
    return;
  }
  if (_cloudReady) {
    dot.className = "status-dot status-dot-green";
    label.textContent = "Ligado à Nuvem";
    return;
  }
  dot.className = "status-dot status-dot-orange";
  label.textContent = "A ligar à Nuvem...";
}
atualizarEstadoLigacao();
setInterval(atualizarEstadoLigacao, 2000);
window.addEventListener("online", atualizarEstadoLigacao);
window.addEventListener("offline", atualizarEstadoLigacao);

document.getElementById("sync-push-btn").addEventListener("click", () => {
  const msg = document.getElementById("sync-msg");
  if (typeof firebase === "undefined") {
    msg.textContent = "A sincronização não está configurada neste site.";
    return;
  }
  if (isCloudSyncPaused()) {
    msg.textContent = "A ligação com a Nuvem está interrompida. Clica em \"Retomar Ligação com a Nuvem\" primeiro.";
    return;
  }
  if (!_cloudReady) {
    msg.textContent = "Ainda a ligar à Nuvem, tenta novamente daqui a alguns segundos.";
    return;
  }
  pushAllToCloud();
  msg.textContent = "Dados enviados para a Nuvem.";
});

document.getElementById("sync-toggle-btn").addEventListener("click", () => {
  const msg = document.getElementById("sync-msg");
  if (isCloudSyncPaused()) {
    resumeCloudSync();
    return;
  }
  if (!confirm("Isto interrompe a sincronização com a Nuvem neste browser: as alterações feitas aqui deixam de ser enviadas ou recebidas até retomares. Continuar?")) return;
  pauseCloudSync();
  atualizarBotaoSyncToggle();
  msg.textContent = "Ligação com a Nuvem interrompida neste browser.";
  atualizarEstadoLigacao();
});

document.getElementById("site-name-input").value = loadStore("nomeSite");
document.getElementById("save-site-name-btn").addEventListener("click", () => {
  const val = document.getElementById("site-name-input").value.trim();
  if (!val) { document.getElementById("site-name-msg").textContent = "Escreve um nome."; return; }
  saveStore("nomeSite", val);
  document.getElementById("site-name-msg").textContent = "Nome atualizado.";
});

function renderThemes() {
  const activo = getActiveTheme();
  const wrap = document.getElementById("theme-groups");
  wrap.innerHTML = THEME_GROUPS.map(g => `
    <div class="theme-group">
      <h3 class="theme-group-title">${escapeHtml(g.label)}</h3>
      <div class="theme-grid">
        ${THEMES.filter(t => t.group === g.id).map(t => `
          <button type="button" class="theme-swatch ${t.id === activo ? "active" : ""}" data-theme-id="${t.id}">
            <span class="theme-swatch-dots">
              ${t.colors.map(c => `<span style="background:${c}"></span>`).join("")}
            </span>
            <span class="theme-swatch-label">
              <strong>${escapeHtml(t.label)}</strong>
              <span class="theme-swatch-tag">${escapeHtml(t.tag)}</span>
            </span>
          </button>
        `).join("")}
      </div>
    </div>
  `).join("");

  wrap.querySelectorAll(".theme-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.themeId;
      saveStore("tema", id);
      applyTheme(id);
      renderThemes();
    });
  });
}

renderThemes();

function renderSeasonalTheme() {
  const activo = getActiveSeasonalTheme();
  const wrap = document.getElementById("seasonal-theme-options");
  wrap.innerHTML = `
    <div class="theme-grid">
      ${SEASONAL_THEMES.map(t => `
        <button type="button" class="theme-swatch theme-swatch-center ${t.id === activo ? "active" : ""}" data-season-id="${t.id}">
          <span class="theme-swatch-label">
            <strong>${t.icon ? t.icon + " " : ""}${escapeHtml(t.label)}</strong>
          </span>
        </button>
      `).join("")}
    </div>
  `;

  wrap.querySelectorAll(".theme-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.seasonId;
      saveStore("temaSazonal", id);
      applySeasonalTheme(id);
      updateSeasonalMusic();
      renderSeasonalTheme();
    });
  });

  renderSeasonalMusic();
}

function renderSeasonalMusic() {
  const wrap = document.getElementById("seasonal-music-options");
  const tema = SEASONAL_THEMES.find(t => t.id === getActiveSeasonalTheme());
  if (!tema || !tema.tracks || !tema.tracks.length) {
    wrap.innerHTML = "";
    return;
  }
  const activa = loadStore("musicaSazonal");
  const opcoes = [{ id: "nenhuma", title: "Sem música" }].concat(tema.tracks);
  const escolhida = tema.tracks.find(t => t.id === activa);
  wrap.innerHTML = `
    <h3 class="theme-group-title">Música</h3>
    <div class="theme-grid">
      ${opcoes.map(o => `
        <button type="button" class="theme-swatch theme-swatch-center ${o.id === activa || (o.id === "nenhuma" && !escolhida) ? "active" : ""}" data-music-id="${o.id}">
          <span class="theme-swatch-label">
            <strong>${o.id === "nenhuma" ? "🔇 " : "♪ "}${escapeHtml(o.title)}</strong>
          </span>
        </button>
      `).join("")}
    </div>
    <p class="hint">A música só começa depois de cada pessoa carregar no botão do leitor (canto inferior direito) e pode ser silenciada a qualquer momento.</p>
  `;

  wrap.querySelectorAll(".theme-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      saveStore("musicaSazonal", btn.dataset.musicId);
      updateSeasonalMusic();
      renderSeasonalMusic();
    });
  });
}

renderSeasonalTheme();

document.getElementById("save-password-btn").addEventListener("click", async () => {
  const oldInput = document.getElementById("old-password");
  const newInput = document.getElementById("new-password");
  const msg = document.getElementById("password-msg");
  const oldVal = oldInput.value;
  const newVal = newInput.value;

  if (!oldVal) { msg.textContent = "Escreve a password atual."; return; }
  if (!newVal) { msg.textContent = "Escreve a nova password."; return; }

  msg.textContent = "A verificar...";
  const correta = await verifyActivePassword(oldVal);
  if (!correta) { msg.textContent = "Password atual incorreta."; return; }

  await setActivePassword(newVal);
  oldInput.value = "";
  newInput.value = "";
  msg.textContent = "Password atualizada.";
});

let membros = loadStore("membros");

function renderMembers() {
  const list = document.getElementById("member-list");
  list.innerHTML = membros.map((m, i) => `
    <span class="type-chip">
      <button type="button" class="avatar-btn" data-idx="${i}" title="Escolher avatar" aria-label="Escolher avatar de ${escapeHtml(m)}">${avatarSvg(getAvatarId(m), 26)}</button>
      <input type="text" class="member-name-input" data-idx="${i}" value="${escapeHtml(m)}" style="border:none;background:transparent;color:inherit;width:120px;padding:0">
      <button class="remove-member-btn" data-idx="${i}">x</button>
    </span>
  `).join("");

  list.querySelectorAll(".member-name-input").forEach(input => {
    input.addEventListener("change", () => {
      const idx = Number(input.dataset.idx);
      const oldName = membros[idx];
      const newName = input.value.trim();
      if (!newName) { input.value = oldName; return; }
      if (newName === oldName) return;
      if (membros.includes(newName)) { alert("Já existe um membro com esse nome."); input.value = oldName; return; }
      membros[idx] = newName;
      saveStore("membros", membros);
      renameMemberEverywhere(oldName, newName);
    });
  });

  list.querySelectorAll(".avatar-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const nome = membros[Number(btn.dataset.idx)];
      openAvatarPicker(nome, id => {
        setAvatarId(nome, id);
        renderMembers();
      });
    });
  });

  list.querySelectorAll(".remove-member-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      const name = membros[idx];
      if (!confirm(`Remover o membro "${name}"? Os seus votos/reações/respostas também são removidos.`)) return;
      membros.splice(idx, 1);
      saveStore("membros", membros);
      removeMemberEverywhere(name);
      renderMembers();
    });
  });
}

document.getElementById("add-member-btn").addEventListener("click", () => {
  const input = document.getElementById("new-member");
  const name = input.value.trim();
  if (!name) return;
  if (membros.includes(name)) { alert("Esse membro já existe."); return; }
  membros.push(name);
  saveStore("membros", membros);
  input.value = "";
  renderMembers();
});

renderMembers();

let diaSemanaJogo = loadStore("diaSemanaJogo");

function renderDiaJogo() {
  const select = document.getElementById("dia-jogo-select");
  select.innerHTML = WEEKDAY_NAMES.map((nome, i) => `<option value="${i}" ${i === diaSemanaJogo ? "selected" : ""}>${nome}</option>`).join("");
}

document.getElementById("dia-jogo-select").addEventListener("change", e => {
  diaSemanaJogo = Number(e.target.value);
  saveStore("diaSemanaJogo", diaSemanaJogo);
  if (diaExtraJogo === diaSemanaJogo) {
    diaExtraJogo = -1;
    saveStore("diaExtraJogo", diaExtraJogo);
  }
  renderDiaExtra();
});

renderDiaJogo();

let diaExtraJogo = Number(loadStore("diaExtraJogo"));
if (!Number.isInteger(diaExtraJogo)) diaExtraJogo = -1;

function renderDiaExtra() {
  const select = document.getElementById("dia-extra-select");
  select.innerHTML = `<option value="-1" ${diaExtraJogo === -1 ? "selected" : ""}>Nenhum</option>` +
    WEEKDAY_NAMES.map((nome, i) => i === diaSemanaJogo ? "" :
      `<option value="${i}" ${i === diaExtraJogo ? "selected" : ""}>${nome}</option>`).join("");
}

document.getElementById("dia-extra-select").addEventListener("change", e => {
  diaExtraJogo = Number(e.target.value);
  saveStore("diaExtraJogo", diaExtraJogo);
});

renderDiaExtra();

document.getElementById("horario-jogo-input").value = loadStore("horarioJogo");
document.getElementById("save-horario-jogo-btn").addEventListener("click", () => {
  const val = document.getElementById("horario-jogo-input").value.trim();
  if (!val) { document.getElementById("horario-jogo-msg").textContent = "Escreve um horário."; return; }
  saveStore("horarioJogo", val);
  document.getElementById("horario-jogo-msg").textContent = "Horário atualizado.";
});

let votacao = loadStore("votacaoSemanal");

function renderSlots() {
  document.getElementById("slot-count").textContent = `${votacao.slots} jogo${votacao.slots === 1 ? "" : "s"} por membro`;
  const locked = !!votacao.validado;
  document.getElementById("add-slot-btn").disabled = locked;
  document.getElementById("remove-slot-btn").disabled = locked || votacao.slots <= 1;
  const msg = document.getElementById("slot-msg");
  msg.className = locked ? "login-error" : "hint";
  msg.textContent = locked
    ? "Não é possível alterar os slots enquanto a votação estiver validada. Reinicia os votos na Votação Semanal primeiro."
    : "";
}

function blockIfValidado() {
  if (!votacao.validado) return false;
  renderSlots();
  return true;
}

document.getElementById("add-slot-btn").addEventListener("click", () => {
  if (blockIfValidado()) return;
  votacao.slots += 1;
  Object.keys(votacao.votos).forEach(m => votacao.votos[m].push(""));
  saveStore("votacaoSemanal", votacao);
  renderSlots();
});

document.getElementById("remove-slot-btn").addEventListener("click", () => {
  if (blockIfValidado()) return;
  if (votacao.slots <= 1) return;
  if (!confirm("Remover o último slot de jogo? Os votos aí colocados perdem-se.")) return;
  votacao.slots -= 1;
  Object.keys(votacao.votos).forEach(m => votacao.votos[m] = votacao.votos[m].slice(0, votacao.slots));
  saveStore("votacaoSemanal", votacao);
  renderSlots();
});

renderSlots();

document.getElementById("force-unlock-votacao-btn").addEventListener("click", () => {
  votacao = loadStore("votacaoSemanal");
  historicoVencedores = loadStore("historicoVencedores");
  const msg = document.getElementById("force-unlock-msg");
  if (!vencedorVotacaoAtual(votacao)) {
    msg.textContent = "Só é possível forçar o desbloqueio quando a votação atual já tem um vencedor anunciado.";
    return;
  }
  if (!confirm("Forçar o desbloqueio da votação atual? O vencedor anunciado é retirado do histórico e a tabela volta a ficar editável. Os votos dados até agora são mantidos, para poderem ser corrigidos.")) return;
  const retirado = retirarVencedorAtualDoHistorico();
  votacao.validado = false;
  votacao.confirmado = false;
  votacao.vencedorSorteado = null;
  votacao.historicoId = null;
  saveStore("votacaoSemanal", votacao);
  renderSlots();
  msg.textContent = retirado
    ? `Votação desbloqueada e "${retirado}" retirado do histórico. Os votos foram mantidos.`
    : "Votação desbloqueada. Os votos foram mantidos.";
});

function vencedorVotacaoAtual(v) {
  if (!v.confirmado) return null;
  if (v.vencedorSorteado) return v.vencedorSorteado;
  const counts = {};
  Object.values(v.votos || {}).forEach(votos => votos.forEach(j => { if (j) counts[j] = (counts[j] || 0) + 1; }));
  const ranking = Object.entries(counts).sort((x, y) => y[1] - x[1]);
  if (!ranking.length) return null;
  const empatados = ranking.filter(([, n]) => n === ranking[0][1]);
  return empatados.length === 1 ? empatados[0][0] : null;
}

function retirarVencedorAtualDoHistorico() {
  const vencedor = vencedorVotacaoAtual(votacao);
  if (!vencedor) return null;
  let idx = votacao.historicoId ? historicoVencedores.findIndex(h => h.id === votacao.historicoId) : -1;
  if (idx < 0 && !votacao.historicoId) {
    const ultimo = historicoVencedores.length - 1;
    if (ultimo >= 0 && historicoVencedores[ultimo].vencedor === vencedor) idx = ultimo;
  }
  if (idx < 0) return null;
  historicoVencedores.splice(idx, 1);
  saveStore("historicoVencedores", historicoVencedores);
  renderHistorico();
  return vencedor;
}

document.getElementById("clear-votacao-atual-btn").addEventListener("click", () => {
  if (!confirm("Reiniciar a votação atual? Todos os votos desta ronda são apagados e, se o vencedor já tiver sido anunciado, é também retirado do histórico. Os vencedores de votações anteriores não são afetados.")) return;
  votacao = loadStore("votacaoSemanal");
  historicoVencedores = loadStore("historicoVencedores");

  const retirado = retirarVencedorAtualDoHistorico();

  votacao.validado = false;
  votacao.confirmado = false;
  votacao.vencedorSorteado = null;
  votacao.historicoId = null;
  votacao.desempate = null;
  Object.keys(votacao.votos).forEach(m => {
    votacao.votos[m] = votacao.votos[m].map(() => "");
  });
  if (votacao.naoVouJogar) Object.keys(votacao.naoVouJogar).forEach(m => { votacao.naoVouJogar[m] = false; });
  saveStore("votacaoSemanal", votacao);
  renderSlots();
  document.getElementById("clear-votacao-atual-msg").textContent = retirado
    ? `Votação atual reiniciada e "${retirado}" retirado do histórico.`
    : "Votação atual reiniciada.";
});

let historicoVencedores = loadStore("historicoVencedores");

function formatarDataFecho(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d.getTime())) return "sem data de fecho registada";
  return d.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " às " + d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

function renderHistorico() {
  const list = document.getElementById("historico-list");
  if (!list) return;
  const ordenado = historicoVencedores.map((entry, idx) => ({ entry, idx })).reverse();
  list.innerHTML = ordenado.map(({ entry, idx }) => `
    <div class="historico-row">
      <div class="historico-info">
        <span class="historico-jogo-nome">${entry.sorteio ? "🎲" : "🏆"} ${escapeHtml(entry.vencedor || "(sem vencedor registado)")}</span>
        <span class="historico-data-fecho">Fechada em: ${formatarDataFecho(entry.data)}</span>
      </div>
      <button class="small danger remove-historico-btn" data-idx="${idx}">Remover${TRASH_ICON}</button>
    </div>
  `).join("") || `<p class="hint">Ainda sem histórico.</p>`;

  list.querySelectorAll(".remove-historico-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.idx);
      const entry = historicoVencedores[idx];
      if (!confirm(`Remover esta votação do histórico ("${entry.vencedor || "sem vencedor"}")? Esta ação não pode ser desfeita.`)) return;
      historicoVencedores.splice(idx, 1);
      saveStore("historicoVencedores", historicoVencedores);
      renderHistorico();
    });
  });
}

renderHistorico();

document.getElementById("clear-historico-btn").addEventListener("click", () => {
  if (!confirm("Limpar o histórico de jogos vencedores e a votação atual (votos e validação)? Esta ação não pode ser desfeita.")) return;
  emptyStore("historicoVencedores", []);
  historicoVencedores = [];
  renderHistorico();

  votacao.validado = false;
  Object.keys(votacao.votos).forEach(m => {
    votacao.votos[m] = votacao.votos[m].map(() => "");
  });
  votacao.desempate = null;
  saveStore("votacaoSemanal", votacao);
  renderSlots();

  alert("Histórico de vencedores e votação atual limpos.");
});

document.getElementById("clear-reactions-btn").addEventListener("click", () => {
  if (!confirm("Limpar todas as reações (Likes/Dislikes) da Wishlist?")) return;
  const wishlist = loadStore("wishlist");
  wishlist.forEach(j => { j.reacoes = {}; });
  saveStore("wishlist", wishlist);
  alert("Reações limpas.");
});

document.getElementById("empty-wishlist-btn").addEventListener("click", () => {
  if (!confirm("Esvaziar por completo a lista da Wishlist? Esta ação não pode ser desfeita.")) return;
  emptyStore("wishlist", []);
  alert("Wishlist esvaziada.");
});

document.getElementById("empty-habituais-btn").addEventListener("click", () => {
  if (!confirm("Esvaziar por completo a lista de Jogos Habituais? Esta ação não pode ser desfeita.")) return;
  emptyStore("jogosHabituais", []);
  alert("Jogos Habituais esvaziados.");
});

document.getElementById("empty-nao-jogados-btn").addEventListener("click", () => {
  if (!confirm("Esvaziar por completo a lista de Jogos ainda não jogados? Esta ação não pode ser desfeita.")) return;
  emptyStore("jogosNaoJogados", []);
  alert("Jogos ainda não jogados esvaziados.");
});

document.getElementById("empty-links-btn").addEventListener("click", () => {
  if (!confirm("Esvaziar por completo a lista de Links? Esta ação não pode ser desfeita.")) return;
  emptyStore("links", []);
  alert("Links esvaziados.");
});

function initColumnManager(storageName, listElId, inputElId, addBtnId) {
  let colunas = loadStore(storageName);

  function persist() { saveStore(storageName, colunas); }

  function render() {
    const list = document.getElementById(listElId);
    list.innerHTML = colunas.map((c, i) => `
      <div class="column-row" data-idx="${i}">
        <button type="button" class="small col-move-up" data-idx="${i}" ${i === 0 ? "disabled" : ""} aria-label="Mover coluna para cima">↑</button>
        <button type="button" class="small col-move-down" data-idx="${i}" ${i === colunas.length - 1 ? "disabled" : ""} aria-label="Mover coluna para baixo">↓</button>
        <input type="text" class="col-label-input" data-idx="${i}" value="${escapeHtml(c.label)}">
        <button type="button" class="small danger col-remove-btn" data-idx="${i}" ${c.core ? `disabled title="Coluna de identificação do jogo, não pode ser removida"` : ""}>Remover${TRASH_ICON}</button>
      </div>
    `).join("");

    list.querySelectorAll(".col-label-input").forEach(input => {
      input.addEventListener("change", () => {
        const idx = Number(input.dataset.idx);
        const val = input.value.trim();
        if (!val) { input.value = colunas[idx].label; return; }
        colunas[idx].label = val;
        persist();
      });
    });

    list.querySelectorAll(".col-move-up").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        if (idx === 0) return;
        [colunas[idx - 1], colunas[idx]] = [colunas[idx], colunas[idx - 1]];
        persist();
        render();
      });
    });

    list.querySelectorAll(".col-move-down").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        if (idx === colunas.length - 1) return;
        [colunas[idx + 1], colunas[idx]] = [colunas[idx], colunas[idx + 1]];
        persist();
        render();
      });
    });

    list.querySelectorAll(".col-remove-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        if (colunas[idx].core) return;
        if (!confirm(`Remover a coluna "${colunas[idx].label}"? Deixa de aparecer na tabela (os dados que já lá estavam não são apagados).`)) return;
        colunas.splice(idx, 1);
        persist();
        render();
      });
    });
  }

  document.getElementById(addBtnId).addEventListener("click", () => {
    const input = document.getElementById(inputElId);
    const label = input.value.trim();
    if (!label) return;
    const id = uniqueColId(slugifyColId(label), colunas);
    colunas.push({ id, label });
    persist();
    input.value = "";
    render();
  });

  render();
}

initColumnManager("colunasHabituais", "cols-habituais", "new-col-habituais", "add-col-habituais-btn");
initColumnManager("colunasNaoJogados", "cols-nao-jogados", "new-col-nao-jogados", "add-col-nao-jogados-btn");
initColumnManager("colunasWishlist", "cols-wishlist", "new-col-wishlist", "add-col-wishlist-btn");
initColumnManager("colunasEventos", "cols-eventos", "new-col-eventos", "add-col-eventos-btn");
initColumnManager("colunasLinks", "cols-links", "new-col-links", "add-col-links-btn");

document.getElementById("export-backup-btn").addEventListener("click", () => {
  const backup = {};
  CLOUD_SYNC_KEYS.forEach(key => { backup[key] = loadStore(key); });
  const dataLabel = new Date().toISOString().slice(0, 10);
  downloadJson(`jogos-amigos-backup-${dataLabel}.json`, backup);
});

document.getElementById("import-backup-btn").addEventListener("click", () => {
  document.getElementById("import-backup-input").click();
});

document.getElementById("import-backup-input").addEventListener("change", () => {
  const input = document.getElementById("import-backup-input");
  const msg = document.getElementById("backup-msg");
  const file = input.files[0];
  if (!file) return;

  if (!confirm("Importar este ficheiro? Isto substitui os dados atuais (neste browser e, se a sincronização estiver ativa, também para todos os membros) pelos dados guardados no ficheiro.")) {
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    let dados;
    try {
      dados = JSON.parse(e.target.result);
    } catch (err) {
      msg.textContent = "Não foi possível ler este ficheiro. Confirma que é um backup exportado por este site.";
      input.value = "";
      return;
    }

    const chavesEncontradas = CLOUD_SYNC_KEYS.filter(key => Object.prototype.hasOwnProperty.call(dados, key));
    if (chavesEncontradas.length === 0) {
      msg.textContent = "Este ficheiro não tem dados reconhecidos. Confirma que é um backup exportado por este site.";
      input.value = "";
      return;
    }

    chavesEncontradas.forEach(key => saveStore(key, dados[key]));
    msg.textContent = `Backup importado (${chavesEncontradas.length} listas). A recarregar a página...`;
    input.value = "";
    setTimeout(() => window.location.reload(), 1200);
  };
  reader.readAsText(file);
});

document.querySelectorAll(".settings-nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".settings-nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".settings-panel").forEach(p => { p.hidden = true; });
    btn.classList.add("active");
    const panel = document.querySelector(`.settings-panel[data-panel="${btn.dataset.target}"]`);
    if (panel) panel.hidden = false;
    syncPasswordFieldWidths();
  });
});

document.getElementById("reset-votacao-dia-btn").addEventListener("click", () => {
  if (!confirm("Reiniciar a Votação do Dia de Jogo? Todos os dias marcados por todos os membros são apagados. O dia da semana já aplicado não é alterado.")) return;
  const votacaoDia = loadStore("votacaoDia");
  const voto = votacaoDia.voto || {};
  Object.keys(voto).forEach(m => { voto[m] = (voto[m] || []).map(() => false); });
  votacaoDia.voto = voto;
  votacaoDia.aplicado = false;
  saveStore("votacaoDia", votacaoDia);
  document.getElementById("reset-votacao-dia-msg").textContent = "Votação do Dia de Jogo reiniciada.";
});
