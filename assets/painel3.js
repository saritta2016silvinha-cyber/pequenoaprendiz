// Painel (v4): administração do sistema (saúde, backup, sessões, 2FA por perfil, horário por cargo,
// alertas, aprovações, manutenção programada, lixeira e relatório de governança)
var SEG = null, SAU = null, APROV = [], ALERTAS = [], LIX = [], ADM_NOMES = {};
function souSuper() { return !!ME && ME.papel == "superadmin"; }
function dh(iso) { return iso ? dataHora(iso).replace(" (horário de Brasília)", "") : ""; }
function haQuanto(iso) {
  if (!iso) return "nunca";
  var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "agora"; if (m < 60) return "há " + m + " min"; var h = Math.round(m / 60); if (h < 24) return "há " + h + " h";
  var d = Math.round(h / 24); return "há " + d + (d == 1 ? " dia" : " dias");
}
var DIAS_SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// ===================== menu =====================
IC.saude = "M3 12h4l3-8 4 16 3-8h4";
IC.seg = "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M12 8v4 M12 16h.01";
IC.aprov = "M9 11l3 3 8-8 M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9";
IC.lix = "M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6 M10 11v6 M14 11v6";
VIEWS.push(["aprov", "Aprovações", "aprov", "admin", "Sistema"],
  ["saude", "Saúde do sistema", "saude", "super", "Administração"],
  ["seg", "Segurança e acessos", "seg", "super", "Administração"],
  ["lix", "Lixeira", "lix", "super", "Administração"]);
SUBT.aprov = "Ações críticas que dependem do administrador do sistema";
SUBT.saude = "Situação do servidor, integrações, backup e manutenção";
SUBT.seg = "Alertas, sessões ativas, acessos e verificação em duas etapas";
SUBT.lix = "Itens excluídos nos últimos 30 dias";
window.aoMostrar = function (vw) {
  if (vw == "saude") carregarSaude(false);
  if (vw == "seg") carregarSeg();
  if (vw == "aprov") carregarAprov();
  if (vw == "lix") carregarLix();
};

// ===================== registro de erros =====================
var _errN = 0;
function logErro(origem, msg) {
  if (!ME || !msg || _errN++ > 20) return;
  try { sb.from("erros").insert({ origem: String(origem).slice(0, 80), mensagem: String(msg).slice(0, 500), user_id: ME.user_id }).then(function () { }); } catch (e) { }
}
window.addEventListener("error", function (e) { logErro("painel: " + VIEW, e.message + (e.filename ? " (" + e.filename.split("/").pop() + ":" + e.lineno + ")" : "")); });
window.addEventListener("unhandledrejection", function (e) { logErro("painel: " + VIEW, (e.reason && e.reason.message) || e.reason); });
var _erro0 = erro;
erro = function (e) { _erro0(e); logErro("painel: " + VIEW, e && e.message ? e.message : e); };

// ===================== login: horário, 2FA obrigatória, sessão =====================
function textoHorario(h) {
  if (!h || !h.ativo) return "";
  var d = (h.dias || []).map(function (x) { return DIAS_SEM[+x]; }).join(", ");
  return "O acesso do seu cargo é liberado em " + d + ", das " + h.ini + " às " + h.fim + ".";
}
async function bloquear(titulo, msg) {
  try { await sb.auth.signOut(); } catch (e) { }
  clearInterval(bloquear.t); ME = null;
  q("#v-login").hidden = true; q("#app").hidden = true;
  q("#v-bloq h2").textContent = titulo; q("#bloq-msg").textContent = msg; q("#v-bloq").hidden = false;
}
function sessaoId(tok) { try { return JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).session_id || ""; } catch (e) { return ""; } }
var _entrar1 = entrar;
entrar = async function (me) {
  var s = null;
  try { s = (await sb.rpc("minha_seguranca")).data; } catch (e) { }
  if (s && s.membro) {
    if (s.horario_ok === false && me.papel != "superadmin") return bloquear("Fora do horário de acesso", textoHorario(s.horario) + " A tentativa foi registrada.");
    if (s.exige_mfa && !s.tem_fator) return exigirMfa(me);
  }
  await _entrar1(me);
  if (!ME || q("#app").hidden) return;
  SEG = s;
  try {
    var ss = await sb.auth.getSession(), sid = ss.data.session ? sessaoId(ss.data.session.access_token) : "";
    if (sid && sessionStorage.getItem("pa_acesso") != sid) { sessionStorage.setItem("pa_acesso", sid); sb.rpc("registrar_acesso", { p_aparelho: aparelho(navigator.userAgent) }).then(function () { }); }
  } catch (e) { }
  faixaManut(s && s.sistema);
  q("#au-gov").hidden = !souSuper();
  contarPendencias();
  clearInterval(bloquear.t); bloquear.t = setInterval(vigiar, 60000);
};
async function vigiar() {
  if (!ME) return;
  var s; try { s = (await sb.rpc("minha_seguranca")).data; } catch (e) { return; }
  if (!s) return;
  if (s.membro === false || s.sessao_ok === false) return bloquear("Sessão encerrada", "Sua sessão foi encerrada pelo administrador do sistema. Entre novamente com sua senha.");
  if (ME.papel != "superadmin") {
    if (s.horario_ok === false) return bloquear("Fora do horário de acesso", textoHorario(s.horario));
    if (s.sistema && s.sistema.ativo === false) return bloquear("Sistema temporariamente desativado", s.sistema.mensagem || "O acesso está suspenso pelo administrador do sistema.");
  }
  faixaManut(s.sistema); contarPendencias();
}
function exigirMfa(me) {
  q("#v-login").hidden = true; q("#app").hidden = true;
  var box = q("#v-mfaobr");
  if (!box) { box = document.createElement("div"); box.id = "v-mfaobr"; box.className = "login-wrap"; document.body.appendChild(box); }
  box.hidden = false;
  box.innerHTML = "<div class='login-card' style='grid-template-columns:1fr;max-width:560px'><section class='login-form'><img src='/assets/logo-t.png' alt='' style='width:96px;margin:0 auto 12px;display:block'>" +
    "<h2 style='text-align:center'>Ative a verificação em duas etapas</h2><p class='sub'>O administrador do sistema exige o código do aplicativo autenticador para o seu perfil. Configure agora para continuar. Você vai precisar de um aplicativo no celular (Google Authenticator, Microsoft Authenticator ou similar).</p>" +
    "<div id='mo-box'><button class='b1' id='mo-ini' style='width:100%'>Configurar agora</button></div><p style='text-align:center;margin-top:12px'><a href='#' id='mo-sair'>Sair</a></p></section></div>";
  q("#mo-sair").onclick = async function (e) { e.preventDefault(); await sb.auth.signOut(); location.reload(); };
  q("#mo-ini").onclick = async function () {
    try {
      var velhos = await sb.auth.mfa.listFactors(); ((velhos.data && velhos.data.all) || []).filter(function (x) { return x.status != "verified"; }).forEach(function (x) { sb.auth.mfa.unenroll({ factorId: x.id }); });
      var r = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Pequeno Aprendiz " + Date.now().toString(36) }); if (r.error) throw r.error;
      var fid = r.data.id;
      q("#mo-box").innerHTML = "<div class='resumo'><div class='qr-mfa'><img src='" + r.data.totp.qr_code + "' alt='QR code'><div><b>1.</b> No aplicativo, toque em adicionar e leia o QR code.<br><span class='mini'>Sem câmera? Digite a chave: <span class='code'>" + esc(r.data.totp.secret) + "</span></span><br><b>2.</b> Digite o código de 6 números:<div style='display:flex;gap:8px;margin-top:8px'><input id='mo-cod' inputmode='numeric' maxlength='6' style='max-width:150px;font-size:20px;letter-spacing:4px'><button class='b1 sm' id='mo-ok'>Confirmar</button></div></div></div></div>";
      q("#mo-ok").onclick = async function () {
        var v2 = await sb.auth.mfa.challengeAndVerify({ factorId: fid, code: q("#mo-cod").value.replace(/\D/g, "") });
        if (v2.error) return toast("Código incorreto. Confira e tente de novo.");
        box.hidden = true; toast("Verificação em duas etapas ativada."); entrar(await api("me"));
      };
    } catch (e) { erro(e); }
  };
}
function faixaManut(st) {
  var f = q("#faixa-manut");
  if (!f) { f = document.createElement("div"); f.id = "faixa-manut"; f.className = "faixa-manut"; q(".conteudo").insertBefore(f, q(".conteudo").firstChild); }
  var agora = new Date(), mostra = false, t = "";
  if (st && st.manut_ini && st.manut_fim && new Date(st.manut_fim) > agora) {
    var ini = new Date(st.manut_ini), fim = new Date(st.manut_fim);
    if (agora < ini) { mostra = true; t = "<b>Manutenção programada:</b> o sistema ficará fora do ar de " + dh(st.manut_ini).slice(0, 17) + " até " + dh(st.manut_fim).slice(0, 17) + "." + (st.manut_msg ? " " + esc(st.manut_msg.replace(/[.!]?$/, ".")) : "") + " Salve o que estiver fazendo antes do horário."; }
    else if (souSuper()) { mostra = true; t = "<b>Manutenção em andamento</b> até " + dh(st.manut_fim).slice(0, 17) + ". Só você tem acesso agora."; }
  }
  f.hidden = !mostra; f.innerHTML = t;
}
async function contarPendencias() {
  if (!ME || !ME.full) return;
  try {
    var a = await sb.from("aprovacoes").select("id", { count: "exact", head: true }).eq("status", "pendente");
    badge("aprov", a.count || 0);
    if (souSuper()) { var b = await sb.from("alertas").select("id", { count: "exact", head: true }).eq("lido", false); badge("seg", b.count || 0); }
  } catch (e) { }
}

// ===================== saúde do sistema =====================
function integ(st, nome, txt, botoes) { return "<div class='integ'><span class='bol " + st + "'></span><div class='tx'><b>" + nome + "</b><span>" + txt + "</span></div>" + (botoes || "") + "</div>"; }
function kpi3(ic1, titulo, valor, peq) { return kpi(ic1, valor, titulo, "", peq); }
var ROTINA = { pa_keepalive: ["Manter o servidor ativo", "Todo dia, 6h"], pa_alertas: ["Envio de alertas por e-mail", "A cada 10 minutos, se houver alerta"], pa_limpeza: ["Limpeza da lixeira e registros antigos", "Todo dia, 3h"], pa_backup_semanal: ["Backup semanal por e-mail", "Segunda-feira, 7h"], pa_relatorio_mensal: ["Relatório mensal de governança", "Dia 1, 8h"] };
async function carregarSaude(testarEmail) {
  q("#sd-integ").innerHTML = "<p class='sub'>Verificando o servidor e as integrações...</p>";
  var t0 = Date.now(), r;
  try { r = await api("saude", { testar_email: !!testarEmail }, "sistema"); }
  catch (e) { q("#sd-integ").innerHTML = integ("er", "Servidor (Supabase)", "Sem resposta: " + esc(e.message)); return; }
  SAU = r; var I = r.info || {}, S = I.seguranca || {}, ms = Date.now() - t0;
  q("#sd-hora").textContent = "Verificado em " + dh(r.agora);
  var ult = I.ultima_atividade, dias = ult ? (Date.now() - new Date(ult).getTime()) / 86400000 : 0, resta = Math.max(0, 7 - dias);
  var bkpDias = I.ultimo_backup ? (Date.now() - new Date(I.ultimo_backup).getTime()) / 86400000 : 999;
  q("#sd-kpis").innerHTML = kpi3("saude", "Servidor", "No ar", "Resposta em " + ms + " ms") +
    kpi3("fin", "Banco de dados", String(I.banco_mb || 0).replace(".", ",") + " MB", "Limite do plano gratuito: 500 MB (" + Math.round((I.banco_mb || 0) / 5) + "% usado)") +
    kpi3("hor", "Pausa do plano gratuito", resta >= 6.5 ? "Sem risco" : Math.floor(resta) + " dia(s)", "Última atividade " + haQuanto(ult) + ". Uma rotina diária evita a pausa.") +
    kpi3("doc", "Último backup", I.ultimo_backup ? haQuanto(I.ultimo_backup) : "Nenhum", bkpDias > 8 ? "Recomendado fazer um backup agora" : dh(I.ultimo_backup)) +
    kpi3("alerta", "Alertas não lidos", String(I.alertas_novos || 0), "Em Segurança e acessos") +
    kpi3("aprov", "Aprovações pendentes", String(I.aprovacoes_pendentes || 0), (I.lixeira || 0) + " item(ns) na lixeira");
  var A = r.asaas || {}, E = r.email;
  q("#sd-integ").innerHTML =
    integ("ok", "Supabase (banco, login e servidor)", "Funcionando. " + (I.contratos || 0) + " contrato(s) e " + (I.parcelas || 0) + " parcela(s) cadastrados.") +
    integ(A.ok ? "ok" : "er", "Asaas (cobranças)", A.ok ? "Conectado no ambiente " + esc(A.ambiente) + (A.saldo != null ? ". Saldo na conta: " + "R$ " + brl(A.saldo) : "") + (A.ms ? " · " + A.ms + " ms" : "") : esc(A.msg || "Falha na conexão"), "<button class='b3 sm' data-sd='asaas'>Testar</button>") +
    integ(E ? (E.ok ? "ok" : "er") : "", "Gmail (envio de e-mails)", E ? (E.ok ? "Login no Gmail funcionando (" + esc(E.conta) + ")" : esc(E.msg)) : "Clique em Testar para verificar o login no Gmail.", "<span style='display:flex;gap:6px'><button class='b3 sm' data-sd='email'>Testar</button><button class='b3 sm' data-sd='email-env'>Enviar teste</button></span>");
  q("#sd-bkp").innerHTML = "<p class='sub'>O arquivo traz contratos, assinaturas, parcelas, pagamentos, despesas, frequência, horários, pré-matrículas, cargos e o modelo do contrato. As senhas e chaves das integrações não vão no backup.</p>" +
    "<ul class='lista'><li><span class='mini' style='display:inline'>Último backup</span><b>" + (I.ultimo_backup ? dh(I.ultimo_backup) + " (" + haQuanto(I.ultimo_backup) + ")" : "Nenhum ainda") + "</b></li></ul>";
  q("#bk-sem").checked = !!S.backup_semanal;
  q("#sd-rot").innerHTML = (r.rotinas || []).map(function (j) {
    var R = ROTINA[j.jobname] || [j.jobname, j.schedule];
    return "<tr><td>" + R[0] + "</td><td class='mini' style='display:table-cell'>" + R[1] + "</td><td>" + (j.ultima_execucao ? "<span class='st " + (j.ultimo_status == "succeeded" ? "ok" : j.ultimo_status == "failed" ? "venc" : "az") + "'>" + (j.ultimo_status == "succeeded" ? "OK" : j.ultimo_status == "failed" ? "Falhou" : esc(j.ultimo_status || "")) + "</span> " + haQuanto(j.ultima_execucao) : "<span class='mini' style='display:inline'>Ainda não rodou</span>") + "</td></tr>";
  }).join("") || "<tr><td colspan='3' class='vazio'>Nenhuma rotina encontrada.</td></tr>";
  q("#sd-hist").innerHTML = (I.rotinas || []).length ? "<ul class='lista'>" + I.rotinas.map(function (h) { return "<li><span class='mini' style='display:inline'>" + dh(h.em) + "</span>" + esc({ backup: "Backup", backup_email: "Backup por e-mail", restauracao: "Restauração", relatorio: "Relatório mensal" }[h.tipo] || h.tipo) + ": " + esc(h.detalhe || "") + "</li>"; }).join("") + "</ul>" : "<p class='sub'>Nenhuma rotina registrada ainda.</p>";
  q("#sd-err").innerHTML = (I.erros || []).map(function (e) { return "<tr><td style='white-space:nowrap'>" + dh(e.em) + "</td><td style='font-size:12px'>" + esc(e.origem || "") + "</td><td style='font-size:12px'>" + esc(e.mensagem || "") + "</td></tr>"; }).join("") || "<tr><td colspan='3' class='vazio'>Nenhum erro registrado. Tudo certo.</td></tr>";
  try { var st = (await sb.rpc("sistema_status")).data || {}; SIS = st; preencherManut(st); faixaManut(st); } catch (e) { }
}
function paraLocal(iso) { if (!iso) return ""; var d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
function preencherManut(st) {
  var ativo = st.manut_fim && new Date(st.manut_fim) > new Date();
  q("#mn-ini").value = ativo ? paraLocal(st.manut_ini) : ""; q("#mn-fim").value = ativo ? paraLocal(st.manut_fim) : ""; q("#mn-msg").value = ativo ? (st.manut_msg || "") : "";
  q("#mn-st").innerHTML = ativo ? "<span class='st pg'>Agendada</span> " + dh(st.manut_ini).slice(0, 17) + " até " + dh(st.manut_fim).slice(0, 17) : "Nenhuma manutenção agendada.";
  q("#mn-canc").hidden = !ativo;
}
q("#sd-atual").onclick = function () { carregarSaude(false); };
q("#v-saude").addEventListener("click", async function (e) {
  var b = e.target.closest("[data-sd]"); if (!b) return;
  b.disabled = true;
  try {
    if (b.dataset.sd == "asaas") { var r = await api("teste_asaas", {}, "sistema"); toast(r.ok ? "Asaas conectado (" + r.ambiente + ")." : "Asaas: " + r.msg, 6000); }
    if (b.dataset.sd == "email") return await carregarSaude(true);
    if (b.dataset.sd == "email-env") { var r2 = await api("teste_email", { enviar: true }, "sistema"); toast(r2.ok ? "E-mail de teste enviado para " + r2.enviado_para + "." : r2.msg, 7000); }
  } catch (er) { erro(er); } finally { b.disabled = false; }
});
q("#bk-baixar").onclick = async function () {
  var b = this; b.disabled = true;
  try {
    var r = await sb.rpc("backup_dados"); if (r.error) throw r.error;
    baixar("backup-pequeno-aprendiz-" + hojeISO() + ".json", JSON.stringify(r.data), "application/json");
    toast("Backup gerado. Guarde o arquivo em local seguro: ele contém dados pessoais.", 7000); carregarSaude(false);
  } catch (e) { erro(e); } finally { b.disabled = false; }
};
q("#bk-email").onclick = async function () {
  var b = this; b.disabled = true;
  try { var r = await api("backup_email", {}, "sistema"); toast("Backup enviado por e-mail (" + r.kb + " KB).", 6000); carregarSaude(false); } catch (e) { erro(e); } finally { b.disabled = false; }
};
q("#bk-sem").onchange = async function () {
  var r = await sb.rpc("salvar_seguranca", { p: { backup_semanal: this.checked } }); if (r.error) { this.checked = !this.checked; return erro(r.error); }
  toast(this.checked ? "Backup semanal ligado. Ele chega toda segunda-feira no e-mail de alertas." : "Backup semanal desligado.");
};
q("#bk-rest").onclick = function () { q("#bk-arq").value = ""; q("#bk-arq").click(); };
q("#bk-arq").onchange = function () {
  var arq = this.files[0]; if (!arq) return;
  var rd = new FileReader();
  rd.onload = function () {
    var j; try { j = JSON.parse(rd.result); } catch (e) { return toast("Arquivo inválido: não é um backup do sistema."); }
    if (!j || j.sistema != "Espaço Pequeno Aprendiz" || !j.dados) return toast("Este arquivo não é um backup do Espaço Pequeno Aprendiz.");
    var cont = Object.keys(j.dados).map(function (k) { return "<li><span class='mini' style='display:inline'>" + esc(AREA[k] || k) + "</span><b>" + j.dados[k].length + "</b></li>"; }).join("");
    abrirModal("<h3>Restaurar backup</h3><p class='sub'>Backup gerado em <b>" + dh(j.gerado_em) + "</b>.</p><ul class='lista'>" + cont + "</ul>" +
      "<label>Como restaurar</label><div class='perms'><label><input type='radio' name='rm' value='mesclar' checked><span><b>Recuperar o que falta</b><span class='mini'>Só traz de volta registros que não existem mais. Nada do que está no sistema hoje é alterado.</span></span></label>" +
      "<label><input type='radio' name='rm' value='sobrescrever'><span><b>Voltar ao estado do backup</b><span class='mini'>Além de trazer o que falta, substitui os registros existentes pela versão do backup. O que foi criado depois do backup continua no sistema.</span></span></label></div>" +
      "<div class='aviso' style='margin-top:10px'>Antes de restaurar, faça um backup do estado atual (botão Baixar backup agora).</div>" +
      "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b4' id='rs-ok'>Restaurar</button></div>", true);
    q("#rs-ok").onclick = async function () {
      var modo = (q("input[name=rm]:checked") || {}).value || "mesclar";
      if (prompt("Para confirmar a restauração, digite RESTAURAR") !== "RESTAURAR") return toast("Restauração cancelada.");
      this.disabled = true;
      var r = await sb.rpc("restaurar_backup", { p: j, p_modo: modo }); if (r.error) { this.disabled = false; return erro(r.error); }
      var tot = Object.keys(r.data || {}).reduce(function (s, k) { return s + (r.data[k] || 0); }, 0);
      fecharModal(); toast("Backup restaurado: " + tot + " registro(s) " + (modo == "mesclar" ? "recuperado(s)." : "restaurado(s)."), 8000); await recarregar(); carregarSaude(false);
    };
  };
  rd.readAsText(arq);
};
q("#mn-ok").onclick = async function () {
  var ini = q("#mn-ini").value, fim = q("#mn-fim").value;
  if (!ini || !fim) return toast("Informe o início e o fim da manutenção.");
  var r = await sb.rpc("definir_manutencao", { p_ini: new Date(ini).toISOString(), p_fim: new Date(fim).toISOString(), p_msg: q("#mn-msg").value.trim() || null });
  if (r.error) return erro(r.error);
  SIS = r.data; preencherManut(r.data); faixaManut(r.data); toast("Manutenção agendada. Os usuários verão o aviso no painel.");
};
q("#mn-canc").onclick = async function () {
  if (!confirm("Cancelar a manutenção agendada?")) return;
  var r = await sb.rpc("definir_manutencao", { p_ini: null, p_fim: null, p_msg: null }); if (r.error) return erro(r.error);
  SIS = r.data; preencherManut(r.data); faixaManut(r.data); toast("Agendamento cancelado.");
};

// ===================== segurança e acessos =====================
var TIPO_AL = { senha_errada: "Senhas erradas", novo_aparelho: "Aparelho novo", exclusao: "Exclusão", pix: "PIX", config: "Integração", novo_admin: "Novo administrador", fora_horario: "Fora do horário", sessao_encerrada: "Sessão", aprovacao: "Aprovação", restauracao: "Backup" };
async function carregarSeg() {
  var R = await Promise.all([
    seg(sb.from("seguranca").select("*").eq("id", 1)), seg(sb.from("alertas").select("*").order("em", { ascending: false }).limit(100)),
    seg(sb.rpc("sessoes_ativas")), seg(sb.from("acessos").select("*").order("em", { ascending: false }).limit(60)),
    seg(sb.from("falhas_login").select("*").order("em", { ascending: false }).limit(40)), seg(sb.from("admins").select("user_id,nome,email,papel,cargo_id")), seg(sb.from("cargos").select("id,nome").order("nome"))]);
  var S = R[0][0] || {}; ALERTAS = R[1]; var SS = R[2], AC = R[3], FL = R[4]; ADM_NOMES = {}; R[5].forEach(function (a) { ADM_NOMES[a.user_id] = a.nome || a.email; });
  var dia = Date.now() - 86400000;
  q("#sg-kpis").innerHTML = kpi3("usu", "Sessões ativas", String(SS.length), "Últimos 14 dias") + kpi3("alerta", "Alertas não lidos", String(ALERTAS.filter(function (a) { return !a.lido; }).length), "") +
    kpi3("ok", "Acessos nas últimas 24 h", String(AC.filter(function (a) { return new Date(a.em) > dia; }).length), "") + kpi3("seg", "Senhas erradas em 24 h", String(FL.filter(function (a) { return new Date(a.em) > dia; }).length), "");
  q("#al-email").value = S.alertas_email || ""; q("#al-on").checked = S.alertas_ativos !== false;
  q("#t-alertas").innerHTML = ALERTAS.map(function (a) {
    var d = a.detalhe || {}, msg = "Alerta do sistema Pequeno Aprendiz (" + dh(a.em) + "): " + a.titulo;
    return "<tr" + (a.lido ? "" : " style='font-weight:600'") + "><td style='white-space:nowrap'>" + dh(a.em) + "</td><td><span class='st " + (/senha|exclusao|fora|pix|novo_admin/.test(a.tipo) ? "venc" : "az") + "'>" + esc(TIPO_AL[a.tipo] || a.tipo) + "</span> " + esc(a.titulo) + "</td><td style='font-size:12px'>" + esc(d.por || "") + (d.ip ? "<span class='mini'>IP " + esc(d.ip) + "</span>" : "") + "</td>" +
      "<td style='white-space:nowrap'><a class='b3 sm' target='_blank' rel='noopener' href='https://api.whatsapp.com/send?text=" + encodeURIComponent(msg) + "'>WhatsApp</a>" + (a.lido ? "" : " <button class='b3 sm' data-allido='" + a.id + "'>Lido</button>") + "</td></tr>";
  }).join("") || "<tr><td colspan='4' class='vazio'>Nenhum alerta. Tudo tranquilo.</td></tr>";
  q("#t-sessoes").innerHTML = SS.map(function (s) {
    return "<tr><td><b>" + esc(s.nome || s.email) + "</b><span class='mini'>" + esc(NOME_PAPEL[s.papel] || s.papel) + (s.aal == "aal2" ? " · com 2 etapas" : "") + "</span></td><td style='font-size:12px'>" + esc(aparelho(s.user_agent)) + "</td><td style='font-size:12px'>" + esc(s.ip || "") + "</td><td style='white-space:nowrap'>" + dh(s.inicio) + "</td><td>" + haQuanto(s.ultima) + "</td>" +
      "<td style='white-space:nowrap'>" + (s.atual ? "<span class='st ok'>Este aparelho</span>" : "<button class='b4 sm' data-sesfim='" + s.id + "'>Encerrar</button> <button class='b3 sm' data-sesusu='" + s.user_id + "' data-nome='" + esc(s.nome || s.email) + "'>Encerrar todas</button>") + "</td></tr>";
  }).join("") || "<tr><td colspan='6' class='vazio'>Nenhuma sessão ativa.</td></tr>";
  q("#mf-adm").checked = !!S.mfa_admin;
  var mc = S.mfa_cargos || [];
  q("#mf-cargos").innerHTML = R[6].map(function (c) { return "<label><input type='checkbox' value='" + c.id + "'" + (mc.indexOf(c.id) >= 0 ? " checked" : "") + "><span><b>Cargo: " + esc(c.nome) + "</b></span></label>"; }).join("") || "<p class='sub'>Nenhum cargo criado.</p>";
  q("#t-acessos").innerHTML = AC.map(function (a) { return "<tr><td style='white-space:nowrap'>" + dh(a.em) + "</td><td>" + esc(ADM_NOMES[a.user_id] || "?") + "</td><td style='font-size:12px'>" + esc(a.aparelho || aparelho(a.ua)) + "</td><td style='font-size:12px'>" + esc(a.ip || "") + "</td></tr>"; }).join("") || "<tr><td colspan='4' class='vazio'>Nenhum acesso registrado ainda.</td></tr>";
  q("#t-falhas").innerHTML = FL.map(function (a) { return "<tr><td style='white-space:nowrap'>" + dh(a.em) + "</td><td>" + esc(a.email || "") + "</td><td style='font-size:12px'>" + esc(a.ip || "") + "</td></tr>"; }).join("") || "<tr><td colspan='3' class='vazio'>Nenhuma tentativa com senha errada.</td></tr>";
  contarPendencias();
}
q("#ss-atual").onclick = carregarSeg;
q("#v-seg").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  try {
    if (b.dataset.allido) { await sb.from("alertas").update({ lido: true }).eq("id", b.dataset.allido); return carregarSeg(); }
    if (b.dataset.sesfim) { if (!confirm("Encerrar esta sessão? O aparelho perde o acesso na hora.")) return; var r = await sb.rpc("encerrar_sessao", { p_id: b.dataset.sesfim }); if (r.error) throw r.error; toast("Sessão encerrada."); return carregarSeg(); }
    if (b.dataset.sesusu) { if (!confirm("Encerrar todas as sessões de " + b.dataset.nome + "? Todos os aparelhos dessa pessoa perdem o acesso na hora.")) return; var r2 = await sb.rpc("encerrar_sessao", { p_id: null, p_user: b.dataset.sesusu }); if (r2.error) throw r2.error; toast(r2.data + " sessão(ões) encerrada(s). Se o motivo for celular perdido ou desligamento, troque a senha ou desative o usuário em Usuários.", 9000); return carregarSeg(); }
  } catch (er) { erro(er); }
});
q("#al-lidos").onclick = async function () { var r = await sb.from("alertas").update({ lido: true }).eq("lido", false); if (r.error) return erro(r.error); carregarSeg(); };
q("#al-salvar").onclick = async function () {
  var em = q("#al-email").value.trim(); if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast("Confira o e-mail.");
  var r = await sb.rpc("salvar_seguranca", { p: { alertas_email: em, alertas_ativos: q("#al-on").checked } }); if (r.error) return erro(r.error); toast("Preferências de alerta salvas.");
};
q("#mf-salvar").onclick = async function () {
  var cs = qa("#mf-cargos input:checked").map(function (i) { return i.value; });
  if (q("#mf-adm").checked && !(await fatorTotp())) return toast("Ative primeiro a sua própria verificação em duas etapas (clique no seu nome, no menu lateral), para não ficar sem acesso.", 9000);
  var r = await sb.rpc("salvar_seguranca", { p: { mfa_admin: q("#mf-adm").checked, mfa_cargos: cs } }); if (r.error) return erro(r.error);
  toast("Exigência salva. Vale a partir do próximo login de cada usuário.");
};

// ===================== horário por cargo (formulário de cargos) =====================
function horarioCargoHTML(h) {
  h = h || { ativo: false, dias: ["1", "2", "3", "4", "5"], ini: "07:00", fim: "18:00" };
  return "<div style='margin-top:14px'><label class='chk'><input type='checkbox' id='cg-h-on'" + (h.ativo ? " checked" : "") + "> Limitar o acesso deste cargo a dias e horários</label>" +
    "<div class='horario-cargo' id='cg-h'>" + DIAS_SEM.map(function (d, i) { return "<label><input type='checkbox' value='" + i + "'" + ((h.dias || []).indexOf(String(i)) >= 0 ? " checked" : "") + ">" + d + "</label>"; }).join("") +
    "<label>das <input type='time' id='cg-h-ini' value='" + esc(h.ini || "07:00") + "' style='width:auto'></label><label>às <input type='time' id='cg-h-fim' value='" + esc(h.fim || "18:00") + "' style='width:auto'></label></div>" +
    "<span class='mini'>Fora do horário (de Brasília), o usuário não entra e a tentativa é registrada nos alertas. Administradores não são afetados.</span></div>";
}
function lerHorarioCargo() {
  var on = q("#cg-h-on"); if (!on) return null;
  return { ativo: on.checked, dias: qa("#cg-h input[type=checkbox]:checked").map(function (i) { return i.value; }), ini: q("#cg-h-ini").value, fim: q("#cg-h-fim").value };
}

// ===================== aprovações =====================
var TIPO_AP = { pix: "Dados do PIX", desfazer_pagamento: "Desfazer pagamento", rescisao: "Rescisão de contrato", cancelar_cobrancas: "Cancelar cobranças" };
async function carregarAprov() {
  var st = q("#ap-st").value, qy = sb.from("aprovacoes").select("*").order("em", { ascending: false }).limit(200);
  if (st) qy = qy.eq("status", st);
  APROV = await seg(qy);
  q("#ap-info").textContent = souSuper() ? "Pedidos feitos pelos administradores. Ao aprovar, a ação é executada na hora com o seu usuário." : "Seus pedidos que dependem da aprovação do administrador do sistema.";
  q("#t-aprov").innerHTML = APROV.map(function (a) {
    var s = a.status == "pendente" ? "<span class='st pg'>Pendente</span>" : a.status == "aprovada" ? "<span class='st ok'>Aprovada</span>" : "<span class='st venc'>Recusada</span>";
    var dec = a.decidido_em ? "<span class='mini'>" + esc(a.decidido_por || "") + " · " + dh(a.decidido_em) + (a.obs ? " · " + esc(a.obs) : "") + "</span>" : "";
    var bt = souSuper() && a.status == "pendente" ? "<button class='b1 sm' data-apok='" + a.id + "'>Aprovar</button> <button class='b4 sm' data-apno='" + a.id + "'>Recusar</button>" : "";
    return "<tr><td style='white-space:nowrap'>" + dh(a.em) + "</td><td>" + esc(a.email || "") + "</td><td><b>" + esc(TIPO_AP[a.tipo] || a.tipo) + "</b><span class='mini'>" + esc(a.descricao) + "</span></td><td>" + s + dec + "</td><td style='white-space:nowrap'>" + bt + "</td></tr>";
  }).join("") || "<tr><td colspan='5' class='vazio'>Nenhum pedido" + (st == "pendente" ? " pendente" : "") + ".</td></tr>";
  contarPendencias();
}
q("#ap-st").onchange = carregarAprov;
async function executarAprov(a) {
  var p = a.payload || {}, r;
  if (a.tipo == "pix") {
    var rows = ["pix_chave", "pix_nome", "pix_cidade"].filter(function (k) { return p[k] != null; }).map(function (k) { return { chave: k, valor: String(p[k]) }; });
    r = await sb.from("config_publica").upsert(rows); if (r.error) throw r.error; rows.forEach(function (x) { CFGP[x.chave] = x.valor; });
    return "Dados do PIX atualizados.";
  }
  if (a.tipo == "desfazer_pagamento") { await api("parcela_desfazer", { id: p.id }, "caixa"); return "Pagamento desfeito."; }
  if (a.tipo == "rescisao") { var res = await api("rescisao_criar", p, "docs"); return "Termo de rescisão gerado. Envie o link de assinatura pelo detalhe do contrato." + (res.id ? "" : ""); }
  if (a.tipo == "cancelar_cobrancas") { var rc = await api("asaas_cancelar", { contrato_id: p.contrato_id }, "docs"); return rc.removidas + " cobrança(s) removida(s) do Asaas."; }
  throw new Error("Tipo de pedido desconhecido.");
}
q("#v-aprov").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  var a = APROV.filter(function (x) { return x.id == (b.dataset.apok || b.dataset.apno); })[0]; if (!a) return;
  try {
    if (b.dataset.apok) {
      if (!confirm("Aprovar e executar agora?\n\n" + a.descricao + "\nPedido de " + a.email)) return;
      b.disabled = true; var msg = await executarAprov(a);
      var u = await sb.from("aprovacoes").update({ status: "aprovada", decidido_por: ME.email, decidido_em: new Date().toISOString() }).eq("id", a.id); if (u.error) throw u.error;
      toast(msg, 7000); await recarregar(); return carregarAprov();
    }
    var mot = prompt("Motivo da recusa (opcional, aparece para quem pediu):"); if (mot === null) return;
    var u2 = await sb.from("aprovacoes").update({ status: "recusada", decidido_por: ME.email, decidido_em: new Date().toISOString(), obs: mot.trim() || null }).eq("id", a.id); if (u2.error) throw u2.error;
    toast("Pedido recusado."); carregarAprov();
  } catch (er) { b.disabled = false; erro(er); }
});

// ===================== lixeira =====================
var TAB_LIX = { despesas: "Despesa", horarios: "Horário", cargos: "Cargo", contratos: "Rascunho de contrato", convites: "Solicitação", pre_matriculas: "Pré-matrícula" };
async function carregarLix() {
  LIX = await seg(sb.from("lixeira").select("id,em,tabela,registro_id,descricao,excluido_por").order("em", { ascending: false }));
  q("#t-lix").innerHTML = LIX.map(function (l) {
    var fim = new Date(new Date(l.em).getTime() + 30 * 86400000);
    return "<tr><td style='white-space:nowrap'>" + dh(l.em) + "</td><td><b>" + esc(TAB_LIX[l.tabela] || l.tabela) + "</b><span class='mini'>" + esc(l.descricao || "") + "</span></td><td>" + esc(l.excluido_por || "Sistema") + "</td><td>" + dmy(fim.toISOString().slice(0, 10)) + "</td>" +
      "<td style='white-space:nowrap'><button class='b1 sm' data-lxok='" + l.id + "'>Restaurar</button> <button class='b4 sm' data-lxdel='" + l.id + "'>Apagar de vez</button></td></tr>";
  }).join("") || "<tr><td colspan='5' class='vazio'>A lixeira está vazia.</td></tr>";
  badge("lix", LIX.length);
}
q("#v-lix").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  try {
    if (b.dataset.lxok) { var r = await sb.rpc("lixeira_restaurar", { p_id: b.dataset.lxok }); if (r.error) throw r.error; toast("Restaurado: " + r.data); await recarregar(); return carregarLix(); }
    if (b.dataset.lxdel) { if (!confirm("Apagar este item de vez? Não dá para desfazer.")) return; var r2 = await sb.rpc("lixeira_apagar", { p_id: b.dataset.lxdel }); if (r2.error) throw r2.error; return carregarLix(); }
    if (b.id == "lx-esv") { if (!LIX.length) return; if (!confirm("Esvaziar a lixeira? Os " + LIX.length + " item(ns) serão apagados de vez.")) return; var r3 = await sb.rpc("lixeira_apagar", { p_id: null }); if (r3.error) throw r3.error; return carregarLix(); }
  } catch (er) { erro(er); }
});

// ===================== relatório de governança =====================
q("#au-gov").onclick = async function () {
  var S = (await seg(sb.from("seguranca").select("relatorio_mensal").eq("id", 1)))[0] || {};
  var ops = "", d = new Date();
  for (var i = 0; i < 14; i++) { var m = new Date(d.getFullYear(), d.getMonth() - i, 1), v = m.getFullYear() + "-" + pad2(m.getMonth() + 1); ops += "<option value='" + v + "'" + (i == 1 ? " selected" : "") + ">" + MESES[m.getMonth()].charAt(0).toUpperCase() + MESES[m.getMonth()].slice(1) + " de " + m.getFullYear() + (i == 0 ? " (até hoje)" : "") + "</option>"; }
  abrirModal("<h3>Relatório de governança</h3><p class='sub'>Resumo do mês: acessos por usuário, alterações em contratos e pagamentos, ações sensíveis, mudanças de configuração, aprovações e situação financeira. Bom para guardar como prestação de contas.</p>" +
    "<label>Mês</label><select id='gv-mes'>" + ops + "</select>" +
    "<label class='chk' style='margin-top:12px'><input type='checkbox' id='gv-auto'" + (S.relatorio_mensal ? " checked" : "") + "> Enviar automaticamente todo dia 1 por e-mail (mês anterior)</label>" +
    "<div class='acoes'><button class='b3' data-fechar>Fechar</button><button class='b3' id='gv-mail'>Enviar por e-mail</button><button class='b1' id='gv-pdf'>Gerar PDF</button></div>", true);
  var per = function () { var v = q("#gv-mes").value.split("-"), y = +v[0], mm = +v[1], fim = new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10); if (fim > hojeISO()) fim = hojeISO(); return [v[0] + "-" + v[1] + "-01", fim]; };
  q("#gv-auto").onchange = async function () { var r = await sb.rpc("salvar_seguranca", { p: { relatorio_mensal: this.checked } }); if (r.error) return erro(r.error); toast(this.checked ? "Envio mensal ligado." : "Envio mensal desligado."); };
  q("#gv-mail").onclick = async function () { var p = per(); this.disabled = true; try { await api("relatorio_email", { ini: p[0], fim: p[1] }, "sistema"); toast("Relatório enviado por e-mail."); } catch (e) { erro(e); } this.disabled = false; };
  q("#gv-pdf").onclick = async function () {
    var p = per(); this.disabled = true;
    var r = await sb.rpc("relatorio_governanca", { p_ini: p[0], p_fim: p[1] }); this.disabled = false; if (r.error) return erro(r.error);
    var titulo = "Relatório de governança " + p[0].slice(5, 7) + "/" + p[0].slice(0, 4);
    imprimir(documentoHTML(relatorioHTML(r.data), { titulo: titulo }), titulo);
  };
};
function relatorioHTML(R) {
  var F = R.fin || {}, th = "style='text-align:left;background:#f1ecf9;padding:3pt 5pt;border:0.5pt solid #bbb;font-size:9pt'", td = "style='padding:3pt 5pt;border:0.5pt solid #ccc;font-size:9pt;vertical-align:top'";
  var tab = function (cab, ls) { return "<table style='width:100%;border-collapse:collapse;margin:3pt 0 10pt'><tr>" + cab.map(function (c) { return "<th " + th + ">" + c + "</th>"; }).join("") + "</tr>" + (ls.length ? ls.map(function (l) { return "<tr>" + l.map(function (c) { return "<td " + td + ">" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") : "<tr><td " + td + " colspan='" + cab.length + "'>Nada no período.</td></tr>") + "</table>"; };
  var h = function (t) { return "<p class='keep' style='font-weight:bold;font-size:11pt;margin:10pt 0 2pt;color:#4a2f8a'>" + t + "</p>"; };
  var OP = { insert: "Criou", update: "Alterou", delete: "Excluiu" };
  return "<p style='text-align:center;font-weight:bold;font-size:13pt;margin:0'>RELATÓRIO DE GOVERNANÇA</p><p style='text-align:center;margin:2pt 0 10pt'>Período de " + dmy(R.ini) + " a " + dmy(R.fim) + " · gerado em " + dh(R.gerado_em) + " por " + esc(ME.nome || ME.email) + "</p>" +
    h("1. Situação financeira") + tab(["Previsto no período", "Recebido", "Em atraso (acumulado)", "Despesas", "Resultado (recebido menos despesas)"], [["R$ " + brl(F.previsto), "R$ " + brl(F.recebido), "R$ " + brl(F.em_atraso), "R$ " + brl(F.despesas), "R$ " + brl((F.recebido || 0) - (F.despesas || 0))]]) +
    "<p style='font-size:9pt;margin:0 0 6pt'>Contratos assinados no período: <b>" + (F.contratos_assinados || 0) + "</b> · Rescisões assinadas: <b>" + (F.rescisoes || 0) + "</b></p>" +
    h("2. Acessos por usuário") + tab(["Usuário", "Perfil", "Acessos", "Aparelhos diferentes", "Último acesso"], (R.acessos || []).map(function (x) { return [x.usuario, NOME_PAPEL[x.papel] || x.papel, String(x.total), String(x.aparelhos), dh(x.ultimo)]; })) +
    h("3. Alterações registradas na auditoria") + tab(["Área", "Ação", "Quantidade"], (R.alteracoes || []).map(function (x) { return [AREA[x.tabela] || x.tabela, OP[x.operacao] || x.operacao, String(x.total)]; })) +
    tab(["Usuário", "Alterações feitas"], (R.por_usuario || []).map(function (x) { return [x.usuario, String(x.total)]; })) +
    h("4. Ações sensíveis e alertas de segurança") + tab(["Data e hora", "Tipo", "Ocorrência"], (R.sensiveis || []).map(function (x) { return [dh(x.em), TIPO_AL[x.tipo] || x.tipo, x.titulo]; })) +
    h("5. Aprovações de ações críticas") + tab(["Data", "Pedido", "Solicitante", "Decisão", "Decidido por"], (R.aprovacoes || []).map(function (x) { return [dh(x.em), x.descricao, x.email || "", x.status, x.decidido_por || ""]; })) +
    h("6. Mudanças de configuração") + tab(["Data e hora", "Usuário", "Área", "Ação"], (R.config || []).map(function (x) { return [dh(x.em), x.usuario, AREA[x.tabela] || ({ cargos: "Cargos", sistema_estado: "Estado do sistema", seguranca: "Política de segurança" })[x.tabela] || x.tabela, OP[x.operacao] || x.operacao]; })) +
    "<p style='font-size:8pt;color:#666;margin-top:14pt'>Documento gerado automaticamente pelo sistema de gestão do Espaço Pequeno Aprendiz a partir dos registros de auditoria, acessos e alertas. Os horários seguem o horário de Brasília.</p>";
}
Object.assign(AREA, { cargos: "Cargos", sistema_estado: "Estado do sistema", seguranca: "Política de segurança", aprovacoes: "Aprovações" });


