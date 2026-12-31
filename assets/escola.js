(function () {
  window.addEventListener("scroll", function () { document.body.classList.toggle("rolou", window.scrollY > 420); }, { passive: true });
  var q = function (s) { return document.querySelector(s); };
  var IND = (new URLSearchParams(location.search).get("ind") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  var PAD = { titulo: "Espaço Pequeno Aprendiz", slogan: "Acompanhamento pedagógico individual para o seu filho aprender com confiança.", sobre: "O Espaço Pequeno Aprendiz é um reforço escolar em Betânia/PE, com acompanhamento individual de cada criança. Trabalhamos leitura, escrita, matemática e as tarefas da escola em turmas pequenas, com a orientação da professora Sara Raquel de Lima Rozendo.", diferenciais: "Turmas pequenas e atenção individual\nDiário de aula e relatório de evolução para a família\nApoio nas tarefas e provas da escola\nPortal do responsável com parcelas, frequência e avisos", como: "Faça a pré-matrícula pelo site\nA escola entra em contato e confirma a turma\nVocê recebe o contrato digital para assinar pelo celular\nAs aulas começam e você acompanha tudo pelo portal", atendimento: "Segunda a sexta", whatsapp: "(87) 98183-8377", email: "equipe.pequenoaprendiz@gmail.com", endereco: "Sítio Marianos / Vila São Caetano, nº 88, Betânia/PE", mostrar_vagas: "1", mostrar_pacotes: "1" };
  function linhas(t) { return String(t || "").split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function rpc(nome, body) { return fetch(SB_URL + "/rest/v1/rpc/" + nome, { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }).then(function (r) { return r.ok ? r.json() : {}; }); }
  if (IND) { try { localStorage.setItem("pa_ind", IND); } catch (e) { } document.querySelectorAll("[data-mat]").forEach(function (a) { a.href = "/matricula?ind=" + IND; }); }
  rpc("site_publico", { p_ind: IND || null }).then(function (D) {
    var C = Object.assign({}, PAD, D.conteudo || {});
    document.title = C.titulo + " · Reforço escolar";
    q("#es-nome").textContent = C.titulo; q("#es-slogan").textContent = C.slogan;
    var tel = String(C.whatsapp || "").replace(/\D/g, ""); if (tel.length <= 11) tel = "55" + tel;
    q("#es-wa2").href = q("#es-wa").href = "https://api.whatsapp.com/send?phone=" + tel + "&text=" + encodeURIComponent("Olá! Vi o site e gostaria de saber mais sobre o reforço escolar.");
    if (D.vagas && D.vagas.encerradas) {
      document.querySelectorAll("[data-mat]").forEach(function (x) { x.removeAttribute("href"); x.classList.add("off"); x.textContent = "Vagas encerradas"; });
      var fm = q(".es-flut-mat"); if (fm) fm.style.display = "none";
      var av = document.createElement("div"); av.className = "es-ind"; av.style.background = "#fff4d6"; av.innerHTML = "<b>Vagas encerradas.</b> " + esc(D.vagas.mensagem || ""); q(".es-hero-tx").insertBefore(av, q(".es-hero-tx").firstChild);
      var fin = q(".es-final"); if (fin) { fin.querySelector("h2").textContent = "Vagas encerradas no momento"; fin.querySelector(".es-txt").textContent = D.vagas.mensagem || ""; }
    }
    if (D.indicador) { var b = q("#es-ind"); b.hidden = false; b.innerHTML = "🎁 <b>" + esc(D.indicador) + "</b> indicou o Espaço Pequeno Aprendiz para você" + (Number(D.desc_indicacao) > 0 ? ": ganhe <b>" + esc(D.desc_indicacao) + "% de desconto</b> na matrícula." : "."); }
    q("#es-sobre").textContent = C.sobre || "";
    q("#es-difs").innerHTML = linhas(C.diferenciais).map(function (d) { return "<div>" + esc(d) + "</div>"; }).join("");
    var ps = linhas(C.como); q("#como").hidden = !ps.length; q("#es-passos").innerHTML = ps.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("");
    if (C.mostrar_vagas == "1" && (D.turmas || []).length) {
      q("#turmas").hidden = false;
      q("#es-turmas").innerHTML = D.turmas.map(function (t) {
        var cls = (D.vagas && D.vagas.encerradas) || t.vagas <= 0 ? "lot" : t.vagas <= 2 ? "poucas" : "ok", txt = D.vagas && D.vagas.encerradas ? "Vagas encerradas" : t.vagas <= 0 ? "Lotada · lista de espera" : t.vagas == 1 ? "Última vaga" : t.vagas + " vagas";
        return "<div class='es-turma'><b>" + esc(t.nome) + "</b><span>" + esc([t.dias, t.hora_ini && t.hora_fim ? t.hora_ini + " às " + t.hora_fim : ""].filter(Boolean).join(" · ")) + "</span><br><span class='es-vg " + cls + "'>" + txt + "</span></div>";
      }).join("");
    } else q("#nav-turmas").style.display = "none";
    if (C.mostrar_pacotes == "1" && window.ContratoCore) {
      q("#pacotes").hidden = false;
      var preco = C.mostrar_precos !== "0";
      q("#es-pacotes").innerHTML = ContratoCore.PACOTES.map(function (k) { return "<div><b>" + esc(k[0]) + "</b><span>" + esc(k[1]) + " por semana</span>" + (preco ? "<strong>R$ " + brl(k[2]) + "</strong><span>por mês</span>" : "<span style='display:block;margin-top:8px;color:#3d2575;font-weight:600'>Pacote anual 2027</span>") + "</div>"; }).join("");
      q("#pacotes h2").textContent = preco ? "Pacotes 2027" : "Planos 2027";
      q("#pacotes .es-txt").textContent = preco ? "Valores mensais do pacote anual, pagos em até 12 parcelas." : "Consulte os valores e condições pelo WhatsApp ou na pré-matrícula.";
    }
    var dp = D.depoimentos || []; q("#depo").hidden = !dp.length;
    q("#es-deps").innerHTML = dp.map(function (d) { return "<blockquote>“" + esc(d.texto) + "”<cite>" + esc(d.nome) + (d.relacao ? ", " + esc(d.relacao) : "") + "</cite></blockquote>"; }).join("");
    var ct = "";
    if (C.whatsapp) ct += "<a href='https://wa.me/" + tel + "' target='_blank' rel='noopener'><small>WhatsApp</small>" + esc(C.whatsapp) + "</a>";
    if (C.email) ct += "<a href='mailto:" + esc(C.email) + "'><small>E-mail</small>" + esc(C.email) + "</a>";
    if (C.instagram) ct += "<a href='https://instagram.com/" + esc(String(C.instagram).replace(/^@/, "")) + "' target='_blank' rel='noopener'><small>Instagram</small>" + esc(C.instagram) + "</a>";
    if (C.endereco) ct += "<div><small>Endereço</small>" + esc(C.endereco) + "</div>";
    if (C.atendimento) ct += "<div><small>Atendimento</small>" + esc(C.atendimento) + "</div>";
    q("#es-contato").innerHTML = ct;
    if (D.fotos > 0) rpc("site_fotos_pub").then(function (F) {
      if (!Array.isArray(F) || !F.length) return; q("#fotos").hidden = false;
      q("#es-fotos").innerHTML = F.map(function (x, i) { return "<figure data-i='" + i + "'><img src='" + x.imagem + "' alt='" + esc(x.legenda || "Foto do espaço") + "' loading='lazy'>" + (x.legenda ? "<figcaption>" + esc(x.legenda) + "</figcaption>" : "") + "</figure>"; }).join("");
      q("#es-fotos").onclick = function (e) { var fg = e.target.closest("figure"); if (!fg) return; var lb = q("#es-lb"); lb.innerHTML = "<img src='" + F[+fg.dataset.i].imagem + "'>"; lb.hidden = false; };
      q("#es-lb").onclick = function () { this.hidden = true; };
    });
  });
})();
