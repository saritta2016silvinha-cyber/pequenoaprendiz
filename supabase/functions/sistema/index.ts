import { db, asaasFetch, smtpEnviar, smtpVerificar, smtpAnexo } from "./segredos.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Err extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }
const NOME = "Espaço Pequeno Aprendiz";
const brl = (n: number) => "R$ " + Number(n || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const dt = (s: string) => s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Recife" }) : "";
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function cfg(keys: string[]) { const { data } = await db.from("config").select("chave,valor").in("chave", keys); const o: Record<string, string> = {}; (data || []).forEach((r: any) => (o[r.chave] = r.valor)); return o; }
function aal(jwt: string) { try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || "aal1"; } catch { return "aal1"; } }

async function superadmin(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Err("Não autenticado.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Err("Sessão expirada. Entre novamente.", 401);
  const { data: a } = await db.from("admins").select("*").eq("user_id", data.user.id).maybeSingle();
  if (!a || !a.ativo || a.papel !== "superadmin") throw new Err("Somente o administrador do sistema.", 403);
  const fatores = (data.user.factors || []).filter((f: any) => f.status === "verified");
  if (fatores.length && aal(jwt) !== "aal2") throw new Err("Confirme a verificação em duas etapas para continuar.", 401);
  return a;
}
async function cronOk(req: Request) {
  const t = req.headers.get("x-cron") || "";
  const c = await cfg(["cron_token"]);
  return !!c.cron_token && t.length > 20 && t === c.cron_token;
}
async function destino() {
  const { data: s } = await db.from("seguranca").select("*").eq("id", 1).maybeSingle();
  if (s?.alertas_email) return { s, para: s.alertas_email };
  const { data: sup } = await db.from("admins").select("email").eq("papel", "superadmin").eq("ativo", true);
  return { s, para: (sup || []).map((x: any) => x.email).join(",") };
}
async function mail(para: string, assunto: string, html: string, anexo?: { nome: string; conteudo: string }) {
  const c = await cfg(["smtp_user", "smtp_pass", "smtp_nome"]);
  if (!c.smtp_user || !c.smtp_pass) throw new Err("O e-mail de envio (Gmail) não está configurado.");
  if (!para) throw new Err("Sem destinatário para o envio.");
  if (anexo) await smtpAnexo(c.smtp_user, c.smtp_pass, c.smtp_nome || NOME, para, assunto, html, anexo.nome, anexo.conteudo);
  else await smtpEnviar(c.smtp_user, c.smtp_pass, c.smtp_nome || NOME, para, assunto, html);
}
async function log(tipo: string, detalhe: string, ok = true) { await db.from("backups_log").insert({ tipo, detalhe, ok }); }
const caixa = (t: string, corpo: string) => `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;border:1px solid #e3def0;border-radius:10px;overflow:hidden"><div style="background:#5b3f9e;color:#fff;padding:14px 18px;font-weight:bold">${NOME} · ${esc(t)}</div><div style="padding:16px 18px;font-size:14px;color:#222">${corpo}</div></div>`;

async function testeAsaas() {
  const c = await cfg(["asaas_key", "asaas_env"]);
  if (!c.asaas_key) return { ok: false, msg: "Chave não configurada" };
  const base = c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  const t0 = Date.now();
  const r = await asaasFetch(base, c.asaas_key, "/finance/balance", "GET");
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, msg: j.errors?.map((e: any) => e.description).join("; ") || "Erro " + r.status, ambiente: c.asaas_env || "sandbox" };
  return { ok: true, msg: "Conectado", ambiente: c.asaas_env === "producao" ? "produção" : "sandbox (testes)", saldo: j.balance, ms: Date.now() - t0 };
}
async function testeEmail() {
  const c = await cfg(["smtp_user", "smtp_pass"]);
  if (!c.smtp_user || !c.smtp_pass) return { ok: false, msg: "E-mail não configurado" };
  const t0 = Date.now();
  try { await smtpVerificar(c.smtp_user, c.smtp_pass); return { ok: true, msg: "Conectado", conta: c.smtp_user, ms: Date.now() - t0 }; }
  catch (e) { return { ok: false, msg: "Falha no login do Gmail: " + (e instanceof Error ? e.message : String(e)).slice(0, 120) }; }
}

async function enviarAlertas() {
  const { s, para } = await destino();
  const { data: al } = await db.from("alertas").select("*").is("enviado_em", null).order("em").limit(50);
  if (!al?.length) return { enviados: 0 };
  if (s && s.alertas_ativos === false) { await db.from("alertas").update({ enviado_em: new Date().toISOString() }).in("id", al.map((x: any) => x.id)); return { enviados: 0, desligado: true }; }
  const linhas = al.map((x: any) => `<tr><td style="padding:6px;border-bottom:1px solid #eee;white-space:nowrap">${dt(x.em)}</td><td style="padding:6px;border-bottom:1px solid #eee">${esc(x.titulo)}${x.detalhe?.ip ? `<br><small style="color:#777">IP ${esc(x.detalhe.ip)}</small>` : ""}</td></tr>`).join("");
  await mail(para, (al.length === 1 ? "Alerta de segurança: " + al[0].titulo : al.length + " alertas de segurança") + " · " + NOME,
    caixa("Alertas de segurança", `<p>Ocorrências registradas no sistema:</p><table style="width:100%;border-collapse:collapse;font-size:13px">${linhas}</table><p style="color:#777;font-size:12px">Veja os detalhes em Sistema › Segurança no painel. Se não reconhece alguma ação, encerre as sessões do usuário e troque a senha.</p>`));
  await db.from("alertas").update({ enviado_em: new Date().toISOString() }).in("id", al.map((x: any) => x.id));
  return { enviados: al.length };
}
async function backupEmail(manual = false) {
  const { s, para } = await destino();
  if (!manual && !s?.backup_semanal) return { pulado: true };
  const { data, error } = await db.rpc("backup_dados");
  if (error) throw new Err(error.message);
  const txt = JSON.stringify(data);
  const dia = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  const n = Object.entries((data as any).dados).map(([k, v]: any) => `${k}: ${v.length}`).join(" · ");
  await mail(para, "Backup " + (manual ? "" : "semanal ") + dia + " · " + NOME, caixa("Backup dos dados", `<p>Segue em anexo o backup completo do sistema gerado em ${dt(new Date().toISOString())}.</p><p style="font-size:12px;color:#555">${esc(n)}</p><p style="font-size:12px;color:#777">Guarde este arquivo em local seguro (ele contém dados pessoais dos alunos e responsáveis). Para restaurar, use Sistema › Saúde do sistema › Restaurar backup.</p>`), { nome: `backup-pequeno-aprendiz-${dia}.json`, conteudo: txt });
  await log("backup_email", "enviado para " + para + " (" + Math.round(txt.length / 1024) + " KB)");
  return { ok: true, kb: Math.round(txt.length / 1024) };
}
function mesAnterior() {
  const h = new Date(Date.now() - 3 * 3600_000); const ini = new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth() - 1, 1)); const fim = new Date(Date.UTC(h.getUTCFullYear(), h.getUTCMonth(), 0));
  return [ini.toISOString().slice(0, 10), fim.toISOString().slice(0, 10)];
}
async function relatorioEmail(manual: boolean, ini?: string, fim?: string) {
  const { s, para } = await destino();
  if (!manual && !s?.relatorio_mensal) return { pulado: true };
  if (!ini || !fim) [ini, fim] = mesAnterior();
  const { data: r, error } = await db.rpc("relatorio_governanca", { p_ini: ini, p_fim: fim });
  if (error) throw new Err(error.message);
  const R: any = r; const F = R.fin;
  const tab = (cab: string[], ls: string[][]) => `<table style="width:100%;border-collapse:collapse;font-size:12px;margin:6px 0 14px"><tr>${cab.map((c) => `<th style="text-align:left;background:#f3effa;padding:5px">${c}</th>`).join("")}</tr>${ls.length ? ls.map((l) => `<tr>${l.map((c) => `<td style="padding:5px;border-bottom:1px solid #eee">${esc(c)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${cab.length}" style="padding:5px;color:#888">Nada no período.</td></tr>`}</table>`;
  const corpo = `<p>Período: <b>${ini.split("-").reverse().join("/")}</b> a <b>${fim.split("-").reverse().join("/")}</b>.</p>
<h3 style="font-size:14px">Situação financeira</h3>${tab(["Previsto", "Recebido", "Em atraso", "Despesas", "Resultado"], [[brl(F.previsto), brl(F.recebido), brl(F.em_atraso), brl(F.despesas), brl(F.recebido - F.despesas)]])}
<p style="font-size:12px">Contratos assinados no período: ${F.contratos_assinados} · Rescisões: ${F.rescisoes}</p>
<h3 style="font-size:14px">Acessos por usuário</h3>${tab(["Usuário", "Acessos", "Aparelhos", "Último"], R.acessos.map((x: any) => [x.usuario, String(x.total), String(x.aparelhos), dt(x.ultimo)]))}
<h3 style="font-size:14px">Ações sensíveis</h3>${tab(["Data", "Ocorrência"], R.sensiveis.map((x: any) => [dt(x.em), x.titulo]))}
<h3 style="font-size:14px">Mudanças de configuração</h3>${tab(["Data", "Usuário", "Área", "Ação"], R.config.map((x: any) => [dt(x.em), x.usuario, x.tabela, x.operacao]))}
<p style="font-size:12px;color:#777">O relatório completo em PDF pode ser gerado a qualquer momento em Sistema › Auditoria › Relatório de governança.</p>`;
  await mail(para, "Relatório mensal de governança " + ini.slice(5, 7) + "/" + ini.slice(0, 4) + " · " + NOME, caixa("Relatório de governança", corpo));
  await log("relatorio", "enviado para " + para + " (" + ini + " a " + fim + ")");
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let acao = "";
  try {
    const b = await req.json().catch(() => ({}));
    acao = String(b.acao || "");
    if (await cronOk(req)) {
      if (acao === "ping") { await log("keepalive", "rotina diária"); return json({ ok: true }); }
      if (acao === "alertas_enviar") return json(await enviarAlertas());
      if (acao === "backup_semanal") return json(await backupEmail(false));
      if (acao === "relatorio_mensal") return json(await relatorioEmail(false));
      throw new Err("Ação desconhecida.");
    }
    await superadmin(req);
    if (acao === "saude") {
      const [info, as, em] = await Promise.all([db.rpc("saude_info"), testeAsaas().catch((e) => ({ ok: false, msg: String(e) })), b.testar_email ? testeEmail() : Promise.resolve(null)]);
      if (info.error) throw new Err(info.error.message);
      const { data: jobs } = await db.rpc("rotinas_status");
      return json({ ok: true, info: info.data, asaas: as, email: em, rotinas: jobs || [], agora: new Date().toISOString() });
    }
    if (acao === "teste_asaas") return json(await testeAsaas());
    if (acao === "teste_email") {
      const r = await testeEmail();
      if (r.ok && b.enviar) { const { para } = await destino(); await mail(para, "Teste de e-mail · " + NOME, caixa("Teste", "<p>O envio de e-mails do sistema está funcionando.</p>")); return json({ ...r, enviado_para: para }); }
      return json(r);
    }
    if (acao === "backup_email") return json(await backupEmail(true));
    if (acao === "relatorio_email") return json(await relatorioEmail(true, b.ini, b.fim));
    if (acao === "alertas_enviar") return json(await enviarAlertas());
    throw new Err("Ação desconhecida.");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    try { await db.from("erros").insert({ origem: "servidor: sistema/" + acao, mensagem: msg.slice(0, 500), user_id: null }); } catch { /* sem registro */ }
    return json({ erro: msg }, e instanceof Err ? e.s : 500);
  }
});
