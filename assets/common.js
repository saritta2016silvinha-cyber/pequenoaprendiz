// Configuração pública do Supabase (chave publicável: pode ficar no navegador)
window.SB_URL = "https://rafkfanpbulddcbfqqpj.supabase.co";
window.SB_KEY = "sb_publishable_thPcNnkJko-3TbeGuyhYuQ_deV5Al5e";
window.sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;

async function api(acao, body, fn) {
  var token = SB_KEY;
  if (window.sb) { var s = await sb.auth.getSession(); if (s.data && s.data.session) token = s.data.session.access_token; }
  var r = await fetch(SB_URL + "/functions/v1/" + (fn || "api"), {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + token },
    body: JSON.stringify(Object.assign({ acao: acao }, body || {}))
  });
  var j = await r.json().catch(function () { return {}; });
  if (!r.ok) throw new Error(j.erro || ("Erro " + r.status));
  return j;
}

function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function dataHora(iso) { if (!iso) return ""; return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Recife", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " (horário de Brasília)"; }
function mascCpf(c) { var d = String(c || "").replace(/\D/g, ""); return d.length == 11 ? "***." + d.slice(3, 6) + "." + d.slice(6, 9) + "-**" : ""; }
function appUrl() { return (window.APP_URL || location.origin).replace(/\/$/, ""); }
function urlVerificar(codigo) { return appUrl() + "/verificar?c=" + encodeURIComponent(codigo); }
function qrDataUrl(texto) { var qr = qrcode(0, "M"); qr.addData(texto); qr.make(); return qr.createDataURL(4, 8); }
var PAPEL = { contratante1: "Contratante 1", contratante2: "Contratante 2", contratada: "Contratada" };

var DOC_CSS = ".hg{display:inline-block;text-indent:0}table.t td p{margin:0!important}" +
  "p{orphans:2;widows:2}.keep{break-after:avoid;page-break-after:avoid}" +
  "table.t{border-collapse:collapse;table-layout:fixed;margin:2pt 0 4pt;break-inside:auto}table.t td{border:0.5pt solid #808080;padding:1pt 4pt;vertical-align:middle;word-wrap:break-word;height:15pt}" +
  "table.t tr{break-inside:avoid}table.sig{border-collapse:collapse;margin-top:4pt}table.sig td{vertical-align:top;padding:0 4pt;break-inside:avoid}.pb{break-after:page}";
var PRINT_CSS = DOC_CSS + "@page{size:Letter;margin:0}" +
  "body{margin:0;padding:0 0.55in;font-family:Arial,Helvetica,sans-serif;font-size:12pt;line-height:1.08;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
  "table.page{width:100%;border-collapse:collapse}table.page>thead td{text-align:center;padding:0.3in 0 6pt}table.page>thead img{height:0.66in}" +
  "table.page>tfoot td{height:0.6in}.rodape{position:fixed;bottom:0.22in;left:0.55in;right:0.55in;text-align:center;font-size:8pt;color:#444;border-top:0.5pt solid #bbb;padding-top:2pt}" +
  ".man{break-before:page}.man h2{text-align:center;font-size:13pt;margin:0 0 8pt}.man table{width:100%;border-collapse:collapse;margin:6pt 0}" +
  ".man td{border:0.5pt solid #999;padding:4pt 6pt;vertical-align:top;font-size:10.5pt}.man .ass img{height:58px;max-width:260px}.man .hash{font-family:monospace;font-size:9pt;word-break:break-all}" +
  ".man .qr{float:right;margin:0 0 6pt 10pt;text-align:center;font-size:8.5pt}.man .qr img{width:120px;height:120px}.man p{font-size:10.5pt;text-align:justify}";

// Página de manifesto das assinaturas (anexada ao final do PDF assinado)
function manifestoHTML(c, assinaturas) {
  var url = urlVerificar(c.codigo);
  var linhas = (assinaturas || []).slice().sort(function (a, b) { return a.assinado_em.localeCompare(b.assinado_em); }).map(function (a) {
    return "<tr><td style='width:34%'><b>" + esc(PAPEL[a.papel] || a.papel) + "</b><br>" + esc(a.nome) + "<br>CPF: " + esc(mascCpf(a.cpf) || a.cpf || "") +
      "<br>Data/hora: " + esc(dataHora(a.assinado_em)) + "<br>IP: " + esc(a.ip || "") + "</td><td><span style='font-size:9.5pt'>" + esc(a.metodo) + "</span>" +
      (a.imagem && a.imagem.indexOf("data:image/") == 0 ? "<div class='ass'><img src='" + a.imagem + "'" + (a.imagem.indexOf("image/jpeg") > 0 ? " style='height:auto;max-height:220px;max-width:100%'" : "") + "></div>" : "<div style='font-size:10pt;margin:6pt 0'><b>Assinatura física na via em papel</b></div>") + "<span class='hash'>Hash da assinatura: " + esc(a.imagem_hash || "") + "</span></td></tr>";
  }).join("");
  return "<div class='man'><div class='qr'><img src='" + qrDataUrl(url) + "'><br>Verifique a autenticidade</div>" +
    "<h2>MANIFESTO DE ASSINATURAS ELETRÔNICAS</h2>" +
    "<p><b>Documento:</b> " + (c.tipo == "aditivo" ? "Termo Aditivo ao Contrato de Prestação de Serviços Educacionais (troca de pacote)" : c.tipo == "rescisao" ? "Termo de Rescisão do Contrato de Prestação de Serviços Educacionais" : "Contrato de Prestação de Serviços Educacionais · Reforço Escolar (Pacote Anual 2027)") + "<br><b>Aluno(a):</b> " + esc(c.aluno || "") +
    "<br><b>Código de verificação:</b> " + esc(c.codigo) + "<br><b>Situação:</b> " + (c.status == "assinado" ? "Assinado por todas as partes em " + esc(dataHora(c.assinado_em)) : "Assinatura em andamento") + "</p>" +
    "<p class='hash'><b>Hash SHA-256 do documento:</b> " + esc(c.documento_hash || "") + "<br><b>Hash SHA-256 do conjunto assinado:</b> " + esc(c.hash_final || "(gerado ao final das assinaturas)") + "</p>" +
    "<table>" + linhas + "</table>" +
    "<p>As partes declararam aceitar esta forma de assinatura eletrônica como válida e eficaz (art. 10, § 2º, da Medida Provisória nº 2.200-2/2001 e Lei nº 14.063/2020). " +
    "Cada assinatura foi vinculada ao hash SHA-256 do documento acima; qualquer alteração no texto gera um hash diferente. " +
    "Para conferir, acesse " + esc(url) + " ou leia o QR code e compare os códigos.</p></div>";
}

function documentoHTML(corpo, opcoes) {
  opcoes = opcoes || {};
  var rod = opcoes.codigo ? "<div class='rodape'>" + (opcoes.rotulo || "Contrato") + " nº " + esc(opcoes.codigo) + " · documento assinado eletronicamente · verifique em " + esc(urlVerificar(opcoes.codigo)) + "</div>" : "";
  return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>" + esc(opcoes.titulo || "Contrato") + "</title><style>" + PRINT_CSS + "</style></head><body>" + rod +
    "<table class='page'><thead><tr><td><img src='" + logoSrc() + "'></td></tr></thead><tfoot><tr><td></td></tr></tfoot>" +
    "<tbody><tr><td>" + corpo + (opcoes.manifesto || "") + "</td></tr></tbody></table></body></html>";
}

function imprimir(html, titulo) {
  var old = document.getElementById("printfr"); if (old) old.remove();
  var fr = document.createElement("iframe"); fr.id = "printfr"; fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(fr);
  var d = fr.contentWindow.document; d.open(); d.write(html); d.close();
  var go = function () { var t = document.title; document.title = titulo || t; fr.contentWindow.focus(); fr.contentWindow.print(); document.title = t; };
  var imgs = [].slice.call(d.images), n = imgs.filter(function (i) { return !i.complete; }).length;
  if (!n) setTimeout(go, 300); else imgs.forEach(function (i) { if (!i.complete) i.onload = i.onerror = function () { if (--n <= 0) setTimeout(go, 200); }; });
}

function toast(t, ms) {
  var m = document.getElementById("msg"); if (!m) { alert(t); return; }
  m.textContent = t; m.style.display = "block"; clearTimeout(toast.t); toast.t = setTimeout(function () { m.style.display = "none"; }, ms || 4500);
}

// Quadro de assinatura em canvas (dedo, caneta ou mouse)
function assinaturaPad(canvas) {
  var ctx = canvas.getContext("2d"), des = false, vazio = true, last = null;
  function ajustar() {
    var r = canvas.getBoundingClientRect(), k = window.devicePixelRatio || 1;
    canvas.width = r.width * k; canvas.height = r.height * k; ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#10106b"; vazio = true;
  }
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener("pointerdown", function (e) { des = true; last = pos(e); canvas.setPointerCapture(e.pointerId); e.preventDefault(); });
  canvas.addEventListener("pointermove", function (e) { if (!des) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; vazio = false; e.preventDefault(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { canvas.addEventListener(ev, function () { des = false; }); });
  canvas.style.touchAction = "none";
  setTimeout(ajustar, 50); window.addEventListener("resize", function () { if (vazio) ajustar(); });
  return {
    limpar: function () { ajustar(); },
    vazio: function () { return vazio; },
    png: function () {
      var c2 = document.createElement("canvas"); c2.width = canvas.width; c2.height = canvas.height;
      var x = c2.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(canvas, 0, 0);
      return c2.toDataURL("image/png");
    }
  };
}

function logoSrc() { return window.MODELO ? MODELO.logo : location.origin + "/assets/logo.png"; }
function dig(s) { return String(s || "").replace(/\D/g, ""); }
function wa(tel, texto) { var d = dig(tel); if (d && d.length <= 11) d = "55" + d; window.open("https://api.whatsapp.com/send?phone=" + d + "&text=" + encodeURIComponent(texto), "_blank"); }
function brl(n) { return Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function dmy(v) { if (!v) return ""; var p = String(v).slice(0, 10).split("-"); return p.length == 3 ? p[2] + "/" + p[1] + "/" + p[0] : v; }
function hojeISO() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function mascara(e) {
  var t = e.target.getAttribute && e.target.getAttribute("data-mask"); if (!t) return; var d = e.target.value.replace(/\D/g, "");
  if (t == "cpf") { d = d.slice(0, 11); e.target.value = d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"); }
  if (t == "tel") { d = d.slice(0, 11); e.target.value = !d ? "" : d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/, function (m, a, b, c) { return "(" + a + ") " + b + (c ? "-" + c : ""); }); }
  if (t == "cep") { d = d.slice(0, 8); e.target.value = d.replace(/(\d{5})(\d)/, "$1-$2"); }
}
document.addEventListener("input", mascara);

// Campos obrigatórios: marca os rótulos com * e confere antes de enviar
function rotuloCampo(el) { var box = el.closest("div"), l = box && box.querySelector("label"); return l ? l.textContent.replace(/\s*\*$/, "").trim() : el.name; }
function marcarObrigatorios(form, nomes) {
  [].forEach.call(form.querySelectorAll("label.obg"), function (l) { l.classList.remove("obg"); });
  nomes.forEach(function (n) { var el = form.elements[n]; if (!el || !el.closest) return; var l = el.closest("div") && el.closest("div").querySelector("label"); if (l) l.classList.add("obg"); });
}
function conferirObrigatorios(form, nomes) {
  var falta = [], primeiro = null;
  [].forEach.call(form.querySelectorAll(".erro"), function (e) { e.classList.remove("erro"); });
  nomes.forEach(function (n) {
    var el = form.elements[n]; if (!el) return;
    var vazio = !String(el.value || "").trim() || (el.dataset.mask == "cpf" && !ContratoCore.cpfValido(el.value));
    if (vazio) { el.classList.add("erro"); falta.push(rotuloCampo(el)); if (!primeiro) primeiro = el; var det = el.closest("details"); if (det) det.open = true; }
  });
  if (primeiro) { primeiro.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(function () { primeiro.focus(); }, 350); }
  return falta;
}
document.addEventListener("input", function (e) { if (e.target.classList && e.target.classList.contains("erro") && String(e.target.value || "").trim()) e.target.classList.remove("erro"); });
document.addEventListener("change", function (e) { if (e.target.classList && e.target.classList.contains("erro") && String(e.target.value || "").trim()) e.target.classList.remove("erro"); });
// Regras de obrigatoriedade do contrato (painel e link público)
function listaObrigatorios(form, opt) {
  opt = opt || {};
  var g = function (n) { var e = form.elements[n]; return e ? String(e.value || "").trim() : ""; };
  var l = ["c1_nome", "c1_civil", "c1_rg", "c1_org", "c1_cpf", "c1_tel", "c1_end", "c1_cid", "c1_vinc", "al_nome", "al_nasc", "al_ano", "al_turno", "pacote", "img", "saida", "s_emerg1"];
  if (g("c1_vinc") == "outro") l.push("c1_vinc_outro");
  if (g("c2_nome")) l.push("c2_cpf", "c2_tel", "c2_vinc");
  var rl = document.getElementById("rl_mesmo"); if (rl && !rl.checked) l.push("rl_nome", "rl_cpf", "rl_vinc");
  if (g("forma") == "vista") l.push("dt_vista");
  if (opt.horario) l.push("horario_id");
  if (opt.data) l.push("dt_ass");
  return l;
}
// Limpeza do HTML editado (remove scripts e eventos)
function limparHTML(h) {
  var d = new DOMParser().parseFromString("<div>" + h + "</div>", "text/html"), r = d.body.firstChild;
  [].forEach.call(r.querySelectorAll("script,iframe,object,embed,link,meta,style,form,input,button,textarea,select"), function (e) { e.remove(); });
  [].forEach.call(r.querySelectorAll("*"), function (e) { [].slice.call(e.attributes).forEach(function (a) { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value) || a.name == "contenteditable") e.removeAttribute(a.name); }); });
  return r.innerHTML;
}

// Contato de emergência igual ao do responsável (Contratante 1)
function ligarEmergencia(form) {
  var el = form.elements.s_emerg1; if (!el || form._emerg) return;
  var lab = document.createElement("label"); lab.className = "mesmo";
  lab.innerHTML = "<input type='checkbox' id='s_emerg_mesmo'><span>Mesmo contato registrado no contrato (Contratante 1)</span>";
  el.closest("div").appendChild(lab);
  var cb = lab.querySelector("input");
  var VINC = { mae: "mãe", pai: "pai", tutor: "tutor(a)", guard: "guardião(ã)" };
  function g(n) { var e = form.elements[n]; return e ? String(e.value || "").trim() : ""; }
  function aplicar() {
    if (cb.checked) {
      var vi = g("c1_vinc") == "outro" ? g("c1_vinc_outro") : VINC[g("c1_vinc")];
      el.value = [g("c1_nome") + (vi ? " (" + vi + ")" : ""), g("c1_tel")].filter(function (x) { return x.trim(); }).join(", ");
      el.readOnly = true; el.classList.remove("erro");
    } else el.readOnly = false;
  }
  cb.addEventListener("change", function () { if (!cb.checked) el.value = ""; aplicar(); });
  ["input", "change"].forEach(function (ev) { form.addEventListener(ev, function (e) { if (cb.checked && /^c1_(nome|tel|vinc|vinc_outro)$/.test(e.target.name || "")) setTimeout(aplicar, 0); }); });
  form._emerg = aplicar;
}

// Páginas públicas: respeita o estado do sistema definido pelo administrador do sistema
function sistemaStatus() {
  return fetch(SB_URL + "/rest/v1/rpc/sistema_status", { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.ok ? r.json() : { ativo: true }; }).catch(function () { return { ativo: true }; });
}
function bloquearSeInativo() {
  if (document.body.classList.contains("publico") === false) return;
  sistemaStatus().then(function (st) {
    if (st && st.ativo === false) {
      var m = document.querySelector("main"); if (m) m.innerHTML = "<section style='text-align:center;padding:40px 20px'><h2 style='justify-content:center'>Sistema temporariamente indisponível</h2><p class='sub' style='font-size:14px'>" + esc(st.mensagem || "Tente novamente mais tarde.") + "</p><p class='sub'>Espaço Pequeno Aprendiz · WhatsApp (87) 98183-8377</p></section>";
    }
  });
}
document.addEventListener("DOMContentLoaded", bloquearSeInativo);

// PIX (BR Code estático com valor): copia e cola + QR code
function pixSemAcento(t, max) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().trim().slice(0, max); }
function pixCampo(id, v) { v = String(v); return id + String(v.length).padStart(2, "0") + v; }
function pixCRC(s) { var crc = 0xFFFF; for (var i = 0; i < s.length; i++) { crc ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; } return crc.toString(16).toUpperCase().padStart(4, "0"); }
function pixPayload(o) {
  var conta = pixCampo("00", "br.gov.bcb.pix") + pixCampo("01", o.chave) + (o.descricao ? pixCampo("02", pixSemAcento(o.descricao, 40)) : "");
  var txid = String(o.txid || "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  var p = pixCampo("00", "01") + pixCampo("26", conta) + pixCampo("52", "0000") + pixCampo("53", "986") + (o.valor ? pixCampo("54", Number(o.valor).toFixed(2)) : "") +
    pixCampo("58", "BR") + pixCampo("59", pixSemAcento(o.nome, 25) || "RECEBEDOR") + pixCampo("60", pixSemAcento(o.cidade, 15) || "BRASIL") + pixCampo("62", pixCampo("05", txid)) + "6304";
  return p + pixCRC(p);
}
function pixConfig() {
  return fetch(SB_URL + "/rest/v1/rpc/pix_config", { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
}
