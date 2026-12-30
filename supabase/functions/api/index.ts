import { db, SB_URL, asaasFetch, smtpEnviar } from "./segredos.ts";
import "./core_puro.js";
// deno-lint-ignore no-explicit-any
const CC: any = (globalThis as any).ContratoCore;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, asaas-access-token",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Err extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }

const enc = new TextEncoder();
async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const rand = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const ipOf = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "";
const fmtCpf = (c: string) => { const d = digits(c); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : c; };
const maskCpf = (c: string) => { const d = digits(c); return d.length === 11 ? "***." + d.slice(3, 6) + "." + d.slice(6, 9) + "-**" : ""; };
const maskEmail = (e: string) => { const [u, d] = String(e || "").split("@"); return d ? u.slice(0, 2) + "***@" + d : ""; };
const maskIp = (ip: string) => ip ? ip.replace(/(\d+)\.(\d+)$/, "x.x").replace(/:[0-9a-f]+:[0-9a-f]+$/i, ":x:x") : "";
const hoje = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
const pad = (n: number) => String(n).padStart(2, "0");
const esc = (v: unknown) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const PAPEL: Record<string, string> = { contratante1: "Contratante 1", contratante2: "Contratante 2", contratada: "Contratada" };
const EMPRESA = "SARA RAQUEL DE LIMA ROZENDO, nome fantasia ESPAÇO PEQUENO APRENDIZ, CNPJ nº 64.267.020/0001-06, com sede no Sítio Marianos/Vila São Caetano, nº 88, CEP 56670-000, Betânia/PE";

async function cfg(keys: string[]) {
  const { data } = await db.from("config").select("chave,valor").in("chave", keys);
  const o: Record<string, string> = {};
  (data || []).forEach((r: any) => (o[r.chave] = r.valor));
  return o;
}
async function evento(contrato_id: string | null, tipo: string, detalhe: unknown, ip = "") {
  await db.from("eventos").insert({ contrato_id, tipo, detalhe, ip });
}
async function prazos() {
  const c = await cfg(["otp_minutos", "link_dias"]);
  const min = Math.min(1440, Math.max(5, parseInt(c.otp_minutos || "60") || 60));
  const dias = Math.min(180, Math.max(1, parseInt(c.link_dias || "30") || 30));
  return { min, dias, expira: new Date(Date.now() + dias * 86400_000).toISOString() };
}
function textoMin(m: number) { return m % 1440 === 0 ? (m / 1440) + " dia(s)" : m % 60 === 0 ? (m / 60) + (m === 60 ? " hora" : " horas") : m + " minutos"; }
function venc2027(mes: number, dia: number) { const ult = new Date(Date.UTC(2027, mes, 0)).getUTCDate(); return `2027-${pad(mes)}-${pad(Math.min(dia, ult))}`; }
async function appUrl() {
  const c = await cfg(["app_url"]);
  if (!c.app_url) throw new Err("Configure o endereço do sistema em Configurações.");
  return c.app_url.replace(/\/$/, "");
}

type Membro = { user_id: string; nome: string; email: string; papel: string; permissoes: Record<string, boolean>; ativo: boolean; trocar_senha: boolean; full: boolean };
async function membro(req: Request, perm?: string | string[]): Promise<Membro> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Err("Não autenticado.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Err("Sessão expirada. Entre novamente.", 401);
  const { data: a } = await db.from("admins").select("*").eq("user_id", data.user.id).maybeSingle();
  if (!a || !a.ativo) throw new Err("Usuário sem acesso.", 403);
  const full = a.papel === "superadmin" || a.papel === "admin";
  const perms = perm ? (Array.isArray(perm) ? perm : [perm]) : [];
  if (perms.length && !full && !perms.some((p) => a.permissoes?.[p])) throw new Err("Seu usuário não tem permissão para esta ação.", 403);
  return { ...a, full } as Membro;
}
async function adminTotal(req: Request) {
  const m = await membro(req);
  if (!m.full) throw new Err("Apenas administradores.", 403);
  return m;
}

async function contratoPor(campo: string, valor: string) {
  const { data } = await db.from("contratos").select("*").eq(campo, valor).maybeSingle();
  if (!data) throw new Err("Contrato não encontrado.", 404);
  return data;
}
function papeisNecessarios(c: any) {
  const p = ["contratante1"];
  if (String(c.dados?.c2_nome || "").trim()) p.push("contratante2");
  p.push("contratada");
  return p;
}
function signatario(c: any, papel: string) {
  const d = c.dados || {};
  if (papel === "contratante1") return { nome: d.c1_nome, cpf: d.c1_cpf, email: d.c1_email, tel: d.c1_tel };
  if (papel === "contratante2") return { nome: d.c2_nome, cpf: d.c2_cpf, email: d.c2_email, tel: d.c2_tel };
  return null;
}
async function canonico(c: any, ass: any[]) {
  const lista = [...ass].sort((a, b) => a.papel.localeCompare(b.papel)).map((a) => ({
    papel: a.papel, nome: a.nome, cpf: a.cpf, email: a.email, metodo: a.metodo, ip: a.ip,
    assinado_em: new Date(a.assinado_em).toISOString(), imagem_hash: a.imagem_hash, documento_hash: a.documento_hash,
  }));
  return JSON.stringify({ codigo: c.codigo, documento_hash: c.documento_hash, assinaturas: lista });
}

// ---------------- e-mail ----------------
async function email(para: string, assunto: string, html: string) {
  const c = await cfg(["smtp_user", "smtp_pass", "smtp_nome"]);
  if (!c.smtp_user || !c.smtp_pass || !para) return false;
  await smtpEnviar(c.smtp_user, c.smtp_pass, c.smtp_nome || "Espaço Pequeno Aprendiz", para, assunto, html);
  return true;
}
async function enviarCopia(c: any) {
  const url = await appUrl();
  let n = 0;
  for (const p of ["contratante1", "contratante2"]) {
    const s = signatario(c, p);
    if (!s?.nome || !s.email) continue;
    const ok = await email(s.email, (c.tipo === "aditivo" ? "Termo aditivo" : "Contrato") + " assinado · Espaço Pequeno Aprendiz",
      `<p>Olá, ${esc(s.nome)}.</p><p>Segue o link para ver e baixar a sua via ${c.tipo === "aditivo" ? "do termo aditivo" : "do contrato"} do(a) aluno(a) <b>${esc(c.aluno)}</b>, com o manifesto das assinaturas:</p>
       <p><a href="${url}/assinar?t=${c.token}">${url}/assinar?t=${c.token}</a></p>
       <p>Código de verificação: <b>${c.codigo}</b> (${url}/verificar?c=${c.codigo})</p><p>Espaço Pequeno Aprendiz</p>`).catch(() => false);
    if (ok) n++;
  }
  return n;
}

// ---------------- Asaas ----------------
async function asaas(path: string, method = "GET", body?: unknown) {
  const c = await cfg(["asaas_key", "asaas_env"]);
  if (!c.asaas_key) throw new Err("A chave da API do Asaas não foi configurada (Configurações).");
  const base = c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  const r = await asaasFetch(base, c.asaas_key, path, method, body);
  const t: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err("Asaas: " + (t.errors?.map((e: any) => e.description).join("; ") || "erro " + r.status));
  return t;
}
const PAGO = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"];
async function upsertParcelaAsaas(contrato_id: string, p: any, numero: number) {
  await db.from("parcelas").upsert({
    contrato_id, numero, vencimento: p.dueDate, valor: p.value,
    status: PAGO.includes(p.status) ? "pago" : (p.deleted || p.status === "REFUNDED" ? "cancelado" : "pendente"),
    pago_em: PAGO.includes(p.status) ? (p.clientPaymentDate || p.paymentDate || null) : null,
    forma_pgto: PAGO.includes(p.status) ? p.billingType : null,
    asaas_payment_id: p.id, link_pagamento: p.invoiceUrl || p.bankSlipUrl || null,
  }, { onConflict: "asaas_payment_id" });
}
async function gerarCobrancas(c: any, por: string, ip = "") {
  const { data: ex } = await db.from("parcelas").select("id").eq("contrato_id", c.id).not("asaas_payment_id", "is", null);
  if (ex && ex.length) throw new Err("As cobranças deste contrato já foram geradas no Asaas. Use \"Atualizar\".");
  const d = c.dados || {};
  const cpf = digits(d.c1_cpf);
  if (!cpf) throw new Err("Informe o CPF do Contratante 1.");
  let cust = (await asaas("/customers?cpfCnpj=" + cpf)).data?.[0];
  if (!cust) cust = await asaas("/customers", "POST", { name: d.c1_nome, cpfCnpj: cpf, email: d.c1_email || undefined, mobilePhone: digits(d.c1_tel) || undefined, externalReference: c.codigo });
  const desc = `Pacote anual 2027 (${c.pacote}) · aluno(a) ${c.aluno} · contrato ${c.codigo}`;
  let pays: any[] = [];
  if (c.forma === "vista") {
    const due = d.dt_vista && d.dt_vista >= hoje() ? d.dt_vista : new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
    pays = [await asaas("/payments", "POST", { customer: cust.id, billingType: "UNDEFINED", value: Number(c.valor_total), dueDate: due, description: desc, externalReference: c.codigo })];
  } else {
    let due = venc2027((c.mes_ini ?? 0) + 1, c.dia_venc || 10);
    if (due < hoje()) due = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
    const p = await asaas("/payments", "POST", { customer: cust.id, billingType: "UNDEFINED", dueDate: due, installmentCount: c.n_parcelas,
      installmentValue: Number(c.valor_parcela), description: desc, externalReference: c.codigo });
    pays = p.installment ? (await asaas("/payments?installment=" + p.installment + "&limit=100")).data : [p];
    await db.from("contratos").update({ asaas_ref: p.installment || p.id }).eq("id", c.id);
  }
  await db.from("contratos").update({ asaas_customer_id: cust.id }).eq("id", c.id);
  await db.from("parcelas").delete().eq("contrato_id", c.id).is("asaas_payment_id", null).eq("status", "pendente");
  pays.sort((x, y) => String(x.dueDate).localeCompare(String(y.dueDate)));
  for (let i = 0; i < pays.length; i++) await upsertParcelaAsaas(c.id, pays[i], pays[i].installmentNumber || i + 1);
  await evento(c.id, "cobrancas_asaas", { por, quantidade: pays.length }, ip);
  return pays.length;
}

// ---------------- conclusão ----------------
async function aplicarAditivo(ad: any, ip: string) {
  const a = ad.aditivo || {};
  const pai = await contratoPor("id", ad.pai_id);
  const inicio = `2027-${pad(a.mes_inicio + 1)}-01`;
  const { data: ps } = await db.from("parcelas").select("*").eq("contrato_id", pai.id).eq("status", "pendente").gte("vencimento", inicio);
  for (const p of ps || []) {
    if (p.asaas_payment_id) {
      try { await asaas("/payments/" + p.asaas_payment_id, "POST", { value: a.novo_valor_parcela }); }
      catch (e) { await evento(pai.id, "erro_asaas", { msg: String(e), parcela: p.numero }, ip); }
    }
    await db.from("parcelas").update({ valor: a.novo_valor_parcela }).eq("id", p.id);
  }
  const { data: todas } = await db.from("parcelas").select("valor,status").eq("contrato_id", pai.id).neq("status", "cancelado");
  const total = (todas || []).reduce((s: number, p: any) => s + Number(p.valor), 0);
  await db.from("contratos").update({ pacote: a.novo_pacote, valor_parcela: a.novo_valor_parcela, valor_total: total || pai.valor_total,
    dados: { ...pai.dados, pacote_atual: String(a.pacote_idx) } }).eq("id", pai.id);
  await evento(pai.id, "aditivo_aplicado", { aditivo: ad.codigo, pacote: a.novo_pacote, parcelas: (ps || []).length }, ip);
}
async function finalizar(c: any, ip: string) {
  const { data: ass } = await db.from("assinaturas").select("*").eq("contrato_id", c.id);
  const feitos = new Set((ass || []).map((a: any) => a.papel));
  const faltam = papeisNecessarios(c).filter((p) => !feitos.has(p));
  if (faltam.length) return { status: c.status, faltam };
  const hash = await sha256(await canonico(c, ass || []));
  await db.from("contratos").update({ status: "assinado", hash_final: hash, assinado_em: new Date().toISOString() }).eq("id", c.id);
  await evento(c.id, "contrato_assinado", { hash_final: hash }, ip);
  if (c.tipo === "aditivo") await aplicarAditivo(c, ip);
  try { const n = await enviarCopia({ ...c, status: "assinado" }); if (n) await evento(c.id, "copia_email", { quantidade: n }, ip); } catch (_) { /* sem e-mail configurado */ }
  return { status: "assinado", faltam: [], hash_final: hash };
}

// ---------------- matrícula pública ----------------
const CHAVE_OK = /^(c[12]_(nome|nac|civil|prof|rg|org|cpf|tel|email|end|cep|cid|vinc|vinc_outro)|al_(nome|nasc|ano|escola|turno)|pacote|forma|nparc|diavenc|mes_ini|dt_vista|rl_(nome|cpf|vinc)|img|saida|s_(alerg|restr|medc|cond|plano|emerg1|emerg2)|m[12]_(nome|dose|hora|per)|au[123]_(nome|doc|vinc|tel)|horario_id)$/;
function limparDados(o: any) {
  const d: Record<string, unknown> = {};
  for (const k of Object.keys(o || {})) if (CHAVE_OK.test(k)) d[k] = String(o[k] ?? "").slice(0, 200);
  d["#rl_mesmo"] = o?.["#rl_mesmo"] !== false;
  d["#s_saudavel"] = !!o?.["#s_saudavel"];
  return d;
}
async function modeloBody() {
  const { data } = await db.from("modelos").select("body").order("created_at", { ascending: false }).limit(1);
  if (!data?.length) throw new Err("O sistema ainda está sendo configurado. Tente novamente mais tarde.");
  return data[0].body as string;
}
async function ocupacao() {
  const { data } = await db.from("contratos").select("horario_id").eq("tipo", "contrato").in("status", ["rascunho", "enviado", "assinado"]).not("horario_id", "is", null);
  const o: Record<string, number> = {};
  (data || []).forEach((r: any) => (o[r.horario_id] = (o[r.horario_id] || 0) + 1));
  return o;
}
function camposContrato(d: any, c: any) {
  return {
    aluno: d.al_nome, responsavel: d.c1_nome, responsavel_cpf: d.c1_cpf, responsavel_email: d.c1_email || null, responsavel_tel: d.c1_tel,
    responsavel2: d.c2_nome || null, responsavel2_cpf: d.c2_cpf || null, responsavel2_email: d.c2_email || null,
    pacote: "Pequeno Aprendiz " + c.pk[0], valor_total: c.total, forma: c.forma, n_parcelas: c.n, valor_parcela: c.parc,
    dia_venc: c.dia, mes_ini: c.mi, data_contrato: d.dt_ass, horario_id: d.horario_id || null, dados: d,
  };
}

// ---------------- documentos gerados no servidor ----------------
function topoDoc(titulo: string) { return `<p style="text-align:center;margin:0 0 10pt"><b>${titulo}</b></p>`; }
function aditivoHTML(pai: any, n: number, a: any) {
  const d = pai.dados || {};
  const partes = `<b>CONTRATADA:</b> ${EMPRESA}, representada por sua sócia-administradora, Sara Raquel de Lima Rozendo. <b>CONTRATANTE(S):</b> ${esc(d.c1_nome)}, CPF ${esc(d.c1_cpf)}` +
    (d.c2_nome ? ` e ${esc(d.c2_nome)}, CPF ${esc(d.c2_cpf)}` : "") + `, responsável(is) pelo(a) aluno(a) <b>${esc(pai.aluno)}</b>.`;
  const cl = [
    `<b>CLÁUSULA PRIMEIRA (DO OBJETO).</b> Nos termos do item 10.2 do contrato, as partes alteram o pacote contratado de <b>${esc(a.pacote_anterior)}</b> para <b>${esc(a.novo_pacote)}</b> (carga semanal de ${esc(a.carga)}), a partir de ${esc(CC.MESES[a.mes_inicio])} de 2027.`,
    `<b>CLÁUSULA SEGUNDA (DO PREÇO).</b> As ${a.qtd_parcelas} parcela(s) com vencimento a partir de ${esc(CC.MESES[a.mes_inicio])} de 2027 passam de R$ ${CC.brl(a.valor_parcela_anterior)} para <b>R$ ${CC.brl(a.novo_valor_parcela)}</b> cada uma, valor correspondente ao preço anual do novo pacote (R$ ${CC.brl(a.novo_valor_anual)}) dividido pelo número de parcelas do contrato. As parcelas anteriores permanecem inalteradas. A troca não gera multa.`,
    a.menor ? `<b>CLÁUSULA TERCEIRA (DA TROCA PARA PACOTE MENOR).</b> Esta é a troca para pacote de menor carga horária prevista no item 10.2, que só pode ocorrer uma única vez durante a vigência do contrato.` : "",
    `<b>CLÁUSULA ${a.menor ? "QUARTA" : "TERCEIRA"} (DA AGENDA).</b> ${a.agenda ? "O novo pacote mantém a agenda de acompanhamento semanal da Cláusula Oitava." : "O novo pacote não inclui a agenda de acompanhamento semanal, que deixa de ser oferecida a partir da vigência deste termo (item 8.5)."}`,
    `<b>CLÁUSULA ${a.menor ? "QUINTA" : "QUARTA"} (DA RATIFICAÇÃO).</b> Permanecem inalteradas e em pleno vigor todas as demais cláusulas e anexos do contrato nº ${esc(pai.codigo)}, que este termo integra.`,
  ].filter(Boolean).map((t) => `<p style="text-align:justify;margin:0 0 8pt">${t}</p>`).join("");
  return topoDoc(`TERMO ADITIVO Nº ${n} AO CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS Nº ${esc(pai.codigo)}`) +
    `<p style="text-align:justify;margin:0 0 8pt">${partes}</p>` + cl +
    `<p style="text-align:justify;margin:0 0 8pt">E, por estarem de acordo, as partes assinam este termo eletronicamente.</p><p style="text-align:right">Betânia/PE, ${CC.dmy(hoje())}.</p>`;
}
function notificacaoHTML(c: any, linhas: any[], total: number, prazo: string) {
  const d = c.dados || {};
  const tab = `<table class="t" style="width:100%"><tr><td><b>Parcela</b></td><td><b>Vencimento</b></td><td><b>Valor</b></td><td><b>Dias em atraso</b></td><td><b>Multa (2%)</b></td><td><b>Juros (1% a.m.)</b></td><td><b>Total</b></td></tr>` +
    linhas.map((l) => `<tr><td>${l.numero}</td><td>${CC.dmy(l.vencimento)}</td><td>R$ ${CC.brl(l.valor)}</td><td>${l.dias}</td><td>R$ ${CC.brl(l.multa)}</td><td>R$ ${CC.brl(l.juros)}</td><td>R$ ${CC.brl(l.total)}</td></tr>`).join("") +
    `<tr><td colspan="6"><b>Total atualizado até ${CC.dmy(hoje())}</b></td><td><b>R$ ${CC.brl(total)}</b></td></tr></table>`;
  const p = (t: string) => `<p style="text-align:justify;margin:0 0 8pt">${t}</p>`;
  return topoDoc("NOTIFICAÇÃO EXTRAJUDICIAL DE DÉBITO") +
    p(`<b>Notificante:</b> ${EMPRESA}.`) +
    p(`<b>Notificado(a):</b> ${esc(d.c1_nome)}, CPF ${esc(d.c1_cpf)}${d.c1_end ? ", residente em " + esc(d.c1_end) + (d.c1_cid ? ", " + esc(d.c1_cid) : "") : ""}.`) +
    p(`<b>Referência:</b> Contrato de Prestação de Serviços Educacionais nº ${esc(c.codigo)} (Pacote Anual 2027), aluno(a) ${esc(c.aluno)}.`) +
    p(`Pela presente, nos termos do item 3.5 do contrato, comunicamos que constam em aberto as parcelas abaixo, já acrescidas da multa de 2% e dos juros de mora de 1% ao mês, calculados dia a dia (item 3.4). Os valores ainda estão sujeitos à correção monetária pelo IPCA até a data do pagamento.`) +
    tab +
    p(`Solicitamos a regularização do débito até <b>${CC.dmy(prazo)}</b>, pelo link de pagamento enviado ou pelos canais oficiais da escola (e-mail equipe.pequenoaprendiz@gmail.com e WhatsApp (87) 98183-8377). Se o pagamento já tiver sido feito, desconsidere esta notificação e envie o comprovante.`) +
    p(`Não havendo a regularização no prazo, a CONTRATADA poderá adotar as medidas previstas no item 3.5 do contrato: inclusão do nome nos órgãos de proteção ao crédito, com a comunicação prévia do art. 43, § 2º, do Código de Defesa do Consumidor; protesto do contrato; e cobrança judicial ou execução. Persistindo o atraso por mais de 45 dias, o contrato poderá ser rescindido mediante notificação com 5 dias de antecedência (item 4.8).`) +
    p(`Esta notificação é enviada de forma reservada, somente ao responsável financeiro (art. 42 do Código de Defesa do Consumidor), e não traz qualquer consequência pedagógica para o(a) aluno(a).`) +
    `<p style="text-align:right">Betânia/PE, ${CC.dmy(hoje())}.<br><b>Espaço Pequeno Aprendiz</b></p>`;
}

const H: Record<string, (b: any, req: Request) => Promise<unknown>> = {
  // ===== público =====
  async status() {
    const { count } = await db.from("admins").select("user_id", { count: "exact", head: true });
    return { temAdmin: (count || 0) > 0 };
  },
  async bootstrap(b) {
    const { count } = await db.from("admins").select("user_id", { count: "exact", head: true });
    if ((count || 0) > 0) throw new Err("O primeiro acesso já foi feito. Entre com seu e-mail e senha.");
    if (!b.email || String(b.senha || "").length < 8) throw new Err("Informe e-mail e senha com pelo menos 8 caracteres.");
    const { data, error } = await db.auth.admin.createUser({ email: b.email, password: b.senha, email_confirm: true });
    if (error) throw new Err(error.message);
    await db.from("admins").insert({ user_id: data.user!.id, nome: b.nome || "", email: b.email, papel: "admin" });
    return { ok: true };
  },
  async criar_superadmin(b) {
    const k = await cfg(["setup_segredo"]);
    if (!k.setup_segredo || b.segredo !== k.setup_segredo) throw new Err("Não autorizado.", 403);
    let uid: string;
    const { data, error } = await db.auth.admin.createUser({ email: b.email, password: b.senha, email_confirm: true });
    if (error) {
      const { data: l } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
      const u = l?.users?.find((x: any) => x.email === b.email);
      if (!u) throw new Err(error.message);
      uid = u.id; await db.auth.admin.updateUserById(uid, { password: b.senha });
    } else uid = data.user!.id;
    await db.from("admins").upsert({ user_id: uid, nome: b.nome, email: b.email, papel: "superadmin", ativo: true, trocar_senha: true, permissoes: {} });
    await db.from("config").delete().eq("chave", "setup_segredo");
    return { ok: true };
  },
  async sign_get(b) {
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status === "cancelado") throw new Err("Este documento foi cancelado.", 410);
    if (c.status === "rascunho") throw new Err("Este link não está mais ativo.", 410);
    if (c.status === "enviado" && c.token_expira && new Date(c.token_expira) < new Date()) throw new Err("Este link expirou. Peça um novo link à escola.", 410);
    const { data: ass } = await db.from("assinaturas").select("papel,nome,cpf,metodo,ip,assinado_em,imagem,imagem_hash").eq("contrato_id", c.id);
    const feitos: Record<string, any> = {};
    (ass || []).forEach((a: any) => (feitos[a.papel] = a));
    const sig = papeisNecessarios(c).filter((p) => p !== "contratada").map((p) => {
      const d = signatario(c, p)!;
      return { papel: p, nome: d.nome, email: maskEmail(d.email), assinado: !!feitos[p], assinado_em: feitos[p]?.assinado_em || null };
    });
    let primeira = null;
    if (c.tipo === "contrato") {
      const { data: p1 } = await db.from("parcelas").select("numero,vencimento,valor,status,link_pagamento").eq("contrato_id", c.id).neq("status", "cancelado").order("numero").limit(1);
      if (p1?.length) primeira = p1[0];
    }
    return { codigo: c.codigo, tipo: c.tipo, aluno: c.aluno, status: c.status, documento: c.documento, documento_hash: c.documento_hash,
      signatarios: sig, contratada_assinou: !!feitos["contratada"], hash_final: c.hash_final, assinado_em: c.assinado_em,
      valor_total: c.valor_total, forma: c.forma, n_parcelas: c.n_parcelas, valor_parcela: c.valor_parcela, primeira_parcela: primeira,
      assinaturas: (ass || []).map((a: any) => ({ ...a, cpf: maskCpf(a.cpf), ip: maskIp(a.ip || "") })) };
  },
  async sign_otp(b, req) {
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status !== "enviado") throw new Err("Este documento não está aguardando assinatura.");
    if (!["contratante1", "contratante2"].includes(b.papel)) throw new Err("Signatário inválido.");
    const d = signatario(c, b.papel);
    if (!d?.nome) throw new Err("Signatário não encontrado.");
    if (!digits(d.cpf)) throw new Err("O CPF deste responsável não está no contrato. Peça à escola para corrigir.");
    if (digits(b.cpf) !== digits(d.cpf)) { await evento(c.id, "cpf_incorreto", { papel: b.papel }, ipOf(req)); throw new Err("O CPF informado não confere com o do contrato."); }
    const { data: ja } = await db.from("assinaturas").select("id").eq("contrato_id", c.id).eq("papel", b.papel).maybeSingle();
    if (ja) throw new Err("Este responsável já assinou.");
    const { count } = await db.from("otp").select("id", { count: "exact", head: true }).eq("contrato_id", c.id).eq("papel", b.papel).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
    if ((count || 0) >= 5) throw new Err("Muitos códigos pedidos. Aguarde 1 hora e tente de novo.");
    const codigo = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const { min } = await prazos();
    let canal = "escola";
    try {
      if (await email(d.email, "Código para assinar · Espaço Pequeno Aprendiz",
        `<p>Olá, ${esc(d.nome)}.</p><p>Seu código para assinar ${c.tipo === "aditivo" ? "o termo aditivo" : "o contrato"} do(a) aluno(a) <b>${esc(c.aluno)}</b> é:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${codigo}</p><p>O código vale por ${textoMin(min)}. Se você não pediu, ignore este e-mail.</p><p>Espaço Pequeno Aprendiz</p>`)) canal = "email";
    } catch (e) { await evento(c.id, "erro_email", { msg: String(e) }, ipOf(req)); }
    await db.from("otp").insert({ contrato_id: c.id, papel: b.papel, codigo, canal, expira: new Date(Date.now() + min * 60_000).toISOString() });
    await evento(c.id, "codigo_enviado", { papel: b.papel, canal }, ipOf(req));
    return { canal, email: canal === "email" ? maskEmail(d.email) : "", validade: textoMin(min) };
  },
  async sign_submit(b, req) {
    const ip = ipOf(req);
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status !== "enviado") throw new Err("Este documento não está aguardando assinatura.");
    if (c.token_expira && new Date(c.token_expira) < new Date()) throw new Err("Este link expirou.");
    if (!b.aceite) throw new Err("É preciso aceitar os termos da assinatura eletrônica.");
    const d = signatario(c, b.papel);
    if (!d || digits(b.cpf) !== digits(d.cpf)) throw new Err("CPF não confere.");
    const img = String(b.imagem || "");
    if (!img.startsWith("data:image/png;base64,") || img.length > 400_000 || img.length < 800) throw new Err("Desenhe a assinatura antes de enviar.");
    const { data: otps } = await db.from("otp").select("*").eq("contrato_id", c.id).eq("papel", b.papel).eq("usado", false).gt("expira", new Date().toISOString()).order("created_at", { ascending: false }).limit(1);
    const o = otps?.[0];
    if (!o) throw new Err("Peça um novo código.");
    if (o.tentativas >= 5) throw new Err("Muitas tentativas. Peça um novo código.");
    if (String(b.codigo || "").trim() !== o.codigo) { await db.from("otp").update({ tentativas: o.tentativas + 1 }).eq("id", o.id); throw new Err("Código incorreto."); }
    await db.from("otp").update({ usado: true }).eq("id", o.id);
    const metodo = o.canal === "email" ? "Link individual + CPF + código enviado por e-mail + assinatura desenhada" : "Link individual + CPF + código fornecido pela escola + assinatura desenhada";
    const { error } = await db.from("assinaturas").insert({ contrato_id: c.id, papel: b.papel, nome: d.nome, cpf: fmtCpf(d.cpf), email: d.email || null, metodo, ip,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 300), imagem: img, imagem_hash: await sha256(img), documento_hash: c.documento_hash });
    if (error) throw new Err(error.code === "23505" ? "Este responsável já assinou." : error.message);
    await evento(c.id, "assinatura", { papel: b.papel, nome: d.nome, canal: o.canal }, ip);
    if (c.tipo === "contrato" && b.papel === "contratante1") {
      const k = await cfg(["asaas_key"]);
      const { count: np } = await db.from("parcelas").select("id", { count: "exact", head: true }).eq("contrato_id", c.id);
      if (k.asaas_key && !np) { try { await gerarCobrancas(c, "automático (após a assinatura)", ip); } catch (e) { await evento(c.id, "erro_asaas", { msg: String(e) }, ip); } }
    }
    return await finalizar(c, ip);
  },
  async sign_copia_email(b) {
    const c = await contratoPor("token", String(b.token || "x"));
    if (!["enviado", "assinado"].includes(c.status)) throw new Err("Documento indisponível.");
    const n = await enviarCopia(c);
    if (!n) throw new Err("Não há e-mail cadastrado ou o envio de e-mails não está configurado. Use o WhatsApp.");
    return { enviados: n };
  },
  async verificar(b) {
    const cod = String(b.codigo || "").trim().toUpperCase();
    const { data: c } = await db.from("contratos").select("*").eq("codigo", cod).maybeSingle();
    if (!c || c.status === "rascunho") throw new Err("Nenhum documento encontrado com este código.", 404);
    const { data: ass } = await db.from("assinaturas").select("*").eq("contrato_id", c.id);
    const docOk = !!c.documento && (await sha256(c.documento)) === c.documento_hash;
    let assOk = true;
    for (const a of ass || []) if (a.documento_hash !== c.documento_hash || (await sha256(a.imagem)) !== a.imagem_hash) assOk = false;
    const finalOk = c.status === "assinado" ? (await sha256(await canonico(c, ass || []))) === c.hash_final : null;
    return { codigo: c.codigo, tipo: c.tipo, status: c.status, aluno: c.aluno, criado_em: c.created_at, assinado_em: c.assinado_em,
      documento_hash: c.documento_hash, hash_final: c.hash_final, integro: docOk && assOk && finalOk !== false,
      verificacoes: { documento: docOk, assinaturas: assOk, conjunto: finalOk },
      assinaturas: (ass || []).sort((x: any, y: any) => x.assinado_em.localeCompare(y.assinado_em)).map((a: any) => ({ papel: a.papel, nome: a.nome, cpf: maskCpf(a.cpf), metodo: a.metodo, ip: maskIp(a.ip || ""), assinado_em: a.assinado_em })),
      pendentes: papeisNecessarios(c).filter((p) => !(ass || []).some((a: any) => a.papel === p)) };
  },
  async matricula_info(b) {
    const { data: hs } = await db.from("horarios").select("id,nome,dias,hora_ini,hora_fim,capacidade").eq("ativo", true).order("nome");
    const oc = await ocupacao();
    let convite = null;
    if (b.t) {
      const { data: cv } = await db.from("convites").select("*").eq("token", b.t).maybeSingle();
      if (!cv) throw new Err("Link de matrícula inválido.", 404);
      if (cv.usado_em) throw new Err("Este link já foi usado. Peça um novo link à escola.", 410);
      if (new Date(cv.expira) < new Date()) throw new Err("Este link expirou. Peça um novo link à escola.", 410);
      convite = { nome_ref: cv.nome_ref, pacote_idx: cv.pacote_idx, horario_id: cv.horario_id, horario_escola: !!cv.horario_escola };
    }
    return { convite, horarios: (hs || []).map((h: any) => ({ ...h, vagas: Math.max(0, h.capacidade - (oc[h.id] || 0)) })) };
  },
  async matricula_enviar(b, req) {
    const ip = ipOf(req);
    if (b.hp) throw new Err("Envio inválido.");
    const desde = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from("pre_matriculas").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", desde);
    if ((count || 0) >= 8) throw new Err("Muitos envios seguidos. Tente novamente mais tarde.");
    let cv: any = null;
    if (b.t) {
      const { data } = await db.from("convites").select("*").eq("token", b.t).maybeSingle();
      if (!data || data.usado_em || new Date(data.expira) < new Date()) throw new Err("Este link não é mais válido. Peça um novo link à escola.", 410);
      cv = data;
    }
    const d: any = limparDados(b.dados);
    if (cv?.pacote_idx != null) d.pacote = String(cv.pacote_idx);
    if (cv?.horario_id) d.horario_id = cv.horario_id;
    if (cv?.horario_escola) d.horario_id = "";
    d.dt_ass = hoje();
    if (!d.c1_nome || !d.al_nome || !d.c1_tel) throw new Err("Preencha o nome do responsável, o telefone e o nome do(a) aluno(a).");
    if (!CC.cpfValido(d.c1_cpf)) throw new Err("CPF do responsável inválido.");
    if (d.c2_nome && !CC.cpfValido(d.c2_cpf)) throw new Err("CPF do segundo responsável inválido.");
    const c = CC.calc(d, { fixo: true });
    if (!c) throw new Err("Escolha o pacote.");
    if (c.forma === "parc" && c.mf > 11) throw new Err("As parcelas não podem passar de dezembro: escolha um mês inicial mais cedo ou menos parcelas.");
    if (c.forma === "parc" && Math.abs(c.dif) >= 0.01) throw new Err("O valor não divide igualmente nesse número de parcelas: escolha outro.");
    if (c.forma === "parc" && ![5, 15, 30].includes(c.dia)) throw new Err("Escolha o dia de pagamento: 5, 15 ou 30.");
    const { count: nh } = await db.from("horarios").select("id", { count: "exact", head: true }).eq("ativo", true);
    let lotado = false;
    if ((nh || 0) > 0 && !cv?.horario_escola) {
      const { data: h } = await db.from("horarios").select("*").eq("id", d.horario_id || "00000000-0000-0000-0000-000000000000").eq("ativo", true).maybeSingle();
      if (!h) throw new Err("Escolha o horário.");
      lotado = ((await ocupacao())[h.id] || 0) >= h.capacidade;
    }
    if (cv) {
      if (lotado) throw new Err("Este horário acabou de lotar. Escolha outro horário ou fale com a escola.");
      const body = await modeloBody();
      const documento = CC.renderizar(body, d, { fixo: true });
      const token = rand(24);
      const { data: novo, error } = await db.from("contratos").insert({ ...camposContrato(d, c), status: "enviado", origem: "link", documento,
        documento_hash: await sha256(documento), token, token_expira: (await prazos()).expira }).select("id").single();
      if (error) throw new Err(error.message);
      await db.from("convites").update({ usado_em: new Date().toISOString(), contrato_id: novo.id }).eq("id", cv.id);
      await db.from("pre_matriculas").insert({ status: "convertida", dados: d, aluno: d.al_nome, responsavel: d.c1_nome, telefone: d.c1_tel, pacote_idx: c.idx, horario_id: d.horario_id || null, contrato_id: novo.id, ip, obs: "Preenchido pelo link de matrícula" });
      await evento(novo.id, "preenchido_pelo_cliente", { ip }, ip);
      return { modo: "assinar", token };
    }
    await db.from("pre_matriculas").insert({ status: lotado ? "espera" : "nova", dados: d, aluno: d.al_nome, responsavel: d.c1_nome, telefone: d.c1_tel, pacote_idx: c.idx, horario_id: d.horario_id || null, ip });
    return { modo: "pre", espera: lotado };
  },
  async doc_ver(b, req) {
    const { data: m } = await db.from("comunicados").select("*").eq("token", String(b.t || "x")).maybeSingle();
    if (!m) throw new Err("Documento não encontrado.", 404);
    if (!m.aberto_em) {
      await db.from("comunicados").update({ aberto_em: new Date().toISOString(), aberto_ip: ipOf(req) }).eq("id", m.id);
      await evento(m.contrato_id, "comunicado_aberto", { tipo: m.tipo, titulo: m.titulo }, ipOf(req));
    }
    return { titulo: m.titulo, tipo: m.tipo, documento: m.documento, documento_hash: m.documento_hash, criado_em: m.created_at };
  },

  // ===== usuários =====
  async me(_b, req) { const m = await membro(req); return m; },
  async senha_ok(_b, req) { const m = await membro(req); await db.from("admins").update({ trocar_senha: false }).eq("user_id", m.user_id); return { ok: true }; },
  async usuarios_listar(_b, req) { await adminTotal(req); const { data } = await db.from("admins").select("user_id,nome,email,papel,permissoes,ativo,trocar_senha,created_at").order("created_at"); return { usuarios: data || [] }; },
  async usuario_salvar(b, req) {
    const eu = await adminTotal(req);
    const papel = ["admin", "professor", "superadmin"].includes(b.papel) ? b.papel : "professor";
    if (papel === "superadmin" && eu.papel !== "superadmin") throw new Err("Só o administrador do sistema pode criar outro administrador do sistema.");
    const permissoes: Record<string, boolean> = {};
    for (const k of ["contratos", "financeiro", "frequencia", "prematriculas", "vagas"]) permissoes[k] = !!b.permissoes?.[k];
    if (!b.user_id) {
      if (!b.email || String(b.senha || "").length < 8) throw new Err("Informe e-mail e senha inicial com pelo menos 8 caracteres.");
      const { data, error } = await db.auth.admin.createUser({ email: b.email, password: b.senha, email_confirm: true });
      if (error) throw new Err(error.message);
      await db.from("admins").insert({ user_id: data.user!.id, nome: b.nome || "", email: b.email, papel, permissoes, ativo: true, trocar_senha: true });
      return { ok: true };
    }
    const { data: alvo } = await db.from("admins").select("*").eq("user_id", b.user_id).maybeSingle();
    if (!alvo) throw new Err("Usuário não encontrado.");
    if (alvo.papel === "superadmin" && eu.papel !== "superadmin") throw new Err("Este usuário só pode ser alterado pelo administrador do sistema.");
    if (alvo.user_id === eu.user_id && (b.ativo === false || papel !== eu.papel)) throw new Err("Você não pode desativar nem mudar o seu próprio perfil.");
    const upd: any = { nome: b.nome ?? alvo.nome, papel, permissoes, ativo: b.ativo !== false };
    if (b.senha) {
      if (String(b.senha).length < 8) throw new Err("A senha precisa ter pelo menos 8 caracteres.");
      await db.auth.admin.updateUserById(alvo.user_id, { password: b.senha }); upd.trocar_senha = true;
    }
    await db.from("admins").update(upd).eq("user_id", alvo.user_id);
    if (b.ativo === false) await db.auth.admin.updateUserById(alvo.user_id, { ban_duration: "876000h" });
    else if (!alvo.ativo) await db.auth.admin.updateUserById(alvo.user_id, { ban_duration: "none" });
    return { ok: true };
  },

  // ===== contratos =====
  async enviar(b, req) {
    const a = await membro(req, "contratos");
    const c = await contratoPor("id", b.id);
    if (c.status !== "rascunho") throw new Err("Só contratos em rascunho podem ser enviados.");
    if (!c.documento || c.documento.length < 1000) throw new Err("Salve o contrato antes de enviar.");
    if (!digits(c.dados?.c1_cpf)) throw new Err("Informe o CPF do Contratante 1: ele é usado para confirmar a assinatura.");
    if (String(c.dados?.c2_nome || "").trim() && !digits(c.dados?.c2_cpf)) throw new Err("Informe o CPF do Contratante 2.");
    const token = rand(24), documento_hash = await sha256(c.documento);
    await db.from("contratos").update({ status: "enviado", token, documento_hash, token_expira: (await prazos()).expira }).eq("id", c.id);
    await evento(c.id, "enviado", { por: a.email, documento_hash }, ipOf(req));
    return { token, documento_hash };
  },
  async voltar_rascunho(b, req) {
    const a = await membro(req, "contratos");
    const c = await contratoPor("id", b.id);
    if (c.status !== "enviado") throw new Err("Só documentos enviados e ainda não concluídos podem voltar para rascunho.");
    if (c.tipo === "aditivo") { await db.from("contratos").update({ status: "cancelado" }).eq("id", c.id); return { ok: true }; }
    await db.from("assinaturas").delete().eq("contrato_id", c.id);
    await db.from("otp").delete().eq("contrato_id", c.id);
    await db.from("contratos").update({ status: "rascunho", token: null, token_expira: null, documento_hash: null }).eq("id", c.id);
    await evento(c.id, "voltou_rascunho", { por: a.email }, ipOf(req));
    return { ok: true };
  },
  async assinar_contratada(b, req) {
    const a = await adminTotal(req);
    const ip = ipOf(req);
    const c = await contratoPor("id", b.id);
    if (c.status !== "enviado") throw new Err("Envie o documento para assinatura antes de assinar como contratada.");
    const img = String(b.imagem || "");
    if (!img.startsWith("data:image/png;base64,") || img.length > 400_000 || img.length < 800) throw new Err("Desenhe a assinatura.");
    const k = await cfg(["contratada_nome", "contratada_cpf"]);
    const { error } = await db.from("assinaturas").insert({ contrato_id: c.id, papel: "contratada", nome: k.contratada_nome || "Sara Raquel de Lima Rozendo", cpf: k.contratada_cpf || "136.213.074-51",
      email: a.email, metodo: "Login no painel (" + a.email + ") + assinatura desenhada", ip, user_agent: (req.headers.get("user-agent") || "").slice(0, 300),
      imagem: img, imagem_hash: await sha256(img), documento_hash: c.documento_hash });
    if (error) throw new Err(error.code === "23505" ? "A contratada já assinou este documento." : error.message);
    await evento(c.id, "assinatura", { papel: "contratada", por: a.email }, ip);
    return await finalizar(c, ip);
  },
  async assinar_presencial(b, req) {
    const a = await adminTotal(req);
    const ip = ipOf(req);
    let c = await contratoPor("id", b.id);
    if (!["rascunho", "enviado"].includes(c.status)) throw new Err("Só contratos em rascunho ou aguardando assinatura podem receber assinatura presencial.");
    if (!c.documento || c.documento.length < 200) throw new Err("Salve o contrato antes de registrar a assinatura.");
    if (!digits(c.dados?.c1_cpf)) throw new Err("Informe o CPF do Contratante 1.");
    const img = String(b.imagem || "");
    if (img && (!/^data:image\/(png|jpeg);base64,/.test(img) || img.length > 900_000)) throw new Err("Imagem inválida ou muito grande (use uma foto de até 600 KB).");
    const data = /^\d{4}-\d{2}-\d{2}$/.test(String(b.data || "")) ? String(b.data) : hoje();
    if (c.status === "rascunho") {
      const token = rand(24), documento_hash = await sha256(c.documento);
      await db.from("contratos").update({ status: "enviado", token, documento_hash, token_expira: (await prazos()).expira }).eq("id", c.id);
      c = await contratoPor("id", c.id);
    }
    const { data: ja } = await db.from("assinaturas").select("papel").eq("contrato_id", c.id);
    const feitos = new Set((ja || []).map((x: any) => x.papel));
    const k = await cfg(["contratada_nome", "contratada_cpf"]);
    const metodo = `Assinatura física (presencial), em via de papel, em ${CC.dmy(data)}; registrada no sistema por ${a.nome || a.email} (${a.email})` + (img ? "; imagem da via assinada anexada" : "");
    const imagem_hash = await sha256(img);
    const rows = papeisNecessarios(c).filter((p) => !feitos.has(p)).map((p) => {
      const s = p === "contratada" ? { nome: k.contratada_nome || "Sara Raquel de Lima Rozendo", cpf: k.contratada_cpf || "136.213.074-51", email: null } : signatario(c, p)!;
      return { contrato_id: c.id, papel: p, nome: s.nome, cpf: fmtCpf(s.cpf || ""), email: s.email || null, metodo, ip, user_agent: (req.headers.get("user-agent") || "").slice(0, 300), imagem: img, imagem_hash, documento_hash: c.documento_hash };
    });
    if (!rows.length) throw new Err("Todas as partes já assinaram.");
    const { error } = await db.from("assinaturas").insert(rows);
    if (error) throw new Err(error.message);
    await evento(c.id, "assinatura_presencial", { por: a.email, data, papeis: rows.map((r) => r.papel) }, ip);
    if (c.tipo === "contrato") {
      const kk = await cfg(["asaas_key"]);
      const { count: np } = await db.from("parcelas").select("id", { count: "exact", head: true }).eq("contrato_id", c.id);
      if (kk.asaas_key && !np) { try { await gerarCobrancas(c, "automático (assinatura presencial)", ip); } catch (e) { await evento(c.id, "erro_asaas", { msg: String(e) }, ip); } }
    }
    return await finalizar(c, ip);
  },
  async otp_admin(b, req) {
    await membro(req, "contratos");
    const { data } = await db.from("otp").select("papel,codigo,canal,expira").eq("contrato_id", b.id).eq("usado", false).gt("expira", new Date().toISOString()).order("created_at", { ascending: false });
    return { codigos: data || [] };
  },
  async enviar_copia(b, req) {
    await membro(req, "contratos");
    const n = await enviarCopia(await contratoPor("id", b.id));
    if (!n) throw new Err("Nenhum e-mail enviado: confira o e-mail do responsável e a configuração do Gmail.");
    return { enviados: n };
  },
  async convite_criar(b, req) {
    const a = await membro(req, "contratos");
    const token = rand(16);
    const { error } = await db.from("convites").insert({ token, nome_ref: b.nome_ref || null, pacote_idx: b.pacote_idx === "" || b.pacote_idx == null ? null : +b.pacote_idx,
      horario_id: b.horario_id || null, horario_escola: !b.horario_id && !!b.horario_escola, expira: new Date(Date.now() + (+b.dias || 15) * 86400_000).toISOString(), criado_por: a.user_id });
    if (error) throw new Err(error.message);
    return { token };
  },
  async prematricula_converter(b, req) {
    const a = await membro(req, ["prematriculas"]);
    const { data: pm } = await db.from("pre_matriculas").select("*").eq("id", b.id).maybeSingle();
    if (!pm) throw new Err("Pré-matrícula não encontrada.");
    if (pm.contrato_id) throw new Err("Esta pré-matrícula já virou contrato.");
    const d = { ...pm.dados, dt_ass: hoje() };
    const c = CC.calc(d, { fixo: true });
    if (!c) throw new Err("Pré-matrícula sem pacote.");
    const documento = CC.renderizar(await modeloBody(), d, { fixo: true });
    const extra: any = b.enviar ? { status: "enviado", token: rand(24), token_expira: (await prazos()).expira, documento_hash: await sha256(documento) } : { status: "rascunho" };
    const { data: novo, error } = await db.from("contratos").insert({ ...camposContrato(d, c), documento, origem: "prematricula", ...extra }).select("id").single();
    if (error) throw new Err(error.message);
    await db.from("pre_matriculas").update({ status: "convertida", contrato_id: novo.id }).eq("id", pm.id);
    await evento(novo.id, b.enviar ? "enviado" : "criado_da_prematricula", { por: a.email }, ipOf(req));
    return { contrato_id: novo.id, token: extra.token || null };
  },
  async aditivo_criar(b, req) {
    const a = await membro(req, "contratos");
    const pai = await contratoPor("id", b.id);
    if (pai.tipo !== "contrato" || pai.status !== "assinado") throw new Err("O termo aditivo só pode ser feito em contrato já assinado.");
    if (pai.forma !== "parc") throw new Err("Contrato pago à vista: faça o ajuste de valor manualmente.");
    const idx = +b.pacote_idx, pk = CC.PACOTES[idx];
    if (!pk) throw new Err("Escolha o novo pacote.");
    const atualIdx = +(pai.dados?.pacote_atual ?? pai.dados?.pacote);
    if (idx === atualIdx) throw new Err("Escolha um pacote diferente do atual.");
    const mi = Math.min(11, Math.max(0, +b.mes_inicio));
    const { data: abertos } = await db.from("contratos").select("id").eq("pai_id", pai.id).eq("status", "enviado");
    if (abertos?.length) throw new Err("Já existe um termo aditivo aguardando assinatura para este contrato.");
    const menor = pk[3] < CC.PACOTES[atualIdx][3];
    if (menor) {
      const { data: ads } = await db.from("contratos").select("aditivo").eq("pai_id", pai.id).eq("status", "assinado");
      if ((ads || []).some((x: any) => x.aditivo?.menor)) throw new Err("A troca para pacote menor já foi feita uma vez neste contrato (item 10.2).");
    }
    const { data: ps } = await db.from("parcelas").select("id,valor").eq("contrato_id", pai.id).eq("status", "pendente").gte("vencimento", `2027-${pad(mi + 1)}-01`);
    if (!ps?.length) throw new Err("Não há parcelas pendentes a partir desse mês. Gere as cobranças antes ou escolha outro mês.");
    const { count: nAd } = await db.from("contratos").select("id", { count: "exact", head: true }).eq("pai_id", pai.id);
    const ad = { pacote_idx: idx, novo_pacote: "Pequeno Aprendiz " + pk[0], pacote_anterior: "Pequeno Aprendiz " + CC.PACOTES[atualIdx][0], carga: pk[1],
      mes_inicio: mi, novo_valor_anual: pk[3], novo_valor_parcela: Math.round(pk[3] / pai.n_parcelas * 100) / 100, valor_parcela_anterior: Number(ps[0].valor),
      qtd_parcelas: ps.length, menor, agenda: idx >= 3 };
    const documento = aditivoHTML(pai, (nAd || 0) + 1, ad);
    const token = rand(24);
    const { data: novo, error } = await db.from("contratos").insert({ tipo: "aditivo", pai_id: pai.id, status: "enviado", origem: "painel", aditivo: ad, dados: pai.dados,
      aluno: pai.aluno, responsavel: pai.responsavel, responsavel_cpf: pai.responsavel_cpf, responsavel_email: pai.responsavel_email, responsavel_tel: pai.responsavel_tel,
      pacote: ad.novo_pacote, valor_parcela: ad.novo_valor_parcela, n_parcelas: pai.n_parcelas, forma: pai.forma, horario_id: pai.horario_id,
      documento, documento_hash: await sha256(documento), token, token_expira: (await prazos()).expira }).select("id").single();
    if (error) throw new Err(error.message);
    await evento(pai.id, "aditivo_criado", { por: a.email, para: ad.novo_pacote }, ipOf(req));
    return { id: novo.id, token };
  },

  // ===== comunicados =====
  async notificacao_criar(b, req) {
    const a = await membro(req, "financeiro");
    const c = await contratoPor("id", b.id);
    const { data: ps } = await db.from("parcelas").select("*").eq("contrato_id", c.id).eq("status", "pendente").lt("vencimento", hoje()).order("numero");
    if (!ps?.length) throw new Err("Este contrato não tem parcelas em atraso.");
    const h = new Date(hoje() + "T12:00:00");
    const linhas = ps.map((p: any) => {
      const dias = Math.round((h.getTime() - new Date(p.vencimento + "T12:00:00").getTime()) / 86400_000);
      const v = Number(p.valor), multa = Math.round(v * 0.02 * 100) / 100, juros = Math.round(v * 0.01 * dias / 30 * 100) / 100;
      return { numero: p.numero, vencimento: p.vencimento, valor: v, dias, multa, juros, total: Math.round((v + multa + juros) * 100) / 100 };
    });
    const total = Math.round(linhas.reduce((s: number, l: any) => s + l.total, 0) * 100) / 100;
    const prazo = new Date(Date.now() - 3 * 3600_000 + (+b.prazo || 10) * 86400_000).toISOString().slice(0, 10);
    const documento = notificacaoHTML(c, linhas, total, prazo);
    const token = rand(20);
    const { data: m, error } = await db.from("comunicados").insert({ tipo: "notificacao", contrato_id: c.id, token, titulo: "Notificação extrajudicial de débito", referencia: hoje(),
      documento, documento_hash: await sha256(documento), resumo: { total, prazo, parcelas: linhas.length }, criado_por: a.user_id }).select("id").single();
    if (error) throw new Err(error.message);
    await evento(c.id, "notificacao_criada", { por: a.email, total }, ipOf(req));
    return { id: m.id, token, total, prazo };
  },
  async comunicado_criar(b, req) {
    const a = await membro(req, "frequencia");
    if (b.tipo !== "frequencia") throw new Err("Tipo inválido.");
    const documento = String(b.documento || "");
    if (documento.length < 50) throw new Err("Relatório vazio.");
    const token = rand(20);
    const { data: m, error } = await db.from("comunicados").insert({ tipo: "frequencia", contrato_id: b.contrato_id, token, titulo: String(b.titulo || "Relatório de frequência").slice(0, 120),
      referencia: String(b.referencia || "").slice(0, 20), documento, documento_hash: await sha256(documento), resumo: b.resumo || null, criado_por: a.user_id }).select("id").single();
    if (error) throw new Err(error.message);
    return { id: m.id, token };
  },
  async comunicado_enviado(b, req) {
    const a = await membro(req, ["financeiro", "frequencia"]);
    const { data: m } = await db.from("comunicados").select("id,contrato_id,tipo,token,titulo").eq("id", b.id).maybeSingle();
    if (!m) throw new Err("Comunicado não encontrado.");
    let canal = String(b.canal || "whatsapp");
    if (canal === "email") {
      const c = await contratoPor("id", m.contrato_id);
      const url = await appUrl();
      const ok = await email(c.dados?.c1_email, m.titulo + " · Espaço Pequeno Aprendiz",
        `<p>Olá, ${esc(c.dados?.c1_nome)}.</p><p>${esc(m.titulo)} referente ao(à) aluno(a) <b>${esc(c.aluno)}</b>:</p><p><a href="${url}/doc?t=${m.token}">${url}/doc?t=${m.token}</a></p><p>Espaço Pequeno Aprendiz</p>`);
      if (!ok) throw new Err("Não foi possível enviar: confira o e-mail do responsável e a configuração do Gmail.");
      canal = "email";
    }
    await db.from("comunicados").update({ enviado_em: new Date().toISOString(), canal }).eq("id", m.id);
    await evento(m.contrato_id, "comunicado_enviado", { tipo: m.tipo, canal, por: a.email }, ipOf(req));
    return { ok: true };
  },

  // ===== configurações e Asaas =====
  async cfg_get(_b, req) {
    await adminTotal(req);
    const c = await cfg(["asaas_env", "asaas_key", "asaas_webhook_token", "smtp_user", "smtp_pass", "smtp_nome", "app_url", "contratada_nome", "contratada_cpf", "otp_minutos", "link_dias"]);
    return { asaas_env: c.asaas_env || "sandbox", asaas_key_ok: !!c.asaas_key, asaas_webhook_token: c.asaas_webhook_token || "",
      smtp_user: c.smtp_user || "", smtp_pass_ok: !!c.smtp_pass, smtp_nome: c.smtp_nome || "Espaço Pequeno Aprendiz",
      app_url: c.app_url || "", contratada_nome: c.contratada_nome || "Sara Raquel de Lima Rozendo", contratada_cpf: c.contratada_cpf || "136.213.074-51",
      webhook_url: SB_URL + "/functions/v1/api?asaas=1", otp_minutos: c.otp_minutos || "60", link_dias: c.link_dias || "30" };
  },
  async cfg_publica(_b, req) { await membro(req); const c = await cfg(["app_url"]); return { app_url: c.app_url || "" }; },
  async cfg_set(b, req) {
    const a = await adminTotal(req);
    const perm = ["asaas_env", "asaas_key", "smtp_user", "smtp_pass", "smtp_nome", "app_url", "contratada_nome", "contratada_cpf", "otp_minutos", "link_dias"];
    const rows: any[] = perm.filter((k) => typeof b[k] === "string" && b[k].trim() !== "").map((k) => ({ chave: k, valor: b[k].trim(), updated_at: new Date().toISOString() }));
    const cur = await cfg(["asaas_webhook_token"]);
    if (!cur.asaas_webhook_token || b.novo_webhook_token) rows.push({ chave: "asaas_webhook_token", valor: rand(20), updated_at: new Date().toISOString() });
    if (rows.length) await db.from("config").upsert(rows);
    await evento(null, "config_alterada", { por: a.email, chaves: rows.map((r) => r.chave) }, ipOf(req));
    return { ok: true };
  },
  async smtp_teste(b, req) {
    const a = await adminTotal(req);
    if (!(await email(b.para || a.email, "Teste de e-mail · Espaço Pequeno Aprendiz", "<p>O envio de e-mails do sistema está funcionando.</p>"))) throw new Err("Configure o e-mail e a senha de app do Gmail primeiro.");
    return { ok: true };
  },
  async asaas_gerar(b, req) {
    const a = await membro(req, "financeiro");
    const c = await contratoPor("id", b.id);
    if (!["enviado", "assinado"].includes(c.status) || c.tipo !== "contrato") throw new Err("Gere as cobranças depois de enviar o contrato para assinatura.");
    return { ok: true, quantidade: await gerarCobrancas(c, a.email, ipOf(req)) };
  },
  async asaas_sync(b, req) {
    await membro(req, "financeiro");
    const q = db.from("parcelas").select("id,numero,contrato_id,asaas_payment_id").not("asaas_payment_id", "is", null);
    const { data } = b.id ? await q.eq("contrato_id", b.id) : await q.neq("status", "pago");
    let n = 0;
    for (const r of data || []) { await upsertParcelaAsaas(r.contrato_id, await asaas("/payments/" + r.asaas_payment_id), r.numero); n++; }
    return { ok: true, atualizadas: n };
  },
};

async function webhookAsaas(req: Request) {
  const c = await cfg(["asaas_webhook_token"]);
  if (!c.asaas_webhook_token || req.headers.get("asaas-access-token") !== c.asaas_webhook_token) return json({ erro: "token inválido" }, 401);
  const b = await req.json().catch(() => ({}));
  const p = b.payment;
  if (p?.id) {
    const { data: r } = await db.from("parcelas").select("id,contrato_id,numero").eq("asaas_payment_id", p.id).maybeSingle();
    if (r) {
      if (b.event === "PAYMENT_DELETED") await db.from("parcelas").update({ status: "cancelado" }).eq("id", r.id);
      else await upsertParcelaAsaas(r.contrato_id, p, r.numero);
      await evento(r.contrato_id, "webhook_asaas", { evento: b.event, parcela: r.numero, status: p.status }, ipOf(req));
    }
  }
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (new URL(req.url).searchParams.get("asaas") === "1") return await webhookAsaas(req);
    const b = await req.json().catch(() => ({}));
    const h = H[b.acao];
    if (!h) throw new Err("Ação desconhecida.");
    return json(await h(b, req));
  } catch (e) {
    return json({ erro: e instanceof Error ? e.message : String(e) }, e instanceof Err ? e.s : 500);
  }
});
