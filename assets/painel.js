// Painel do Espaço Pequeno Aprendiz (v2)
var CC = window.ContratoCore, PACOTES = CC.PACOTES, MESES = CC.MESES;
var f = document.getElementById("f");
var DIAS_PG = [5, 15, 30];
function q(s) { return document.querySelector(s); }
function qa(s) { return [].slice.call(document.querySelectorAll(s)); }
function v(n) { var e = f.elements[n]; return e ? String(e.value || "").trim() : ""; }
function addDias(iso, n) { if (!iso) return ""; var d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function htmlEsc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function xmlEsc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function slug(s) { return String(s || "aluno").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, ""); }
function baixar(nome, conteudo, tipo) { var b = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function erro(e) { toast(e && e.message ? e.message : String(e), 7000); }
function soma(l) { return l.reduce(function (s, p) { return s + Number(p.valor || 0); }, 0); }
function pad2(n) { return String(n).padStart(2, "0"); }
function copiar(t) { return navigator.clipboard.writeText(t).then(function () { toast("Copiado."); }, function () { prompt("Copie o texto:", t); }); }
function primeiroNome(n) { return String(n || "").trim().split(/\s+/)[0] || ""; }

var IC = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  pre: "M15 19c0-2.8-2.7-5-6-5s-6 2.2-6 5 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M19 8v6 M16 11h6",
  doc: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M9 13h6 M9 17h6",
  novo: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M12 11v6 M9 14h6",
  freq: "M4 4h16v16H4z M8 12l3 3 5-6",
  pag: "M3 6h18v12H3z M3 10h18 M7 15h3",
  fin: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  hor: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  usu: "M17 20c0-2.5-2.2-4.5-5-4.5S7 17.5 7 20 M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 M20 19c0-1.8-1-3.2-2.5-3.9 M16.5 5.3a3.2 3.2 0 0 1 0 6",
  cfg: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  din: "M12 2v20 M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  alerta: "M12 9v4 M12 17h.01 M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  pen: "M12 20h9 M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
  lista: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  ok: "M20 6 9 17l-5-5",
  desp: "M3 7h18v12H3z M3 11h18 M16 15h2 M7 3l3 4 M17 3l-3 4",
  aud: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  dec: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5 M9 15l2 2 4-4"
};
function ic(n) { return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='" + IC[n] + "'/></svg>"; }

// ===================== estado e permissões =====================
var SIS = { ativo: true }, CARGOS = [], CFGP = {}, BODY = MODELO.body, BODY_VER = MODELO.versao, ME = null, CFG = {}, VIEW = "painel", EDIT = null;
var DB = { contratos: [], ass: [], parcelas: [], horarios: [], ocup: {}, pre: [], conv: [], alunos: [] };
var NOME_PAPEL = { superadmin: "Administrador do sistema", admin: "Administrador", professor: "Professor(a)" };
var PERMS = [["contratos", "Contratos e matrículas", "Ver, criar e enviar contratos, termos aditivos e links de matrícula"],
  ["prematriculas", "Pré-matrículas", "Ver e converter as pré-matrículas recebidas pelo site"],
  ["frequencia", "Frequência", "Fazer a chamada e enviar o relatório mensal"],
  ["financeiro", "Financeiro", "Pagamentos, cobranças, notificações e relatórios financeiros"],
  ["vagas", "Horários e vagas", "Criar e alterar turmas, horários e capacidade"],
  ["comunicacao", "Comunicação e portal", "Publicar avisos e liberar o acesso dos responsáveis ao portal"]];
function pode(p) { return !!ME && (ME.full || !!(ME.permissoes || {})[p]); }

var VIEWS = [
  ["painel", "Painel", "home", null, "Visão geral"],
  ["contratos", "Contratos", "doc", "contratos", "Contratos"],
  ["novo", "Novo contrato", "novo", "contratos", "Contratos"],
  ["autop", "Link de contrato", "link", "contratos", "Contratos"],
  ["pre", "Pré-matrículas", "pre", "prematriculas", "Captação"],
  ["freq", "Frequência", "freq", "frequencia", "Pedagógico"],
  ["hor", "Horários e vagas", "hor", "*vagas", "Pedagógico"],
  ["pag", "Pagamentos", "pag", "financeiro", "Financeiro"],
  ["desp", "Despesas", "desp", "financeiro", "Financeiro"],
  ["fin", "Relatório financeiro", "fin", "financeiro", "Financeiro"],
  ["usu", "Usuários", "usu", "admin", "Sistema"],
  ["config", "Configurações", "cfg", "admin", "Sistema"],
  ["aud", "Auditoria", "aud", "admin", "Sistema"]];
var SUBT = { painel: "Resumo da escola em tempo real", pre: "Pedidos de vaga recebidos pelo link público", autop: "Envie o link para o responsável preencher e assinar o contrato", contratos: "Controle dos contratos, assinaturas e entregas",
  novo: "Preencha os dados do contrato", freq: "Chamada diária e relatório mensal (item 3.6)", hor: "Turmas, capacidade e lista de espera",
  pag: "Parcelas, baixas e lembretes", fin: "Previsto, recebido, inadimplência e previsão de caixa", usu: "Acessos e permissões", config: "Integrações e dados gerais", desp: "Saídas do caixa por categoria", aud: "Quem alterou o quê, quando e de qual aparelho" };
function podeView(x) { var p = x[3]; if (!p) return true; if (p == "super") return ME.papel == "superadmin"; if (p == "admin") return ME.full; if (p == "*vagas") return pode("vagas") || pode("contratos") || pode("frequencia"); if (p == "*portal") return pode("comunicacao") || pode("contratos"); return pode(p); }

function montarMenu() {
  var g = "", h = "";
  VIEWS.filter(podeView).forEach(function (x) {
    if (x[4] != g) { g = x[4]; h += "<div class='grupo'>" + g + "</div>"; }
    h += "<button type='button' data-view='" + x[0] + "'>" + ic(x[2]) + "<span>" + x[1] + "</span><span class='badge' id='bd-" + x[0] + "' hidden></span></button>";
  });
  q("#nav").innerHTML = h;
}
q("#nav").addEventListener("click", function (e) { var b = e.target.closest("[data-view]"); if (!b) return; if (b.dataset.view == "novo" && !EDIT) novoContrato(); mostrar(b.dataset.view); document.body.classList.remove("menu-on"); });
q("#menu").onclick = function () { document.body.classList.toggle("menu-on"); };
document.addEventListener("click", function (e) { if (document.body.classList.contains("menu-on") && !e.target.closest(".side") && !e.target.closest("#menu")) document.body.classList.remove("menu-on"); });

function badge(id, n) { var b = q("#bd-" + id); if (!b) return; b.hidden = !n; b.textContent = n; }

// ===================== carga de dados =====================
async function seg(p) { try { var r = await p; return r.error ? [] : (r.data || []); } catch (e) { return []; } }
async function recarregar() {
  var t = [];
  t.push(pode("contratos") ? seg(sb.from("contratos").select("id,codigo,tipo,pai_id,origem,aditivo,status,aluno,responsavel,responsavel_cpf,responsavel_email,responsavel_tel,responsavel2,pacote,valor_total,forma,n_parcelas,valor_parcela,dia_venc,mes_ini,data_contrato,dados,token,token_expira,documento_hash,hash_final,assinado_em,chk_anexos,chk_via,obs,asaas_ref,horario_id,created_at").order("created_at", { ascending: false })) : []);
  t.push(pode("contratos") ? seg(sb.from("assinaturas").select("contrato_id,papel,nome,assinado_em")) : []);
  t.push(pode("financeiro") ? seg(sb.from("parcelas").select("*").order("vencimento")) : []);
  t.push(seg(sb.from("horarios").select("*").order("nome")));
  t.push(seg(sb.rpc("ocupacao_horarios")));
  t.push(pode("prematriculas") ? seg(sb.from("pre_matriculas").select("*").order("created_at", { ascending: false })) : []);
  t.push(pode("contratos") ? seg(sb.from("convites").select("*").order("created_at", { ascending: false }).limit(60)) : []);
  t.push(pode("contratos") || pode("frequencia") ? seg(sb.rpc("alunos_ativos")) : []);
  t.push(pode("financeiro") ? seg(sb.from("despesas").select("*").order("data", { ascending: false })) : []);
  t.push(seg(sb.from("config_publica").select("chave,valor")));
  var r = await Promise.all(t);
  DB.contratos = r[0]; DB.ass = r[1]; DB.parcelas = r[2]; DB.horarios = r[3]; DB.ocup = {};
  r[4].forEach(function (o) { DB.ocup[o.horario_id] = Number(o.ocupadas); });
  DB.pre = r[5]; DB.conv = r[6]; DB.alunos = r[7]; DB.desp = r[8]; CFGP = {}; r[9].forEach(function (x) { CFGP[x.chave] = x.valor; }); armarInatividade();
  preencherHorarios();
  badge("pre", DB.pre.filter(function (p) { return p.status == "nova"; }).length);
  badge("contratos", Cs().filter(function (c) { return c.status == "enviado"; }).length);
  badge("autop", DB.conv.filter(function (cv) { return !cv.usado_em && new Date(cv.expira) >= new Date(); }).length);
  render();
}
function Cs() { return DB.contratos.filter(function (c) { return (c.tipo || "contrato") == "contrato"; }); }
function contrato(id) { return DB.contratos.filter(function (c) { return c.id == id; })[0]; }
function assDe(id) { return DB.ass.filter(function (a) { return a.contrato_id == id; }); }
function parcDe(id) { return DB.parcelas.filter(function (p) { return p.contrato_id == id && p.status != "cancelado"; }).sort(function (a, b) { return a.numero - b.numero; }); }
function aditivosDe(id) { return DB.contratos.filter(function (c) { return c.pai_id == id && c.tipo == "aditivo"; }); }
function rescisoesDe(id) { return DB.contratos.filter(function (c) { return c.pai_id == id && c.tipo == "rescisao"; }); }
function horario(id) { return DB.horarios.filter(function (h) { return h.id == id; })[0]; }
function nomeHor(h) { return h ? h.nome + (h.dias ? " · " + h.dias : "") + (h.hora_ini ? " · " + h.hora_ini + (h.hora_fim ? " às " + h.hora_fim : "") : "") : ""; }
function papeis(c) { var p = ["contratante1"]; if (String((c.dados || {}).c2_nome || "").trim()) p.push("contratante2"); p.push("contratada"); return p; }
function primeiraPaga(c) { var p = parcDe(c.id)[0]; return !!(p && p.status == "pago"); }
function limitePagto(c) { var base = c.assinado_em ? String(c.assinado_em).slice(0, 10) : (c.data_contrato || String(c.created_at).slice(0, 10)); return addDias(base, 5); }
function situacao(c) {
  if (c.status == "cancelado") return ["cz", "Cancelado"];
  if (c.status == "rascunho") return ["cz", "Rascunho"];
  if (c.status == "enviado") return ["ass", "Aguardando assinatura"];
  if (c.tipo == "aditivo") return ["ok", "Assinado e aplicado"];
  if (c.tipo == "rescisao") return ["cz", "Rescisão assinada"];
  if (!pode("financeiro")) return ["ok", "Assinado"];
  if (primeiraPaga(c)) return ["ok", "Assinado e válido"];
  if (hojeISO() > limitePagto(c)) return ["venc", "Assinado, 1ª parcela vencida"];
  return ["pg", "Assinado, aguardando 1ª parcela"];
}
function preencherHorarios() {
  var ops = DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { var oc = DB.ocup[h.id] || 0; return "<option value='" + h.id + "'>" + esc(nomeHor(h)) + " (" + oc + "/" + h.capacidade + ")</option>"; }).join("");
  ["#filtro-h", "#fq-h", "#fm-h"].forEach(function (s) { var el = q(s); if (!el) return; var val = el.value; el.innerHTML = "<option value=''>Todos os horários</option>" + ops + "<option value='-'>Sem horário definido</option>"; el.value = val; });
  var hf = q("#horario_id"); if (hf) { var hv = hf.value || (EDIT && EDIT.horario_id) || ""; hf.innerHTML = "<option value=''>" + (DB.horarios.length ? "A definir" : "Cadastre os horários em Horários e vagas") + "</option>" + ops; hf.value = hv; }
}

// ===================== navegação =====================
function mostrar(vw) {
  var x = VIEWS.filter(function (y) { return y[0] == vw; })[0];
  if (!x || !podeView(x)) vw = "painel", x = VIEWS[0];
  VIEW = vw;
  try { if (location.hash.slice(1) != vw) history.replaceState(null, "", "#" + vw); } catch (e0) { }
  qa(".view").forEach(function (e) { e.classList.toggle("on", e.id == "v-" + vw); });
  qa("#nav [data-view]").forEach(function (b) { b.classList.toggle("on", b.dataset.view == vw); });
  q("#titulo").textContent = vw == "novo" && EDIT ? "Contrato nº " + EDIT.codigo : x[1];
  q("#subtitulo").textContent = SUBT[vw] || "";
  var hd = "";
  if ((vw == "contratos" || vw == "painel") && pode("contratos")) hd = "<button class='b1 sm' data-ir='novo'>+ Novo contrato</button>";
  q("#hdr-dir").innerHTML = hd;
  q("#bar").style.display = vw == "novo" ? "flex" : "none";
  if (vw == "config") carregarConfig();
  if (vw == "usu") carregarUsuarios();
  if (vw == "freq") carregarChamada();
  if (vw == "aud") carregarAuditoria();
  if (window.aoMostrar) aoMostrar(vw);
  render(); window.scrollTo(0, 0);
}
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-ir]"); if (b) { if (b.dataset.ir == "novo") novoContrato(); mostrar(b.dataset.ir); }
});
function render() {
  if (!ME) return;
  if (VIEW == "painel") renderPainel();
  if (VIEW == "contratos") renderContratos();
  if (VIEW == "pag") renderPagamentos();
  if (VIEW == "fin") renderFinanceiro();
  if (VIEW == "desp") renderDespesas();
  if (VIEW == "pre") renderPre();
  if (VIEW == "autop") renderConvites();
  if (VIEW == "hor") renderHorarios();
  if (VIEW == "novo") renderAvisoEdicao();
  if (VIEW == "freq" && FTAB == "mes") carregarMes();
}

// ===================== login =====================
function tela(id) { ["box-login", "box-primeiro", "box-senha", "box-mfa", "box-esqueci"].forEach(function (b) { q("#" + b).hidden = b != id; }); q("#v-login").hidden = false; q("#app").hidden = true; }
async function iniciar() {
  try {
    var s = await sb.auth.getSession();
    if (RECUP) return tela("box-senha");
    if (s.data.session) { if (await precisaMfa()) return tela("box-mfa"); try { return entrar(await api("me")); } catch (e) { await sb.auth.signOut(); } }
    var st = await api("status");
    tela(st.temAdmin ? "box-login" : "box-primeiro");
  } catch (e) { erro(e); tela("box-login"); }
}
async function entrar(me) {
  ME = me;
  try { var st = (await sb.rpc("sistema_status")).data || {}; SIS = st; if (st.ativo === false && me.papel != "superadmin") { await sb.auth.signOut(); q("#v-login").hidden = true; q("#app").hidden = true; q("#bloq-msg").textContent = st.mensagem || "O acesso está suspenso pelo administrador do sistema."; q("#v-bloq").hidden = false; return; } } catch (e) { }
  if (me.trocar_senha) return tela("box-senha");
  q("#v-login").hidden = true; q("#app").hidden = false;
  q("#u-nome").textContent = me.nome || me.email; q("#u-papel").textContent = NOME_PAPEL[me.papel] || me.papel;
  q("#u-av").textContent = (me.nome || me.email || "?").trim().charAt(0).toUpperCase();
  montarMenu();
  try { CFG = me.full ? await api("cfg_get") : await api("cfg_publica"); window.APP_URL = CFG.app_url || location.origin; } catch (e) { }
  if (me.full) await publicarModelo();
  await carregarModelo();
  await recarregar(); mostrar(location.hash.slice(1) || "painel");
}
async function carregarModelo() {
  try { var r = await sb.from("modelos").select("versao,body").order("created_at", { ascending: false }).limit(1); if (r.data && r.data.length && typeof r.data[0].body == "string" && r.data[0].body.length > 100) { BODY = r.data[0].body; BODY_VER = r.data[0].versao; } } catch (e) { }
}
function modeloProprio() { return BODY !== MODELO.body; }
async function publicarModelo() {
  try {
    var r = await sb.from("modelos").select("versao").eq("versao", MODELO.versao).limit(1);
    if (r.data && !r.data.length) await sb.from("modelos").insert({ versao: MODELO.versao, body: MODELO.body });
  } catch (e) { }
}
q("#f-login").onsubmit = async function (e) {
  e.preventDefault();
  var r = await sb.auth.signInWithPassword({ email: q("#l-email").value.trim(), password: q("#l-senha").value });
  if (r.error) { try { sb.rpc("login_falhou", { p_email: q("#l-email").value.trim() }); } catch (e1) { } return toast("E-mail ou senha incorretos."); }
  if (await precisaMfa()) { tela("box-mfa"); setTimeout(function () { q("#m-cod").focus(); }, 100); return; }
  try { entrar(await api("me")); } catch (er) { erro(er); await sb.auth.signOut(); }
};
q("#f-primeiro").onsubmit = async function (e) {
  e.preventDefault();
  try {
    await api("bootstrap", { nome: q("#p-nome").value.trim(), email: q("#p-email").value.trim(), senha: q("#p-senha").value });
    var r = await sb.auth.signInWithPassword({ email: q("#p-email").value.trim(), password: q("#p-senha").value }); if (r.error) throw r.error;
    entrar(await api("me"));
  } catch (er) { erro(er); }
};
q("#f-senha").onsubmit = async function (e) {
  e.preventDefault();
  var a = q("#s-nova").value, b = q("#s-nova2").value;
  if (a.length < 8) return toast("A senha precisa ter pelo menos 8 caracteres.");
  if (a != b) return toast("As senhas não conferem.");
  try { var r = await sb.auth.updateUser({ password: a }); if (r.error) throw r.error; RECUP = false; try { history.replaceState(null, "", location.pathname); } catch (e3) { } if (await precisaMfa()) return tela("box-mfa"); await api("senha_ok"); toast("Senha alterada."); entrar(await api("me")); } catch (er) { erro(er); }
};
q("#sair").onclick = async function () { await sb.auth.signOut(); location.hash = ""; location.reload(); };

// ===================== painel =====================
function kpi(icone, valor, rotulo, cls, extra) { return "<div class='kpi " + (cls || "") + "'><div class='ic'>" + ic(icone) + "</div><div><b>" + valor + "</b><span>" + rotulo + "</span>" + (extra ? "<small>" + extra + "</small>" : "") + "</div></div>"; }
function liVazio(t) { return "<li class='vazio' style='display:block'>" + t + "</li>"; }
function parcAtivas() { var at = {}; Cs().forEach(function (c) { if (c.status == "assinado" || c.status == "enviado") at[c.id] = c; }); return DB.parcelas.filter(function (p) { return p.status != "cancelado" && (at[p.contrato_id] || !pode("contratos")); }); }
function renderPainel() {
  var hoje = hojeISO(), cs = Cs().filter(function (c) { return c.status != "cancelado"; }), h = "";
  var env = cs.filter(function (c) { return c.status == "enviado"; }), ass = cs.filter(function (c) { return c.status == "assinado"; });
  var alunos = DB.alunos.length || ass.length;
  var vagasT = DB.horarios.filter(function (x) { return x.ativo; }).reduce(function (s, x) { return s + x.capacidade; }, 0), ocT = 0;
  for (var k in DB.ocup) ocT += DB.ocup[k];
  h += kpi("usu", alunos, "alunos matriculados", "", vagasT ? ocT + " de " + vagasT + " vagas ocupadas" : "");
  if (pode("contratos")) h += kpi("pen", env.length, "aguardando assinatura", env.length ? "am" : "", ass.length + " contrato(s) assinado(s)");
  if (pode("prematriculas")) { var nv = DB.pre.filter(function (p) { return p.status == "nova"; }).length, es = DB.pre.filter(function (p) { return p.status == "espera"; }).length; h += kpi("pre", nv, "pré-matrículas novas", nv ? "az" : "", es + " na lista de espera"); }
  if (pode("financeiro")) {
    var ps = parcAtivas(), mes = hoje.slice(0, 7);
    var recMes = soma(ps.filter(function (p) { return p.status == "pago" && String(p.pago_em || "").slice(0, 7) == mes; }));
    var atr = ps.filter(function (p) { return p.status == "pendente" && p.vencimento < hoje; });
    var pagos = DB.parcelas.filter(function (p) { return p.status == "pago"; }), recHoje = soma(pagos.filter(function (p) { return String(p.pago_em || "") == hoje; }));
    h += kpi("din", "R$ " + brl(soma(pagos)), "em caixa (total recebido)", "ok", "R$ " + brl(recHoje) + " hoje · R$ " + brl(recMes) + " neste mês");
    h += kpi("alerta", "R$ " + brl(soma(atr)), atr.length + " parcela(s) em atraso", atr.length ? "alerta" : "");
  }
  q("#kpis").innerHTML = h;
  q("#sec-grafico").hidden = !pode("financeiro");
  if (pode("financeiro")) { var m = mensal(); q("#grafico").innerHTML = graficoSVG(m); q("#graf-tot").textContent = "Previsto R$ " + brl(m.reduce(function (s, x) { return s + x.prev; }, 0)); }
  var at = [];
  if (pode("contratos")) at.push(["novo", "Novo contrato", "data-ir='novo'"], ["link", "Link de contrato", "data-ir='autop'"]);
  if (pode("frequencia")) at.push(["freq", "Fazer a chamada", "data-ir='freq'"]);
  if (pode("financeiro")) at.push(["pag", "Parcelas em atraso", "data-ir='pag'"], ["fin", "Relatório financeiro", "data-ir='fin'"]);
  if (pode("contratos")) at.push(["lista", "Lista de responsáveis", "id='at-lista'"]);
  q("#rapidas").innerHTML = at.map(function (a) { return "<button type='button' " + a[2] + ">" + ic(a[0]) + a[1] + "</button>"; }).join("");
  q("#ocup").innerHTML = DB.horarios.filter(function (x) { return x.ativo; }).map(liOcup).join("") || liVazio(pode("vagas") ? "Cadastre as turmas em Horários e vagas." : "Nenhum horário cadastrado.");
  var cols = [];
  if (pode("financeiro")) {
    var ps2 = parcAtivas(), ate = addDias(hoje, 7);
    cols.push(["Parcelas em atraso", ps2.filter(function (p) { return p.status == "pendente" && p.vencimento < hoje; }).slice(0, 12).map(liParcela).join("") || liVazio("Nenhuma parcela em atraso.")]);
    cols.push(["Vencem nos próximos 7 dias", ps2.filter(function (p) { return p.status == "pendente" && p.vencimento >= hoje && p.vencimento <= ate; }).map(liParcela).join("") || liVazio("Nada vence nos próximos 7 dias.")]);
    if (pode("contratos")) cols.push(["1ª parcela não paga (item 2.4)", ass.filter(function (c) { return !primeiraPaga(c); }).map(function (c) {
      var lim = limitePagto(c); return "<li><span><b>" + esc(c.aluno) + "</b><span class='mini'>" + esc(c.responsavel || "") + " · prazo " + dmy(lim) + (hoje > lim ? " (vencido)" : "") + "</span></span><button class='b3 sm' data-det='" + c.id + "'>Abrir</button></li>";
    }).join("") || liVazio("Tudo em dia."), "Sem o pagamento em até 5 dias da assinatura, o contrato fica sem efeito."]);
  }
  if (pode("contratos")) cols.push(["Aguardando assinatura", env.map(function (c) {
    var falt = papeis(c).filter(function (p) { return !assDe(c.id).some(function (a) { return a.papel == p; }); }).map(function (p) { return PAPEL[p]; });
    return "<li><span><b>" + esc(c.aluno) + "</b><span class='mini'>Falta: " + esc(falt.join(", ")) + "</span></span><button class='b3 sm' data-det='" + c.id + "'>Abrir</button></li>";
  }).join("") || liVazio("Nenhum contrato aguardando assinatura.")]);
  if (pode("prematriculas")) cols.push(["Pré-matrículas novas", DB.pre.filter(function (p) { return p.status == "nova"; }).slice(0, 8).map(function (p) {
    return "<li><span><b>" + esc(p.aluno) + "</b><span class='mini'>" + esc(p.responsavel) + " · " + dmy(String(p.created_at).slice(0, 10)) + "</span></span><button class='b3 sm' data-ir='pre'>Ver</button></li>";
  }).join("") || liVazio("Nenhuma pré-matrícula nova.")]);
  q("#pendencias").innerHTML = cols.map(function (c) { return "<section><h2>" + c[0] + "</h2>" + (c[2] ? "<p class='sub'>" + c[2] + "</p>" : "") + "<ul class='lista'>" + c[1] + "</ul></section>"; }).join("");
}
document.addEventListener("click", function (e) { if (e.target.closest("#at-lista")) listaResponsaveis(); });
function liOcup(h) {
  var oc = DB.ocup[h.id] || 0, pct = h.capacidade ? Math.min(100, Math.round(oc / h.capacidade * 100)) : 0;
  return "<li style='display:block'><div style='display:flex;justify-content:space-between'><span><b>" + esc(h.nome) + "</b> <span class='mini' style='display:inline'>" + esc([h.dias, h.hora_ini && h.hora_ini + (h.hora_fim ? "–" + h.hora_fim : "")].filter(Boolean).join(" · ")) + "</span></span><span>" + oc + "/" + h.capacidade + "</span></div>" +
    "<div class='barra " + (pct >= 100 ? "cheio" : pct >= 80 ? "quase" : "") + "'><i style='width:" + pct + "%'></i></div></li>";
}
function liParcela(p) {
  var c = contrato(p.contrato_id) || {};
  return "<li><span><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + " · parcela " + p.numero + " · vence " + dmy(p.vencimento) + " · R$ " + brl(p.valor) + "</span></span>" +
    "<span><button class='b5 sm' data-lembrete='" + p.id + "'>WhatsApp</button> " + (pode("contratos") ? "<button class='b3 sm' data-det='" + p.contrato_id + "'>Abrir</button>" : "") + "</span></li>";
}
function mensal() {
  var hoje = hojeISO(), ps = parcAtivas(), m = [];
  for (var i = 0; i < 12; i++) {
    var k = "2027-" + pad2(i + 1), l = ps.filter(function (p) { return p.vencimento.slice(0, 7) == k; });
    var pago = l.filter(function (p) { return p.status == "pago"; }), pend = l.filter(function (p) { return p.status == "pendente"; });
    m.push({ k: k, nome: MESES[i], prev: soma(l), rec: soma(pago), aberto: soma(pend.filter(function (p) { return p.vencimento >= hoje; })), atraso: soma(pend.filter(function (p) { return p.vencimento < hoje; })), n: l.length });
  }
  return m;
}
function graficoSVG(m) {
  var W = 660, H = 230, L = 52, B = 26, T = 12, max = Math.max.apply(null, m.map(function (x) { return x.prev; }).concat([1]));
  var passo = Math.pow(10, Math.floor(Math.log10(max))), topo = Math.ceil(max / passo) * passo, bw = (W - L - 10) / 12, s = "";
  for (var g = 0; g <= 4; g++) { var y = T + (H - T - B) * (1 - g / 4), val = topo * g / 4; s += "<line x1='" + L + "' x2='" + (W - 6) + "' y1='" + y + "' y2='" + y + "' stroke='#eee8f5'/><text x='" + (L - 6) + "' y='" + (y + 4) + "' font-size='10' text-anchor='end' fill='#8a8199'>" + (val >= 1000 ? (val / 1000).toLocaleString("pt-BR") + " mil" : Math.round(val)) + "</text>"; }
  m.forEach(function (x, i) {
    var hh = function (n) { return (H - T - B) * n / topo; }, x0 = L + i * bw + bw * 0.18, w = bw * 0.64, base = H - B;
    s += "<rect x='" + x0 + "' y='" + (base - hh(x.prev)) + "' width='" + w + "' height='" + hh(x.prev) + "' rx='3' fill='#d9cdee'><title>" + x.nome + ": previsto R$ " + brl(x.prev) + "</title></rect>";
    if (x.rec) s += "<rect x='" + (x0 + w * 0.18) + "' y='" + (base - hh(x.rec)) + "' width='" + w * 0.64 + "' height='" + hh(x.rec) + "' rx='2' fill='#1f8a55'><title>Recebido R$ " + brl(x.rec) + "</title></rect>";
    if (x.atraso) s += "<rect x='" + (x0 + w * 0.18) + "' y='" + (base - hh(x.rec) - hh(x.atraso)) + "' width='" + w * 0.64 + "' height='" + hh(x.atraso) + "' rx='2' fill='#c0392b'><title>Em atraso R$ " + brl(x.atraso) + "</title></rect>";
    s += "<text x='" + (x0 + w / 2) + "' y='" + (H - 8) + "' font-size='10.5' text-anchor='middle' fill='#6f6680'>" + x.nome.slice(0, 3) + "</text>";
  });
  return "<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Gráfico mensal'>" + s + "</svg>";
}

// ===================== contratos =====================
function renderContratos() {
  var termo = (q("#busca").value || "").toLowerCase(), fil = q("#filtro").value, fh = q("#filtro-h").value;
  var lista = Cs().filter(function (c) {
    if (fil ? c.status != fil : c.status == "cancelado") return false;
    if (fh == "-" && c.horario_id) return false; if (fh && fh != "-" && c.horario_id != fh) return false;
    return !termo || ((c.aluno || "") + " " + (c.responsavel || "")).toLowerCase().indexOf(termo) >= 0;
  });
  if (!lista.length) { q("#t-contratos").innerHTML = "<tr><td colspan='9' class='vazio'>" + (Cs().length ? "Nenhum contrato com esse filtro." : "Nenhum contrato ainda. Clique em \"+ Novo contrato\" ou gere um link de matrícula.") + "</td></tr>"; return; }
  q("#t-contratos").innerHTML = lista.map(function (c) {
    var s = situacao(c), a = assDe(c.id), p1 = parcDe(c.id)[0], h = horario(c.horario_id), nad = aditivosDe(c.id).filter(function (x) { return x.status != "cancelado"; }).length;
    var sig = papeis(c).map(function (p) { var ok = a.some(function (x) { return x.papel == p; }); return "<span title='" + PAPEL[p] + "' style='color:" + (ok ? "#17643c" : "#aaa") + "'>" + (ok ? "&#10004;" : "&#9675;") + " " + (p == "contratada" ? "Contratada" : PAPEL[p].replace("Contratante ", "C")) + "</span>"; }).join("<br>");
    var pg = !pode("financeiro") ? "<span class='mini'>sem acesso</span>" : !p1 ? "<span class='mini'>sem cobrança</span>" : (p1.status == "pago" ? "<span class='ok-txt'>Paga</span><span class='mini'>" + dmy(p1.pago_em) + "</span>" : "Vence " + dmy(p1.vencimento) + "<span class='mini'>R$ " + brl(p1.valor) + "</span>");
    return "<tr data-id='" + c.id + "'><td><b>" + esc(c.aluno || "(sem nome)") + "</b><span class='mini'>" + esc(c.responsavel || "") + (c.responsavel_tel ? " · " + esc(c.responsavel_tel) : "") + "</span>" + (h ? "<span class='mini'>&#128339; " + esc(h.nome) + "</span>" : "") + "</td>" +
      "<td>" + esc((c.pacote || "").replace("Pequeno Aprendiz ", "")) + "<span class='mini'>" + (c.valor_total ? "R$ " + brl(c.valor_total) : "") + (c.forma == "parc" ? " · " + c.n_parcelas + "x" : c.forma == "vista" ? " · à vista" : "") + "</span>" + (nad ? "<span class='mini'>" + nad + " termo(s) aditivo(s)</span>" : "") + "</td>" +
      "<td><span class='st " + s[0] + "'>" + s[1] + "</span><span class='mini'>nº " + esc(c.codigo) + (c.origem == "link" ? " · preenchido pelo contratante" : c.origem == "prematricula" ? " · da pré-matrícula" : "") + "</span></td><td style='font-size:12px'>" + sig + "</td><td>" + pg + "</td>" +
      "<td class='c'><input type='checkbox' data-chk='chk_anexos'" + (c.chk_anexos ? " checked" : "") + "></td><td class='c'><input type='checkbox' data-chk='chk_via'" + (c.chk_via ? " checked" : "") + "></td>" +
      "<td><input class='obs' data-chk='obs' value='" + esc(c.obs || "") + "' placeholder='anotação'></td><td><button class='b1 sm' data-det='" + c.id + "'>Abrir</button></td></tr>";
  }).join("");
}
q("#busca").oninput = renderContratos; q("#filtro").onchange = renderContratos; q("#filtro-h").onchange = renderContratos;
q("#t-contratos").addEventListener("change", async function (e) {
  var k = e.target.dataset.chk, tr = e.target.closest("tr"); if (!k || !tr) return;
  var val = e.target.type == "checkbox" ? e.target.checked : e.target.value, o = {}; o[k] = val;
  var r = await sb.from("contratos").update(o).eq("id", tr.dataset.id); if (r.error) return erro(r.error);
  var c = contrato(tr.dataset.id); if (c) c[k] = val;
});

// ===================== formulário (novo / editar) =====================
(function () {
  var p = q("#pacote");
  PACOTES.forEach(function (k, i) { var o = document.createElement("option"); o.value = i; o.textContent = "Pequeno Aprendiz " + k[0] + " · " + k[1] + " · R$ " + brl(k[2]) + "/mês"; p.appendChild(o); });
  var np = q("#nparc"); for (var i = 1; i <= 12; i++) { var o = document.createElement("option"); o.value = i; o.textContent = i + (i == 1 ? " parcela" : " parcelas"); np.appendChild(o); } np.value = 12;
  var dv = q("#diavenc"); DIAS_PG.forEach(function (d) { var o2 = document.createElement("option"); o2.value = d; o2.textContent = "dia " + d + (d == 30 ? " (fevereiro: dia 28)" : ""); dv.appendChild(o2); }); dv.value = 5;
  var mi = q("#mes_ini"); MESES.forEach(function (m, i) { var o3 = document.createElement("option"); o3.value = i; o3.textContent = m; mi.appendChild(o3); });
})();
function formDados() { var o = {}; [].forEach.call(f.elements, function (e) { if (e.type == "checkbox") { if (e.id) o["#" + e.id] = e.checked; } else if (e.name) o[e.name] = e.value; }); return o; }
function carregarForm(o) { f.reset(); if (window.opcoesIndicacao && ME) opcoesIndicacao(); var em = q("#s_emerg_mesmo"); if (em) em.checked = false; q("#rl_mesmo").checked = true; q("#nparc").value = 12; q("#diavenc").value = 5;
  var dvs = q("#diavenc"); if (o.diavenc && !dvs.querySelector("option[value='" + o.diavenc + "']")) { var ox = document.createElement("option"); ox.value = o.diavenc; ox.textContent = "dia " + o.diavenc + " (valor anterior)"; dvs.appendChild(ox); } [].forEach.call(f.elements, function (e) { if (e.type == "checkbox") { if (("#" + e.id) in o) e.checked = o["#" + e.id]; } else if (e.name && (e.name in o)) e.value = o[e.name]; }); if (f._emerg) f._emerg(); resumo(); }
function calc() { return CC.calc(formDados()); }
function valores() { return CC.valores(formDados()); }
function tituloArq(aluno) { return "Contrato 2027 - " + (String(aluno || "").trim() || "aluno"); }
function nomeArq() { return tituloArq(v("al_nome")); }
function resumo() {
  var c = calc(), el = q("#resumo"), vista = v("forma") == "vista";
  qa(".pv").forEach(function (e) { e.style.display = vista ? "" : "none"; });
  qa(".pp").forEach(function (e) { e.style.display = vista ? "none" : ""; });
  qa(".rl").forEach(function (e) { e.style.display = q("#rl_mesmo").checked ? "none" : ""; });
  var sd = q("#s_saudavel").checked; qa("input.sau").forEach(function (e) { e.disabled = sd; e.placeholder = sd ? (e.name == "s_medc" ? "Nenhum" : "Nenhuma") : ""; });
  marcarObrigatorios(f, obgPainel());
  var dtp = v("desc_tipo"); qa(".dsc").forEach(function (e) { e.style.display = dtp ? "" : "none"; }); qa(".dsc-ind").forEach(function (e) { e.style.display = dtp == "indicacao" ? "" : "none"; });
  if (!c) { el.textContent = "Selecione o pacote."; return; }
  var t = "<b>Pequeno Aprendiz " + c.pk[0] + "</b>: total R$ " + brl(c.total) + " (" + CC.extenso(c.total) + ")" + (c.desc ? ", já com desconto de " + String(c.desc).replace(".", ",") + "% sobre R$ " + brl(c.base) : "") + ". ";
  if (c.forma == "vista") t += "Pagamento à vista.";
  else {
    t += c.n + "x de R$ " + brl(c.parc) + ", vencendo no dia " + c.dia + ", de " + MESES[c.mi] + " a " + (MESES[c.mf] || "?") + " de 2027.";
    if (c.mf > 11) t += " <b style='color:#b00'>Atenção: as parcelas passam de dezembro. Escolha um mês inicial mais cedo.</b>";
    if (Math.abs(c.dif) >= 0.01) t += " <b style='color:#b00'>Atenção: o total não divide igualmente em " + c.n + " parcelas (diferença de R$ " + brl(c.dif) + "). Ajuste o valor total ou o nº de parcelas.</b>";
  }
  var ass = v("dt_ass"), lim = ass ? addDias(ass, 5) : "", prim = c.forma == "vista" ? v("dt_vista") : ("2027-" + pad2(c.mi + 1) + "-" + pad2(Math.min(c.dia, new Date(2027, c.mi + 1, 0).getDate())));
  if (lim && prim && prim > lim) t += " <b style='color:#b00'>Atenção: pelo item 2.4, a 1ª parcela precisa ser paga em até 5 dias da assinatura (até " + dmy(lim) + "), mas o 1º vencimento está em " + dmy(prim) + ". Ajuste o vencimento ou a data da assinatura.</b>";
  var h = horario(v("horario_id"));
  if (h) { var oc = DB.ocup[h.id] || 0, meu = EDIT && EDIT.horario_id == h.id; if (!meu && oc >= h.capacidade) t += " <b style='color:#b00'>Atenção: o horário " + esc(h.nome) + " está lotado (" + oc + "/" + h.capacidade + ").</b>"; }
  el.innerHTML = t;
}
f.addEventListener("input", resumo);
f.addEventListener("change", function (e) {
  if (e.target.id == "pacote") { var c = PACOTES[+e.target.value]; if (c) q("#vtotal").value = brl(c[3]); }
  if (e.target.id == "desc_tipo") { var dt = e.target.value; q("#desc_pct").value = dt == "irmao" ? (CFGP.desc_irmao || "10") : dt == "indicacao" ? (CFGP.desc_indicacao || "5") : dt ? q("#desc_pct").value : ""; if (dt == "indicacao") opcoesIndicacao(); }
  resumo(); });
function obgPainel() { return listaObrigatorios(f, { horario: DB.horarios.some(function (h) { return h.ativo; }), data: true }); }
function checarCompleto() {
  var falta = conferirObrigatorios(f, obgPainel());
  if (falta.length) { toast("Preencha os campos obrigatórios: " + falta.slice(0, 6).join(", ") + (falta.length > 6 ? " e mais " + (falta.length - 6) : "") + ".", 7000); return false; }
  if (v("c2_nome") && !CC.cpfValido(v("c2_cpf"))) { toast("O CPF do Contratante 2 não é válido."); return false; }
  return true;
}
function checar() {
  var c = calc(), falta = [];
  if (!v("c1_nome")) falta.push("nome do Contratante 1"); if (!v("al_nome")) falta.push("nome do aluno"); if (!c) falta.push("pacote");
  if (c && c.forma != "vista" && c.mf > 11) { toast("As parcelas passam de dezembro: ajuste o mês da 1ª parcela."); return false; }
  if (c && c.forma != "vista" && Math.abs(c.dif) >= 0.01) { toast("O valor total não divide igualmente nas parcelas: ajuste o total ou o nº de parcelas."); return false; }
  if (v("c1_cpf") && !CC.cpfValido(v("c1_cpf"))) { toast("O CPF do Contratante 1 não é válido."); return false; }
  if (!v("c1_nome") && !v("al_nome")) { toast("Informe pelo menos o nome do responsável ou do aluno para salvar."); return false; }
  return true;
}
function novoContrato() { EDIT = null; carregarForm({}); q("#dt_ass").value = hojeISO(); f.elements["c1_cep"].value = "56670-000"; f.elements["c1_cid"].value = "Betânia/PE"; f.elements["c1_nac"].value = "brasileira"; preencherHorarios(); resumo(); }
function editar(id) { var c = contrato(id); EDIT = c; carregarForm(c.dados || {}); f.elements["horario_id"].value = c.horario_id || ""; mostrar("novo"); }
function renderAvisoEdicao() {
  var a = q("#aviso-edicao");
  if (!EDIT) { a.style.display = "none"; ["bs", "be"].forEach(function (i) { q("#" + i).disabled = false; }); return; }
  var bloqueado = EDIT.status != "rascunho";
  a.style.display = "block"; a.innerHTML = (EDIT.origem == "link" && !bloqueado ? "<b>Contrato preenchido pelo contratante.</b> Você pode corrigir os dados como administrador. Cada alteração fica registrada na auditoria, com usuário, data e aparelho. Depois de salvar, envie para assinatura de novo. " : "") + (bloqueado ? "<b>Contrato nº " + esc(EDIT.codigo) + " (" + situacao(EDIT)[1] + ")</b>: depois de enviado, o texto fica travado. Para alterar, abra o contrato e use \"Voltar para rascunho\" (só antes de todas as assinaturas). Para trocar de pacote após a assinatura, use o termo aditivo."
    : "Editando o rascunho nº <b>" + esc(EDIT.codigo) + "</b>.");
  ["bs", "be"].forEach(function (i) { q("#" + i).disabled = bloqueado; });
}
async function salvarContrato(completo) {
  if (!checar()) return null;
  if (completo && !checarCompleto()) return null;
  if (EDIT && EDIT.dados && EDIT.dados["#texto_manual"] && !confirm("Este contrato tem o texto editado à mão. Salvar o formulário gera o texto de novo a partir do modelo e descarta essa edição. Continuar?")) return null;
  var c = calc(), doc = CC.renderizar(BODY, formDados());
  var rec = { aluno: v("al_nome"), responsavel: v("c1_nome"), responsavel_cpf: v("c1_cpf"), responsavel_email: v("c1_email"), responsavel_tel: v("c1_tel"),
    responsavel2: v("c2_nome") || null, responsavel2_cpf: v("c2_cpf") || null, responsavel2_email: v("c2_email") || null,
    pacote: c ? "Pequeno Aprendiz " + c.pk[0] : null, valor_total: c ? c.total : null, forma: c ? c.forma : null, n_parcelas: c ? c.n : null, valor_parcela: c ? c.parc : null,
    dia_venc: +v("diavenc") || null, mes_ini: +v("mes_ini"), data_contrato: v("dt_ass") || null, horario_id: v("horario_id") || null, dados: formDados(), documento: doc };
  var r = EDIT ? await sb.from("contratos").update(rec).eq("id", EDIT.id).select().single() : await sb.from("contratos").insert(rec).select().single();
  if (r.error) { erro(r.error); return null; }
  EDIT = r.data; await recarregar(); renderAvisoEdicao(); q("#titulo").textContent = "Contrato nº " + EDIT.codigo; return r.data;
}
q("#bs").onclick = async function () { var c = await salvarContrato(); if (c) toast("Rascunho salvo (nº " + c.codigo + ")."); };
q("#be").onclick = async function () {
  if (!checarCompleto()) return;
  var c = await salvarContrato(true); if (!c) return;
  try { await api("enviar", { id: c.id }); await recarregar(); EDIT = contrato(c.id); abrirDetalhe(c.id); toast("Contrato pronto para assinatura. Envie o link ao responsável."); } catch (e) { erro(e); }
};
q("#bpres").onclick = async function () {
  if (!ME.full) return toast("Somente administradores registram assinatura presencial.");
  if (!checarCompleto()) return;
  var c = await salvarContrato(true); if (!c) return;
  formPresencial(c.id);
};
q("#bw").onclick = function () { if (checar()) gerarWord(valores(), nomeArq()); };
q("#bp").onclick = function () { if (!checar()) return; imprimir(documentoHTML(CC.renderizar(BODY, formDados()), { titulo: nomeArq() }), nomeArq()); toast("Na janela de impressão, escolha \"Salvar como PDF\"."); };
q("#bn-limpar").onclick = function () { if (confirm("Limpar o formulário e começar um contrato novo?")) { novoContrato(); renderAvisoEdicao(); q("#titulo").textContent = "Novo contrato"; } };
function wordHTML(html, nome) {
  var doc = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>" + esc(nome) + "</title><style>@page{size:8.5in 11in;margin:0.6in 0.6in 0.6in 0.6in}body{font-family:Arial;font-size:12pt}" + DOC_CSS + "</style></head><body><p style='text-align:center'><img src='" + MODELO.logo + "' width='64'></p>" + html + "</body></html>";
  baixar(nome + ".doc", new Blob(["\ufeff" + doc], { type: "application/msword" })); toast("Arquivo Word gerado.");
}
function gerarWord(V, nome, html) {
  if (html || modeloProprio()) return wordHTML(html || CC.fill(BODY, V, htmlEsc), nome);
  JSZip.loadAsync(MODELO.docx, { base64: true, createFolders: false }).then(function (z) {
    return z.file("word/document.xml").async("string").then(function (x) {
      z.file("word/document.xml", CC.fill(x, V, xmlEsc), { createFolders: false });
      return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    });
  }).then(function (b) { baixar(nome + ".docx", b); toast("Arquivo Word gerado."); }).catch(erro);
}

// ===================== modal e detalhe =====================
function abrirModal(html, estreito) { var b = q("#modal-box"); b.className = "box" + (estreito ? " estreito" : ""); b.innerHTML = html; b.dataset.id = ""; q("#modal").classList.add("on"); }
function fecharModal() { q("#modal").classList.remove("on"); }
q("#modal").addEventListener("click", function (e) { if (e.target.id == "modal" || e.target.closest("[data-fechar]")) fecharModal(); });
document.addEventListener("keydown", function (e) { if (e.key == "Escape") fecharModal(); });
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-det]"); if (b) abrirDetalhe(b.dataset.det);
  var l = e.target.closest("[data-lembrete]"); if (l) lembrete(l.dataset.lembrete);
});
function linkAssinatura(c) { return appUrl() + "/assinar?t=" + c.token; }
function tituloDoc(c) { return c.tipo == "aditivo" ? "termo aditivo" : c.tipo == "rescisao" ? "termo de rescisão" : "contrato"; }

async function abrirDetalhe(id) {
  var c = contrato(id); if (!c) return;
  var adit = c.tipo == "aditivo" || c.tipo == "rescisao", pai = adit ? contrato(c.pai_id) : null;
  var s = situacao(c), a = assDe(id), ps = adit ? [] : parcDe(id), d = c.dados || {}, hoje = hojeISO();
  var ev = (await sb.from("eventos").select("tipo,detalhe,ip,created_at").eq("contrato_id", id).order("created_at", { ascending: false }).limit(40)).data || [];
  var audc = ME.full ? ((await sb.from("auditoria").select("em,email,tabela,operacao,mudancas").eq("registro_id", id).order("em", { ascending: false }).limit(40)).data || []) : [];
  var com = (pode("financeiro") || pode("frequencia")) ? ((await sb.from("comunicados").select("id,tipo,titulo,referencia,token,enviado_em,canal,aberto_em,created_at,resumo").eq("contrato_id", id).order("created_at", { ascending: false })).data || []) : [];
  var atrasadas = ps.filter(function (p) { return p.status == "pendente" && p.vencimento < hoje; });
  var A = [];
  if (c.status == "rascunho") A.push("<button class='b1 sm' data-a='editar'>Editar dados</button>", "<button class='b2 sm' data-a='enviar'>Enviar para assinatura</button>");
  if (c.status == "rascunho" && ME.full) A.push("<button class='b6 sm' data-a='texto'>Editar texto do " + tituloDoc(c) + "</button>");
  if (c.status == "enviado" && ME.full && !adit) A.push("<button class='b6 sm' data-a='editar-env'>Editar contrato</button>");
  if ((c.status == "rascunho" || c.status == "enviado") && ME.full) A.push("<button class='b1 sm' data-a='presencial'>Registrar assinatura presencial</button>");
  if (c.status != "rascunho" && !adit) A.push("<button class='b3 sm' data-a='verdados'>Ver dados</button>");
  if (c.status == "enviado") A.push("<button class='b5 sm' data-a='wa'>Enviar link pelo WhatsApp</button>", "<button class='b3 sm' data-a='copiar'>Copiar link</button>", "<button class='b3 sm' data-a='codigo'>Código do responsável</button>");
  if (c.status == "enviado" && ME.full && !a.some(function (x) { return x.papel == "contratada"; })) A.push("<button class='b1 sm' data-a='contratada'>Assinar como contratada</button>");
  if (c.status == "assinado") A.push("<button class='b5 sm' data-a='copia-wa'>Enviar cópia pelo WhatsApp</button>", "<button class='b3 sm' data-a='copia-email'>Enviar cópia por e-mail</button>");
  var p1 = ps[0];
  if (!adit && pode("financeiro") && p1 && p1.status != "pago" && p1.link_pagamento && c.status != "cancelado") A.push("<button class='b2 sm' data-a='p1-wa'>Enviar link da 1ª parcela</button>");
  if (!adit && pode("financeiro") && (c.status == "assinado" || c.status == "enviado") && (!p1 || p1.status != "pago")) A.push("<button class='b2 sm' data-a='p1-pago'>Registrar pagamento da 1ª parcela</button>");
  if (!adit && CFGP.pix_chave && (c.status == "assinado" || c.status == "enviado") && (!p1 || p1.status != "pago")) A.push("<button class='b2 sm' data-a='p1-pix'>Enviar PIX da 1ª parcela (WhatsApp)</button>");
  if (!adit) A.push("<button class='b3 sm' data-a='word'>Word</button>");
  A.push(c.status == "rascunho" ? "<button class='b3 sm' data-a='pdf'>PDF</button>" : "<button class='b3 sm' data-a='pdfass'>PDF " + (c.status == "assinado" ? "assinado" : "com assinaturas até agora") + "</button>");
  if (!adit && c.status == "assinado" && c.forma == "parc") A.push("<button class='b1 sm' data-a='aditivo'>Termo aditivo (troca de pacote)</button>");
  if (!adit && c.status != "rascunho") A.push("<button class='b6 sm' data-a='declaracao'>Emitir declaração</button>");
  if (!adit && ME.full && c.status == "assinado" && !rescisoesDe(id).some(function (x) { return x.status != "cancelado"; })) A.push("<button class='b4 sm' data-a='rescisao'>Termo de rescisão</button>");
  if (!adit && pode("financeiro") && DB.parcelas.some(function (p) { return p.contrato_id == id && p.obs == "cancelada_rescisao" && p.asaas_payment_id; })) A.push("<button class='b4 sm' data-a='asaas-canc'>Cancelar no Asaas as cobranças da rescisão</button>");
  if (!adit && pode("financeiro") && atrasadas.length) A.push("<button class='b4 sm' data-a='notificar'>Notificar inadimplência</button>");
  if (c.status == "enviado") A.push("<button class='b3 sm' data-a='rascunho'>" + (adit ? "Cancelar termo" : "Voltar para rascunho") + "</button>");
  if (c.status != "cancelado" && !adit) A.push("<button class='b4 sm' data-a='cancelar'>" + (c.status == "assinado" ? "Cancelar sem termo" : "Cancelar contrato") + "</button>");
  if (c.status == "rascunho") A.push("<button class='b4 sm' data-a='excluir'>Excluir</button>");
  var sig = papeis(c).map(function (p) {
    var x = a.filter(function (y) { return y.papel == p; })[0], nome = p == "contratante1" ? d.c1_nome : p == "contratante2" ? d.c2_nome : (CFG.contratada_nome || "Contratada");
    return "<li><span><b>" + PAPEL[p] + "</b> · " + esc(nome || "") + "</span>" + (x ? "<span class='ok-txt'>Assinou em " + esc(dataHora(x.assinado_em)) + "</span>" : "<span class='mini'>pendente</span>") + "</li>";
  }).join("");
  var cob = "";
  if (!adit && pode("financeiro")) {
    cob = ps.length ? "<div class='tw' style='box-shadow:none'><table class='ctl'><tr><th>Nº</th><th>Vencimento</th><th class='r'>Valor</th><th>Situação</th><th></th></tr>" + ps.map(function (p) {
      var atr = p.status == "pendente" && p.vencimento < hoje;
      return "<tr><td>" + p.numero + "</td><td>" + dmy(p.vencimento) + "</td><td class='r'>R$ " + brl(p.valor) + "</td><td>" + (p.status == "pago" ? "<span class='ok-txt'>Pago " + dmy(p.pago_em) + "</span>" : atr ? "<span class='erro-txt'>Em atraso</span>" : "Pendente") + (p.asaas_payment_id ? "<span class='mini'>Asaas</span>" : "<span class='mini'>manual</span>") + "</td>" +
        "<td>" + (p.link_pagamento ? "<a href='" + esc(p.link_pagamento) + "' target='_blank'>boleto/PIX</a> " : "") + (p.status != "pago" ? "<button class='b2 sm' data-pago='" + p.id + "'>Marcar pago</button> <button class='b5 sm' data-lembrete='" + p.id + "'>WhatsApp</button>" : "<button class='b3 sm' data-despagar='" + p.id + "'>Desfazer</button>") + "</td></tr>";
    }).join("") + "</table></div>" : "<p class='sub'>Nenhuma cobrança gerada." + (CFG.asaas_key_ok ? " As cobranças do Asaas são criadas sozinhas quando o Contratante 1 assina." : "") + "</p>";
    var cobA = c.status == "rascunho" || c.status == "cancelado" ? "" : (ps.some(function (p) { return p.asaas_payment_id; }) ? "<button class='b3 sm' data-a='sync'>Atualizar do Asaas</button>" :
      "<button class='b1 sm' data-a='asaas'>Gerar cobranças no Asaas</button> " + (ps.length ? "" : "<button class='b3 sm' data-a='manual'>Controle manual (gerar parcelas)</button>"));
    cob = "<h4>Cobrança</h4><div class='acoes'>" + cobA + "</div>" + cob;
  }
  var hsel = !adit && c.status != "cancelado" ? "<div style='max-width:360px;margin:6px 0'><label>Horário da turma</label><select id='det-h'><option value=''>A definir</option>" +
    DB.horarios.filter(function (h) { return h.ativo || h.id == c.horario_id; }).map(function (h) { return "<option value='" + h.id + "'" + (h.id == c.horario_id ? " selected" : "") + ">" + esc(nomeHor(h)) + " (" + (DB.ocup[h.id] || 0) + "/" + h.capacidade + ")</option>"; }).join("") + "</select></div>" : "";
  var ads = adit ? "" : aditivosDe(id).concat(rescisoesDe(id));
  var adsH = ads && ads.length ? "<h4>Termos vinculados</h4><ul class='lista'>" + ads.map(function (x) { var s2 = situacao(x); if (x.tipo == "rescisao") return "<li><span><b>Termo de rescisão</b><span class='mini'>nº " + esc(x.codigo) + " · protocolo " + dmy((x.aditivo || {}).protocolo) + " · saldo R$ " + brl((x.aditivo || {}).saldo) + "</span></span><span><span class='st " + (x.status == "assinado" ? "cz" : s2[0]) + "'>" + (x.status == "assinado" ? "Assinado" : s2[1]) + "</span> <button class='b3 sm' data-det='" + x.id + "'>Abrir</button></span></li>"; return "<li><span><b>" + esc((x.aditivo || {}).pacote_anterior || "") + " &#8594; " + esc((x.aditivo || {}).novo_pacote || x.pacote) + "</b><span class='mini'>nº " + esc(x.codigo) + " · a partir de " + esc(MESES[(x.aditivo || {}).mes_inicio] || "") + " · R$ " + brl((x.aditivo || {}).novo_valor_parcela) + "/parcela</span></span><span><span class='st " + s2[0] + "'>" + s2[1] + "</span> <button class='b3 sm' data-det='" + x.id + "'>Abrir</button></span></li>"; }).join("") + "</ul>" : "";
  var comH = com.length ? "<h4>Comunicados</h4><ul class='lista'>" + com.map(function (m) {
    return "<li><span><b>" + esc(m.titulo) + "</b><span class='mini'>" + dataHora(m.created_at).replace(" (horário de Brasília)", "") + (m.enviado_em ? " · enviado por " + (m.canal == "email" ? "e-mail" : "WhatsApp") : " · não enviado") + (m.aberto_em ? " · <b style='color:#17643c'>aberto pelo responsável em " + dataHora(m.aberto_em).replace(" (horário de Brasília)", "") + "</b>" : "") + "</span></span>" +
      "<span><a class='b3 sm' style='padding:6px 10px;font-size:12.5px' href='" + esc(appUrl() + "/doc?t=" + m.token) + "' target='_blank'>Ver</a> <button class='b5 sm' data-com-wa='" + m.id + "'>WhatsApp</button> <button class='b3 sm' data-com-mail='" + m.id + "'>E-mail</button></span></li>";
  }).join("") + "</ul>" : "";
  var cab = adit ? (c.tipo == "rescisao" ? "Termo de rescisão nº " : "Termo aditivo nº ") + esc(c.codigo) + " do contrato nº " + esc(pai ? pai.codigo : "") : "Contrato nº " + esc(c.codigo) + " · " + esc(c.pacote || "") + (c.valor_total ? " · R$ " + brl(c.valor_total) : "");
  abrirModal("<div style='display:flex;justify-content:space-between;gap:10px;align-items:flex-start'><div><h3>" + esc(c.aluno || "(sem nome)") + "</h3><span class='st " + s[0] + "'>" + s[1] + "</span> <span class='mini' style='display:inline'>" + cab + "</span></div><button class='b3 sm' data-fechar>Fechar</button></div>" +
    (adit && pai ? "<p class='sub' style='margin-top:8px'><a href='#' data-det='" + pai.id + "'>Abrir o contrato principal</a></p>" : "") +
    acoesDetalhe(A, c) +
    (c.status == "enviado" ? "<p class='sub'>Link de assinatura (válido até " + dmy(String(c.token_expira).slice(0, 10)) + "):</p><div class='code'>" + esc(linkAssinatura(c)) + "</div>" : "") +
    "<div id='det-extra'></div>" + hsel +
    "<h4>Assinaturas</h4><ul class='lista'>" + sig + "</ul>" +
    (c.status == "assinado" ? "<p class='sub' style='margin-top:8px'>Verificação: <a href='" + esc(urlVerificar(c.codigo)) + "' target='_blank'>" + esc(urlVerificar(c.codigo)) + "</a></p><div class='code'>Hash do conjunto assinado: " + esc(c.hash_final) + "</div>" : "") +
    adsH + cob + comH +
    (audc.length ? "<details><summary>Alterações registradas na auditoria (" + audc.length + ")</summary><ul class='lista'>" + audc.map(function (x) { return "<li style='display:block'><span class='mini' style='display:inline'>" + esc(dataHora(x.em).replace(" (horário de Brasília)", "")) + " · " + esc(x.email || "Sistema") + " · " + esc((AREA[x.tabela] || x.tabela) + ": " + (ACAO[x.operacao] || x.operacao)) + "</span><div style='font-size:12.5px;margin-top:3px'>" + mudancasHTML(x.mudancas, 12) + "</div></li>"; }).join("") + "</ul></details>" : "") +
    "<details><summary>Histórico</summary><ul class='lista'>" + ev.map(function (e) { return "<li><span>" + esc(rotuloEvento(e)) + "</span><span class='mini'>" + esc(dataHora(e.created_at)) + (e.ip ? " · IP " + esc(e.ip) : "") + "</span></li>"; }).join("") + "</ul></details>");
  q("#modal-box").dataset.id = id;
  var hs = q("#det-h"); if (hs) hs.onchange = async function () { var r = await sb.from("contratos").update({ horario_id: hs.value || null }).eq("id", id); if (r.error) return erro(r.error); toast("Horário atualizado."); recarregar(); };
}
function rotuloEvento(e) {
  var d = e.detalhe || {}, m = { enviado: "Enviado para assinatura", assinatura: "Assinatura: " + (PAPEL[d.papel] || d.papel || "") + (d.nome ? " (" + d.nome + ")" : ""),
    contrato_assinado: "Documento assinado por todas as partes", codigo_enviado: "Código enviado a " + (PAPEL[d.papel] || "") + " por " + (d.canal == "email" ? "e-mail" : "escola (painel)"),
    cpf_incorreto: "Tentativa com CPF incorreto (" + (PAPEL[d.papel] || "") + ")", voltou_rascunho: "Voltou para rascunho", cobrancas_asaas: "Cobranças geradas no Asaas (" + (d.quantidade || "") + ")" + (d.por && d.por.indexOf("@") < 0 ? ", " + d.por : ""),
    webhook_asaas: "Asaas: parcela " + (d.parcela || "") + " " + (d.status || ""), erro_email: "Falha ao enviar e-mail", erro_asaas: "Falha no Asaas: " + (d.msg || ""), copia_email: "Cópia enviada por e-mail",
    preenchido_pelo_cliente: "Preenchido pelo responsável no link de matrícula", criado_da_prematricula: "Criado a partir da pré-matrícula", aditivo_criado: "Termo aditivo criado (" + (d.para || "") + ")",
    aditivo_aplicado: "Termo aditivo aplicado: " + (d.pacote || "") + " (" + (d.parcelas || 0) + " parcela(s) recalculada(s))", notificacao_criada: "Notificação de débito gerada (R$ " + brl(d.total) + ")",
    comunicado_enviado: (d.tipo == "notificacao" ? "Notificação" : "Relatório de frequência") + " enviado(a) por " + (d.canal == "email" ? "e-mail" : "WhatsApp"),
    comunicado_aberto: "Responsável abriu: " + (d.titulo || ""), rescisao_criada: "Termo de rescisão gerado (saldo R$ " + brl(d.saldo) + ")", rescisao_aplicada: "Rescisão aplicada: contrato encerrado, parcelas futuras canceladas" + (d.saldo > 0 ? ", saldo de R$ " + brl(d.saldo) + " lançado" : d.saldo < 0 ? ", restituição de R$ " + brl(-d.saldo) + " lançada em despesas" : ""), asaas_cancelado: (d.quantidade || 0) + " cobrança(s) removida(s) do Asaas", declaracao_emitida: "Declaração emitida: " + (d.titulo || ""), pagamento_registrado: "Pagamento da parcela " + (d.parcela || "") + " registrado: R$ " + brl(d.valor) + " (" + (d.forma || "") + ")" + (d.asaas ? ", baixado no Asaas" : ""), pagamento_desfeito: "Pagamento da parcela " + (d.parcela || "") + " desfeito", parcelas_criadas: (d.quantidade || "") + " parcela(s) criadas para controle", assinatura_presencial: "Assinatura presencial registrada (" + (d.papeis || []).map(function (p) { return PAPEL[p]; }).join(", ") + ") por " + (d.por || "") };
  return m[e.tipo] || e.tipo;
}

var GRUPOS_ACAO = [["Assinatura", ["wa", "copiar", "codigo", "contratada", "presencial", "editar-env", "rascunho", "enviar"]],
  ["Documentos", ["pdf", "pdfass", "word", "verdados", "texto", "declaracao", "copia-wa", "copia-email"]],
  ["Financeiro", ["p1-pago", "p1-pix", "p1-wa", "asaas", "sync", "manual", "notificar", "asaas-canc"]],
  ["Mais opções", ["editar", "aditivo", "rescisao", "cancelar", "excluir"]]];
function acoesDetalhe(A, c) {
  var it = A.map(function (h) { var m = h.match(/data-a='([^']+)'[^>]*>([\s\S]*?)<\/button>/); return m ? { a: m[1], t: m[2], perigo: /class='b4/.test(h) } : null; }).filter(Boolean);
  var prim = c.status == "rascunho" ? ["editar", "enviar"] : c.status == "enviado" ? ["wa", "presencial"] : ["p1-pago", "copia-wa", "declaracao"];
  var top = prim.filter(function (a) { return it.some(function (x) { return x.a == a; }); }).slice(0, 2);
  var h = "<div class='acoes-det'>" + top.map(function (a, i) { var x = it.filter(function (y) { return y.a == a; })[0]; return "<button class='" + (i ? "b6" : "b1") + " sm' data-a='" + a + "'>" + ({ wa: "Enviar link (WhatsApp)", presencial: "Assinatura presencial", "copia-wa": "Enviar cópia (WhatsApp)", "p1-pago": "Registrar 1ª parcela" }[a] || x.t) + "</button>"; }).join("");
  GRUPOS_ACAO.forEach(function (g) {
    var l = it.filter(function (x) { return g[1].indexOf(x.a) >= 0 && top.indexOf(x.a) < 0; });
    if (!l.length) return;
    h += "<details class='menu-acao'><summary>" + g[0] + "</summary><div class='menu'>" + l.map(function (x) { return "<button class='mi" + (x.perigo ? " perigo" : "") + "' data-a='" + x.a + "'>" + x.t + "</button>"; }).join("") + "</div></details>";
  });
  return h + "</div>";
}
document.addEventListener("click", function (e) {
  var dentro = e.target.closest(".menu-acao");
  qa(".menu-acao[open]").forEach(function (d) { if (d !== dentro || e.target.closest(".menu button")) d.open = false; });
});
q("#modal-box").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return; var id = q("#modal-box").dataset.id, c = contrato(id);
  try {
    if (b.dataset.pago) return marcarPago(b.dataset.pago);
    if (b.dataset.despagar) { if (!confirm("Desfazer este pagamento? A parcela volta a ficar pendente" + (CFG.asaas_key_ok ? " (também no Asaas, se foi baixa manual)" : "") + "." + (ME.papel != "superadmin" ? " O pedido vai para aprovação do administrador do sistema." : ""))) return; var rd = await api("parcela_desfazer", { id: b.dataset.despagar }, "caixa"); if (rd.pendente) toast(rd.msg, 7000); await recarregar(); return abrirDetalhe(id); }
    if (b.dataset.comWa) return enviarComunicado(b.dataset.comWa, "whatsapp", c);
    if (b.dataset.comMail) return enviarComunicado(b.dataset.comMail, "email", c);
    var a = b.dataset.a; if (!a || !c) return;
    var d = c.dados || {};
    if (a == "editar") { fecharModal(); return editar(id); }
    if (a == "verdados") { fecharModal(); EDIT = c; carregarForm(d); f.elements["horario_id"].value = c.horario_id || ""; return mostrar("novo"); }
    if (a == "texto") return editorTexto({ titulo: "Texto do " + tituloDoc(c) + " nº " + c.codigo, html: c.documento || "", salvar: async function (h) { var r = await sb.from("contratos").update({ documento: h, dados: Object.assign({}, d, { "#texto_manual": true }) }).eq("id", id); if (r.error) throw r.error; await recarregar(); abrirDetalhe(id); toast("Texto do contrato salvo."); } });
    if (a == "editar-env") {
      var jaAss = assDe(id).filter(function (x) { return x.papel != "contratada"; }).length;
      if (!confirm((c.origem == "link" ? "Este contrato foi preenchido pelo contratante. " : "") + (jaAss ? "O contratante já assinou: ao editar, essa assinatura é anulada e o contrato precisa ser assinado de novo. " : "") + "O contrato volta para rascunho, o link atual deixa de funcionar e todas as alterações ficam registradas na auditoria. Continuar?")) return;
      await api("voltar_rascunho", { id: id }); await recarregar(); fecharModal(); return editar(id);
    }
    if (a == "presencial") { if (c.status == "rascunho" && !(d.c1_cpf && d.al_nome && d.pacote !== "")) { fecharModal(); editar(id); return toast("Complete os dados obrigatórios antes de registrar a assinatura."); } return formPresencial(id); }
    if (a == "enviar") { if (!confirm("Enviar para assinatura? Depois disso o texto fica travado.")) return; await api("enviar", { id: id }); await recarregar(); return abrirDetalhe(id); }
    if (a == "wa" || a == "copiar") {
      var url = linkAssinatura(c);
      var texto = "Olá, " + primeiroNome(d.c1_nome) + "! Segue o link para assinar o " + tituloDoc(c) + " do(a) aluno(a) " + (c.aluno || "") + " com o Espaço Pequeno Aprendiz: " + url + " . Para assinar, você vai confirmar seu CPF, receber um código e desenhar sua assinatura na tela.";
      if (a == "copiar") return copiar(url);
      wa(d.c1_tel, texto); if (d.c2_nome && d.c2_tel && confirm("Enviar também para o Contratante 2 (" + d.c2_nome + ")?")) wa(d.c2_tel, texto.replace(primeiroNome(d.c1_nome), primeiroNome(d.c2_nome))); return;
    }
    if (a == "copia-wa") {
      var t2 = "Olá, " + primeiroNome(d.c1_nome) + "! O " + tituloDoc(c) + " do(a) aluno(a) " + (c.aluno || "") + " foi assinado por todas as partes. Sua via, com o manifesto das assinaturas, fica neste link (toque em \"Baixar minha cópia\"): " + linkAssinatura(c) + " . Para conferir a autenticidade: " + urlVerificar(c.codigo) + " . Espaço Pequeno Aprendiz";
      return wa(d.c1_tel, t2);
    }
    if (a == "copia-email") { b.disabled = true; var r6 = await api("enviar_copia", { id: id }); b.disabled = false; return toast("Cópia enviada para " + r6.enviados + " e-mail(s)."); }
    if (a == "p1-pago") return pagarPrimeira(id);
    if (a == "p1-pix") {
      var pp = parcDe(id)[0], vv = Number(pp ? pp.valor : (c.forma == "vista" ? c.valor_total : c.valor_parcela));
      var cod = pixPayload({ chave: CFGP.pix_chave, nome: CFGP.pix_nome, cidade: CFGP.pix_cidade, valor: vv, txid: c.codigo + "P1" });
      return wa(d.c1_tel, "Olá, " + primeiroNome(d.c1_nome) + "! Segue o PIX da " + (c.forma == "vista" ? "matrícula (valor à vista)" : "1ª parcela") + " do contrato do(a) " + (c.aluno || "") + ", no valor de R$ " + brl(vv) + ". No app do seu banco, escolha Pix copia e cola e cole o código abaixo:\n\n" + cod + "\n\nDepois, envie o comprovante por aqui. Espaço Pequeno Aprendiz");
    }
    if (a == "p1-wa") {
      var p = parcDe(id)[0];
      return wa(d.c1_tel, "Olá, " + primeiroNome(d.c1_nome) + "! Segue o link para pagamento da 1ª parcela do pacote do(a) " + (c.aluno || "") + " (R$ " + brl(p.valor) + ", vencimento " + dmy(p.vencimento) + "): " + p.link_pagamento + " . Lembrando que o contrato passa a valer com a confirmação deste pagamento (Cláusula Segunda). Espaço Pequeno Aprendiz");
    }
    if (a == "codigo") {
      var r2 = await api("otp_admin", { id: id });
      q("#det-extra").innerHTML = r2.codigos.length ? "<div class='resumo'>" + r2.codigos.map(function (o) { return PAPEL[o.papel] + ": <span class='big'>" + esc(o.codigo) + "</span> <span class='mini' style='display:inline'>(" + (o.canal == "email" ? "já enviado por e-mail" : "informe ao responsável") + ", vale até " + new Date(o.expira).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) + ")</span>"; }).join("<br>") + "</div>"
        : "<div class='resumo'>Nenhum código ativo. O código é criado quando o responsável clica em \"Receber código\" na página de assinatura.</div>"; return;
    }
    if (a == "contratada") return assinarContratada(id);
    if (a == "word") return gerarWord(CC.valores(d), tituloArq(c.aluno), d["#texto_manual"] || c.status != "rascunho" ? c.documento : null);
    if (a == "pdf") return imprimir(documentoHTML(c.documento || CC.renderizar(BODY, d), { titulo: tituloArq(c.aluno) }), tituloArq(c.aluno));
    if (a == "pdfass") return pdfAssinado(id);
    if (a == "rascunho") {
      if (c.tipo == "aditivo") { if (!confirm("Cancelar este termo aditivo? O link deixa de funcionar.")) return; }
      else if (!confirm("Voltar para rascunho? As assinaturas já feitas neste contrato serão apagadas e o link deixará de funcionar.")) return;
      await api("voltar_rascunho", { id: id }); await recarregar(); return abrirDetalhe(id);
    }
    if (a == "cancelar") { if (!confirm(c.status == "assinado" ? "Cancelar o contrato sem termo de rescisão? Use esta opção só para corrigir um registro. Para o cancelamento pedido pelo responsável, use \"Termo de rescisão\"." : "Cancelar este contrato? O link de assinatura deixa de funcionar e a vaga é liberada.")) return; var r3 = await sb.from("contratos").update({ status: "cancelado" }).eq("id", id); if (r3.error) throw r3.error; await recarregar(); return abrirDetalhe(id); }
    if (a == "excluir") { if (!confirm("Excluir este rascunho?")) return; var r4 = await sb.from("contratos").delete().eq("id", id); if (r4.error) throw r4.error; fecharModal(); if (EDIT && EDIT.id == id) EDIT = null; return recarregar(); }
    if (a == "asaas") { b.disabled = true; var r5 = await api("asaas_gerar", { id: id }); toast(r5.quantidade + " cobrança(s) criada(s) no Asaas."); await recarregar(); return abrirDetalhe(id); }
    if (a == "sync") { b.disabled = true; await api("asaas_sync", { id: id }); await recarregar(); toast("Pagamentos atualizados."); return abrirDetalhe(id); }
    if (a == "manual") return gerarParcelasManual(id);
    if (a == "aditivo") return formAditivo(id);
    if (a == "rescisao") return formRescisao(id);
    if (a == "declaracao") return formDeclaracao(id);
    if (a == "asaas-canc") { b.disabled = true; var rc = await api("asaas_cancelar", { contrato_id: id }, "docs"); if (rc.pendente) { b.disabled = false; return toast(rc.msg, 7000); } await recarregar(); abrirDetalhe(id); return toast(rc.removidas + " cobrança(s) removida(s) do Asaas." + (rc.falhas.length ? " Não foi possível remover: parcela(s) " + rc.falhas.join(", ") + "." : "")); }
    if (a == "notificar") return formNotificacao(id);
  } catch (er) { b.disabled = false; erro(er); }
});

async function gerarParcelasManual(id) {
  var c = contrato(id), d = c.dados || {}, rows = [];
  if (c.forma == "vista") rows.push({ contrato_id: id, numero: 1, vencimento: d.dt_vista || hojeISO(), valor: c.valor_total });
  else for (var i = 0; i < c.n_parcelas; i++) { var mm = c.mes_ini + i + 1, ult = new Date(2027, mm, 0).getDate(); rows.push({ contrato_id: id, numero: i + 1, vencimento: "2027-" + pad2(mm) + "-" + pad2(Math.min(c.dia_venc || 5, ult)), valor: c.valor_parcela }); }
  var r = await sb.from("parcelas").insert(rows); if (r.error) return erro(r.error);
  await recarregar(); abrirDetalhe(id); toast(rows.length + " parcela(s) criada(s) para controle manual.");
}
var FORMAS_PG = ["PIX", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Boleto", "Transferência"];
function formPagamento(o) {
  var volta = q("#modal").classList.contains("on") ? q("#modal-box").dataset.id : "";
  abrirModal("<h3>" + esc(o.titulo) + "</h3><p class='sub'>" + esc(o.sub || "") + "</p><div class='resumo'>Valor: <b>R$ " + brl(o.valor) + "</b></div>" +
    "<div class='g' style='margin-top:12px'><div><label>Data do pagamento</label><input type='date' id='fp-data' value='" + hojeISO() + "' max='" + hojeISO() + "'></div>" +
    "<div><label>Forma de pagamento</label><select id='fp-forma'>" + FORMAS_PG.map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select></div></div>" +
    (o.asaas ? "<p class='sub' style='margin-top:10px'>A cobrança também será baixada no Asaas como recebida em dinheiro, para o cliente não ser cobrado de novo.</p>" : "") +
    "<div class='acoes'><button class='b3' id='fp-x'>Cancelar</button><button class='b2' id='fp-ok'>Confirmar recebimento</button></div>", true);
  q("#fp-x").onclick = function () { if (volta) abrirDetalhe(volta); else fecharModal(); };
  q("#fp-ok").onclick = async function () {
    var b = this; b.disabled = true;
    try { await o.ok(q("#fp-data").value, q("#fp-forma").value); await recarregar(); if (volta || o.contrato) abrirDetalhe(volta || o.contrato); else fecharModal(); toast("Recebimento de R$ " + brl(o.valor) + " registrado no caixa."); }
    catch (e) { b.disabled = false; erro(e); }
  };
}
function marcarPago(pid) {
  var p = DB.parcelas.filter(function (x) { return x.id == pid; })[0], c = contrato(p.contrato_id) || {};
  formPagamento({ titulo: "Registrar pagamento · parcela " + p.numero, sub: (c.aluno || "") + " · vencimento " + dmy(p.vencimento), valor: p.valor, asaas: !!p.asaas_payment_id,
    ok: function (data, forma) { return api("parcela_pagar", { id: pid, data: data, forma: forma }, "caixa"); } });
}
function pagarPrimeira(id) {
  var c = contrato(id), p1 = parcDe(id)[0], valor = p1 ? p1.valor : (c.forma == "vista" ? c.valor_total : c.valor_parcela);
  formPagamento({ titulo: "Pagamento da 1ª parcela", sub: (c.aluno || "") + (p1 ? "" : " · as parcelas do contrato serão criadas para controle"), valor: valor, asaas: !!(p1 && p1.asaas_payment_id), contrato: id,
    ok: function (data, forma) { return api("primeira_paga", { contrato_id: id, data: data, forma: forma }, "caixa"); } });
}
function lembrete(pid) {
  var p = DB.parcelas.filter(function (x) { return x.id == pid; })[0], c = contrato(p.contrato_id) || {}, d = c.dados || {};
  var atr = p.vencimento < hojeISO();
  var t = "Olá, " + primeiroNome(d.c1_nome) + "! Passando para lembrar da parcela " + p.numero + " do pacote do(a) " + (c.aluno || "") + ", no valor de R$ " + brl(p.valor) + ", " + (atr ? "que venceu em " : "com vencimento em ") + dmy(p.vencimento) + "." + (p.link_pagamento ? " Link para pagamento: " + p.link_pagamento : "") + " Qualquer dúvida, estamos à disposição. Espaço Pequeno Aprendiz";
  wa(d.c1_tel || c.responsavel_tel, t);
}
function assinarContratada(id) {
  var box = q("#det-extra");
  box.innerHTML = "<div class='resumo'><b>Assinatura da contratada</b><p class='sub'>Desenhe a assinatura de " + esc(CFG.contratada_nome || "Sara Raquel de Lima Rozendo") + " abaixo.</p><canvas class='pad' id='pad-ct'></canvas><div class='acoes'><button class='b3 sm' id='pad-limpar'>Limpar</button><button class='b1 sm' id='pad-ok'>Confirmar assinatura</button></div></div>";
  var pad = assinaturaPad(q("#pad-ct"));
  q("#pad-limpar").onclick = function (e) { e.stopPropagation(); pad.limpar(); };
  q("#pad-ok").onclick = async function (e) {
    e.stopPropagation(); if (pad.vazio()) return toast("Desenhe a assinatura.");
    try { this.disabled = true; var r = await api("assinar_contratada", { id: id, imagem: pad.png() }); await recarregar(); abrirDetalhe(id); toast(r.status == "assinado" ? "Documento assinado por todas as partes." : "Assinatura registrada. Falta: " + r.faltam.map(function (p) { return PAPEL[p]; }).join(", ")); } catch (er) { this.disabled = false; erro(er); }
  };
}
async function pdfAssinado(id) {
  var r = await sb.from("contratos").select("codigo,tipo,status,aluno,documento,documento_hash,hash_final,assinado_em").eq("id", id).single(); if (r.error) return erro(r.error);
  var a = (await sb.from("assinaturas").select("*").eq("contrato_id", id)).data || [];
  var ad = r.data.tipo == "aditivo", t = (ad ? "Termo aditivo - " : "Contrato 2027 - ") + (r.data.aluno || "") + (r.data.status == "assinado" ? " (assinado)" : "");
  imprimir(documentoHTML(r.data.documento, { titulo: t, codigo: r.data.codigo, rotulo: ad ? "Termo aditivo" : "Contrato", manifesto: manifestoHTML(r.data, a) }), t);
  toast("Na janela de impressão, escolha \"Salvar como PDF\".");
}

// ----- termo aditivo (item 10.2) -----
function formAditivo(id) {
  var c = contrato(id), atual = +((c.dados || {}).pacote_atual != null ? c.dados.pacote_atual : (c.dados || {}).pacote);
  var hoje = hojeISO(), mesIni = hoje < "2027-01-01" ? 1 : Math.min(11, +hoje.slice(5, 7));
  var jaMenor = aditivosDe(id).some(function (x) { return x.status == "assinado" && (x.aditivo || {}).menor; });
  var ops = PACOTES.map(function (p, i) { return i == atual ? "" : "<option value='" + i + "'>Pequeno Aprendiz " + p[0] + " · " + p[1] + " · R$ " + brl(p[3]) + "/ano" + (p[3] < PACOTES[atual][3] ? (jaMenor ? " (troca para menor já usada)" : " (menor)") : "") + "</option>"; }).join("");
  abrirModal("<h3>Termo aditivo: troca de pacote</h3><p class='sub'>Item 10.2 do contrato: troca de comum acordo, com recálculo das parcelas restantes e sem multa. A troca para pacote de menor carga horária só pode ser feita uma vez.</p>" +
    "<div class='resumo'>Pacote atual: <b>Pequeno Aprendiz " + esc(PACOTES[atual][0]) + "</b> · " + c.n_parcelas + "x de R$ " + brl(c.valor_parcela) + "</div>" +
    "<div class='g' style='margin-top:12px'><div><label>Novo pacote</label><select id='ad-p'>" + ops + "</select></div><div><label>Vale a partir de</label><select id='ad-m'>" + MESES.map(function (m, i) { return "<option value='" + i + "'" + (i == mesIni ? " selected" : "") + ">" + m + "/2027</option>"; }).join("") + "</select></div></div>" +
    "<div class='resumo' id='ad-res'></div><div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='ad-ok'>Gerar termo e link de assinatura</button></div>", true);
  function prev() {
    var pk = PACOTES[+q("#ad-p").value], mi = +q("#ad-m").value, np = parcDe(id).filter(function (p) { return p.status == "pendente" && p.vencimento >= "2027-" + pad2(mi + 1) + "-01"; });
    q("#ad-res").innerHTML = np.length ? "As <b>" + np.length + "</b> parcela(s) pendente(s) a partir de " + MESES[mi] + " passam de R$ " + brl(np[0].valor) + " para <b>R$ " + brl(Math.round(pk[3] / c.n_parcelas * 100) / 100) + "</b>." + (CFG.asaas_key_ok ? " O valor também é atualizado no Asaas quando o termo for assinado." : "")
      : "<span class='erro-txt'>Não há parcelas pendentes a partir desse mês" + (parcDe(id).length ? "" : " (gere as cobranças ou o controle manual antes)") + ".</span>";
  }
  q("#ad-p").onchange = prev; q("#ad-m").onchange = prev; prev();
  q("#ad-ok").onclick = async function () {
    try { this.disabled = true; var r = await api("aditivo_criar", { id: id, pacote_idx: +q("#ad-p").value, mes_inicio: +q("#ad-m").value }); await recarregar(); abrirDetalhe(r.id); toast("Termo aditivo criado. Envie o link ao responsável."); }
    catch (e) { this.disabled = false; erro(e); }
  };
}
// ----- notificação de inadimplência (item 3.5) -----
function formNotificacao(id) {
  var c = contrato(id), hoje = hojeISO(), at = parcDe(id).filter(function (p) { return p.status == "pendente" && p.vencimento < hoje; });
  abrirModal("<h3>Notificação de inadimplência</h3><p class='sub'>Item 3.5 do contrato: notificação por escrito antes de negativação, protesto ou cobrança. É enviada somente ao responsável financeiro, de forma reservada.</p>" +
    "<div class='resumo'>" + at.length + " parcela(s) em atraso · R$ " + brl(soma(at)) + " sem encargos. O documento calcula multa de 2% e juros de 1% ao mês (item 3.4).</div>" +
    "<div class='g' style='margin-top:12px'><div><label>Prazo para pagamento (dias)</label><input id='nt-prazo' type='number' min='3' max='30' value='10'></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b4' id='nt-ok'>Gerar notificação</button></div><div id='nt-res'></div>", true);
  q("#nt-ok").onclick = async function () {
    try {
      this.disabled = true; var r = await api("notificacao_criar", { id: id, prazo: +q("#nt-prazo").value || 10 }), url = appUrl() + "/doc?t=" + r.token;
      q("#nt-res").innerHTML = "<div class='sucesso'>Notificação gerada: total atualizado R$ " + brl(r.total) + ", prazo até " + dmy(r.prazo) + ".</div><div class='code'>" + esc(url) + "</div>" +
        "<div class='acoes'><a class='b3' href='" + esc(url) + "' target='_blank'>Ver documento</a><button class='b5' id='nt-wa'>Enviar pelo WhatsApp</button><button class='b3' id='nt-mail'>Enviar por e-mail</button></div><p class='sub'>Quando o responsável abrir o link, o sistema registra a data e a hora (ciência).</p>";
      q("#nt-wa").onclick = function () { enviarComunicado(r.id, "whatsapp", c, url); };
      q("#nt-mail").onclick = function () { enviarComunicado(r.id, "email", c, url); };
    } catch (e) { this.disabled = false; erro(e); }
  };
}
async function enviarComunicado(cid, canal, c, url, tel, nome, tipo) {
  try {
    if (!url) { var m = (await sb.from("comunicados").select("token,tipo").eq("id", cid).single()).data; url = appUrl() + "/doc?t=" + m.token; tipo = m.tipo; }
    var d = (c && c.dados) || {};
    tel = tel || d.c1_tel || (c && c.responsavel_tel); nome = nome || d.c1_nome || (c && c.responsavel);
    if (canal == "whatsapp") {
      var t = tipo == "frequencia" ? "Olá, " + primeiroNome(nome) + "! Segue o relatório de frequência do(a) " + ((c && c.aluno) || "") + " no Espaço Pequeno Aprendiz: " + url + " . Se houver alguma divergência, avise por escrito em até 10 dias (item 3.6 do contrato)."
        : "Olá, " + primeiroNome(nome) + ". Segue notificação referente a parcelas em aberto do contrato do(a) " + ((c && c.aluno) || "") + ": " + url + " . Se o pagamento já foi feito, por favor envie o comprovante. Espaço Pequeno Aprendiz";
      wa(tel, t);
    }
    await api("comunicado_enviado", { id: cid, canal: canal });
    toast(canal == "email" ? "Enviado por e-mail." : "Envio registrado.");
  } catch (e) { erro(e); }
}

// ===================== pagamentos =====================
(function () { var s = q("#pg-mesq") || q("#pg-mes"); MESES.forEach(function (m, i) { var o = document.createElement("option"); o.value = "2027-" + pad2(i + 1); o.textContent = m + "/2027"; s.appendChild(o); }); })();
function renderPagamentos() {
  var hoje = hojeISO(), ate = addDias(hoje, 7), fil = q("#pg-filtro").value, mes = q("#pg-mes").value, termo = (q("#pg-busca").value || "").toLowerCase();
  var todas = parcAtivas(), pend = todas.filter(function (p) { return p.status == "pendente"; }), atr = pend.filter(function (p) { return p.vencimento < hoje; }), mesAtual = hoje.slice(0, 7);
  q("#cards-pg").innerHTML = kpi("din", "R$ " + brl(soma(todas.filter(function (p) { return p.status == "pago"; }))), "recebido", "ok") + kpi("pag", "R$ " + brl(soma(pend)), "a receber") +
    kpi("alerta", "R$ " + brl(soma(atr)), atr.length + " parcela(s) em atraso", atr.length ? "alerta" : "") + kpi("hor", "R$ " + brl(soma(pend.filter(function (p) { return p.vencimento.slice(0, 7) == mesAtual; }))), "a receber neste mês", "az");
  q("#cards-pg").className = "kpis";
  var l = todas.filter(function (p) {
    if (fil == "atraso" && !(p.status == "pendente" && p.vencimento < hoje)) return false;
    if (fil == "7d" && !(p.status == "pendente" && p.vencimento >= hoje && p.vencimento <= ate)) return false;
    if (fil == "pendente" && p.status != "pendente") return false; if (fil == "pago" && p.status != "pago") return false;
    if (mes && p.vencimento.slice(0, 7) != mes) return false;
    var c = contrato(p.contrato_id) || {}; return !termo || ((c.aluno || "") + " " + (c.responsavel || "")).toLowerCase().indexOf(termo) >= 0;
  });
  q("#t-parcelas").innerHTML = l.length ? l.map(function (p) {
    var c = contrato(p.contrato_id) || {}, at = p.status == "pendente" && p.vencimento < hoje;
    return "<tr><td>" + dmy(p.vencimento) + "</td><td><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + "</span></td><td>" + p.numero + "/" + (c.n_parcelas || 1) + "</td><td class='r'>R$ " + brl(p.valor) + "</td>" +
      "<td>" + (p.status == "pago" ? "<span class='st ok'>Pago</span>" : at ? "<span class='st venc'>Em atraso</span>" : "<span class='st pg'>Pendente</span>") + "<span class='mini'>" + (p.asaas_payment_id ? "Asaas" : "manual") + "</span></td>" +
      "<td>" + (p.pago_em ? dmy(p.pago_em) + "<span class='mini'>" + esc(p.forma_pgto || "") + "</span>" : (p.link_pagamento ? "<a href='" + esc(p.link_pagamento) + "' target='_blank'>boleto/PIX</a>" : "")) + "</td>" +
      "<td>" + (p.status != "pago" ? "<button class='b5 sm' data-lembrete='" + p.id + "'>WhatsApp</button> <button class='b3 sm' data-pago2='" + p.id + "'>Marcar pago</button>" : "") + (pode("contratos") ? " <button class='b3 sm' data-det='" + p.contrato_id + "'>Contrato</button>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='7' class='vazio'>Nenhuma parcela neste filtro.</td></tr>";
}
["pg-filtro", "pg-mes"].forEach(function (i) { q("#" + i).onchange = renderPagamentos; }); q("#pg-busca").oninput = renderPagamentos;
q("#t-parcelas").addEventListener("click", function (e) { var b = e.target.closest("[data-pago2]"); if (b) marcarPago(b.dataset.pago2); });
q("#pg-sync").onclick = async function () { try { this.disabled = true; var r = await api("asaas_sync", {}); await recarregar(); toast(r.atualizadas + " cobrança(s) conferida(s) no Asaas."); } catch (e) { erro(e); } this.disabled = false; };

// ===================== relatório financeiro =====================
function renderFinanceiro() {
  renderCaixa(); renderLucro();
  var hoje = hojeISO(), m = mensal(), ps = parcAtivas(), tot = { prev: 0, rec: 0, aberto: 0, atraso: 0 };
  var ant = ps.filter(function (p) { return p.vencimento < "2027-01-01"; });
  if (ant.length) { var pd = ant.filter(function (p) { return p.status == "pendente"; });
    m.unshift({ k: "ant", nome: "Antes de 2027", prev: soma(ant), rec: soma(ant.filter(function (p) { return p.status == "pago"; })), aberto: soma(pd.filter(function (p) { return p.vencimento >= hoje; })), atraso: soma(pd.filter(function (p) { return p.vencimento < hoje; })) }); }
  m.forEach(function (x) { tot.prev += x.prev; tot.rec += x.rec; tot.aberto += x.aberto; tot.atraso += x.atraso; });
  var vencido = soma(ps.filter(function (p) { return p.vencimento < hoje; })), inad = vencido ? tot.atraso / vencido * 100 : 0;
  var ass = Cs().filter(function (c) { return c.status == "assinado"; }), semCob = ass.filter(function (c) { return !parcDe(c.id).length; });
  var env = Cs().filter(function (c) { return c.status == "enviado"; });
  q("#fin-kpis").innerHTML = kpi("fin", "R$ " + brl(tot.prev), "previsto (cobranças geradas)") + kpi("din", "R$ " + brl(tot.rec), "recebido", "ok", tot.prev ? Math.round(tot.rec / tot.prev * 100) + "% do previsto" : "") +
    kpi("alerta", brl(inad).replace(",00", "") + "%", "inadimplência (atraso / vencido)", inad > 5 ? "alerta" : "", "R$ " + brl(tot.atraso) + " em atraso") +
    kpi("pen", "R$ " + brl(soma(semCob.map(function (c) { return { valor: c.valor_total }; })) + soma(env.map(function (c) { return { valor: c.valor_total }; }))), "ainda sem cobrança", "am", semCob.length + " assinado(s) sem parcelas · " + env.length + " aguardando assinatura");
  q("#fin-tab").innerHTML = "<thead><tr><th>Vencimento</th><th class='r'>Previsto</th><th class='r'>Recebido</th><th class='r'>A vencer</th><th class='r'>Em atraso</th><th class='r'>% recebido</th></tr></thead><tbody>" +
    m.map(function (x) { return "<tr><td style='text-transform:capitalize'>" + x.nome + "</td><td class='r'>" + brl(x.prev) + "</td><td class='r ok-txt'>" + brl(x.rec) + "</td><td class='r'>" + brl(x.aberto) + "</td><td class='r " + (x.atraso ? "erro-txt" : "") + "'>" + brl(x.atraso) + "</td><td class='r'>" + (x.prev ? Math.round(x.rec / x.prev * 100) + "%" : "") + "</td></tr>"; }).join("") +
    "</tbody><tfoot><tr><td>Total</td><td class='r'>" + brl(tot.prev) + "</td><td class='r'>" + brl(tot.rec) + "</td><td class='r'>" + brl(tot.aberto) + "</td><td class='r'>" + brl(tot.atraso) + "</td><td class='r'>" + (tot.prev ? Math.round(tot.rec / tot.prev * 100) + "%" : "") + "</td></tr></tfoot>";
  // previsão: próximos 30/60/90 dias
  var faixas = [[0, 30], [31, 60], [61, 90]], prev = faixas.map(function (fx) { var a = addDias(hoje, fx[0]), b = addDias(hoje, fx[1]); return soma(ps.filter(function (p) { return p.status == "pendente" && p.vencimento >= a && p.vencimento <= b; })); });
  var hist = ps.filter(function (p) { return p.vencimento < hoje; }), taxa = hist.length ? soma(hist.filter(function (p) { return p.status == "pago"; })) / Math.max(1, soma(hist)) : 1;
  q("#fin-prev").innerHTML = "<ul class='lista'>" + ["Próximos 30 dias", "De 31 a 60 dias", "De 61 a 90 dias"].map(function (t, i) { return "<li><span>" + t + "</span><span><b>R$ " + brl(prev[i]) + "</b><span class='mini'>esperado (" + Math.round(taxa * 100) + "% de adimplência): R$ " + brl(prev[i] * taxa) + "</span></span></li>"; }).join("") +
    "<li><span>Atrasados a recuperar</span><b class='erro-txt'>R$ " + brl(tot.atraso) + "</b></li></ul>";
  var pac = {}; Cs().filter(function (c) { return c.status == "assinado"; }).forEach(function (c) { var k = (c.pacote || "?").replace("Pequeno Aprendiz ", ""); pac[k] = pac[k] || { n: 0, v: 0 }; pac[k].n++; pac[k].v += Number(c.valor_total || 0); });
  var maxv = Math.max.apply(null, Object.keys(pac).map(function (k) { return pac[k].v; }).concat([1]));
  q("#fin-pac").innerHTML = Object.keys(pac).sort(function (a, b) { return pac[b].v - pac[a].v; }).map(function (k) { return "<div style='margin:8px 0'><div style='display:flex;justify-content:space-between;font-size:13.5px'><span><b>" + esc(k) + "</b> · " + pac[k].n + " aluno(s)</span><span>R$ " + brl(pac[k].v) + "</span></div><div class='barra'><i style='width:" + Math.round(pac[k].v / maxv * 100) + "%'></i></div></div>"; }).join("") || "<p class='sub'>Nenhum contrato assinado ainda.</p>";
  var dev = {}; ps.filter(function (p) { return p.status == "pendente" && p.vencimento < hoje; }).forEach(function (p) { var d = dev[p.contrato_id] = dev[p.contrato_id] || { n: 0, v: 0, ant: p.vencimento }; d.n++; d.v += Number(p.valor); if (p.vencimento < d.ant) d.ant = p.vencimento; });
  q("#fin-dev").innerHTML = Object.keys(dev).sort(function (a, b) { return dev[b].v - dev[a].v; }).slice(0, 15).map(function (id) { var c = contrato(id) || {}, d = dev[id]; return "<tr><td><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + "</span></td><td class='c'>" + d.n + "</td><td class='r'>R$ " + brl(d.v) + "</td><td>" + dmy(d.ant) + "</td><td>" + (pode("contratos") ? "<button class='b3 sm' data-det='" + id + "'>Abrir</button>" : "") + "</td></tr>"; }).join("") || "<tr><td colspan='5' class='vazio'>Nenhum débito em atraso.</td></tr>";
}
(function () { var s = q("#cx-mes"), h = hojeISO(), ops = [["", "Todo o período"]];
  ["2026-12"].concat(MESES.map(function (m, i) { return "2027-" + pad2(i + 1); })).forEach(function (k) { ops.push([k, MESES[+k.slice(5) - 1] + "/" + k.slice(0, 4)]); });
  s.innerHTML = ops.map(function (o) { return "<option value='" + o[0] + "'>" + o[1] + "</option>"; }).join(""); })();
function movimentosCaixa() {
  var mes = q("#cx-mes").value, acum = 0;
  var l = DB.parcelas.filter(function (p) { return p.status == "pago" && p.pago_em; }).sort(function (a, b) { return String(a.pago_em).localeCompare(String(b.pago_em)) || a.numero - b.numero; });
  return l.map(function (p) { acum += Number(p.valor); return { p: p, saldo: acum }; }).filter(function (x) { return !mes || String(x.p.pago_em).slice(0, 7) == mes; });
}
function renderCaixa() {
  var mv = movimentosCaixa(), por = {}, tot = 0;
  mv.forEach(function (x) { var k = x.p.forma_pgto || "Não informado"; if (/^(BOLETO|PIX|CREDIT_CARD|UNDEFINED)$/.test(k)) k = { BOLETO: "Boleto (Asaas)", PIX: "PIX (Asaas)", CREDIT_CARD: "Cartão (Asaas)", UNDEFINED: "Asaas" }[k]; por[k] = (por[k] || 0) + Number(x.p.valor); tot += Number(x.p.valor); });
  q("#cx-formas").innerHTML = kpi("din", "R$ " + brl(tot), q("#cx-mes").value ? "recebido no período" : "saldo total em caixa", "ok", mv.length + " recebimento(s)") +
    Object.keys(por).sort(function (a, b) { return por[b] - por[a]; }).map(function (k) { return kpi("pag", "R$ " + brl(por[k]), k, "az"); }).join("");
  q("#cx-tab").innerHTML = mv.length ? mv.slice().reverse().map(function (x) { var p = x.p, c = contrato(p.contrato_id) || {};
    return "<tr><td>" + dmy(p.pago_em) + "</td><td><b>" + esc(c.aluno || "") + "</b><span class='mini'>" + esc(c.responsavel || "") + "</span></td><td>" + p.numero + "/" + (c.n_parcelas || 1) + "</td><td>" + esc(p.forma_pgto || "") + "</td><td class='r ok-txt'>R$ " + brl(p.valor) + "</td><td class='r'><b>R$ " + brl(x.saldo) + "</b></td></tr>"; }).join("")
    : "<tr><td colspan='6' class='vazio'>Nenhum recebimento no período.</td></tr>";
}
q("#cx-mes").onchange = renderCaixa;
q("#cx-csv").onclick = function () {
  var lin = [["Data", "Aluno", "Responsável", "Parcela", "Forma", "Valor", "Saldo acumulado"]].concat(movimentosCaixa().map(function (x) { var c = contrato(x.p.contrato_id) || {}; return [dmy(x.p.pago_em), c.aluno || "", c.responsavel || "", x.p.numero, x.p.forma_pgto || "", brl(x.p.valor), brl(x.saldo)]; }));
  baixar("Caixa_" + (q("#cx-mes").value || "geral") + ".csv", "\ufeff" + lin.map(function (l) { return l.map(function (v) { v = String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";"); }).join("\r\n"), "text/csv;charset=utf-8");
};
q("#fin-csv").onclick = function () {
  var m = mensal(), lin = [["Mês", "Previsto", "Recebido", "A vencer", "Em atraso"]].concat(m.map(function (x) { return [x.nome + "/2027", brl(x.prev), brl(x.rec), brl(x.aberto), brl(x.atraso)]; }));
  baixar("Financeiro_2027_" + hojeISO() + ".csv", "\ufeff" + lin.map(function (l) { return l.join(";"); }).join("\r\n"), "text/csv;charset=utf-8");
};
q("#fin-pdf").onclick = function () {
  var css = "@page{size:A4;margin:0}body{font-family:Arial,sans-serif;font-size:11pt;padding:12mm}table{width:100%;border-collapse:collapse;margin-top:8pt}td,th{border:0.6pt solid #999;padding:4pt 6pt;text-align:right}td:first-child,th:first-child{text-align:left;text-transform:capitalize}th{background:#EDE7F6}.top{display:flex;gap:10pt;align-items:center}.top img{height:0.55in}h1{font-size:14pt;margin:0}";
  imprimir("<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>Financeiro</title><style>" + css + "</style></head><body><div class='top'><img src='" + MODELO.logo + "'><div><h1>Relatório financeiro 2027</h1><div>Espaço Pequeno Aprendiz · emitido em " + dmy(hojeISO()) + "</div></div></div><table>" + q("#fin-tab").innerHTML + "</table></body></html>", "Relatorio_financeiro_2027");
};

// ===================== listas e planilha =====================
function listaResponsaveis() {
  var l = Cs().filter(function (c) { return c.status != "cancelado"; }).sort(function (a, b) { return (a.responsavel || "").localeCompare(b.responsavel || "", "pt-BR"); });
  var linhas = l.map(function (c, i) { return "<tr><td class='n'>" + (i + 1) + "</td><td><b>" + esc(c.responsavel || "(sem nome)") + "</b><span>Aluno(a): " + esc(c.aluno || "") + "</span></td><td class='v'>" + (c.valor_total ? "R$ " + brl(c.valor_total) : "R$") + "</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>"; }).join("");
  for (var i = 0; i < 5; i++) linhas += "<tr><td class='n'>" + (l.length + i + 1) + "</td><td></td><td class='v'>R$</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>";
  imprimir(listaHTML(linhas, "emitida em " + dmy(hojeISO()) + " · " + l.length + " responsável(is)", 22), "Lista_responsaveis");
}
q("#b-lista").onclick = listaResponsaveis;
q("#b-lista-branco").onclick = function () { var linhas = ""; for (var i = 1; i <= 45; i++) linhas += "<tr><td class='n'>" + i + "</td><td></td><td class='v'>R$</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>"; imprimir(listaHTML(linhas, "Data: ____/____/________", 14.6), "Lista_responsaveis_em_branco"); };
function listaHTML(linhas, sub, h) {
  var css = "@page{size:A4;margin:0}body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#000;margin:0;padding:0 12mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
    ".top{display:flex;align-items:center;gap:10pt;margin:9mm 0 6pt}th.sp,td.sp{height:9mm;border:0!important;background:none!important;padding:0}.top img{height:0.55in}h1{font-size:14pt;margin:0}.sub{font-size:9.5pt;color:#444;margin:2pt 0 0}" +
    "table{width:100%;border-collapse:collapse}thead{display:table-header-group}th{background:#EDE7F6;border:0.6pt solid #808080;padding:3pt 5pt;font-size:10.5pt}" +
    "td{border:0.6pt solid #808080;padding:0 5pt;height:" + h + "pt}tr{break-inside:avoid}td.n{width:24pt;text-align:center;font-size:10pt}td.v{width:105pt;color:#333}td.ck,th.ck{width:48pt;text-align:center;letter-spacing:1pt}td span{display:block;font-size:9pt;color:#444}";
  return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>Lista</title><style>" + css + "</style></head><body><div class='top'><img src='" + MODELO.logo + "'><div><h1>Lista de responsáveis · Contratos 2027</h1><p class='sub'>Espaço Pequeno Aprendiz · " + esc(sub) + "</p></div></div>" +
    "<table><thead><tr><th class='sp' colspan='4'></th></tr><tr><th>Nº</th><th style='text-align:left'>Nome do responsável</th><th style='text-align:left'>Valor</th><th class='ck'>Check</th></tr></thead><tfoot><tr><td class='sp' colspan='4'></td></tr></tfoot><tbody>" + linhas + "</tbody></table></body></html>";
}
q("#b-csv").onclick = function () {
  var cab = ["Contrato", "Situação", "Aluno", "Responsável", "CPF", "Telefone", "E-mail", "Horário", "Pacote", "Valor total", "Pagamento", "Data do contrato", "Assinado em", "1ª parcela paga", "Parcelas pagas", "Valor recebido", "Anexos", "Via entregue", "Observações"];
  var lin = [cab].concat(Cs().map(function (c) {
    var ps = parcDe(c.id), pg = ps.filter(function (p) { return p.status == "pago"; }), h = horario(c.horario_id);
    return [c.codigo, situacao(c)[1], c.aluno, c.responsavel, c.responsavel_cpf, c.responsavel_tel, c.responsavel_email, h ? h.nome : "", c.pacote, c.valor_total ? brl(c.valor_total) : "", c.forma == "vista" ? "à vista" : (c.n_parcelas ? c.n_parcelas + "x de R$ " + brl(c.valor_parcela) : ""),
      c.data_contrato ? dmy(c.data_contrato) : "", c.assinado_em ? dataHora(c.assinado_em) : "", primeiraPaga(c) ? "Sim" : "Não", pg.length + "/" + ps.length, brl(soma(pg)), c.chk_anexos ? "Sim" : "Não", c.chk_via ? "Sim" : "Não", c.obs || ""];
  }));
  var csv = lin.map(function (l) { return l.map(function (x) { x = String(x == null ? "" : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(";"); }).join("\r\n");
  baixar("Contratos_2027_" + hojeISO() + ".csv", "\ufeff" + csv, "text/csv;charset=utf-8");
};

// ===================== pré-matrículas e links =====================
function linkPre() { return appUrl() + "/matricula"; }
var STPRE = { nova: ["az", "Nova"], espera: ["pg", "Lista de espera"], convertida: ["ok", "Virou contrato"], descartada: ["cz", "Descartada"] };
function renderPre() {
  q("#link-pre").textContent = linkPre();
  var fil = q("#pre-filtro").value, termo = (q("#pre-busca").value || "").toLowerCase();
  var l = DB.pre.filter(function (p) { if (fil == "ativas" ? !(p.status == "nova" || p.status == "espera") : (fil && p.status != fil)) return false; return !termo || ((p.aluno || "") + " " + (p.responsavel || "")).toLowerCase().indexOf(termo) >= 0; });
  q("#t-pre").innerHTML = l.length ? l.map(function (p) {
    var s = STPRE[p.status] || ["cz", p.status], h = horario(p.horario_id), pk = PACOTES[p.pacote_idx];
    var acoes = "<button class='b3 sm' data-pv='" + p.id + "'>Ver dados</button> ";
    if (p.status == "nova" || p.status == "espera") acoes += (pode("contratos") ? "<button class='b1 sm' data-pconv='" + p.id + "'>Criar contrato</button> " : "") + "<button class='b5 sm' data-pwa='" + p.id + "'>WhatsApp</button> " +
      (p.status == "nova" ? "<button class='b3 sm' data-pst='espera' data-pid='" + p.id + "'>Lista de espera</button> " : "<button class='b3 sm' data-pst='nova' data-pid='" + p.id + "'>Tirar da espera</button> ") + "<button class='b4 sm' data-pst='descartada' data-pid='" + p.id + "'>Descartar</button>";
    if (p.contrato_id && pode("contratos")) acoes += "<button class='b3 sm' data-det='" + p.contrato_id + "'>Abrir contrato</button>";
    return "<tr><td>" + dmy(String(p.created_at).slice(0, 10)) + "</td><td><b>" + esc(p.aluno) + "</b><span class='mini'>" + esc(p.responsavel) + " · " + esc(p.telefone || "") + "</span></td><td>" + (pk ? esc(pk[0]) + "<span class='mini'>" + esc(pk[1]) + "</span>" : "") + "</td><td>" + (h ? esc(h.nome) + "<span class='mini'>" + (DB.ocup[h.id] || 0) + "/" + h.capacidade + " ocupadas</span>" : "<span class='mini'>a definir</span>") + "</td><td><span class='st " + s[0] + "'>" + s[1] + "</span>" + (p.obs ? "<span class='mini'>" + esc(p.obs) + "</span>" : "") + "</td><td>" + acoes + "</td></tr>";
  }).join("") : "<tr><td colspan='6' class='vazio'>Nenhuma pré-matrícula neste filtro. Divulgue o link público de pré-matrícula.</td></tr>";

}
q("#pre-filtro").onchange = renderPre; q("#pre-busca").oninput = renderPre;
q("#pre-copiar").onclick = function () { copiar(linkPre()); };
q("#pre-wa").onclick = function () { wa("", "Olá! As pré-matrículas 2027 do Espaço Pequeno Aprendiz estão abertas. Preencha por este link: " + linkPre()); };
q("#v-pre").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  try {
    if (b.dataset.pv) return verPre(b.dataset.pv);
    if (b.dataset.pwa) { var p = DB.pre.filter(function (x) { return x.id == b.dataset.pwa; })[0]; return wa(p.telefone, "Olá, " + primeiroNome(p.responsavel) + "! Recebemos a pré-matrícula do(a) " + p.aluno + " no Espaço Pequeno Aprendiz. "); }
    if (b.dataset.pst) { var r = await sb.from("pre_matriculas").update({ status: b.dataset.pst }).eq("id", b.dataset.pid); if (r.error) throw r.error; return recarregar(); }
    if (b.dataset.pconv) return converterPre(b.dataset.pconv);
  } catch (er) { erro(er); }
});
function verPre(id) {
  var p = DB.pre.filter(function (x) { return x.id == id; })[0], d = p.dados || {}, c = CC.calc(d, { fixo: true });
  var L = function (t, val) { return val ? "<li><span class='mini' style='display:inline'>" + t + "</span><b>" + esc(val) + "</b></li>" : ""; };
  abrirModal("<div style='display:flex;justify-content:space-between'><h3>Pré-matrícula · " + esc(p.aluno) + "</h3><button class='b3 sm' data-fechar>Fechar</button></div><ul class='lista'>" +
    L("Responsável", d.c1_nome) + L("CPF", d.c1_cpf) + L("Telefone", d.c1_tel) + L("E-mail", d.c1_email) + L("Endereço", [d.c1_end, d.c1_cid].filter(Boolean).join(", ")) + L("Segundo responsável", d.c2_nome) +
    L("Aluno(a)", d.al_nome) + L("Nascimento", dmy(d.al_nasc)) + L("Ano escolar", d.al_ano) + L("Escola", d.al_escola) + L("Turno", d.al_turno) +
    L("Pacote", c ? "Pequeno Aprendiz " + c.pk[0] + " · R$ " + brl(c.total) + (c.forma == "vista" ? " à vista" : " em " + c.n + "x de R$ " + brl(c.parc)) : "") + L("Horário", nomeHor(horario(p.horario_id))) +
    L("Saúde", d["#s_saudavel"] ? "Criança saudável" : [d.s_alerg, d.s_restr, d.s_medc, d.s_cond].filter(Boolean).join("; ")) + "</ul>", true);
}
function converterPre(id) {
  var p = DB.pre.filter(function (x) { return x.id == id; })[0], h = horario(p.horario_id);
  var lot = h && (DB.ocup[h.id] || 0) >= h.capacidade;
  abrirModal("<h3>Criar contrato para " + esc(p.aluno) + "</h3><p class='sub'>Os dados da pré-matrícula viram o contrato. O preço segue a tabela do pacote escolhido.</p>" + (lot ? "<div class='aviso'>O horário " + esc(h.nome) + " está lotado. Ajuste o horário no contrato depois de criado.</div>" : "") +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b3' id='pc-r'>Criar como rascunho (revisar antes)</button><button class='b2' id='pc-e'>Criar e enviar para assinatura</button></div>", true);
  async function go(enviar) { try { var r = await api("prematricula_converter", { id: id, enviar: enviar }); await recarregar(); abrirDetalhe(r.contrato_id); toast(enviar ? "Contrato criado. Envie o link de assinatura ao responsável." : "Rascunho criado."); } catch (e) { erro(e); } }
  q("#pc-r").onclick = function () { go(false); }; q("#pc-e").onclick = function () { go(true); };
}
function novoConvite() {
  if (!pode("contratos")) return;
  abrirModal("<h3>Nova solicitação de preenchimento</h3><p class='sub'>O contratante preenche os dados dele e do(a) aluno(a) e assina o contrato. Os dados da contratada e os valores da tabela de pacotes já vêm fixos.</p>" +
    "<div class='g'><div class='full'><label>Identificação interna do contratante</label><input id='cv-nome' placeholder='ex.: Maria, mãe do João'></div>" +
    "<div><label>Pacote</label><select id='cv-p'><option value=''>Definido pelo contratante</option>" + PACOTES.map(function (p, i) { return "<option value='" + i + "'>" + p[0] + " · " + p[1] + " · R$ " + brl(p[2]) + "/mês</option>"; }).join("") + "</select></div>" +
    "<div><label>Horário</label><select id='cv-h'><option value=''>Definido pelo contratante</option><option value='contratada'>Definido pela contratada</option>" + DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { return "<option value='" + h.id + "'>" + esc(nomeHor(h)) + "</option>"; }).join("") + "</select></div>" +
    "<div><label>Validade do link</label><select id='cv-d'><option value='3'>3 dias</option><option value='7'>7 dias</option><option value='15' selected>15 dias</option><option value='30'>30 dias</option></select></div>" +
    "<div><label>WhatsApp do contratante (opcional)</label><input id='cv-tel' data-mask='tel'></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='cv-ok'>Gerar solicitação</button></div><div id='cv-res'></div>", true);
  q("#cv-ok").onclick = async function () {
    try {
      this.disabled = true; var hv = q("#cv-h").value, r = await api("convite_criar", { nome_ref: q("#cv-nome").value.trim(), pacote_idx: q("#cv-p").value, horario_id: hv == "contratada" ? "" : hv, horario_escola: hv == "contratada", dias: +q("#cv-d").value });
      var url = linkConvite(r.token), tel = q("#cv-tel").value;
      q("#cv-res").innerHTML = "<div class='sucesso'>Solicitação criada. O link é de uso único.</div><div class='code'>" + esc(url) + "</div><div class='acoes'><button class='b3' id='cv-c'>Copiar</button><button class='b5' id='cv-w'>Enviar pelo WhatsApp</button><button class='b1' id='cv-a'>Abrir neste aparelho</button></div><p class='sub'>Use \"Abrir neste aparelho\" quando o contratante estiver na escola. Ao concluir, o contrato aparece em Contratos aguardando a assinatura da contratada.</p>";
      q("#cv-a").onclick = function () { window.open(url, "_blank"); };
      q("#cv-c").onclick = function () { copiar(url); };
      q("#cv-w").onclick = function () { wa(tel, textoConvite(url)); };
      recarregar();
    } catch (e) { this.disabled = false; erro(e); }
  };
}

function sitConv(cv) {
  if (cv.usado_em) { var c = contrato(cv.contrato_id); return c ? (c.status == "assinado" ? ["ok", "Contrato assinado"] : c.status == "cancelado" ? ["cz", "Contrato cancelado"] : ["ass", "Preenchido, aguardando assinatura"]) : ["ok", "Preenchido"]; }
  return new Date(cv.expira) < new Date() ? ["cz", "Expirado"] : ["pg", "Aguardando preenchimento"];
}
function renderConvites() {
  var fil = q("#ap-filtro").value;
  var lista = DB.conv.filter(function (cv) { var u = !!cv.usado_em, x = !u && new Date(cv.expira) < new Date(); return !fil || (fil == "preenchido" ? u : fil == "expirado" ? x : (!u && !x)); });
  q("#t-conv").innerHTML = lista.length ? lista.map(function (cv) {
    var pk = PACOTES[cv.pacote_idx], h = horario(cv.horario_id), usado = !!cv.usado_em, venc = !usado && new Date(cv.expira) < new Date(), st = sitConv(cv), c = contrato(cv.contrato_id);
    return "<tr><td>" + dmy(String(cv.created_at).slice(0, 10)) + "</td><td><b>" + esc(c ? c.responsavel : (cv.nome_ref || "(sem identificação)")) + "</b>" + (c ? "<span class='mini'>Aluno(a): " + esc(c.aluno) + " · nº " + esc(c.codigo) + "</span>" : (cv.nome_ref ? "" : "")) + "</td>" +
      "<td>" + (pk ? "Pequeno Aprendiz " + esc(pk[0]) : "<span class='mini' style='display:inline'>definido pelo contratante</span>") + (h ? "<span class='mini'>" + esc(nomeHor(h)) + "</span>" : cv.horario_escola ? "<span class='mini'>horário definido pela contratada</span>" : "") + "</td>" +
      "<td><span class='st " + st[0] + "'>" + st[1] + "</span></td><td>" + (usado ? dmy(String(cv.usado_em).slice(0, 10)) + "<span class='mini'>preenchido</span>" : dmy(String(cv.expira).slice(0, 10))) + "</td>" +
      "<td style='white-space:nowrap'>" + (usado ? (cv.contrato_id ? "<button class='b3 sm' data-det='" + cv.contrato_id + "'>Abrir contrato</button>" : "") + (ME.papel == "superadmin" ? " <button class='b4 sm' data-cvexc='" + (cv.contrato_id || "") + "' data-cvid='" + cv.id + "'>Excluir</button>" : "") :
        (!venc ? "<button class='b3 sm' data-cvcop='" + cv.token + "'>Copiar link</button> <button class='b5 sm' data-cvwa='" + cv.token + "'>WhatsApp</button> <button class='b3 sm' data-cvab='" + cv.token + "'>Abrir neste aparelho</button> " : "") + "<button class='b4 sm' data-cvdel='" + cv.id + "'>Excluir</button>") + "</td></tr>";
  }).join("") : "<tr><td colspan='6' class='vazio'>Nenhuma solicitação. Clique em \"Nova solicitação de preenchimento\".</td></tr>";
}
q("#ap-filtro").onchange = renderConvites;
q("#ap-novo").onclick = novoConvite;
function linkConvite(t) { return appUrl() + "/matricula?t=" + t; }
function textoConvite(url) { return "Olá! 💜\n\nCom satisfação, encaminhamos o link para o preenchimento e a assinatura do contrato de prestação de serviços educacionais 2027 do *Espaço Pequeno Aprendiz*:\n" + url + "\n\n*Passo a passo:*\n1. Abra o link e preencha os dados do responsável e do(a) aluno(a).\n2. Leia o contrato com atenção.\n3. Assine pelo celular.\n4. Realize o pagamento da 1ª parcela pelo link exibido ao final.\n\nFicamos à disposição para qualquer dúvida. Será um prazer acompanhar o(a) aluno(a) em 2027! 😊"; }
q("#v-autop").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  try {
    if (b.dataset.cvcop) return copiar(linkConvite(b.dataset.cvcop));
    if (b.dataset.cvwa) return wa("", textoConvite(linkConvite(b.dataset.cvwa)));
    if (b.dataset.cvab) return window.open(linkConvite(b.dataset.cvab), "_blank");
    if (b.dataset.cvexc !== undefined) {
      var cx = contrato(b.dataset.cvexc);
      if (!cx) { if (!confirm("Excluir esta solicitação?")) return; var r3 = await sb.from("convites").delete().eq("id", b.dataset.cvid); if (r3.error) throw r3.error; return recarregar(); }
      if (!confirm("Excluir definitivamente o contrato nº " + cx.codigo + " (" + (cx.aluno || "") + ")?\n\nSerão apagados o contrato, as assinaturas, as parcelas, a frequência, os comunicados e o histórico dele, além desta solicitação. Esta ação não pode ser desfeita. O registro da exclusão fica na auditoria.")) return;
      if (prompt("Para confirmar, digite EXCLUIR") !== "EXCLUIR") return toast("Exclusão cancelada.");
      var rx = await sb.rpc("excluir_contrato", { p_id: cx.id }); if (rx.error) throw rx.error;
      await recarregar(); return toast("Contrato nº " + rx.data.codigo + " excluído." + (rx.data.asaas_pendentes ? " Atenção: havia " + rx.data.asaas_pendentes + " cobrança(s) pendente(s) no Asaas. Cancele-as no painel do Asaas." : ""), 9000);
    }
    if (b.dataset.cvdel) { if (!confirm("Excluir esta solicitação? O link deixa de funcionar.")) return; var r2 = await sb.from("convites").delete().eq("id", b.dataset.cvdel); if (r2.error) throw r2.error; return recarregar(); }
  } catch (er) { erro(er); }
});

// ===================== frequência =====================
var FTAB = "dia", FQ = {};
qa("[data-ftab]").forEach(function (b) { b.onclick = function () { FTAB = b.dataset.ftab; qa("[data-ftab]").forEach(function (x) { x.className = (x == b ? "b1" : "b3") + " sm"; }); q("#f-dia").hidden = FTAB != "dia"; q("#f-mes").hidden = FTAB != "mes"; FTAB == "dia" ? carregarChamada() : carregarMes(); }; });
q("#fq-data").value = hojeISO();
(function () {
  var s = q("#fm-mes"), h = hojeISO(), atual = h.slice(0, 7), ops = [];
  if (atual < "2027-01") ops.push([atual, "mês atual (" + dmy(h).slice(3) + ")"]);
  for (var i = 0; i < 12; i++) ops.push(["2027-" + pad2(i + 1), MESES[i] + "/2027"]);
  s.innerHTML = ops.map(function (o) { return "<option value='" + o[0] + "'" + (o[0] == atual ? " selected" : "") + ">" + o[1] + "</option>"; }).join("");
})();
function alunosDo(hf) { return DB.alunos.filter(function (a) { return !hf || (hf == "-" ? !a.horario_id : a.horario_id == hf); }); }
async function carregarChamada() {
  var data = q("#fq-data").value, hf = q("#fq-h").value, al = alunosDo(hf);
  var r = await sb.from("frequencia").select("contrato_id,status,obs").eq("data", data);
  FQ = {}; (r.data || []).forEach(function (x) { FQ[x.contrato_id] = { s: x.status, o: x.obs || "", orig: x.status }; });
  q("#t-fq").innerHTML = al.length ? al.map(function (a) {
    var x = FQ[a.contrato_id] || {}, h = horario(a.horario_id);
    return "<tr data-c='" + a.contrato_id + "'><td><b>" + esc(a.aluno) + "</b><span class='mini'>" + esc((a.pacote || "").replace("Pequeno Aprendiz ", "")) + (a.status == "enviado" ? " · contrato aguardando assinatura" : "") + "</span></td><td>" + (h ? esc(h.nome) : "<span class='mini'>a definir</span>") + "</td>" +
      "<td><span class='pfj'>" + ["P", "F", "J", "R"].map(function (s) { return "<button type='button' data-s='" + s + "' class='" + (x.s == s ? "on" : "") + "' title='" + { P: "Presente", F: "Falta", J: "Falta justificada", R: "Reposição" }[s] + "'>" + s + "</button>"; }).join("") + "</span></td>" +
      "<td><input class='obs' data-o value='" + esc(x.o || "") + "' placeholder='conteúdo ou observação'></td></tr>";
  }).join("") : "<tr><td colspan='4' class='vazio'>Nenhum aluno com contrato ativo" + (hf ? " neste horário" : "") + ".</td></tr>";
}
q("#fq-data").onchange = carregarChamada; q("#fq-h").onchange = carregarChamada;
q("#t-fq").addEventListener("click", function (e) {
  var b = e.target.closest("[data-s]"); if (!b) return; var tr = b.closest("tr"), id = tr.dataset.c, x = FQ[id] = FQ[id] || {};
  x.s = x.s == b.dataset.s ? null : b.dataset.s; tr.querySelectorAll("[data-s]").forEach(function (y) { y.classList.toggle("on", y.dataset.s == x.s); });
});
q("#t-fq").addEventListener("input", function (e) { if (e.target.hasAttribute("data-o")) { var id = e.target.closest("tr").dataset.c; (FQ[id] = FQ[id] || {}).o = e.target.value; } });
q("#fq-todos").onclick = function () { qa("#t-fq tr[data-c]").forEach(function (tr) { var x = FQ[tr.dataset.c] = FQ[tr.dataset.c] || {}; if (!x.s) x.s = "P"; tr.querySelectorAll("[data-s]").forEach(function (y) { y.classList.toggle("on", y.dataset.s == x.s); }); }); };
q("#fq-salvar").onclick = async function () {
  var data = q("#fq-data").value, up = [], del = [];
  qa("#t-fq tr[data-c]").forEach(function (tr) { var id = tr.dataset.c, x = FQ[id]; if (!x) return; if (x.s) up.push({ contrato_id: id, data: data, status: x.s, obs: x.o || null, registrado_por: ME.user_id }); else if (x.orig) del.push(id); });
  try {
    this.disabled = true;
    if (up.length) { var r = await sb.from("frequencia").upsert(up, { onConflict: "contrato_id,data" }); if (r.error) throw r.error; }
    if (del.length) { var r2 = await sb.from("frequencia").delete().eq("data", data).in("contrato_id", del); if (r2.error) throw r2.error; }
    toast("Chamada de " + dmy(data) + " salva (" + up.length + " registro(s))."); carregarChamada();
  } catch (e) { erro(e); }
  this.disabled = false;
};
var FM = { regs: [], com: [] };
async function carregarMes() {
  var mes = q("#fm-mes").value, ini = mes + "-01", fim = addDias(mes + "-28", 4).slice(0, 7) + "-01";
  var r = await sb.from("frequencia").select("contrato_id,data,status,obs").gte("data", ini).lt("data", fim).order("data");
  var r2 = await sb.from("comunicados").select("id,contrato_id,token,enviado_em,canal,aberto_em").eq("tipo", "frequencia").eq("referencia", mes);
  FM.regs = r.data || []; FM.com = r2.data || [];
  var al = alunosDo(q("#fm-h").value);
  q("#t-fm").innerHTML = al.length ? al.map(function (a) {
    var t = totais(a.contrato_id), cm = FM.com.filter(function (x) { return x.contrato_id == a.contrato_id; })[0];
    return "<tr data-c='" + a.contrato_id + "'><td><b>" + esc(a.aluno) + "</b><span class='mini'>" + esc(a.responsavel || "") + "</span></td><td class='c'>" + t.P + "</td><td class='c'>" + t.F + "</td><td class='c'>" + t.J + "</td><td class='c'>" + t.R + "</td><td class='c'><b>" + (t.n ? t.pct + "%" : "") + "</b></td>" +
      "<td>" + (cm && cm.enviado_em ? "<span class='ok-txt'>" + (cm.canal == "email" ? "e-mail" : "WhatsApp") + "</span>" + (cm.aberto_em ? "<span class='mini'>aberto em " + dmy(String(cm.aberto_em).slice(0, 10)) + "</span>" : "") : "<span class='mini'>não enviado</span>") + "</td>" +
      "<td><button class='b3 sm' data-fm='ver'>PDF</button> <button class='b5 sm' data-fm='wa'>WhatsApp</button> <button class='b3 sm' data-fm='email'>E-mail</button></td></tr>";
  }).join("") : "<tr><td colspan='8' class='vazio'>Nenhum aluno neste filtro.</td></tr>";
}
q("#fm-mes").onchange = carregarMes; q("#fm-h").onchange = carregarMes;
function totais(cid) { var t = { P: 0, F: 0, J: 0, R: 0, n: 0 }; FM.regs.forEach(function (x) { if (x.contrato_id == cid) { t[x.status]++; t.n++; } }); t.pct = t.n ? Math.round((t.P + t.R) / t.n * 100) : 0; return t; }
function nomeMes(mes) { return MESES[+mes.slice(5, 7) - 1] + " de " + mes.slice(0, 4); }
function relatorioFreq(a, mes) {
  var t = totais(a.contrato_id), h = horario(a.horario_id), RT = { P: "Presente", F: "Falta", J: "Falta justificada", R: "Reposição" };
  var linhas = FM.regs.filter(function (x) { return x.contrato_id == a.contrato_id; }).map(function (x) { var dd = new Date(x.data + "T12:00:00"); return "<tr><td>" + dmy(x.data) + "</td><td>" + dd.toLocaleDateString("pt-BR", { weekday: "long" }) + "</td><td>" + RT[x.status] + "</td><td>" + esc(x.obs || "") + "</td></tr>"; }).join("");
  return "<p style='text-align:center;margin:0 0 10pt'><b>RELATÓRIO MENSAL DE FREQUÊNCIA</b></p>" +
    "<p style='margin:0 0 6pt'><b>Aluno(a):</b> " + esc(a.aluno) + "<br><b>Responsável:</b> " + esc(a.responsavel || "") + "<br><b>Pacote:</b> " + esc(a.pacote || "") + (h ? "<br><b>Horário:</b> " + esc(nomeHor(h)) : "") + "<br><b>Mês de referência:</b> " + nomeMes(mes) + "</p>" +
    "<table class='t' style='width:100%'><tr><td><b>Presenças</b></td><td><b>Faltas</b></td><td><b>Faltas justificadas</b></td><td><b>Reposições</b></td><td><b>Frequência</b></td></tr><tr><td>" + t.P + "</td><td>" + t.F + "</td><td>" + t.J + "</td><td>" + t.R + "</td><td>" + (t.n ? t.pct + "%" : "") + "</td></tr></table>" +
    "<table class='t' style='width:100%;margin-top:8pt'><tr><td style='width:18%'><b>Data</b></td><td style='width:20%'><b>Dia</b></td><td style='width:20%'><b>Registro</b></td><td><b>Conteúdo / observação</b></td></tr>" + (linhas || "<tr><td colspan='4'>Nenhum registro no mês.</td></tr>") + "</table>" +
    "<p style='text-align:justify;margin:10pt 0 0;font-size:10.5pt'>Registro enviado conforme o item 3.6 do contrato. Não havendo contestação por escrito em até 10 (dez) dias do envio, o registro será considerado aceito. As faltas não justificadas não geram reposição nem desconto, salvo o previsto no contrato.</p>" +
    "<p style='text-align:right'>Betânia/PE, " + dmy(hojeISO()) + ".<br><b>Espaço Pequeno Aprendiz</b></p>";
}
q("#t-fm").addEventListener("click", async function (e) {
  var b = e.target.closest("[data-fm]"); if (!b) return; var cid = b.closest("tr").dataset.c, a = DB.alunos.filter(function (x) { return x.contrato_id == cid; })[0], mes = q("#fm-mes").value;
  var html = relatorioFreq(a, mes);
  if (b.dataset.fm == "ver") return imprimir(documentoHTML(html, { titulo: "Frequência " + nomeMes(mes) + " - " + a.aluno }), "Frequência " + nomeMes(mes) + " - " + a.aluno);
  try {
    b.disabled = true;
    var t = totais(cid), r = await api("comunicado_criar", { tipo: "frequencia", contrato_id: cid, titulo: "Relatório de frequência · " + nomeMes(mes), referencia: mes, documento: html, resumo: t });
    await enviarComunicado(r.id, b.dataset.fm == "wa" ? "whatsapp" : "email", { aluno: a.aluno, responsavel: a.responsavel, responsavel_tel: a.telefone }, appUrl() + "/doc?t=" + r.token, a.telefone, a.responsavel, "frequencia");
    carregarMes();
  } catch (er) { erro(er); }
  b.disabled = false;
});
q("#fm-pdf").onclick = function () {
  var mes = q("#fm-mes").value, al = alunosDo(q("#fm-h").value);
  var rows = al.map(function (a) { var t = totais(a.contrato_id); return "<tr><td>" + esc(a.aluno) + "</td><td>" + t.P + "</td><td>" + t.F + "</td><td>" + t.J + "</td><td>" + t.R + "</td><td>" + (t.n ? t.pct + "%" : "") + "</td></tr>"; }).join("");
  imprimir(documentoHTML("<p style='text-align:center'><b>FREQUÊNCIA DA TURMA · " + nomeMes(mes).toUpperCase() + "</b></p><table class='t' style='width:100%'><tr><td><b>Aluno(a)</b></td><td><b>P</b></td><td><b>F</b></td><td><b>J</b></td><td><b>R</b></td><td><b>%</b></td></tr>" + rows + "</table>", { titulo: "Frequencia_turma_" + mes }), "Frequencia_turma_" + mes);
};

// ===================== horários e vagas =====================
function renderHorarios() {
  var at = DB.horarios.filter(function (h) { return h.ativo; }), cap = at.reduce(function (s, h) { return s + h.capacidade; }, 0), oc = 0;
  at.forEach(function (h) { oc += DB.ocup[h.id] || 0; });
  var esp = DB.pre.filter(function (p) { return p.status == "espera"; }).length, sem = Cs().filter(function (c) { return (c.status == "assinado" || c.status == "enviado") && !c.horario_id; }).length;
  q("#hor-kpis").innerHTML = kpi("hor", at.length, "horários ativos") + kpi("usu", oc + "/" + cap, "vagas ocupadas", cap && oc >= cap ? "alerta" : "ok", cap ? Math.max(0, cap - oc) + " vaga(s) livre(s)" : "") +
    (pode("prematriculas") ? kpi("pre", esp, "na lista de espera", esp ? "am" : "") : "") + (pode("contratos") ? kpi("alerta", sem, "alunos sem horário definido", sem ? "am" : "") : "");
  var edita = pode("vagas"); q("#hor-novo").hidden = !edita;
  q("#t-hor").innerHTML = DB.horarios.length ? DB.horarios.map(function (h) {
    var o = DB.ocup[h.id] || 0, pct = h.capacidade ? Math.min(100, Math.round(o / h.capacidade * 100)) : 0;
    return "<tr" + (h.ativo ? "" : " style='opacity:.55'") + "><td><b>" + esc(h.nome) + "</b><span class='mini'>" + esc([h.hora_ini, h.hora_fim].filter(Boolean).join(" às ")) + (h.ativo ? "" : " · inativo") + "</span></td><td>" + esc(h.dias || "") + "</td>" +
      "<td style='min-width:150px'>" + o + " de " + h.capacidade + (o >= h.capacidade ? " <span class='st venc'>Lotado</span>" : "") + "<div class='barra " + (pct >= 100 ? "cheio" : pct >= 80 ? "quase" : "") + "'><i style='width:" + pct + "%'></i></div></td>" +
      "<td>" + (edita ? "<button class='b3 sm' data-hed='" + h.id + "'>Editar</button>" : "") + "</td></tr>";
  }).join("") : "<tr><td colspan='4' class='vazio'>Nenhum horário cadastrado." + (edita ? " Clique em \"+ Novo horário\"." : "") + "</td></tr>";
  var sel = q("#hor-ver"), sv = sel.value;
  sel.innerHTML = DB.horarios.map(function (h) { return "<option value='" + h.id + "'>" + esc(h.nome) + "</option>"; }).join("") + "<option value='-'>Sem horário definido</option>";
  if (sv) sel.value = sv; renderAlunosHor();
}
function renderAlunosHor() {
  var hv = q("#hor-ver").value, al = alunosDo(hv || "-");
  q("#hor-alunos").innerHTML = DB.alunos.length || !pode("contratos") ? (al.map(function (a) { return "<li><span><b>" + esc(a.aluno) + "</b><span class='mini'>" + esc(a.responsavel || "") + " · " + esc((a.pacote || "").replace("Pequeno Aprendiz ", "")) + "</span></span>" + (pode("contratos") ? "<button class='b3 sm' data-det='" + a.contrato_id + "'>Abrir</button>" : "") + "</li>"; }).join("") || liVazio("Nenhum aluno.")) : liVazio("Nenhum aluno.");
}
q("#hor-ver").onchange = renderAlunosHor;
q("#hor-novo").onclick = function () { formHorario(null); };
q("#t-hor").addEventListener("click", function (e) { var b = e.target.closest("[data-hed]"); if (b) formHorario(horario(b.dataset.hed)); });
function formHorario(h) {
  h = h || { nome: "", dias: "", hora_ini: "", hora_fim: "", capacidade: 10, ativo: true };
  abrirModal("<h3>" + (h.id ? "Editar horário" : "Novo horário") + "</h3><div class='g'><div class='full'><label>Nome da turma</label><input id='h-nome' value='" + esc(h.nome) + "' placeholder='ex.: Tarde A'></div>" +
    "<div class='full'><label>Dias</label><input id='h-dias' value='" + esc(h.dias || "") + "' placeholder='ex.: seg., qua. e sex.'></div>" +
    "<div><label>Início</label><input id='h-ini' type='time' value='" + esc(h.hora_ini || "") + "'></div><div><label>Fim</label><input id='h-fim' type='time' value='" + esc(h.hora_fim || "") + "'></div>" +
    "<div><label>Capacidade (vagas)</label><input id='h-cap' type='number' min='1' value='" + h.capacidade + "'></div><div class='chk' style='align-items:end'><label><input type='checkbox' id='h-at'" + (h.ativo ? " checked" : "") + ">Ativo (aparece na matrícula)</label></div></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button>" + (h.id ? "<button class='b4' id='h-del'>Excluir</button>" : "") + "<button class='b1' id='h-ok'>Salvar</button></div>", true);
  q("#h-ok").onclick = async function () {
    var rec = { nome: q("#h-nome").value.trim(), dias: q("#h-dias").value.trim(), hora_ini: q("#h-ini").value, hora_fim: q("#h-fim").value, capacidade: Math.max(1, +q("#h-cap").value || 1), ativo: q("#h-at").checked };
    if (!rec.nome) return toast("Informe o nome da turma.");
    var r = h.id ? await sb.from("horarios").update(rec).eq("id", h.id) : await sb.from("horarios").insert(rec);
    if (r.error) return erro(r.error); fecharModal(); toast("Horário salvo."); recarregar();
  };
  if (h.id) q("#h-del").onclick = async function () {
    if (DB.ocup[h.id]) return toast("Há alunos neste horário. Desative em vez de excluir.");
    if (!confirm("Excluir este horário?")) return; var r = await sb.from("horarios").delete().eq("id", h.id); if (r.error) return erro(r.error); fecharModal(); recarregar();
  };
}

// ===================== usuários =====================
var USU = [];
async function carregarUsuarios() {
  try { USU = (await api("usuarios_listar")).usuarios; } catch (e) { return erro(e); }
  var ad = await sb.from("admins").select("user_id,cargo_id"); var mapa = {}; (ad.data || []).forEach(function (x) { mapa[x.user_id] = x.cargo_id; }); USU.forEach(function (u) { u.cargo_id = mapa[u.user_id] || null; });
  CARGOS = (await sb.from("cargos").select("*").order("nome")).data || []; renderCargos();
  q("#t-usu").innerHTML = USU.map(function (u) {
    var full = u.papel != "professor", ps = full ? "Tudo" : PERMS.filter(function (p) { return (u.permissoes || {})[p[0]]; }).map(function (p) { return p[1]; }).join(", ") || "Somente o painel";
    var pode2 = !(u.papel == "superadmin" && ME.papel != "superadmin");
    var cg = CARGOS.filter(function (x) { return x.id == u.cargo_id; })[0];
    return "<tr><td><b>" + esc(u.nome || "(sem nome)") + "</b>" + (u.user_id == ME.user_id ? " <span class='st ass'>você</span>" : "") + "<span class='mini'>" + esc(u.email) + "</span></td><td><span class='st " + (u.papel == "superadmin" ? "venc" : u.papel == "admin" ? "ass" : "az") + "'>" + (u.papel == "professor" ? (cg ? esc(cg.nome) : "Personalizado") : NOME_PAPEL[u.papel]) + "</span></td><td style='font-size:13px'>" + esc(ps) + "</td>" +
      "<td>" + (u.ativo ? "<span class='ok-txt'>Ativo</span>" : "<span class='erro-txt'>Desativado</span>") + (u.trocar_senha ? "<span class='mini'>aguardando troca de senha</span>" : "") + "</td><td>" + (pode2 ? "<button class='b3 sm' data-ued='" + u.user_id + "'>Editar</button>" : "") + "</td></tr>";
  }).join("");
}
q("#usu-novo").onclick = function () { formUsuario(null); };
q("#t-usu").addEventListener("click", function (e) { var b = e.target.closest("[data-ued]"); if (b) formUsuario(USU.filter(function (u) { return u.user_id == b.dataset.ued; })[0]); });
function formUsuario(u) {
  var novo = !u; u = u || { nome: "", email: "", papel: "professor", permissoes: { frequencia: true }, ativo: true };
  var opPapel = (ME.papel == "superadmin" ? ["superadmin", "admin"] : ["admin"]).map(function (p) { return "<option value='" + p + "'" + (u.papel == p ? " selected" : "") + ">" + NOME_PAPEL[p] + "</option>"; }).join("") +
    (CARGOS.length ? "<optgroup label='Cargos'>" + CARGOS.map(function (cg) { return "<option value='cargo:" + cg.id + "'" + (u.papel == "professor" && u.cargo_id == cg.id ? " selected" : "") + ">" + esc(cg.nome) + "</option>"; }).join("") + "</optgroup>" : "") +
    "<option value='professor'" + (u.papel == "professor" && !u.cargo_id ? " selected" : "") + ">Personalizado (escolher permissões)</option>";
  if (novo && CARGOS.length) opPapel = opPapel.replace("value='cargo:" + CARGOS[0].id + "'", "value='cargo:" + CARGOS[0].id + "' selected");
  abrirModal("<h3>" + (novo ? "Novo usuário" : "Editar usuário") + "</h3><div class='g'><div><label>Nome</label><input id='uf-nome' value='" + esc(u.nome || "") + "'></div><div><label>E-mail</label><input id='uf-email' type='email' value='" + esc(u.email) + "'" + (novo ? "" : " disabled") + "></div>" +
    "<div><label>Perfil</label><select id='uf-papel'>" + opPapel + "</select></div><div><label>" + (novo ? "Senha provisória (mín. 8)" : "Nova senha provisória (opcional)") + "</label><input id='uf-senha' type='text' autocomplete='off' value='" + (novo ? senhaAleatoria() : "") + "'></div></div>" +
    "<div id='uf-perms' style='margin-top:12px'><label>O que o(a) professor(a) pode ver e fazer</label><div class='perms'>" + PERMS.map(function (p) { return "<label><input type='checkbox' value='" + p[0] + "'" + ((u.permissoes || {})[p[0]] ? " checked" : "") + "><span><b>" + p[1] + "</b><span class='mini'>" + p[2] + "</span></span></label>"; }).join("") + "</div></div>" +
    (novo ? "" : "<div class='chk' style='margin-top:12px'><label><input type='checkbox' id='uf-ativo'" + (u.ativo ? " checked" : "") + ">Usuário ativo (pode entrar no sistema)</label></div>") +
    "<p class='sub' style='margin-top:10px'>Com senha provisória, o usuário é obrigado a criar a própria senha no primeiro acesso. Envie a senha por um canal reservado.</p>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b1' id='uf-ok'>Salvar</button></div>", true);
  function vis() { var pv = q("#uf-papel").value; q("#uf-perms").hidden = pv != "professor"; }
  q("#uf-papel").onchange = vis; vis();
  q("#uf-perms").addEventListener("change", function (e) { if (e.target.value == "financeiro" && e.target.checked) q("#uf-perms input[value=contratos]").checked = true; });
  q("#uf-ok").onclick = async function () {
    var perms = {}; qa("#uf-perms input").forEach(function (i) { perms[i.value] = i.checked; });
    var senha = q("#uf-senha").value.trim();
    try {
      this.disabled = true;
      var pv = q("#uf-papel").value, cargoId = pv.indexOf("cargo:") == 0 ? pv.slice(6) : null;
      if (cargoId) { var cgx = CARGOS.filter(function (x) { return x.id == cargoId; })[0]; perms = Object.assign({}, cgx.permissoes); pv = "professor"; }
      await api("usuario_salvar", { user_id: novo ? null : u.user_id, nome: q("#uf-nome").value.trim(), email: q("#uf-email").value.trim(), papel: pv, permissoes: perms, senha: senha || undefined, ativo: novo ? true : q("#uf-ativo").checked });
      if (pv == "professor") {
        var uid = u.user_id; if (novo) { var lst = (await api("usuarios_listar")).usuarios; var achou = lst.filter(function (x) { return (x.email || "").toLowerCase() == q("#uf-email").value.trim().toLowerCase(); })[0]; uid = achou && achou.user_id; }
        if (uid) { var rc = await sb.rpc("definir_cargo", { p_user: uid, p_cargo: cargoId, p_perms: cargoId ? null : perms }); if (rc.error) throw rc.error; }
      }
      fecharModal(); toast(novo ? "Usuário criado. Informe o e-mail e a senha provisória a ele(a)." : "Usuário atualizado."); carregarUsuarios();
    } catch (e) { this.disabled = false; erro(e); }
  };
}
function senhaAleatoria() { var c = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", r = crypto.getRandomValues(new Uint8Array(10)); for (var i = 0; i < 10; i++) s += c[r[i] % c.length]; return s; }

// ===================== configurações =====================
async function carregarConfig() {
  var ss = q("#sec-sistema"); ss.hidden = ME.papel != "superadmin";
  if (ME.papel == "superadmin") { try { SIS = (await sb.rpc("sistema_status")).data || SIS; } catch (e) { } q("#ss-msg").value = SIS.mensagem || ""; q("#ss-st").innerHTML = SIS.ativo === false ? "<span class='st venc'>Desativado</span>" : "<span class='st ok'>Ativo</span>"; q("#ss-off").hidden = SIS.ativo === false; q("#ss-on").hidden = SIS.ativo !== false; }
  try {
    var c = CFG = await api("cfg_get");
    q("#c-asaas-env").value = c.asaas_env; q("#c-asaas-ok").innerHTML = c.asaas_key_ok ? "<span class='ok-txt'>(configurada)</span>" : "<span class='erro-txt'>(não configurada)</span>";
    q("#c-wh-url").textContent = c.webhook_url; q("#c-wh-token").textContent = c.asaas_webhook_token || "(salve as configurações para gerar)";
    q("#c-smtp-user").value = c.smtp_user; q("#c-smtp-ok").innerHTML = c.smtp_pass_ok ? "<span class='ok-txt'>(configurada)</span>" : "<span class='erro-txt'>(não configurada)</span>";
    q("#c-pix-chave").value = CFGP.pix_chave || ""; q("#c-pix-nome").value = CFGP.pix_nome || ""; q("#c-pix-cid").value = CFGP.pix_cidade || "";
    q("#c-d-irmao").value = CFGP.desc_irmao || "10"; q("#c-d-ind").value = CFGP.desc_indicacao || "5"; q("#c-inat").value = CFGP.inatividade_min || "30";
    q("#c-otp").value = c.otp_minutos || "60"; q("#c-link").value = c.link_dias || "30";
    q("#c-smtp-nome").value = c.smtp_nome; q("#c-app-url").value = c.app_url || location.origin; q("#c-ct-nome").value = c.contratada_nome; q("#c-ct-cpf").value = c.contratada_cpf;
    var m = await sb.from("modelos").select("versao,created_at").order("created_at", { ascending: false }).limit(1);
    q("#c-modelo").innerHTML = m.data && m.data.length ? "Modelo de contrato em uso (painel e link de matrícula): versão <b>" + esc(m.data[0].versao) + "</b>" + (modeloProprio() ? ", com texto editado no sistema." : ", texto original.") : "<span class='erro-txt'>O modelo de contrato ainda não foi publicado (recarregue a página).</span>";
    if (!c.app_url) q("#c-modelo").innerHTML += " <b class='erro-txt'>Salve o endereço do sistema para os links funcionarem.</b>";
  } catch (e) { erro(e); }
}
q("#c-salvar").onclick = async function () {
  try {
    await api("cfg_set", { asaas_env: q("#c-asaas-env").value, asaas_key: q("#c-asaas-key").value, smtp_user: q("#c-smtp-user").value, smtp_pass: q("#c-smtp-pass").value.replace(/\s+/g, ""),
      smtp_nome: q("#c-smtp-nome").value, app_url: q("#c-app-url").value.replace(/\/$/, ""), contratada_nome: q("#c-ct-nome").value, contratada_cpf: q("#c-ct-cpf").value, otp_minutos: q("#c-otp").value, link_dias: q("#c-link").value });
    var pix = { pix_chave: q("#c-pix-chave").value.trim(), pix_nome: pixSemAcento(q("#c-pix-nome").value, 25), pix_cidade: pixSemAcento(q("#c-pix-cid").value, 15) };
    var mudouPix = Object.keys(pix).some(function (k) { return (CFGP[k] || "") != pix[k]; }), pedido = false;
    var linhas = [{ chave: "desc_irmao", valor: String(CC.num(q("#c-d-irmao").value) || 0) }, { chave: "desc_indicacao", valor: String(CC.num(q("#c-d-ind").value) || 0) }, { chave: "inatividade_min", valor: q("#c-inat").value }];
    if (mudouPix && ME.papel != "superadmin") {
      var ap = await sb.from("aprovacoes").insert({ tipo: "pix", descricao: "Alterar dados do PIX para a chave " + pix.pix_chave + " (" + pix.pix_nome + ")", payload: pix, solicitado_por: ME.user_id, email: ME.email }); if (ap.error) throw ap.error; pedido = true;
    } else if (mudouPix) Object.keys(pix).forEach(function (k) { linhas.push({ chave: k, valor: pix[k] }); });
    var pr = await sb.from("config_publica").upsert(linhas); if (pr.error) throw pr.error;
    CFGP.desc_irmao = String(CC.num(q("#c-d-irmao").value) || 0); CFGP.desc_indicacao = String(CC.num(q("#c-d-ind").value) || 0); CFGP.inatividade_min = q("#c-inat").value; if (mudouPix && !pedido) Object.keys(pix).forEach(function (k) { CFGP[k] = pix[k]; }); armarInatividade();
    if (pedido) toast("A mudança do PIX foi enviada para aprovação do administrador do sistema. As demais configurações foram salvas.", 8000);
    q("#c-asaas-key").value = ""; q("#c-smtp-pass").value = ""; await carregarConfig(); window.APP_URL = CFG.app_url || location.origin; if (!pedido) toast("Configurações salvas.");
  } catch (e) { erro(e); }
};
q("#c-smtp-teste").onclick = async function () { try { await api("smtp_teste", {}); toast("E-mail de teste enviado para o seu e-mail de login."); } catch (e) { erro(e); } };

// ===================== assinatura presencial =====================
function formPresencial(id) {
  var c = contrato(id), d = c.dados || {}, feitos = assDe(id).map(function (x) { return x.papel; });
  var falt = papeis(c).filter(function (p) { return feitos.indexOf(p) < 0; });
  var nomeP = function (p) { return p == "contratante1" ? d.c1_nome : p == "contratante2" ? d.c2_nome : (CFG.contratada_nome || "Sara Raquel de Lima Rozendo"); };
  abrirModal("<h3>Assinatura presencial</h3><p class='sub'>Use quando as partes assinaram a via impressa na escola. O sistema registra a assinatura física, trava o texto e gera o código de verificação.</p>" +
    "<div class='g'><div><label>Data em que a via foi assinada</label><input type='date' id='pr-data' value='" + hojeISO() + "'></div>" +
    "<div><label>Foto ou digitalização da página de assinaturas (opcional)</label><input type='file' id='pr-img' accept='image/*' capture='environment'></div></div>" +
    "<div class='chk' style='margin-top:12px;flex-direction:column;align-items:flex-start'>" + falt.map(function (p) { return "<label><input type='checkbox' class='pr-p' checked disabled>" + PAPEL[p] + ": " + esc(nomeP(p) || "") + "</label>"; }).join("") +
    "</div><div class='resumo' style='margin-top:12px'><div class='chk' style='padding:0'><label><input type='checkbox' id='pr-pg'>O contratante pagou a " + (c.forma == "vista" ? "matrícula (valor à vista)" : "1ª parcela") + " no ato da assinatura: <b>R$ " + brl(c.forma == "vista" ? c.valor_total : c.valor_parcela) + "</b></label></div>" +
    "<div id='pr-pg-box' hidden style='margin-top:8px;max-width:300px'><label>Forma de pagamento</label><select id='pr-forma'>" + FORMAS_PG.map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select></div></div>" +
    "<div class='chk' style='margin-top:12px'><label><input type='checkbox' id='pr-ok'>Confirmo que as pessoas acima assinaram a via em papel deste contrato e que ela está arquivada na escola.</label></div>" +
    "<div class='aviso'>Imprima o contrato pelo botão PDF antes, colha as assinaturas (e das testemunhas, se houver) e guarde a via original. Depois de registrado, o texto não pode mais ser alterado.</div>" +
    "<div class='acoes'><button class='b3' data-fechar>Cancelar</button><button class='b3' id='pr-pdf'>Imprimir a via para assinar</button><button class='b1' id='pr-go'>Registrar assinatura presencial</button></div>", true);
  q("#pr-pg").onchange = function () { q("#pr-pg-box").hidden = !this.checked; };
  q("#pr-pdf").onclick = function () { imprimir(documentoHTML(c.documento || CC.renderizar(BODY, d), { titulo: tituloArq(c.aluno) }), tituloArq(c.aluno)); };
  q("#pr-go").onclick = async function () {
    if (!q("#pr-ok").checked) return toast("Marque a confirmação para continuar.");
    var b = this; b.disabled = true;
    try {
      var img = await imagemReduzida(q("#pr-img").files[0]);
      var r = await api("assinar_presencial", { id: id, data: q("#pr-data").value, imagem: img });
      if (q("#pr-pg").checked) { try { await api("primeira_paga", { contrato_id: id, data: q("#pr-data").value, forma: q("#pr-forma").value }, "caixa"); r.pago = true; } catch (e2) { toast("Assinatura registrada, mas o pagamento não: " + e2.message, 8000); } }
      await recarregar(); EDIT = null; abrirDetalhe(id);
      if (!r.pago || r.status != "assinado") toast(r.status == "assinado" ? "Contrato registrado como assinado presencialmente." + (CFG.asaas_key_ok ? " As cobranças foram geradas no Asaas." : "") : "Assinatura registrada.");
      else toast("Contrato assinado e 1ª parcela registrada no caixa. O contrato já está válido.");
    } catch (e) { b.disabled = false; erro(e); }
  };
}
function imagemReduzida(file) {
  return new Promise(function (ok, falha) {
    if (!file) return ok("");
    var fr = new FileReader(); fr.onerror = falha;
    fr.onload = function () { var im = new Image(); im.onerror = function () { falha(new Error("Não foi possível ler a imagem.")); };
      im.onload = function () { var k = Math.min(1, 1400 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        var x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
        var qd = 0.75, out = cv.toDataURL("image/jpeg", qd); while (out.length > 850000 && qd > 0.3) { qd -= 0.1; out = cv.toDataURL("image/jpeg", qd); } ok(out); };
      im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

// ===================== editor de texto (contrato e modelo) =====================
var CAMPOS = { C1_NOME: "Nome do contratante 1", C1_CPF: "CPF do contratante 1", C1_RG: "RG do contratante 1", C1_QUALIF: "Qualificação do contratante 1", C1_END: "Endereço do contratante 1", C1_TEL: "Telefone do contratante 1", C1_EMAIL: "E-mail do contratante 1",
  C2_NOME: "Nome do contratante 2", C2_CPF: "CPF do contratante 2", AL_NOME: "Nome do aluno", AL_NASC: "Nascimento do aluno", AL_ANO: "Ano escolar", AL_ESCOLA: "Escola regular", PACOTE: "Nome do pacote", VTOTAL: "Valor total", VEXT: "Valor por extenso",
  NPARC: "Nº de parcelas", VPARC: "Valor da parcela", DIAVENC: "Dia do vencimento", MES_INI: "Mês da 1ª parcela", MES_FIM: "Mês da última parcela", DIA: "Dia da assinatura", MES: "Mês da assinatura", ANO: "Ano da assinatura", RL_NOME: "Responsável legal", RL_CPF: "CPF do responsável legal" };
function editorTexto(o) {
  var campos = (MODELO.body.match(/\[\[([A-Z0-9_]+)\]\]/g) || []).map(function (t) { return t.slice(2, -2); }).filter(function (t, i, l) { return l.indexOf(t) == i; });
  abrirModal("<div style='display:flex;justify-content:space-between;align-items:center;gap:10px'><h3>" + esc(o.titulo) + "</h3><span><button class='b3 sm' data-fechar>Cancelar</button> <button class='b1 sm' id='ed-ok'>Salvar texto</button></span></div>" +
    (o.aviso ? "<div class='aviso'>" + o.aviso + "</div>" : "<p class='sub'>Clique no texto para editar. Use a barra para formatar. As mudanças valem só para este documento.</p>") +
    "<div class='editor-tb'><button type='button' data-cmd='bold'><b>N</b></button><button type='button' data-cmd='italic'><i>I</i></button><button type='button' data-cmd='underline'><u>S</u></button>" +
    "<button type='button' data-cmd='justifyFull'>Justificar</button><button type='button' data-cmd='justifyCenter'>Centralizar</button><button type='button' data-cmd='insertParagraph'>Novo parágrafo</button><button type='button' data-cmd='removeFormat'>Limpar formato</button>" +
    "<button type='button' data-cmd='undo'>Desfazer</button><button type='button' data-cmd='redo'>Refazer</button>" +
    (o.campos ? "<select id='ed-campo'><option value=''>Inserir campo automático...</option>" + campos.map(function (t) { return "<option value='" + t + "'>" + esc(CAMPOS[t] || t) + "</option>"; }).join("") + "</select>" : "") + "</div>" +
    "<div class='editor' id='ed' contenteditable='true' spellcheck='true'></div>", false);
  q("#modal-box").classList.add("largo");
  var ed = q("#ed"); ed.innerHTML = o.html;
  q(".editor-tb").addEventListener("mousedown", function (e) { if (e.target.closest("button")) e.preventDefault(); });
  q(".editor-tb").addEventListener("click", function (e) { var b = e.target.closest("[data-cmd]"); if (!b) return; ed.focus(); document.execCommand(b.dataset.cmd, false, null); });
  ed.addEventListener("paste", function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData("text/plain"); document.execCommand("insertText", false, t); });
  var sel = q("#ed-campo"); if (sel) sel.onchange = function () { if (!sel.value) return; ed.focus(); document.execCommand("insertText", false, "[[" + sel.value + "]]"); sel.value = ""; };
  q("#ed-ok").onclick = async function () { var b = this; b.disabled = true; try { await o.salvar(limparHTML(ed.innerHTML)); } catch (e) { b.disabled = false; erro(e); } };
}
q("#c-modelo-ed").onclick = function () {
  editorTexto({ titulo: "Modelo do contrato (versão " + BODY_VER + ")", html: BODY, campos: true,
    aviso: "Este é o modelo usado em todos os contratos novos, inclusive no link de matrícula. Os trechos entre [[ ]] são preenchidos automaticamente: não apague esses códigos. Contratos já enviados ou assinados não mudam.",
    salvar: async function (h) {
      var faltam = ["C1_NOME", "C1_CPF", "AL_NOME", "VTOTAL", "PACOTE"].filter(function (t) { return h.indexOf("[[" + t + "]]") < 0; });
      if (faltam.length && !confirm("O novo texto não tem os campos " + faltam.map(function (t) { return CAMPOS[t] || t; }).join(", ") + ". Salvar mesmo assim?")) return;
      var ver = "editado-" + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
      var r = await sb.from("modelos").insert({ versao: ver, body: h }); if (r.error) throw r.error;
      await carregarModelo(); fecharModal(); carregarConfig(); toast("Modelo salvo (versão " + ver + "). Os próximos contratos usam o novo texto.");
    } });
};
q("#c-modelo-rest").onclick = async function () {
  if (!confirm("Voltar ao texto original do contrato para os próximos contratos?")) return;
  var r = await sb.from("modelos").insert({ versao: MODELO.versao + "-r" + Date.now().toString(36), body: MODELO.body }); if (r.error) return erro(r.error);
  await carregarModelo(); carregarConfig(); toast("Modelo original restaurado.");
};

ligarEmergencia(f);
