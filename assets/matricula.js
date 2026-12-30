(function () {
  var CC = window.ContratoCore, q = function (s) { return document.querySelector(s); }, qa = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var f = q("#f"), T = new URLSearchParams(location.search).get("t") || "", INFO = null;
  var IND = (new URLSearchParams(location.search).get("ind") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  try { if (IND) localStorage.setItem("pa_ind", IND); else IND = localStorage.getItem("pa_ind") || ""; } catch (e0) { }
  if (IND && window.sb) sb.rpc("site_publico", { p_ind: IND }).then(function (r) {
    var d = r.data || {}; if (!d.indicador) { IND = ""; return; }
    var b = document.createElement("div"); b.className = "aviso"; b.style.cssText = "margin:0 0 12px;background:#efe7fb;border-color:#d7c6f3;color:#3d2575";
    b.innerHTML = "<b>Você foi indicado(a) por " + esc(d.indicador) + "!</b> " + (Number(d.desc_indicacao) > 0 ? "Ao se matricular, você ganha " + esc(d.desc_indicacao) + "% de desconto no pacote." : "");
    var alvo = q("#conteudo"); alvo.insertBefore(b, alvo.firstChild);
  });
  function v(n) { var e = f.elements[n]; return e ? String(e.value || "").trim() : ""; }
  function dados() { var o = {}; [].forEach.call(f.elements, function (e) { if (e.type == "checkbox") { if (e.id) o["#" + e.id] = e.checked; } else if (e.name && e.name != "hp_site") o[e.name] = e.value; }); return o; }
  function falha(t) { q("#carregando").hidden = true; q("#conteudo").hidden = true; q("#falha").hidden = false; q("#falha-txt").textContent = t; }

  // listas
  var p = q("#pacote");
  CC.PACOTES.forEach(function (k, i) { var o = document.createElement("option"); o.value = i; o.textContent = "Pequeno Aprendiz " + k[0] + " · " + k[1] + " por semana · R$ " + brl(k[2]) + "/mês"; p.appendChild(o); });
  var np = q("#nparc"); for (var i = 1; i <= 12; i++) { var o = document.createElement("option"); o.value = i; o.textContent = i + (i == 1 ? " parcela" : " parcelas"); np.appendChild(o); } np.value = 12;
  var dv = q("#diavenc"); dv.innerHTML = "<option value=''>Escolha</option>"; [5, 15, 30].forEach(function (d) { var o2 = document.createElement("option"); o2.value = d; o2.textContent = "Todo dia " + d + (d == 30 ? " (em fevereiro, dia 28)" : ""); dv.appendChild(o2); });
  var lbd = dv.closest("div").querySelector("label"); if (lbd) lbd.textContent = "Melhor dia para pagamento";
  var mi = q("#mes_ini"); CC.MESES.forEach(function (m, i) { var o3 = document.createElement("option"); o3.value = i; o3.textContent = m + "/2027"; mi.appendChild(o3); });
  f.elements.c1_nac.value = "brasileira";
  ligarEmergencia(f);

  function obg() {
    var tem = INFO && INFO.horarios && INFO.horarios.length;
    if (!T) return ["c1_nome", "c1_cpf", "c1_tel", "al_nome", "al_nasc", "pacote"].concat(tem ? ["horario_id"] : []).concat(v("forma") != "vista" ? ["diavenc"] : []);
    var l = listaObrigatorios(f, { horario: tem }); if (v("forma") != "vista") l.push("diavenc"); return l;
  }
  function resumo() {
    marcarObrigatorios(f, obg());
    var c = CC.calc(dados(), { fixo: true }), el = q("#resumo"), vista = v("forma") == "vista";
    qa(".pv").forEach(function (e) { e.style.display = vista ? "" : "none"; });
    qa(".pp").forEach(function (e) { e.style.display = vista ? "none" : ""; });
    qa(".rl").forEach(function (e) { e.style.display = q("#rl_mesmo").checked ? "none" : ""; });
    var sd = q("#s_saudavel").checked; qa("input.sau").forEach(function (e) { e.disabled = sd; e.placeholder = sd ? (e.name == "s_medc" ? "Nenhum" : "Nenhuma") : ""; });
    q("#vtotal").value = c ? brl(c.total) : "";
    if (!c) { el.textContent = "Escolha o pacote."; return; }
    var t = "<b>Pequeno Aprendiz " + c.pk[0] + "</b> (" + c.pk[1] + " por semana): total anual de R$ " + brl(c.total) + ". ";
    t += c.forma == "vista" ? "Pagamento à vista." : c.n + "x de <b>R$ " + brl(c.parc) + "</b>, com pagamento todo dia " + (v("diavenc") ? c.dia + (c.dia == 30 ? " (em fevereiro, dia 28)" : "") : "(escolha o dia)") + ", de " + CC.MESES[c.mi] + " a " + (CC.MESES[c.mf] || "?") + " de 2027.";
    if (c.forma != "vista" && c.mf > 11) t += " <b style='color:#b00'>As parcelas passam de dezembro: escolha um mês inicial mais cedo ou menos parcelas.</b>";
    if (c.forma != "vista" && Math.abs(c.dif) >= 0.01) t += " <b style='color:#b00'>Esse valor não divide igualmente em " + c.n + " parcelas: escolha outro número de parcelas.</b>";
    el.innerHTML = t;
  }
  f.addEventListener("input", resumo); f.addEventListener("change", resumo);

  async function carregar() {
    if (!T && window.sb) { try { var vg = (await sb.rpc("vagas_status")).data || {}; if (vg.encerradas) { q("#carregando").hidden = true; q("#falha").hidden = false; q("#falha").querySelector("h2").textContent = "Vagas encerradas"; q("#falha-txt").textContent = vg.mensagem || "As vagas estão encerradas no momento."; return; } } catch (e1) { } }
    try { INFO = await api("matricula_info", { t: T }); } catch (e) { return falha(e.message); }
    q("#carregando").hidden = true; q("#conteudo").hidden = false;
    var hs = INFO.horarios || [], hsel = q("#horario_id"), cv = INFO.convite;
    if (!hs.length) hsel.closest("div").hidden = true;
    hsel.innerHTML = "<option value=''>Escolha o horário</option>" + hs.map(function (h) {
      var cheio = h.vagas <= 0, txt = esc(h.nome) + (h.dias ? " · " + esc(h.dias) : "") + (h.hora_ini ? " · " + esc(h.hora_ini) + (h.hora_fim ? " às " + esc(h.hora_fim) : "") : "");
      return "<option value='" + h.id + "'" + (cheio && T ? " disabled" : "") + ">" + txt + (cheio ? " (lotado" + (T ? ")" : ": entra na lista de espera)") : " (" + h.vagas + " vaga" + (h.vagas > 1 ? "s" : "") + ")") + "</option>";
    }).join("");
    if (T) {
      document.title = "Contrato 2027 · Espaço Pequeno Aprendiz";
      q("#tit").textContent = "Contrato de prestação de serviços educacionais 2027";
      q("#intro-t").textContent = "Preenchimento do contrato";
      q("#intro").innerHTML = "Informe os dados do contratante e do(a) aluno(a). Em seguida, o contrato completo é exibido para leitura e assinatura eletrônica, com confirmação do CPF por código. Os dados da contratada já constam abaixo. Tenha em mãos RG e CPF.";
      q("#enviar").textContent = "Revisar e assinar o contrato";
      q("#rodape-txt").textContent = "Depois de assinar, aparece o link para pagar a 1ª parcela. O contrato passa a valer com a confirmação desse pagamento (Cláusula Segunda).";
      if (cv && cv.pacote_idx != null) { p.value = cv.pacote_idx; p.disabled = true; }
      if (cv && cv.horario_id) { hsel.value = cv.horario_id; hsel.disabled = true; }
      if (cv && cv.horario_escola) { var hb = hsel.closest("div"); hsel.value = ""; hb.innerHTML = "<label>Horário da turma</label><div class='resumo' style='margin:0'>O horário será definido pela escola (contratada) e informado a você.</div>"; INFO.horarios = []; }
    } else {
      q("#intro").innerHTML = "Preencha a pré-matrícula. A escola entra em contato pelo WhatsApp para confirmar a vaga e enviar o contrato. Se o horário estiver lotado, a criança entra na lista de espera.";
      q("#enviar").textContent = "Enviar pré-matrícula";
      q("#rodape-txt").textContent = "A pré-matrícula não gera cobrança nem garante a vaga até a assinatura do contrato.";
    }
    resumo();
  }

  q("#enviar").onclick = async function () {
    var d = dados();
    if (p.disabled) d.pacote = p.value; var hx = q("#horario_id"); if (hx && hx.disabled) d.horario_id = hx.value;
    var falta = conferirObrigatorios(f, obg());
    if (falta.length) return toast("Preencha os campos obrigatórios: " + falta.slice(0, 5).join(", ") + (falta.length > 5 ? " e mais " + (falta.length - 5) : "") + ".", 7000);
    if (!CC.cpfValido(d.c1_cpf)) return toast("Confira o CPF: o número não é válido.");
    if (d.c2_nome && !CC.cpfValido(d.c2_cpf)) return toast("Confira o CPF do segundo responsável.");
    var c = CC.calc(d, { fixo: true }); if (c.forma != "vista" && c.mf > 11) return toast("As parcelas passam de dezembro: ajuste o mês da 1ª parcela.");
    if (c.forma != "vista" && Math.abs(c.dif) >= 0.01) return toast("O valor não divide igualmente nesse número de parcelas: escolha outro.");
    if (!q("#lgpd").checked) return toast("Marque a autorização de uso dos dados para continuar.");
    var b = this; b.disabled = true; var txt = b.textContent; b.textContent = "Enviando...";
    try {
      var r = await api("matricula_enviar", { t: T, dados: d, hp: f.elements.hp_site.value });
      if (IND) { try { await sb.rpc("indicacao_registrar", { p_codigo: IND, p_cpf: d.c1_cpf || "", p_nome: d.c1_nome || "", p_aluno: d.al_nome || "" }); } catch (e2) { } }
      if (r.modo == "assinar") { location.href = "/assinar?t=" + encodeURIComponent(r.token); return; }
      q("#conteudo").hidden = true; q("#ok").hidden = false;
      q("#ok-t").textContent = r.espera ? "Você entrou na lista de espera" : "Pré-matrícula recebida!";
      q("#ok-txt").innerHTML = (r.espera ? "O horário escolhido está lotado no momento. Avisaremos pelo WhatsApp assim que abrir uma vaga." : "Obrigado! Em breve a escola entra em contato pelo WhatsApp para confirmar a vaga e enviar o contrato para assinatura.") +
        "<br><br>Dúvidas: WhatsApp (87) 98183-8377 · equipe.pequenoaprendiz@gmail.com";
      window.scrollTo(0, 0);
    } catch (e) { b.disabled = false; b.textContent = txt; toast(e.message, 7000); }
  };
  carregar();
})();
