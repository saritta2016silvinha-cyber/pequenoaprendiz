// Painel (v6): diário de aula com leitura automática, banco de atividades, indicações e site da escola
var DR = { sel: [], regs: {}, data: "" }, ATIV = [], INDS = [], INDCOD = [], SITE = {}, SFOTOS = [], SDEPS = [];
IC.diario = "M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z M8 9h8 M8 13h6";
IC.ativ = "M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z M8 7h6 M8 11h6";
IC.ind = "M16 11a4 4 0 1 0-8 0 M3 21c0-3 3-5 6-5 M15 16l2 2 4-4 M12 7V3";
IC.site = "M3 5h18v14H3z M3 9h18 M7 7h.01 M10 7h.01";
(function () {
  var ix = function (v) { return VIEWS.map(function (x) { return x[0]; }).indexOf(v); };
  VIEWS.splice(ix("freq") + 1, 0, ["diario", "Diário de aula", "diario", "frequencia", "Pedagógico"], ["ativ", "Banco de atividades", "ativ", "frequencia", "Pedagógico"]);
  VIEWS.splice(ix("pre") + 1, 0, ["ind", "Indicações", "ind", "contratos", "Captação"]);
  VIEWS.splice(ix("avisos") + 1, 0, ["site", "Site da escola", "site", "*portal", "Comunicação"]);
})();
SUBT.diario = "Registro rápido da aula e leitura automática das dificuldades";
SUBT.ativ = "Atividades por matéria e habilidade, prontas para imprimir";
SUBT.ind = "Indique e ganhe: links por família, prêmios automáticos e ranking";
SUBT.site = "Página pública da escola com turmas, vagas e pré-matrícula";
var _aoMostrar4 = window.aoMostrar;
window.aoMostrar = function (vw) { if (_aoMostrar4) _aoMostrar4(vw); if (vw == "diario") carregarDiario(); if (vw == "ativ") carregarAtiv(); if (vw == "ind") carregarInd(); if (vw == "site") carregarSite(); };

// ===================== diário de aula =====================
function alunosDiario() { var h = q("#dr-h").value; return DB.alunos.filter(function (a) { return !h || (h == "-" ? !a.horario_id : a.horario_id == h); }).sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); }); }
function montarHabs() {
  var g = "", h = "";
  PED.HAB.forEach(function (x) { if (x.materia != g) { g = x.materia; h += "<span class='grp'>" + g + "</span>"; } h += "<button type='button' data-hb='" + x.id + "' class='" + (DR.sel.indexOf(x.id) >= 0 ? "on" : "") + "'>" + esc(x.nome) + "</button>"; });
  q("#dr-habs").innerHTML = h;
}
async function carregarDiario() {
  if (!q("#dr-data").value) q("#dr-data").value = hojeISO();
  var hs = q("#dr-h"), hv = hs.value;
  hs.innerHTML = "<option value=''>Todos os alunos</option>" + DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { return "<option value='" + h.id + "'>" + esc(nomeHor(h)) + "</option>"; }).join("") + "<option value='-'>Sem horário definido</option>";
  hs.value = hv;
  DR.data = q("#dr-data").value;
  var ids = alunosDiario().map(function (a) { return a.contrato_id; });
  var r = ids.length ? await seg(sb.from("diario").select("*").eq("data", DR.data).in("contrato_id", ids)) : [];
  DR.regs = {}; r.forEach(function (x) { DR.regs[x.contrato_id] = { humor: x.humor, habilidades: x.habilidades || {}, obs: x.obs || "", conteudo: x.conteudo || "" }; });
  var sel = {}; r.forEach(function (x) { Object.keys(x.habilidades || {}).forEach(function (k) { sel[k] = 1; }); });
  if (r.length) { DR.sel = Object.keys(sel); q("#dr-cont").value = r[0].conteudo || ""; }
  montarHabs(); renderDiario();
}
function renderDiario() {
  var L = alunosDiario();
  q("#dr-lista").innerHTML = L.length ? L.map(function (a) {
    var g = DR.regs[a.contrato_id] || { habilidades: {} };
    return "<div class='dr-al' data-c='" + a.contrato_id + "'><div class='top'><b>" + esc(a.aluno) + "</b><span class='dr-hum' title='Participação na aula'>" + [1, 2, 3, 4, 5].map(function (n) { return "<button type='button' data-hum='" + n + "' class='" + (g.humor == n ? "on" : "") + "'>" + PED.HUMOR[n] + "</button>"; }).join("") + "</span><button type='button' class='b3 sm' data-leit='" + a.contrato_id + "'>Leitura do aluno</button></div>" +
      (DR.sel.length ? "<div class='dr-notas'>" + DR.sel.map(function (k) { var nv = g.habilidades[k]; return "<div class='dr-nota'><span>" + esc(PED.hab(k).nome) + "</span><div class='seg' data-hk='" + k + "'>" + [1, 2, 3, 4, 5].map(function (n) { return "<button type='button' data-n='" + n + "' class='" + (nv == n ? "on" : "") + "' title='" + PED.NIVEL[n] + "'>" + n + "</button>"; }).join("") + "</div></div>"; }).join("") + "</div>" : "") +
      "<input class='dr-obs' placeholder='Observação (opcional)' value='" + esc(g.obs || "") + "' style='margin-top:8px'></div>";
  }).join("") : "<section><p class='vazio'>Nenhum aluno neste horário.</p></section>";
}
q("#dr-data").onchange = carregarDiario; q("#dr-h").onchange = carregarDiario;
q("#dr-habs").addEventListener("click", function (e) { var b = e.target.closest("[data-hb]"); if (!b) return; var k = b.dataset.hb, i = DR.sel.indexOf(k); if (i >= 0) DR.sel.splice(i, 1); else DR.sel.push(k); b.classList.toggle("on"); lerTela(); renderDiario(); });
function lerTela() {
  qa("#dr-lista .dr-al").forEach(function (el) {
    var c = el.dataset.c, g = DR.regs[c] = DR.regs[c] || { habilidades: {} };
    var hb = el.querySelector(".dr-hum button.on"); g.humor = hb ? +hb.dataset.hum : (g.humor || null);
    el.querySelectorAll(".seg").forEach(function (s) { var on = s.querySelector("button.on"); if (on) g.habilidades[s.dataset.hk] = +on.dataset.n; });
    g.obs = el.querySelector(".dr-obs").value.trim();
  });
}
q("#dr-lista").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.hum) { var on = b.classList.contains("on"); b.parentNode.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); }); if (!on) b.classList.add("on"); return; }
  if (b.dataset.n) { var on2 = b.classList.contains("on"); b.parentNode.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); }); if (!on2) b.classList.add("on"); else { var c = b.closest(".dr-al").dataset.c, k = b.parentNode.dataset.hk; if (DR.regs[c]) delete DR.regs[c].habilidades[k]; } return; }
  if (b.dataset.leit) { lerTela(); return abrirLeitura(b.dataset.leit); }
});
q("#dr-salvar").onclick = async function () {
  lerTela();
  var cont = q("#dr-cont").value.trim(), data = q("#dr-data").value, rows = [];
  alunosDiario().forEach(function (a) {
    var g = DR.regs[a.contrato_id]; if (!g) return;
    var hb = {}; DR.sel.forEach(function (k) { if (g.habilidades[k]) hb[k] = g.habilidades[k]; });
    if (!g.humor && !Object.keys(hb).length && !g.obs) return;
    rows.push({ contrato_id: a.contrato_id, data: data, humor: g.humor || null, habilidades: hb, conteudo: cont || null, obs: g.obs || null, registrado_por: ME.user_id });
  });
  if (!rows.length) return toast("Marque pelo menos a participação ou uma habilidade de algum aluno.");
  this.disabled = true;
  var r = await sb.from("diario").upsert(rows, { onConflict: "contrato_id,data" }); this.disabled = false;
  if (r.error) return erro(r.error);
  toast("Diário salvo para " + rows.length + " aluno(s).");
};

// ===================== leitura do aluno =====================
async function abrirLeitura(cid) {
  var a = DB.alunos.filter(function (x) { return x.contrato_id == cid; })[0] || { aluno: (contrato(cid) || {}).aluno || "Aluno" };
  var desde = addDias(hojeISO(), -180);
  var regs = await seg(sb.from("diario").select("data,humor,habilidades,conteudo,obs").eq("contrato_id", cid).gte("data", desde).order("data"));
  var A = PED.analisar(regs), nome = primeiroNome(a.aluno);
  var cor = { dif: "#d64545", aten: "#e0a106", bom: "#2f9e5b", dom: "#1f7a44" }, rot = { dif: "Precisa melhorar", aten: "Atenção", bom: "Bom", dom: "Domina" };
  var tab = A.itens.length ? "<div class='tw'><table class='ctl lt-tab'><thead><tr><th>Habilidade</th><th>Média recente</th><th></th><th>Tendência</th><th>Situação</th></tr></thead><tbody>" + A.itens.map(function (i) {
    return "<tr><td><b>" + esc(i.hab.nome) + "</b><span class='mini'>" + esc(i.hab.materia) + " · " + i.n + " registro(s)</span></td><td>" + PED.f1(i.media) + "</td><td><div class='lt-bar'><i style='width:" + (i.media / 5 * 100) + "%;background:" + cor[i.status] + "'></i></div></td><td>" + (i.tend > 0 ? "▲ subindo" : i.tend < 0 ? "▼ caindo" : "estável") + "</td><td><span class='st' style='background:" + cor[i.status] + "22;color:" + cor[i.status] + "'>" + rot[i.status] + "</span></td></tr>";
  }).join("") + "</tbody></table></div>" : "";
  var foco = A.itens.filter(function (i) { return i.status == "dif" || i.status == "aten"; }).slice(0, 4);
  var sug = foco.map(function (i) {
    var nv = i.status == "dif" ? 1 : 2, gs = Object.keys(PED.GER).filter(function (k) { return PED.GER[k].hab == i.id; }), cs = ATIV.filter(function (x) { return x.habilidade == i.id && x.ativo; });
    if (!gs.length && !cs.length) return "";
    return "<li><b>" + esc(i.hab.nome) + "</b> (nível " + (nv == 1 ? "fácil" : "médio") + "): " + gs.map(function (k) { return "<button class='b3 sm' data-pger='" + k + "' data-nv='" + nv + "'>" + esc(PED.GER[k].titulo) + "</button>"; }).join(" ") + " " + cs.map(function (x) { return "<button class='b3 sm' data-pcus='" + x.id + "'>" + esc(x.titulo) + "</button>"; }).join(" ") + "</li>";
  }).join("");
  var hist = regs.slice(-8).reverse().map(function (r) { return "<li><span class='mini' style='display:inline'>" + dmy(r.data) + "</span> " + (r.humor ? PED.HUMOR[r.humor] + " " : "") + esc(r.conteudo || "") + (r.obs ? " · <i>" + esc(r.obs) + "</i>" : "") + "</li>"; }).join("");
  abrirModal("<div style='display:flex;justify-content:space-between;gap:10px'><h3 style='margin:0'>Leitura de " + esc(a.aluno) + "</h3><span><button class='b3 sm' id='lt-imp'>Imprimir relatório</button> <button class='b3 sm' data-fechar>Fechar</button></span></div>" +
    "<div class='resumo' id='lt-txt'>" + PED.textoLeitura(A, nome) + "</div>" + tab +
    (sug ? "<h4>Atividades recomendadas para imprimir</h4><ul class='lista' id='lt-sug'>" + sug + "</ul>" : "") +
    (hist ? "<h4>Últimas aulas</h4><ul class='lista'>" + hist + "</ul>" : ""));
  var box = q("#modal-box");
  box.onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pger) imprimirGerada(b.dataset.pger, +b.dataset.nv, a.aluno, 1, true);
    if (b.dataset.pcus) imprimirPropria(ATIV.filter(function (x) { return x.id == b.dataset.pcus; })[0], a.aluno);
  };
  q("#lt-imp").onclick = function () {
    var corpo = "<p style='text-align:center;font-weight:bold;font-size:14pt;margin:0'>RELATÓRIO DE EVOLUÇÃO</p><p style='text-align:center;margin:2pt 0 10pt'>" + esc(a.aluno) + " · emitido em " + dmy(hojeISO()) + "</p>" + q("#lt-txt").innerHTML +
      (A.itens.length ? "<table style='width:100%;border-collapse:collapse;margin-top:8pt;font-size:10.5pt'><tr><th style='text-align:left;border-bottom:1pt solid #999;padding:3pt'>Habilidade</th><th style='border-bottom:1pt solid #999;padding:3pt'>Média</th><th style='border-bottom:1pt solid #999;padding:3pt'>Situação</th></tr>" + A.itens.map(function (i) { return "<tr><td style='padding:3pt;border-bottom:0.5pt solid #ddd'>" + esc(i.hab.nome) + "</td><td style='text-align:center;padding:3pt;border-bottom:0.5pt solid #ddd'>" + PED.f1(i.media) + " de 5</td><td style='text-align:center;padding:3pt;border-bottom:0.5pt solid #ddd'>" + rot[i.status] + "</td></tr>"; }).join("") + "</table>" : "") +
      "<p style='margin-top:30pt;text-align:center'>______________________________________<br>Professora responsável</p>";
    imprimir(documentoHTML(corpo, { titulo: "Relatório de evolução " + a.aluno }), "Relatório de evolução " + a.aluno);
  };
}

// ===================== banco de atividades =====================
async function carregarAtiv() {
  ATIV = await seg(sb.from("atividades").select("*").order("created_at", { ascending: false }));
  var m = q("#at-mat"), mv = m.value; m.innerHTML = "<option value=''>Todas as matérias</option>" + PED.MATERIAS.filter(function (x) { return x != "Comportamento"; }).map(function (x) { return "<option>" + x + "</option>"; }).join(""); m.value = mv;
  montarFiltroHab(); renderAtiv();
}
function montarFiltroHab() { var m = q("#at-mat").value, s = q("#at-hab"), v0 = s.value; s.innerHTML = "<option value=''>Todas as habilidades</option>" + PED.HAB.filter(function (h) { return (!m || h.materia == m) && h.materia != "Comportamento"; }).map(function (h) { return "<option value='" + h.id + "'>" + esc(h.nome) + "</option>"; }).join(""); s.value = v0; }
q("#at-mat").onchange = function () { montarFiltroHab(); renderAtiv(); }; q("#at-hab").onchange = renderAtiv; q("#at-busca").oninput = renderAtiv;
function listaAtiv() {
  var m = q("#at-mat").value, h = q("#at-hab").value, b = q("#at-busca").value.toLowerCase(), L = [];
  Object.keys(PED.GER).forEach(function (k) { var g = PED.GER[k]; L.push({ tipo: "g", id: k, titulo: g.titulo, materia: g.materia, habilidade: g.hab, instr: g.instr }); });
  ATIV.filter(function (x) { return x.ativo; }).forEach(function (x) { L.push({ tipo: "c", id: x.id, titulo: x.titulo, materia: x.materia, habilidade: x.habilidade, instr: x.instrucoes, nivel: x.nivel, serie: x.serie, imgs: (x.imagens || []).length }); });
  return L.filter(function (x) { return (!m || x.materia == m) && (!h || x.habilidade == h) && (!b || (x.titulo + " " + PED.hab(x.habilidade).nome).toLowerCase().indexOf(b) >= 0); });
}
function renderAtiv() {
  var L = listaAtiv(), NV = { 1: "Fácil", 2: "Médio", 3: "Difícil" };
  q("#at-cards").innerHTML = L.map(function (x) {
    return "<div class='at-card'><div class='tags'><span>" + esc(x.materia) + "</span>" + (x.habilidade ? "<span>" + esc(PED.hab(x.habilidade).nome) + "</span>" : "") + (x.tipo == "g" ? "<span class='auto'>Gera sozinha</span>" : "<span>" + (NV[x.nivel] || "") + "</span>") + (x.serie ? "<span>" + esc(x.serie) + "</span>" : "") + "</div><h3>" + esc(x.titulo) + "</h3><span class='mini'>" + esc(x.instr || "") + (x.imgs ? " · " + x.imgs + " página(s)" : "") + "</span>" +
      "<div class='acoes'>" + (x.tipo == "g" ? "<button class='b1 sm' data-ger='" + x.id + "'>Imprimir</button>" : "<button class='b1 sm' data-cus='" + x.id + "'>Imprimir</button><button class='b3 sm' data-cused='" + x.id + "'>Editar</button>") + "</div></div>";
  }).join("") || "<section><p class='vazio'>Nenhuma atividade com esse filtro.</p></section>";
}
q("#at-cards").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.ger) return opcoesGerada(b.dataset.ger);
  if (b.dataset.cus) return opcoesPropria(ATIV.filter(function (x) { return x.id == b.dataset.cus; })[0]);
  if (b.dataset.cused) return formAtividade(ATIV.filter(function (x) { return x.id == b.dataset.cused; })[0]);
});
function selAlunoHTML(id) { return "<select id='" + id + "'><option value=''>Sem nome (para preencher à mão)</option>" + DB.alunos.slice().sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); }).map(function (a) { return "<option>" + esc(a.aluno) + "</option>"; }).join("") + "</select>"; }
function opcoesGerada(k, aluno, nv) {
  var g = PED.GER[k];
  abrirModal("<h3>" + esc(g.titulo) + "</h3><p class='sub'>" + esc(PED.hab(g.hab).nome) + " · " + esc(g.instr) + "</p>" +
    "<div class='g'><div><label>Nível</label><select id='go-nv'><option value='1'>Fácil</option><option value='2'>Médio</option><option value='3'>Difícil</option></select></div><div><label>Aluno</label>" + selAlunoHTML("go-al") + "</div>" +
    "<div><label>Folhas diferentes</label><select id='go-n'><option>1</option><option>2</option><option>3</option><option>5</option></select></div><div style='display:flex;align-items:flex-end'><label class='chk'><input type='checkbox' id='go-gab' checked> Incluir gabarito</label></div></div>" +
    "<label style='margin-top:10px'>Prévia</label><div class='at-prev' id='go-prev'></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Fechar</button><button class='b3' id='go-novo'>Gerar outra</button><button class='b1' id='go-imp'>Imprimir</button></div>");
  if (nv) q("#go-nv").value = nv; if (aluno) q("#go-al").value = aluno;
  var prev = function () { var nvl = +q("#go-nv").value, r = g.f(nvl); q("#go-prev").innerHTML = PED.folhaHTML({ titulo: g.titulo, sub: r.sub, instr: r.instr || g.instr, itens: r.itens, cols: r.cols, numerar: r.num !== false, aluno: esc(q("#go-al").value) }); };
  q("#go-nv").onchange = prev; q("#go-al").onchange = prev; q("#go-novo").onclick = prev; prev();
  q("#go-imp").onclick = function () { imprimirGerada(k, +q("#go-nv").value, q("#go-al").value, +q("#go-n").value, q("#go-gab").checked); };
}
function imprimirGerada(k, nv, aluno, n, gab) {
  var g = PED.GER[k], corpo = "", gabs = "";
  for (var i = 0; i < (n || 1); i++) {
    var r = g.f(nv), o = { titulo: g.titulo, sub: (r.sub ? r.sub + " · " : "") + ({ 1: "Nível fácil", 2: "Nível médio", 3: "Nível difícil" })[nv] + (n > 1 ? " · Folha " + (i + 1) : ""), instr: r.instr || g.instr, itens: r.itens, cols: r.cols, numerar: r.num !== false, aluno: esc(aluno || ""), gab: r.gab, gabTitulo: r.gabTitulo };
    corpo += (i ? "<div class='pb'></div>" : "") + PED.folhaHTML(o);
    if (gab) gabs += PED.gabaritoHTML(Object.assign(o, { titulo: o.titulo + (n > 1 ? " (folha " + (i + 1) + ")" : "") }));
  }
  imprimir(documentoHTML(corpo + gabs, { titulo: g.titulo }), g.titulo + (aluno ? " " + aluno : ""));
}
function opcoesPropria(x) {
  abrirModal("<h3>" + esc(x.titulo) + "</h3><div class='g'><div><label>Aluno</label>" + selAlunoHTML("po-al") + "</div><div><label>Cópias</label><select id='po-n'><option>1</option><option>2</option><option>5</option><option>10</option></select></div></div>" +
    "<label style='margin-top:10px'>Prévia</label><div class='at-prev'>" + folhaPropria(x, "") + "</div><div class='acoes'><button class='b3' data-fechar>Fechar</button><button class='b1' id='po-imp'>Imprimir</button></div>");
  q("#po-imp").onclick = function () { imprimirPropria(x, q("#po-al").value, +q("#po-n").value); };
}
function folhaPropria(x, aluno) {
  var txt = esc(x.conteudo || "").split(/\n{2,}/).map(function (p) { return "<p style='margin:0 0 6pt;font-size:12.5pt;line-height:1.5'>" + p.replace(/\n/g, "<br>") + "</p>"; }).join("");
  var imgs = (x.imagens || []).map(function (s, i) { return (i ? "<div class='pb'></div>" : "") + "<img src='" + s + "' style='width:100%;max-height:820px;object-fit:contain;display:block;margin:6pt auto'>"; }).join("");
  return PED.folhaHTML({ titulo: esc(x.titulo), sub: x.serie ? esc(x.serie) : "", instr: esc(x.instrucoes || ""), itens: [txt + imgs], cols: 1, aluno: esc(aluno || ""), numerar: false });
}
function imprimirPropria(x, aluno, n) {
  var c = ""; for (var i = 0; i < (n || 1); i++) c += (i ? "<div class='pb'></div>" : "") + folhaPropria(x, aluno);
  imprimir(documentoHTML(c, { titulo: x.titulo }), x.titulo + (aluno ? " " + aluno : ""));
}
q("#at-nova").onclick = function () { formAtividade(null); };
function formAtividade(x) {
  x = x || { titulo: "", materia: "Português", habilidade: "", nivel: 2, serie: "", instrucoes: "", conteudo: "", imagens: [] };
  var imgs = (x.imagens || []).slice();
  abrirModal("<h3>" + (x.id ? "Editar atividade" : "Nova atividade") + "</h3><div class='g'><div style='grid-column:1/-1'><label>Título</label><input id='fa-tit' maxlength="+ "'120' value='" + esc(x.titulo) + "'></div>" +
    "<div><label>Matéria</label><select id='fa-mat'>" + PED.MATERIAS.filter(function (m) { return m != "Comportamento"; }).map(function (m) { return "<option" + (m == x.materia ? " selected" : "") + ">" + m + "</option>"; }).join("") + "</select></div>" +
    "<div><label>Habilidade</label><select id='fa-hab'></select></div><div><label>Nível</label><select id='fa-nv'><option value='1'>Fácil</option><option value='2'>Médio</option><option value='3'>Difícil</option></select></div><div><label>Série / ano (opcional)</label><input id='fa-ser' maxlength='40' value='" + esc(x.serie || "") + "' placeholder='Ex.: 2º ano'></div>" +
    "<div style='grid-column:1/-1'><label>Instruções</label><input id='fa-ins' maxlength='200' value='" + esc(x.instrucoes || "") + "' placeholder='Ex.: Leia e responda as perguntas.'></div>" +
    "<div style='grid-column:1/-1'><label>Conteúdo (texto da atividade)</label><textarea id='fa-txt' rows='7' placeholder='Escreva o texto, as perguntas ou os exercícios. Deixe uma linha em branco entre os parágrafos.'>" + esc(x.conteudo || "") + "</textarea></div>" +
    "<div style='grid-column:1/-1'><label>Páginas em imagem (opcional)</label><input type='file' id='fa-img' accept='image/*' multiple><span class='mini'>Fotografe ou escaneie uma atividade pronta. Cada imagem vira uma página com o logotipo.</span><div class='st-fotos' id='fa-imgs' style='margin-top:8px'></div></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button>" + (x.id ? "<button class='b4' id='fa-del'>Excluir</button>" : "") + "<button class='b1' id='fa-ok'>Salvar atividade</button></div>");
  q("#fa-nv").value = x.nivel || 2;
  var habs = function () { var m = q("#fa-mat").value; q("#fa-hab").innerHTML = "<option value=''>Geral</option>" + PED.HAB.filter(function (h) { return h.materia == m; }).map(function (h) { return "<option value='" + h.id + "'" + (h.id == x.habilidade ? " selected" : "") + ">" + esc(h.nome) + "</option>"; }).join(""); };
  q("#fa-mat").onchange = habs; habs();
  var mostra = function () { q("#fa-imgs").innerHTML = imgs.map(function (s, i) { return "<div class='ft'><img src='" + s + "'><button type='button' class='b4 sm' data-rmi='" + i + "'>×</button></div>"; }).join(""); };
  mostra();
  q("#fa-imgs").onclick = function (e) { var b = e.target.closest("[data-rmi]"); if (b) { imgs.splice(+b.dataset.rmi, 1); mostra(); } };
  q("#fa-img").onchange = async function () { for (var i = 0; i < this.files.length; i++) { try { imgs.push(await reduzirImagem(this.files[i], 1600)); } catch (e) { erro(e); } } this.value = ""; mostra(); };
  q("#fa-ok").onclick = async function () {
    var rec = { titulo: q("#fa-tit").value.trim(), materia: q("#fa-mat").value, habilidade: q("#fa-hab").value || null, nivel: +q("#fa-nv").value, serie: q("#fa-ser").value.trim() || null, instrucoes: q("#fa-ins").value.trim() || null, conteudo: q("#fa-txt").value.trim() || null, imagens: imgs };
    if (!rec.titulo) return toast("Informe o título."); if (!rec.conteudo && !imgs.length) return toast("Escreva o conteúdo ou anexe as páginas em imagem.");
    if (!x.id) rec.criado_por = ME.email;
    this.disabled = true; var r = x.id ? await sb.from("atividades").update(rec).eq("id", x.id) : await sb.from("atividades").insert(rec); this.disabled = false;
    if (r.error) return erro(r.error); fecharModal(); toast("Atividade salva no banco."); carregarAtiv();
  };
  if (x.id) q("#fa-del").onclick = async function () { if (!confirm("Excluir esta atividade do banco?")) return; var r = await sb.from("atividades").update({ ativo: false }).eq("id", x.id); if (r.error) return erro(r.error); fecharModal(); carregarAtiv(); };
}
q("#at-aluno").onclick = async function () {
  abrirModal("<h3>Atividades para um aluno</h3><p class='sub'>Escolha o aluno. O sistema usa a leitura do diário para indicar as atividades certas.</p><label>Aluno</label><select id='aa-al'><option value=''>Selecione</option>" + DB.alunos.slice().sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); }).map(function (a) { return "<option value='" + a.contrato_id + "'>" + esc(a.aluno) + "</option>"; }).join("") + "</select><div class='acoes'><button class='b3' data-fechar>Fechar</button></div>", true);
  q("#aa-al").onchange = function () { if (this.value) abrirLeitura(this.value); };
};

// ===================== indicações =====================
async function carregarInd() {
  var R = await Promise.all([seg(sb.from("indicacoes").select("*").order("criado_em", { ascending: false }).limit(300)), seg(sb.from("indicacao_codigos").select("*"))]);
  INDS = R[0]; INDCOD = R[1];
  q("#in-desc").value = CFGP.desc_indicacao || "5"; q("#in-tipo").value = CFGP.ind_premio_tipo || "valor"; q("#in-premio").value = CFGP.ind_premio || "50";
  var conv = INDS.filter(function (i) { return i.status == "convertida" || i.status == "recompensada"; }), premios = INDS.reduce(function (s, i) { return s + Number(i.premio || 0); }, 0);
  q("#in-kpis").innerHTML = kpi("ind", String(INDS.length), "Indicações recebidas") + kpi("ok", String(conv.length), "Viraram matrícula", "", INDS.length ? Math.round(100 * conv.length / INDS.length) + "% de conversão" : "") + kpi("din", "R$ " + brl(premios), "Prêmios concedidos") + kpi("link", String(INDCOD.length), "Famílias com link");
  var rk = {};
  INDS.forEach(function (i) { var k = i.indicador_cpf || i.indicador_nome; var r = rk[k] = rk[k] || { nome: i.indicador_nome, n: 0, c: 0, p: 0 }; r.n++; if (i.status == "convertida" || i.status == "recompensada") r.c++; r.p += Number(i.premio || 0); });
  var lst = Object.keys(rk).map(function (k) { return rk[k]; }).sort(function (a, b) { return b.c - a.c || b.n - a.n; });
  q("#t-rank").innerHTML = lst.slice(0, 15).map(function (r, i) { return "<tr><td><b>" + (i + 1) + "º</b></td><td>" + esc(r.nome || "") + "</td><td>" + r.n + "</td><td>" + r.c + "</td><td>" + "R$ " + brl(r.p) + "</td></tr>"; }).join("") || "<tr><td colspan='5' class='vazio'>Ainda não há indicações.</td></tr>";
  var ST = { pendente: ["pg", "Aguardando matrícula"], convertida: ["az", "Matriculado (sem parcela para o prêmio)"], recompensada: ["ok", "Prêmio aplicado"], cancelada: ["cz", "Cancelada"] };
  q("#t-ind").innerHTML = INDS.map(function (i) { var s = ST[i.status] || ["cz", i.status]; return "<tr><td style='white-space:nowrap'>" + dh(i.criado_em) + "</td><td>" + esc(i.indicador_nome || "") + "</td><td>" + esc(i.indicado_nome || "") + (i.aluno ? "<span class='mini'>Aluno(a): " + esc(i.aluno) + "</span>" : "") + "</td><td>" + (i.origem == "link" ? "Link" : "Contrato") + "</td><td><span class='st " + s[0] + "'>" + s[1] + "</span>" + (i.obs ? "<span class='mini' style='color:#b03a2e'>" + esc(i.obs) + "</span>" : "") + "</td><td>" + (i.premio ? "R$ " + brl(i.premio) : "") + "</td></tr>"; }).join("") || "<tr><td colspan='6' class='vazio'>Nenhuma indicação ainda. Gere o link de uma família e peça para compartilhar.</td></tr>";
}
q("#in-salvar").onclick = async function () {
  var r = await sb.from("config_publica").upsert([{ chave: "desc_indicacao", valor: String(CC.num(q("#in-desc").value) || 0) }, { chave: "ind_premio_tipo", valor: q("#in-tipo").value }, { chave: "ind_premio", valor: String(CC.num(q("#in-premio").value) || 0) }]);
  if (r.error) return erro(r.error); CFGP.desc_indicacao = String(CC.num(q("#in-desc").value) || 0); CFGP.ind_premio_tipo = q("#in-tipo").value; CFGP.ind_premio = String(CC.num(q("#in-premio").value) || 0); toast("Regras salvas.");
};
q("#in-link").onclick = function () {
  var cs = Cs().filter(function (c) { return c.status == "assinado"; }).sort(function (a, b) { return String(a.responsavel).localeCompare(b.responsavel); });
  abrirModal("<h3>Link de indicação</h3><p class='sub'>Cada família tem um link pessoal. Quem chegar por ele ganha " + (CFGP.desc_indicacao || 5) + "% de desconto, e a família que indicou ganha o prêmio na próxima parcela.</p><label>Família</label><select id='il-c'><option value=''>Selecione</option>" + cs.map(function (c) { return "<option value='" + c.id + "'>" + esc(c.responsavel || "") + " (" + esc(c.aluno || "") + ")</option>"; }).join("") + "</select><div id='il-res'></div><div class='acoes'><button class='b3' data-fechar>Fechar</button></div>", true);
  q("#il-c").onchange = async function () {
    var c = contrato(this.value); if (!c) return;
    var r = await sb.rpc("indicacao_codigo_cpf", { p_cpf: (c.dados || {}).c1_cpf || c.responsavel_cpf }); if (r.error) return erro(r.error);
    var url = appUrl() + "/escola?ind=" + r.data, premio = CFGP.ind_premio_tipo == "pct" ? (CFGP.ind_premio || 0) + "% de uma parcela" : "R$ " + brl(CC.num(CFGP.ind_premio || 50));
    var msg = "Olá, " + primeiroNome(c.responsavel) + "! Que tal indicar o Espaço Pequeno Aprendiz para amigos e familiares? Envie este link: " + url + "\nQuem se matricular por ele ganha " + (CFGP.desc_indicacao || 5) + "% de desconto, e você ganha " + premio + " de desconto na sua próxima parcela.";
    var tel = dig((c.dados || {}).c1_tel || c.responsavel_tel); if (tel && tel.length <= 11) tel = "55" + tel;
    q("#il-res").innerHTML = "<div class='resumo' style='margin-top:10px'><b>Link pessoal:</b><br><span class='code'>" + esc(url) + "</span></div><div class='acoes' style='justify-content:flex-start'><button class='b3 sm' id='il-cop'>Copiar link</button>" + (tel ? "<a class='b1 sm' target='_blank' rel='noopener' href='https://api.whatsapp.com/send?phone=" + tel + "&text=" + encodeURIComponent(msg) + "'>Enviar para a família pelo WhatsApp</a>" : "") + "</div>";
    q("#il-cop").onclick = function () { copiar(url); };
  };
};
// desconto automático no Novo contrato quando o CPF tem indicação pendente
f.addEventListener("change", function (e) { if (e.target && e.target.name == "c1_cpf") conferirIndicacao(); });
var _editar5 = editar;
editar = function (id) { _editar5(id); var c = contrato(id); if (c && c.status == "rascunho") conferirIndicacao(); };
async function conferirIndicacao() {
  if (!pode("contratos") || (EDIT && EDIT.status != "rascunho")) return;
  var cp = dig(v("c1_cpf")); if (cp.length != 11 || v("desc_tipo")) return;
  var r = await seg(sb.from("indicacoes").select("indicador_contrato_id,indicador_nome").eq("indicado_cpf", cp).eq("status", "pendente").limit(1));
  if (!r.length || !r[0].indicador_contrato_id) return;
  f.elements.desc_tipo.value = "indicacao"; opcoesIndicacao(); f.elements.desc_pct.value = CFGP.desc_indicacao || "5"; f.elements.desc_ref.value = r[0].indicador_contrato_id;
  f.dispatchEvent(new Event("input", { bubbles: true }));
  toast("Esta família foi indicada por " + (r[0].indicador_nome || "outra família") + ". O desconto de indicação foi aplicado.", 7000);
}

// ===================== site da escola =====================
var SITE_CAMPOS = [["titulo", "Nome no topo", "Espaço Pequeno Aprendiz"], ["slogan", "Frase de destaque", "Acompanhamento pedagógico individual para o seu filho aprender com confiança."],
  ["sobre", "Sobre o espaço", "O Espaço Pequeno Aprendiz é um reforço escolar em Betânia/PE, com acompanhamento individual de cada criança. Trabalhamos leitura, escrita, matemática e as tarefas da escola em turmas pequenas, com a orientação da professora Sara Raquel de Lima Rozendo.", "area"],
  ["diferenciais", "Diferenciais (um por linha)", "Turmas pequenas e atenção individual\nDiário de aula e relatório de evolução para a família\nApoio nas tarefas e provas da escola\nPortal do responsável com parcelas, frequência e avisos", "area"],
  ["como", "Como funciona (um passo por linha)", "Faça a pré-matrícula pelo site\nA escola entra em contato e confirma a turma\nVocê recebe o contrato digital para assinar pelo celular\nAs aulas começam e você acompanha tudo pelo portal", "area"],
  ["whatsapp", "WhatsApp", "(87) 98183-8377"], ["email", "E-mail", "equipe.pequenoaprendiz@gmail.com"], ["endereco", "Endereço", "Sítio Marianos / Vila São Caetano, nº 88, Betânia/PE"],
  ["instagram", "Instagram (opcional)", ""], ["atendimento", "Horário de atendimento", "Segunda a sexta"], ["mostrar_vagas", "Mostrar turmas e vagas", "1", "chk"], ["mostrar_pacotes", "Mostrar os planos no site", "1", "chk"], ["mostrar_precos", "Mostrar os valores dos planos (desmarque para exibir só as informações do plano)", "1", "chk"]];
async function carregarSite() {
  var R = await Promise.all([seg(sb.from("site_conteudo").select("dados").eq("id", 1)), seg(sb.from("site_fotos").select("*").order("ordem")), seg(sb.from("depoimentos").select("*").order("ordem"))]);
  SITE = (R[0][0] || {}).dados || {}; SFOTOS = R[1]; SDEPS = R[2];
  q("#st-campos").innerHTML = SITE_CAMPOS.map(function (c) {
    var val = SITE[c[0]] != null ? SITE[c[0]] : c[2];
    if (c[3] == "chk") return "<div><label class='chk'><input type='checkbox' data-sc='" + c[0] + "'" + (String(val) == "1" ? " checked" : "") + "><span>" + c[1] + "</span></label></div>";
    return "<div" + (c[3] == "area" ? " style='grid-column:1/-1'" : "") + "><label>" + c[1] + "</label>" + (c[3] == "area" ? "<textarea rows='4' data-sc='" + c[0] + "'>" + esc(val) + "</textarea>" : "<input data-sc='" + c[0] + "' value='" + esc(val) + "'>") + "</div>";
  }).join("");
  renderFotos(); renderDeps();
}
q("#st-salvar").onclick = async function () {
  var d = {}; qa("[data-sc]").forEach(function (e) { d[e.dataset.sc] = e.type == "checkbox" ? (e.checked ? "1" : "0") : e.value.trim(); });
  var r = await sb.from("site_conteudo").update({ dados: d, atualizado_em: new Date().toISOString() }).eq("id", 1); if (r.error) return erro(r.error); SITE = d; toast("Site atualizado.");
};
q("#st-copiar").onclick = function () { copiar(appUrl() + "/escola"); };
function renderFotos() { q("#st-fotos").innerHTML = SFOTOS.map(function (x) { return "<div class='ft'><img src='" + x.imagem + "'><input data-fleg='" + x.id + "' value='" + esc(x.legenda || "") + "' placeholder='Legenda'><button type='button' class='b4 sm' data-fdel='" + x.id + "'>×</button></div>"; }).join("") || "<p class='sub'>Nenhuma foto ainda.</p>"; }
q("#st-foto").onchange = async function () {
  for (var i = 0; i < this.files.length; i++) { try { var img = await reduzirImagem(this.files[i], 1400); var r = await sb.from("site_fotos").insert({ imagem: img, ordem: SFOTOS.length + i }); if (r.error) throw r.error; } catch (e) { erro(e); } }
  this.value = ""; carregarSite(); toast("Fotos adicionadas.");
};
q("#st-fotos").addEventListener("click", async function (e) { var b = e.target.closest("[data-fdel]"); if (!b) return; if (!confirm("Remover esta foto do site?")) return; var r = await sb.from("site_fotos").delete().eq("id", b.dataset.fdel); if (r.error) return erro(r.error); carregarSite(); });
q("#st-fotos").addEventListener("change", async function (e) { var i = e.target.closest("[data-fleg]"); if (!i) return; await sb.from("site_fotos").update({ legenda: i.value.trim() }).eq("id", i.dataset.fleg); });
function renderDeps() {
  q("#st-deps").innerHTML = SDEPS.length ? "<ul class='lista'>" + SDEPS.map(function (d) { return "<li><span><b>" + esc(d.nome) + "</b>" + (d.relacao ? " · " + esc(d.relacao) : "") + "<span class='mini'>" + esc(d.texto) + "</span></span><span style='white-space:nowrap'>" + (d.ativo ? "<span class='st ok'>No site</span>" : "<span class='st cz'>Oculto</span>") + " <button class='b3 sm' data-dped='" + d.id + "'>Editar</button></span></li>"; }).join("") + "</ul>" : "<p class='sub'>Nenhum depoimento cadastrado.</p>";
}
q("#st-dep-novo").onclick = function () { formDep(null); };
q("#st-deps").addEventListener("click", function (e) { var b = e.target.closest("[data-dped]"); if (b) formDep(SDEPS.filter(function (d) { return d.id == b.dataset.dped; })[0]); });
function formDep(d) {
  d = d || { nome: "", relacao: "", texto: "", ativo: true };
  abrirModal("<h3>" + (d.id ? "Editar depoimento" : "Novo depoimento") + "</h3><div class='g'><div><label>Nome de quem escreveu</label><input id='dp-nome' maxlength='60' value='" + esc(d.nome) + "'></div><div><label>Relação (opcional)</label><input id='dp-rel' maxlength='60' value='" + esc(d.relacao || "") + "' placeholder='Ex.: mãe do Pedro'></div><div style='grid-column:1/-1'><label>Depoimento</label><textarea id='dp-txt' rows='4' maxlength='600'>" + esc(d.texto) + "</textarea></div><div><label class='chk'><input type='checkbox' id='dp-at'" + (d.ativo ? " checked" : "") + "> Mostrar no site</label></div></div>" +
    "<p class='sub'>Use só depoimentos reais, com a autorização da pessoa.</p><div class='acoes'><button class='b3' data-fechar>Cancelar</button>" + (d.id ? "<button class='b4' id='dp-del'>Excluir</button>" : "") + "<button class='b1' id='dp-ok'>Salvar</button></div>", true);
  q("#dp-ok").onclick = async function () {
    var rec = { nome: q("#dp-nome").value.trim(), relacao: q("#dp-rel").value.trim() || null, texto: q("#dp-txt").value.trim(), ativo: q("#dp-at").checked };
    if (!rec.nome || !rec.texto) return toast("Preencha o nome e o depoimento.");
    var r = d.id ? await sb.from("depoimentos").update(rec).eq("id", d.id) : await sb.from("depoimentos").insert(Object.assign(rec, { ordem: SDEPS.length })); if (r.error) return erro(r.error); fecharModal(); carregarSite();
  };
  if (d.id) q("#dp-del").onclick = async function () { if (!confirm("Excluir este depoimento?")) return; var r = await sb.from("depoimentos").delete().eq("id", d.id); if (r.error) return erro(r.error); fecharModal(); carregarSite(); };
}
// ===================== vagas encerradas (pré-matrículas) =====================
function renderVagas() {
  var enc = CFGP.vagas_encerradas == "1";
  q("#vg-st").innerHTML = enc ? "<span class='st venc'>Vagas encerradas</span>" : "<span class='st ok'>Vagas abertas</span>";
  q("#vg-msg").value = CFGP.vagas_msg || "";
  q("#vg-tog").textContent = enc ? "Reabrir vagas" : "Encerrar vagas"; q("#vg-tog").className = enc ? "b1" : "b4";
  var adm = !!(ME && ME.full); q("#vg-tog").hidden = !adm; q("#vg-salvar").hidden = !adm; q("#vg-msg").disabled = !adm;
}
var _aoMostrar5 = window.aoMostrar;
window.aoMostrar = function (vw) { if (_aoMostrar5) _aoMostrar5(vw); if (vw == "pre") renderVagas(); };
async function salvarVagas(enc) {
  var rows = [{ chave: "vagas_msg", valor: q("#vg-msg").value.trim() || "As vagas estão encerradas no momento." }];
  if (enc != null) rows.push({ chave: "vagas_encerradas", valor: enc ? "1" : "0" });
  var r = await sb.from("config_publica").upsert(rows); if (r.error) return erro(r.error);
  rows.forEach(function (x) { CFGP[x.chave] = x.valor; }); renderVagas();
  toast(enc == null ? "Mensagem salva." : enc ? "Vagas encerradas. O site e o link de pré-matrícula não aceitam novos pedidos." : "Vagas reabertas. Os pedidos voltam a ser aceitos.", 6000);
}
q("#vg-tog").onclick = function () {
  var enc = CFGP.vagas_encerradas != "1";
  if (enc && !confirm("Encerrar as vagas? O site e o link de pré-matrícula vão parar de aceitar novos pedidos.")) return;
  salvarVagas(enc);
};
q("#vg-salvar").onclick = function () { salvarVagas(null); };

