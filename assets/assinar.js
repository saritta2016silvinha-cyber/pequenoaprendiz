(function () {
  var q = function (s) { return document.querySelector(s); };
  var TOKEN = new URLSearchParams(location.search).get("t") || "";
  var C = null, pad = null;

  document.addEventListener("input", function (e) {
    if (e.target.id == "cpf") { var d = e.target.value.replace(/\D/g, "").slice(0, 11); e.target.value = d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"); }
    if (e.target.id == "otp") e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
  });
  function passo(id, on) { q("#" + id).classList.toggle("on", on !== false); }
  function falha(t) { q("#carregando").style.display = "none"; q("#conteudo").style.display = "none"; q("#falha").style.display = "block"; q("#falha-txt").textContent = t; }

  async function carregar() {
    if (!TOKEN) return falha("Link incompleto. Use o link enviado pela escola.");
    try { C = await api("sign_get", { token: TOKEN }); } catch (e) { return falha(e.message); }
    q("#carregando").style.display = "none"; q("#conteudo").style.display = "block";
    q("#codigo").textContent = C.codigo; q("#aluno").textContent = C.aluno || "";
    if (C.tipo == "rescisao") { q("#rot").textContent = "Termo de rescisão"; q("#h-tit").textContent = "Assinatura do termo de rescisão"; [].forEach.call(document.querySelectorAll(".rot-doc"), function (e) { e.textContent = "termo de rescisão"; }); document.title = "Assinar termo de rescisão · Espaço Pequeno Aprendiz"; }
    if (C.tipo == "aditivo") { q("#rot").textContent = "Termo aditivo"; q("#h-tit").textContent = "Assinatura do termo aditivo"; [].forEach.call(document.querySelectorAll(".rot-doc"), function (e) { e.textContent = "termo aditivo"; }); document.title = "Assinar termo aditivo · Espaço Pequeno Aprendiz"; }
    q("#doc").innerHTML = C.documento;
    var pend = C.signatarios.filter(function (s) { return !s.assinado; });
    rSigs();
    if (!pend.length || C.status != "enviado") return concluido();
    q("#papel").innerHTML = pend.map(function (s) { return "<option value='" + s.papel + "'>" + esc(s.nome || PAPEL[s.papel]) + "</option>"; }).join("");
    if (pend.length == 1) q("#quem-box").style.display = "none";
    var doc = q("#doc"), liberar = function () { if (doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 40) { passo("p-ident"); } };
    doc.addEventListener("scroll", liberar); setTimeout(liberar, 300);
  }
  function rSigs() {
    q("#sigs").innerHTML = C.signatarios.map(function (s) {
      return "<li><span><b>" + esc(PAPEL[s.papel]) + "</b> · " + esc(s.nome || "") + "</span>" + (s.assinado ? "<span class='ok-txt'>Assinou em " + esc(dataHora(s.assinado_em)) + "</span>" : "<span class='mini'>pendente</span>") + "</li>";
    }).join("") + "<li><span><b>Contratada</b> · Espaço Pequeno Aprendiz</span>" + (C.contratada_assinou ? "<span class='ok-txt'>Assinou</span>" : "<span class='mini'>pendente</span>") + "</li>";
  }

  function nomeDoc() { return (C.tipo == "aditivo" ? "Termo aditivo " : C.tipo == "rescisao" ? "Termo de rescisão " : "Contrato ") + C.codigo; }
  q("#b-imprimir").onclick = function () { imprimir(documentoHTML(C.documento, { titulo: nomeDoc() }), nomeDoc()); };

  q("#b-codigo").onclick = async function () {
    var b = this; b.disabled = true;
    try {
      var r = await api("sign_otp", { token: TOKEN, papel: q("#papel").value, cpf: q("#cpf").value });
      q("#codigo-info").style.display = "block";
      q("#codigo-info").innerHTML = r.canal == "email" ? "Enviamos um código para o e-mail <b>" + esc(r.email) + "</b>. Confira também a caixa de spam. O código vale por " + esc(r.validade || "1 hora") + "."
        : "Peça o código de 6 números à escola pelo WhatsApp <b>(87) 98183-8377</b>. O código vale por " + esc(r.validade || "1 hora") + ".";
      q("#codigo-box").style.display = "block"; q("#cpf").disabled = true; q("#papel").disabled = true;
      passo("p-assinar"); if (!pad) pad = assinaturaPad(q("#pad"));
      setTimeout(function () { b.disabled = false; b.textContent = "Reenviar código"; }, 30000);
    } catch (e) { b.disabled = false; toast(e.message, 6000); }
  };
  q("#b-limpar").onclick = function () { if (pad) pad.limpar(); };
  q("#b-assinar").onclick = async function () {
    if (!/^\d{6}$/.test(q("#otp").value)) return toast("Digite o código de 6 números.");
    if (!pad || pad.vazio()) return toast("Desenhe sua assinatura no quadro.");
    if (!q("#aceite").checked) return toast("Marque a declaração para continuar.");
    var b = this; b.disabled = true; b.textContent = "Registrando...";
    try {
      await api("sign_submit", { token: TOKEN, papel: q("#papel").value, cpf: q("#cpf").value, codigo: q("#otp").value, imagem: pad.png(), aceite: true });
      C = await api("sign_get", { token: TOKEN });
      concluido(true);
    } catch (e) { b.disabled = false; b.textContent = "Assinar"; toast(e.message, 6000); }
  };

  function concluido(agora) {
    ["p-ler", "p-ident", "p-assinar"].forEach(function (p) { passo(p, false); });
    passo("p-fim"); rSigs();
    var todos = C.status == "assinado", ad = C.tipo == "aditivo" || C.tipo == "rescisao", nome = C.tipo == "aditivo" ? "termo aditivo" : C.tipo == "rescisao" ? "termo de rescisão" : "contrato";
    q("#fim-t").textContent = agora ? "Assinatura registrada!" : (todos ? "Documento assinado" : "Assinatura em andamento");
    q("#fim-txt").innerHTML = (agora ? "Sua assinatura foi registrada com sucesso. " : "") +
      (todos ? "O " + nome + " foi assinado por todas as partes." : "O " + nome + " aguarda a assinatura das demais partes; você não precisa fazer mais nada nesta etapa.") +
      "<br>Código de verificação: <b>" + esc(C.codigo) + "</b>";
    var pg = q("#pagar"), p1 = C.primeira_parcela;
    if (C.tipo == "rescisao") pg.innerHTML = "<div class='resumo'>O contrato é encerrado conforme o termo " + (todos ? "e as parcelas em aberto foram canceladas. Eventual saldo ou restituição segue a Cláusula Terceira do termo." : "assim que todas as partes assinarem.") + "</div>";
    else if (ad) pg.innerHTML = "<div class='resumo'>Os novos valores das parcelas passam a valer conforme o termo, " + (todos ? "e já foram atualizados." : "assim que a escola concluir as assinaturas.") + "</div>";
    else if (p1 && p1.status == "pago") pg.innerHTML = "<div class='sucesso'><b>1ª parcela paga.</b> Seu contrato está valendo. Bem-vindo(a) ao Espaço Pequeno Aprendiz!</div>";
    else {
      var valor = Number(p1 ? p1.valor : (C.forma == "vista" ? C.valor_total : C.valor_parcela)), venc = p1 ? p1.vencimento : "";
      var rot = C.forma == "vista" ? "o valor do contrato (à vista)" : "a 1ª parcela";
      pg.innerHTML = "<div class='pagar'><h2 style='margin:0 0 6px'>Último passo: pague " + rot + " por PIX</h2>" +
        "<p style='margin:0 0 8px'><b class='v'>R$ " + brl(valor) + "</b>" + (venc ? " · vencimento " + dmy(venc) : "") + "</p>" +
        "<p class='sub' style='margin:0 0 12px'>Pela Cláusula Segunda, o contrato só passa a valer após a confirmação deste pagamento. Sem o pagamento em até 5 dias da assinatura, ele fica sem efeito e a vaga é liberada (item 2.4).</p>" +
        "<div id='pix-box'><p class='sub'>Gerando o PIX...</p></div>" +
        (p1 && p1.link_pagamento ? "<p class='sub' style='margin:12px 0 0'>Prefere boleto ou cartão? <a href='" + esc(p1.link_pagamento) + "' target='_blank' rel='noopener'>Pagar pelo link de cobrança</a>.</p>" : "") + "</div>";
      pixConfig().then(function (cfg) {
        var box = q("#pix-box"); if (!box) return;
        if (!cfg || !cfg.chave) { box.innerHTML = "<p style='margin:0'>A escola vai enviar os dados de pagamento pelo WhatsApp (87) 98183-8377.</p>"; return; }
        var cod = pixPayload({ chave: cfg.chave, nome: cfg.nome, cidade: cfg.cidade, valor: valor, txid: C.codigo + "P1" });
        var zap = "https://api.whatsapp.com/send?phone=5587981838377&text=" + encodeURIComponent("Olá! Segue o comprovante do PIX de R$ " + brl(valor) + " referente ao contrato nº " + C.codigo + " do(a) aluno(a) " + (C.aluno || "") + ".");
        box.innerHTML = "<div class='pix'><img src='" + qrDataUrl(cod) + "' alt='QR code PIX'><div>" +
          "<ol class='pix-passos'><li>Abra o aplicativo do seu banco e entre em <b>Pix</b>.</li><li>Escolha <b>Pix copia e cola</b> e cole o código abaixo, ou <b>leia o QR code</b>.</li><li>Confira o valor de <b>R$ " + brl(valor) + "</b> e confirme.</li></ol>" +
          "<label>Pix copia e cola</label><textarea id='pix-cod' readonly rows='3' style='font-family:monospace;font-size:12px'>" + esc(cod) + "</textarea>" +
          "<div class='acoes'><button class='b2' id='pix-copiar' type='button'>Copiar código PIX</button><a class='b5' href='" + zap + "' target='_blank' rel='noopener' style='color:#fff'>Enviar comprovante</a></div>" +
          "<p class='sub' style='margin:4px 0 0'>Chave aleatória: <span class='code'>" + esc(cfg.chave) + "</span> · Recebedor: " + esc(cfg.nome || "") + "</p></div></div>";
        q("#pix-copiar").onclick = function () {
          var t = q("#pix-cod"), b = this;
          (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).catch(function () { t.select(); document.execCommand("copy"); }).then(function () { b.textContent = "Código copiado! Agora cole no app do banco"; toast("Código PIX copiado. Abra o app do seu banco em Pix copia e cola."); });
        };
      });
    }
    q("#b-verif").href = urlVerificar(C.codigo);
    q("#b-copia").onclick = function () {
      imprimir(documentoHTML(C.documento, { titulo: nomeDoc(), codigo: C.codigo, rotulo: C.tipo == "aditivo" ? "Termo aditivo" : C.tipo == "rescisao" ? "Termo de rescisão" : "Contrato", manifesto: manifestoHTML(C, C.assinaturas || []) }), nomeDoc());
      toast("Na janela de impressão, escolha \"Salvar como PDF\".");
    };
    q("#b-wa").onclick = function () { wa("", "Minha via do " + nome + " do Espaço Pequeno Aprendiz (aluno(a) " + (C.aluno || "") + "): " + location.href + " · Verificação: " + urlVerificar(C.codigo)); };
    q("#b-mail").onclick = async function () {
      var b = this; b.disabled = true;
      try { var r = await api("sign_copia_email", { token: TOKEN }); toast("Enviamos o link da sua via para o e-mail cadastrado no " + nome + "."); } catch (e) { toast(e.message, 6000); }
      b.disabled = false;
    };
  }
  carregar();
})();
