
var DOCX_B64 = MODELO.docx;
var LOGO = MODELO.logo;
var PACOTES = [
  ["Kids","3 h",144,1728],["Start","4 h",188,2256],["Plus","5 h",230,2760],["Focus","6 h",270,3240],
  ["Daily","7h30 (seg. a sex.)",327,3924],["Expert","8 h",344,4128],["Premium","10 h",410,4920],["Master","15 h (seg. a sex.)",540,6480]];
var MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
var L = function(n){ return new Array(n+1).join("_"); };
var X = "(X)", O = "(  )", NA = "--------";
var f = document.getElementById("f");
function v(n){ var e = f.elements[n]; return e ? String(e.value || "").trim() : ""; }
function q(s){ return document.querySelector(s); }

// listas
(function(){
  var p = q("#pacote");
  PACOTES.forEach(function(k,i){ var o=document.createElement("option"); o.value=i; o.textContent="Pequeno Aprendiz "+k[0]+" · "+k[1]+" · R$ "+brl(k[2])+"/mês"; p.appendChild(o); });
  var np=q("#nparc"); for(var i=1;i<=12;i++){var o=document.createElement("option");o.value=i;o.textContent=i+(i==1?" parcela":" parcelas");np.appendChild(o);} np.value=12;
  var dv=q("#diavenc"); for(var d=1;d<=28;d++){var o=document.createElement("option");o.value=d;o.textContent=d;dv.appendChild(o);} dv.value=10;
  var mi=q("#mes_ini"); MESES.forEach(function(m,i){var o=document.createElement("option");o.value=i;o.textContent=m;mi.appendChild(o);});
  q("#dt_ass").value = new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
})();

function brl(n){ return Number(n).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}); }
function num(s){ s=String(s||"").replace(/[^\d,.-]/g,""); if(s.indexOf(",")>=0) s=s.replace(/\./g,"").replace(",","."); var n=parseFloat(s); return isNaN(n)?0:n; }
function dmy(s){ if(!s) return ""; var p=s.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }

// valor por extenso
function extenso(valor){
  var U=["","um","dois","três","quatro","cinco","seis","sete","oito","nove","dez","onze","doze","treze","quatorze","quinze","dezesseis","dezessete","dezoito","dezenove"];
  var D=["","","vinte","trinta","quarenta","cinquenta","sessenta","setenta","oitenta","noventa"];
  var C=["","cento","duzentos","trezentos","quatrocentos","quinhentos","seiscentos","setecentos","oitocentos","novecentos"];
  function ate999(n){ if(n==0) return ""; if(n==100) return "cem"; var c=Math.floor(n/100), r=n%100, s=[];
    if(c) s.push(C[c]); if(r){ if(r<20) s.push(U[r]); else { var d=Math.floor(r/10),u=r%10; s.push(u? D[d]+" e "+U[u] : D[d]); } } return s.join(" e "); }
  function inteiro(n){ if(n==0) return "zero"; var mil=Math.floor(n/1000), r=n%1000, s="";
    if(mil){ s = (mil==1?"mil":ate999(mil)+" mil"); if(r) s += (r<100 || r%100==0 ? " e " : " ") + ate999(r); return s; }
    return ate999(r); }
  var cents=Math.round(valor*100), re=Math.floor(cents/100), ce=cents%100, out="";
  if(re) out = inteiro(re)+(re==1?" real":" reais");
  if(ce) out += (re?" e ":"")+ate999(ce)+(ce==1?" centavo":" centavos");
  return out || "zero real";
}

function vinc(cod, outro, comOutro){
  var ops=[["mae","mãe"],["pai","pai"],["tutor","tutor(a)"],["guard","guardião(ã)"]];
  var s=ops.map(function(o){ return (cod==o[0]?X:O)+" "+o[1]; }).join("  ");
  if(comOutro) s += "  "+(cod=="outro"?X+" outro: "+(outro||L(8)):O+" outro: "+L(8));
  return s;
}
function qualif(p){ var a=[v(p+"_nac"),v(p+"_civil"),v(p+"_prof")].filter(Boolean); return a.join(", "); }
function rg(p){ var r=v(p+"_rg"), o=v(p+"_org"); return r ? r+(o?" "+o:"") : ""; }
function cepcid(p){ var a=[v(p+"_cep"),v(p+"_cid")].filter(Boolean); return a.join(" / "); }

function calc(){
  var i=v("pacote"); if(i===""){ return null; }
  var pk=PACOTES[+i], forma=v("forma"), total=num(v("vtotal"))||pk[3], n=forma=="vista"?1:+v("nparc"), mi=+v("mes_ini");
  var parc=Math.round(total/n*100)/100, mf=mi+n-1;
  return {pk:pk, idx:+i, forma:forma, total:total, n:n, parc:parc, mi:mi, mf:mf, dif:Math.round((total-parc*n)*100)/100};
}
function resumo(){
  var c=calc(), el=q("#resumo");
  document.querySelectorAll(".pv").forEach(function(e){ e.style.display = v("forma")=="vista"?"":"none"; });
  document.querySelectorAll(".pp").forEach(function(e){ e.style.display = v("forma")=="vista"?"none":""; });
  document.querySelectorAll(".rl").forEach(function(e){ e.style.display = q("#rl_mesmo").checked?"none":""; });
  var sd=q("#s_saudavel").checked; document.querySelectorAll("input.sau").forEach(function(e){ e.disabled=sd; e.placeholder=sd?(e.name=="s_medc"?"Nenhum":"Nenhuma"):""; });
  if(!c){ el.textContent="Selecione o pacote."; return; }
  var t="<b>Pequeno Aprendiz "+c.pk[0]+"</b>: total R$ "+brl(c.total)+" ("+extenso(c.total)+"). ";
  if(c.forma=="vista") t+="Pagamento à vista.";
  else { t+=c.n+"x de R$ "+brl(c.parc)+", vencendo no dia "+v("diavenc")+", de "+MESES[c.mi]+" a "+(MESES[c.mf]||"?")+" de 2027.";
    if(c.mf>11) t+=" <b style='color:#b00'>Atenção: as parcelas passam de dezembro. Escolha um mês inicial mais cedo.</b>";
    if(Math.abs(c.dif)>=0.01) t+=" <b style='color:#b00'>Atenção: o total não divide igualmente em "+c.n+" parcelas (diferença de R$ "+brl(c.dif)+"). Ajuste o valor total ou o nº de parcelas.</b>"; }
  var ass=v("dt_ass"), lim=ass?addDias(ass,5):"", prim = c.forma=="vista" ? v("dt_vista") : ("2027-"+String(c.mi+1).padStart(2,"0")+"-"+String(v("diavenc")).padStart(2,"0"));
  if(lim && prim && prim>lim) t+=" <b style='color:#b00'>Atenção: pelo item 2.4, a 1ª parcela precisa ser paga em até 5 dias da assinatura (até "+dmy(lim)+"), mas o 1º vencimento está em "+dmy(prim)+". Ajuste o vencimento ou a data da assinatura.</b>";
  el.innerHTML=t;
}

function valores(){
  var c=calc(), V={}, i;
  ["c1","c2"].forEach(function(p){ var P=p.toUpperCase();
    V[P+"_NOME"]=v(p+"_nome"); V[P+"_QUALIF"]=qualif(p); V[P+"_RG"]=rg(p); V[P+"_CPF"]=v(p+"_cpf");
    V[P+"_TEL"]=v(p+"_tel"); V[P+"_EMAIL"]=v(p+"_email"); V[P+"_END"]=v(p+"_end"); V[P+"_CEP"]=cepcid(p);
    V[P+"_VINC"]=vinc(v(p+"_vinc"), v(p+"_vinc_outro"), true);
    V["S_"+P+"_NOME"]=v(p+"_nome")||L(30); V["S_"+P+"_CPF"]=v(p+"_cpf")||L(23); });
  V.AL_NOME=v("al_nome"); V.AL_NOME_L=v("al_nome")||L(40); V.AL_NASC=dmy(v("al_nasc")); V.AL_ANO=v("al_ano"); V.AL_ESCOLA=v("al_escola");
  var tu=v("al_turno"); V.AL_TURNO=["manhã","tarde","integral"].map(function(t){return (tu==t?X:O)+" "+t;}).join("   ");
  for(i=1;i<=8;i++) V["PK"+i] = (c && c.idx==i-1) ? X : O;
  if(c){
    V.PACOTE="Pequeno Aprendiz "+c.pk[0]; V.VTOTAL=brl(c.total); V.VEXT=extenso(c.total);
    if(c.forma=="vista"){ V.FP_VISTA=X; V.FP_PARC=O; V.DT_VISTA=dmy(v("dt_vista"))||"____/____/2027"; V.NPARC=V.VPARC=V.DIAVENC=V.MES_INI=V.MES_FIM=NA; }
    else { V.FP_VISTA=O; V.FP_PARC=X; V.DT_VISTA=NA; V.NPARC=String(c.n); V.VPARC=brl(c.parc); V.DIAVENC=v("diavenc"); V.MES_INI=MESES[c.mi]; V.MES_FIM=MESES[Math.min(c.mf,11)]; }
  } else { V.PACOTE=L(22); V.VTOTAL=L(14); V.VEXT=L(40); V.FP_VISTA=O; V.FP_PARC=O; V.DT_VISTA="____/____/2027"; V.NPARC=L(6); V.VPARC=L(14); V.DIAVENC=L(6); V.MES_INI=L(14); V.MES_FIM=L(14); }
  var d=v("dt_ass");
  if(d){ var p=d.split("-"); V.DIA=String(+p[2]); V.MES=MESES[+p[1]-1]; V.ANO=p[0]; } else { V.DIA=L(6); V.MES=L(20); V.ANO=L(8); }
  var mesmo=q("#rl_mesmo").checked;
  var rn=mesmo?v("c1_nome"):v("rl_nome"), rc=mesmo?v("c1_cpf"):v("rl_cpf"), rvin=mesmo?v("c1_vinc"):v("rl_vinc");
  V.RL_NOME=rn||L(40); V.RL_CPF=rc||L(20); V.RL_VINC=vinc(rvin,"",false); V.S_RL_NOME=rn||L(40); V.S_RL_CPF=rc||L(20);
  var im=v("img"); V.IMG_SIM=im=="sim"?X:O; V.IMG_NAO=im=="nao"?X:O;
  var sd=v("saida"); V.SD_SIM=sd=="sim"?X:O; V.SD_NAO=sd=="nao"?X:O;
  ["alerg","restr","medc","cond","plano","emerg1","emerg2"].forEach(function(k){ V["S_"+k.toUpperCase()]=v("s_"+k); });
  if(q("#s_saudavel").checked){ var NEG={ALERG:"Nenhuma",RESTR:"Nenhuma",MEDC:"Nenhum",COND:"Nenhuma"}; for(var kk in NEG) V["S_"+kk]=NEG[kk]; }
  ["m1","m2"].forEach(function(m){ ["nome","dose","hora","per"].forEach(function(k){ V[m.toUpperCase()+"_"+k.toUpperCase()]=v(m+"_"+k); }); });
  ["au1","au2","au3"].forEach(function(a){ ["nome","doc","vinc","tel"].forEach(function(k){ V[a.toUpperCase()+"_"+k.toUpperCase()]=v(a+"_"+k); }); });
  V.T1_NOME=v("t1_nome")||L(30); V.T1_CPF=v("t1_cpf")||L(23); V.T2_NOME=v("t2_nome")||L(30); V.T2_CPF=v("t2_cpf")||L(23);
  return V;
}
function fill(tpl, V, esc){ return tpl.replace(/\[\[([A-Z0-9_]+)\]\]/g, function(m,k){ return esc(V[k]==null?"":V[k]); }); }
function xmlEsc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function nomeArq(){ var n=v("al_nome")||"aluno"; return "Contrato_2027_"+n.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9]+/g,"_").replace(/^_|_$/g,""); }

// ===================== utilidades =====================
function hojeISO(){ return new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10); }
function addDias(iso,n){ if(!iso) return ""; var d=new Date(String(iso).slice(0,10)+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function htmlEsc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function dig(s){ return String(s||"").replace(/\D/g,""); }
function msg(t){ toast(t); }
function wa(tel, texto){ var d=dig(tel); if(d && d.length<=11) d="55"+d; window.open("https://wa.me/"+d+"?text="+encodeURIComponent(texto),"_blank"); }
function slug(s){ return String(s||"aluno").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9]+/g,"_").replace(/^_|_$/g,""); }
function baixar(nome, conteudo, tipo){ var b=conteudo instanceof Blob?conteudo:new Blob([conteudo],{type:tipo}), a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); }
function linkAssinatura(c){ return appUrl()+"/assinar?t="+c.token; }
function erro(e){ toast(e && e.message ? e.message : String(e), 7000); }

function checar(){
  var c=calc(), falta=[];
  if(!v("c1_nome")) falta.push("nome do Contratante 1"); if(!v("al_nome")) falta.push("nome do aluno"); if(!c) falta.push("pacote");
  if(c && c.forma!="vista" && c.mf>11) { toast("As parcelas passam de dezembro: ajuste o mês da 1ª parcela."); return false; }
  if(c && c.forma!="vista" && Math.abs(c.dif)>=0.01) { toast("O valor total não divide igualmente nas parcelas: ajuste o total ou o nº de parcelas."); return false; }
  if(falta.length) toast("Atenção, campos em branco: "+falta.join(", ")+".");
  return true;
}

// máscaras e eventos do formulário
function mask(e){ var t=e.target.getAttribute("data-mask"); if(!t) return; var d=e.target.value.replace(/\D/g,"");
  if(t=="cpf"){ d=d.slice(0,11); e.target.value=d.replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d{1,2})$/,"$1-$2"); }
  if(t=="tel"){ d=d.slice(0,11); e.target.value=d.length>10? d.replace(/(\d{2})(\d{5})(\d{0,4})/,"($1) $2-$3") : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/,function(m,a,b,c){return "("+a+") "+b+(c?"-"+c:"");}); if(!d) e.target.value=""; }
  if(t=="cep"){ d=d.slice(0,8); e.target.value=d.replace(/(\d{5})(\d)/,"$1-$2"); } }
document.addEventListener("input", mask);
f.addEventListener("input", function(){ resumo(); });
f.addEventListener("change", function(e){
  if(e.target.id=="pacote"){ var c=PACOTES[+e.target.value]; if(c) q("#vtotal").value=brl(c[3]); }
  resumo(); });

function formDados(){ var o={}; [].forEach.call(f.elements,function(e){ if(e.type=="checkbox"){ if(e.id) o["#"+e.id]=e.checked; } else if(e.name) o[e.name]=e.value; }); return o; }
function carregarForm(o){ f.reset(); q("#rl_mesmo").checked=true; q("#nparc").value=12; q("#diavenc").value=10; [].forEach.call(f.elements,function(e){ if(e.type=="checkbox"){ if(("#"+e.id) in o) e.checked=o["#"+e.id]; } else if(e.name && (e.name in o)) e.value=o[e.name]; }); resumo(); }

// ===================== estado =====================
var DB={contratos:[],ass:[],parcelas:[]}, EDIT=null, VIEW="painel", CFG={};

async function recarregar(){
  var r1=await sb.from("contratos").select("id,codigo,status,aluno,responsavel,responsavel_cpf,responsavel_email,responsavel_tel,responsavel2,pacote,valor_total,forma,n_parcelas,valor_parcela,dia_venc,mes_ini,data_contrato,dados,token,token_expira,documento_hash,hash_final,assinado_em,chk_testemunhas,chk_anexos,chk_via,obs,asaas_ref,created_at,updated_at").order("created_at",{ascending:false});
  if(r1.error) throw r1.error;
  var r2=await sb.from("assinaturas").select("contrato_id,papel,nome,assinado_em");
  var r3=await sb.from("parcelas").select("*").order("vencimento");
  DB.contratos=r1.data||[]; DB.ass=r2.data||[]; DB.parcelas=r3.data||[];
  render();
}
function contrato(id){ return DB.contratos.filter(function(c){return c.id==id;})[0]; }
function assDe(id){ return DB.ass.filter(function(a){return a.contrato_id==id;}); }
function parcDe(id){ return DB.parcelas.filter(function(p){return p.contrato_id==id && p.status!="cancelado";}).sort(function(a,b){return a.numero-b.numero;}); }
function papeis(c){ var p=["contratante1"]; if(String((c.dados||{}).c2_nome||"").trim()) p.push("contratante2"); p.push("contratada"); return p; }
function primeiraPaga(c){ var p=parcDe(c.id)[0]; return !!(p && p.status=="pago"); }
function limitePagto(c){ var base=c.assinado_em?String(c.assinado_em).slice(0,10):(c.data_contrato||String(c.created_at).slice(0,10)); return addDias(base,5); }

function situacao(c){
  if(c.status=="cancelado") return ["cz","Cancelado"];
  if(c.status=="rascunho") return ["cz","Rascunho"];
  if(c.status=="enviado") return ["ass","Aguardando assinatura"];
  if(primeiraPaga(c)) return ["ok","Assinado e válido"];
  if(hojeISO()>limitePagto(c)) return ["venc","Assinado, 1ª parcela vencida"];
  return ["pg","Assinado, aguardando 1ª parcela"];
}

// ===================== navegação =====================
function mostrar(v){
  VIEW=v;
  ["login","painel","contratos","novo","pagamentos","config"].forEach(function(x){ q("#v-"+x).style.display = x==v?"block":"none"; });
  document.querySelectorAll("#nav button[data-view]").forEach(function(b){ b.classList.toggle("on", b.dataset.view==v); });
  q("#bar").style.display = v=="novo"?"flex":"none";
  if(v=="config") carregarConfig();
  render(); window.scrollTo(0,0);
}
document.querySelectorAll("#nav button[data-view]").forEach(function(b){ b.onclick=function(){ if(b.dataset.view=="novo" && !EDIT) novoContrato(); mostrar(b.dataset.view); }; });
document.addEventListener("click",function(e){ var b=e.target.closest("[data-ir]"); if(b){ if(b.dataset.ir=="novo") novoContrato(); mostrar(b.dataset.ir); } });

function render(){
  if(VIEW=="painel") renderPainel();
  if(VIEW=="contratos") renderContratos();
  if(VIEW=="pagamentos") renderPagamentos();
  if(VIEW=="novo") renderAvisoEdicao();
}

// ===================== login =====================
async function iniciar(){
  try{
    var s=await sb.auth.getSession();
    if(s.data.session){ try{ var me=await api("me"); return entrar(me); }catch(e){ await sb.auth.signOut(); } }
    var st=await api("status");
    q("#box-primeiro").style.display = st.temAdmin?"none":"block";
    q("#box-login").style.display = st.temAdmin?"block":"none";
    mostrar("login");
  }catch(e){ erro(e); mostrar("login"); }
}
async function entrar(me){
  q("#quem").textContent="Conectado: "+(me.nome||me.email);
  q("#nav").style.display="flex";
  try{ CFG=await api("cfg_get"); window.APP_URL=CFG.app_url||location.origin; }catch(e){}
  await recarregar(); mostrar("painel");
}
q("#f-login").onsubmit=async function(e){ e.preventDefault();
  var r=await sb.auth.signInWithPassword({email:q("#l-email").value.trim(), password:q("#l-senha").value});
  if(r.error) return toast("E-mail ou senha incorretos.");
  try{ entrar(await api("me")); }catch(er){ erro(er); await sb.auth.signOut(); } };
q("#f-primeiro").onsubmit=async function(e){ e.preventDefault();
  try{ await api("bootstrap",{nome:q("#p-nome").value.trim(), email:q("#p-email").value.trim(), senha:q("#p-senha").value});
    var r=await sb.auth.signInWithPassword({email:q("#p-email").value.trim(), password:q("#p-senha").value}); if(r.error) throw r.error;
    entrar(await api("me")); }catch(er){ erro(er); } };
q("#sair").onclick=async function(){ await sb.auth.signOut(); location.reload(); };

// ===================== painel =====================
function card(n,t,cls){ return "<div class='card "+(cls||"")+"'><b>"+n+"</b><span>"+t+"</span></div>"; }
function liVazio(t){ return "<li class='vazio' style='display:block'>"+t+"</li>"; }
function renderPainel(){
  var hoje=hojeISO(), at=DB.contratos.filter(function(c){return c.status!="cancelado";});
  var env=at.filter(function(c){return c.status=="enviado";}), ass=at.filter(function(c){return c.status=="assinado";});
  var val=ass.filter(primeiraPaga);
  var ativos=DB.contratos.filter(function(c){return c.status=="assinado"||c.status=="enviado";}).map(function(c){return c.id;});
  var parc=DB.parcelas.filter(function(p){return p.status!="cancelado" && ativos.indexOf(p.contrato_id)>=0;});
  var rec=parc.filter(function(p){return p.status=="pago";}).reduce(function(s,p){return s+Number(p.valor);},0);
  var atr=parc.filter(function(p){return p.status=="pendente" && p.vencimento<hoje;});
  var vatr=atr.reduce(function(s,p){return s+Number(p.valor);},0);
  var contratado=ass.reduce(function(s,c){return s+Number(c.valor_total||0);},0);
  var mes=hoje.slice(0,7), recMes=parc.filter(function(p){return p.status=="pago" && String(p.pago_em||"").slice(0,7)==mes;}).reduce(function(s,p){return s+Number(p.valor);},0);
  q("#cards").innerHTML=card(at.filter(function(c){return c.status!="rascunho";}).length,"contratos enviados ou assinados")+card(env.length,"aguardando assinatura")+
    card(ass.length,"assinados")+card(val.length,"válidos (1ª parcela paga)","ok")+card("R$ "+brl(contratado),"valor contratado (assinados)")+
    card("R$ "+brl(rec),"recebido no total","ok")+card("R$ "+brl(recMes),"recebido neste mês")+card("R$ "+brl(vatr),atr.length+" parcela(s) em atraso",atr.length?"alerta":"");
  q("#l-atraso").innerHTML = atr.slice(0,15).map(liParcela).join("") || liVazio("Nenhuma parcela em atraso.");
  var ate=addDias(hoje,7); q("#l-vencer").innerHTML = parc.filter(function(p){return p.status=="pendente" && p.vencimento>=hoje && p.vencimento<=ate;}).map(liParcela).join("") || liVazio("Nada vence nos próximos 7 dias.");
  q("#l-assinar").innerHTML = env.map(function(c){ var falt=papeis(c).filter(function(p){return !assDe(c.id).some(function(a){return a.papel==p;});}).map(function(p){return PAPEL[p];});
    return "<li><span><b>"+esc(c.aluno)+"</b><span class='mini'>Falta: "+esc(falt.join(", "))+"</span></span><button class='b3 sm' data-det='"+c.id+"'>Abrir</button></li>"; }).join("") || liVazio("Nenhum contrato aguardando assinatura.");
  q("#l-prazo").innerHTML = ass.filter(function(c){return !primeiraPaga(c);}).map(function(c){ var lim=limitePagto(c), v2=hoje>lim;
    return "<li><span><b>"+esc(c.aluno)+"</b><span class='mini'>"+esc(c.responsavel||"")+" · prazo "+dmy(lim)+(v2?" (vencido)":"")+"</span></span><button class='b3 sm' data-det='"+c.id+"'>Abrir</button></li>"; }).join("") || liVazio("Tudo em dia.");
}
function liParcela(p){ var c=contrato(p.contrato_id)||{};
  return "<li><span><b>"+esc(c.aluno||"")+"</b><span class='mini'>"+esc(c.responsavel||"")+" · parcela "+p.numero+" · vence "+dmy(p.vencimento)+" · R$ "+brl(p.valor)+"</span></span>"+
    "<span><button class='b2 sm' data-lembrete='"+p.id+"'>WhatsApp</button> <button class='b3 sm' data-det='"+p.contrato_id+"'>Abrir</button></span></li>"; }

// ===================== contratos =====================
function renderContratos(){
  var termo=(q("#busca").value||"").toLowerCase(), fil=q("#filtro").value;
  var lista=DB.contratos.filter(function(c){
    if(fil ? c.status!=fil : c.status=="cancelado") return false;
    return !termo || ((c.aluno||"")+" "+(c.responsavel||"")).toLowerCase().indexOf(termo)>=0; });
  if(!lista.length){ q("#t-contratos").innerHTML="<tr><td colspan='9' class='vazio'>"+(DB.contratos.length?"Nenhum contrato com esse filtro.":"Nenhum contrato ainda. Clique em \"+ Novo contrato\".")+"</td></tr>"; return; }
  q("#t-contratos").innerHTML=lista.map(function(c){
    var s=situacao(c), a=assDe(c.id), p1=parcDe(c.id)[0];
    var sig=papeis(c).map(function(p){ var ok=a.some(function(x){return x.papel==p;}); return "<span title='"+PAPEL[p]+"' style='color:"+(ok?"#1e6b3d":"#aaa")+"'>"+(ok?"&#10004;":"&#9675;")+" "+(p=="contratada"?"Contratada":PAPEL[p].replace("Contratante ","C"))+"</span>"; }).join("<br>");
    var pg= !p1 ? "<span class='mini'>sem cobrança</span>" : (p1.status=="pago" ? "<span class='ok-txt'>Paga</span><span class='mini'>"+dmy(p1.pago_em)+"</span>" : "Vence "+dmy(p1.vencimento)+"<span class='mini'>R$ "+brl(p1.valor)+"</span>");
    return "<tr data-id='"+c.id+"'><td><b>"+esc(c.aluno||"(sem nome)")+"</b><span class='mini'>"+esc(c.responsavel||"")+(c.responsavel_tel?" · "+esc(c.responsavel_tel):"")+"</span></td>"+
      "<td>"+esc((c.pacote||"").replace("Pequeno Aprendiz ",""))+"<span class='mini'>"+(c.valor_total?"R$ "+brl(c.valor_total):"")+(c.forma=="parc"?" · "+c.n_parcelas+"x":c.forma=="vista"?" · à vista":"")+"</span></td>"+
      "<td><span class='st "+s[0]+"'>"+s[1]+"</span><span class='mini'>nº "+esc(c.codigo)+"</span></td><td style='font-size:12px'>"+sig+"</td><td>"+pg+"</td>"+
      "<td class='c'><input type='checkbox' data-chk='chk_anexos'"+(c.chk_anexos?" checked":"")+"></td><td class='c'><input type='checkbox' data-chk='chk_via'"+(c.chk_via?" checked":"")+"></td>"+
      "<td><input class='obs' data-chk='obs' value='"+esc(c.obs||"")+"' placeholder='anotação'></td><td><button class='b1 sm' data-det='"+c.id+"'>Abrir</button></td></tr>"; }).join("");
}
q("#busca").oninput=renderContratos; q("#filtro").onchange=renderContratos;
q("#t-contratos").addEventListener("change", async function(e){
  var k=e.target.dataset.chk, tr=e.target.closest("tr"); if(!k||!tr) return;
  var val = e.target.type=="checkbox"? e.target.checked : e.target.value, o={}; o[k]=val;
  var r=await sb.from("contratos").update(o).eq("id",tr.dataset.id); if(r.error) return erro(r.error);
  var c=contrato(tr.dataset.id); if(c) c[k]=val; });

// ===================== novo / editar =====================
function novoContrato(){ EDIT=null; carregarForm({}); q("#dt_ass").value=hojeISO(); f.elements["c1_cep"].value="56670-000"; f.elements["c1_cid"].value="Betânia/PE"; f.elements["c1_nac"].value="brasileira"; resumo(); }
function editar(id){ var c=contrato(id); EDIT=c; carregarForm(c.dados||{}); mostrar("novo"); }
function renderAvisoEdicao(){ var a=q("#aviso-edicao");
  if(!EDIT){ a.style.display="none"; ["bs","be"].forEach(function(i){ q("#"+i).disabled=false; }); return; }
  var bloqueado=EDIT.status!="rascunho";
  a.style.display="block"; a.innerHTML = bloqueado ? "<b>Contrato nº "+esc(EDIT.codigo)+" ("+situacao(EDIT)[1]+")</b>: depois de enviado, o texto fica travado. Para alterar, abra o contrato e use \"Voltar para rascunho\" (só antes de todas as assinaturas)."
    : "Editando o rascunho nº <b>"+esc(EDIT.codigo)+"</b>.";
  ["bs","be"].forEach(function(i){ q("#"+i).disabled=bloqueado; });
}
async function salvarContrato(){
  if(!checar()) return null;
  var c=calc(), V=valores(), doc=fill(MODELO.body, V, htmlEsc);
  var rec={aluno:v("al_nome"), responsavel:v("c1_nome"), responsavel_cpf:v("c1_cpf"), responsavel_email:v("c1_email"), responsavel_tel:v("c1_tel"),
    responsavel2:v("c2_nome")||null, responsavel2_cpf:v("c2_cpf")||null, responsavel2_email:v("c2_email")||null,
    pacote:c?"Pequeno Aprendiz "+c.pk[0]:null, valor_total:c?c.total:null, forma:c?c.forma:null, n_parcelas:c?c.n:null, valor_parcela:c?c.parc:null,
    dia_venc:+v("diavenc")||null, mes_ini:+v("mes_ini"), data_contrato:v("dt_ass")||null, dados:formDados(), documento:doc};
  var r = EDIT ? await sb.from("contratos").update(rec).eq("id",EDIT.id).select().single() : await sb.from("contratos").insert(rec).select().single();
  if(r.error){ erro(r.error); return null; }
  EDIT=r.data; await recarregar(); renderAvisoEdicao(); return r.data;
}
q("#bs").onclick=async function(){ var c=await salvarContrato(); if(c) toast("Rascunho salvo (nº "+c.codigo+")."); };
q("#be").onclick=async function(){
  if(!v("c1_cpf")) return toast("Informe o CPF do Contratante 1: ele é usado para confirmar a assinatura.");
  var c=await salvarContrato(); if(!c) return;
  try{ await api("enviar",{id:c.id}); await recarregar(); EDIT=contrato(c.id); abrirDetalhe(c.id); toast("Contrato pronto para assinatura. Envie o link ao responsável."); }catch(e){ erro(e); } };
q("#bw").onclick=function(){ if(checar()) gerarWord(); };
q("#bp").onclick=function(){ if(!checar()) return; imprimir(documentoHTML(fill(MODELO.body, valores(), htmlEsc),{titulo:nomeArq()}), nomeArq()); toast("Na janela de impressão, escolha \"Salvar como PDF\"."); };
q("#bn-limpar").onclick=function(){ if(confirm("Limpar o formulário e começar um contrato novo?")){ novoContrato(); renderAvisoEdicao(); } };

function gerarWord(){
  var V=valores();
  JSZip.loadAsync(DOCX_B64,{base64:true,createFolders:false}).then(function(z){
    return z.file("word/document.xml").async("string").then(function(x){
      z.file("word/document.xml", fill(x,V,xmlEsc), {createFolders:false});
      return z.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}); });
  }).then(function(b){ baixar(nomeArq()+".docx", b); toast("Arquivo Word gerado."); }).catch(erro);
}

// ===================== detalhe do contrato =====================
function abrirModal(html){ q("#modal-box").innerHTML=html; q("#modal").classList.add("on"); }
function fecharModal(){ q("#modal").classList.remove("on"); }
q("#modal").addEventListener("click",function(e){ if(e.target.id=="modal") fecharModal(); });
document.addEventListener("click",function(e){ var b=e.target.closest("[data-det]"); if(b) abrirDetalhe(b.dataset.det);
  var l=e.target.closest("[data-lembrete]"); if(l) lembrete(l.dataset.lembrete); });

async function abrirDetalhe(id){
  var c=contrato(id); if(!c) return;
  var s=situacao(c), a=assDe(id), ps=parcDe(id), d=c.dados||{};
  var ev=(await sb.from("eventos").select("tipo,detalhe,ip,created_at").eq("contrato_id",id).order("created_at",{ascending:false}).limit(30)).data||[];
  var acoes=[];
  if(c.status=="rascunho") acoes.push("<button class='b1 sm' data-a='editar'>Editar</button>","<button class='b2 sm' data-a='enviar'>Enviar para assinatura</button>");
  if(c.status!="rascunho") acoes.push("<button class='b3 sm' data-a='verdados'>Ver dados</button>");
  if(c.status=="enviado") acoes.push("<button class='b2 sm' data-a='wa'>Enviar link pelo WhatsApp</button>","<button class='b3 sm' data-a='copiar'>Copiar link</button>","<button class='b3 sm' data-a='codigo'>Código do responsável</button>");
  if(c.status=="enviado" && !a.some(function(x){return x.papel=="contratada";})) acoes.push("<button class='b1 sm' data-a='contratada'>Assinar como contratada</button>");
  acoes.push("<button class='b3 sm' data-a='word'>Word</button>", c.status=="rascunho"?"<button class='b3 sm' data-a='pdf'>PDF</button>":"<button class='b3 sm' data-a='pdfass'>PDF "+(c.status=="assinado"?"assinado":"com assinaturas até agora")+"</button>");
  if(c.status=="enviado") acoes.push("<button class='b3 sm' data-a='rascunho'>Voltar para rascunho</button>");
  if(c.status!="cancelado") acoes.push("<button class='b4 sm' data-a='cancelar'>Cancelar contrato</button>");
  if(c.status=="rascunho") acoes.push("<button class='b4 sm' data-a='excluir'>Excluir</button>");
  var sig=papeis(c).map(function(p){ var x=a.filter(function(y){return y.papel==p;})[0]; var nome= p=="contratante1"?d.c1_nome:p=="contratante2"?d.c2_nome:(CFG.contratada_nome||"Contratada");
    return "<li><span><b>"+PAPEL[p]+"</b> · "+esc(nome||"")+"</span>"+(x?"<span class='ok-txt'>Assinou em "+esc(dataHora(x.assinado_em))+"</span>":"<span class='mini'>pendente</span>")+"</li>"; }).join("");
  var cob = ps.length ? "<table class='ctl'><tr><th>Nº</th><th>Vencimento</th><th>Valor</th><th>Situação</th><th></th></tr>"+ps.map(function(p){
      var atr=p.status=="pendente" && p.vencimento<hojeISO();
      return "<tr><td>"+p.numero+"</td><td>"+dmy(p.vencimento)+"</td><td>R$ "+brl(p.valor)+"</td><td>"+(p.status=="pago"?"<span class='ok-txt'>Pago "+dmy(p.pago_em)+"</span>":atr?"<span class='erro-txt'>Em atraso</span>":"Pendente")+(p.asaas_payment_id?"<span class='mini'>Asaas</span>":"<span class='mini'>manual</span>")+"</td>"+
        "<td>"+(p.link_pagamento?"<a href='"+esc(p.link_pagamento)+"' target='_blank'>boleto/PIX</a> ":"")+(p.status!="pago"?"<button class='b2 sm' data-pago='"+p.id+"'>Marcar pago</button> <button class='b3 sm' data-lembrete='"+p.id+"'>WhatsApp</button>":"<button class='b3 sm' data-despagar='"+p.id+"'>Desfazer</button>")+"</td></tr>"; }).join("")+"</table>"
    : "<p class='sub'>Nenhuma cobrança gerada.</p>";
  var cobAcoes = c.status=="rascunho"||c.status=="cancelado" ? "" : (ps.some(function(p){return p.asaas_payment_id;}) ? "<button class='b3 sm' data-a='sync'>Atualizar do Asaas</button>" :
      "<button class='b1 sm' data-a='asaas'>Gerar cobranças no Asaas</button> "+(ps.length?"":"<button class='b3 sm' data-a='manual'>Controle manual (gerar parcelas)</button>"));
  abrirModal("<div style='display:flex;justify-content:space-between;gap:10px;align-items:flex-start'><div><h3>"+esc(c.aluno||"(sem nome)")+"</h3><span class='st "+s[0]+"'>"+s[1]+"</span> <span class='mini' style='display:inline'>Contrato nº "+esc(c.codigo)+" · "+esc(c.pacote||"")+(c.valor_total?" · R$ "+brl(c.valor_total):"")+"</span></div><button class='b3 sm' data-a='fechar'>Fechar</button></div>"+
    "<div class='acoes' id='det-acoes'>"+acoes.join("")+"</div>"+
    (c.status=="enviado"?"<p class='sub'>Link de assinatura (válido até "+dmy(String(c.token_expira).slice(0,10))+"):</p><div class='code'>"+esc(linkAssinatura(c))+"</div>":"")+
    "<div id='det-extra'></div>"+
    "<h4>Assinaturas</h4><ul class='lista'>"+sig+"</ul>"+
    (c.status=="assinado"?"<p class='sub' style='margin-top:8px'>Verificação: <a href='"+esc(urlVerificar(c.codigo))+"' target='_blank'>"+esc(urlVerificar(c.codigo))+"</a></p><div class='code'>Hash do conjunto assinado: "+esc(c.hash_final)+"</div>":"")+
    "<h4>Cobrança</h4><div class='acoes'>"+cobAcoes+"</div>"+cob+
    "<details><summary>Histórico</summary><ul class='lista'>"+ev.map(function(e){ return "<li><span>"+esc(rotuloEvento(e))+"</span><span class='mini'>"+esc(dataHora(e.created_at))+(e.ip?" · IP "+esc(e.ip):"")+"</span></li>"; }).join("")+"</ul></details>");
  q("#modal-box").dataset.id=id;
}
function rotuloEvento(e){ var d=e.detalhe||{}, m={enviado:"Enviado para assinatura",assinatura:"Assinatura: "+(PAPEL[d.papel]||d.papel||"")+(d.nome?" ("+d.nome+")":""),
  contrato_assinado:"Contrato assinado por todas as partes",codigo_enviado:"Código enviado a "+(PAPEL[d.papel]||"")+" por "+(d.canal=="email"?"e-mail":"escola (painel)"),
  cpf_incorreto:"Tentativa com CPF incorreto ("+(PAPEL[d.papel]||"")+")",voltou_rascunho:"Voltou para rascunho",cobrancas_asaas:"Cobranças geradas no Asaas ("+(d.quantidade||"")+")",
  webhook_asaas:"Asaas: parcela "+(d.parcela||"")+" "+(d.status||""),erro_email:"Falha ao enviar e-mail"}; return m[e.tipo]||e.tipo; }

q("#modal-box").addEventListener("click", async function(e){
  var b=e.target.closest("button"); if(!b) return; var id=q("#modal-box").dataset.id, c=contrato(id);
  try{
    if(b.dataset.pago){ return marcarPago(b.dataset.pago); }
    if(b.dataset.despagar){ var r=await sb.from("parcelas").update({status:"pendente",pago_em:null,forma_pgto:null}).eq("id",b.dataset.despagar); if(r.error) throw r.error; await recarregar(); return abrirDetalhe(id); }
    var a=b.dataset.a; if(!a) return;
    if(a=="fechar") return fecharModal();
    if(a=="editar"){ fecharModal(); return editar(id); }
    if(a=="verdados"){ fecharModal(); EDIT=c; carregarForm(c.dados||{}); return mostrar("novo"); }
    if(a=="enviar"){ if(!confirm("Enviar para assinatura? Depois disso o texto fica travado.")) return; await api("enviar",{id:id}); await recarregar(); return abrirDetalhe(id); }
    if(a=="wa"||a=="copiar"){ var d=c.dados||{}, url=linkAssinatura(c);
      var texto="Olá, "+(d.c1_nome||"")+"! Segue o link para assinar o contrato do(a) aluno(a) "+(c.aluno||"")+" com o Espaço Pequeno Aprendiz: "+url+" . Para assinar, você vai confirmar seu CPF, receber um código e desenhar sua assinatura na tela.";
      if(a=="copiar"){ await navigator.clipboard.writeText(url); return toast("Link copiado."); }
      wa(d.c1_tel, texto); if(d.c2_nome && d.c2_tel && confirm("Enviar também para o Contratante 2 ("+d.c2_nome+")?")) wa(d.c2_tel, texto.replace(d.c1_nome||"", d.c2_nome)); return; }
    if(a=="codigo"){ var r2=await api("otp_admin",{id:id});
      q("#det-extra").innerHTML = r2.codigos.length ? "<div class='resumo'>"+r2.codigos.map(function(o){ return PAPEL[o.papel]+": <span class='big'>"+esc(o.codigo)+"</span> <span class='mini' style='display:inline'>("+(o.canal=="email"?"já enviado por e-mail":"informe ao responsável")+", vale até "+new Date(o.expira).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})+")</span>"; }).join("<br>")+"</div>"
        : "<div class='resumo'>Nenhum código ativo. O código é criado quando o responsável clica em \"Receber código\" na página de assinatura.</div>"; return; }
    if(a=="contratada") return assinarContratada(id);
    if(a=="word"){ carregarForm(c.dados||{}); return gerarWord(); }
    if(a=="pdf"){ carregarForm(c.dados||{}); return imprimir(documentoHTML(fill(MODELO.body, valores(), htmlEsc),{titulo:"Contrato_"+slug(c.aluno)}), "Contrato_"+slug(c.aluno)); }
    if(a=="pdfass") return pdfAssinado(id);
    if(a=="rascunho"){ if(!confirm("Voltar para rascunho? As assinaturas já feitas neste contrato serão apagadas e o link deixará de funcionar.")) return; await api("voltar_rascunho",{id:id}); await recarregar(); return abrirDetalhe(id); }
    if(a=="cancelar"){ if(!confirm("Cancelar este contrato? O link de assinatura deixa de funcionar.")) return; var r3=await sb.from("contratos").update({status:"cancelado"}).eq("id",id); if(r3.error) throw r3.error; await recarregar(); return abrirDetalhe(id); }
    if(a=="excluir"){ if(!confirm("Excluir este rascunho?")) return; var r4=await sb.from("contratos").delete().eq("id",id); if(r4.error) throw r4.error; fecharModal(); if(EDIT&&EDIT.id==id) EDIT=null; return recarregar(); }
    if(a=="asaas"){ b.disabled=true; var r5=await api("asaas_gerar",{id:id}); toast(r5.quantidade+" cobrança(s) criada(s) no Asaas."); await recarregar(); return abrirDetalhe(id); }
    if(a=="sync"){ b.disabled=true; await api("asaas_sync",{id:id}); await recarregar(); toast("Pagamentos atualizados."); return abrirDetalhe(id); }
    if(a=="manual") return gerarParcelasManual(id);
  }catch(er){ b.disabled=false; erro(er); }
});

async function gerarParcelasManual(id){
  var c=contrato(id), d=c.dados||{}, rows=[], pad=function(n){return String(n).padStart(2,"0");};
  if(c.forma=="vista") rows.push({contrato_id:id,numero:1,vencimento:d.dt_vista||hojeISO(),valor:c.valor_total});
  else for(var i=0;i<c.n_parcelas;i++) rows.push({contrato_id:id,numero:i+1,vencimento:"2027-"+pad(c.mes_ini+i+1)+"-"+pad(c.dia_venc||10),valor:c.valor_parcela});
  var r=await sb.from("parcelas").insert(rows); if(r.error) return erro(r.error);
  await recarregar(); abrirDetalhe(id); toast(rows.length+" parcela(s) criada(s) para controle manual.");
}
async function marcarPago(pid){
  var p=DB.parcelas.filter(function(x){return x.id==pid;})[0];
  var dt=prompt("Data do pagamento da parcela "+p.numero+" (dd/mm/aaaa):", dmy(hojeISO())); if(!dt) return;
  var m=dt.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if(!m) return toast("Use o formato dd/mm/aaaa.");
  var forma=prompt("Forma de pagamento (PIX, dinheiro, cartão, boleto):","PIX")||"";
  var r=await sb.from("parcelas").update({status:"pago",pago_em:m[3]+"-"+m[2]+"-"+m[1],forma_pgto:forma}).eq("id",pid); if(r.error) return erro(r.error);
  await recarregar(); if(q("#modal").classList.contains("on")) abrirDetalhe(p.contrato_id); toast("Parcela marcada como paga.");
}
function lembrete(pid){
  var p=DB.parcelas.filter(function(x){return x.id==pid;})[0], c=contrato(p.contrato_id)||{}, d=c.dados||{};
  var atr=p.vencimento<hojeISO();
  var t="Olá, "+(d.c1_nome||"")+"! Passando para lembrar da parcela "+p.numero+" do pacote do(a) "+(c.aluno||"")+", no valor de R$ "+brl(p.valor)+", "+(atr?"que venceu em ":"com vencimento em ")+dmy(p.vencimento)+"."+(p.link_pagamento?" Link para pagamento: "+p.link_pagamento:"")+" Qualquer dúvida, estamos à disposição. Espaço Pequeno Aprendiz";
  wa(d.c1_tel||c.responsavel_tel, t);
}

function assinarContratada(id){
  var box=q("#det-extra");
  box.innerHTML="<div class='resumo'><b>Assinatura da contratada</b><p class='sub'>Desenhe a assinatura de "+esc(CFG.contratada_nome||"Sara Raquel de Lima Rozendo")+" abaixo.</p><canvas class='pad' id='pad-ct'></canvas><div class='acoes'><button class='b3 sm' id='pad-limpar'>Limpar</button><button class='b1 sm' id='pad-ok'>Confirmar assinatura</button></div></div>";
  var pad=assinaturaPad(q("#pad-ct"));
  q("#pad-limpar").onclick=function(e){ e.stopPropagation(); pad.limpar(); };
  q("#pad-ok").onclick=async function(e){ e.stopPropagation(); if(pad.vazio()) return toast("Desenhe a assinatura.");
    try{ this.disabled=true; var r=await api("assinar_contratada",{id:id, imagem:pad.png()}); await recarregar(); abrirDetalhe(id); toast(r.status=="assinado"?"Contrato assinado por todas as partes.":"Assinatura registrada. Falta: "+r.faltam.map(function(p){return PAPEL[p];}).join(", ")); }catch(er){ this.disabled=false; erro(er); } };
}
async function pdfAssinado(id){
  var r=await sb.from("contratos").select("codigo,status,aluno,documento,documento_hash,hash_final,assinado_em").eq("id",id).single(); if(r.error) return erro(r.error);
  var a=(await sb.from("assinaturas").select("*").eq("contrato_id",id)).data||[];
  var t="Contrato_"+slug(r.data.aluno)+(r.data.status=="assinado"?"_assinado":"");
  imprimir(documentoHTML(r.data.documento,{titulo:t,codigo:r.data.codigo,manifesto:manifestoHTML(r.data,a)}), t);
  toast("Na janela de impressão, escolha \"Salvar como PDF\".");
}

// ===================== pagamentos =====================
(function(){ var s=q("#pg-mes"); MESES.forEach(function(m,i){ var o=document.createElement("option"); o.value="2027-"+String(i+1).padStart(2,"0"); o.textContent=m+"/2027"; s.appendChild(o); }); })();
function renderPagamentos(){
  var hoje=hojeISO(), ate=addDias(hoje,7), fil=q("#pg-filtro").value, mes=q("#pg-mes").value, termo=(q("#pg-busca").value||"").toLowerCase();
  var ativos={}; DB.contratos.forEach(function(c){ if(c.status!="cancelado") ativos[c.id]=c; });
  var todas=DB.parcelas.filter(function(p){return p.status!="cancelado" && ativos[p.contrato_id];});
  var pend=todas.filter(function(p){return p.status=="pendente";}), atr=pend.filter(function(p){return p.vencimento<hoje;});
  var soma=function(l){return l.reduce(function(s,p){return s+Number(p.valor);},0);};
  var mesAtual=hoje.slice(0,7);
  q("#cards-pg").innerHTML=card("R$ "+brl(soma(todas.filter(function(p){return p.status=="pago";}))),"recebido","ok")+card("R$ "+brl(soma(pend)),"a receber")+
    card("R$ "+brl(soma(atr)),atr.length+" parcela(s) em atraso",atr.length?"alerta":"")+card("R$ "+brl(soma(pend.filter(function(p){return p.vencimento.slice(0,7)==mesAtual;}))),"a receber neste mês");
  var l=todas.filter(function(p){
    if(fil=="atraso" && !(p.status=="pendente" && p.vencimento<hoje)) return false;
    if(fil=="7d" && !(p.status=="pendente" && p.vencimento>=hoje && p.vencimento<=ate)) return false;
    if(fil=="pendente" && p.status!="pendente") return false; if(fil=="pago" && p.status!="pago") return false;
    if(mes && p.vencimento.slice(0,7)!=mes) return false;
    var c=ativos[p.contrato_id]; return !termo || ((c.aluno||"")+" "+(c.responsavel||"")).toLowerCase().indexOf(termo)>=0; });
  q("#t-parcelas").innerHTML = l.length ? l.map(function(p){ var c=ativos[p.contrato_id], at=p.status=="pendente" && p.vencimento<hoje;
    return "<tr><td>"+dmy(p.vencimento)+"</td><td><b>"+esc(c.aluno||"")+"</b><span class='mini'>"+esc(c.responsavel||"")+"</span></td><td>"+p.numero+"/"+(c.n_parcelas||1)+"</td><td>R$ "+brl(p.valor)+"</td>"+
      "<td>"+(p.status=="pago"?"<span class='ok-txt'>Pago</span>":at?"<span class='erro-txt'>Em atraso</span>":"Pendente")+"<span class='mini'>"+(p.asaas_payment_id?"Asaas":"manual")+"</span></td>"+
      "<td>"+(p.pago_em?dmy(p.pago_em)+"<span class='mini'>"+esc(p.forma_pgto||"")+"</span>":(p.link_pagamento?"<a href='"+esc(p.link_pagamento)+"' target='_blank'>boleto/PIX</a>":""))+"</td>"+
      "<td>"+(p.status!="pago"?"<button class='b2 sm' data-lembrete='"+p.id+"'>WhatsApp</button> <button class='b3 sm' data-pago2='"+p.id+"'>Marcar pago</button>":"")+" <button class='b3 sm' data-det='"+p.contrato_id+"'>Contrato</button></td></tr>"; }).join("")
    : "<tr><td colspan='7' class='vazio'>Nenhuma parcela neste filtro.</td></tr>";
}
["pg-filtro","pg-mes"].forEach(function(i){ q("#"+i).onchange=renderPagamentos; }); q("#pg-busca").oninput=renderPagamentos;
q("#t-parcelas").addEventListener("click",function(e){ var b=e.target.closest("[data-pago2]"); if(b) marcarPago(b.dataset.pago2); });
q("#pg-sync").onclick=async function(){ try{ this.disabled=true; var r=await api("asaas_sync",{}); await recarregar(); toast(r.atualizadas+" cobrança(s) conferida(s) no Asaas."); }catch(e){ erro(e); } this.disabled=false; };

// ===================== listas e planilha =====================
q("#b-lista").onclick=function(){
  var l=DB.contratos.filter(function(c){return c.status!="cancelado";}).sort(function(a,b){return (a.responsavel||"").localeCompare(b.responsavel||"","pt-BR");});
  var linhas=l.map(function(c,i){ return "<tr><td class='n'>"+(i+1)+"</td><td><b>"+esc(c.responsavel||"(sem nome)")+"</b><span>Aluno(a): "+esc(c.aluno||"")+"</span></td><td class='v'>"+(c.valor_total?"R$ "+brl(c.valor_total):"R$")+"</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>"; }).join("");
  for(var i=0;i<5;i++) linhas+="<tr><td class='n'>"+(l.length+i+1)+"</td><td></td><td class='v'>R$</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>";
  imprimir(listaHTML(linhas,"emitida em "+dmy(hojeISO())+" · "+l.length+" responsável(is)",22), "Lista_responsaveis"); };
q("#b-lista-branco").onclick=function(){ var linhas=""; for(var i=1;i<=45;i++) linhas+="<tr><td class='n'>"+i+"</td><td></td><td class='v'>R$</td><td class='ck'>[&nbsp;&nbsp;&nbsp;]</td></tr>";
  imprimir(listaHTML(linhas,"Data: ____/____/________",14.6), "Lista_responsaveis_em_branco"); };
function listaHTML(linhas, sub, h){
  var css="@page{size:A4;margin:9mm 12mm 9mm}body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#000;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
    ".top{display:flex;align-items:center;gap:10pt;margin-bottom:6pt}.top img{height:0.55in}h1{font-size:14pt;margin:0}.sub{font-size:9.5pt;color:#444;margin:2pt 0 0}"+
    "table{width:100%;border-collapse:collapse}thead{display:table-header-group}th{background:#EDE7F6;border:0.6pt solid #808080;padding:3pt 5pt;font-size:10.5pt}"+
    "td{border:0.6pt solid #808080;padding:0 5pt;height:"+h+"pt}tr{break-inside:avoid}td.n{width:24pt;text-align:center;font-size:10pt}td.v{width:105pt;color:#333}td.ck,th.ck{width:48pt;text-align:center;letter-spacing:1pt}td span{display:block;font-size:9pt;color:#444}";
  return "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'><title>Lista</title><style>"+css+"</style></head><body><div class='top'><img src='"+MODELO.logo+"'><div><h1>Lista de responsáveis · Contratos 2027</h1><p class='sub'>Espaço Pequeno Aprendiz · "+esc(sub)+"</p></div></div>"+
    "<table><thead><tr><th>Nº</th><th style='text-align:left'>Nome do responsável</th><th style='text-align:left'>Valor</th><th class='ck'>Check</th></tr></thead><tbody>"+linhas+"</tbody></table></body></html>";
}
q("#b-csv").onclick=function(){
  var cab=["Contrato","Situação","Aluno","Responsável","CPF","Telefone","E-mail","Pacote","Valor total","Pagamento","Data do contrato","Assinado em","1ª parcela paga","Parcelas pagas","Valor recebido","Anexos","Via entregue","Observações"];
  var lin=[cab].concat(DB.contratos.map(function(c){ var ps=parcDe(c.id), pg=ps.filter(function(p){return p.status=="pago";});
    return [c.codigo,situacao(c)[1],c.aluno,c.responsavel,c.responsavel_cpf,c.responsavel_tel,c.responsavel_email,c.pacote,c.valor_total?brl(c.valor_total):"",c.forma=="vista"?"à vista":(c.n_parcelas?c.n_parcelas+"x de R$ "+brl(c.valor_parcela):""),
      c.data_contrato?dmy(c.data_contrato):"",c.assinado_em?dataHora(c.assinado_em):"",primeiraPaga(c)?"Sim":"Não",pg.length+"/"+ps.length,brl(pg.reduce(function(s,p){return s+Number(p.valor);},0)),c.chk_anexos?"Sim":"Não",c.chk_via?"Sim":"Não",c.obs||""]; }));
  var csv=lin.map(function(l){ return l.map(function(x){ x=String(x==null?"":x); return /[;"\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x; }).join(";"); }).join("\r\n");
  baixar("Contratos_2027_"+hojeISO()+".csv","\ufeff"+csv,"text/csv;charset=utf-8"); };

// ===================== configurações =====================
async function carregarConfig(){
  try{ var c=CFG=await api("cfg_get");
    q("#c-asaas-env").value=c.asaas_env; q("#c-asaas-ok").innerHTML=c.asaas_key_ok?"<span class='ok-txt'>(configurada)</span>":"<span class='erro-txt'>(não configurada)</span>";
    q("#c-wh-url").textContent=c.webhook_url; q("#c-wh-token").textContent=c.asaas_webhook_token||"(salve as configurações para gerar)";
    q("#c-smtp-user").value=c.smtp_user; q("#c-smtp-ok").innerHTML=c.smtp_pass_ok?"<span class='ok-txt'>(configurada)</span>":"<span class='erro-txt'>(não configurada)</span>";
    q("#c-smtp-nome").value=c.smtp_nome; q("#c-app-url").value=c.app_url||location.origin; q("#c-ct-nome").value=c.contratada_nome; q("#c-ct-cpf").value=c.contratada_cpf;
  }catch(e){ erro(e); }
}
q("#c-salvar").onclick=async function(){
  try{ await api("cfg_set",{asaas_env:q("#c-asaas-env").value, asaas_key:q("#c-asaas-key").value, smtp_user:q("#c-smtp-user").value, smtp_pass:q("#c-smtp-pass").value.replace(/\s+/g,""),
      smtp_nome:q("#c-smtp-nome").value, app_url:q("#c-app-url").value.replace(/\/$/,""), contratada_nome:q("#c-ct-nome").value, contratada_cpf:q("#c-ct-cpf").value});
    q("#c-asaas-key").value=""; q("#c-smtp-pass").value=""; await carregarConfig(); window.APP_URL=CFG.app_url||location.origin; toast("Configurações salvas."); }catch(e){ erro(e); } };
q("#c-smtp-teste").onclick=async function(){ try{ await api("smtp_teste",{}); toast("E-mail de teste enviado para o seu e-mail de login."); }catch(e){ erro(e); } };
q("#u-add").onclick=async function(){ try{ await api("add_admin",{nome:q("#u-nome").value,email:q("#u-email").value,senha:q("#u-senha").value}); ["u-nome","u-email","u-senha"].forEach(function(i){q("#"+i).value="";}); toast("Usuário criado."); }catch(e){ erro(e); } };

novoContrato();
iniciar();
