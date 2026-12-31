// Painel (v5): Portal do responsável e avisos
var PRESP = [], PPED = [], AVISOS = [], AVLEIT = [], AV_IMG = "";
IC.portal = "M3 7h18v13H3z M8 7V5a4 4 0 0 1 8 0v2 M12 12v3";
IC.avisos = "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.7 21a2 2 0 0 1-3.4 0";
(function () {
  var i = VIEWS.map(function (x) { return x[0]; }).indexOf("pre") + 1;
  VIEWS.splice(i, 0, ["portal", "Portal do responsável", "portal", "*portal", "Comunicação"], ["avisos", "Avisos e comunicados", "avisos", "*portal", "Comunicação"]);
})();
SUBT.portal = "Acesso dos pais por CPF e código";
SUBT.avisos = "Avisos com texto e imagem publicados no portal";
var _aoMostrar3 = window.aoMostrar;
window.aoMostrar = function (vw) { if (_aoMostrar3) _aoMostrar3(vw); if (vw == "portal") carregarPortal(); if (vw == "avisos") carregarAvisos(); };
function urlPortal() { return appUrl() + "/portal"; }
function cpfFmt(c) { c = dig(c); return c.length == 11 ? c.slice(0, 3) + "." + c.slice(3, 6) + "." + c.slice(6, 9) + "-" + c.slice(9) : c; }
function telFmt(t) { t = dig(t); return t.length >= 10 ? "(" + t.slice(0, 2) + ") " + t.slice(2, t.length - 4) + "-" + t.slice(-4) : t; }

// ===================== portal: acessos =====================
async function carregarPortal() {
  var R = await Promise.all([seg(sb.rpc("portal_responsaveis")), seg(sb.from("portal_solicitacoes").select("*").eq("status", "pendente").order("em", { ascending: false }))]);
  PRESP = R[0]; PPED = R[1];
  renderPortal(); badge("portal", PPED.length);
}
function renderPortal() {
  var mapa = {}; PRESP.forEach(function (r) { mapa[r.cpf] = r; });
  q("#pt-pedidos-sec").hidden = !PPED.length; q("#pt-ped-n").innerHTML = PPED.length ? "<span class='st pg'>" + PPED.length + " pendente(s)</span>" : "";
  q("#t-ptped").innerHTML = PPED.map(function (p) {
    var r = mapa[p.cpf] || {}, igual = dig(r.telefone).slice(-8) == dig(p.telefone).slice(-8);
    return "<tr><td style='white-space:nowrap'>" + dh(p.em) + "</td><td>" + esc(p.nome || "") + "<span class='mini'>Cadastro: " + esc(r.nome || "não encontrado") + "</span></td><td>" + cpfFmt(p.cpf) + "</td><td>" + telFmt(p.telefone) + (r.telefone && !igual ? "<span class='mini' style='color:#c0392b'>Diferente do contrato</span>" : "") + "</td><td>" + (r.telefone ? telFmt(r.telefone) : "<span class='mini' style='display:inline'>sem telefone</span>") + "</td>" +
      "<td style='white-space:nowrap'><button class='b1 sm' data-ptcod='" + p.cpf + "' data-tel='" + esc(r.telefone || p.telefone) + "'>Gerar e enviar código</button> <button class='b3 sm' data-ptdesc='" + p.id + "'>Descartar</button></td></tr>";
  }).join("");
  var b = (q("#pt-busca").value || "").toLowerCase(), fl = q("#pt-filtro").value;
  var L = PRESP.filter(function (r) { return (!fl || (fl == "ativo") == !!r.ativo) && (!b || (r.nome + " " + (r.alunos || []).join(" ") + " " + r.cpf).toLowerCase().indexOf(b) >= 0); });
  q("#t-portal").innerHTML = L.map(function (r) {
    var ac = r.ativo ? "<span class='st ok'>Ativo</span><span class='mini'>Código gerado em " + dmy(String(r.criado_em).slice(0, 10)) + "</span>" : "<span class='st cz'>Sem acesso</span>";
    if (r.solicitou) ac += " <span class='st pg'>Pediu código</span>";
    return "<tr><td><b>" + esc(r.nome || "") + "</b><span class='mini'>CPF " + mascCpf(r.cpf) + (r.telefone ? " · " + telFmt(r.telefone) : "") + "</span></td><td>" + esc((r.alunos || []).join(", ")) + "</td><td>" + ac + "</td><td>" + (r.ultimo_acesso ? haQuanto(r.ultimo_acesso) : "<span class='mini' style='display:inline'>Nunca entrou</span>") + "</td>" +
      "<td style='white-space:nowrap'><button class='" + (r.ativo ? "b3" : "b1") + " sm' data-ptcod='" + r.cpf + "' data-tel='" + esc(r.telefone || "") + "'>" + (r.ativo ? "Novo código" : "Liberar acesso") + "</button>" + (r.ativo ? " <button class='b4 sm' data-ptrev='" + r.cpf + "'>Revogar</button>" : "") + "</td></tr>";
  }).join("") || "<tr><td colspan='5' class='vazio'>" + (PRESP.length ? "Nenhum responsável no filtro." : "Os responsáveis aparecem aqui quando houver contratos enviados ou assinados com CPF.") + "</td></tr>";
}
q("#pt-busca").oninput = renderPortal; q("#pt-filtro").onchange = renderPortal;
q("#pt-link").onclick = function () { copiar(urlPortal()); };
q("#v-portal").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  try {
    if (b.dataset.ptcod) {
      var r = PRESP.filter(function (x) { return x.cpf == b.dataset.ptcod; })[0] || {};
      if (r.ativo && !confirm("Gerar um novo código para " + (r.nome || "este responsável") + "? O código atual deixa de funcionar e as sessões abertas no portal são encerradas.")) return;
      b.disabled = true;
      var g = await sb.rpc("portal_gerar_codigo", { p_cpf: b.dataset.ptcod }); b.disabled = false; if (g.error) throw g.error;
      mostrarCodigo(r, b.dataset.ptcod, g.data, b.dataset.tel); return carregarPortal();
    }
    if (b.dataset.ptrev) {
      var r2 = PRESP.filter(function (x) { return x.cpf == b.dataset.ptrev; })[0] || {};
      if (!confirm("Revogar o acesso de " + (r2.nome || "este responsável") + " ao portal? A pessoa sai na hora e só volta com um novo código.")) return;
      var v = await sb.rpc("portal_revogar", { p_cpf: b.dataset.ptrev }); if (v.error) throw v.error; toast("Acesso revogado."); return carregarPortal();
    }
    if (b.dataset.ptdesc) { var u = await sb.from("portal_solicitacoes").update({ status: "descartada", atendida_por: ME.email, atendida_em: new Date().toISOString() }).eq("id", b.dataset.ptdesc); if (u.error) throw u.error; return carregarPortal(); }
  } catch (er) { b.disabled = false; erro(er); }
});
function mostrarCodigo(r, cpf, cod, tel) {
  var nome = primeiroNome(r.nome) || "", msg = "Olá" + (nome ? ", " + nome : "") + "! Seu acesso ao *Portal do responsável* do Espaço Pequeno Aprendiz está liberado.\n\nAcesse: " + urlPortal() + "?cpf=" + cpf + "\nCPF: " + cpfFmt(cpf) + "\nCódigo de acesso: *" + cod + "*\n\nNo portal você acompanha parcelas e pagamento por PIX, frequência, avisos da escola e documentos. Não compartilhe este código.";
  var t = dig(tel); if (t && t.length <= 11) t = "55" + t;
  abrirModal("<h3>Código de acesso gerado</h3><p class='sub'>" + esc(r.nome || "") + " · CPF " + cpfFmt(cpf) + "</p>" +
    "<div style='font-size:34px;font-weight:800;letter-spacing:6px;text-align:center;color:var(--roxo);background:#f3effa;border-radius:12px;padding:14px;margin:10px 0'>" + esc(cod) + "</div>" +
    "<div class='aviso'>Este código aparece só agora. Envie pelo WhatsApp do responsável registrado no contrato. Se perder, gere um novo.</div>" +
    "<div class='acoes'><button class='b3' data-fechar>Fechar</button><button class='b3' id='pc-cop'>Copiar mensagem</button>" + (t ? "<a class='b1' target='_blank' rel='noopener' href='https://api.whatsapp.com/send?phone=" + t + "&text=" + encodeURIComponent(msg) + "'>Enviar pelo WhatsApp</a>" : "") + "</div>", true);
  q("#pc-cop").onclick = function () { copiar(msg); };
}

// ===================== avisos =====================
async function carregarAvisos() {
  var R = await Promise.all([seg(sb.from("avisos").select("id,criado_em,titulo,texto,alvo,fixado,ativo,criado_por").order("criado_em", { ascending: false }).limit(100)), seg(sb.from("avisos_leituras").select("aviso_id,cpf,lido_em")), PRESP.length ? Promise.resolve(PRESP) : seg(sb.rpc("portal_responsaveis"))]);
  AVISOS = R[0]; AVLEIT = R[1]; PRESP = R[2];
  montarAlvo(); renderAvisosPainel();
}
function cpfsDoContrato(c) { var d = c.dados || {}, l = [dig(d.c1_cpf || c.responsavel_cpf)]; if (String(d.c2_nome || "").trim()) l.push(dig(d.c2_cpf)); return l.filter(function (x) { return x.length == 11; }); }
function publicoDe(av) {
  var al = av.alvo || {}, ids = al.ids || [], cs = Cs().filter(function (c) { return c.status == "assinado" || c.status == "enviado"; });
  if (al.tipo == "horarios") cs = cs.filter(function (c) { return ids.indexOf(c.horario_id) >= 0; });
  if (al.tipo == "contratos") cs = cs.filter(function (c) { return ids.indexOf(c.id) >= 0; });
  var set = {}; cs.forEach(function (c) { cpfsDoContrato(c).forEach(function (x) { set[x] = 1; }); });
  return Object.keys(set);
}
function nomeAlvo(al) {
  al = al || {}; var ids = al.ids || [];
  if (al.tipo == "horarios") return "Turmas: " + ids.map(function (i) { var h = horario(i); return h ? h.nome : "?"; }).join(", ");
  if (al.tipo == "contratos") return ids.length + " aluno(s): " + ids.slice(0, 4).map(function (i) { var c = contrato(i); return c ? primeiroNome(c.aluno) : "?"; }).join(", ") + (ids.length > 4 ? "..." : "");
  return "Todos os responsáveis";
}
function montarAlvo() {
  var t = q("#av-alvo").value, box = q("#av-lista");
  box.hidden = t == "todos";
  if (t == "horarios") box.innerHTML = DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { return "<label><input type='checkbox' value='" + h.id + "'><span><b>" + esc(nomeHor(h)) + "</b></span></label>"; }).join("") || "<p class='sub'>Nenhum horário cadastrado.</p>";
  if (t == "contratos") box.innerHTML = Cs().filter(function (c) { return c.status == "assinado" || c.status == "enviado"; }).sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); }).map(function (c) { return "<label><input type='checkbox' value='" + c.id + "'><span><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + "</span></span></label>"; }).join("") || "<p class='sub'>Nenhum contrato ativo.</p>";
}
q("#av-alvo").onchange = montarAlvo;
q("#av-filtro").onchange = renderAvisosPainel;
function reduzirImagem(arq, max) {
  return new Promise(function (ok, falha) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var e = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.round(im.width * e); cv.height = Math.round(im.height * e);
        var cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        ok(cv.toDataURL("image/jpeg", 0.82));
      };
      im.onerror = function () { falha(new Error("Não foi possível ler a imagem.")); };
      im.src = rd.result;
    };
    rd.readAsDataURL(arq);
  });
}
q("#av-img").onchange = async function () {
  var a = this.files[0]; AV_IMG = ""; q("#av-prev").innerHTML = "";
  if (!a) return;
  try {
    AV_IMG = await reduzirImagem(a, 1280);
    if (AV_IMG.length > 900000) AV_IMG = await reduzirImagem(a, 900);
    q("#av-prev").innerHTML = "<div style='position:relative;margin-top:8px'><img src='" + AV_IMG + "' style='max-width:100%;max-height:180px;border-radius:10px;border:1px solid var(--borda)'><button type='button' class='b3 sm' id='av-rm' style='position:absolute;top:6px;left:6px'>Remover</button></div>";
    q("#av-rm").onclick = function () { AV_IMG = ""; q("#av-img").value = ""; q("#av-prev").innerHTML = ""; };
  } catch (e) { erro(e); }
};
q("#av-pub").onclick = async function () {
  var tit = q("#av-tit").value.trim(), txt = q("#av-txt").value.trim(), tp = q("#av-alvo").value;
  if (!tit) return toast("Informe o título do aviso.");
  if (!txt && !AV_IMG) return toast("Escreva a mensagem ou anexe uma imagem.");
  var ids = qa("#av-lista input:checked").map(function (i) { return i.value; });
  if (tp != "todos" && !ids.length) return toast("Escolha quem vai receber o aviso.");
  var alvo = tp == "todos" ? { tipo: "todos" } : { tipo: tp, ids: ids };
  var n = publicoDe({ alvo: alvo }).length;
  if (!confirm("Publicar o aviso \"" + tit + "\" para " + nomeAlvo(alvo).toLowerCase() + " (" + n + " responsável(is))?")) return;
  this.disabled = true;
  var r = await sb.from("avisos").insert({ titulo: tit, texto: txt, imagem: AV_IMG || null, alvo: alvo, fixado: q("#av-fix").checked, criado_por: ME.email });
  this.disabled = false; if (r.error) return erro(r.error);
  q("#av-tit").value = ""; q("#av-txt").value = ""; q("#av-img").value = ""; q("#av-prev").innerHTML = ""; AV_IMG = ""; q("#av-fix").checked = false;
  toast("Aviso publicado no portal."); carregarAvisos();
};
function renderAvisosPainel() {
  var at = q("#av-filtro").value == "1", L = AVISOS.filter(function (a) { return a.ativo == at; });
  var comAcesso = {}; PRESP.forEach(function (r) { if (r.ativo) comAcesso[r.cpf] = 1; });
  q("#av-cards").innerHTML = L.map(function (a) {
    var pub = publicoDe(a), lidos = AVLEIT.filter(function (l) { return l.aviso_id == a.id && pub.indexOf(l.cpf) >= 0; }), nAc = pub.filter(function (c) { return comAcesso[c]; }).length;
    var pct = pub.length ? Math.round(100 * lidos.length / pub.length) : 0;
    var aviso = "Olá! Há um novo aviso da escola no Portal do responsável: *" + a.titulo + "*. Acesse: " + urlPortal();
    return "<section><div style='display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap'><div style='flex:1;min-width:240px'><h2 style='margin:0'>" + (a.fixado ? "📌 " : "") + esc(a.titulo) + "</h2>" +
      "<span class='mini'>" + dh(a.criado_em) + " · " + esc(a.criado_por || "") + " · " + esc(nomeAlvo(a.alvo)) + "</span>" + (a.texto ? "<p style='white-space:pre-wrap;margin:8px 0 0'>" + esc(a.texto.length > 400 ? a.texto.slice(0, 400) + "..." : a.texto) + "</p>" : "") + "</div>" +
      "<div style='min-width:200px'><div class='mini'>Leitura</div><b style='font-size:20px'>" + lidos.length + " de " + pub.length + "</b> <span class='mini' style='display:inline'>responsáveis (" + pct + "%)</span><div style='height:6px;background:#eee;border-radius:9px;margin:6px 0'><div style='height:6px;width:" + pct + "%;background:var(--roxo);border-radius:9px'></div></div><span class='mini'>" + nAc + " com acesso ao portal</span></div></div>" +
      "<div class='acoes' style='justify-content:flex-start;flex-wrap:wrap'><button class='b3 sm' data-avleu='" + a.id + "'>Quem leu</button><button class='b3 sm' data-avwa='" + a.id + "' data-msg='" + esc(aviso) + "'>Copiar chamada para WhatsApp</button><button class='b3 sm' data-avfix='" + a.id + "'>" + (a.fixado ? "Desafixar" : "Fixar") + "</button><button class='b3 sm' data-avarq='" + a.id + "'>" + (a.ativo ? "Arquivar" : "Publicar de novo") + "</button><button class='b4 sm' data-avdel='" + a.id + "'>Excluir</button></div></section>";
  }).join("") || "<section><p class='vazio'>" + (at ? "Nenhum aviso publicado ainda. Use o formulário acima." : "Nenhum aviso arquivado.") + "</p></section>";
}
q("#v-avisos").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  var id = b.dataset.avleu || b.dataset.avfix || b.dataset.avarq || b.dataset.avdel || b.dataset.avwa; if (!id) return;
  var a = AVISOS.filter(function (x) { return x.id == id; })[0]; if (!a) return;
  try {
    if (b.dataset.avwa) return copiar(b.dataset.msg);
    if (b.dataset.avfix) { var r = await sb.from("avisos").update({ fixado: !a.fixado }).eq("id", id); if (r.error) throw r.error; return carregarAvisos(); }
    if (b.dataset.avarq) { var r2 = await sb.from("avisos").update({ ativo: !a.ativo }).eq("id", id); if (r2.error) throw r2.error; toast(a.ativo ? "Aviso arquivado: saiu do portal." : "Aviso publicado de novo."); return carregarAvisos(); }
    if (b.dataset.avdel) { if (!confirm("Excluir o aviso \"" + a.titulo + "\"? Ele some do portal e o registro de leitura é apagado.")) return; var r3 = await sb.from("avisos").delete().eq("id", id); if (r3.error) throw r3.error; return carregarAvisos(); }
    if (b.dataset.avleu) {
      var nomes = {}; PRESP.forEach(function (r) { nomes[r.cpf] = r; });
      var lidos = {}; AVLEIT.filter(function (l) { return l.aviso_id == id; }).forEach(function (l) { lidos[l.cpf] = l.lido_em; });
      var pub = publicoDe(a).sort(function (x, y) { return (lidos[y] ? 1 : 0) - (lidos[x] ? 1 : 0); });
      abrirModal("<div style='display:flex;justify-content:space-between'><h3>Quem leu: " + esc(a.titulo) + "</h3><button class='b3 sm' data-fechar>Fechar</button></div><div class='tw'><table class='ctl'><thead><tr><th>Responsável</th><th>Aluno(s)</th><th>Leitura</th></tr></thead><tbody>" +
        pub.map(function (c) { var r = nomes[c] || {}; return "<tr><td>" + esc(r.nome || cpfFmt(c)) + "</td><td>" + esc((r.alunos || []).join(", ")) + "</td><td>" + (lidos[c] ? "<span class='st ok'>Leu</span> " + dh(lidos[c]) : r.ativo ? "<span class='st pg'>Ainda não leu</span>" : "<span class='st cz'>Sem acesso ao portal</span>") + "</td></tr>"; }).join("") + "</tbody></table></div>");
    }
  } catch (er) { erro(er); }
});
var _recarregar4 = recarregar;
recarregar = async function () {
  await _recarregar4();
  if (ME && (pode("comunicacao") || pode("contratos"))) { try { var c = await sb.from("portal_solicitacoes").select("id", { count: "exact", head: true }).eq("status", "pendente"); badge("portal", c.count || 0); } catch (e) { } }
};

