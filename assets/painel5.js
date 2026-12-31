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
    if (b.dataset.pcus) ativFull(ATIV.filter(function (x) { return x.id == b.dataset.pcus; })[0]).then(function (x) { imprimirPropria(x, a.aluno); });
  };
  q("#lt-imp").onclick = function () {
    var corpo = "<p style='text-align:center;font-weight:bold;font-size:14pt;margin:0'>RELATÓRIO DE EVOLUÇÃO</p><p style='text-align:center;margin:2pt 0 10pt'>" + esc(a.aluno) + " · emitido em " + dmy(hojeISO()) + "</p>" + q("#lt-txt").innerHTML +
      (A.itens.length ? "<table style='width:100%;border-collapse:collapse;margin-top:8pt;font-size:10.5pt'><tr><th style='text-align:left;border-bottom:1pt solid #999;padding:3pt'>Habilidade</th><th style='border-bottom:1pt solid #999;padding:3pt'>Média</th><th style='border-bottom:1pt solid #999;padding:3pt'>Situação</th></tr>" + A.itens.map(function (i) { return "<tr><td style='padding:3pt;border-bottom:0.5pt solid #ddd'>" + esc(i.hab.nome) + "</td><td style='text-align:center;padding:3pt;border-bottom:0.5pt solid #ddd'>" + PED.f1(i.media) + " de 5</td><td style='text-align:center;padding:3pt;border-bottom:0.5pt solid #ddd'>" + rot[i.status] + "</td></tr>"; }).join("") + "</table>" : "") +
      "<p style='margin-top:30pt;text-align:center'>______________________________________<br>Professora responsável</p>";
    imprimir(documentoHTML(corpo, { titulo: "Relatório de evolução " + a.aluno }), "Relatório de evolução " + a.aluno);
  };
}

// ===================== banco de atividades =====================
// ===================== banco de atividades (estilo Drive) =====================
var AT = { mat: "", pasta: null, vis: "grade" }, ATPAS = [];
try { var _atv = JSON.parse(sessionStorage.getItem("pa_at") || "{}"); if (_atv.vis) AT = Object.assign(AT, _atv); } catch (e) { }
var COR_MAT = ["#5b2d8e", "#1f8a55", "#2b6cb0", "#c0392b", "#b7791f", "#0f7d86", "#8e44ad", "#d35400", "#34495e"];
function corMat(m) { var i = PED.MATERIAS.indexOf(m); return COR_MAT[(i < 0 ? 0 : i) % COR_MAT.length]; }
function icPasta(c) { return "<svg width='26' height='22' viewBox='0 0 24 20'><path d='M2 3.5A1.5 1.5 0 0 1 3.5 2h5l2 2.2h10A1.5 1.5 0 0 1 22 5.7V16.5A1.5 1.5 0 0 1 20.5 18h-17A1.5 1.5 0 0 1 2 16.5z' fill='" + c + "'/></svg>"; }
function materiasAt() { return PED.MATERIAS.filter(function (x) { return x != "Comportamento"; }); }
function salvarAtEstado() { try { sessionStorage.setItem("pa_at", JSON.stringify(AT)); } catch (e) { } }
async function carregarAtiv() {
  var R = await Promise.all([seg(sb.from("atividades").select("id,created_at,titulo,materia,habilidade,nivel,serie,instrucoes,conteudo,ativo,pasta_id,capa,paginas,criado_por").order("titulo")), seg(sb.from("atividade_pastas").select("*").order("nome"))]);
  ATIV = R[0]; ATPAS = R[1];
  if (AT.pasta && !pastaAt(AT.pasta)) AT.pasta = null;
  renderAtiv();
}
function pastaAt(id) { return ATPAS.filter(function (p) { return p.id == id; })[0]; }
function subpastas(mat, pai) { return ATPAS.filter(function (p) { return p.materia == mat && (p.parent_id || null) == (pai || null); }); }
function descendentes(id) { var r = [id]; ATPAS.forEach(function (p) { if (p.parent_id == id) r = r.concat(descendentes(p.id)); }); return r; }
function caminho(id) { var r = [], p = pastaAt(id); while (p) { r.unshift(p); p = pastaAt(p.parent_id); } return r; }
function qtdPasta(id) { var ds = descendentes(id); return ATIV.filter(function (x) { return x.ativo && ds.indexOf(x.pasta_id) >= 0; }).length; }
function geradas(mat) { return Object.keys(PED.GER).filter(function (k) { return PED.GER[k].materia == mat; }); }
function itemG(k) { var g = PED.GER[k]; return { tipo: "g", id: k, titulo: g.titulo, materia: g.materia, habilidade: g.hab, instr: g.instr }; }
function itemC(x) { return { tipo: "c", id: x.id, titulo: x.titulo, materia: x.materia, habilidade: x.habilidade, instr: x.instrucoes, nivel: x.nivel, serie: x.serie, capa: x.capa, pags: x.paginas, txt: x.conteudo, pasta: x.pasta_id }; }
function ir(mat, pasta) { AT.mat = mat || ""; AT.pasta = pasta || null; q("#at-busca").value = ""; salvarAtEstado(); renderAtiv(); }
function renderAtiv() {
  var area = q("#dv-area"); area.classList.toggle("dv-lista", AT.vis == "lista");
  qa(".dv-vis button").forEach(function (b) { b.classList.toggle("on", b.dataset.vis == AT.vis); });
  var busca = q("#at-busca").value.trim().toLowerCase(), tr = "<a data-ir='' class='" + (!AT.mat ? "at" : "") + "'>Banco de atividades</a>";
  if (AT.mat) { tr += "<span class='sep'>›</span><a data-ir='" + esc(AT.mat) + "' class='" + (!AT.pasta ? "at" : "") + "'>" + esc(AT.mat) + "</a>"; }
  if (AT.pasta == "_ger") tr += "<span class='sep'>›</span><a class='at'>⚡ Gera sozinha</a>";
  else caminho(AT.pasta).forEach(function (p, i, L) { tr += "<span class='sep'>›</span><a data-ir='" + esc(AT.mat) + "' data-p='" + p.id + "' class='" + (i == L.length - 1 ? "at" : "") + "'>" + esc(p.nome) + "</a>"; });
  q("#dv-trilha").innerHTML = busca ? "<a data-ir=''>Banco de atividades</a><span class='sep'>›</span><a class='at'>Resultados para “" + esc(busca) + "”</a>" : tr;
  var pastas = [], arqs = [];
  if (busca) {
    arqs = Object.keys(PED.GER).map(itemG).concat(ATIV.filter(function (x) { return x.ativo; }).map(itemC)).filter(function (x) { return (x.titulo + " " + (x.habilidade ? PED.hab(x.habilidade).nome : "") + " " + x.materia + " " + (x.serie || "")).toLowerCase().indexOf(busca) >= 0; });
  } else if (!AT.mat) {
    pastas = materiasAt().map(function (m) { var n = ATIV.filter(function (x) { return x.ativo && x.materia == m; }).length + geradas(m).length; return { mat: m, nome: m, n: n, cor: corMat(m), fixa: 1 }; });
  } else if (AT.pasta == "_ger") {
    arqs = geradas(AT.mat).map(itemG);
  } else {
    if (!AT.pasta && geradas(AT.mat).length) pastas.push({ ger: 1, nome: "⚡ Gera sozinha", n: geradas(AT.mat).length, cor: "#1f8a55", fixa: 1 });
    subpastas(AT.mat, AT.pasta).forEach(function (p) { pastas.push({ id: p.id, nome: p.nome, n: qtdPasta(p.id), cor: p.cor || corMat(AT.mat) }); });
    arqs = ATIV.filter(function (x) { return x.ativo && x.materia == AT.mat && (x.pasta_id || null) == (AT.pasta || null); }).map(itemC);
  }
  q("#dv-pastas").innerHTML = pastas.length ? "<div class='dv-h'>Pastas</div><div class='dv-pastas'>" + pastas.map(function (p) {
    var at = p.mat ? "data-pm='" + esc(p.mat) + "'" : p.ger ? "data-pg='1'" : "data-pp='" + p.id + "'";
    return "<div class='dv-pasta' " + at + ">" + icPasta(p.cor) + "<div class='nm'><b title='" + esc(p.nome) + "'>" + esc(p.nome) + "</b><small>" + p.n + " atividade" + (p.n == 1 ? "" : "s") + "</small></div>" + (p.fixa ? "" : "<button type='button' class='dv-k' data-pk='" + p.id + "' title='Mais opções'>⋮</button>") + "</div>";
  }).join("") + "</div>" : "";
  var NV = { 1: "Fácil", 2: "Médio", 3: "Difícil" };
  q("#dv-arqs").innerHTML = arqs.length ? "<div class='dv-h'>Atividades</div><div class='dv-arqs'>" + arqs.map(function (x) {
    var th = x.tipo == "g" ? "<span class='ic'>⚡</span>" : x.capa ? "<img loading='lazy' src='" + x.capa + "'>" : x.txt ? "<div class='txt'>" + esc(String(x.txt).slice(0, 420)) + "</div>" : "<span class='ic'>📄</span>";
    var ic = x.tipo == "g" ? "⚡" : x.pags ? "🖼" : "📝";
    return "<div class='dv-arq' data-" + (x.tipo == "g" ? "ag" : "ac") + "='" + x.id + "'" + (x.tipo == "c" ? " draggable='true'" : "") + "><div class='cab'>" + ic + "<span title='" + esc(x.titulo) + "'>" + esc(x.titulo) + "</span><button type='button' class='dv-k' data-k" + x.tipo + "='" + x.id + "'>⋮</button></div><div class='th'>" + th + "</div>" +
      "<div class='pe'>" + (busca || !AT.mat ? "<i>" + esc(x.materia) + "</i>" : "") + (x.habilidade ? "<i>" + esc(PED.hab(x.habilidade).nome) + "</i>" : "") + (x.tipo == "g" ? "<i class='auto'>Gera sozinha</i>" : (NV[x.nivel] ? "<i>" + NV[x.nivel] + "</i>" : "")) + (x.serie ? "<i>" + esc(x.serie) + "</i>" : "") + (x.pags ? "<i>" + x.pags + " pág.</i>" : "") + "</div></div>";
  }).join("") + "</div>" : (pastas.length || !AT.mat ? "" : "<div class='dv-vazio'><b>Esta pasta está vazia</b>Arraste arquivos (imagens ou PDF) para cá ou use <b style='display:inline;font-size:inherit'>+ Novo › Enviar atividades em massa</b>.</div>");
}
q("#at-busca").oninput = renderAtiv;
qa(".dv-vis button").forEach(function (b) { b.onclick = function () { AT.vis = b.dataset.vis; salvarAtEstado(); renderAtiv(); }; });
q("#dv-trilha").addEventListener("click", function (e) { var a = e.target.closest("[data-ir]"); if (a) ir(a.dataset.ir, a.dataset.p); });
q("#dv-novo").onclick = function (e) { e.stopPropagation(); q("#dv-nmenu").hidden = !q("#dv-nmenu").hidden; };
document.addEventListener("click", function () { var m = q("#dv-nmenu"); if (m) m.hidden = true; fecharCtx(); });
q("#dv-nmenu").addEventListener("click", function (e) {
  var b = e.target.closest("[data-nv]"); if (!b) return; q("#dv-nmenu").hidden = true;
  if (b.dataset.nv == "massa") abrirMassaAtiv();
  if (b.dataset.nv == "pasta") novaPasta();
  if (b.dataset.nv == "escrita") formAtividade(null);
});
function pastaReal() { return AT.pasta && AT.pasta != "_ger" ? AT.pasta : null; }
function novaPasta(cb, mat, pai) {
  mat = mat || AT.mat; pai = pai === undefined ? pastaReal() : pai;
  abrirModal("<h3>Nova pasta</h3><div class='g'><div><label>Disciplina</label><select id='np-mat'>" + materiasAt().map(function (m) { return "<option" + (m == mat ? " selected" : "") + ">" + m + "</option>"; }).join("") + "</select></div><div><label>Nome da pasta</label><input id='np-nome' maxlength='80' placeholder='Ex.: 2º ano, Frações, Leitura'></div></div><div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='np-ok'>Criar</button></div>", true);
  if (mat && pai) q("#np-mat").disabled = true;
  setTimeout(function () { q("#np-nome").focus(); }, 50);
  q("#np-nome").onkeydown = function (e) { if (e.key == "Enter") q("#np-ok").click(); };
  q("#np-ok").onclick = async function () {
    var n = q("#np-nome").value.trim(); if (!n) return toast("Informe o nome da pasta.");
    var m = q("#np-mat").value, rec = { materia: m, nome: n, parent_id: m == mat ? pai : null, criado_por: ME.email };
    var r = await sb.from("atividade_pastas").insert(rec).select("*").single(); if (r.error) return erro(r.error);
    ATPAS.push(r.data); fecharModal(); toast("Pasta criada."); if (cb) cb(r.data); else { if (!AT.mat) ir(m, null); else renderAtiv(); }
  };
}
// abrir pastas e atividades
q("#dv-area").addEventListener("click", function (e) {
  var k = e.target.closest(".dv-k"); if (k) { e.stopPropagation(); return menuCtx(k, k.dataset); }
  var p = e.target.closest(".dv-pasta"); if (p) { if (p.dataset.pm) return ir(p.dataset.pm); if (p.dataset.pg) return ir(AT.mat, "_ger"); return ir(AT.mat, p.dataset.pp); }
  var a = e.target.closest(".dv-arq"); if (!a) return;
  if (a.dataset.ag) return opcoesGerada(a.dataset.ag);
  abrirPropria(a.dataset.ac);
});
q("#dv-area").addEventListener("contextmenu", function (e) {
  var a = e.target.closest(".dv-arq,.dv-pasta[data-pp]"); if (!a) return; e.preventDefault();
  var d = a.dataset.ac ? { kc: a.dataset.ac } : a.dataset.ag ? { kg: a.dataset.ag } : { pk: a.dataset.pp };
  menuCtx({ getBoundingClientRect: function () { return { left: e.clientX, bottom: e.clientY, right: e.clientX }; } }, d);
});
function fecharCtx() { var m = q("#dv-ctx"); if (m) m.remove(); }
function menuCtx(el, d) {
  fecharCtx(); var r = el.getBoundingClientRect(), h = "";
  if (d.kg) h = "<button data-c='gimp'>🖨 Imprimir / gerar</button>";
  if (d.kc) h = "<button data-c='imp'>🖨 Imprimir</button><button data-c='ed'>✏ Editar</button><button data-c='mov'>📂 Mover para…</button><button data-c='dup'>⧉ Fazer uma cópia</button><hr><button data-c='del' style='color:#b03a2e'>🗑 Excluir</button>";
  if (d.pk) h = "<button data-c='pab'>📂 Abrir</button><button data-c='pren'>✏ Renomear</button><button data-c='pmov'>↪ Mover para…</button><button data-c='psub'>📁 Nova subpasta</button><button data-c='penv'>⬆ Enviar atividades para esta pasta</button><hr><button data-c='pdel' style='color:#b03a2e'>🗑 Excluir pasta</button>";
  var m = document.createElement("div"); m.id = "dv-ctx"; m.className = "dv-menu dv-ctx"; m.innerHTML = h; document.body.appendChild(m);
  var x = Math.min(r.left, innerWidth - m.offsetWidth - 10), y = r.bottom + 4; if (y + m.offsetHeight > innerHeight - 10) y = Math.max(10, innerHeight - m.offsetHeight - 10);
  m.style.left = x + "px"; m.style.top = y + "px";
  m.onclick = async function (e) {
    e.stopPropagation(); var b = e.target.closest("[data-c]"); if (!b) return; var c = b.dataset.c; fecharCtx();
    var id = d.kc || d.pk, x0 = d.kc ? ATIV.filter(function (z) { return z.id == id; })[0] : null, p0 = d.pk ? pastaAt(id) : null;
    if (c == "gimp") return opcoesGerada(d.kg);
    if (c == "imp") return abrirPropria(id);
    if (c == "ed") return formAtividade(await ativFull(x0));
    if (c == "mov") return moverPara({ ativ: x0 });
    if (c == "dup") { var f = await ativFull(x0), rec = {}; ["titulo", "materia", "habilidade", "nivel", "serie", "instrucoes", "conteudo", "imagens", "pasta_id", "capa", "paginas"].forEach(function (k) { rec[k] = f[k]; }); rec.titulo = "Cópia de " + rec.titulo; rec.criado_por = ME.email; var r1 = await sb.from("atividades").insert(rec); if (r1.error) return erro(r1.error); toast("Cópia criada."); return carregarAtiv(); }
    if (c == "del") { if (!confirm("Excluir a atividade “" + x0.titulo + "”?")) return; var r2 = await sb.from("atividades").update({ ativo: false }).eq("id", id); if (r2.error) return erro(r2.error); toast("Atividade excluída."); return carregarAtiv(); }
    if (c == "pab") return ir(p0.materia, id);
    if (c == "pren") { var n = prompt("Novo nome da pasta:", p0.nome); if (!n || !n.trim()) return; var r3 = await sb.from("atividade_pastas").update({ nome: n.trim().slice(0, 80) }).eq("id", id); if (r3.error) return erro(r3.error); return carregarAtiv(); }
    if (c == "pmov") return moverPara({ pasta: p0 });
    if (c == "psub") return novaPasta(function () { renderAtiv(); }, p0.materia, id);
    if (c == "penv") return abrirMassaAtiv(null, p0.materia, id);
    if (c == "pdel") {
      var n2 = qtdPasta(id); if (!confirm("Excluir a pasta “" + p0.nome + "” e as subpastas dela?" + (n2 ? "\n\nAs " + n2 + " atividade(s) que estão dentro NÃO são apagadas: voltam para a pasta principal de " + p0.materia + "." : ""))) return;
      var r4 = await sb.from("atividade_pastas").delete().eq("id", id); if (r4.error) return erro(r4.error); toast("Pasta excluída."); return carregarAtiv();
    }
  };
}
function opcoesPastas(sel, excluir) {
  var h = "";
  materiasAt().forEach(function (m) {
    h += "<option value='" + esc(m) + "|'" + (sel == m + "|" ? " selected" : "") + ">📚 " + esc(m) + "</option>";
    (function rec(pai, nv) { subpastas(m, pai).forEach(function (p) { if (excluir && excluir.indexOf(p.id) >= 0) return; h += "<option value='" + esc(m) + "|" + p.id + "'" + (sel == m + "|" + p.id ? " selected" : "") + ">" + "\u00a0\u00a0\u00a0\u00a0".repeat(nv) + "📁 " + esc(p.nome) + "</option>"; rec(p.id, nv + 1); }); })(null, 1);
  });
  return h;
}
function moverPara(o) {
  var nome = o.ativ ? o.ativ.titulo : o.pasta.nome, atual = o.ativ ? o.ativ.materia + "|" + (o.ativ.pasta_id || "") : o.pasta.materia + "|" + (o.pasta.parent_id || "");
  abrirModal("<h3>Mover “" + esc(nome) + "”</h3><label>Para</label><select id='mv-dest' size='10' style='height:auto'>" + opcoesPastas(atual, o.pasta ? descendentes(o.pasta.id) : null) + "</select><div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='mv-ok'>Mover aqui</button></div>", true);
  q("#mv-ok").onclick = async function () {
    var v = q("#mv-dest").value.split("|"), m = v[0], p = v[1] || null, r;
    if (o.ativ) r = await sb.from("atividades").update({ materia: m, pasta_id: p }).eq("id", o.ativ.id);
    else { r = await sb.from("atividade_pastas").update({ materia: m, parent_id: p }).eq("id", o.pasta.id); if (!r.error && m != o.pasta.materia) { var ds = descendentes(o.pasta.id); await sb.from("atividade_pastas").update({ materia: m }).in("id", ds); await sb.from("atividades").update({ materia: m }).in("pasta_id", ds); } }
    if (r.error) return erro(r.error); fecharModal(); toast("Movido."); carregarAtiv();
  };
}
async function ativFull(x) {
  if (!x) return x; if (x.imagens) return x;
  var r = await seg(sb.from("atividades").select("*").eq("id", x.id)); if (r[0]) Object.assign(x, r[0]); return x;
}
async function abrirPropria(id) { var x = ATIV.filter(function (z) { return z.id == id; })[0]; if (!x) return; opcoesPropria(await ativFull(x)); }
// arrastar atividades para pastas
q("#dv-area").addEventListener("dragstart", function (e) { var a = e.target.closest(".dv-arq[data-ac]"); if (!a) return; e.dataTransfer.setData("text/pa-ativ", a.dataset.ac); e.dataTransfer.effectAllowed = "move"; });
q("#dv-area").addEventListener("dragover", function (e) {
  var tipos = Array.prototype.slice.call(e.dataTransfer.types || []);
  if (tipos.indexOf("text/pa-ativ") >= 0) { var p = e.target.closest(".dv-pasta[data-pp]"); qa(".dv-pasta.alvo").forEach(function (x) { if (x != p) x.classList.remove("alvo"); }); if (p) { e.preventDefault(); p.classList.add("alvo"); } return; }
  if (tipos.indexOf("Files") >= 0 && AT.mat && AT.pasta != "_ger") { e.preventDefault(); q("#dv-area").classList.add("soltando"); }
});
q("#dv-area").addEventListener("dragleave", function (e) { if (!q("#dv-area").contains(e.relatedTarget)) { q("#dv-area").classList.remove("soltando"); qa(".dv-pasta.alvo").forEach(function (x) { x.classList.remove("alvo"); }); } });
q("#dv-area").addEventListener("drop", async function (e) {
  q("#dv-area").classList.remove("soltando"); qa(".dv-pasta.alvo").forEach(function (x) { x.classList.remove("alvo"); });
  var id = e.dataTransfer.getData("text/pa-ativ");
  if (id) { var p = e.target.closest(".dv-pasta[data-pp]"); if (!p) return; e.preventDefault(); var r = await sb.from("atividades").update({ pasta_id: p.dataset.pp, materia: AT.mat }).eq("id", id); if (r.error) return erro(r.error); toast("Atividade movida."); return carregarAtiv(); }
  if (e.dataTransfer.files && e.dataTransfer.files.length && AT.mat && AT.pasta != "_ger") { e.preventDefault(); abrirMassaAtiv(e.dataTransfer.files); }
});
// ---------- envio em massa ----------
var PDFJS = null;
function carregarPdfJs() {
  if (PDFJS) return Promise.resolve(PDFJS);
  return new Promise(function (ok, falha) {
    var s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; PDFJS = window.pdfjsLib; ok(PDFJS); };
    s.onerror = function () { falha(new Error("Não foi possível carregar o leitor de PDF. Verifique a internet.")); }; document.head.appendChild(s);
  });
}
async function pdfParaImagens(arq, max, lim) {
  var lib = await carregarPdfJs(), doc = await lib.getDocument({ data: await arq.arrayBuffer() }).promise, out = [], n = Math.min(doc.numPages, lim);
  for (var i = 1; i <= n; i++) {
    var pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), esc0 = Math.min(2.5, max / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: esc0 }), cv = document.createElement("canvas");
    cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: cx, viewport: vp }).promise; out.push(cv.toDataURL("image/jpeg", 0.82));
  }
  return { imgs: out, total: doc.numPages };
}
function miniatura(src, max) {
  return new Promise(function (ok) { var im = new Image(); im.onload = function () { var e = Math.min(1, max / im.width), cv = document.createElement("canvas"); cv.width = Math.round(im.width * e); cv.height = Math.round(im.height * e); var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); ok(cv.toDataURL("image/jpeg", 0.7)); }; im.onerror = function () { ok(null); }; im.src = src; });
}
function tituloArquivo(n) { var t = String(n || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Atividade"; }
function abrirMassaAtiv(arquivos, mat, pasta, est) {
  mat = mat || AT.mat || materiasAt()[0]; pasta = pasta === undefined ? pastaReal() : pasta;
  abrirModal("<h3>Enviar atividades em massa</h3><p class='sub' style='margin-top:0'>Escolha a disciplina e a pasta, depois selecione ou arraste os arquivos. Aceita imagens (JPG, PNG) e PDF. Cada página sai com o logotipo do Espaço Pequeno Aprendiz.</p>" +
    "<div class='g'><div style='grid-column:1/-1'><label>Salvar em</label><div style='display:flex;gap:6px'><select id='mz-dest' style='flex:1'>" + opcoesPastas(mat + "|" + (pasta || "")) + "</select><button type='button' class='b3 sm' id='mz-np' title='Nova pasta'>+ Pasta</button></div></div>" +
    "<div><label>Habilidade</label><select id='mz-hab'></select></div><div><label>Nível</label><select id='mz-nv'><option value='1'>Fácil</option><option value='2' selected>Médio</option><option value='3'>Difícil</option></select></div>" +
    "<div><label>Série / ano (opcional)</label><input id='mz-ser' maxlength='40' placeholder='Ex.: 2º ano'></div><div><label>Como salvar</label><select id='mz-modo'><option value='cada'>Cada arquivo vira uma atividade</option><option value='uma'>Juntar tudo em uma atividade</option></select></div>" +
    "<div style='grid-column:1/-1' id='mz-unica' hidden><label>Título da atividade</label><input id='mz-tit' maxlength='120'></div></div>" +
    "<div class='mz-zona' id='mz-zona' style='margin-top:12px'><b style='color:var(--roxo)'>Clique para escolher os arquivos</b> ou arraste para cá<br><span class='mini' style='display:inline'>Até 40 arquivos por vez · PDF até 30 páginas cada</span><input type='file' id='mz-arq' multiple accept='image/*,application/pdf' hidden></div>" +
    "<div class='mz-lst' id='mz-lst'></div>" +
    "<div class='acoes'><span class='mini' id='mz-info' style='margin-right:auto;align-self:center'></span><button class='b3' data-fechar>Cancelar</button><button class='b1' id='mz-ok' disabled>Salvar atividades</button></div>");
  var habs = function () { var m = q("#mz-dest").value.split("|")[0]; q("#mz-hab").innerHTML = "<option value=''>Geral</option>" + PED.HAB.filter(function (h) { return h.materia == m; }).map(function (h) { return "<option value='" + h.id + "'>" + esc(h.nome) + "</option>"; }).join(""); };
  q("#mz-dest").onchange = habs; habs();
  var MZ = { F: est ? est.F : [] };
  q("#mz-np").onclick = function () {
    var v = q("#mz-dest").value.split("|"), salvo = { F: MZ.F, hab: q("#mz-hab").value, nv: q("#mz-nv").value, ser: q("#mz-ser").value, modo: q("#mz-modo").value, tit: q("#mz-tit").value };
    novaPasta(function (p) { abrirMassaAtiv(null, p.materia, p.id, salvo); }, v[0], v[1] || null);
  };
  q("#mz-modo").onchange = function () { var u = this.value == "uma"; q("#mz-unica").hidden = !u; if (u && !q("#mz-tit").value && MZ.F[0]) q("#mz-tit").value = MZ.F[0].titulo; mostrar0(); };
  var z = q("#mz-zona");
  z.onclick = function () { q("#mz-arq").click(); };
  z.ondragover = function (e) { e.preventDefault(); z.classList.add("on"); }; z.ondragleave = function () { z.classList.remove("on"); };
  z.ondrop = function (e) { e.preventDefault(); e.stopPropagation(); z.classList.remove("on"); adicionar(e.dataTransfer.files); };
  q("#mz-arq").onchange = function () { adicionar(this.files); this.value = ""; };
  function mostrar0() {
    var uma = q("#mz-modo").value == "uma", pr = MZ.F.filter(function (f) { return f.ok; }), pg = pr.reduce(function (s, f) { return s + f.imgs.length; }, 0);
    q("#mz-lst").innerHTML = MZ.F.map(function (f, i) {
      return "<div class='mz-it'>" + (f.capa ? "<img src='" + f.capa + "'>" : "<img>") + (uma ? "<span style='flex:1;font-size:13.5px'>" + esc(f.nome) + "</span>" : "<input data-mzt='" + i + "' value='" + esc(f.titulo) + "' maxlength='120'>") + "<small>" + (f.erro ? "<span style='color:#b03a2e'>" + esc(f.erro) + "</span>" : f.ok ? f.imgs.length + " pág." + (f.cortado ? " (de " + f.cortado + ")" : "") : "lendo…") + (f.salvo ? " <span class='st ok'>Salvo</span>" : "") + "</small><button type='button' class='dv-k' data-mzr='" + i + "' title='Remover'>×</button></div>";
    }).join("");
    q("#mz-info").textContent = MZ.F.length ? (uma ? "1 atividade com " + pg + " página(s)" : pr.length + " atividade(s), " + pg + " página(s)") : "";
    q("#mz-ok").disabled = !pr.length || MZ.F.some(function (f) { return !f.ok && !f.erro; });
  }
  q("#mz-lst").addEventListener("input", function (e) { var i = e.target.dataset.mzt; if (i != null) MZ.F[+i].titulo = e.target.value; });
  q("#mz-lst").addEventListener("click", function (e) { var b = e.target.closest("[data-mzr]"); if (b) { MZ.F.splice(+b.dataset.mzr, 1); mostrar0(); } });
  async function adicionar(lista) {
    var arr = Array.prototype.slice.call(lista || []).filter(function (f) { return /^image\//.test(f.type) || f.type == "application/pdf" || /\.pdf$/i.test(f.name); });
    if (!arr.length) return toast("Escolha imagens ou arquivos PDF.");
    if (MZ.F.length + arr.length > 40) { toast("Máximo de 40 arquivos por envio. Os primeiros foram adicionados."); arr = arr.slice(0, Math.max(0, 40 - MZ.F.length)); }
    var novos = arr.map(function (a) { return { arq: a, nome: a.name, titulo: tituloArquivo(a.name), imgs: [], ok: false }; });
    MZ.F = MZ.F.concat(novos); mostrar0();
    for (var i = 0; i < novos.length; i++) {
      var f = novos[i];
      try {
        if (/pdf/i.test(f.arq.type) || /\.pdf$/i.test(f.nome)) { var r = await pdfParaImagens(f.arq, 1600, 30); f.imgs = r.imgs; if (r.total > 30) f.cortado = r.total; }
        else f.imgs = [await reduzirImagem(f.arq, 1600)];
        if (!f.imgs.length) throw new Error("arquivo vazio");
        f.capa = await miniatura(f.imgs[0], 320); f.ok = true;
      } catch (er) { f.erro = "Não foi possível ler"; }
      mostrar0();
    }
  }
  q("#mz-ok").onclick = async function () {
    var v = q("#mz-dest").value.split("|"), base = { materia: v[0], pasta_id: v[1] || null, habilidade: q("#mz-hab").value || null, nivel: +q("#mz-nv").value, serie: q("#mz-ser").value.trim() || null, criado_por: ME.email };
    var ok = MZ.F.filter(function (f) { return f.ok && !f.salvo; }), bt = this; if (!ok.length) return;
    bt.disabled = true; var feitos = 0, falhas = 0;
    var lotes = q("#mz-modo").value == "uma" ? [{ titulo: (q("#mz-tit").value.trim() || ok[0].titulo), imgs: [].concat.apply([], ok.map(function (f) { return f.imgs; })), capa: ok[0].capa, fs: ok }] : ok.map(function (f) { return { titulo: f.titulo.trim() || tituloArquivo(f.nome), imgs: f.imgs, capa: f.capa, fs: [f] }; });
    for (var i = 0; i < lotes.length; i++) {
      var L = lotes[i]; bt.textContent = "Salvando " + (i + 1) + " de " + lotes.length + "…";
      var r = await sb.from("atividades").insert(Object.assign({}, base, { titulo: L.titulo.slice(0, 120), imagens: L.imgs, capa: L.capa, paginas: L.imgs.length }));
      if (r.error) { falhas++; L.fs.forEach(function (f) { f.erro = "Erro ao salvar"; f.ok = false; }); } else { feitos++; L.fs.forEach(function (f) { f.salvo = true; }); }
      mostrar0();
    }
    bt.textContent = "Salvar atividades";
    if (!falhas) { fecharModal(); toast(feitos + " atividade(s) salva(s) em " + v[0] + "."); AT.mat = v[0]; AT.pasta = v[1] || null; salvarAtEstado(); }
    else toast(feitos + " salva(s), " + falhas + " com erro. Tente de novo as que falharam.", 7000);
    carregarAtiv();
  };
  if (est) { q("#mz-hab").value = est.hab; q("#mz-nv").value = est.nv; q("#mz-ser").value = est.ser; q("#mz-modo").value = est.modo; q("#mz-tit").value = est.tit; q("#mz-unica").hidden = est.modo != "uma"; mostrar0(); }
  if (arquivos) adicionar(arquivos);
}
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
    var rec = { titulo: q("#fa-tit").value.trim(), materia: q("#fa-mat").value, habilidade: q("#fa-hab").value || null, nivel: +q("#fa-nv").value, serie: q("#fa-ser").value.trim() || null, instrucoes: q("#fa-ins").value.trim() || null, conteudo: q("#fa-txt").value.trim() || null, imagens: imgs, paginas: imgs.length, capa: imgs.length ? await miniatura(imgs[0], 320) : null };
    if (!x.id) { var _v = q("#fa-mat").value; rec.pasta_id = _v == AT.mat ? pastaReal() : null; }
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

