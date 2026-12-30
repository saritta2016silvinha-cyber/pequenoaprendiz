// Regras do contrato (pacotes, valores, preenchimento do modelo). Usado no navegador e no servidor.
(function (G) {
  var PACOTES = [
    ["Kids", "3 h", 144, 1728], ["Start", "4 h", 188, 2256], ["Plus", "5 h", 230, 2760], ["Focus", "6 h", 270, 3240],
    ["Daily", "7h30 (seg. a sex.)", 327, 3924], ["Expert", "8 h", 344, 4128], ["Premium", "10 h", 410, 4920], ["Master", "15 h (seg. a sex.)", 540, 6480]];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var L = function (n) { return new Array(n + 1).join("_"); };
  var X = "(X)", O = "(  )", NA = "--------";
  function s(d, k) { return String(d[k] == null ? "" : d[k]).trim(); }
  function brl(n) { return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(v) { v = String(v || "").replace(/[^\d,.-]/g, ""); if (v.indexOf(",") >= 0) v = v.replace(/\./g, "").replace(",", "."); var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function dmy(v) { if (!v) return ""; var p = String(v).slice(0, 10).split("-"); return p.length == 3 ? p[2] + "/" + p[1] + "/" + p[0] : v; }
  function extenso(valor) {
    var U = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
    var D = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
    var C = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
    function ate999(n) { if (n == 0) return ""; if (n == 100) return "cem"; var c = Math.floor(n / 100), r = n % 100, a = [];
      if (c) a.push(C[c]); if (r) { if (r < 20) a.push(U[r]); else { var dz = Math.floor(r / 10), u = r % 10; a.push(u ? D[dz] + " e " + U[u] : D[dz]); } } return a.join(" e "); }
    function inteiro(n) { if (n == 0) return "zero"; var mil = Math.floor(n / 1000), r = n % 1000, t = "";
      if (mil) { t = (mil == 1 ? "mil" : ate999(mil) + " mil"); if (r) t += (r < 100 || r % 100 == 0 ? " e " : " ") + ate999(r); return t; } return ate999(r); }
    var cents = Math.round(valor * 100), re = Math.floor(cents / 100), ce = cents % 100, out = "";
    if (re) out = inteiro(re) + (re == 1 ? " real" : " reais");
    if (ce) out += (re ? " e " : "") + ate999(ce) + (ce == 1 ? " centavo" : " centavos");
    return out || "zero real";
  }
  function vinc(cod, outro, comOutro) {
    var ops = [["mae", "mãe"], ["pai", "pai"], ["tutor", "tutor(a)"], ["guard", "guardião(ã)"]];
    var t = ops.map(function (o) { return (cod == o[0] ? X : O) + " " + o[1]; }).join("  ");
    if (comOutro) t += "  " + (cod == "outro" ? X + " outro: " + (outro || L(8)) : O + " outro: " + L(8));
    return t;
  }
  // opt.fixo = true ignora valor digitado (usado nos links públicos)
  function calc(d, opt) {
    var i = s(d, "pacote"); if (i === "" || !PACOTES[+i]) return null;
    var pk = PACOTES[+i], forma = s(d, "forma") == "vista" ? "vista" : "parc";
    var base = (opt && opt.fixo) ? pk[3] : (num(s(d, "vtotal")) || pk[3]);
    var dp = (opt && opt.fixo) ? 0 : Math.min(100, Math.max(0, num(s(d, "desc_pct"))));
    var total = dp ? Math.round(base * (1 - dp / 100) * 100) / 100 : base;
    var n = forma == "vista" ? 1 : Math.min(12, Math.max(1, +s(d, "nparc") || 12));
    var mi = Math.min(11, Math.max(0, +s(d, "mes_ini") || 0));
    var parc = Math.round(total / n * 100) / 100, mf = mi + n - 1;
    return { pk: pk, idx: +i, forma: forma, total: total, n: n, parc: parc, mi: mi, mf: mf, dia: +s(d, "diavenc") || 10, dif: Math.round((total - parc * n) * 100) / 100, base: base, desc: dp };
  }
  function valores(d, opt) {
    var c = calc(d, opt), V = {}, i;
    ["c1", "c2"].forEach(function (p) {
      var P = p.toUpperCase();
      V[P + "_NOME"] = s(d, p + "_nome");
      V[P + "_QUALIF"] = [s(d, p + "_nac"), s(d, p + "_civil"), s(d, p + "_prof")].filter(Boolean).join(", ");
      V[P + "_RG"] = s(d, p + "_rg") ? s(d, p + "_rg") + (s(d, p + "_org") ? " " + s(d, p + "_org") : "") : "";
      V[P + "_CPF"] = s(d, p + "_cpf"); V[P + "_TEL"] = s(d, p + "_tel"); V[P + "_EMAIL"] = s(d, p + "_email"); V[P + "_END"] = s(d, p + "_end");
      V[P + "_CEP"] = [s(d, p + "_cep"), s(d, p + "_cid")].filter(Boolean).join(" / ");
      V[P + "_VINC"] = vinc(s(d, p + "_vinc"), s(d, p + "_vinc_outro"), true);
      V["S_" + P + "_NOME"] = s(d, p + "_nome") || L(30); V["S_" + P + "_CPF"] = s(d, p + "_cpf") || L(23);
    });
    V.AL_NOME = s(d, "al_nome"); V.AL_NOME_L = s(d, "al_nome") || L(40); V.AL_NASC = dmy(s(d, "al_nasc")); V.AL_ANO = s(d, "al_ano"); V.AL_ESCOLA = s(d, "al_escola");
    var tu = s(d, "al_turno"); V.AL_TURNO = ["manhã", "tarde", "integral"].map(function (t) { return (tu == t ? X : O) + " " + t; }).join("   ");
    for (i = 1; i <= 8; i++) V["PK" + i] = (c && c.idx == i - 1) ? X : O;
    if (c) {
      V.PACOTE = "Pequeno Aprendiz " + c.pk[0]; V.VTOTAL = brl(c.total); V.VEXT = extenso(c.total);
      var DT = { irmao: "desconto para irmãos", indicacao: "desconto por indicação", outro: "desconto" };
      V.DESCONTO = c.desc ? " O valor total já considera " + (DT[s(d, "desc_tipo")] || "desconto") + " de " + String(c.desc).replace(".", ",") + "% sobre o valor de R$ " + brl(c.base) + ", concedido por liberalidade da CONTRATADA." : "";
      if (c.forma == "vista") { V.FP_VISTA = X; V.FP_PARC = O; V.DT_VISTA = dmy(s(d, "dt_vista")) || "____/____/2027"; V.NPARC = V.VPARC = V.DIAVENC = V.MES_INI = V.MES_FIM = NA; }
      else { V.FP_VISTA = O; V.FP_PARC = X; V.DT_VISTA = NA; V.NPARC = String(c.n); V.VPARC = brl(c.parc); V.DIAVENC = String(c.dia); V.MES_INI = MESES[c.mi]; V.MES_FIM = MESES[Math.min(c.mf, 11)]; }
    } else { V.DESCONTO = ""; V.PACOTE = L(22); V.VTOTAL = L(14); V.VEXT = L(40); V.FP_VISTA = O; V.FP_PARC = O; V.DT_VISTA = "____/____/2027"; V.NPARC = L(6); V.VPARC = L(14); V.DIAVENC = L(6); V.MES_INI = L(14); V.MES_FIM = L(14); }
    var dt = s(d, "dt_ass");
    if (dt) { var p = dt.split("-"); V.DIA = String(+p[2]); V.MES = MESES[+p[1] - 1]; V.ANO = p[0]; } else { V.DIA = L(6); V.MES = L(20); V.ANO = L(8); }
    var mesmo = d["#rl_mesmo"] !== false;
    var rn = mesmo ? s(d, "c1_nome") : s(d, "rl_nome"), rc = mesmo ? s(d, "c1_cpf") : s(d, "rl_cpf"), rv = mesmo ? s(d, "c1_vinc") : s(d, "rl_vinc");
    V.RL_NOME = rn || L(40); V.RL_CPF = rc || L(20); V.RL_VINC = vinc(rv, "", false); V.S_RL_NOME = rn || L(40); V.S_RL_CPF = rc || L(20);
    var im = s(d, "img"); V.IMG_SIM = im == "sim" ? X : O; V.IMG_NAO = im == "nao" ? X : O;
    var sd = s(d, "saida"); V.SD_SIM = sd == "sim" ? X : O; V.SD_NAO = sd == "nao" ? X : O;
    ["alerg", "restr", "medc", "cond", "plano", "emerg1", "emerg2"].forEach(function (k) { V["S_" + k.toUpperCase()] = s(d, "s_" + k); });
    if (d["#s_saudavel"]) { V.S_ALERG = "Nenhuma"; V.S_RESTR = "Nenhuma"; V.S_MEDC = "Nenhum"; V.S_COND = "Nenhuma"; }
    ["m1", "m2"].forEach(function (m) { ["nome", "dose", "hora", "per"].forEach(function (k) { V[m.toUpperCase() + "_" + k.toUpperCase()] = s(d, m + "_" + k); }); });
    ["au1", "au2", "au3"].forEach(function (a) { ["nome", "doc", "vinc", "tel"].forEach(function (k) { V[a.toUpperCase() + "_" + k.toUpperCase()] = s(d, a + "_" + k); }); });
    V.T1_NOME = s(d, "t1_nome") || L(30); V.T1_CPF = s(d, "t1_cpf") || L(23); V.T2_NOME = s(d, "t2_nome") || L(30); V.T2_CPF = s(d, "t2_cpf") || L(23);
    return V;
  }
  function fill(tpl, V, esc) { return tpl.replace(/\[\[([A-Z0-9_]+)\]\]/g, function (m, k) { return esc(V[k] == null ? "" : V[k]); }); }
  function htmlEsc(v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function cpfValido(c) {
    var d = String(c || "").replace(/\D/g, ""); if (d.length != 11 || /^(\d)\1+$/.test(d)) return false;
    var k, t, r;
    for (t = 9; t < 11; t++) { for (r = 0, k = 0; k < t; k++) r += +d[k] * (t + 1 - k); r = (r * 10) % 11 % 10; if (r != +d[t]) return false; }
    return true;
  }
  G.ContratoCore = { PACOTES: PACOTES, MESES: MESES, brl: brl, num: num, dmy: dmy, extenso: extenso, calc: calc, valores: valores, fill: fill, htmlEsc: htmlEsc, cpfValido: cpfValido,
    renderizar: function (body, d, opt) { return fill(body, valores(d, opt), htmlEsc); } };
})(typeof globalThis !== "undefined" ? globalThis : window);
