initPage("votacao-semanal.html");

let membros = loadStore("membros").sort((a, b) => a.localeCompare(b, "pt"));
let jogosHabituais = loadStore("jogosHabituais");
let jogosNaoJogados = loadStore("jogosNaoJogados");
let votacao = loadStore("votacaoSemanal");
let diaExtraJogo = loadStore("diaExtraJogo");

function normalizarVotacao() {
  if (typeof votacao.validado !== "boolean") votacao.validado = false;
  if (typeof votacao.confirmado !== "boolean") votacao.confirmado = false;
  if (typeof votacao.vencedorSorteado === "undefined") votacao.vencedorSorteado = null;
  if (!votacao.naoVouJogar) votacao.naoVouJogar = {};
  if (typeof votacao.desempate === "undefined") votacao.desempate = null;
  if (!votacao.diaExtra || typeof votacao.diaExtra !== "object") votacao.diaExtra = {};
}

normalizarVotacao();

function reloadFromStore() {
  membros = loadStore("membros").sort((a, b) => a.localeCompare(b, "pt"));
  jogosHabituais = loadStore("jogosHabituais");
  jogosNaoJogados = loadStore("jogosNaoJogados");
  votacao = loadStore("votacaoSemanal");
  diaExtraJogo = loadStore("diaExtraJogo");
  normalizarVotacao();
}

function persistMerged(fn) {
  saveStoreMerged("votacaoSemanal", votacao, remoto => {
    if (!remoto.votos) remoto.votos = {};
    if (!remoto.naoVouJogar) remoto.naoVouJogar = {};
    if (!remoto.diaExtra) remoto.diaExtra = {};
    fn(remoto);
  });
}

(function renderDiaJogoLabel() {
  const dataLabel = nextGameDateLabel(loadStore("diaSemanaJogo"));
  const horario = loadStore("horarioJogo");
  document.getElementById("dia-jogo-label").innerHTML =
    `<strong>Próxima Sessão de Jogo:</strong> ${escapeHtml(dataLabel)}${horario ? ` às ${escapeHtml(horario)}` : ""}`;
})();

document.getElementById("fechar-votacao-btn").innerHTML = `Fechar Votação${LOCK_ICON}`;
document.getElementById("desbloquear-votos-btn").innerHTML = `Reabrir Votação${UNLOCK_ICON}`;
document.getElementById("validar-btn").innerHTML = `Validar Votos${CHECK_ICON}`;
document.getElementById("reiniciar-votacao-btn").innerHTML = `Nova Votação${REFRESH_ICON}`;
document.getElementById("sortear-vencedor-btn").innerHTML = `Sortear Vencedor${DICE_ICON}`;

function ensureVotosStructure() {
  membros.forEach(m => {
    if (!Array.isArray(votacao.votos[m])) votacao.votos[m] = [];
    while (votacao.votos[m].length < votacao.slots) votacao.votos[m].push("");
    votacao.votos[m] = votacao.votos[m].slice(0, votacao.slots);
    if (typeof votacao.naoVouJogar[m] !== "boolean") votacao.naoVouJogar[m] = false;
  });
  Object.keys(votacao.votos).forEach(m => {
    if (!membros.includes(m)) delete votacao.votos[m];
  });
  Object.keys(votacao.naoVouJogar).forEach(m => {
    if (!membros.includes(m)) delete votacao.naoVouJogar[m];
  });
}

function novoIdHistorico() {
  return "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function persist() {
  saveStore("votacaoSemanal", votacao);
}

function hasAnyVote() {
  return Object.values(votacao.votos).some(votos => votos.some(v => v));
}

function temVotoAlgum(m) {
  return votacao.votos[m].some(v => v);
}

function emDesempate() {
  return !!(votacao.desempate && Array.isArray(votacao.desempate.jogos) && votacao.desempate.jogos.length);
}

function numColunasVoto() {
  return emDesempate() ? 1 : votacao.slots;
}

function participaDesempate(m) {
  return emDesempate() && (votacao.desempate.membros || []).includes(m);
}

function empateConfirmado() {
  if (!votacao.confirmado || votacao.vencedorSorteado) return null;
  const ranking = currentRanking();
  if (!ranking.length) return null;
  const top = ranking[0][1];
  const empatados = ranking.filter(([, n]) => n === top).map(([jogo]) => jogo);
  return empatados.length > 1 ? empatados : null;
}

function gameOptionsHtml(selected) {
  let html = `<option value="">—</option>`;

  if (emDesempate()) {
    html += `<optgroup label="Jogos empatados">`;
    votacao.desempate.jogos.forEach(jogo => {
      const sel = jogo === selected ? "selected" : "";
      html += `<option value="${escapeHtml(jogo)}" ${sel}>${escapeHtml(jogo)}</option>`;
    });
    html += `</optgroup>`;
    return html;
  }

  if (jogosHabituais.length) {
    html += `<optgroup label="Jogos Habituais">`;
    jogosHabituais.forEach(j => {
      const sel = j.jogo === selected ? "selected" : "";
      html += `<option value="${escapeHtml(j.jogo)}" ${sel}>${escapeHtml(j.jogo)}</option>`;
    });
    html += `</optgroup>`;
  }

  if (jogosNaoJogados.length) {
    html += `<optgroup label="Jogos ainda não jogados">`;
    jogosNaoJogados.forEach(j => {
      const sel = j.nome === selected ? "selected" : "";
      html += `<option value="${escapeHtml(j.nome)}" ${sel}>${escapeHtml(j.nome)}</option>`;
    });
    html += `</optgroup>`;
  }

  return html;
}

let votoFeedbackTimer = null;

function showVotoFeedback(idx) {
  const el = document.getElementById("voto-feedback");
  if (!el) return;
  el.textContent = emDesempate() ? "Voto de desempate registado com sucesso!" : `Jogo ${idx + 1} votado com sucesso!`;
  if (votoFeedbackTimer) clearTimeout(votoFeedbackTimer);
  votoFeedbackTimer = setTimeout(() => { el.textContent = ""; }, 2500);
}

function clearVotoFeedback() {
  const el = document.getElementById("voto-feedback");
  if (!el) return;
  if (votoFeedbackTimer) clearTimeout(votoFeedbackTimer);
  el.textContent = "";
}

function diaExtraAtivo() {
  const d = Number(diaExtraJogo);
  return Number.isInteger(d) && d >= 0 && d <= 6 && d !== Number(loadStore("diaSemanaJogo"));
}

const CAIXA_ICON_ON = '<span class="dx-box"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span>';
const CAIXA_ICON_OFF = '<span class="dx-box"></span>';

function diaExtraBtnHtml(m, comTexto) {
  const on = !!votacao.diaExtra[m];
  return `<button type="button" class="dia-extra-btn${on ? " ativo" : ""}" data-membro="${escapeHtml(m)}" aria-pressed="${on}" title="Jogo no dia extra">${on ? CAIXA_ICON_ON : CAIXA_ICON_OFF}${comTexto ? "<span>Jogo no dia extra</span>" : ""}</button>`;
}

function renderDiaExtraCard() {
  const card = document.getElementById("dia-extra-card");
  if (!card) return;
  if (!diaExtraAtivo()) { card.style.display = "none"; return; }
  const nomes = membros.filter(m => votacao.diaExtra[m]);
  document.getElementById("dia-extra-box").innerHTML = `
    <div class="dia-extra-head">
      <h3>Dia extra: ${escapeHtml(nextGameDateLabel(Number(diaExtraJogo)))}</h3>
      ${nomes.length
        ? `<span class="hint">${nomes.length} interessado${nomes.length === 1 ? "" : "s"}:</span>` + nomes.map(m => `<span class="dia-extra-chip">${escapeHtml(m)}</span>`).join("")
        : `<span class="hint">Ainda ninguém marcou.</span>`}
    </div>
  `;
  card.style.display = "";
}

function vistaTelemovel() {
  return window.matchMedia("(max-width: 640px)").matches;
}

function renderRow(m) {
  const cols = numColunasVoto();
  const votos = votacao.votos[m].slice(0, cols);
  const votouAlgo = temVotoAlgum(m);
  const desempate = emDesempate();
  const foraDesempate = desempate && !participaDesempate(m);
  const soDiaExtra = !!votacao.naoVouJogar[m] && diaExtraAtivo() && !!votacao.diaExtra[m];
  const naoVai = !!votacao.naoVouJogar[m] && !votouAlgo && !soDiaExtra;
  const semVoto = !naoVai && ((votacao.validado && !votouAlgo) || foraDesempate);
  const disabled = votacao.validado ? "disabled" : "";

  let botaoHtml = "";
  if (!desempate && !votacao.validado && !votouAlgo) {
    botaoHtml = votacao.naoVouJogar[m]
      ? `<button type="button" class="small success toggle-jogar-btn" data-membro="${escapeHtml(m)}">Vou jogar${CHECK_ICON}</button>`
      : `<button type="button" class="small danger toggle-jogar-btn" data-membro="${escapeHtml(m)}">Não vou jogar${X_ICON}</button>`;
  }
  const membroHtml = `<span class="member-cell">${avatarSvg(getAvatarId(m), 26)}<span>${escapeHtml(m)}</span></span>`;

  if (vistaTelemovel()) {
    const estado = naoVai ? `<span class="hint">Não vai jogar</span>` : semVoto ? `<span class="hint">Não votou</span>` : (soDiaExtra && !botaoHtml) ? `<span class="hint">Só no dia extra</span>` : "";
    const jogos = (naoVai || semVoto) ? "" : `
      <div class="vm-games" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))">
        ${votos.map((v, i) => `
          <label class="vm-game">
            <span class="vm-lbl">${desempate ? "Jogo (desempate)" : `Jogo ${i + 1}`}</span>
            <select data-membro="${escapeHtml(m)}" data-idx="${i}" ${disabled}>${gameOptionsHtml(v)}</select>
          </label>
        `).join("")}
      </div>`;
    return `
      <tr data-membro="${escapeHtml(m)}">
        <td class="vm-cell">
          <div class="vm-head">${membroHtml}<span class="vm-right">${estado}${botaoHtml}</span></div>
          ${jogos}
          ${diaExtraAtivo() ? `<div class="vm-extra">${diaExtraBtnHtml(m, true)}</div>` : ""}
        </td>
      </tr>
    `;
  }

  const gamesCellsHtml = naoVai
    ? `<td colspan="${cols}" class="text-center"><span class="hint">Não vai jogar esta semana</span></td>`
    : semVoto
      ? `<td colspan="${cols}" class="text-center"><span class="hint">Não votou</span></td>`
      : votos.map((v, i) => `
        <td><select data-membro="${escapeHtml(m)}" data-idx="${i}" ${disabled}>${gameOptionsHtml(v)}</select></td>
      `).join("");

  return `
    <tr data-membro="${escapeHtml(m)}">
      <td>${membroHtml}</td>
      ${gamesCellsHtml}
      ${diaExtraAtivo() ? `<td class="text-center col-extra">${diaExtraBtnHtml(m, false)}</td>` : ""}
      <td class="text-center">${botaoHtml || (soDiaExtra && !semVoto ? `<span class="hint">Só no dia extra</span>` : "")}</td>
    </tr>
  `;
}

function renderDesempateCard() {
  const card = document.getElementById("desempate-card");
  if (!card) return;
  if (!emDesempate() || votacao.confirmado) {
    card.style.display = "none";
    return;
  }
  document.getElementById("desempate-box").innerHTML = `
    <div class="winner-box tie desempate-box">
      <div class="desempate-msg">⚖️ Houve empate entre estes jogos. Quem votou escolhe agora apenas um deles para desempatar.</div>
      <div class="desempate-jogos">${votacao.desempate.jogos.map(j => `<span class="pill">${escapeHtml(j)}</span>`).join("")}</div>
    </div>
  `;
  card.style.display = "";
}

function render() {
  ensureVotosStructure();

  const head = document.getElementById("votacao-head");
  head.innerHTML = vistaTelemovel() ? "" : `<th>Membro</th>` +
    Array.from({ length: numColunasVoto() }).map((_, i) => `<th>${emDesempate() ? "Jogo (desempate)" : `Jogo ${i + 1}`}</th>`).join("") +
    (diaExtraAtivo() ? `<th class="col-extra">Jogo no dia extra</th>` : "") + `<th></th>`;

  const body = document.getElementById("votacao-body");
  body.innerHTML = membros.map(renderRow).join("");

  body.querySelectorAll(".toggle-jogar-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.membro;
      const naoVai = !votacao.naoVouJogar[m];
      votacao.naoVouJogar[m] = naoVai;
      persistMerged(remoto => { remoto.naoVouJogar[m] = naoVai; });
      render();
    });
  });

  body.querySelectorAll(".dia-extra-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.membro;
      const marcado = !votacao.diaExtra[m];
      votacao.diaExtra[m] = marcado;
      persistMerged(remoto => { remoto.diaExtra[m] = marcado; });
      render();
    });
  });

  body.querySelectorAll("select").forEach(sel => {
    sel.addEventListener("change", () => {
      const m = sel.dataset.membro, i = Number(sel.dataset.idx);
      const escolhido = sel.value;
      votacao.votos[m][i] = escolhido;
      persistMerged(remoto => {
        if (!Array.isArray(remoto.votos[m])) remoto.votos[m] = [];
        while (remoto.votos[m].length <= i) remoto.votos[m].push("");
        remoto.votos[m][i] = escolhido;
      });
      render();
      if (sel.value) {
        showVotoFeedback(i);
      } else {
        clearVotoFeedback();
      }
    });
  });

  const votosAbertos = !votacao.validado;
  const fechadaNaoConfirmada = !votosAbertos && !votacao.confirmado;
  document.getElementById("fechar-votacao-btn").style.display = votosAbertos ? "" : "none";
  document.getElementById("desbloquear-votos-btn").style.display = fechadaNaoConfirmada ? "" : "none";
  document.getElementById("validar-btn").style.display = fechadaNaoConfirmada ? "" : "none";
  document.getElementById("reiniciar-votacao-btn").style.display = "none";
  document.getElementById("sortear-vencedor-btn").style.display = "none";
  document.getElementById("validar-erro").textContent = "";
  document.getElementById("desbloquear-votos-btn").innerHTML = empateConfirmado()
    ? `Reabrir Votação - Empatados${UNLOCK_ICON}`
    : `Reabrir Votação${UNLOCK_ICON}`;

  renderResults();
  renderDesempateCard();
  renderDiaExtraCard();
}

function currentRanking() {
  const counts = {};
  Object.values(votacao.votos).forEach(votos => {
    votos.forEach(v => { if (v) counts[v] = (counts[v] || 0) + 1; });
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function renderResults() {
  const list = document.getElementById("results-list");
  const winnerBox = document.getElementById("winner-box");
  const winnerCard = document.getElementById("winner-card");
  const reabrirBtn = document.getElementById("desbloquear-votos-btn");
  const reiniciarBtn = document.getElementById("reiniciar-votacao-btn");
  const sortearBtn = document.getElementById("sortear-vencedor-btn");

  if (!votacao.validado) {
    list.innerHTML = `<li class="placeholder"><span>Os resultados aparecem depois de clicares em "Fechar Votação".</span></li>`;
    winnerBox.innerHTML = "";
    winnerCard.style.display = "none";
    sortearBtn.style.display = "none";
    return;
  }

  const ranking = currentRanking();
  list.innerHTML = ranking.map(([jogo, n]) => `
    <li><span>${escapeHtml(jogo)}</span><span class="pill">${n} voto${n === 1 ? "" : "s"}</span></li>
  `).join("") || `<li class="placeholder"><span>Ainda sem votos.</span></li>`;

  if (ranking.length === 0 || !votacao.confirmado) {
    winnerBox.innerHTML = "";
    winnerCard.style.display = "none";
    sortearBtn.style.display = "none";
    return;
  }

  const topCount = ranking[0][1];
  const topGames = ranking.filter(([, n]) => n === topCount);

  if (votacao.vencedorSorteado) {
    winnerBox.innerHTML = `<div class="winner-box">🎲 Jogo vencedor (sorteado):<br><span class="winner-name">${escapeHtml(votacao.vencedorSorteado)}</span></div>`;
    reabrirBtn.style.display = "none";
    reiniciarBtn.style.display = "";
    sortearBtn.style.display = "none";
  } else if (topGames.length > 1) {
    winnerBox.innerHTML = `<div class="winner-box tie">Há empate! Usa "Reabrir Votação - Empatados" para desempatar, ou "Sortear Vencedor" para decidir ao acaso.</div>`;
    reabrirBtn.style.display = "";
    reiniciarBtn.style.display = "none";
    sortearBtn.style.display = "";
  } else {
    winnerBox.innerHTML = `<div class="winner-box">🏆 Jogo vencedor:<br><span class="winner-name">${escapeHtml(topGames[0][0])}</span></div>`;
    reabrirBtn.style.display = "none";
    reiniciarBtn.style.display = "";
    sortearBtn.style.display = "none";
  }
  winnerCard.style.display = "";
}

function renderHistory() {
  const historico = loadStore("historicoVencedores");
  const list = document.getElementById("historico-list");
  if (!list) return;
  const ordenado = [...historico].reverse().filter(entry => !entry.empate);
  list.innerHTML = ordenado.map(entry => {
    const dataLabel = entry.dataJogoLabel || "";
    const nome = `${entry.sorteio ? "🎲" : "🏆"} ${escapeHtml(entry.vencedor)}`;
    return `<li><span class="historico-jogo">${nome}</span> <span class="historico-data">— ${dataLabel}</span></li>`;
  }).join("") || `<li class="placeholder"><span>Ainda sem histórico.</span></li>`;
  const count = document.getElementById("historico-count");
  if (count) count.textContent = `${ordenado.length} jogo${ordenado.length === 1 ? "" : "s"}`;
}

(function ligarHistoricoRecolhivel() {
  const card = document.getElementById("historico-card");
  if (!card) return;
  const KEY = "jogosAmigosUI_historicoAberto";
  try { card.open = localStorage.getItem(KEY) === "1"; } catch (e) { }
  card.addEventListener("toggle", () => {
    try { localStorage.setItem(KEY, card.open ? "1" : "0"); } catch (e) { }
  });
})();

document.getElementById("fechar-votacao-btn").addEventListener("click", () => {
  if (!hasAnyVote()) {
    document.getElementById("validar-erro").textContent = "Não há nenhum voto para fechar.";
    return;
  }
  votacao.validado = true;
  persist();
  render();
});

document.getElementById("desbloquear-votos-btn").addEventListener("click", () => {
  const empatados = empateConfirmado();
  if (empatados) {
    const participantes = membros.filter(m => temVotoAlgum(m));
    if (!confirm(`Reabrir a votação só entre os jogos empatados (${empatados.join(", ")})? Os votos atuais são apagados e quem votou escolhe agora apenas um destes jogos.`)) return;
    votacao.desempate = { jogos: empatados, membros: participantes };
    Object.keys(votacao.votos).forEach(m => {
      votacao.votos[m] = votacao.votos[m].map(() => "");
    });
    participantes.forEach(m => { votacao.naoVouJogar[m] = false; });
  }
  votacao.validado = false;
  votacao.confirmado = false;
  votacao.vencedorSorteado = null;
  persist();
  render();
});

document.getElementById("validar-btn").addEventListener("click", () => {
  if (!hasAnyVote()) {
    document.getElementById("validar-erro").textContent = "Não há nenhum voto para validar.";
    return;
  }
  if (!confirm("Validar os votos? A votação será finalizada. O jogo vencedor será anunciado!")) return;
  votacao.validado = true;
  votacao.confirmado = true;
  persist();

  const ranking = currentRanking();
  const topCount = ranking[0][1];
  const topGames = ranking.filter(([, n]) => n === topCount);
  if (topGames.length === 1) {
    const historico = loadStore("historicoVencedores");
    historico.push({
      id: novoIdHistorico(),
      data: new Date().toISOString(),
      dataJogoLabel: nextGameDateLabel(loadStore("diaSemanaJogo")),
      empate: false,
      vencedor: topGames[0][0],
      ranking: ranking.map(([jogo, votos]) => ({ jogo, votos })),
    });
    saveStore("historicoVencedores", historico);
    votacao.historicoId = historico[historico.length - 1].id;
    persist();
  }

  render();
  renderHistory();
});

document.getElementById("sortear-vencedor-btn").addEventListener("click", () => {
  const ranking = currentRanking();
  if (!ranking.length) return;
  const topCount = ranking[0][1];
  const topGames = ranking.filter(([, n]) => n === topCount);
  if (topGames.length < 2) return;

  const nomes = topGames.map(([jogo]) => jogo);
  if (!confirm(`Sortear o jogo vencedor entre os jogos empatados (${nomes.join(", ")})?`)) return;

  const escolhido = nomes[Math.floor(Math.random() * nomes.length)];
  votacao.vencedorSorteado = escolhido;
  votacao.confirmado = true;
  persist();

  const historico = loadStore("historicoVencedores");
  historico.push({
    id: novoIdHistorico(),
    data: new Date().toISOString(),
    dataJogoLabel: nextGameDateLabel(loadStore("diaSemanaJogo")),
    empate: false,
    sorteio: true,
    vencedor: escolhido,
    ranking: ranking.map(([jogo, votos]) => ({ jogo, votos })),
  });
  saveStore("historicoVencedores", historico);
  votacao.historicoId = historico[historico.length - 1].id;
  persist();

  render();
  renderHistory();
});

document.getElementById("reiniciar-votacao-btn").addEventListener("click", () => {
  if (!confirm("Começar uma nova votação? O vencedor desta ronda fica guardado no histórico, os votos atuais e as marcações do dia extra são apagados e a tabela volta a ficar disponível para votar.")) return;
  votacao.validado = false;
  votacao.confirmado = false;
  votacao.vencedorSorteado = null;
  Object.keys(votacao.votos).forEach(m => {
    votacao.votos[m] = votacao.votos[m].map(() => "");
  });
  Object.keys(votacao.naoVouJogar).forEach(m => {
    votacao.naoVouJogar[m] = false;
  });
  votacao.desempate = null;
  votacao.historicoId = null;
  votacao.diaExtra = {};
  persist();
  render();
});

function syncCardWidths() {
  const master = document.querySelector(".card-fit");
  if (!master) return;
  const w = master.getBoundingClientRect().width;
  document.querySelectorAll(".card-sync").forEach(el => {
    el.style.width = w + "px";
  });
}

render();
renderHistory();
syncCardWidths();
window.addEventListener("resize", syncCardWidths);
window.matchMedia("(max-width: 640px)").addEventListener("change", () => { render(); syncCardWidths(); });
