import { db } from "./segredos.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Err extends Error { s: number; constructor(m: string, s = 400) { super(m); this.s = s; } }
const enc = new TextEncoder();
async function sha256(s: string) { const h = await crypto.subtle.digest("SHA-256", enc.encode(s)); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const rand = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const dig = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const txt = (s: unknown, n: number) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, n);
const ipOf = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
const ANO_INI = "2026-12-01";

async function sistemaOk() {
  const { data } = await db.rpc("sistema_status");
  if (data && data.ativo === false) throw new Err(data.mensagem || "O sistema está em manutenção. Tente mais tarde.", 503);
}
async function sessao(b: any) {
  const t = String(b.token || "");
  if (!/^[0-9a-f]{64}$/.test(t)) throw new Err("Entre novamente.", 401);
  const { data: s } = await db.from("portal_sessoes").select("cpf,expira").eq("token_hash", await sha256(t)).maybeSingle();
  if (!s || new Date(s.expira) < new Date()) throw new Err("Sua sessão expirou. Entre novamente.", 401);
  const { data: a } = await db.from("portal_acessos").select("ativo").eq("cpf", s.cpf).maybeSingle();
  if (!a?.ativo) throw new Err("Seu acesso foi encerrado pela escola. Peça um novo código.", 401);
  return s.cpf as string;
}
async function meusContratos(cpf: string) {
  const { data: ids } = await db.rpc("portal_contratos_cpf", { p_cpf: cpf });
  const papel: Record<string, string> = {}; (ids || []).forEach((x: any) => (papel[x.id] = x.papel));
  if (!(ids || []).length) return { cs: [] as any[], papel };
  const { data: cs } = await db.from("contratos").select("id,codigo,aluno,pacote,status,token,valor_total,forma,n_parcelas,valor_parcela,assinado_em,horario_id,dados,created_at").in("id", Object.keys(papel)).order("created_at", { ascending: false });
  return { cs: cs || [], papel };
}

const A: Record<string, (b: any, req: Request) => Promise<unknown>> = {
  async solicitar(b, req) {
    await sistemaOk();
    const cpf = dig(b.cpf), ip = ipOf(req);
    if (cpf.length !== 11) throw new Err("Digite o CPF completo.");
    const tel = dig(b.telefone);
    if (tel.length < 10) throw new Err("Digite um WhatsApp com DDD para a escola enviar o código.");
    const desde = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from("portal_solicitacoes").select("id", { count: "exact", head: true }).eq("ip", ip).gte("em", desde);
    if ((count || 0) >= 8) throw new Err("Muitos pedidos seguidos. Tente mais tarde.", 429);
    const { data: ids } = await db.rpc("portal_contratos_cpf", { p_cpf: cpf });
    if ((ids || []).length) {
      const { data: ja } = await db.from("portal_solicitacoes").select("id").eq("cpf", cpf).eq("status", "pendente").limit(1);
      if (ja?.length) await db.from("portal_solicitacoes").update({ telefone: tel, nome: txt(b.nome, 80), em: new Date().toISOString(), ip }).eq("id", ja[0].id);
      else await db.from("portal_solicitacoes").insert({ cpf, telefone: tel, nome: txt(b.nome, 80), ip });
    }
    return { ok: true, msg: "Pedido recebido. Se o CPF for de um responsável cadastrado, a escola vai enviar seu código de acesso pelo WhatsApp informado." };
  },
  async entrar(b, req) {
    await sistemaOk();
    const cpf = dig(b.cpf), cod = String(b.codigo || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cpf.length !== 11 || cod.length < 6) throw new Err("Digite o CPF e o código de acesso.");
    const { data: a } = await db.from("portal_acessos").select("*").eq("cpf", cpf).maybeSingle();
    if (!a || !a.ativo) throw new Err("CPF ou código incorretos. Se ainda não tem código, toque em Pedir código de acesso.", 401);
    if (a.bloqueado_ate && new Date(a.bloqueado_ate) > new Date()) throw new Err("Muitas tentativas erradas. Aguarde " + Math.ceil((new Date(a.bloqueado_ate).getTime() - Date.now()) / 60000) + " minuto(s) e tente de novo.", 429);
    if ((await sha256(cod)) !== a.codigo_hash) {
      const n = (a.tentativas || 0) + 1;
      await db.from("portal_acessos").update(n >= 5 ? { tentativas: 0, bloqueado_ate: new Date(Date.now() + 15 * 60000).toISOString() } : { tentativas: n }).eq("cpf", cpf);
      if (n >= 5) await db.from("alertas").insert({ tipo: "senha_errada", titulo: "Portal do responsável: 5 códigos errados para o CPF ***." + cpf.slice(3, 6) + "." + cpf.slice(6, 9) + "-**", detalhe: { ip: ipOf(req) } });
      throw new Err("CPF ou código incorretos.", 401);
    }
    const token = rand(32);
    await db.from("portal_sessoes").insert({ token_hash: await sha256(token), cpf, expira: new Date(Date.now() + 30 * 86400_000).toISOString(), ip: ipOf(req), ua: (req.headers.get("user-agent") || "").slice(0, 250) });
    await db.from("portal_acessos").update({ tentativas: 0, bloqueado_ate: null, ultimo_acesso: new Date().toISOString() }).eq("cpf", cpf);
    return { token };
  },
  async sair(b) {
    const t = String(b.token || "");
    if (/^[0-9a-f]{64}$/.test(t)) await db.from("portal_sessoes").delete().eq("token_hash", await sha256(t));
    return { ok: true };
  },
  async dados(b) {
    await sistemaOk();
    const cpf = await sessao(b);
    await db.from("portal_acessos").update({ ultimo_acesso: new Date().toISOString() }).eq("cpf", cpf);
    const { cs, papel } = await meusContratos(cpf);
    const ids = cs.map((c: any) => c.id);
    const [pq, fq, dq, aq, hq, lq, avq, pix] = await Promise.all([
      ids.length ? db.from("parcelas").select("id,contrato_id,numero,vencimento,valor,status,pago_em,forma_pgto,link_pagamento").in("contrato_id", ids).neq("status", "cancelado").order("numero") : { data: [] },
      ids.length ? db.from("frequencia").select("contrato_id,data,status,obs").in("contrato_id", ids).gte("data", ANO_INI).order("data", { ascending: false }).limit(800) : { data: [] },
      ids.length ? db.from("comunicados").select("contrato_id,tipo,token,titulo,created_at").in("contrato_id", ids).in("tipo", ["declaracao", "frequencia", "notificacao"]).order("created_at", { ascending: false }) : { data: [] },
      ids.length ? db.from("contratos").select("id,pai_id,tipo,codigo,token,status,assinado_em").in("pai_id", ids).in("status", ["enviado", "assinado"]) : { data: [] },
      db.from("horarios").select("id,nome,dias,hora_ini,hora_fim"),
      db.from("avisos_leituras").select("aviso_id,lido_em").eq("cpf", cpf),
      db.from("avisos").select("id,criado_em,titulo,texto,imagem,alvo,fixado").eq("ativo", true).order("criado_em", { ascending: false }).limit(60),
      db.rpc("pix_config"),
    ]);
    const hor: Record<string, any> = {}; (hq.data || []).forEach((h: any) => (hor[h.id] = h));
    const lidos: Record<string, string> = {}; (lq.data || []).forEach((l: any) => (lidos[l.aviso_id] = l.lido_em));
    const meusHor = new Set(cs.map((c: any) => c.horario_id).filter(Boolean));
    const avisos = (avq.data || []).filter((v: any) => {
      const al = v.alvo || {}; const L = al.ids || [];
      if (!al.tipo || al.tipo === "todos") return true;
      if (al.tipo === "horarios") return L.some((x: string) => meusHor.has(x));
      if (al.tipo === "contratos") return L.some((x: string) => ids.includes(x));
      return false;
    }).slice(0, 30).map((v: any) => ({ id: v.id, criado_em: v.criado_em, titulo: v.titulo, texto: v.texto, tem_imagem: !!v.imagem, fixado: v.fixado, lido_em: lidos[v.id] || null }));
    let nome = "";
    const contratos = cs.map((c: any) => {
      const d = c.dados || {}, p = papel[c.id] || "c1";
      if (!nome) nome = d[p + "_nome"] || "";
      const h = c.horario_id ? hor[c.horario_id] : null;
      return {
        id: c.id, codigo: c.codigo, aluno: c.aluno, pacote: c.pacote, status: c.status, token: c.token, valor_total: c.valor_total, forma: c.forma, n_parcelas: c.n_parcelas, valor_parcela: c.valor_parcela, assinado_em: c.assinado_em,
        horario: h ? [h.nome, h.dias, h.hora_ini && h.hora_fim ? h.hora_ini + " às " + h.hora_fim : ""].filter(Boolean).join(" · ") : (d.horario_escola ? "Definido pela escola" : ""),
        papel: p, contato: { tel: d[p + "_tel"] || "", email: d[p + "_email"] || "", end: d[p + "_end"] || "", cep: d[p + "_cep"] || "", cid: d[p + "_cid"] || "", emerg1: d.s_emerg1 || "", emerg2: d.s_emerg2 || "" },
        parcelas: (pq.data || []).filter((x: any) => x.contrato_id === c.id).map(({ contrato_id: _x, ...r }: any) => r),
        frequencia: (fq.data || []).filter((x: any) => x.contrato_id === c.id).map(({ contrato_id: _x, ...r }: any) => r),
        documentos: [
          ...(c.status === "assinado" && c.token ? [{ tipo: "contrato", titulo: "Contrato de prestação de serviços nº " + c.codigo, url: "/assinar?t=" + c.token, data: c.assinado_em }] : []),
          ...(c.status === "enviado" && c.token ? [{ tipo: "assinar", titulo: "Contrato nº " + c.codigo + " aguardando sua assinatura", url: "/assinar?t=" + c.token, data: c.created_at }] : []),
          ...(aq.data || []).filter((x: any) => x.pai_id === c.id && x.token).map((x: any) => ({ tipo: x.tipo, titulo: (x.tipo === "aditivo" ? "Termo aditivo" : "Termo de rescisão") + " nº " + x.codigo + (x.status === "enviado" ? " (aguardando assinatura)" : ""), url: "/assinar?t=" + x.token, data: x.assinado_em })),
          ...(dq.data || []).filter((x: any) => x.contrato_id === c.id).map((x: any) => ({ tipo: x.tipo, titulo: x.titulo, url: "/doc?t=" + x.token, data: x.created_at })),
        ],
      };
    });
    return { nome, cpf_mask: "***." + cpf.slice(3, 6) + "." + cpf.slice(6, 9) + "-**", contratos, avisos, pix: pix.data || {} };
  },
  async aviso_imagem(b) {
    const cpf = await sessao(b);
    const { cs } = await meusContratos(cpf);
    const ids = cs.map((c: any) => c.id), hs = new Set(cs.map((c: any) => c.horario_id).filter(Boolean));
    const { data: v } = await db.from("avisos").select("imagem,alvo").eq("id", b.id).eq("ativo", true).maybeSingle();
    const al = v?.alvo || {}, L = al.ids || [];
    const ok = v && (!al.tipo || al.tipo === "todos" || (al.tipo === "horarios" && L.some((x: string) => hs.has(x))) || (al.tipo === "contratos" && L.some((x: string) => ids.includes(x))));
    if (!ok) throw new Err("Aviso não encontrado.", 404);
    return { imagem: v.imagem || "" };
  },
  async indicacao(b) {
    const cpf = await sessao(b);
    const { data: cod, error } = await db.rpc("indicacao_codigo_cpf", { p_cpf: cpf });
    if (error) return { ok: false };
    const [{ data: ls }, { data: cf }] = await Promise.all([
      db.from("indicacoes").select("status,premio,aluno,criado_em").eq("indicador_cpf", cpf).order("criado_em", { ascending: false }),
      db.from("config_publica").select("chave,valor").in("chave", ["desc_indicacao", "ind_premio_tipo", "ind_premio"]),
    ]);
    const c: Record<string, string> = {}; (cf || []).forEach((x: any) => (c[x.chave] = x.valor));
    const L = ls || [];
    return { ok: true, codigo: cod, desc: c.desc_indicacao || "0", premio_tipo: c.ind_premio_tipo || "valor", premio: c.ind_premio || "0",
      total: L.length, convertidas: L.filter((x: any) => x.status === "convertida" || x.status === "recompensada").length, ganhos: L.reduce((s: number, x: any) => s + Number(x.premio || 0), 0) };
  },
  async aviso_lido(b) {
    const cpf = await sessao(b);
    const { data: v } = await db.from("avisos").select("id").eq("id", b.id).eq("ativo", true).maybeSingle();
    if (v) await db.from("avisos_leituras").upsert({ aviso_id: v.id, cpf }, { onConflict: "aviso_id,cpf", ignoreDuplicates: true });
    return { ok: true };
  },
  async atualizar(b, req) {
    await sistemaOk();
    const cpf = await sessao(b);
    const { cs, papel } = await meusContratos(cpf);
    const c = cs.find((x: any) => x.id === b.contrato_id);
    if (!c) throw new Err("Contrato não encontrado.", 404);
    const p = papel[c.id], f = b.campos || {}, d = { ...(c.dados || {}) }, antes: Record<string, string> = {}, mudou: string[] = [];
    const mapa: Record<string, [string, number]> = { tel: [p + "_tel", 20], email: [p + "_email", 120], end: [p + "_end", 200], cep: [p + "_cep", 10], cid: [p + "_cid", 80], emerg1: ["s_emerg1", 120], emerg2: ["s_emerg2", 120] };
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email).trim())) throw new Err("Confira o e-mail.");
    if (f.tel && dig(f.tel).length < 10) throw new Err("Confira o telefone com DDD.");
    for (const k of Object.keys(mapa)) {
      if (typeof f[k] !== "string") continue;
      const [campo, n] = mapa[k], v = txt(f[k], n);
      if ((d[campo] || "") !== v) { antes[campo] = d[campo] || ""; d[campo] = v; mudou.push(campo); }
    }
    if (!mudou.length) return { ok: true, alterados: 0 };
    const upd: any = { dados: d };
    if (p === "c1") { if (mudou.includes("c1_tel")) upd.responsavel_tel = d.c1_tel; if (mudou.includes("c1_email")) upd.responsavel_email = d.c1_email; }
    const { error } = await db.from("contratos").update(upd).eq("id", c.id);
    if (error) throw new Err(error.message);
    await db.from("eventos").insert({ contrato_id: c.id, tipo: "dados_atualizados_portal", detalhe: { por: "responsável (portal)", campos: mudou, antes }, ip: ipOf(req) });
    return { ok: true, alterados: mudou.length };
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    const f = A[String(b.acao || "")];
    if (!f) throw new Err("Ação desconhecida.");
    return json(await f(b, req));
  } catch (e) {
    return json({ erro: e instanceof Error ? e.message : String(e) }, e instanceof Err ? e.s : 500);
  }
});
