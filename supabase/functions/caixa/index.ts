import { db, asaasFetch } from "./segredos.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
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
async function asaas(path: string, body?: unknown) {
  const { data } = await db.from("config").select("chave,valor").in("chave", ["asaas_key", "asaas_env"]);
  const c: Record<string, string> = {}; (data || []).forEach((r: any) => (c[r.chave] = r.valor));
  if (!c.asaas_key) throw new Err("A chave do Asaas não está configurada.");
  const base = c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  const r = await asaasFetch(base, c.asaas_key, path, "POST", body);
  const t: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Err("Asaas: " + (t.errors?.map((e: any) => e.description).join("; ") || "erro " + r.status));
  return t;
}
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const a = await membroFinanceiro(req);
    const b = await req.json().catch(() => ({}));
    const data = /^\d{4}-\d{2}-\d{2}$/.test(String(b.data || "")) && b.data <= hoje() ? String(b.data) : hoje();
    const forma = FORMAS.includes(b.forma) ? b.forma : "PIX";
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
