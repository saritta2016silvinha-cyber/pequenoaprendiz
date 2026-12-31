import { db, asaasFetch } from "./segredos.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Err extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }
const pad = (n: number) => String(n).padStart(2, "0");
const hoje = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
function venc2027(mes: number, dia: number) { const ult = new Date(Date.UTC(2027, mes, 0)).getUTCDate(); return `2027-${pad(mes)}-${pad(Math.min(dia, ult))}`; }
const FORMAS = ["PIX", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Boleto", "Transferência"];

async function acessoOk(jwt: string) {
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/is_membro", { method: "POST", headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, Authorization: "Bearer " + jwt, "Content-Type": "application/json" }, body: "{}" });
  return r.ok && (await r.json()) === true;
}
async function pedirAprovacao(a: any, tipo: string, descricao: string, payload: unknown) {
  const { error } = await db.from("aprovacoes").insert({ tipo, descricao, payload, solicitado_por: a.user_id, email: a.email });
  if (error) throw new Err(error.message);
  await db.from("alertas").insert({ tipo: "aprovacao", titulo: "Aprovação pendente: " + descricao, detalhe: { por: a.email, tipo } });
  return { pendente: true, msg: "Pedido enviado para aprovação do administrador do sistema." };
}
async function membroFinanceiro(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Err("Não autenticado.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Err("Sessão expirada. Entre novamente.", 401);
  const { data: a } = await db.from("admins").select("*").eq("user_id", data.user.id).maybeSingle();
  if (!a || !a.ativo) throw new Err("Usuário sem acesso.", 403);
  if (!(await acessoOk(jwt))) throw new Err("Acesso bloqueado agora (horário, sessão encerrada, sistema desligado ou verificação em duas etapas pendente).", 403);
  const fatores = (data.user.factors || []).filter((f: any) => f.status === "verified");
  let nivel = "aal1"; try { nivel = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || "aal1"; } catch { /* token sem aal */ }
  if (fatores.length && nivel !== "aal2") throw new Err("Confirme a verificação em duas etapas para continuar.", 401);
  if (!(a.papel === "superadmin" || a.papel === "admin" || a.permissoes?.financeiro)) throw new Err("Seu usuário não tem permissão para registrar pagamentos.", 403);
  return a;
}
async function asaasCfg() {
  const { data } = await db.from("config").select("chave,valor").in("chave", ["asaas_key", "asaas_env"]);
  const c: Record<string, string> = {}; (data || []).forEach((r: any) => (c[r.chave] = r.valor));
  if (!c.asaas_key) throw new Err("A chave do Asaas não está configurada.");
  return { key: c.asaas_key, base: c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3" };
}
async function asaasReq(path: string, method = "POST", body?: unknown) {
  const k = await asaasCfg();
  const r = await asaasFetch(k.base, k.key, path, method, body);
  const t: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err("Asaas: " + (t.errors?.map((e: any) => e.description).join("; ") || "erro " + r.status));
  return t;
}
async function asaas(path: string, body?: unknown) { return await asaasReq(path, "POST", body); }
async function evento(contrato_id: string, tipo: string, detalhe: unknown, ip: string) { await db.from("eventos").insert({ contrato_id, tipo, detalhe, ip }); }

async function pagar(p: any, data: string, forma: string, por: string, ip: string) {
  if (p.status === "pago") throw new Err("Esta parcela já está paga.");
  if (p.status === "cancelado") throw new Err("Esta parcela está cancelada.");
  if (p.asaas_payment_id) await asaas("/payments/" + p.asaas_payment_id + "/receiveInCash", { paymentDate: data, value: Number(p.valor), notifyCustomer: false });
  const { error } = await db.from("parcelas").update({ status: "pago", pago_em: data, forma_pgto: forma }).eq("id", p.id);
  if (error) throw new Err(error.message);
  await evento(p.contrato_id, "pagamento_registrado", { parcela: p.numero, valor: Number(p.valor), forma, data, por, asaas: !!p.asaas_payment_id }, ip);
  return { ok: true, parcela: p.numero, valor: Number(p.valor) };
}

// ---------------- cobranças avulsas (PIX, boleto, cartão) ----------------
const r2 = (n: number) => Math.round(n * 100) / 100;
const numBR = (v: unknown) => { let x = String(v ?? "").replace(/[^\d,.-]/g, ""); if (x.indexOf(",") >= 0) x = x.replace(/\./g, "").replace(",", "."); const n = parseFloat(x); return isNaN(n) ? 0 : n; };
const dias = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400_000);
async function taxasAsaas() {
  const { data } = await db.from("config_publica").select("chave,valor").like("chave", "asaas_tx%");
  const c: Record<string, number> = {}; (data || []).forEach((r: any) => (c[r.chave] = numBR(r.valor)));
  return { t1: c.asaas_tx_1 ?? 2.99, t6: c.asaas_tx_6 ?? 3.49, t12: c.asaas_tx_12 ?? 3.99, fixa: c.asaas_tx_fixa ?? 0.49, antec: c.asaas_tx_antec ?? 0 };
}
function taxaCartao(tx: any, n: number) { const pct = n <= 1 ? tx.t1 : n <= 6 ? tx.t6 : tx.t12; const ant = tx.antec > 0 ? tx.antec * (n + 1) / 2 : 0; return { pct: Math.min(30, pct + ant), fixa: tx.fixa }; }
function calcular(b: any, base: number, vencOrig: string | null, tx: any) {
  const multaPct = Math.min(2, Math.max(0, numBR(b.multa_pct))), jurosPct = Math.min(1, Math.max(0, numBR(b.juros_pct)));
  const atraso = vencOrig && b.encargos !== false ? Math.max(0, dias(vencOrig, hoje())) : 0;
  const multa = atraso > 0 ? r2(base * multaPct / 100) : 0, juros = atraso > 0 ? r2(base * jurosPct / 100 / 30 * atraso) : 0;
  let sub = r2(base + multa + juros);
  const desconto = Math.min(sub - 1, Math.max(0, numBR(b.desconto)));
  sub = r2(sub - desconto);
  const forma = ["UNDEFINED", "PIX", "BOLETO", "CREDIT_CARD"].includes(b.forma) ? b.forma : "UNDEFINED";
  const n = forma === "CREDIT_CARD" ? Math.min(12, Math.max(1, parseInt(b.parcelas) || 1)) : 1;
  let total = sub;
  if (forma === "CREDIT_CARD" && b.repassar) { const t = taxaCartao(tx, n); total = Math.ceil(((sub + t.fixa) / (1 - t.pct / 100)) * 100) / 100; if (n > 1) total = r2(Math.ceil(total / n * 100) / 100 * n); }
  return { forma, n, multaPct, jurosPct, atraso, multa, juros, desconto, acrescimo: r2(total - sub), total };
}
async function clienteAsaas(b: any, c: any) {
  if (c?.asaas_customer_id) return { id: c.asaas_customer_id, nome: c.dados?.c1_nome || c.responsavel, cpf: c.dados?.c1_cpf, tel: c.dados?.c1_tel, email: c.dados?.c1_email };
  const d = c?.dados || {};
  const nome = String(c ? (d.c1_nome || c.responsavel) : b.nome || "").trim(), cpf = String(c ? (d.c1_cpf || c.responsavel_cpf) : b.cpf || "").replace(/\D/g, "");
  const tel = String(c ? d.c1_tel : b.tel || "").replace(/\D/g, ""), email = String(c ? d.c1_email : b.email || "").trim();
  if (!nome) throw new Err("Informe o nome do cliente.");
  if (cpf.length !== 11 && cpf.length !== 14) throw new Err("Informe o CPF (ou CNPJ) do cliente: o Asaas exige.");
  let cust = (await asaasReq("/customers?cpfCnpj=" + cpf, "GET")).data?.[0];
  if (!cust) cust = await asaas("/customers", { name: nome, cpfCnpj: cpf, email: email || undefined, mobilePhone: tel || undefined, externalReference: c?.codigo || undefined });
  if (c) await db.from("contratos").update({ asaas_customer_id: cust.id }).eq("id", c.id);
  return { id: cust.id, nome, cpf, tel, email };
}
const STATUS_PAGO = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"];
async function aplicarContrato(cb: any, pagoEm: string, billing: string, por: string, ip: string) {
  if (!cb.convite_id || cb.aplicada) return false;
  const { data: cv } = await db.from("convites").select("contrato_id").eq("id", cb.convite_id).maybeSingle();
  if (!cv?.contrato_id) return false;
  const { data: c } = await db.from("contratos").select("*").eq("id", cv.contrato_id).maybeSingle();
  if (!c || c.tipo !== "contrato" || !["enviado", "assinado"].includes(c.status)) return false;
  if (c.forma === "vista" && Number(cb.valor_original) < Number(c.valor_total) - 1) {
    await db.from("cobrancas").update({ aplicada: true, contrato_id: c.id, obs: "Contrato escolhido à vista: o pagamento foi menor que o total. Confira e registre manualmente." }).eq("id", cb.id);
    await db.from("alertas").insert({ tipo: "cobranca", titulo: "Conferir pagamento: " + (c.aluno || "") + " escolheu pagar à vista, mas a cobrança paga foi de uma mensalidade", detalhe: { contrato: c.codigo } });
    return false;
  }
  const FM: Record<string, string> = { PIX: "PIX", BOLETO: "Boleto", CREDIT_CARD: "Cartão de crédito" };
  let { data: ps } = await db.from("parcelas").select("*").eq("contrato_id", c.id).neq("status", "cancelado").order("numero");
  let criadas = 0;
  if (!ps?.length) {
    const rows: any[] = [];
    if (c.forma === "vista") rows.push({ contrato_id: c.id, numero: 1, vencimento: pagoEm, valor: c.valor_total, status: "pendente" });
    else for (let i = 0; i < c.n_parcelas; i++) rows.push({ contrato_id: c.id, numero: i + 1, vencimento: i === 0 ? pagoEm : venc2027(Math.min(12, (c.mes_ini ?? 0) + i + 1), c.dia_venc || 10), valor: c.valor_parcela, status: "pendente" });
    const r = await db.from("parcelas").insert(rows).select("*"); if (r.error) throw new Err(r.error.message);
    ps = r.data!.sort((x: any, y: any) => x.numero - y.numero); criadas = rows.length;
    await evento(c.id, "parcelas_criadas", { quantidade: rows.length, por: por + " (pagamento da cobrança com contrato)" }, ip);
    try {
      await asaasCfg();
      const cli = await clienteAsaas({}, c);
      const { data: cf } = await db.from("config_publica").select("chave,valor").in("chave", ["cob_multa", "cob_juros"]);
      const k: Record<string, number> = {}; (cf || []).forEach((x: any) => (k[x.chave] = numBR(x.valor)));
      for (const p of ps.slice(1)) {
        let due = p.vencimento; if (due < hoje()) due = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
        const pay = await asaas("/payments", { customer: cli.id, billingType: "UNDEFINED", value: Number(p.valor), dueDate: due, description: "Parcela " + p.numero + "/" + ps.length + " · Pacote anual 2027 (" + c.pacote + ") · aluno(a) " + c.aluno + " · contrato " + c.codigo, externalReference: c.codigo, fine: { value: Math.min(2, k.cob_multa ?? 2) }, interest: { value: Math.min(1, k.cob_juros ?? 1) } });
        await db.from("parcelas").update({ asaas_payment_id: pay.id, link_pagamento: pay.invoiceUrl || pay.bankSlipUrl || null }).eq("id", p.id);
      }
    } catch (e) { await evento(c.id, "erro_asaas", { msg: "Parcelas criadas no sistema, mas não no Asaas: " + String(e) }, ip); }
  }
  const p1 = (ps || []).find((p: any) => p.status === "pendente");
  if (p1) {
    if (p1.asaas_payment_id && p1.asaas_payment_id !== cb.asaas_id) { try { await asaasReq("/payments/" + p1.asaas_payment_id, "DELETE"); } catch (_e) { /* já removida */ } }
    await db.from("parcelas").update({ status: "pago", pago_em: pagoEm, forma_pgto: FM[billing] || "PIX", asaas_payment_id: null, link_pagamento: null, obs: ((p1.obs || "") + " Quitada pela cobrança enviada com o contrato (R$ " + Number(cb.valor_final).toFixed(2).replace(".", ",") + ")").trim() }).eq("id", p1.id);
    await evento(c.id, "pagamento_registrado", { parcela: p1.numero, valor: Number(cb.valor_final), forma: billing, por: por + " (cobrança Asaas com contrato)" }, ip);
  }
  await db.from("cobrancas").update({ aplicada: true, contrato_id: c.id, parcela_id: p1?.id || null }).eq("id", cb.id);
  return true;
}
async function sincronizar(cb: any, por: string, ip: string) {
  if (cb.status === "pago" && cb.convite_id && !cb.aplicada) { await aplicarContrato(cb, cb.pago_em || hoje(), cb.forma_paga || "PIX", por, ip); return "pago"; }
  if (!cb.asaas_id || cb.status === "cancelado" || cb.status === "pago") return cb.status;
  const p = await asaasReq("/payments/" + cb.asaas_id, "GET");
  let st = STATUS_PAGO.includes(p.status) ? "pago" : p.status === "OVERDUE" ? "vencido" : ["DELETED", "REFUNDED", "REFUND_REQUESTED"].includes(p.status) || p.deleted ? "cancelado" : "pendente";
  if (st === cb.status) return st;
  const upd: any = { status: st };
  if (st === "pago") {
    upd.pago_em = (p.paymentDate || p.clientPaymentDate || p.confirmedDate || hoje()).slice(0, 10); upd.forma_paga = p.billingType;
    if (cb.parcela_id) {
      const { data: pa } = await db.from("parcelas").select("*").eq("id", cb.parcela_id).maybeSingle();
      if (pa && pa.status !== "pago") {
        if (pa.asaas_payment_id && pa.asaas_payment_id !== cb.asaas_id) { try { await asaasReq("/payments/" + pa.asaas_payment_id, "DELETE"); } catch (_e) { /* cobrança antiga já tratada */ } }
        const FM: Record<string, string> = { PIX: "PIX", BOLETO: "Boleto", CREDIT_CARD: "Cartão de crédito" };
        await db.from("parcelas").update({ status: "pago", pago_em: upd.pago_em, forma_pgto: FM[p.billingType] || "PIX", obs: ((pa.obs || "") + " Paga pela cobrança avulsa (R$ " + Number(cb.valor_final).toFixed(2).replace(".", ",") + ")").trim() }).eq("id", pa.id);
        await evento(pa.contrato_id, "pagamento_registrado", { parcela: pa.numero, valor: Number(cb.valor_final), forma: p.billingType, por: por + " (cobrança Asaas)" }, ip);
      }
    }
  }
  await db.from("cobrancas").update(upd).eq("id", cb.id);
  if (st === "pago" && cb.convite_id) await aplicarContrato({ ...cb, ...upd }, upd.pago_em, p.billingType, por, ip);
  return st;
}
const C: Record<string, (a: any, b: any, ip: string) => Promise<unknown>> = {
  async cobranca_criar(a, b, ip) {
    let c: any = null, pa: any = null;
    if (b.contrato_id) { const r = await db.from("contratos").select("*").eq("id", b.contrato_id).maybeSingle(); c = r.data; if (!c) throw new Err("Contrato não encontrado."); }
    if (b.parcela_id) {
      const r = await db.from("parcelas").select("*").eq("id", b.parcela_id).maybeSingle(); pa = r.data;
      if (!pa || (c && pa.contrato_id !== c.id)) throw new Err("Parcela não encontrada."); if (pa.status === "pago") throw new Err("Esta parcela já está paga.");
      if (!c) { const r2c = await db.from("contratos").select("*").eq("id", pa.contrato_id).maybeSingle(); c = r2c.data; }
    }
    let conv: any = null;
    if (b.convite_id) { const r = await db.from("convites").select("id,token,contrato_id").eq("id", b.convite_id).maybeSingle(); conv = r.data; if (!conv) throw new Err("Link de contrato não encontrado."); }
    const base = pa ? Number(pa.valor) : numBR(b.valor);
    if (!(base >= 5)) throw new Err("O valor mínimo de uma cobrança no Asaas é R$ 5,00.");
    const desc = String(b.descricao || (pa ? "Parcela " + pa.numero + " do contrato " + c.codigo + " · aluno(a) " + c.aluno : "")).trim().slice(0, 400);
    if (!desc) throw new Err("Informe a descrição da cobrança.");
    let venc = /^\d{4}-\d{2}-\d{2}$/.test(String(b.vencimento || "")) ? String(b.vencimento) : hoje();
    if (venc < hoje()) venc = hoje();
    const escolha = b.forma === "ESCOLHA";
    const k = calcular(escolha ? { ...b, forma: "PIX" } : b, base, pa ? pa.vencimento : null, await taxasAsaas());
    const cli = await clienteAsaas(b, c);
    if (escolha) {
      const token = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const max = Math.min(12, Math.max(1, parseInt(b.parcelas_max) || 12));
      const { data: cbx, error: ex } = await db.from("cobrancas").insert({ contrato_id: c?.id || null, parcela_id: pa?.id || null, cliente_nome: cli.nome, cliente_cpf: cli.cpf || null, cliente_tel: cli.tel || null, cliente_email: cli.email || null,
        descricao: desc, forma: "ESCOLHA", parcelas_cartao: 1, parcelas_max: max, aceita_pix: b.aceita_pix !== false, valor_original: base, multa: k.multa, juros: k.juros, acrescimo_cartao: 0, desconto: k.desconto, valor_final: k.total, base_liquida: k.total,
        vencimento: venc, multa_pct: k.multaPct, juros_pct: k.jurosPct, dias_atraso: k.atraso, token, asaas_customer: cli.id, link: String(b.app_url || "").replace(/\/$/, "") + "/pagar?t=" + token, criado_por: a.email,
        convite_id: conv?.id || null, contrato_link: conv && String(b.contrato_link || "").includes(conv.token) ? String(b.contrato_link).slice(0, 300) : null }).select("*").single();
      if (ex) throw new Err(ex.message);
      if (c) await evento(c.id, "cobranca_avulsa", { valor: k.total, forma: "cliente escolhe (até " + max + "x)", parcela: pa?.numero || null, por: a.email }, ip);
      return { ok: true, cobranca: cbx };
    }
    const extra = [k.multa ? "multa R$ " + k.multa.toFixed(2) : "", k.juros ? "juros de " + k.atraso + " dia(s) R$ " + k.juros.toFixed(2) : "", k.desconto ? "desconto R$ " + k.desconto.toFixed(2) : ""].filter(Boolean).join(", ");
    const payload: any = { customer: cli.id, billingType: k.forma, dueDate: venc, description: (desc + (extra ? " (" + extra.replace(/\./g, ",") + ")" : "")).slice(0, 500), externalReference: c?.codigo || undefined };
    if (k.forma !== "CREDIT_CARD") { payload.fine = { value: k.multaPct }; payload.interest = { value: k.jurosPct }; }
    if (k.n > 1) { payload.installmentCount = k.n; payload.totalValue = k.total; } else payload.value = k.total;
    const p = await asaas("/payments", payload);
    const { data: cb, error } = await db.from("cobrancas").insert({ contrato_id: c?.id || null, parcela_id: pa?.id || null, cliente_nome: cli.nome, cliente_cpf: cli.cpf || null, cliente_tel: cli.tel || null, cliente_email: cli.email || null,
      descricao: desc, forma: k.forma, parcelas_cartao: k.n, valor_original: base, multa: k.multa, juros: k.juros, acrescimo_cartao: k.acrescimo, desconto: k.desconto, valor_final: k.total, vencimento: venc,
      multa_pct: k.multaPct, juros_pct: k.jurosPct, dias_atraso: k.atraso, asaas_id: p.id, asaas_installment: p.installment || null, link: p.invoiceUrl || p.bankSlipUrl || null, criado_por: a.email,
      convite_id: conv?.id || null, contrato_link: conv && String(b.contrato_link || "").includes(conv.token) ? String(b.contrato_link).slice(0, 300) : null }).select("*").single();
    if (error) throw new Err(error.message);
    if (c) await evento(c.id, "cobranca_avulsa", { valor: k.total, forma: k.forma, parcela: pa?.numero || null, por: a.email }, ip);
    return { ok: true, cobranca: cb };
  },
  async cobranca_sync(a, b, ip) {
    let q = db.from("cobrancas").select("*").or("status.in.(pendente,vencido),and(status.eq.pago,aplicada.eq.false,convite_id.not.is.null)").order("created_at", { ascending: false }).limit(60);
    if (b.id) q = db.from("cobrancas").select("*").eq("id", b.id);
    const { data } = await q; let n = 0, pagas = 0;
    for (const cb of data || []) { try { const st = await sincronizar(cb, a.email, ip); n++; if (st === "pago") pagas++; } catch (_e) { /* segue as demais */ } }
    return { ok: true, conferidas: n, pagas };
  },
  async cobranca_cancelar(a, b) {
    if (!(a.papel === "superadmin" || a.papel === "admin")) throw new Err("Somente administradores cancelam cobranças.", 403);
    const { data: cb } = await db.from("cobrancas").select("*").eq("id", b.id).maybeSingle();
    if (!cb) throw new Err("Cobrança não encontrada."); if (cb.status === "pago") throw new Err("Esta cobrança já foi paga.");
    if (cb.asaas_id) { try { await asaasReq(cb.asaas_installment ? "/installments/" + cb.asaas_installment : "/payments/" + cb.asaas_id, "DELETE"); } catch (e) { if (!/404|not found|removid/i.test(String(e))) throw e; } }
    await db.from("cobrancas").update({ status: "cancelado", obs: "Cancelada por " + a.email }).eq("id", cb.id);
    return { ok: true };
  },
};

// ---------------- página pública de pagamento (cliente escolhe as parcelas) ----------------
async function cobPorToken(t: unknown) {
  const tk = String(t || ""); if (!/^[0-9a-f]{32}$/.test(tk)) throw new Err("Link inválido.", 404);
  const { data: cb } = await db.from("cobrancas").select("*").eq("token", tk).maybeSingle();
  if (!cb) throw new Err("Link de pagamento não encontrado.", 404);
  return cb;
}
function opcoes(cb: any, tx: any) {
  const base = Number(cb.base_liquida ?? cb.valor_final), L: any[] = [];
  if (cb.aceita_pix) { L.push({ id: "PIX", forma: "PIX", n: 1, total: base, titulo: "PIX" }); L.push({ id: "BOLETO", forma: "BOLETO", n: 1, total: base, titulo: "Boleto" }); }
  for (let n = 1; n <= (cb.parcelas_max || 1); n++) { const t = taxaCartao(tx, n); let tot = Math.ceil(((base + t.fixa) / (1 - t.pct / 100)) * 100) / 100; if (n > 1) tot = r2(Math.ceil(tot / n * 100) / 100 * n); L.push({ id: "C" + n, forma: "CREDIT_CARD", n, total: tot, parcela: r2(tot / n), titulo: n === 1 ? "Cartão de crédito à vista" : "Cartão em " + n + "x" }); }
  return L;
}
const P: Record<string, (b: any, ip: string) => Promise<unknown>> = {
  async pagar_info(b) {
    const cb = await cobPorToken(b.t);
    const base = { cliente: String(cb.cliente_nome || "").split(" ")[0], descricao: cb.descricao, vencimento: cb.vencimento, status: cb.status, contrato_link: cb.contrato_link || null };
    if (cb.status === "pago" || cb.status === "cancelado") return { ...base, opcoes: [] };
    return { ...base, valor: Number(cb.base_liquida ?? cb.valor_final), escolhido: cb.asaas_id ? { titulo: String(cb.obs || "").replace("Cliente escolheu: ", ""), n: cb.parcelas_cartao, total: Number(cb.valor_final), link: cb.asaas_link } : null, opcoes: opcoes(cb, await taxasAsaas()) };
  },
  async pagar_escolher(b, ip) {
    const cb = await cobPorToken(b.t);
    if (cb.status === "pago") throw new Err("Esta cobrança já foi paga. Obrigado!");
    if (cb.status === "cancelado") throw new Err("Esta cobrança foi cancelada. Fale com a escola.");
    if ((cb.escolhas || 0) >= 8) throw new Err("Limite de alterações atingido. Fale com a escola pelo WhatsApp.", 429);
    const op = opcoes(cb, await taxasAsaas()).find((o) => o.id === String(b.opcao || ""));
    if (!op) throw new Err("Escolha uma das opções de pagamento.");
    if (cb.asaas_id) { try { await asaasReq(cb.asaas_installment ? "/installments/" + cb.asaas_installment : "/payments/" + cb.asaas_id, "DELETE"); } catch (_e) { /* já removida */ } }
    let venc = cb.vencimento < hoje() ? hoje() : cb.vencimento;
    const payload: any = { customer: cb.asaas_customer, billingType: op.forma, dueDate: venc, description: String(cb.descricao).slice(0, 450), externalReference: undefined };
    if (op.forma !== "CREDIT_CARD") { payload.fine = { value: Number(cb.multa_pct ?? 2) }; payload.interest = { value: Number(cb.juros_pct ?? 1) }; }
    if (op.n > 1) { payload.installmentCount = op.n; payload.totalValue = op.total; } else payload.value = op.total;
    const p = await asaas("/payments", payload);
    const link = p.invoiceUrl || p.bankSlipUrl || null;
    await db.from("cobrancas").update({ asaas_id: p.id, asaas_installment: p.installment || null, asaas_link: link, parcelas_cartao: op.n, valor_final: op.total, acrescimo_cartao: r2(op.total - Number(cb.base_liquida ?? cb.valor_final)), forma_paga: null, escolhas: (cb.escolhas || 0) + 1, obs: "Cliente escolheu: " + op.titulo }).eq("id", cb.id);
    if (cb.contrato_id) await evento(cb.contrato_id, "cobranca_escolha", { opcao: op.titulo, total: op.total }, ip);
    return { ok: true, link };
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const b = await req.json().catch(() => ({}));
    if (P[b.acao]) return json(await P[b.acao](b, ip));
    const tk = req.headers.get("x-cron") || "";
    let a: any;
    if (tk.length > 20) {
      const { data: ct } = await db.from("config").select("valor").eq("chave", "cron_token").maybeSingle();
      if (!ct?.valor || ct.valor !== tk || b.acao !== "cobranca_sync") throw new Err("Não autorizado.", 401);
      a = { email: "sistema (automático)", papel: "superadmin" };
    } else a = await membroFinanceiro(req);
    const data = /^\d{4}-\d{2}-\d{2}$/.test(String(b.data || "")) && b.data <= hoje() ? String(b.data) : hoje();
    const forma = FORMAS.includes(b.forma) ? b.forma : "PIX";
    if (C[b.acao]) return json(await C[b.acao](a, b, ip));
    if (b.acao === "parcela_pagar") {
      const { data: p } = await db.from("parcelas").select("*").eq("id", b.id).maybeSingle();
      if (!p) throw new Err("Parcela não encontrada.");
      return json(await pagar(p, data, forma, a.email, ip));
    }
    if (b.acao === "parcela_desfazer") {
      const { data: p } = await db.from("parcelas").select("*").eq("id", b.id).maybeSingle();
      if (!p || p.status !== "pago") throw new Err("Parcela não está paga.");
      if (a.papel !== "superadmin") return json(await pedirAprovacao(a, "desfazer_pagamento", "Desfazer pagamento da parcela " + p.numero + " (R$ " + Number(p.valor).toFixed(2).replace(".", ",") + ")", { acao: "parcela_desfazer", fn: "caixa", id: p.id, contrato_id: p.contrato_id }));
      if (p.asaas_payment_id) {
        await asaas("/payments/" + p.asaas_payment_id + "/undoReceivedInCash");
      }
      await db.from("parcelas").update({ status: "pendente", pago_em: null, forma_pgto: null }).eq("id", p.id);
      await evento(p.contrato_id, "pagamento_desfeito", { parcela: p.numero, por: a.email }, ip);
      return json({ ok: true });
    }
    if (b.acao === "primeira_paga") {
      const { data: c } = await db.from("contratos").select("*").eq("id", b.contrato_id).maybeSingle();
      if (!c || c.tipo !== "contrato" || !["enviado", "assinado"].includes(c.status)) throw new Err("Contrato não encontrado ou ainda em rascunho.");
      let { data: ps } = await db.from("parcelas").select("*").eq("contrato_id", c.id).neq("status", "cancelado").order("numero");
      if (!ps?.length) {
        const rows: any[] = [];
        if (c.forma === "vista") rows.push({ contrato_id: c.id, numero: 1, vencimento: data, valor: c.valor_total, status: "pendente" });
        else for (let i = 0; i < c.n_parcelas; i++) rows.push({ contrato_id: c.id, numero: i + 1, vencimento: i === 0 ? data : venc2027(Math.min(12, (c.mes_ini ?? 0) + i + 1), c.dia_venc || 10), valor: c.valor_parcela, status: "pendente" });
        const r = await db.from("parcelas").insert(rows).select("*");
        if (r.error) throw new Err(r.error.message);
        ps = r.data!.sort((x: any, y: any) => x.numero - y.numero);
        await evento(c.id, "parcelas_criadas", { quantidade: rows.length, por: a.email }, ip);
      }
      return json(await pagar(ps[0], data, forma, a.email, ip));
    }
    throw new Err("Ação desconhecida.");
  } catch (e) {
    return json({ erro: e instanceof Error ? e.message : String(e) }, e instanceof Err ? e.s : 500);
  }
});
