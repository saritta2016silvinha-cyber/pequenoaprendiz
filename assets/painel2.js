// Painel (v3): segurança, rescisão, declarações, despesas, lucro e auditoria
var RECUP = /type=recovery/.test(location.hash);
sb.auth.onAuthStateChange(function (ev) { if (ev == "PASSWORD_RECOVERY") { RECUP = true; tela("box-senha"); } });

// ===================== login, recuperação e duas etapas =====================
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-ver]"); if (!b) return;
  var i = q("#" + b.dataset.ver); i.type = i.type == "password" ? "text" : "password"; b.textContent = i.type == "password" ? "Mostrar" : "Ocultar";
});
q("#esqueci").onclick = function () { q("#e-email").value = q("#l-email").value; tela("box-esqueci"); };
q("#esqueci-voltar").onclick = function () { tela("box-login"); };
q("#f-esqueci").onsubmit = async function (e) {
  e.preventDefault();
  var r = await sb.auth.resetPasswordForEmail(q("#e-email").value.trim(), { redirectTo: location.origin + "/" });
  if (r.error) return erro(r.error);
  toast("Se o e-mail estiver cadastrado, você receberá o link para criar uma nova senha.", 7000); tela("box-login");
};
async function precisaMfa() {
  try { var a = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); return a.data && a.data.nextLevel == "aal2" && a.data.currentLevel != "aal2"; } catch (e) { return false; }
}
async function fatorTotp() { var l = await sb.auth.mfa.listFactors(); return l.data && (l.data.totp || []).filter(function (f) { return f.status == "verified"; })[0]; }
q("#f-mfa").onsubmit = async function (e) {
  e.preventDefault();
  var cod = q("#m-cod").value.replace(/\D/g, "");
  if (cod.length != 6) return toast("Digite os 6 números do aplicativo.");
  try {
    var f1 = await fatorTotp(); if (!f1) throw new Error("Nenhum autenticador cadastrado.");
    var r = await sb.auth.mfa.challengeAndVerify({ factorId: f1.id, code: cod }); if (r.error) throw new Error("Código incorreto ou vencido. Confira o horário do celular e tente de novo.");
    q("#m-cod").value = ""; entrar(await api("me"));
  } catch (er) { erro(er); }
};
q("#mfa-sair").onclick = async function () { await sb.auth.signOut(); tela("box-login"); };

// ===================== minha conta =====================
q("#u-conta").addEventListener("click", function (e) { if (e.target.closest("#sair")) return; minhaConta(); });
async function minhaConta() {
  var f1 = null; try { f1 = await fatorTotp(); } catch (e) { }
  abrirModal("<div style='display:flex;justify-content:space-between'><h3>Minha conta</h3><button class='b3 sm' data-fechar>Fechar</button></div>" +
    "<ul class='lista'><li><span class='mini' style='display:inline'>Nome</span><b>" + esc(ME.nome || "") + "</b></li><li><span class='mini' style='display:inline'>E-mail</span><b>" + esc(ME.email) + "</b></li><li><span class='mini' style='display:inline'>Perfil</span><b>" + esc(NOME_PAPEL[ME.papel] || ME.papel) + "</b></li></ul>" +
    "<h4>Verificação em duas etapas</h4>" + (f1 ? "<div class='sucesso'>Ativada. A cada login, o sistema pede o código do aplicativo autenticador.</div><button class='b4 sm' id='mf-off'>Desativar</button>"
      : "<p class='sub'>Protege a conta mesmo que alguém descubra sua senha. Recomendado para administradores. Você vai precisar de um aplicativo autenticador no celular (Google Authenticator, Microsoft Authenticator ou similar).</p><button class='b1 sm' id='mf-on'>Ativar verificação em duas etapas</button><div id='mf-box'></div>") +
    "<h4>Alterar senha</h4><div class='g'><div><label>Nova senha (mín. 8)</label><input type='password' id='mc-s1' autocomplete='new-password'></div><div><label>Repita</label><input type='password' id='mc-s2' autocomplete='new-password'></div></div><div class='acoes'><button class='b3 sm' id='mc-ok'>Salvar nova senha</button></div>", true);
  q("#mc-ok").onclick = async function () {
    var a = q("#mc-s1").value; if (a.length < 8) return toast("A senha precisa ter pelo menos 8 caracteres."); if (a != q("#mc-s2").value) return toast("As senhas não conferem.");
    var r = await sb.auth.updateUser({ password: a }); if (r.error) return erro(r.error); toast("Senha alterada."); fecharModal();
  };
  if (f1) q("#mf-off").onclick = async function () {
    if (!confirm("Desativar a verificação em duas etapas?")) return;
    var r = await sb.auth.mfa.unenroll({ factorId: f1.id }); if (r.error) return erro(r.error); await sb.auth.refreshSession(); toast("Verificação em duas etapas desativada."); minhaConta();
  };
  else q("#mf-on").onclick = async function () {
    try {
      var velhos = await sb.auth.mfa.listFactors(); ((velhos.data && velhos.data.all) || []).filter(function (x) { return x.status != "verified"; }).forEach(function (x) { sb.auth.mfa.unenroll({ factorId: x.id }); });
      var r = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Pequeno Aprendiz " + Date.now().toString(36) }); if (r.error) throw r.error;
      var fid = r.data.id;
      q("#mf-box").innerHTML = "<div class='resumo'><div class='qr-mfa'><img src='" + r.data.totp.qr_code + "' alt='QR code'><div><b>1.</b> No aplicativo autenticador, toque em adicionar e leia o QR code.<br><span class='mini'>Sem câmera? Digite a chave: <span class='code'>" + esc(r.data.totp.secret) + "</span></span><br><b>2.</b> Digite o código de 6 números que aparece:<div style='display:flex;gap:8px;margin-top:8px'><input id='mf-cod' inputmode='numeric' maxlength='6' style='max-width:150px;font-size:20px;letter-spacing:4px'><button class='b1 sm' id='mf-ok'>Confirmar</button></div></div></div></div>";
      q("#mf-ok").onclick = async function () {
        var v2 = await sb.auth.mfa.challengeAndVerify({ factorId: fid, code: q("#mf-cod").value.replace(/\D/g, "") });
        if (v2.error) return toast("Código incorreto. Confira e tente de novo.");
        toast("Verificação em duas etapas ativada."); minhaConta();
      };
    } catch (e) { erro(e); }
  };
}

// ===================== inatividade =====================
var INAT = { t: null, aviso: null, ultimo: Date.now() };
function armarInatividade() {
  if (!ME) return;
  var min = Math.max(5, +(CFGP.inatividade_min || 30));
  clearInterval(INAT.t);
  INAT.t = setInterval(function () {
    var parado = (Date.now() - INAT.ultimo) / 60000;
    if (parado >= min) { clearInterval(INAT.t); sb.auth.signOut().then(function () { location.hash = ""; alert("Sua sessão foi encerrada por inatividade. Entre novamente."); location.reload(); }); }
    else if (parado >= min - 1 && !INAT.aviso) { INAT.aviso = 1; toast("Sua sessão será encerrada em 1 minuto por inatividade. Mexa o mouse ou toque na tela para continuar.", 55000); }
  }, 15000);
}
["mousemove", "keydown", "click", "touchstart", "scroll"].forEach(function (ev) { document.addEventListener(ev, function () { INAT.ultimo = Date.now(); if (INAT.aviso) { INAT.aviso = null; var m = q("#msg"); if (m) m.style.display = "none"; } }, { passive: true }); });

// ===================== desconto por indicação =====================
function opcoesIndicacao() {
  var s = q("#desc_ref"), val = s.value || v("desc_ref");
  s.innerHTML = "<option value=''>Selecione quem indicou</option>" + Cs().filter(function (c) { return c.status == "assinado" && (!EDIT || c.id != EDIT.id); }).map(function (c) { return "<option value='" + c.id + "'>" + esc(c.responsavel || "") + " (aluno(a) " + esc(c.aluno || "") + ")</option>"; }).join("");
  s.value = val;
}

// ===================== termo de rescisão (Cláusula Quarta) =====================
var INICIO_AULAS = "2027-01-13";
var MODS = {
  arrependimento: ["Desistência em até 7 dias da assinatura (item 4.2)", "devolução integral dos valores pagos"],
  antes: ["Desistência antes do início das aulas (item 4.3)", "multa de 2% sobre o valor total do pacote"],
  contratante: ["Cancelamento pelo contratante após o início das aulas (item 4.4)", "valor proporcional e multa compensatória de 20%"],
  reduzida: ["Cancelamento com multa reduzida (item 4.6)", "valor proporcional e multa de 10%"],
  inadimplencia: ["Rescisão por inadimplência superior a 45 dias (item 4.8)", "valor proporcional e multa compensatória de 20%"],
  conduta: ["Rescisão por conduta de risco, após advertência (item 4.9)", "apenas o valor proporcional, sem multa"],
  contratada: ["Rescisão pela contratada sem justa causa (item 4.7)", "multa de 20% paga pela contratada"],
  comum: ["Distrato de comum acordo", "condições ajustadas entre as partes"] };
function diasEntre(a, b) { return Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000); }
function calcRescisao(c, prot, mod, semanas, pctComum) {
  var anual = Number(c.valor_total || 0), pago = soma(parcDe(c.id).filter(function (p) { return p.status == "pago"; }));
  var prop = Math.min(anual, Math.round(anual / 40 * semanas * 100) / 100), multa = 0, devido = 0, rest = anual - prop;
  if (mod == "arrependimento") { prop = 0; devido = 0; }
  else if (mod == "antes") { prop = 0; multa = Math.round(anual * 0.02 * 100) / 100; devido = multa; }
  else if (mod == "contratante" || mod == "inadimplencia") { multa = Math.round(rest * 0.20 * 100) / 100; devido = prop + multa; }
  else if (mod == "reduzida") { multa = Math.round(rest * 0.10 * 100) / 100; devido = prop + multa; }
  else if (mod == "conduta") { devido = prop; }
  else if (mod == "contratada") { multa = Math.round(rest * 0.20 * 100) / 100; devido = prop - multa; }
  else if (mod == "comum") { multa = Math.round(rest * (pctComum || 0) / 100 * 100) / 100; devido = prop + multa; }
  devido = Math.round(devido * 100) / 100;
  return { anual: anual, pago: pago, prop: prop, multa: multa, devido: devido, saldo: Math.round((devido - pago) * 100) / 100, semanas: semanas };
}
function formRescisao(id) {
  var c = contrato(id), hoje = hojeISO(), assin = String(c.assinado_em || "").slice(0, 10);
  abrirModal("<h3>Termo de rescisão</h3><p class='sub'>Cálculo conforme a Cláusula Quarta do contrato nº " + esc(c.codigo) + " (" + esc(c.aluno) + "). O termo é assinado pelas mesmas formas do contrato: eletrônica ou presencial (item 4.10).</p>" +
    "<div class='g'><div><label>Data do protocolo do pedido</label><input type='date' id='rs-prot' value='" + hoje + "'></div>" +
    "<div class='full'><label>Hipótese</label><select id='rs-mod'>" + Object.keys(MODS).map(function (k) { return "<option value='" + k + "'>" + MODS[k][0] + "</option>"; }).join("") + "</select></div>" +
    "<div><label>Semanas de aula transcorridas (item 4.4, a)</label><input type='number' id='rs-sem' min='0' max='40'></div>" +
    "<div id='rs-pct-box' hidden><label>Multa ajustada (% sobre o valor restante)</label><input type='number' id='rs-pct' min='0' max='20' value='0'></div>" +
    "<div id='rs-mot-box' hidden class='full'><label>Motivo comprovado (item 4.6)</label><select id='rs-mot'><option>mudança de domicílio do(a) aluno(a) para outro município</option><option>doença grave do(a) aluno(a), atestada por laudo médico</option><option>falecimento do responsável financeiro</option></select></div>" +
    "<div class='full'><label>Observações (opcional, entram no termo)</label><input id='rs-obs' maxlength='280'></div></div>" +
    "<div id='rs-res'></div><div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b4' id='rs-ok'>Gerar termo de rescisão</button></div>", true);
  function sugerir() {
    var prot = q("#rs-prot").value || hoje, mod = assin && diasEntre(assin, prot) <= 7 ? "arrependimento" : prot < INICIO_AULAS ? "antes" : "contratante";
    q("#rs-mod").value = mod; semanas();
  }
  function semanas() { var prot = q("#rs-prot").value || hoje; q("#rs-sem").value = prot < INICIO_AULAS ? 0 : Math.min(40, Math.floor(diasEntre(INICIO_AULAS, prot) / 7) + 1); calc(); }
  function calc() {
    var mod = q("#rs-mod").value; q("#rs-pct-box").hidden = mod != "comum"; q("#rs-mot-box").hidden = mod != "reduzida";
    var r = calcRescisao(c, q("#rs-prot").value, mod, Math.max(0, +q("#rs-sem").value || 0), +q("#rs-pct").value || 0);
    var linha = function (t, v, b) { return "<tr><td>" + t + "</td><td class='r'>" + (b ? "<b>" : "") + "R$ " + brl(v) + (b ? "</b>" : "") + "</td></tr>"; };
    q("#rs-res").innerHTML = "<div class='tw' style='box-shadow:none;margin-top:12px'><table class='ctl'>" + linha("Valor anual do contrato", r.anual) +
      (mod == "arrependimento" || mod == "antes" ? "" : linha("Valor proporcional (" + r.semanas + " semana(s) de 40)", r.prop)) +
      (r.multa ? linha(mod == "contratada" ? "Multa devida pela contratada" : "Multa", r.multa) : "") + linha("Total devido pelo contratante", r.devido) + linha("Total já pago", r.pago) +
      "<tr><td><b>" + (r.saldo > 0 ? "Saldo a pagar pelo contratante" : r.saldo < 0 ? "Valor a restituir ao contratante" : "Saldo") + "</b></td><td class='r'><b class='" + (r.saldo > 0 ? "erro-txt" : "ok-txt") + "'>R$ " + brl(Math.abs(r.saldo)) + "</b></td></tr></table></div>" +
      "<p class='sub' style='margin-top:8px'>Ao ser assinado, o termo encerra o contrato e cancela as parcelas em aberto. " + (r.saldo > 0 ? "O saldo vira uma parcela com vencimento em 10 dias do protocolo (item 4.5)." : r.saldo < 0 ? "A restituição é lançada em Despesas, com vencimento em 10 dias (item 4.5)." : "") + "</p>";
    return r;
  }
  q("#rs-prot").onchange = sugerir; q("#rs-mod").onchange = calc; q("#rs-sem").oninput = calc; q("#rs-pct").oninput = calc;
  sugerir();
  q("#rs-ok").onclick = async function () {
    var mod = q("#rs-mod").value, prot = q("#rs-prot").value, r = calc();
    if (!prot) return toast("Informe a data do protocolo.");
    if (!confirm("Gerar o termo de rescisão? Depois de assinado, o contrato é encerrado.")) return;
    var b = this; b.disabled = true;
    try {
      var html = termoRescisaoHTML(c, prot, mod, r, q("#rs-mot").value, q("#rs-obs").value.trim(), +q("#rs-pct").value || 0);
      var res = await api("rescisao_criar", { id: id, documento: html, rescisao: { protocolo: prot, modalidade: mod, saldo: r.saldo, devido: r.devido, pago: r.pago, multa: r.multa, proporcional: r.prop, semanas: r.semanas, motivo: q("#rs-obs").value.trim() } }, "docs");
      if (res.pendente) { fecharModal(); return toast(res.msg + " O termo será gerado assim que for aprovado.", 8000); }
      await recarregar(); abrirDetalhe(res.id); toast("Termo de rescisão gerado. Envie o link para assinatura ou registre a assinatura presencial.");
    } catch (e) { b.disabled = false; erro(e); }
  };
}
function termoRescisaoHTML(c, prot, mod, r, motivo, obs, pctComum) {
  var d = c.dados || {}, p = function (t) { return "<p style='text-align:justify;margin:0 0 8pt'>" + t + "</p>"; };
  var EMP = "SARA RAQUEL DE LIMA ROZENDO, nome fantasia ESPAÇO PEQUENO APRENDIZ, inscrita no CNPJ sob o nº 64.267.020/0001-06, com sede no Sítio Marianos/Vila São Caetano, nº 88, CEP 56670-000, Betânia/PE, representada por sua sócia-administradora, Sara Raquel de Lima Rozendo";
  var fund = { arrependimento: "no exercício do direito de arrependimento previsto no item 4.2 do contrato e no art. 49 do Código de Defesa do Consumidor", antes: "em razão de desistência após o prazo de arrependimento e antes do início das aulas, nos termos do item 4.3", contratante: "a pedido do CONTRATANTE, após o início das aulas, nos termos dos itens 4.4 e 4.5", reduzida: "a pedido do CONTRATANTE, em razão de " + esc(motivo) + ", com a redução da multa prevista no item 4.6", inadimplencia: "por iniciativa da CONTRATADA, em razão de atraso superior a 45 dias, após notificação, nos termos do item 4.8", conduta: "por iniciativa da CONTRATADA, nos termos do item 4.9, após advertência escrita não atendida", contratada: "por iniciativa da CONTRATADA, sem justa causa, nos termos do item 4.7", comum: "por comum acordo entre as partes (distrato), com multa ajustada de " + pctComum + "% sobre o valor não utilizado" }[mod];
  var tab = "<table class='t' style='width:100%'><tr><td><b>Descrição</b></td><td style='width:30%'><b>Valor</b></td></tr>" +
    "<tr><td>Valor anual do contrato</td><td>R$ " + brl(r.anual) + "</td></tr>" +
    (mod == "arrependimento" || mod == "antes" ? "" : "<tr><td>Valor proporcional ao serviço disponibilizado (" + r.semanas + " semana(s) de 40, item 4.4, alínea a)</td><td>R$ " + brl(r.prop) + "</td></tr>") +
    (r.multa ? "<tr><td>" + (mod == "antes" ? "Multa de 2% sobre o valor total (item 4.3)" : mod == "contratada" ? "Multa devida pela CONTRATADA (item 4.7)" : mod == "comum" ? "Multa ajustada no distrato" : "Multa compensatória (item 4.4, alínea b" + (mod == "reduzida" ? ", reduzida à metade pelo item 4.6" : "") + ")") + "</td><td>R$ " + brl(r.multa) + "</td></tr>" : "") +
    "<tr><td>Total devido pelo CONTRATANTE</td><td>R$ " + brl(r.devido) + "</td></tr><tr><td>Total já pago pelo CONTRATANTE</td><td>R$ " + brl(r.pago) + "</td></tr>" +
    "<tr><td><b>" + (r.saldo > 0 ? "Saldo devedor do CONTRATANTE" : r.saldo < 0 ? "Valor a restituir ao CONTRATANTE" : "Saldo") + "</b></td><td><b>R$ " + brl(Math.abs(r.saldo)) + "</b></td></tr></table>";
  return "<p style='text-align:center;margin:0 0 10pt'><b>TERMO DE RESCISÃO DO CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS Nº " + esc(c.codigo) + "</b></p>" +
    p("<b>CONTRATADA:</b> " + EMP + ". <b>CONTRATANTE(S):</b> " + esc(d.c1_nome) + ", CPF " + esc(d.c1_cpf) + (d.c2_nome ? ", e " + esc(d.c2_nome) + ", CPF " + esc(d.c2_cpf) : "") + ", responsável(is) pelo(a) aluno(a) <b>" + esc(c.aluno) + "</b>.") +
    p("<b>CLÁUSULA PRIMEIRA (DO OBJETO).</b> As partes formalizam a extinção do Contrato de Prestação de Serviços Educacionais nº " + esc(c.codigo) + " (Pacote Anual 2027, " + esc(c.pacote || "") + "), " + fund + ", com efeitos a partir de <b>" + dmy(prot) + "</b>, data do protocolo do pedido (itens 4.1 e 4.10).") +
    p("<b>CLÁUSULA SEGUNDA (DOS VALORES).</b> Os valores foram apurados conforme a Cláusula Quarta do contrato:") + tab +
    p("<b>CLÁUSULA TERCEIRA (DO PAGAMENTO OU DA RESTITUIÇÃO).</b> " + (r.saldo > 0 ? "O saldo devedor será pago pelo CONTRATANTE por boleto ou PIX, com vencimento em " + dmy(addDias(prot, 10)) + " (10 dias do protocolo), sujeito, em caso de atraso, aos encargos do item 3.4." : r.saldo < 0 ? "A CONTRATADA restituirá ao CONTRATANTE o valor acima até " + dmy(addDias(prot, 10)) + " (10 dias do protocolo), por PIX ou transferência para conta de titularidade do CONTRATANTE." : "Não há saldo a pagar ou a restituir.") + " Ficam canceladas as parcelas ainda não pagas, que não serão cobradas, e não serão emitidas parcelas com vencimento posterior ao protocolo (item 4.5). O pagamento da multa não é condição para a validade do cancelamento.") +
    p("<b>CLÁUSULA QUARTA (DA QUITAÇÃO).</b> Cumprida a obrigação da cláusula anterior, as partes dão-se mútua, plena e geral quitação quanto ao contrato acima, nada mais havendo a reclamar, a qualquer título, em relação a ele.") +
    (obs ? p("<b>CLÁUSULA QUINTA (DAS OBSERVAÇÕES).</b> " + esc(obs)) : "") +
    p("<b>CLÁUSULA " + (obs ? "SEXTA" : "QUINTA") + " (DA FORMA).</b> Este termo integra o contrato e pode ser assinado presencialmente ou por meio eletrônico, com a mesma validade (item 4.10, art. 10, § 2º, da MP nº 2.200-2/2001 e Lei nº 14.063/2020). Fica eleito o foro da Comarca de Betânia/PE.") +
    "<p style='text-align:right'>Betânia/PE, " + dmy(hojeISO()) + ".</p>";
}

// ===================== declarações =====================
function tokenAleatorio() { return [].map.call(crypto.getRandomValues(new Uint8Array(20)), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
function formDeclaracao(id) {
  var c = contrato(id), d = c.dados || {};
  abrirModal("<h3>Emitir declaração</h3><p class='sub'>A declaração recebe QR code e código de autenticidade. Fica registrada no contrato e pode ser enviada por WhatsApp ou e-mail.</p>" +
    "<div class='g'><div class='full'><label>Tipo</label><select id='dc-t'><option value='matricula'>Declaração de matrícula</option><option value='frequencia'>Declaração de frequência</option><option value='pagamentos'>Declaração de pagamentos (quitação)</option></select></div>" +
    "<div class='dc-per'><label>De</label><input type='date' id='dc-de' value='2027-01-01'></div><div class='dc-per'><label>Até</label><input type='date' id='dc-ate' value='" + hojeISO() + "'></div>" +
    "<div class='full'><label>Finalidade (opcional)</label><input id='dc-fin' placeholder='ex.: apresentação à empresa do responsável'></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='dc-ok'>Emitir</button></div><div id='dc-res'></div>", true);
  function vis() { var t = q("#dc-t").value; qa(".dc-per").forEach(function (e) { e.hidden = t == "matricula"; }); }
  q("#dc-t").onchange = vis; vis();
  q("#dc-ok").onclick = async function () {
    var t = q("#dc-t").value, de = q("#dc-de").value, ate = q("#dc-ate").value, fin = q("#dc-fin").value.trim(), b = this;
    if (t == "matricula" && c.status != "assinado") return toast("A declaração de matrícula exige contrato assinado.");
    if (t == "pagamentos" && !pode("financeiro")) return toast("Seu usuário não tem acesso ao financeiro.");
    b.disabled = true;
    try {
      var token = tokenAleatorio(), url = appUrl() + "/doc?t=" + token, corpo, titulo, resumo = {};
      var h = horario(c.horario_id), P = function (x) { return "<p style='text-align:justify;line-height:1.6;margin:0 0 10pt'>" + x + "</p>"; };
      var aluno = "<b>" + esc(c.aluno) + "</b>" + (d.al_nasc ? ", nascido(a) em " + dmy(d.al_nasc) : "");
      var resp = esc(d.c1_nome) + ", CPF " + esc(d.c1_cpf);
      if (t == "matricula") {
        titulo = "Declaração de matrícula · " + c.aluno;
        corpo = P("Declaramos, para os devidos fins" + (fin ? " (" + esc(fin) + ")" : "") + ", que " + aluno + ", é aluno(a) regularmente matriculado(a) no <b>Espaço Pequeno Aprendiz</b>, no serviço de reforço escolar, " + esc(c.pacote || "") + ", no ano letivo de 2027" + (h ? ", na turma " + esc(nomeHor(h)) : "") + ", conforme o contrato nº " + esc(c.codigo) + ", tendo como responsável financeiro " + resp + ".");
      } else if (t == "frequencia") {
        var fr = (await sb.from("frequencia").select("data,status").eq("contrato_id", id).gte("data", de).lte("data", ate)).data || [];
        var n = { P: 0, F: 0, J: 0, R: 0 }; fr.forEach(function (x) { n[x.status]++; }); var tot = fr.length, pct = tot ? Math.round((n.P + n.R) / tot * 100) : 0;
        resumo = { registros: tot, pct: pct };
        titulo = "Declaração de frequência · " + c.aluno;
        corpo = P("Declaramos, para os devidos fins" + (fin ? " (" + esc(fin) + ")" : "") + ", que " + aluno + ", matriculado(a) no <b>Espaço Pequeno Aprendiz</b> (contrato nº " + esc(c.codigo) + ", " + esc(c.pacote || "") + "), apresentou no período de " + dmy(de) + " a " + dmy(ate) + " a seguinte frequência às aulas de reforço escolar:") +
          "<table class='t' style='width:100%;margin-bottom:10pt'><tr><td><b>Aulas registradas</b></td><td><b>Presenças</b></td><td><b>Reposições</b></td><td><b>Faltas justificadas</b></td><td><b>Faltas</b></td><td><b>Frequência</b></td></tr><tr><td>" + tot + "</td><td>" + n.P + "</td><td>" + n.R + "</td><td>" + n.J + "</td><td>" + n.F + "</td><td>" + (tot ? pct + "%" : "sem registros") + "</td></tr></table>";
      } else {
        var ps = parcDe(id), pagas = ps.filter(function (x) { return x.status == "pago" && x.pago_em >= de && x.pago_em <= ate; }), abertas = ps.filter(function (x) { return x.status == "pendente"; });
        var total = soma(pagas), quit = !abertas.length && ps.length && ps.every(function (x) { return x.status == "pago"; });
        resumo = { total: total, quitado: !!quit };
        titulo = (quit ? "Declaração de quitação · " : "Declaração de pagamentos · ") + c.aluno;
        corpo = P("Declaramos, para os devidos fins" + (fin ? " (" + esc(fin) + ")" : "") + ", que recebemos de " + resp + ", responsável financeiro pelo(a) aluno(a) " + aluno + ", referente ao contrato nº " + esc(c.codigo) + " (reforço escolar, " + esc(c.pacote || "") + "), os pagamentos abaixo, no período de " + dmy(de) + " a " + dmy(ate) + ":") +
          "<table class='t' style='width:100%;margin-bottom:10pt'><tr><td><b>Parcela</b></td><td><b>Data do pagamento</b></td><td><b>Forma</b></td><td><b>Valor</b></td></tr>" + (pagas.map(function (x) { return "<tr><td>" + x.numero + "</td><td>" + dmy(x.pago_em) + "</td><td>" + esc(x.forma_pgto || "") + "</td><td>R$ " + brl(x.valor) + "</td></tr>"; }).join("") || "<tr><td colspan='4'>Nenhum pagamento no período.</td></tr>") +
          "<tr><td colspan='3'><b>Total recebido no período</b></td><td><b>R$ " + brl(total) + " (" + CC.extenso(total) + ")</b></td></tr></table>" +
          P(quit ? "Declaramos ainda que o contratante <b>quitou integralmente</b> as obrigações financeiras do contrato, nada mais havendo a pagar referente a ele." : (abertas.length ? "Esta declaração comprova os pagamentos acima e não representa quitação das parcelas ainda em aberto." : ""));
      }
      var html = "<p style='text-align:center;margin:0 0 16pt'><b>" + esc(titulo.split(" · ")[0].toUpperCase()) + "</b></p>" + corpo +
        "<p style='text-align:right;margin-top:18pt'>Betânia/PE, " + dmy(hojeISO()) + ".</p>" +
        "<p style='text-align:center;margin-top:30pt'>______________________________________<br><b>Espaço Pequeno Aprendiz</b><br>Sara Raquel de Lima Rozendo · CNPJ 64.267.020/0001-06</p>" +
        "<table style='width:100%;margin-top:20pt;border-top:0.5pt solid #bbb'><tr><td style='width:110px;padding-top:8pt'><img src='" + qrDataUrl(url) + "' style='width:100px;height:100px'></td><td style='font-size:9pt;color:#444;padding-top:8pt'>Documento emitido eletronicamente pelo sistema do Espaço Pequeno Aprendiz. Para conferir a autenticidade, leia o QR code ou acesse:<br>" + esc(url) + "</td></tr></table>";
      var r = await api("declaracao_criar", { contrato_id: id, token: token, titulo: titulo, documento: html, resumo: resumo }, "docs");
      q("#dc-res").innerHTML = "<div class='sucesso'>" + esc(titulo) + " emitida.</div><div class='acoes'><button class='b1' id='dc-pdf'>Baixar PDF</button><button class='b5' id='dc-wa'>Enviar pelo WhatsApp</button><button class='b3' id='dc-mail'>Enviar por e-mail</button></div>";
      q("#dc-pdf").onclick = function () { imprimir(documentoHTML(html, { titulo: titulo }), titulo); };
      q("#dc-wa").onclick = function () { wa(d.c1_tel, "Olá, " + primeiroNome(d.c1_nome) + "! Segue a " + titulo.split(" · ")[0].toLowerCase() + " do(a) " + c.aluno + ", emitida pelo Espaço Pequeno Aprendiz: " + url); api("comunicado_enviado", { id: r.id, canal: "whatsapp" }).catch(function () { }); };
      q("#dc-mail").onclick = function () { api("comunicado_enviado", { id: r.id, canal: "email" }).then(function () { toast("Enviada por e-mail."); }, erro); };
    } catch (e) { b.disabled = false; erro(e); }
  };
}

// ===================== despesas =====================
var CATS = ["Aluguel", "Energia, água e internet", "Material pedagógico", "Lanche", "Professores e salários", "Impostos e taxas", "Manutenção e limpeza", "Divulgação", "Restituição", "Outros"];
(function () {
  var ops = [["", "Todo o período"]]; ["2026-12"].concat(MESES.map(function (m, i) { return "2027-" + pad2(i + 1); })).forEach(function (k) { ops.push([k, MESES[+k.slice(5) - 1] + "/" + k.slice(0, 4)]); });
  q("#dp-mes").innerHTML = ops.map(function (o) { return "<option value='" + o[0] + "'" + (o[0] == hojeISO().slice(0, 7) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
  q("#dp-cat").innerHTML = "<option value=''>Todas as categorias</option>" + CATS.map(function (c) { return "<option>" + c + "</option>"; }).join("");
})();
function despFiltradas() { var m = q("#dp-mes").value, c = q("#dp-cat").value; return (DB.desp || []).filter(function (x) { return (!m || String(x.data).slice(0, 7) == m) && (!c || x.categoria == c); }); }
function renderDespesas() {
  var l = despFiltradas(), tot = soma(l), porCat = {};
  l.forEach(function (x) { porCat[x.categoria] = (porCat[x.categoria] || 0) + Number(x.valor); });
  var m = q("#dp-mes").value, rec = soma(DB.parcelas.filter(function (p) { return p.status == "pago" && (!m || String(p.pago_em || "").slice(0, 7) == m); }));
  q("#dp-kpis").innerHTML = kpi("desp", "R$ " + brl(tot), "despesas" + (m ? " no mês" : " no período"), "alerta", l.length + " lançamento(s)") + kpi("din", "R$ " + brl(rec), "receitas recebidas", "ok") + kpi("fin", "R$ " + brl(rec - tot), "resultado (lucro)", rec - tot >= 0 ? "ok" : "alerta") +
    Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; }).slice(0, 1).map(function (k) { return kpi("pag", "R$ " + brl(porCat[k]), "maior gasto: " + k, "am"); }).join("");
  q("#t-desp").innerHTML = l.length ? l.map(function (x) { return "<tr><td>" + dmy(x.data) + "</td><td>" + esc(x.categoria) + "</td><td>" + esc(x.descricao || "") + "</td><td>" + esc(x.forma || "") + "</td><td class='r erro-txt'>R$ " + brl(x.valor) + "</td><td><button class='b3 sm' data-dped='" + x.id + "'>Editar</button></td></tr>"; }).join("") +
    "<tr><td colspan='4'><b>Total</b></td><td class='r'><b>R$ " + brl(tot) + "</b></td><td></td></tr>" : "<tr><td colspan='6' class='vazio'>Nenhuma despesa lançada neste filtro.</td></tr>";
}
q("#dp-mes").onchange = renderDespesas; q("#dp-cat").onchange = renderDespesas;
q("#dp-novo").onclick = function () { formDespesa(null); };
q("#t-desp").addEventListener("click", function (e) { var b = e.target.closest("[data-dped]"); if (b) formDespesa((DB.desp || []).filter(function (x) { return x.id == b.dataset.dped; })[0]); });
function formDespesa(x) {
  x = x || { data: hojeISO(), categoria: CATS[0], descricao: "", valor: "", forma: "PIX" };
  abrirModal("<h3>" + (x.id ? "Editar despesa" : "Lançar despesa") + "</h3><div class='g'><div><label>Data</label><input type='date' id='df-data' value='" + esc(x.data) + "'></div>" +
    "<div><label>Categoria</label><select id='df-cat'>" + CATS.map(function (c) { return "<option" + (c == x.categoria ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select></div>" +
    "<div class='full'><label>Descrição</label><input id='df-desc' value='" + esc(x.descricao || "") + "' placeholder='ex.: aluguel de janeiro'></div>" +
    "<div><label>Valor (R$)</label><input id='df-val' inputmode='decimal' value='" + (x.valor !== "" ? brl(x.valor) : "") + "'></div>" +
    "<div><label>Forma de pagamento</label><select id='df-forma'>" + FORMAS_PG.map(function (f2) { return "<option" + (f2 == x.forma ? " selected" : "") + ">" + f2 + "</option>"; }).join("") + "</select></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button>" + (x.id ? "<button class='b4' id='df-del'>Excluir</button>" : "") + "<button class='b1' id='df-ok'>Salvar</button></div>", true);
  q("#df-ok").onclick = async function () {
    var rec = { data: q("#df-data").value, categoria: q("#df-cat").value, descricao: q("#df-desc").value.trim(), valor: CC.num(q("#df-val").value), forma: q("#df-forma").value };
    if (!rec.data || !rec.valor) return toast("Informe a data e o valor.");
    var r = x.id ? await sb.from("despesas").update(rec).eq("id", x.id) : await sb.from("despesas").insert(rec);
    if (r.error) return erro(r.error); fecharModal(); toast("Despesa salva."); recarregar();
  };
  if (x.id) q("#df-del").onclick = async function () { if (!confirm("Excluir esta despesa?")) return; var r = await sb.from("despesas").delete().eq("id", x.id); if (r.error) return erro(r.error); fecharModal(); recarregar(); };
}
q("#dp-csv").onclick = function () {
  var lin = [["Data", "Categoria", "Descrição", "Forma", "Valor"]].concat(despFiltradas().map(function (x) { return [dmy(x.data), x.categoria, x.descricao || "", x.forma || "", brl(x.valor)]; }));
  baixar("Despesas_" + (q("#dp-mes").value || "geral") + ".csv", "\ufeff" + lin.map(function (l) { return l.map(function (v2) { v2 = String(v2); return /[;"\n]/.test(v2) ? '"' + v2.replace(/"/g, '""') + '"' : v2; }).join(";"); }).join("\r\n"), "text/csv;charset=utf-8");
};

// ===================== lucro no relatório financeiro =====================
function renderLucro() {
  var sec = q("#fin-lucro");
  if (!sec) { sec = document.createElement("section"); sec.id = "fin-lucro"; var ref = q("#cx-tab").closest("section"); ref.parentNode.insertBefore(sec, ref); }
  var meses = ["2026-12"].concat(MESES.map(function (m, i) { return "2027-" + pad2(i + 1); })), ta = { r: 0, d: 0 };
  var linhas = meses.map(function (k) {
    var r = soma(DB.parcelas.filter(function (p) { return p.status == "pago" && String(p.pago_em || "").slice(0, 7) == k; })), d = soma((DB.desp || []).filter(function (x) { return String(x.data).slice(0, 7) == k; }));
    ta.r += r; ta.d += d; return { k: k, r: r, d: d };
  }).filter(function (x) { return x.k >= "2027-01" || x.r || x.d; });
  sec.innerHTML = "<h2>Resultado: receitas, despesas e lucro<span class='dir mini'>regime de caixa (pelo dia do pagamento)</span></h2><div class='tw' style='box-shadow:none'><table class='ctl'><thead><tr><th>Mês</th><th class='r'>Receitas recebidas</th><th class='r'>Despesas</th><th class='r'>Lucro</th><th class='r'>Margem</th></tr></thead><tbody>" +
    linhas.map(function (x) { var l = x.r - x.d; return "<tr><td style='text-transform:capitalize'>" + MESES[+x.k.slice(5) - 1] + "/" + x.k.slice(0, 4) + "</td><td class='r ok-txt'>" + brl(x.r) + "</td><td class='r erro-txt'>" + brl(x.d) + "</td><td class='r'><b class='" + (l < 0 ? "erro-txt" : "") + "'>" + brl(l) + "</b></td><td class='r'>" + (x.r ? Math.round(l / x.r * 100) + "%" : "") + "</td></tr>"; }).join("") +
    "</tbody><tfoot><tr><td>Total</td><td class='r'>" + brl(ta.r) + "</td><td class='r'>" + brl(ta.d) + "</td><td class='r'>" + brl(ta.r - ta.d) + "</td><td class='r'>" + (ta.r ? Math.round((ta.r - ta.d) / ta.r * 100) + "%" : "") + "</td></tr></tfoot></table></div>";
}

// ===================== auditoria =====================
var ROTULO_CAMPO = { "dados.c1_nome": "Nome do contratante", "dados.c1_cpf": "CPF", "dados.c1_tel": "Telefone", "dados.c1_email": "E-mail", "dados.c1_end": "Endereço", "dados.al_nome": "Nome do aluno", "dados.al_nasc": "Nascimento do aluno", "dados.pacote": "Pacote", "dados.nparc": "Nº de parcelas", "dados.diavenc": "Dia do pagamento", "dados.horario_id": "Horário", status: "Situação", horario_id: "Horário", valor_total: "Valor total" };
function mudancasHTML(m, max) {
  m = m || {}; var ks = Object.keys(m).filter(function (k) { return k != "id" && k != "token" && k != "documento_hash"; });
  return ks.slice(0, max).map(function (k) {
    var v2 = m[k], t;
    if (v2 && typeof v2 == "object" && ("de" in v2 || "para" in v2)) t = "<s style='color:#999'>" + esc(String(v2.de || "vazio").slice(0, 60)) + "</s> &#8594; " + esc(String(v2.para || "vazio").slice(0, 60));
    else { v2 = v2 == null ? "vazio" : typeof v2 == "object" ? "(dados)" : String(v2); t = esc(v2.length > 60 ? v2.slice(0, 60) + "..." : v2); }
    return "<b>" + esc(ROTULO_CAMPO[k] || k) + "</b>: " + t;
  }).join("<br>") + (ks.length > max ? "<br><span class='mini' style='display:inline'>e mais " + (ks.length - max) + " campo(s)</span>" : "");
}
var AREA = { assinaturas: "Assinaturas", contratos: "Contratos", parcelas: "Parcelas", despesas: "Despesas", admins: "Usuários", config: "Configurações", config_publica: "Preferências", horarios: "Horários", pre_matriculas: "Pré-matrículas", convites: "Solicitações", comunicados: "Comunicados", modelos: "Modelo do contrato" };
var ACAO = { insert: "Criou", update: "Alterou", delete: "Excluiu" };
var AUD = [];
function aparelho(ua) {
  ua = ua || ""; if (!ua) return "";
  var so = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : /Deno|node/i.test(ua) ? "Servidor" : "";
  var nav = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return [nav, so].filter(Boolean).join(" no ") || ua.slice(0, 40);
}
async function carregarAuditoria() {
  if (!q("#au-usu").options.length || q("#au-usu").options.length == 1) { try { var us = (await api("usuarios_listar")).usuarios; q("#au-usu").innerHTML = "<option value=''>Todos os usuários</option>" + us.map(function (u) { return "<option value='" + esc(u.email) + "'>" + esc(u.nome || u.email) + "</option>"; }).join("") + "<option value='-'>Sistema (automático)</option>"; } catch (e) { } }
  var qq = sb.from("auditoria").select("*").order("em", { ascending: false }).limit(300), t = q("#au-tab").value, u = q("#au-usu").value, de = q("#au-de").value, ate = q("#au-ate").value;
  if (t) qq = qq.eq("tabela", t); if (u == "-") qq = qq.is("user_id", null); else if (u) qq = qq.eq("email", u);
  if (de) qq = qq.gte("em", de + "T00:00:00-03:00"); if (ate) qq = qq.lte("em", ate + "T23:59:59-03:00");
  var r = await qq; if (r.error) return erro(r.error); AUD = r.data || [];
  q("#t-aud").innerHTML = AUD.length ? AUD.map(function (a) {
    var itens = mudancasHTML(a.mudancas, 6);
    return "<tr><td style='white-space:nowrap'>" + dataHora(a.em).replace(" (horário de Brasília)", "") + "</td><td>" + (a.email ? esc(a.email) : "<span class='mini' style='display:inline'>Sistema</span>") + "</td><td>" + esc(AREA[a.tabela] || a.tabela) + "</td><td><span class='st " + (a.operacao == "delete" ? "venc" : a.operacao == "insert" ? "ok" : "az") + "'>" + (ACAO[a.operacao] || a.operacao) + "</span></td><td style='font-size:12px;max-width:420px'>" + itens + "</td><td style='font-size:12px'>" + esc(aparelho(a.user_agent)) + (a.ip ? "<span class='mini'>IP " + esc(a.ip) + "</span>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='6' class='vazio'>Nenhum registro neste filtro.</td></tr>";
}
["au-tab", "au-usu", "au-de", "au-ate"].forEach(function (i) { q("#" + i).onchange = carregarAuditoria; });
q("#au-csv").onclick = function () {
  var lin = [["Data e hora", "Usuário", "Área", "Ação", "Alterações", "Aparelho", "IP"]].concat(AUD.map(function (a) { return [dataHora(a.em), a.email || "Sistema", AREA[a.tabela] || a.tabela, ACAO[a.operacao] || a.operacao, JSON.stringify(a.mudancas || {}), aparelho(a.user_agent), a.ip || ""]; }));
  baixar("Auditoria_" + hojeISO() + ".csv", "\ufeff" + lin.map(function (l) { return l.map(function (v2) { v2 = String(v2); return /[;"\n]/.test(v2) ? '"' + v2.replace(/"/g, '""') + '"' : v2; }).join(";"); }).join("\r\n"), "text/csv;charset=utf-8");
};

// ===================== cargos =====================
function renderCargos() {
  var nomes = {}; PERMS.forEach(function (p) { nomes[p[0]] = p[1]; });
  q("#t-cargos").innerHTML = CARGOS.length ? CARGOS.map(function (cg) {
    var n = USU.filter(function (u) { return u.cargo_id == cg.id; }).length, ps = Object.keys(cg.permissoes || {}).filter(function (k) { return cg.permissoes[k]; }).map(function (k) { return nomes[k] || k; });
    return "<tr><td><b>" + esc(cg.nome) + "</b><span class='mini'>" + esc(cg.descricao || "") + "</span></td><td style='font-size:13px'>" + esc(ps.join(", ") || "Somente o painel") + "</td><td class='c'>" + n + "</td><td><button class='b3 sm' data-cged='" + cg.id + "'>Editar</button></td></tr>";
  }).join("") : "<tr><td colspan='4' class='vazio'>Nenhum cargo criado.</td></tr>";
}
q("#cg-novo").onclick = function () { formCargo(null); };
q("#t-cargos").addEventListener("click", function (e) { var b = e.target.closest("[data-cged]"); if (b) formCargo(CARGOS.filter(function (x) { return x.id == b.dataset.cged; })[0]); });
function formCargo(cg) {
  cg = cg || { nome: "", descricao: "", permissoes: {} };
  var n = cg.id ? USU.filter(function (u) { return u.cargo_id == cg.id; }).length : 0;
  abrirModal("<h3>" + (cg.id ? "Editar cargo" : "Novo cargo") + "</h3><div class='g'><div><label>Nome do cargo</label><input id='cg-nome' maxlength='60' value='" + esc(cg.nome) + "' placeholder='ex.: Coordenação pedagógica'></div><div><label>Descrição (opcional)</label><input id='cg-desc' maxlength='120' value='" + esc(cg.descricao || "") + "'></div></div>" +
    "<div style='margin-top:12px'><label>Permissões do cargo</label><div class='perms' id='cg-perms'>" + PERMS.map(function (p) { return "<label><input type='checkbox' value='" + p[0] + "'" + ((cg.permissoes || {})[p[0]] ? " checked" : "") + "><span><b>" + p[1] + "</b><span class='mini'>" + p[2] + "</span></span></label>"; }).join("") + "</div></div>" +
    horarioCargoHTML(cg.horario) +
    (n ? "<p class='sub' style='margin-top:10px'>" + n + " usuário(s) com este cargo terão as permissões atualizadas ao salvar.</p>" : "") +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button>" + (cg.id ? "<button class='b4' id='cg-del'>Excluir</button>" : "") + "<button class='b1' id='cg-ok'>Salvar cargo</button></div>", true);
  q("#cg-perms").addEventListener("change", function (e) { if (e.target.value == "financeiro" && e.target.checked) q("#cg-perms input[value=contratos]").checked = true; });
  q("#cg-ok").onclick = async function () {
    var perms = {}; qa("#cg-perms input").forEach(function (i) { if (i.checked) perms[i.value] = true; });
    var rec = { nome: q("#cg-nome").value.trim(), descricao: q("#cg-desc").value.trim(), permissoes: perms, horario: lerHorarioCargo() };
    if (rec.horario && rec.horario.ativo && (!rec.horario.dias.length || !rec.horario.ini || !rec.horario.fim || rec.horario.ini >= rec.horario.fim)) return toast("Confira os dias e o horário de acesso do cargo.");
    if (!rec.nome) return toast("Informe o nome do cargo.");
    var r = cg.id ? await sb.from("cargos").update(rec).eq("id", cg.id) : await sb.from("cargos").insert(rec);
    if (r.error) return erro(r.error.code == "23505" ? new Error("Já existe um cargo com esse nome.") : r.error);
    fecharModal(); toast("Cargo salvo."); carregarUsuarios();
  };
  if (cg.id) q("#cg-del").onclick = async function () {
    if (!confirm("Excluir o cargo \"" + cg.nome + "\"?" + (n ? " Os " + n + " usuário(s) com este cargo mantêm as permissões atuais, como perfil personalizado." : ""))) return;
    var r = await sb.from("cargos").delete().eq("id", cg.id); if (r.error) return erro(r.error); fecharModal(); carregarUsuarios();
  };
}

// ===================== estado do sistema (administrador do sistema) =====================
async function definirSistema(ativo) {
  var msg = q("#ss-msg").value.trim();
  if (!ativo && !confirm("Desativar o sistema? Todos os outros usuários perdem o acesso na hora e as páginas públicas ficam indisponíveis, até você ativar de novo.")) return;
  var r = await sb.rpc("definir_sistema", { p_ativo: ativo, p_msg: msg || null }); if (r.error) return erro(r.error);
  SIS = r.data || { ativo: ativo }; carregarConfig(); faixaSistema(); toast(ativo ? "Sistema ativado. Os usuários voltam a ter acesso." : "Sistema desativado.");
}
q("#ss-off").onclick = function () { definirSistema(false); };
q("#ss-on").onclick = function () { definirSistema(true); };
function faixaSistema() {
  var f = q("#faixa-sis");
  if (!f) { f = document.createElement("div"); f.id = "faixa-sis"; f.className = "aviso"; f.style.cssText = "margin:0;border-radius:0;text-align:center"; q(".conteudo").insertBefore(f, q(".conteudo").firstChild); }
  f.hidden = !(ME && ME.papel == "superadmin" && SIS.ativo === false);
  f.innerHTML = "<b>Sistema desativado.</b> Só você tem acesso. <a href='#' onclick='mostrar(\"config\");return false'>Reativar em Configurações</a>";
}
var _entrar0 = entrar;
entrar = async function (me) { await _entrar0(me); if (ME) faixaSistema(); };

novoContrato();

