import { db, asaasFetch } from "./segredos.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Err extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }
const enc = new TextEncoder();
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
async function sha256(s: string) { const h = await crypto.subtle.digest("SHA-256", enc.encode(s)); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const rand = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const hoje = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);

function aal(jwt: string) { try { return JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || "aal1"; } catch { return "aal1"; } }
async function membro(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) throw new Err("Não autenticado.", 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Err("Sessão expirada. Entre novamente.", 401);
  const { data: a } = await db.from("admins").select("*").eq("user_id", data.user.id).maybeSingle();
  if (!a || !a.ativo) throw new Err("Usuário sem acesso.", 403);
  if (!(await acessoOk(jwt))) throw new Err("Acesso bloqueado agora (horário, sessão encerrada, sistema desligado ou verificação em duas etapas pendente).", 403);
  const fatores = (data.user.factors || []).filter((f: any) => f.status === "verified");
  if (fatores.length && aal(jwt) !== "aal2") throw new Err("Confirme a verificação em duas etapas para continuar.", 401);
  const full = a.papel === "superadmin" || a.papel === "admin";
  return { ...a, full, pode: (p: string) => full || !!a.permissoes?.[p] };
}
async function cfg(keys: string[]) { const { data } = await db.from("config").select("chave,valor").in("chave", keys); const o: Record<string, string> = {}; (data || []).forEach((r: any) => (o[r.chave] = r.valor)); return o; }
async function evento(contrato_id: string, tipo: string, detalhe: unknown, ip: string) { await db.from("eventos").insert({ contrato_id, tipo, detalhe, ip }); }
function limpar(h: string) { return String(h || "").replace(/<\s*(script|iframe|object|embed|link|meta|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "").replace(/<\s*(script|iframe|object|embed|link|meta)[^>]*>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/javascript:/gi, ""); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const a = await membro(req);
    const b = await req.json().catch(() => ({}));

    if (b.acao === "declaracao_criar") {
      if (!a.pode("contratos") && !a.pode("financeiro")) throw new Err("Seu usuário não tem permissão para emitir declarações.", 403);
      const token = String(b.token || "");
      if (!/^[0-9a-f]{40}$/.test(token)) throw new Err("Token inválido.");
      const documento = limpar(b.documento);
      if (documento.length < 100) throw new Err("Declaração vazia.");
      const { data: c } = await db.from("contratos").select("id").eq("id", b.contrato_id).maybeSingle();
      if (!c) throw new Err("Contrato não encontrado.");
      const { data: m, error } = await db.from("comunicados").insert({ tipo: "declaracao", contrato_id: c.id, token, titulo: String(b.titulo || "Declaração").slice(0, 120), referencia: hoje(),
        documento, documento_hash: await sha256(documento), resumo: b.resumo || null, criado_por: a.user_id, enviado_em: null }).select("id").single();
      if (error) throw new Err(error.message);
      await evento(c.id, "declaracao_emitida", { titulo: b.titulo, por: a.email }, ip);
      return json({ id: m.id, token });
    }

    if (b.acao === "rescisao_criar") {
      if (!a.full) throw new Err("Somente administradores emitem o termo de rescisão.", 403);
      const { data: pai } = await db.from("contratos").select("*").eq("id", b.id).maybeSingle();
      if (!pai || pai.tipo !== "contrato") throw new Err("Contrato não encontrado.");
      if (pai.status !== "assinado") throw new Err("O termo de rescisão é feito para contratos assinados. Para os demais, use o cancelamento simples.");
      const { data: abertos } = await db.from("contratos").select("id").eq("pai_id", pai.id).eq("tipo", "rescisao").in("status", ["enviado", "assinado"]);
      if (abertos?.length) throw new Err("Já existe um termo de rescisão para este contrato.");
      if (a.papel !== "superadmin") return json(await pedirAprovacao(a, "rescisao", "Termo de rescisão do contrato nº " + pai.codigo + " (" + (pai.aluno || "") + ")", { ...b, fn: "docs" }));
      const documento = limpar(b.documento);
      if (documento.length < 300) throw new Err("Termo vazio.");
      const r = b.rescisao || {};
      const k = await cfg(["link_dias"]);
      const dias = Math.min(180, Math.max(1, parseInt(k.link_dias || "30") || 30));
      const token = rand(24);
      const { data: novo, error } = await db.from("contratos").insert({ tipo: "rescisao", pai_id: pai.id, status: "enviado", origem: "painel", dados: pai.dados,
        aditivo: { protocolo: r.protocolo, modalidade: r.modalidade, saldo: Number(r.saldo) || 0, devido: Number(r.devido) || 0, pago: Number(r.pago) || 0, multa: Number(r.multa) || 0, proporcional: Number(r.proporcional) || 0, semanas: Number(r.semanas) || 0, motivo: String(r.motivo || "").slice(0, 300) },
        aluno: pai.aluno, responsavel: pai.responsavel, responsavel_cpf: pai.responsavel_cpf, responsavel_email: pai.responsavel_email, responsavel_tel: pai.responsavel_tel,
        pacote: pai.pacote, valor_total: pai.valor_total, forma: pai.forma, n_parcelas: pai.n_parcelas, valor_parcela: pai.valor_parcela, horario_id: pai.horario_id,
        documento, documento_hash: await sha256(documento), token, token_expira: new Date(Date.now() + dias * 86400_000).toISOString() }).select("id").single();
      if (error) throw new Err(error.message);
      await evento(pai.id, "rescisao_criada", { por: a.email, modalidade: r.modalidade, saldo: r.saldo }, ip);
      return json({ id: novo.id, token });
    }

    if (b.acao === "asaas_cancelar") {
      if (!a.pode("financeiro")) throw new Err("Sem permissão.", 403);
      if (a.papel !== "superadmin") { const { data: cc } = await db.from("contratos").select("codigo,aluno").eq("id", b.contrato_id).maybeSingle(); return json(await pedirAprovacao(a, "cancelar_cobrancas", "Cancelar no Asaas as cobranças do contrato nº " + (cc?.codigo || "?") + " (" + (cc?.aluno || "") + ")", { ...b, fn: "docs" })); }
      const { data: ps } = await db.from("parcelas").select("*").eq("contrato_id", b.contrato_id).eq("status", "cancelado").eq("obs", "cancelada_rescisao").not("asaas_payment_id", "is", null);
      const c = await cfg(["asaas_key", "asaas_env"]);
      if (!c.asaas_key) throw new Err("A chave do Asaas não está configurada.");
      const base = c.asaas_env === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
      let n = 0; const falhas: string[] = [];
      for (const p of ps || []) {
        const r = await asaasFetch(base, c.asaas_key, "/payments/" + p.asaas_payment_id, "DELETE");
        if (r.ok || r.status === 404) { n++; await db.from("parcelas").update({ obs: "cancelada_rescisao_asaas" }).eq("id", p.id); }
        else falhas.push(String(p.numero));
      }
      await evento(b.contrato_id, "asaas_cancelado", { quantidade: n, falhas, por: a.email }, ip);
      return json({ ok: true, removidas: n, falhas });
    }
    throw new Err("Ação desconhecida.");
  } catch (e) {
    return json({ erro: e instanceof Error ? e.message : String(e) }, e instanceof Err ? e.s : 500);
  }
});
