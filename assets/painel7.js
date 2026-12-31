// Painel (v8): mensagens em massa pelo WhatsApp (envio assistido, um toque por família)
var MS = { dest: [], fora: {}, hist: [], fila: null };
IC.massa = "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z M8 9h8 M8 13h5";
(function () { var i = VIEWS.map(function (x) { return x[0]; }).indexOf("avisos") + 1; VIEWS.splice(i, 0, ["massa", "Mensagens em massa", "massa", "*portal", "Comunicação"]); })();
SUBT.massa = "Mensagem para todas as famílias pelo WhatsApp, com o número de cada contrato";
var _aoMostrar7 = window.aoMostrar;
window.aoMostrar = function (vw) { if (_aoMostrar7) _aoMostrar7(vw); if (vw == "massa") abrirMassa(); };
function telWa(t) { var d = dig(t); if (d.length >= 12 && d.slice(0, 2) == "55") return d; return d.length >= 10 && d.length <= 11 ? "55" + d : ""; }
function contratosAtivos() { return Cs().filter(function (c) { return c.status == "assinado" || c.status == "enviado"; }); }
function calcDest() {
  var pub = q("#ms-pub").value, ids = qa("#ms-lista input:checked").map(function (i) { return i.value; }), cs = contratosAtivos(), hoje = hojeISO();
  if (pub == "horarios") cs = cs.filter(function (c) { return ids.indexOf(c.horario_id) >= 0; });
  if (pub == "contratos") cs = cs.filter(function (c) { return ids.indexOf(c.id) >= 0; });
  if (pub == "inad") cs = cs.filter(function (c) { return DB.parcelas.some(function (p) { return p.contrato_id == c.id && p.status == "pendente" && p.vencimento < hoje; }); });
  var por = {}, sem = [];
  cs.forEach(function (c) {
    var d = c.dados || {}, lst = [[d.c1_nome || c.responsavel, d.c1_tel || c.responsavel_tel]];
    if (q("#ms-c2").checked && String(d.c2_nome || "").trim()) lst.push([d.c2_nome, d.c2_tel]);
    lst.forEach(function (r) { var t = telWa(r[1]); if (!t) { sem.push(r[0] || c.responsavel); return; } var x = por[t] = por[t] || { tel: t, nome: r[0] || "", alunos: [] }; if (x.alunos.indexOf(c.aluno) < 0) x.alunos.push(c.aluno || ""); });
  });
  MS.dest = Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return String(a.nome).localeCompare(b.nome); });
  MS.sem = sem;
}
function msgPara(d) {
  var t = q("#ms-txt").value.replace(/\{nome\}/gi, primeiroNome(d.nome) || "").replace(/\{aluno\}/gi, d.alunos.join(" e "));
  if (q("#ms-portal").checked) t += "\n\nAcompanhe tudo pelo Portal do responsável: " + appUrl() + "/portal";
  return t;
}
function renderMassa() {
  calcDest();
  var ativos = MS.dest.filter(function (d) { return !MS.fora[d.tel]; });
  q("#ms-n").innerHTML = "<span class='st az'>" + ativos.length + " de " + MS.dest.length + " selecionado(s)</span>";
  q("#t-ms").innerHTML = MS.dest.map(function (d) { return "<tr><td><input type='checkbox' data-mt='" + d.tel + "'" + (MS.fora[d.tel] ? "" : " checked") + " style='width:auto'></td><td>" + esc(d.nome) + "</td><td style='font-size:12.5px'>" + esc(d.alunos.join(", ")) + "</td><td style='white-space:nowrap'>" + telFmt(d.tel.slice(2)) + "</td></tr>"; }).join("") +
    (MS.sem.length ? "<tr><td colspan='4' class='mini' style='color:#b03a2e'>Sem WhatsApp válido no contrato: " + esc(MS.sem.join(", ")) + "</td></tr>" : "") || "<tr><td colspan='4' class='vazio'>Nenhum responsável neste filtro.</td></tr>";
  var ex = MS.dest[0] || { nome: "Maria Souza", alunos: ["João"] };
  q("#ms-prev").textContent = q("#ms-txt").value.trim() ? msgPara(ex) : "Escreva a mensagem para ver a prévia.";
}
function montarListaMs() {
  var t = q("#ms-pub").value, box = q("#ms-lista"); box.hidden = !(t == "horarios" || t == "contratos");
  if (t == "horarios") box.innerHTML = DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { return "<label><input type='checkbox' value='" + h.id + "'><span><b>" + esc(nomeHor(h)) + "</b></span></label>"; }).join("") || "<p class='sub'>Nenhum horário cadastrado.</p>";
  if (t == "contratos") box.innerHTML = contratosAtivos().sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); }).map(function (c) { return "<label><input type='checkbox' value='" + c.id + "'><span><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + "</span></span></label>"; }).join("");
}
async function abrirMassa() { montarListaMs(); renderMassa(); carregarHistMs(); }
q("#ms-pub").onchange = function () { montarListaMs(); renderMassa(); };
q("#ms-lista").addEventListener("change", renderMassa); q("#ms-c2").onchange = renderMassa; q("#ms-portal").onchange = renderMassa; q("#ms-txt").oninput = renderMassa;
q("#t-ms").addEventListener("change", function (e) { var c = e.target.closest("[data-mt]"); if (!c) return; if (c.checked) delete MS.fora[c.dataset.mt]; else MS.fora[c.dataset.mt] = 1; renderMassa(); });
q("#ms-cop").onclick = function () { if (!q("#ms-txt").value.trim()) return toast("Escreva a mensagem."); copiar(msgPara(MS.dest[0] || { nome: "", alunos: [] })); };
q("#ms-vcf").onclick = function () {
  calcDest(); if (!MS.dest.length) return toast("Nenhum contato neste filtro.");
  var v = MS.dest.map(function (d) { return "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:" + (d.nome || "Responsável") + " (" + d.alunos.join(", ") + ")\r\nORG:Espaço Pequeno Aprendiz\r\nTEL;TYPE=CELL:+" + d.tel + "\r\nEND:VCARD"; }).join("\r\n");
  baixar("contatos-responsaveis.vcf", v, "text/vcard");
  toast("Arquivo baixado. Importe no celular para usar na lista de transmissão do WhatsApp.", 7000);
};
q("#ms-ini").onclick = async function () {
  var txt = q("#ms-txt").value.trim(); if (!txt) return toast("Escreva a mensagem.");
  calcDest(); var lst = MS.dest.filter(function (d) { return !MS.fora[d.tel]; });
  if (!lst.length) return toast("Nenhum destinatário selecionado.");
  var rec = { titulo: txt.split("\n")[0].slice(0, 80), mensagem: txt + (q("#ms-portal").checked ? "\n\n[link do portal]" : ""), publico: q("#ms-pub").selectedOptions[0].textContent, total: lst.length, enviados: 0, criado_por: ME.email,
    destinatarios: lst.map(function (d) { return { nome: d.nome, tel: d.tel, alunos: d.alunos, msg: msgPara(d), enviado: false }; }) };
  var r = await sb.from("disparos").insert(rec).select("*").single(); if (r.error) return erro(r.error);
  MS.fila = r.data; abrirFila();
};
function abrirFila() {
  var F = MS.fila, L = F.destinatarios, i = L.findIndex(function (d) { return !d.enviado && !d.pulado; });
  var feitos = L.filter(function (d) { return d.enviado; }).length;
  if (i < 0) { fecharModal(); sb.from("disparos").update({ enviados: feitos, concluido_em: new Date().toISOString() }).eq("id", F.id).then(function () { carregarHistMs(); }); return toast("Envio concluído: " + feitos + " de " + L.length + " mensagem(ns).", 7000); }
  var d = L[i], pct = Math.round(100 * (i) / L.length);
  abrirModal("<h3>Enviando mensagens · " + (i + 1) + " de " + L.length + "</h3><div style='height:8px;background:#eee;border-radius:9px;margin:8px 0 14px'><div style='height:8px;width:" + pct + "%;background:#25D366;border-radius:9px'></div></div>" +
    "<p style='margin:0'><b>" + esc(d.nome) + "</b> · " + esc(d.alunos.join(", ")) + "<br><span class='mini' style='display:inline'>" + telFmt(d.tel.slice(2)) + "</span></p>" +
    "<div class='resumo' style='white-space:pre-wrap;font-size:13.5px;max-height:220px;overflow:auto;margin-top:8px'>" + esc(d.msg) + "</div>" +
    "<p class='sub'>Toque em <b>Enviar</b>: o WhatsApp abre com a mensagem pronta para esta família. Envie por lá e volte aqui para a próxima.</p>" +
    "<div class='acoes'><button class='b3' id='fl-parar'>Parar e continuar depois</button><button class='b3' id='fl-pular'>Pular</button><button class='b5' id='fl-env'>Enviar para " + esc(primeiroNome(d.nome) || "esta família") + "</button></div>", true);
  var salvar = function () { return sb.from("disparos").update({ destinatarios: L, enviados: L.filter(function (x) { return x.enviado; }).length }).eq("id", F.id); };
  q("#fl-env").onclick = function () { window.open("https://api.whatsapp.com/send?phone=" + d.tel + "&text=" + encodeURIComponent(d.msg), "_blank"); d.enviado = true; d.em = new Date().toISOString(); salvar(); setTimeout(abrirFila, 300); };
  q("#fl-pular").onclick = function () { d.pulado = true; salvar(); abrirFila(); };
  q("#fl-parar").onclick = function () { salvar().then(carregarHistMs); fecharModal(); toast("Envio pausado. Continue pelo histórico abaixo."); };
}
async function carregarHistMs() {
  MS.hist = await seg(sb.from("disparos").select("id,created_at,titulo,publico,total,enviados,criado_por,concluido_em").order("created_at", { ascending: false }).limit(30));
  q("#ms-hist").innerHTML = MS.hist.length ? "<div class='tw'><table class='ctl'><thead><tr><th>Data</th><th>Mensagem</th><th>Para</th><th>Enviadas</th><th></th></tr></thead><tbody>" + MS.hist.map(function (h) {
    return "<tr><td style='white-space:nowrap'>" + dh(h.created_at) + "</td><td>" + esc(h.titulo || "") + "<span class='mini'>" + esc(h.criado_por || "") + "</span></td><td style='font-size:12.5px'>" + esc(h.publico || "") + "</td><td>" + h.enviados + " de " + h.total + (h.concluido_em ? " <span class='st ok'>Concluído</span>" : "") + "</td><td>" + (h.enviados < h.total && !h.concluido_em ? "<button class='b5 sm' data-mscont='" + h.id + "'>Continuar</button>" : "") + "</td></tr>";
  }).join("") + "</tbody></table></div>" : "<p class='sub'>Nenhum envio ainda.</p>";
}
q("#ms-hist").addEventListener("click", async function (e) { var b = e.target.closest("[data-mscont]"); if (!b) return; var r = await seg(sb.from("disparos").select("*").eq("id", b.dataset.mscont)); if (!r[0]) return; MS.fila = r[0]; MS.fila.destinatarios.forEach(function (d) { d.pulado = false; }); abrirFila(); });
iniciar();
