import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import nodemailer from "npm:nodemailer@6.9.16";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SB_URL, SRK, { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, asaas-access-token",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

class Err extends Error {
  s: number;
  constructor(m: string, s = 400) { super(m); this.s = s; }
}

const enc = new TextEncoder();
async function sha256(s: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const rand = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const ipOf = (req: Request) =>
  (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "";
const fmtCpf = (c: string) => { const d = digits(c); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : c; };
const maskCpf = (c: string) => { const d = digits(c); return d.length === 11 ? "***." + d.slice(3, 6) + "." + d.slice(6, 9) + "-**" : ""; };
const maskEmail = (e: string) => { const [u, d] = String(e || "").split("@"); return d ? u.slice(0, 2) + "***@" + d : ""; };
const maskIp = (ip: string) => ip ? ip.replace(/(\d+)\.(\d+)$/, "x.x").replace(/:[0-9a-f]+:[0-9a-f]+$/i, ":x:x") : "";

async function cfg(keys: string[]): Promise<Record<string, string>> {
  const { data } = await db.from("config").select("chave,valor").in("chave", keys);
  const o: Record<string, string> = {};
  (data || []).forEach((r: { chave: string; valor: string }) => (o[r.chave] = r.valor));
  return o;
}
async function evento(contrato_id: string | null, tipo: string, detalhe: unknown, ip = "") {
  await db.from("eventos").insert({ contrato_id, tipo, detalhe, ip });
}

async function adminUser(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Err("Não autenticado.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Err("Sessão expirada. Entre novamente.", 401);
  const { data: a } = await db.from("admins").select("user_id,nome,email").eq("user_id", data.user.id).maybeSingle();
  if (!a) throw new Err("Usuário sem permissão.", 403);
  return a as { user_id: string; nome: string; email: string };
}

async function contratoPor(campo: string, valor: string) {
  const { data } = await db.from("contratos").select("*").eq(campo, valor).maybeSingle();
  if (!data) throw new Err("Contrato não encontrado.", 404);
  return data;
}

function papeisNecessarios(c: any): string[] {
  const p = ["contratante1"];
  if (String(c.dados?.c2_nome || "").trim()) p.push("contratante2");
  p.push("contratada");
  return p;
}
function dadosSignatario(c: any, papel: string) {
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

async function finalizar(c: any, ip: string) {
  const { data: ass } = await db.from("assinaturas").select("*").eq("contrato_id", c.id);
  const feitos = new Set((ass || []).map((a: any) => a.papel));
  const faltam = papeisNecessarios(c).filter((p) => !feitos.has(p));
  if (faltam.length) return { status: c.status, faltam };
  const hash = await sha256(await canonico(c, ass || []));
  await db.from("contratos").update({ status: "assinado", hash_final: hash, assinado_em: new Date().toISOString() }).eq("id", c.id);
  await evento(c.id, "contrato_assinado", { hash_final: hash }, ip);
  return { status: "assinado", faltam: [], hash_final: hash };
}

async function enviarEmail(to: string, assunto: string, html: string) {
  const c = await cfg(["smtp_user", "smtp_pass", "smtp_nome"]);
  if (!c.smtp_user || !c.smtp_pass || !to) return false;
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: c.smtp_user, pass: c.smtp_pass } });
  await tr.sendMail({ from: `"${c.smtp_nome || "Espaço Pequeno Aprendiz"}" <${c.smtp_user}>`, to, subject: assunto, html });
  return true;
}

async function asaas(path: string, method = "GET", body?: unknown) {
  const c = await cfg(["asaas_key", "asaas_env"]);
  if (!c.asaas_key) throw new Err("A chave da API do Asaas não foi configurada (Configurações).");
  const base = c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  const r = await fetch(base + path, {
    method,
    headers: { access_token: c.asaas_key, "Content-Type": "application/json", "User-Agent": "PequenoAprendiz/1.0" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err("Asaas: " + ((t as any).errors?.map((e: any) => e.description).join("; ") || "erro " + r.status));
  return t as any;
}
const PAGO = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"];

async function upsertParcelaAsaas(contrato_id: string, p: any, numero: number) {
  const row = {
    contrato_id, numero, vencimento: p.dueDate, valor: p.value,
    status: PAGO.includes(p.status) ? "pago" : (p.deleted || p.status === "REFUNDED" ? "cancelado" : "pendente"),
    pago_em: PAGO.includes(p.status) ? (p.clientPaymentDate || p.paymentDate || null) : null,
    forma_pgto: PAGO.includes(p.status) ? p.billingType : null,
    asaas_payment_id: p.id, link_pagamento: p.invoiceUrl || p.bankSlipUrl || null,
  };
  await db.from("parcelas").upsert(row, { onConflict: "asaas_payment_id" });
}

const handlers: Record<string, (b: any, req: Request) => Promise<unknown>> = {
  // ---------- público ----------
  async status() {
    const { count } = await db.from("admins").select("user_id", { count: "exact", head: true });
    return { temAdmin: (count || 0) > 0 };
  },
  async bootstrap(b) {
    const { count } = await db.from("admins").select("user_id", { count: "exact", head: true });
    if ((count || 0) > 0) throw new Err("O primeiro acesso já foi feito. Entre com seu e-mail e senha.");
    if (!b.email || !b.senha || String(b.senha).length < 8) throw new Err("Informe e-mail e senha com pelo menos 8 caracteres.");
    const { data, error } = await db.auth.admin.createUser({ email: b.email, password: b.senha, email_confirm: true });
    if (error) throw new Err(error.message);
    await db.from("admins").insert({ user_id: data.user!.id, nome: b.nome || "", email: b.email });
    return { ok: true };
  },
  async sign_get(b) {
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status === "cancelado") throw new Err("Este contrato foi cancelado.", 410);
    if (c.status === "rascunho") throw new Err("Este link não está mais ativo.", 410);
    if (c.status === "enviado" && c.token_expira && new Date(c.token_expira) < new Date()) throw new Err("Este link expirou. Peça um novo link à escola.", 410);
    const { data: ass } = await db.from("assinaturas").select("papel,nome,cpf,metodo,ip,assinado_em,imagem,imagem_hash").eq("contrato_id", c.id);
    const feitos: Record<string, any> = {};
    (ass || []).forEach((a: any) => (feitos[a.papel] = a));
    const sig = papeisNecessarios(c).filter((p) => p !== "contratada").map((p) => {
      const d = dadosSignatario(c, p)!;
      return { papel: p, nome: d.nome, email: maskEmail(d.email), assinado: !!feitos[p], assinado_em: feitos[p]?.assinado_em || null };
    });
    return { codigo: c.codigo, aluno: c.aluno, status: c.status, documento: c.documento, documento_hash: c.documento_hash,
      signatarios: sig, contratada_assinou: !!feitos["contratada"], hash_final: c.hash_final, assinado_em: c.assinado_em,
      assinaturas: (ass || []).map((a: any) => ({ ...a, cpf: maskCpf(a.cpf), ip: maskIp(a.ip || "") })) };
  },
  async sign_otp(b, req) {
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status !== "enviado") throw new Err("Este contrato não está aguardando assinatura.");
    if (!["contratante1", "contratante2"].includes(b.papel)) throw new Err("Signatário inválido.");
    const d = dadosSignatario(c, b.papel);
    if (!d || !d.nome) throw new Err("Signatário não encontrado.");
    if (!digits(d.cpf)) throw new Err("O CPF deste responsável não está no contrato. Peça à escola para corrigir.");
    if (digits(b.cpf) !== digits(d.cpf)) {
      await evento(c.id, "cpf_incorreto", { papel: b.papel }, ipOf(req));
      throw new Err("O CPF informado não confere com o do contrato.");
    }
    const { data: ja } = await db.from("assinaturas").select("id").eq("contrato_id", c.id).eq("papel", b.papel).maybeSingle();
    if (ja) throw new Err("Este responsável já assinou.");
    const desde = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from("otp").select("id", { count: "exact", head: true }).eq("contrato_id", c.id).eq("papel", b.papel).gte("created_at", desde);
    if ((count || 0) >= 5) throw new Err("Muitos códigos pedidos. Aguarde 1 hora e tente de novo.");
    const codigo = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    let canal = "escola";
    try {
      const ok = await enviarEmail(d.email, "Código para assinar o contrato · Espaço Pequeno Aprendiz",
        `<p>Olá, ${d.nome}.</p><p>Seu código para assinar o contrato do(a) aluno(a) <b>${c.aluno || ""}</b> é:</p>
         <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${codigo}</p>
         <p>O código vale por 15 minutos. Se você não pediu este código, ignore este e-mail.</p><p>Espaço Pequeno Aprendiz</p>`);
      if (ok) canal = "email";
    } catch (e) {
      await evento(c.id, "erro_email", { msg: String(e) }, ipOf(req));
    }
    await db.from("otp").insert({ contrato_id: c.id, papel: b.papel, codigo, canal, expira: new Date(Date.now() + 15 * 60_000).toISOString() });
    await evento(c.id, "codigo_enviado", { papel: b.papel, canal }, ipOf(req));
    return { canal, email: canal === "email" ? maskEmail(d.email) : "" };
  },
  async sign_submit(b, req) {
    const ip = ipOf(req);
    const c = await contratoPor("token", String(b.token || "x"));
    if (c.status !== "enviado") throw new Err("Este contrato não está aguardando assinatura.");
    if (c.token_expira && new Date(c.token_expira) < new Date()) throw new Err("Este link expirou.");
    if (!b.aceite) throw new Err("É preciso aceitar os termos da assinatura eletrônica.");
    const d = dadosSignatario(c, b.papel);
    if (!d || digits(b.cpf) !== digits(d.cpf)) throw new Err("CPF não confere.");
    const img = String(b.imagem || "");
    if (!img.startsWith("data:image/png;base64,") || img.length > 400_000 || img.length < 800) throw new Err("Desenhe a assinatura antes de enviar.");
    const { data: otps } = await db.from("otp").select("*").eq("contrato_id", c.id).eq("papel", b.papel).eq("usado", false)
      .gt("expira", new Date().toISOString()).order("created_at", { ascending: false }).limit(1);
    const o = otps?.[0];
    if (!o) throw new Err("Peça um novo código.");
    if (o.tentativas >= 5) throw new Err("Muitas tentativas. Peça um novo código.");
    if (String(b.codigo || "").trim() !== o.codigo) {
      await db.from("otp").update({ tentativas: o.tentativas + 1 }).eq("id", o.id);
      throw new Err("Código incorreto.");
    }
    await db.from("otp").update({ usado: true }).eq("id", o.id);
    const metodo = o.canal === "email" ? "Link individual + CPF + código enviado por e-mail + assinatura desenhada"
                                       : "Link individual + CPF + código fornecido pela escola + assinatura desenhada";
    const { error } = await db.from("assinaturas").insert({
      contrato_id: c.id, papel: b.papel, nome: d.nome, cpf: fmtCpf(d.cpf), email: d.email || null, metodo, ip,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 300), imagem: img, imagem_hash: await sha256(img), documento_hash: c.documento_hash,
    });
    if (error) throw new Err(error.code === "23505" ? "Este responsável já assinou." : error.message);
    await evento(c.id, "assinatura", { papel: b.papel, nome: d.nome, canal: o.canal }, ip);
    return await finalizar(c, ip);
  },
  async verificar(b) {
    const cod = String(b.codigo || "").trim().toUpperCase();
    const { data: c } = await db.from("contratos").select("*").eq("codigo", cod).maybeSingle();
    if (!c || c.status === "rascunho") throw new Err("Nenhum documento encontrado com este código.", 404);
    const { data: ass } = await db.from("assinaturas").select("*").eq("contrato_id", c.id);
    const docOk = !!c.documento && (await sha256(c.documento)) === c.documento_hash;
    let assOk = true;
    for (const a of ass || []) {
      if (a.documento_hash !== c.documento_hash || (await sha256(a.imagem)) !== a.imagem_hash) assOk = false;
    }
    const finalOk = c.status === "assinado" ? (await sha256(await canonico(c, ass || []))) === c.hash_final : null;
    return {
      codigo: c.codigo, status: c.status, aluno: c.aluno, criado_em: c.created_at, assinado_em: c.assinado_em,
      documento_hash: c.documento_hash, hash_final: c.hash_final, integro: docOk && assOk && finalOk !== false,
      verificacoes: { documento: docOk, assinaturas: assOk, conjunto: finalOk },
      assinaturas: (ass || []).sort((x: any, y: any) => x.assinado_em.localeCompare(y.assinado_em)).map((a: any) => ({
        papel: a.papel, nome: a.nome, cpf: maskCpf(a.cpf), metodo: a.metodo, ip: maskIp(a.ip || ""), assinado_em: a.assinado_em,
      })),
      pendentes: papeisNecessarios(c).filter((p) => !(ass || []).some((a: any) => a.papel === p)),
    };
  },

  // ---------- administração ----------
  async me(_b, req) { return await adminUser(req); },
  async add_admin(b, req) {
    await adminUser(req);
    if (!b.email || !b.senha || String(b.senha).length < 8) throw new Err("Informe e-mail e senha com pelo menos 8 caracteres.");
    const { data, error } = await db.auth.admin.createUser({ email: b.email, password: b.senha, email_confirm: true });
    if (error) throw new Err(error.message);
    await db.from("admins").insert({ user_id: data.user!.id, nome: b.nome || "", email: b.email });
    return { ok: true };
  },
  async enviar(b, req) {
    const a = await adminUser(req);
    const c = await contratoPor("id", b.id);
    if (c.status !== "rascunho") throw new Err("Só contratos em rascunho podem ser enviados.");
    if (!c.documento || c.documento.length < 1000) throw new Err("Salve o contrato antes de enviar.");
    if (!digits(c.dados?.c1_cpf)) throw new Err("Informe o CPF do Contratante 1: ele é usado para confirmar a assinatura.");
    if (String(c.dados?.c2_nome || "").trim() && !digits(c.dados?.c2_cpf)) throw new Err("Informe o CPF do Contratante 2.");
    const token = rand(24);
    const documento_hash = await sha256(c.documento);
    await db.from("contratos").update({ status: "enviado", token, documento_hash, token_expira: new Date(Date.now() + 30 * 86400_000).toISOString() }).eq("id", c.id);
    await evento(c.id, "enviado", { por: a.email, documento_hash }, ipOf(req));
    return { token, documento_hash };
  },
  async voltar_rascunho(b, req) {
    const a = await adminUser(req);
    const c = await contratoPor("id", b.id);
    if (c.status !== "enviado") throw new Err("Só contratos enviados e ainda não concluídos podem voltar para rascunho.");
    await db.from("assinaturas").delete().eq("contrato_id", c.id);
    await db.from("otp").delete().eq("contrato_id", c.id);
    await db.from("contratos").update({ status: "rascunho", token: null, token_expira: null, documento_hash: null }).eq("id", c.id);
    await evento(c.id, "voltou_rascunho", { por: a.email }, ipOf(req));
    return { ok: true };
  },
  async assinar_contratada(b, req) {
    const a = await adminUser(req);
    const ip = ipOf(req);
    const c = await contratoPor("id", b.id);
    if (c.status !== "enviado") throw new Err("Envie o contrato para assinatura antes de assinar como contratada.");
    const img = String(b.imagem || "");
    if (!img.startsWith("data:image/png;base64,") || img.length > 400_000 || img.length < 800) throw new Err("Desenhe a assinatura.");
    const k = await cfg(["contratada_nome", "contratada_cpf"]);
    const { error } = await db.from("assinaturas").insert({
      contrato_id: c.id, papel: "contratada", nome: k.contratada_nome || "Sara Raquel de Lima Rozendo", cpf: k.contratada_cpf || "136.213.074-51",
      email: a.email, metodo: "Login no painel (" + a.email + ") + assinatura desenhada", ip,
      user_agent: (req.headers.get("user-agent") || "").slice(0, 300), imagem: img, imagem_hash: await sha256(img), documento_hash: c.documento_hash,
    });
    if (error) throw new Err(error.code === "23505" ? "A contratada já assinou este contrato." : error.message);
    await evento(c.id, "assinatura", { papel: "contratada", por: a.email }, ip);
    return await finalizar(c, ip);
  },
  async otp_admin(b, req) {
    await adminUser(req);
    const { data } = await db.from("otp").select("papel,codigo,canal,expira,usado").eq("contrato_id", b.id).eq("usado", false)
      .gt("expira", new Date().toISOString()).order("created_at", { ascending: false });
    return { codigos: data || [] };
  },
  async cfg_get(_b, req) {
    await adminUser(req);
    const c = await cfg(["asaas_env", "asaas_key", "asaas_webhook_token", "smtp_user", "smtp_pass", "smtp_nome", "app_url", "contratada_nome", "contratada_cpf"]);
    return {
      asaas_env: c.asaas_env || "sandbox", asaas_key_ok: !!c.asaas_key, asaas_webhook_token: c.asaas_webhook_token || "",
      smtp_user: c.smtp_user || "", smtp_pass_ok: !!c.smtp_pass, smtp_nome: c.smtp_nome || "Espaço Pequeno Aprendiz",
      app_url: c.app_url || "", contratada_nome: c.contratada_nome || "Sara Raquel de Lima Rozendo", contratada_cpf: c.contratada_cpf || "136.213.074-51",
      webhook_url: SB_URL + "/functions/v1/api?asaas=1",
    };
  },
  async cfg_set(b, req) {
    const a = await adminUser(req);
    const perm = ["asaas_env", "asaas_key", "smtp_user", "smtp_pass", "smtp_nome", "app_url", "contratada_nome", "contratada_cpf"];
    const rows = perm.filter((k) => typeof b[k] === "string" && b[k].trim() !== "").map((k) => ({ chave: k, valor: b[k].trim(), updated_at: new Date().toISOString() }));
    const cur = await cfg(["asaas_webhook_token"]);
    if (!cur.asaas_webhook_token || b.novo_webhook_token) rows.push({ chave: "asaas_webhook_token", valor: rand(20), updated_at: new Date().toISOString() });
    if (rows.length) await db.from("config").upsert(rows);
    await evento(null, "config_alterada", { por: a.email, chaves: rows.map((r) => r.chave) }, ipOf(req));
    return { ok: true };
  },
  async smtp_teste(b, req) {
    const a = await adminUser(req);
    const ok = await enviarEmail(b.para || a.email, "Teste de e-mail · Espaço Pequeno Aprendiz", "<p>O envio de e-mails do sistema está funcionando.</p>");
    if (!ok) throw new Err("Configure o e-mail e a senha de app do Gmail primeiro.");
    return { ok: true };
  },
  async asaas_gerar(b, req) {
    const a = await adminUser(req);
    const c = await contratoPor("id", b.id);
    if (!["enviado", "assinado"].includes(c.status)) throw new Err("Gere as cobranças depois de enviar o contrato para assinatura.");
    const { data: ex } = await db.from("parcelas").select("id").eq("contrato_id", c.id).not("asaas_payment_id", "is", null);
    if (ex && ex.length) throw new Err("As cobranças deste contrato já foram geradas no Asaas. Use \"Atualizar\".");
    const d = c.dados || {};
    const cpf = digits(d.c1_cpf);
    if (!cpf) throw new Err("Informe o CPF do Contratante 1.");
    let cust = (await asaas("/customers?cpfCnpj=" + cpf)).data?.[0];
    if (!cust) cust = await asaas("/customers", "POST", { name: d.c1_nome, cpfCnpj: cpf, email: d.c1_email || undefined, mobilePhone: digits(d.c1_tel) || undefined, externalReference: c.codigo });
    const desc = `Pacote anual 2027 (${c.pacote}) · aluno(a) ${c.aluno} · contrato ${c.codigo}`;
    const pad = (n: number) => String(n).padStart(2, "0");
    let pays: any[] = [];
    if (c.forma === "vista") {
      const due = d.dt_vista || new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
      const p = await asaas("/payments", "POST", { customer: cust.id, billingType: "UNDEFINED", value: Number(c.valor_total), dueDate: due, description: desc, externalReference: c.codigo });
      pays = [p];
    } else {
      const due = `2027-${pad((c.mes_ini ?? 0) + 1)}-${pad(c.dia_venc || 10)}`;
      const p = await asaas("/payments", "POST", { customer: cust.id, billingType: "UNDEFINED", dueDate: due, installmentCount: c.n_parcelas,
        installmentValue: Number(c.valor_parcela), description: desc, externalReference: c.codigo });
      const inst = p.installment;
      pays = inst ? (await asaas("/payments?installment=" + inst + "&limit=100")).data : [p];
      await db.from("contratos").update({ asaas_ref: inst || p.id }).eq("id", c.id);
    }
    await db.from("contratos").update({ asaas_customer_id: cust.id }).eq("id", c.id);
    await db.from("parcelas").delete().eq("contrato_id", c.id).is("asaas_payment_id", null).eq("status", "pendente");
    pays.sort((x, y) => String(x.dueDate).localeCompare(String(y.dueDate)));
    for (let i = 0; i < pays.length; i++) await upsertParcelaAsaas(c.id, pays[i], pays[i].installmentNumber || i + 1);
    await evento(c.id, "cobrancas_asaas", { por: a.email, quantidade: pays.length }, ipOf(req));
    return { ok: true, quantidade: pays.length };
  },
  async asaas_sync(b, req) {
    await adminUser(req);
    const q = db.from("parcelas").select("id,numero,asaas_payment_id").not("asaas_payment_id", "is", null);
    const { data } = b.id ? await q.eq("contrato_id", b.id) : await q.neq("status", "pago");
    let n = 0;
    for (const r of data || []) {
      const p = await asaas("/payments/" + r.asaas_payment_id);
      await upsertParcelaAsaas((await db.from("parcelas").select("contrato_id").eq("id", r.id).single()).data!.contrato_id, p, r.numero);
      n++;
    }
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
    const url = new URL(req.url);
    if (url.searchParams.get("asaas") === "1") return await webhookAsaas(req);
    const b = await req.json().catch(() => ({}));
    const h = handlers[b.acao];
    if (!h) throw new Err("Ação desconhecida.");
    return json(await h(b, req));
  } catch (e) {
    const s = e instanceof Err ? e.s : 500;
    return json({ erro: e instanceof Error ? e.message : String(e) }, s);
  }
});
