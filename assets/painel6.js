// Painel (v7): Cobranças pelo Asaas (PIX, boleto, cartão) com multa, juros e parcelamento
var COB = [], CB = { oque: "parcela" };
IC.cob = "M3 6h18v12H3z M3 10h18 M7 15h4 M16 15h1";
(function () { var i = VIEWS.map(function (x) { return x[0]; }).indexOf("pag") + 1; VIEWS.splice(i, 0, ["cob", "Cobranças", "cob", "financeiro", "Financeiro"]); })();
SUBT.cob = "PIX, boleto e cartão pelo Asaas, com multa, juros e parcelamento calculados";
var _aoMostrar6 = window.aoMostrar;
window.aoMostrar = function (vw) { if (_aoMostrar6) _aoMostrar6(vw); if (vw == "cob") abrirCobrancas(); };
var FORMA_COB = { UNDEFINED: "Cliente escolhe", PIX: "PIX", BOLETO: "Boleto", CREDIT_CARD: "Cartão de crédito", ESCOLHA: "Cliente escolhe as parcelas" };
function rs(n) { return "R$ " + brl(n); }
function r2c(n) { return Math.round(n * 100) / 100; }
function diasEntre(a, b) { return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000); }

async function abrirCobrancas() {
  var cs = Cs().filter(function (c) { return c.status == "assinado" || c.status == "enviado"; }).sort(function (a, b) { return String(a.aluno).localeCompare(b.aluno); });
  var sel = q("#cb-cli"), v0 = sel.value;
  sel.innerHTML = "<option value=''>Selecione o aluno</option>" + cs.map(function (c) { return "<option value='" + c.id + "'>" + esc(c.aluno || "") + " · " + esc(c.responsavel || "") + "</option>"; }).join("");
  sel.value = v0;
  q("#cb-hor").innerHTML = "<option value='_esc'>Definido pela contratada</option><option value=''>O responsável escolhe no preenchimento</option>" + DB.horarios.filter(function (h) { return h.ativo; }).map(function (h) { return "<option value='" + h.id + "'>" + esc(nomeHor(h)) + "</option>"; }).join("");
  q("#cb-pre").innerHTML = "<option value=''>Digitar os dados</option>" + (DB.pre || []).filter(function (p) { return p.status != "convertida"; }).map(function (p) { return "<option value='" + p.id + "'>" + esc(p.responsavel || "") + (p.aluno ? " (aluno(a): " + esc(p.aluno) + ")" : "") + "</option>"; }).join("");
  if (!q("#cb-venc").value) q("#cb-venc").value = addDias(hojeISO(), 3);
  if (!q("#cb-multa").value) q("#cb-multa").value = String(CFGP.cob_multa || "2").replace(".", ",");
  if (!q("#cb-juros").value) q("#cb-juros").value = String(CFGP.cob_juros || "1").replace(".", ",");
  [["#tx-1", "asaas_tx_1", "2.99"], ["#tx-6", "asaas_tx_6", "3.49"], ["#tx-12", "asaas_tx_12", "3.99"], ["#tx-f", "asaas_tx_fixa", "0.49"], ["#tx-a", "asaas_tx_antec", "0"]].forEach(function (x) { if (!q(x[0]).value) q(x[0]).value = String(CFGP[x[1]] != null ? CFGP[x[1]] : x[2]).replace(".", ","); q(x[0]).disabled = !ME.full; });
  q("#tx-salvar").hidden = !ME.full;
  if (!q("#cb-plano").options.length) q("#cb-plano").innerHTML = "<option value=''>Todos os planos: escolha um</option>" + CC.PACOTES.map(function (k, i) { return "<option value='" + i + "'>" + esc(k[0]) + " · " + esc(k[1]) + " · " + rs(k[2]) + "/mês · " + rs(k[3]) + "/ano</option>"; }).join("");
  if (!q("#cb-max").options.length) q("#cb-max").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return "<option value='" + n + "'" + (n == 12 ? " selected" : "") + ">Até " + n + "x</option>"; }).join("");
  if (!q("#cb-np").options.length) q("#cb-np").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return "<option value='" + n + "'>" + n + "x</option>"; }).join("");
  montarCliente(); await carregarCob();
}
CB.quem = "ct";
function contratoSel() { var v = q("#cb-cli").value; return CB.quem == "ct" && v ? contrato(v) : null; }
function montarCliente() {
  var c = contratoSel(), outro = CB.quem == "sem";
  qa("#cb-quem button").forEach(function (b) { b.classList.toggle("on", b.dataset.q == CB.quem); });
  q("#cb-ct-box").hidden = outro; q("#cb-pre-box").hidden = !outro;
  q("#cb-outro").hidden = !outro; q("#cb-oque-box").hidden = !c;
  if (!c) CB.oque = "avulso";
  qa("#cb-oque button").forEach(function (b) { b.classList.toggle("on", b.dataset.o == CB.oque); });
  q("#cb-parc-box").hidden = CB.oque != "parcela" || !c; q("#cb-av-box").hidden = CB.oque == "parcela" && !!c;
  if (c) {
    var ps = DB.parcelas.filter(function (p) { return p.contrato_id == c.id && p.status == "pendente"; }).sort(function (a, b) { return a.numero - b.numero; });
    q("#cb-parc").innerHTML = ps.length ? ps.map(function (p) { var at = diasEntre(p.vencimento, hojeISO()); return "<option value='" + p.id + "'>Parcela " + p.numero + " · " + rs(p.valor) + " · vence " + dmy(p.vencimento) + (at > 0 ? " (" + at + " dia(s) em atraso)" : "") + "</option>"; }).join("") : "<option value=''>Nenhuma parcela em aberto</option>";
  }
  calcCob();
}
q("#cb-cli").onchange = function () { CB.oque = contratoSel() ? "parcela" : "avulso"; montarCliente(); };
q("#cb-quem").onclick = function (e) { var b = e.target.closest("[data-q]"); if (!b) return; CB.quem = b.dataset.q; CB.oque = CB.quem == "sem" ? "avulso" : (contratoSel() ? "parcela" : "avulso"); montarCliente(); };
function aplicarPlano() {
  var i = q("#cb-plano").value; if (i === "") return;
  var k = CC.PACOTES[+i], t = q("#cb-ptipo").value, nome = q("#cb-nome").value.trim(), c = contratoSel(), al = c ? c.aluno : "";
  var pre = (DB.pre || []).filter(function (x) { return x.id == q("#cb-pre").value; })[0]; if (!al && pre && CB.quem == "sem") al = pre.aluno || "";
  q("#cb-valor").value = brl(t == "mes" ? k[2] : k[3]);
  q("#cb-desc").value = (t == "mes" ? "1ª parcela (mensalidade)" : "Pacote anual 2027") + " · plano " + k[0] + " (" + k[1] + " por semana)" + (al ? " · aluno(a) " + al : "");
  if (t == "ano12") { q("#cb-forma").value = "CREDIT_CARD"; q("#cb-np").value = "12"; q("#cb-rep").checked = true; }
  calcCob();
}
q("#cb-plano").onchange = aplicarPlano; q("#cb-ptipo").onchange = aplicarPlano;
q("#cb-pre").onchange = function () {
  var p = (DB.pre || []).filter(function (x) { return x.id == q("#cb-pre").value; })[0]; if (!p) return;
  var d = p.dados || {};
  q("#cb-nome").value = d.c1_nome || p.responsavel || ""; q("#cb-cpf").value = d.c1_cpf || ""; q("#cb-tel").value = d.c1_tel || p.telefone || ""; q("#cb-email").value = d.c1_email || "";
  if (!q("#cb-desc").value) q("#cb-desc").value = "Matrícula 2027" + (p.aluno ? " · aluno(a) " + p.aluno : "");
};
q("#cb-oque").onclick = function (e) { var b = e.target.closest("[data-o]"); if (!b) return; CB.oque = b.dataset.o; montarCliente(); };
["#cb-max", "#cb-apix", "#cb-comct", "#cb-parc", "#cb-enc", "#cb-valor", "#cb-forma", "#cb-np", "#tx-1", "#tx-6", "#tx-12", "#tx-f", "#tx-a", "#cb-rep", "#cb-multa", "#cb-juros", "#cb-descv", "#cb-venc"].forEach(function (s) { q(s).addEventListener("input", calcCob); q(s).addEventListener("change", calcCob); });
function dadosCob() {
  var c = contratoSel(), parc = CB.oque == "parcela" && c ? DB.parcelas.filter(function (p) { return p.id == q("#cb-parc").value; })[0] : null;
  return {
    c: c, parc: parc, base: parc ? Number(parc.valor) : CC.num(q("#cb-valor").value), vencOrig: parc ? parc.vencimento : null, forma: q("#cb-forma").value,
    n: q("#cb-forma").value == "CREDIT_CARD" ? +q("#cb-np").value : 1, repassar: q("#cb-rep").checked,
    multaPct: Math.min(2, Math.max(0, CC.num(q("#cb-multa").value))), jurosPct: Math.min(1, Math.max(0, CC.num(q("#cb-juros").value))), desconto: CC.num(q("#cb-descv").value), encargos: q("#cb-enc").checked
  };
}
function calcularCob(d) {
  var at = d.vencOrig && d.encargos ? Math.max(0, diasEntre(d.vencOrig, hojeISO())) : 0;
  var multa = at > 0 ? r2c(d.base * d.multaPct / 100) : 0, juros = at > 0 ? r2c(d.base * d.jurosPct / 100 / 30 * at) : 0;
  var sub = r2c(d.base + multa + juros), desc = Math.min(Math.max(0, sub - 1), Math.max(0, d.desconto)); sub = r2c(sub - desc);
  var total = sub, t = taxaCartao(d.n);
  if (d.forma == "CREDIT_CARD" && d.repassar) { total = Math.ceil(((sub + t.fixa) / (1 - t.pct / 100)) * 100) / 100; if (d.n > 1) total = r2c(Math.ceil(total / d.n * 100) / 100 * d.n); }
  return { atraso: at, multa: multa, juros: juros, desconto: desc, acrescimo: r2c(total - sub), total: total, parcela: r2c(total / d.n) };
}
function taxaCartao(n) {
  var t1 = CC.num(q("#tx-1").value), t6 = CC.num(q("#tx-6").value), t12 = CC.num(q("#tx-12").value), fx = CC.num(q("#tx-f").value), an = CC.num(q("#tx-a").value);
  var pct = n <= 1 ? t1 : n <= 6 ? t6 : t12; return { pct: Math.min(30, pct + (an > 0 ? an * (n + 1) / 2 : 0)), fixa: fx, base: pct, antec: an > 0 ? an * (n + 1) / 2 : 0 };
}
function opcoesCob(base) {
  var L = [], max = +q("#cb-max").value || 12;
  if (q("#cb-apix").checked) L.push(["PIX ou boleto", rs(base), ""]);
  for (var n = 1; n <= max; n++) { var t = taxaCartao(n), tot = Math.ceil(((base + t.fixa) / (1 - t.pct / 100)) * 100) / 100; if (n > 1) tot = r2c(Math.ceil(tot / n * 100) / 100 * n); L.push([n == 1 ? "Cartão à vista" : "Cartão em " + n + "x", n > 1 ? n + "x de " + rs(tot / n) : rs(tot), rs(tot)]); }
  return L;
}
function opcoesHTML(base) { return "<p style='margin:10px 0 4px;font-weight:700'>O que o cliente vai ver:</p><table>" + opcoesCob(base).map(function (o) { return "<tr><td>" + o[0] + "</td><td>" + o[1] + (o[2] && o[1] != o[2] ? " <span class='mini' style='display:inline'>(total " + o[2] + ")</span>" : "") + "</td></tr>"; }).join("") + "</table>"; }
function calcCob() {
  var d = dadosCob(); q("#cb-cartao").hidden = d.forma != "CREDIT_CARD"; q("#cb-esc").hidden = d.forma != "ESCOLHA";
  var ctOk = CB.quem == "sem" && q("#cb-plano").value !== "" && q("#cb-ptipo").value == "mes"; q("#cb-ctbox").hidden = !ctOk; q("#cb-hor-box").hidden = !q("#cb-comct").checked;
  var tc = taxaCartao(d.n); q("#cb-txinfo").textContent = String(Math.round(tc.base * 100) / 100).replace(".", ",") + "% + R$ " + brl(tc.fixa) + (tc.antec ? " + antecipação " + String(Math.round(tc.antec * 100) / 100).replace(".", ",") + "%" : "");
  if (!(d.base > 0)) { q("#cb-res").innerHTML = "<p class='sub' style='margin:0'>Escolha o cliente e o que cobrar para ver o cálculo.</p>"; return; }
  var k = calcularCob(d), l = function (a, b, cls) { return "<tr" + (cls ? " class='" + cls + "'" : "") + "><td>" + a + "</td><td>" + b + "</td></tr>"; };
  q("#cb-res").innerHTML = "<table>" + l(d.parc ? "Valor da parcela " + d.parc.numero : "Valor", rs(d.base)) +
    (k.multa ? l("Multa de " + String(d.multaPct).replace(".", ",") + "%", rs(k.multa)) : "") + (k.juros ? l("Juros de " + String(d.jurosPct).replace(".", ",") + "% ao mês (" + k.atraso + " dia(s) de atraso)", rs(k.juros)) : "") +
    (k.desconto ? l("Desconto", "− " + rs(k.desconto)) : "") + (k.acrescimo ? l("Taxas do Asaas repassadas ao cliente", rs(k.acrescimo)) : "") +
    l("Total a cobrar", rs(k.total), "tot") + (d.n > 1 ? l("No cartão", d.n + "x de " + rs(k.parcela)) : "") +
    (d.forma == "CREDIT_CARD" ? l("A escola recebe (líquido estimado)", rs(Math.max(0, k.total * (1 - tc.pct / 100) - tc.fixa))) : "") + "</table>" + (d.forma == "ESCOLHA" ? opcoesHTML(k.total) : "") +
    (d.base < 5 ? "<p class='sub' style='color:#b03a2e;margin:6px 0 0'>O Asaas só aceita cobranças a partir de R$ 5,00.</p>" : "");
}
async function gerarCob(b, comWa, jan) {
  var d = dadosCob(), cli = CB.quem == "sem" ? "_outro" : q("#cb-cli").value;
  if (!cli) return toast("Escolha o aluno ou mude para Pessoa sem contrato.");
  if (CB.oque == "parcela" && d.c && !d.parc) return toast("Escolha a parcela.");
  if (CB.oque != "parcela" || !d.c) { if (!q("#cb-desc").value.trim()) return toast("Informe a descrição."); if (!(d.base >= 5)) return toast("Informe um valor a partir de R$ 5,00."); }
  if (cli == "_outro" && (!q("#cb-nome").value.trim() || dig(q("#cb-cpf").value).length < 11)) return toast("Informe o nome e o CPF do cliente (o Asaas exige).");
  if (!CFG.asaas_key_ok) return toast("Configure a chave do Asaas em Configurações antes de gerar cobranças.");
  var k = calcularCob(d);
  if (d.forma == "ESCOLHA" ? !confirm("Gerar o link de pagamento de " + rs(k.total) + " em que o cliente escolhe PIX, boleto ou cartão em até " + q("#cb-max").value + "x?") : false) return;
  if (d.forma != "ESCOLHA" && !confirm("Gerar a cobrança de " + rs(k.total) + (d.n > 1 ? " (" + d.n + "x de " + rs(k.parcela) + " no cartão)" : "") + " por " + FORMA_COB[d.forma] + " no Asaas?")) return;
  b.disabled = true;
  try {
    var conv = null, comCt = !q("#cb-ctbox").hidden && q("#cb-comct").checked;
    if (comCt) {
      var hv = q("#cb-hor").value, rc = await api("convite_criar", { nome_ref: q("#cb-nome").value.trim(), pacote_idx: q("#cb-plano").value, horario_id: hv && hv != "_esc" ? hv : null, horario_escola: hv == "_esc", dias: CFG.link_dias || 30 });
      var cv = await seg(sb.from("convites").select("id,token").eq("token", rc.token)); conv = { id: cv[0] && cv[0].id, link: linkConvite(rc.token) };
      if (!conv.id) throw new Error("Não foi possível criar o link do contrato.");
    }
    var r = await api("cobranca_criar", { convite_id: conv ? conv.id : null, contrato_link: conv ? conv.link : null,
      contrato_id: d.c ? d.c.id : null, parcela_id: d.parc ? d.parc.id : null, valor: q("#cb-valor").value, descricao: CB.oque == "parcela" && d.c ? "" : q("#cb-desc").value.trim(),
      nome: q("#cb-nome").value.trim(), cpf: q("#cb-cpf").value, tel: q("#cb-tel").value, email: q("#cb-email").value.trim(),
      forma: d.forma, parcelas: d.n, repassar: d.repassar, parcelas_max: q("#cb-max").value, aceita_pix: q("#cb-apix").checked, app_url: appUrl(), multa_pct: q("#cb-multa").value, juros_pct: q("#cb-juros").value, desconto: q("#cb-descv").value, encargos: d.encargos, vencimento: q("#cb-venc").value
    }, "caixa");
    if (Math.abs(Number(r.cobranca.valor_final) - k.total) > 0.01) toast("Atenção: o valor final calculado pelo servidor foi " + rs(r.cobranca.valor_final) + ".", 7000);
    q("#cb-valor").value = ""; q("#cb-desc").value = ""; q("#cb-descv").value = "";
    await carregarCob(); enviarCob(r.cobranca);
    if (comWa) {
      var t = dig(r.cobranca.cliente_tel || ""); if (t && t.length <= 11) t = "55" + t;
      if (!t) toast("Este cliente não tem WhatsApp cadastrado. Escolha o contato no WhatsApp que vai abrir.", 7000);
      var url = "https://api.whatsapp.com/send?" + (t ? "phone=" + t + "&" : "") + "text=" + encodeURIComponent(msgCob(r.cobranca));
      if (jan && !jan.closed) jan.location.href = url; else window.open(url, "_blank");
    }
  } catch (e) { if (jan && !jan.closed) jan.close(); erro(e); } finally { b.disabled = false; }
}
q("#cb-gerar").onclick = function () { gerarCob(this, false); };
q("#cb-gerar-wa").onclick = function () { gerarCob(this, true, null); };
q("#tx-salvar").onclick = async function () {
  var rows = [["#tx-1", "asaas_tx_1"], ["#tx-6", "asaas_tx_6"], ["#tx-12", "asaas_tx_12"], ["#tx-f", "asaas_tx_fixa"], ["#tx-a", "asaas_tx_antec"]].map(function (x) { return { chave: x[1], valor: String(CC.num(q(x[0]).value)) }; });
  var r = await sb.from("config_publica").upsert(rows); if (r.error) return erro(r.error); rows.forEach(function (x) { CFGP[x.chave] = x.valor; }); toast("Taxas salvas. O servidor usa estes valores no cálculo.");
};
function msgCob(cb) {
  var escolha = cb.forma == "ESCOLHA", fv = escolha ? "a partir de " + rs(cb.base_liquida || cb.valor_final) + " (PIX, boleto ou cartão em até " + cb.parcelas_max + "x, você escolhe)" : rs(cb.valor_final) + (cb.parcelas_cartao > 1 ? " (" + cb.parcelas_cartao + "x no cartão)" : "");
  if (cb.contrato_link) return "Olá, " + primeiroNome(cb.cliente_nome) + "! 💜\n\nSeguem os links para a matrícula 2027 no *Espaço Pequeno Aprendiz*:\n\n*1. Contrato (preencher e assinar pelo celular):*\n" + cb.contrato_link +
    "\n\n*2. Pagamento da 1ª parcela:*\n" + cb.link + "\n*Valor:* " + fv + " · *Vencimento:* " + dmy(cb.vencimento) +
    "\n\nAssim que o pagamento for confirmado, a 1ª parcela é quitada automaticamente e as demais ficam disponíveis para pagamento.\n\nQualquer dúvida, estamos à disposição. 😊";
  if (escolha) return "Olá, " + primeiroNome(cb.cliente_nome) + "! 😊\n\nSegue o link para pagamento referente a *" + cb.descricao + "*:\n" + cb.link + "\n\nNo link você escolhe como prefere pagar: *PIX, boleto ou cartão em até " + cb.parcelas_max + "x*, com os valores de cada opção.\n*Vencimento:* " + dmy(cb.vencimento) + "\n\nQualquer dúvida, estamos à disposição.\n*Espaço Pequeno Aprendiz*";
  return "Olá, " + primeiroNome(cb.cliente_nome) + "! 😊\n\nSegue o link para pagamento referente a *" + cb.descricao + "*:\n" + cb.link + "\n\n*Valor:* " + rs(cb.valor_final) + (cb.parcelas_cartao > 1 ? " (" + cb.parcelas_cartao + "x de " + rs(cb.valor_final / cb.parcelas_cartao) + " no cartão)" : "") +
    "\n*Vencimento:* " + dmy(cb.vencimento) + "\n*Forma:* " + (cb.forma == "UNDEFINED" ? "PIX, boleto ou cartão de crédito (você escolhe no link)" : FORMA_COB[cb.forma]) + "\n\nQualquer dúvida, estamos à disposição.\n*Espaço Pequeno Aprendiz*";
}
function enviarCob(cb) {
  var msg = msgCob(cb), tel = dig(cb.cliente_tel || "");
  abrirModal("<h3>Cobrança gerada</h3><p class='sub'>" + esc(cb.cliente_nome) + " · " + esc(cb.descricao) + "</p><div style='font-size:28px;font-weight:800;color:var(--roxo)'>" + rs(cb.valor_final) + "</div>" +
    (cb.contrato_link ? "<div class='resumo' style='margin-top:8px'><b>Link do contrato:</b><br><span class='code'>" + esc(cb.contrato_link) + "</span></div>" : "") + "<div class='resumo' style='margin-top:8px'><b>Link de pagamento:</b><br><span class='code'>" + esc(cb.link || "") + "</span></div>" +
    "<div class='acoes'><button class='b3' data-fechar>Fechar</button><button class='b3' id='ce-cop'>Copiar link</button>" + (cb.cliente_email ? "<a class='b3' href='mailto:" + esc(cb.cliente_email) + "?subject=" + encodeURIComponent("Link de pagamento · Espaço Pequeno Aprendiz") + "&body=" + encodeURIComponent(msg.replace(/\*/g, "")) + "'>Enviar por e-mail</a>" : "") + "<button class='b5' id='ce-wa'>Enviar pelo WhatsApp</button></div>", true);
  q("#ce-cop").onclick = function () { copiar(cb.link); };
  q("#ce-wa").onclick = function () { wa(tel, msg); };
}
async function carregarCob() {
  COB = await seg(sb.from("cobrancas").select("*").order("created_at", { ascending: false }).limit(300));
  var ab = COB.filter(function (c) { return c.status == "pendente" || c.status == "vencido"; }), mes = hojeISO().slice(0, 7), pm = COB.filter(function (c) { return c.status == "pago" && String(c.pago_em || "").slice(0, 7) == mes; });
  var soma = function (l) { return l.reduce(function (s, c) { return s + Number(c.valor_final); }, 0); };
  q("#cb-kpis").innerHTML = kpi("cob", rs(soma(ab)), "Em aberto", "", ab.length + " cobrança(s)") + kpi("ok", rs(soma(pm)), "Recebido neste mês", "", pm.length + " paga(s)") +
    kpi("alerta", String(COB.filter(function (c) { return c.status == "vencido"; }).length), "Vencidas", "") + kpi("din", rs(soma(COB.filter(function (c) { return c.status == "pago"; }).map(function (c) { return { valor_final: Number(c.multa) + Number(c.juros) }; }))), "Multa e juros recebidos", "");
  renderCob();
}
function renderCob() {
  var f = q("#cb-fst").value, b = (q("#cb-busca").value || "").toLowerCase();
  var L = COB.filter(function (c) { return (!f || (f == "aberto" ? (c.status == "pendente" || c.status == "vencido") : c.status == f)) && (!b || (c.cliente_nome + " " + c.descricao).toLowerCase().indexOf(b) >= 0); });
  var ST = { pendente: ["pg", "Aguardando"], vencido: ["venc", "Vencida"], pago: ["ok", "Paga"], cancelado: ["cz", "Cancelada"] };
  q("#cb-lista").innerHTML = L.map(function (c) {
    var s = ST[c.status] || ["cz", c.status], aberto = c.status == "pendente" || c.status == "vencido";
    return "<div class='cb-item'><div class='tx'><b>" + esc(c.cliente_nome) + "</b><span class='mini'>" + esc(c.descricao) + "</span><span class='mini'>" + FORMA_COB[c.forma] + (c.forma == "ESCOLHA" ? " (até " + c.parcelas_max + "x)" + (c.obs && c.obs.indexOf("Cliente escolheu") == 0 ? " · " + esc(c.obs) : " · ainda não escolheu") : c.parcelas_cartao > 1 ? " em " + c.parcelas_cartao + "x" : "") + " · vence " + dmy(c.vencimento) + (c.pago_em ? " · paga em " + dmy(c.pago_em) : "") + (c.convite_id ? " · <b>com contrato</b>" + (c.aplicada ? " (1ª parcela quitada)" : c.status == "pago" ? " (aguardando o contrato ser preenchido)" : "") : "") + (Number(c.multa) + Number(c.juros) > 0 ? " · inclui " + rs(Number(c.multa) + Number(c.juros)) + " de multa e juros" : "") + "</span></div>" +
      "<div class='vl'>" + rs(c.valor_final) + "<br><span class='st " + s[0] + "'>" + s[1] + "</span></div>" +
      "<div style='width:100%;display:flex;gap:6px;flex-wrap:wrap'>" + (c.link && aberto ? "<button class='b5 sm' data-cbwa='" + c.id + "'>WhatsApp</button><button class='b3 sm' data-cbcop='" + c.id + "'>Copiar link</button><a class='b3 sm' target='_blank' rel='noopener' href='" + esc(c.link) + "'>Abrir fatura</a>" : "") + (aberto ? "<button class='b3 sm' data-cbsy='" + c.id + "'>Conferir pagamento</button>" + (ME.full ? "<button class='b4 sm' data-cbcan='" + c.id + "'>Cancelar</button>" : "") : "") + "</div></div>";
  }).join("") || "<p class='vazio'>Nenhuma cobrança" + (f == "aberto" ? " em aberto" : "") + ".</p>";
}
q("#cb-fst").onchange = renderCob; q("#cb-busca").oninput = renderCob;
q("#cb-sync").onclick = async function () { this.disabled = true; try { var r = await api("cobranca_sync", {}, "caixa"); toast(r.conferidas + " cobrança(s) conferida(s) no Asaas" + (r.pagas ? ", " + r.pagas + " paga(s)" : "") + "."); await recarregar(); await carregarCob(); } catch (e) { erro(e); } this.disabled = false; };
q("#cb-lista").addEventListener("click", async function (e) {
  var b = e.target.closest("button"); if (!b) return;
  var id = b.dataset.cbwa || b.dataset.cbcop || b.dataset.cbsy || b.dataset.cbcan, c = COB.filter(function (x) { return x.id == id; })[0]; if (!c) return;
  try {
    if (b.dataset.cbwa) return wa(c.cliente_tel || "", msgCob(c));
    if (b.dataset.cbcop) return copiar(c.link);
    if (b.dataset.cbsy) { b.disabled = true; var r = await api("cobranca_sync", { id: id }, "caixa"); toast(r.pagas ? "Pagamento confirmado." : "Ainda não consta pagamento no Asaas."); await recarregar(); return carregarCob(); }
    if (b.dataset.cbcan) { if (!confirm("Cancelar esta cobrança? Ela também é removida do Asaas e o link deixa de funcionar.")) return; b.disabled = true; await api("cobranca_cancelar", { id: id }, "caixa"); toast("Cobrança cancelada."); return carregarCob(); }
  } catch (er) { b.disabled = false; erro(er); }
});
iniciar();
