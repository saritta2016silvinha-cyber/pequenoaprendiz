// Portal do responsável
var PT = { token: "", d: null, sel: 0, aba: "inicio", finTab: "abertas", mes: null };
function q(s) { return document.querySelector(s); }
function qa(s) { return [].slice.call(document.querySelectorAll(s)); }
var WA_ESCOLA = "5587981838377";
var ICD = { contrato: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M9 15l2 2 4-4", assinar: "M12 20h9 M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z", aditivo: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M12 11v6 M9 14h6", rescisao: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M9 13h6", declaracao: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M9 13h6 M9 17h6", frequencia: "M4 4h16v16H4z M8 12l3 3 5-6", notificacao: "M12 9v4 M12 17h.01 M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" };
function svg(d) { return "<svg viewBox='0 0 24 24'><path d='" + d + "'/></svg>"; }
function brl2(n) { return "R$ " + Number(n || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
function dmy2(s) { return s ? String(s).slice(0, 10).split("-").reverse().join("/") : ""; }
function hoje() { var d = new Date(Date.now() - 3 * 3600000); return d.toISOString().slice(0, 10); }
function mCpf(v) { v = v.replace(/\D/g, "").slice(0, 11); return v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"); }
function mTel(v) { v = v.replace(/\D/g, "").slice(0, 11); return v.length > 10 ? v.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : v.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, ""); }
function pcall(acao, body) { return api(acao, Object.assign({ token: PT.token }, body || {}), "portal"); }
function guardar(t) { PT.token = t; try { t ? localStorage.setItem("pa_portal", t) : localStorage.removeItem("pa_portal"); } catch (e) { } }
function modal(h) { q("#pt-mbox").innerHTML = h; q("#pt-modal").hidden = false; }
function fecharM() { q("#pt-modal").hidden = true; }
q("#pt-modal").addEventListener("click", function (e) { if (e.target.id == "pt-modal" || e.target.closest("[data-fx]")) fecharM(); });

// ===== login =====
q("#pl-cpf").oninput = function () { this.value = mCpf(this.value); };
q("#pp-cpf").oninput = function () { this.value = mCpf(this.value); };
q("#pp-tel").oninput = function () { this.value = mTel(this.value); };
q("#pl-cod").oninput = function () { var v = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); this.value = v.length > 4 ? v.slice(0, 4) + "-" + v.slice(4) : v; };
q("#pl-pedir").onclick = function () { var f = q("#f-pedir"); f.hidden = !f.hidden; if (!f.hidden) { q("#pp-cpf").value = q("#pl-cpf").value; q("#pp-nome").focus(); } };
q("#f-entrar").onsubmit = async function (e) {
  e.preventDefault(); var b = this.querySelector("button"); b.disabled = true;
  try { var r = await api("entrar", { cpf: q("#pl-cpf").value, codigo: q("#pl-cod").value }, "portal"); guardar(r.token); await carregar(); }
  catch (er) { toast(er.message, 6000); } finally { b.disabled = false; }
};
q("#f-pedir").onsubmit = async function (e) {
  e.preventDefault(); var b = this.querySelector("button"); b.disabled = true;
  try { var r = await api("solicitar", { cpf: q("#pp-cpf").value, nome: q("#pp-nome").value, telefone: q("#pp-tel").value }, "portal"); this.innerHTML = "<div class='pt-sep'></div><div class='pt-ok'>" + esc(r.msg) + "</div>"; }
  catch (er) { toast(er.message, 6000); b.disabled = false; }
};
q("#pt-sair").onclick = async function () { try { await pcall("sair"); } catch (e) { } guardar(""); location.reload(); };

async function carregar() {
  try { PT.d = await pcall("dados"); }
  catch (e) { guardar(""); q("#pt-app").hidden = true; q("#pt-login").hidden = false; if (!/Entre novamente/.test(e.message)) toast(e.message, 6000); return; }
  q("#pt-login").hidden = true; q("#pt-app").hidden = false;
  q("#pt-nome").textContent = PT.d.nome || "Responsável"; q("#pt-cpf").textContent = "CPF " + PT.d.cpf_mask;
  var C = PT.d.contratos;
  q("#pt-alunos").innerHTML = C.length > 1 ? C.map(function (c, i) { return "<button data-al='" + i + "' class='" + (i == PT.sel ? "on" : "") + "'>" + esc(String(c.aluno || "").split(" ")[0]) + "</button>"; }).join("") : "";
  render();
}
q("#pt-alunos").addEventListener("click", function (e) { var b = e.target.closest("[data-al]"); if (!b) return; PT.sel = +b.dataset.al; PT.mes = null; qa("#pt-alunos button").forEach(function (x) { x.classList.toggle("on", x == b); }); render(); });
q("#pt-nav").addEventListener("click", function (e) { var b = e.target.closest("[data-aba]"); if (!b) return; ir(b.dataset.aba); });
function ir(a) { PT.aba = a; qa("#pt-nav button").forEach(function (x) { x.classList.toggle("on", x.dataset.aba == a); }); qa(".pt-aba").forEach(function (x) { x.classList.toggle("on", x.id == "a-" + a); }); window.scrollTo(0, 0); }
function C0() { return PT.d.contratos[PT.sel] || null; }
function situ(p) { if (p.status == "pago") return ["pago", "Paga"]; if (p.vencimento < hoje()) return ["venc", "Vencida"]; return ["ab", "A vencer"]; }

function render() {
  var c = C0(), d = PT.d;
  var naoLidos = d.avisos.filter(function (a) { return !a.lido_em; }).length;
  var bav = q("#bd-av"); bav.hidden = !naoLidos; bav.textContent = naoLidos;
  var todasP = [].concat.apply([], d.contratos.map(function (x) { return x.parcelas; }));
  var venc = todasP.filter(function (p) { return p.status != "pago" && p.vencimento < hoje(); });
  var bf = q("#bd-fin"); bf.hidden = !venc.length; bf.textContent = venc.length;
  if (!c) { q("#a-inicio").innerHTML = "<div class='pt-box'><p class='pt-vazio'>Nenhum contrato ativo encontrado para este CPF. Fale com a escola.</p></div>"; return; }
  renderInicio(c); renderAvisos(); renderFin(c); renderFreq(c); renderDocs(c); renderDados(c);
}
function renderInicio(c) {
  var ps = c.parcelas, ab = ps.filter(function (p) { return p.status != "pago"; }), venc = ab.filter(function (p) { return p.vencimento < hoje(); }), prox = ab.filter(function (p) { return p.vencimento >= hoje(); })[0];
  var pagas = ps.filter(function (p) { return p.status == "pago"; });
  var mes = hoje().slice(0, 7), fm = c.frequencia.filter(function (f) { return f.data.slice(0, 7) == mes; }), pres = fm.filter(function (f) { return f.status == "P" || f.status == "R"; }).length;
  var novos = PT.d.avisos.filter(function (a) { return !a.lido_em; });
  var h = "<div class='pt-ola'>Olá, " + esc(String(PT.d.nome || "").split(" ")[0]) + "!</div><p class='sub' style='margin:0 0 12px'>" + esc(c.aluno) + (c.horario ? " · " + esc(c.horario) : "") + "</p>";
  if (c.status == "enviado") h += "<a class='pt-box' style='display:block;text-decoration:none;border-color:#f0d58a;background:#fffbea' href='/assinar?t=" + encodeURIComponent(c.token) + "'><b>O contrato está aguardando sua assinatura.</b><br><span class='sub'>Toque aqui para ler e assinar.</span></a>";
  h += "<div class='pt-res'><div class='" + (venc.length ? "venc" : "ok") + "'><span>" + (venc.length ? "Em atraso" : "Situação") + "</span><b>" + (venc.length ? brl2(venc.reduce(function (s, p) { return s + Number(p.valor); }, 0)) : "Em dia") + "</b></div>" +
    "<div><span>Próxima parcela</span><b>" + (prox ? brl2(prox.valor) : "Nenhuma") + "</b>" + (prox ? "<span>vence " + dmy2(prox.vencimento) + "</span>" : "") + "</div>" +
    "<div class='ok'><span>Parcelas pagas</span><b>" + pagas.length + " de " + ps.length + "</b></div>" +
    "<div><span>Presenças no mês</span><b>" + pres + (fm.length ? " de " + fm.length : "") + "</b></div></div>";
  if (venc.length || prox) h += "<div class='pt-box'><h2>Pagar agora</h2>" + (venc.length ? venc : [prox]).slice(0, 3).map(parcHTML).join("") + "</div>";
  if (novos.length) h += "<div class='pt-box'><h2>Avisos novos</h2>" + novos.slice(0, 3).map(function (a) { return "<div class='pt-doc' data-irav='" + a.id + "' style='cursor:pointer'><div class='ic'>" + svg("M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9") + "</div><div class='tx'><b>" + esc(a.titulo) + "</b><span>" + dmy2(a.criado_em) + "</span></div></div>"; }).join("") + "</div>";
  h += "<div id='pt-indique'></div>";
  q("#a-inicio").innerHTML = h;
  cardIndique();
}
var IND_INFO = null;
async function cardIndique() {
  if (!IND_INFO) { try { IND_INFO = await pcall("indicacao"); } catch (e) { IND_INFO = { ok: false }; } }
  var I = IND_INFO, el = q("#pt-indique"); if (!el || !I.ok) return;
  var url = location.origin + "/escola?ind=" + I.codigo, premio = I.premio_tipo == "pct" ? I.premio + "% de uma parcela" : brl2(Number(String(I.premio).replace(",", ".")));
  var msg = "Conheça o Espaço Pequeno Aprendiz, reforço escolar em Betânia! Matriculando pelo meu link você ganha " + I.desc + "% de desconto: " + url;
  el.innerHTML = "<div class='pt-box' style='background:linear-gradient(135deg,#fff8e6,#fff);border-color:#f3dc9a'><h2>🎁 Indique e ganhe</h2><p class='sub' style='margin:0 0 10px'>Indique amigos e familiares. Quem se matricular pelo seu link ganha <b>" + esc(I.desc) + "% de desconto</b>, e você ganha <b>" + esc(premio) + "</b> de desconto na sua próxima parcela.</p>" +
    "<a class='b1' style='display:block;text-align:center' target='_blank' rel='noopener' href='https://api.whatsapp.com/send?text=" + encodeURIComponent(msg) + "'>Compartilhar pelo WhatsApp</a><button class='b3' id='ind-cop' style='width:100%;margin-top:8px'>Copiar meu link</button>" +
    (I.total ? "<p class='sub' style='margin:10px 0 0;text-align:center'>" + I.total + " indicação(ões) · " + I.convertidas + " matrícula(s) · " + brl2(I.ganhos) + " em descontos</p>" : "") + "</div>";
  q("#ind-cop").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast("Link copiado."); }, function () { prompt("Copie o link:", url); }); };
}
function parcHTML(p) {
  var s = situ(p);
  return "<div class='pt-parc'><div class='num'>" + p.numero + "</div><div class='tx'><b>" + brl2(p.valor) + "</b><span>" + (p.status == "pago" ? "Paga em " + dmy2(p.pago_em) + (p.forma_pgto ? " · " + esc(p.forma_pgto) : "") : "Vence " + dmy2(p.vencimento)) + "</span></div>" +
    (p.status == "pago" ? "<span class='pt-tag pago'>Paga</span>" : "<span class='pt-tag " + s[0] + "'>" + s[1] + "</span><button class='b1 sm' data-pagar='" + p.id + "'>Pagar</button>") + "</div>";
}
function renderFin(c) {
  var ps = c.parcelas, ab = ps.filter(function (p) { return p.status != "pago"; }), venc = ab.filter(function (p) { return p.vencimento < hoje(); }), pagas = ps.filter(function (p) { return p.status == "pago"; });
  var lista = PT.finTab == "vencidas" ? venc : PT.finTab == "pagas" ? pagas : PT.finTab == "todas" ? ps : ab;
  var soma = function (l) { return l.reduce(function (s, p) { return s + Number(p.valor); }, 0); };
  q("#a-fin").innerHTML = "<div class='pt-res'><div class='" + (venc.length ? "venc" : "ok") + "'><span>Em atraso</span><b>" + brl2(soma(venc)) + "</b><span>" + venc.length + " parcela(s)</span></div><div><span>A vencer</span><b>" + brl2(soma(ab) - soma(venc)) + "</b><span>" + (ab.length - venc.length) + " parcela(s)</span></div><div class='ok'><span>Pago</span><b>" + brl2(soma(pagas)) + "</b></div><div><span>Contrato</span><b>" + brl2(c.valor_total) + "</b><span>" + esc(c.pacote || "") + "</span></div></div>" +
    (venc.length ? "<div class='pt-box' style='border-color:#f5c6c0;background:#fff7f6'><b style='color:#c0392b'>Há " + venc.length + " parcela(s) vencida(s).</b><div class='sub'>Pague pelo PIX abaixo e envie o comprovante para a escola. Se já pagou, desconsidere: a baixa pode levar até 1 dia útil.</div></div>" : "") +
    "<div class='pt-tabs'>" + [["abertas", "Em aberto"], ["vencidas", "Vencidas"], ["pagas", "Pagas"], ["todas", "Todas"]].map(function (t) { return "<button data-fin='" + t[0] + "' class='" + (PT.finTab == t[0] ? "on" : "") + "'>" + t[1] + "</button>"; }).join("") + "</div>" +
    "<div class='pt-box'>" + (lista.length ? lista.map(parcHTML).join("") : "<p class='pt-vazio'>Nenhuma parcela aqui.</p>") + "</div>";
}
document.addEventListener("click", function (e) {
  var f = e.target.closest("[data-fin]"); if (f) { PT.finTab = f.dataset.fin; return renderFin(C0()); }
  var pg = e.target.closest("[data-pagar]"); if (pg) return pagar(pg.dataset.pagar);
  var av = e.target.closest("[data-irav]"); if (av) { ir("avisos"); var el = document.getElementById("av-" + av.dataset.irav); if (el) el.scrollIntoView({ behavior: "smooth" }); return; }
  var m = e.target.closest("[data-mes]"); if (m) { PT.mes = m.dataset.mes; return renderFreq(C0()); }
  var im = e.target.closest(".pt-aviso img"); if (im && IMG[im.dataset.img]) return modal("<img src='" + im.src + "' style='width:100%;border-radius:10px'><button class='b3' data-fx style='width:100%;margin-top:10px'>Fechar</button>");
});
function pagar(id) {
  var c = C0(), p = c.parcelas.filter(function (x) { return x.id == id; })[0]; if (!p) return;
  var X = PT.d.pix || {}, h = "<h3 style='margin:0 0 4px'>Pagar parcela " + p.numero + "</h3><p class='sub' style='margin:0'>" + esc(c.aluno) + " · vencimento " + dmy2(p.vencimento) + "</p><div style='font-size:26px;font-weight:800;color:#3d2575;margin:8px 0'>" + brl2(p.valor) + "</div>";
  if (X.chave) {
    var cod = pixPayload({ chave: X.chave, nome: X.nome, cidade: X.cidade, valor: p.valor, txid: c.codigo + "P" + p.numero });
    h += "<div class='pt-pix'><b>PIX</b><img src='" + qrDataUrl(cod) + "' alt='QR code PIX'><ol class='pix-passos'><li>Abra o app do seu banco e escolha <b>PIX copia e cola</b> (ou leia o QR code).</li><li>Cole o código abaixo. O valor já vem preenchido.</li><li>Confira o nome do recebedor e confirme.</li></ol><textarea readonly id='px-cod'>" + esc(cod) + "</textarea><button class='b1' id='px-cop' style='width:100%;margin-top:8px'>Copiar código PIX</button></div>";
  }
  if (p.link_pagamento) h += "<a class='b3' href='" + esc(p.link_pagamento) + "' target='_blank' rel='noopener' style='display:block;text-align:center;margin-top:8px'>Pagar com boleto ou cartão</a>";
  var msg = "Olá! Segue o comprovante da parcela " + p.numero + " (" + brl2(p.valor) + ") do contrato nº " + c.codigo + ", aluno(a) " + c.aluno + ".";
  h += "<a class='b2' href='https://api.whatsapp.com/send?phone=" + WA_ESCOLA + "&text=" + encodeURIComponent(msg) + "' target='_blank' rel='noopener' style='display:block;text-align:center;margin-top:8px'>Enviar comprovante pelo WhatsApp</a><button class='b3' data-fx style='width:100%;margin-top:8px'>Fechar</button>";
  if (!X.chave && !p.link_pagamento) h = h.replace("<a class='b2'", "<p class='sub'>A chave PIX ainda não foi cadastrada pela escola. Fale com a secretaria.</p><a class='b2'");
  modal(h);
  var cp = q("#px-cop"); if (cp) cp.onclick = function () { var t = q("#px-cod"); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { toast("Código PIX copiado. Cole no app do banco."); }, function () { t.select(); document.execCommand("copy"); toast("Código copiado."); }); };
}
function renderAvisos() {
  var A = PT.d.avisos.slice().sort(function (a, b) { return (b.fixado - a.fixado) || (a.criado_em < b.criado_em ? 1 : -1); });
  q("#a-avisos").innerHTML = A.length ? A.map(function (a) {
    return "<div class='pt-box pt-aviso" + (a.lido_em ? "" : " novo") + "' id='av-" + a.id + "' data-av='" + a.id + "'><div class='dt'>" + (a.fixado ? "📌 Fixado · " : "") + dmy2(a.criado_em) + (a.lido_em ? "" : " · <b style='color:#b07d00'>Novo</b>") + "</div><h2 style='margin:4px 0 0'>" + esc(a.titulo) + "</h2>" + (a.texto ? "<p>" + esc(a.texto) + "</p>" : "") + (a.tem_imagem ? "<img data-img='" + a.id + "' alt='' src='" + (IMG[a.id] || "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==") + "' style='min-height:" + (IMG[a.id] ? 0 : 160) + "px;background:#f3eff9'>" : "") + "</div>";
  }).join("") : "<div class='pt-box'><p class='pt-vazio'>Nenhum aviso por enquanto.</p></div>";
  if (PT.aba == "avisos") marcarLidos();
  carregarImagens();
}
var IMG = {};
async function carregarImagens() {
  var els = qa("img[data-img]").filter(function (i) { return !IMG[i.dataset.img]; });
  for (var i = 0; i < els.length; i++) {
    var id = els[i].dataset.img;
    try { var r = await pcall("aviso_imagem", { id: id }); IMG[id] = r.imagem; qa("img[data-img='" + id + "']").forEach(function (x) { x.src = r.imagem; x.style.minHeight = "0"; }); } catch (e) { }
  }
}
var _ir0 = ir; ir = function (a) { _ir0(a); if (a == "avisos") marcarLidos(); };
function marcarLidos() {
  PT.d.avisos.filter(function (a) { return !a.lido_em; }).forEach(function (a) { a.lido_em = new Date().toISOString(); pcall("aviso_lido", { id: a.id }).catch(function () { }); });
  setTimeout(function () { var b = q("#bd-av"); b.hidden = true; }, 400);
}
var MES_N = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
function renderFreq(c) {
  var F = c.frequencia, mapa = {}; F.forEach(function (f) { mapa[f.data] = f; });
  var m = PT.mes || (F[0] ? F[0].data.slice(0, 7) : hoje().slice(0, 7)), y = +m.slice(0, 4), mo = +m.slice(5, 7);
  var ant = new Date(y, mo - 2, 1), prx = new Date(y, mo, 1), fmt = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  var dias = new Date(y, mo, 0).getDate(), ini = new Date(y, mo - 1, 1).getDay(), cel = "";
  for (var i = 0; i < ini; i++) cel += "<div></div>";
  var P = 0, Fa = 0, J = 0;
  for (var dd = 1; dd <= dias; dd++) {
    var k = m + "-" + String(dd).padStart(2, "0"), r = mapa[k], st = r ? (r.status == "presente" ? "P" : r.status == "falta" ? "F" : r.status == "justificada" ? "J" : r.status) : ""; if (st == "R") st = "P";
    if (st == "P") P++; if (st == "F") Fa++; if (st == "J") J++;
    cel += "<div class='d " + st + "' title='" + (r && r.obs ? esc(r.obs) : "") + "'>" + dd + "</div>";
  }
  var tot = P + Fa + J;
  q("#a-freq").innerHTML = "<div class='pt-box'><div class='pt-mes'><button data-mes='" + fmt(ant) + "'>‹</button><b>" + MES_N[mo - 1] + " de " + y + "</b><button data-mes='" + fmt(prx) + "'>›</button></div>" +
    "<div class='pt-cal'>" + ["D", "S", "T", "Q", "Q", "S", "S"].map(function (x) { return "<div class='h'>" + x + "</div>"; }).join("") + cel + "</div>" +
    "<div class='pt-leg'><span><i style='background:#bfe8cf'></i>Presença</span><span><i style='background:#f6c9c3'></i>Falta</span><span><i style='background:#f5e1a4'></i>Falta justificada</span></div></div>" +
    "<div class='pt-res'><div class='ok'><span>Presenças</span><b>" + P + "</b></div><div class='" + (Fa ? "venc" : "") + "'><span>Faltas</span><b>" + Fa + "</b>" + (J ? "<span>" + J + " justificada(s)</span>" : "") + "</div></div>" +
    (tot ? "<div class='pt-box'><span class='sub'>Frequência no mês</span><div style='font-size:22px;font-weight:800;color:#3d2575'>" + Math.round(100 * (P + J) / tot) + "%</div></div>" : "<p class='sub' style='text-align:center'>Nenhuma chamada registrada neste mês.</p>");
}
function renderDocs(c) {
  var D = c.documentos;
  q("#a-docs").innerHTML = "<div class='pt-box'><h2>Documentos de " + esc(String(c.aluno).split(" ")[0]) + "</h2>" + (D.length ? D.map(function (x) {
    return "<a class='pt-doc' href='" + esc(x.url) + "' target='_blank' rel='noopener'><div class='ic'>" + svg(ICD[x.tipo] || ICD.contrato) + "</div><div class='tx'><b>" + esc(x.titulo) + "</b><span>" + (x.data ? dmy2(x.data) + " · " : "") + "Abrir e baixar em PDF</span></div><span style='color:#aaa'>›</span></a>";
  }).join("") : "<p class='pt-vazio'>Nenhum documento disponível ainda.</p>") + "</div><p class='sub' style='text-align:center'>Precisa de outra declaração? Peça pelo WhatsApp da escola.</p>";
}
function renderDados(c) {
  var k = c.contato;
  q("#a-dados").innerHTML = "<div class='pt-box'><h2>Meus dados de contato</h2><p class='sub' style='margin-top:0'>Mantenha seus contatos atualizados para receber avisos e falar com a escola. Os demais dados do contrato só mudam com a secretaria.</p>" +
    "<form id='f-dados'><label>WhatsApp / telefone</label><input name='tel' value='" + esc(k.tel) + "' inputmode='tel'><label>E-mail</label><input name='email' type='email' value='" + esc(k.email) + "'>" +
    "<label>Endereço</label><input name='end' value='" + esc(k.end) + "'><div style='display:grid;grid-template-columns:1fr 1.4fr;gap:10px'><div><label>CEP</label><input name='cep' value='" + esc(k.cep) + "' inputmode='numeric'></div><div><label>Cidade</label><input name='cid' value='" + esc(k.cid) + "'></div></div>" +
    "<h2 style='margin-top:16px'>Contatos de emergência</h2><label>Contato 1 (nome e telefone)</label><input name='emerg1' value='" + esc(k.emerg1) + "'><label>Contato 2 (nome e telefone)</label><input name='emerg2' value='" + esc(k.emerg2) + "'>" +
    "<button class='b1' type='submit' style='width:100%;margin-top:14px'>Salvar alterações</button></form></div>" +
    "<div class='pt-box'><h2>Contrato</h2><ul class='lista'><li><span class='mini' style='display:inline'>Nº</span><b>" + esc(c.codigo) + "</b></li><li><span class='mini' style='display:inline'>Aluno(a)</span><b>" + esc(c.aluno) + "</b></li><li><span class='mini' style='display:inline'>Pacote</span><b>" + esc(c.pacote || "") + "</b></li>" + (c.horario ? "<li><span class='mini' style='display:inline'>Horário</span><b>" + esc(c.horario) + "</b></li>" : "") + "</ul></div>";
  var f = q("#f-dados");
  f.elements.tel.oninput = function () { this.value = mTel(this.value); };
  f.onsubmit = async function (e) {
    e.preventDefault(); var b = f.querySelector("button"); b.disabled = true;
    var campos = {}; ["tel", "email", "end", "cep", "cid", "emerg1", "emerg2"].forEach(function (n) { campos[n] = f.elements[n].value.trim(); });
    try { var r = await pcall("atualizar", { contrato_id: c.id, campos: campos }); toast(r.alterados ? "Dados atualizados. A escola já recebeu as alterações." : "Nenhuma alteração para salvar."); if (r.alterados) await carregar(); }
    catch (er) { toast(er.message, 6000); } finally { b.disabled = false; }
  };
}

(function () {
  try { PT.token = localStorage.getItem("pa_portal") || ""; } catch (e) { }
  var u = new URLSearchParams(location.search); if (u.get("cpf")) q("#pl-cpf").value = mCpf(u.get("cpf"));
  if (PT.token) carregar(); else q("#pt-login").hidden = false;
})();
