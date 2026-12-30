// Pedagógico: habilidades, leitura automática do diário e geradores de atividades
(function () {
  var HAB = [
    ["pt_alfabeto", "Português", "Alfabeto e letras"], ["pt_sil_simples", "Português", "Sílabas simples"], ["pt_sil_complexas", "Português", "Sílabas complexas"],
    ["pt_leitura", "Português", "Leitura e fluência"], ["pt_interpretacao", "Português", "Interpretação de texto"], ["pt_escrita", "Português", "Produção de texto"],
    ["pt_ortografia", "Português", "Ortografia"], ["pt_gramatica", "Português", "Gramática"], ["pt_caligrafia", "Português", "Caligrafia"],
    ["mt_numeros", "Matemática", "Números e sequências"], ["mt_adicao", "Matemática", "Adição"], ["mt_subtracao", "Matemática", "Subtração"],
    ["mt_multiplicacao", "Matemática", "Multiplicação"], ["mt_divisao", "Matemática", "Divisão"], ["mt_tabuada", "Matemática", "Tabuada"],
    ["mt_problemas", "Matemática", "Situações-problema"], ["mt_fracoes", "Matemática", "Frações"], ["mt_geometria", "Matemática", "Geometria"],
    ["mt_medidas", "Matemática", "Horas, medidas e dinheiro"],
    ["ci_ciencias", "Ciências", "Ciências"], ["hi_historia", "História", "História"], ["ge_geografia", "Geografia", "Geografia"], ["in_ingles", "Inglês", "Inglês"],
    ["gr_atencao", "Comportamento", "Atenção e concentração"], ["gr_autonomia", "Comportamento", "Autonomia e organização"], ["gr_tarefa", "Comportamento", "Tarefa de casa"]
  ].map(function (h) { return { id: h[0], materia: h[1], nome: h[2] }; });
  var MATERIAS = ["Português", "Matemática", "Ciências", "História", "Geografia", "Inglês", "Comportamento", "Outras"];
  function hab(id) { return HAB.filter(function (h) { return h.id == id; })[0] || { id: id, materia: "Outras", nome: id }; }

  var DICAS = {
    pt_alfabeto: "Trabalhar o reconhecimento das letras com jogos de memória, alfabeto móvel e a ordem alfabética com palavras do dia a dia.",
    pt_sil_simples: "Retomar as famílias silábicas (BA-BE-BI-BO-BU) com leitura em voz alta, separação e montagem de palavras com sílabas recortadas.",
    pt_sil_complexas: "Focar nos encontros (LH, NH, CH, BR, TR, CL) com listas de palavras, leitura em voz alta e completar a sílaba que falta.",
    pt_leitura: "Leitura diária de textos curtos em voz alta, primeiro com a professora e depois sozinho, marcando o tempo para acompanhar a fluência.",
    pt_interpretacao: "Ler o texto com o aluno, fazer perguntas orais antes das escritas e pedir que ele sublinhe no texto onde está cada resposta.",
    pt_escrita: "Produções curtas com roteiro (quem, onde, o que aconteceu, como terminou) e revisão junto com o aluno.",
    pt_ortografia: "Exercícios de completar palavras com as dificuldades mais comuns (S/SS/Ç, R/RR, G/J, X/CH) e ditados curtos de revisão.",
    pt_gramatica: "Classificação de palavras com exemplos do cotidiano e exercícios de singular/plural e masculino/feminino.",
    pt_caligrafia: "Cópia de frases curtas em caderno de linhas, cuidando do tamanho das letras e do espaçamento entre as palavras.",
    mt_numeros: "Sequências numéricas, antecessor e sucessor e comparação de números com material concreto (palitos, material dourado).",
    mt_adicao: "Contas armadas começando sem reserva e avançando para \"vai um\", com material dourado para mostrar a troca de unidades por dezenas.",
    mt_subtracao: "Contas armadas sem e com empréstimo, usando material concreto para mostrar a troca de uma dezena por dez unidades.",
    mt_multiplicacao: "Retomar a ideia de grupos iguais e soma repetida antes do algoritmo, e treinar a tabuada de forma lúdica.",
    mt_divisao: "Trabalhar a ideia de repartir igualmente com objetos, depois divisões exatas simples e só então as divisões com resto.",
    mt_tabuada: "Treino diário curto (5 minutos) de uma tabuada por vez, com jogos, cartões e desafios de tempo.",
    mt_problemas: "Ler o problema em voz alta, identificar a pergunta e os dados, desenhar a situação e só depois escolher a operação.",
    mt_fracoes: "Usar desenhos, pizza e barras de chocolate para mostrar partes do inteiro antes de passar para a escrita da fração.",
    mt_geometria: "Reconhecer as figuras em objetos da sala, contar lados e vértices e desenhar as formas.",
    mt_medidas: "Praticar a leitura de horas em relógio de ponteiros e situações de compra e troco com dinheiro de brinquedo.",
    ci_ciencias: "Revisar o conteúdo com esquemas, desenhos e perguntas curtas sobre o que foi estudado na escola.",
    hi_historia: "Linha do tempo, imagens e perguntas orais sobre o conteúdo da escola.",
    ge_geografia: "Mapas simples, desenhos do trajeto casa-escola e revisão do conteúdo da escola.",
    in_ingles: "Vocabulário com imagens e repetição oral, jogos de memória com palavras.",
    gr_atencao: "Atividades curtas com pausas, combinados claros no início da aula e tarefas de concentração (labirintos, sete erros).",
    gr_autonomia: "Rotina visual da aula, organizar o próprio material e pequenas responsabilidades.",
    gr_tarefa: "Combinar com a família um horário fixo para a tarefa e conferir a agenda no início de cada aula."
  };
  var NIVEL = { 1: "Precisa de muita ajuda", 2: "Com dificuldade", 3: "Em desenvolvimento", 4: "Bom", 5: "Domina" };
  var HUMOR = ["", "😟", "😐", "🙂", "😀", "🤩"];

  // ===== leitura automática do diário =====
  function media(l) { return l.length ? l.reduce(function (s, x) { return s + x; }, 0) / l.length : null; }
  function f1(n) { return n == null ? "-" : String(Math.round(n * 10) / 10).replace(".", ","); }
  function analisar(regs) {
    regs = regs.slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; });
    var por = {};
    regs.forEach(function (r) { Object.keys(r.habilidades || {}).forEach(function (k) { var n = +r.habilidades[k]; if (n >= 1 && n <= 5) (por[k] = por[k] || []).push({ d: r.data, n: n }); }); });
    var itens = Object.keys(por).map(function (k) {
      var l = por[k].map(function (x) { return x.n; }), rec = l.slice(-4), ant = l.slice(-8, -4), mr = media(rec), ma = media(ant);
      var tend = ma == null || l.length < 3 ? 0 : mr - ma >= 0.5 ? 1 : ma - mr >= 0.5 ? -1 : 0;
      var st = mr <= 2.4 ? "dif" : (mr < 3.5 || tend < 0) ? "aten" : mr >= 4.5 ? "dom" : "bom";
      return { id: k, hab: hab(k), n: l.length, media: mr, anterior: ma, tend: tend, status: st, ultima: por[k][por[k].length - 1].d, serie: por[k] };
    }).sort(function (a, b) { return a.media - b.media; });
    var hum = regs.filter(function (r) { return r.humor; }).map(function (r) { return +r.humor; });
    return { itens: itens, humor: media(hum.slice(-6)), aulas: regs.length, ini: regs[0] && regs[0].data, fim: regs.length ? regs[regs.length - 1].data : null };
  }
  function textoLeitura(A, nome) {
    if (!A.itens.length) return "<p>Ainda não há registros suficientes no diário para uma leitura. Registre as aulas por algumas semanas.</p>";
    var dif = A.itens.filter(function (i) { return i.status == "dif"; }), at = A.itens.filter(function (i) { return i.status == "aten"; }),
      ev = A.itens.filter(function (i) { return i.tend > 0; }), forte = A.itens.filter(function (i) { return i.status == "dom" || (i.status == "bom" && i.tend >= 0); });
    var lst = function (l) { return l.map(function (i) { return "<b>" + i.hab.nome + "</b> (média " + f1(i.media) + (i.tend < 0 ? ", caindo" : i.tend > 0 ? ", subindo" : "") + ")"; }).join(", "); };
    var h = "<p>Com base em " + A.aulas + " registro(s) de aula" + (A.ini ? " entre " + A.ini.split("-").reverse().join("/") + " e " + A.fim.split("-").reverse().join("/") : "") + ":</p><ul>";
    if (dif.length) h += "<li><b style='color:#c0392b'>Precisa melhorar com prioridade:</b> " + lst(dif) + ".</li>";
    if (at.length) h += "<li><b style='color:#b07d00'>Pede atenção:</b> " + lst(at) + ".</li>";
    if (ev.length) h += "<li><b style='color:#1f8a4c'>Está evoluindo em:</b> " + ev.map(function (i) { return i.hab.nome + " (de " + f1(i.anterior) + " para " + f1(i.media) + ")"; }).join(", ") + ".</li>";
    if (forte.length) h += "<li><b>Pontos fortes:</b> " + forte.map(function (i) { return i.hab.nome; }).join(", ") + ".</li>";
    if (A.humor != null) h += "<li><b>Participação nas aulas:</b> " + (A.humor >= 4 ? "muito boa" : A.humor >= 3 ? "boa" : A.humor >= 2 ? "oscilando, vale conversar com a família" : "baixa, recomenda-se conversar com a família") + " (" + f1(A.humor) + " de 5).</li>";
    h += "</ul>";
    var foco = dif.concat(at).slice(0, 3);
    if (foco.length) h += "<p><b>O que fazer nas próximas aulas:</b></p><ul>" + foco.map(function (i) { return "<li><b>" + i.hab.nome + ":</b> " + (DICAS[i.id] || "Retomar o conteúdo com atividades curtas e frequentes.") + "</li>"; }).join("") + "</ul>";
    else h += "<p>" + (nome ? nome + " está" : "O aluno está") + " indo bem em tudo o que foi registrado. Vale avançar o nível das atividades.</p>";
    return h;
  }

  // ===== utilidades dos geradores =====
  var rnd = Math.random;
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function emb(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function pega(l, n) { return emb(l).slice(0, n); }
  function linha(n) { return "<span style='display:inline-block;border-bottom:1px solid #333;min-width:" + (n || 60) + "px'>&nbsp;</span>"; }
  function armada(a, b, op) {
    return "<table style='border-collapse:collapse;margin:0 auto;font-size:15pt;font-family:monospace'><tr><td></td><td style='text-align:right;padding:0 4pt'>" + a + "</td></tr><tr><td style='padding-right:4pt'>" + op + "</td><td style='text-align:right;padding:0 4pt;border-bottom:1.5pt solid #000'>" + b + "</td></tr><tr><td></td><td style='height:22pt'></td></tr></table>";
  }
  var NOMES = ["Ana", "Pedro", "Lucas", "Maria", "João", "Júlia", "Davi", "Laura", "Miguel", "Sofia", "Arthur", "Helena", "Gabriel", "Alice", "Heitor", "Valentina"];
  var UN = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "catorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
  var DEZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
  var CEN = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
  function extenso(n) {
    if (n < 20) return UN[n];
    if (n < 100) return DEZ[Math.floor(n / 10)] + (n % 10 ? " e " + UN[n % 10] : "");
    if (n == 100) return "cem";
    if (n < 1000) return CEN[Math.floor(n / 100)] + (n % 100 ? " e " + extenso(n % 100) : "");
    var m = Math.floor(n / 1000), r = n % 1000;
    return (m == 1 ? "mil" : extenso(m) + " mil") + (r ? ((r < 100 || r % 100 == 0) ? " e " : " ") + extenso(r) : "");
  }
  function brl(v) { return "R$ " + v.toFixed(2).replace(".", ","); }

  // listas de palavras (separadas por sílabas)
  var SIMPLES = ("ca-sa bo-la pa-to ga-to ja-ca bo-ne-ca ca-va-lo sa-pa-to me-ni-no pi-pa da-do fo-ca ma-la mo-la vi-da lu-a ru-a ca-ne-ta pe-te-ca ja-ne-la ga-li-nha:x " +
    "ba-na-na to-ma-te ma-ca-co ca-me-lo pi-ja-ma bu-ra-co ca-ju fa-ca ga-ve-ta la-ta mi-nho-ca:x sa-po te-la va-ca ce-bo-la pa-de-ri-a:x xí-ca-ra lo-bo pa-pa-gai-o:x " +
    "ta-tu ma-re-la:x bo-ta de-do fi-ta mu-la ro-da sa-co ta-pe-te pe-ru co-ru-ja ga-ra-fa la-go-a:x").split(" ").filter(function (w) { return w.indexOf(":x") < 0; });
  var COMPLEXAS = ("ga-li-nha mi-nho-ca chu-va ca-chor-ro fi-lho te-lha ni-nho ma-nhã co-lher pa-lha-ço ba-ra-lho chi-ne-lo bi-chi-nho li-vro pra-to tre-vo bra-ço " +
    "co-bra fru-ta gra-ma pe-dra blu-sa pla-ca flor cla-ro glo-bo ca-ro-ço pás-sa-ro ma-ça a-zul car-ta por-ta mar-te-lo pas-tel pe-dras: quei-jo gui-tar-ra a-guen-tar:x " +
    "es-co-la ces-ta fes-ta tra-ve-ssei-ro:x ca-mi-sa:x pei-xe cai-xa bru-xa e-xer-cí-ci-o:x pre-gui-ça cri-an-ça dra-gão").split(" ").filter(function (w) { return w.indexOf(":") < 0; });
  var ORTO = [["pá_aro", "ss", "pássaro"], ["ma_ã", "ç", "maçã"], ["cabe_a", "ç", "cabeça"], ["a_ado", "ss", "assado"], ["me_a", "s", "mesa"], ["cal_a", "ç", "calça"], ["o_o", "ss", "osso"], ["pa_eio", "ss", "passeio"], ["cora_ão", "ç", "coração"], ["ca_a", "s", "casa"],
    ["ca_o", "rr", "carro"], ["_ato", "r", "rato"], ["te_a", "rr", "terra"], ["bo_acha", "rr", "borracha"], ["hon_a", "r", "honra"], ["ba_ata", "r", "barata"], ["ca_inho", "rr", "carrinho"], ["gue_a", "rr", "guerra"],
    ["_ente", "g", "gente"], ["_anela", "j", "janela"], ["ti_ela", "g", "tigela"], ["ho_e", "j", "hoje"], ["gara_em", "g", "garagem"], ["la_e", "j", "laje"], ["_irafa", "g", "girafa"], ["can_ica", "j", "canjica"],
    ["pei_e", "x", "peixe"], ["_uva", "ch", "chuva"], ["cai_a", "x", "caixa"], ["bola_a", "ch", "bolacha"], ["li_o", "x", "lixo"], ["_ícara", "x", "xícara"], ["fle_a", "ch", "flecha"], ["en_ada", "x", "enxada"]];
  var GRAM = { substantivo: ["casa", "cachorro", "escola", "flor", "livro", "menino", "cidade", "bola", "mesa", "árvore", "Maria", "Betânia"], adjetivo: ["bonito", "alto", "feliz", "azul", "rápido", "gostoso", "grande", "pequeno", "cheiroso", "frio", "calmo", "forte"], verbo: ["correr", "comer", "estudar", "pular", "brincar", "ler", "escrever", "cantar", "dormir", "nadar", "falar", "sorrir"] };
  var PLURAL = [["casa", "casas"], ["flor", "flores"], ["pão", "pães"], ["animal", "animais"], ["lápis", "lápis"], ["mão", "mãos"], ["papel", "papéis"], ["limão", "limões"], ["mar", "mares"], ["anel", "anéis"], ["cidadão", "cidadãos"], ["ovo", "ovos"], ["luz", "luzes"], ["jornal", "jornais"]];
  var FEM = [["menino", "menina"], ["gato", "gata"], ["professor", "professora"], ["leão", "leoa"], ["homem", "mulher"], ["boi", "vaca"], ["pai", "mãe"], ["rei", "rainha"], ["galo", "galinha"], ["cavalo", "égua"], ["ator", "atriz"], ["avô", "avó"]];
  var TEXTOS = [
    { n: 1, t: "O gato Tico", x: "Tico é um gato preto e branco. Ele mora na casa da Lia. Tico gosta de dormir no sol da janela. À tarde, ele brinca com uma bolinha de lã. Lia ama o seu gato.", p: [["Qual é o nome do gato?", "Tico"], ["De que cor é o gato?", "Preto e branco"], ["Onde Tico gosta de dormir?", "No sol da janela"], ["Com o que ele brinca?", "Com uma bolinha de lã"]] },
    { n: 1, t: "A horta da escola", x: "Na escola tem uma horta. As crianças plantam alface, cenoura e tomate. Toda manhã elas regam as plantas. Quando os legumes crescem, todos comem uma salada gostosa no lanche.", p: [["O que tem na escola?", "Uma horta"], ["O que as crianças plantam?", "Alface, cenoura e tomate"], ["Quando elas regam as plantas?", "Toda manhã"], ["O que fazem com os legumes?", "Comem uma salada no lanche"]] },
    { n: 2, t: "O passeio ao açude", x: "No domingo, a família de Caio foi passear no açude. O pai levou a rede, a mãe preparou sanduíches e a irmã levou uma bola. Caio viu peixinhos perto da margem e ficou encantado. No fim da tarde, começou a ventar e todos voltaram para casa cansados, mas felizes.", p: [["Quando a família foi passear?", "No domingo"], ["O que cada pessoa levou?", "O pai a rede, a mãe sanduíches e a irmã uma bola"], ["O que Caio viu perto da margem?", "Peixinhos"], ["Por que a família voltou para casa?", "Começou a ventar no fim da tarde"], ["Como todos se sentiam no final?", "Cansados, mas felizes"]] },
    { n: 2, t: "A festa junina", x: "Em junho, a rua de Bia fica toda enfeitada com bandeirinhas coloridas. Os vizinhos montam barracas com milho, pamonha e canjica. À noite, a quadrilha dança ao som da sanfona. Bia sempre usa um vestido de chita e ajuda a avó a fazer o bolo de milho.", p: [["Em que mês acontece a festa?", "Em junho"], ["Como a rua fica enfeitada?", "Com bandeirinhas coloridas"], ["Quais comidas aparecem no texto?", "Milho, pamonha, canjica e bolo de milho"], ["Que instrumento toca na quadrilha?", "A sanfona"], ["Quem Bia ajuda?", "A avó"]] },
    { n: 3, t: "A chuva no sertão", x: "Fazia meses que não chovia no sítio de seu Antônio. A terra estava rachada e o gado bebia a água guardada na cisterna. Numa tarde, nuvens escuras cobriram o céu e um trovão ecoou longe. Logo as primeiras gotas caíram, e as crianças correram para o terreiro para sentir a chuva. Seu Antônio sorriu: era hora de preparar a terra para o plantio de feijão e milho.", p: [["Há quanto tempo não chovia no sítio?", "Fazia meses"], ["De onde vinha a água que o gado bebia?", "Da cisterna"], ["Quais sinais mostraram que ia chover?", "Nuvens escuras e um trovão"], ["Como as crianças reagiram à chuva?", "Correram para o terreiro para sentir a chuva"], ["Por que seu Antônio sorriu?", "Era hora de preparar a terra para o plantio"], ["O que ele ia plantar?", "Feijão e milho"]] },
    { n: 3, t: "O caderno perdido", x: "Na segunda-feira, Rafael chegou à escola e percebeu que tinha esquecido o caderno de Matemática. Ficou preocupado, pois havia uma lista de exercícios para entregar. Durante o recreio, sua colega Clara ofereceu ajuda e explicou as contas que ele não entendia. Rafael refez os exercícios numa folha e entregou à professora, que elogiou o esforço dos dois. Naquele dia, ele aprendeu que pedir ajuda também é uma forma de aprender.", p: [["O que Rafael esqueceu?", "O caderno de Matemática"], ["Por que ele ficou preocupado?", "Havia uma lista de exercícios para entregar"], ["Quem ajudou Rafael e quando?", "Clara, durante o recreio"], ["O que a professora fez?", "Elogiou o esforço dos dois"], ["Qual foi o aprendizado de Rafael?", "Que pedir ajuda também é uma forma de aprender"]] }
  ];
  var FRASES = ["A menina come pão com manteiga.", "O sapo pula na lagoa.", "Eu gosto de ler histórias.", "O sol brilha no céu azul.", "Minha casa tem uma janela grande.", "O cachorro corre no quintal.", "Vovó faz bolo de milho.", "A escola fica perto do sítio.", "Hoje é dia de estudar e brincar.", "A chuva molhou o jardim.", "O passarinho canta de manhã.", "Eu respeito meus colegas."];
  var PROPOSTAS = ["Escreva uma história sobre um animal que se perdeu e encontrou o caminho de volta para casa.", "Conte como foi o seu fim de semana: onde você foi, com quem estava e o que mais gostou.", "Imagine que você ganhou um superpoder por um dia. Qual seria e o que você faria?", "Escreva um bilhete para um amigo convidando-o para a sua festa de aniversário.", "Descreva o lugar onde você mora: como é a casa, a rua e as pessoas.", "Invente uma história que comece assim: \"Quando abri a porta, não acreditei no que vi...\"", "Escreva uma receita de um prato que você gosta, com ingredientes e modo de fazer.", "Conte uma história sobre um dia de chuva no sítio."];
  var PROB = [
    function (n) { var a = n == 1 ? ri(2, 9) : n == 2 ? ri(12, 48) : ri(120, 480), b = n == 1 ? ri(1, 9) : n == 2 ? ri(11, 49) : ri(110, 490), p = pega(NOMES, 1)[0]; return [p + " tinha " + a + " figurinhas e ganhou mais " + b + ". Com quantas figurinhas " + p + " ficou?", a + b]; },
    function (n) { var b = n == 1 ? ri(1, 5) : n == 2 ? ri(11, 39) : ri(105, 390), a = b + (n == 1 ? ri(1, 5) : n == 2 ? ri(5, 50) : ri(50, 500)), p = pega(NOMES, 1)[0]; return ["Na feira havia " + a + " laranjas. Foram vendidas " + b + ". Quantas laranjas sobraram?", a - b]; },
    function (n) { var a = n == 1 ? ri(2, 5) : n == 2 ? ri(3, 9) : ri(12, 25), b = n == 1 ? ri(2, 5) : ri(3, 9); return ["Uma caixa tem " + b + " ovos. Quantos ovos há em " + a + " caixas iguais?", a * b]; },
    function (n) { var b = n == 1 ? ri(2, 4) : ri(3, 9), q = n == 1 ? ri(2, 5) : n == 2 ? ri(3, 10) : ri(11, 30), p = pega(NOMES, 1)[0]; return [p + " quer dividir " + (b * q) + " balas igualmente entre " + b + " amigos. Quantas balas cada amigo vai receber?", q]; },
    function (n) { var a = n == 1 ? ri(6, 12) : n == 2 ? ri(25, 70) : ri(120, 900), b = n == 1 ? ri(1, a - 2) : ri(10, a - 5), p = pega(NOMES, 2); return n == 3 ? [p[0] + " juntou R$ " + a + ",00 e " + p[1] + " juntou R$ " + b + ",00. Quanto " + p[0] + " juntou a mais?", "R$ " + (a - b) + ",00"] : [p[0] + " tem " + a + " anos e " + p[1] + " tem " + b + " anos. Quantos anos " + p[0] + " tem a mais que " + p[1] + "?", a - b]; },
    function (n) { var a = n == 1 ? ri(2, 5) : n == 2 ? ri(4, 9) : ri(6, 12), b = n == 1 ? ri(2, 4) : n == 2 ? ri(5, 12) : ri(15, 35); return ["Na sala há " + a + " fileiras com " + b + " carteiras em cada uma. Quantas carteiras há ao todo?", a * b]; },
    function (n) { var c = n == 1 ? ri(2, 5) : n == 2 ? ri(5, 15) : ri(12, 40), q = n == 1 ? 2 : ri(2, 4), p = pega(NOMES, 1)[0]; return [p + " comprou " + q + " cadernos de R$ " + c + ",00 cada. Quanto gastou?", "R$ " + (c * q) + ",00"]; }
  ];
  var FIGS = [["triângulo", 3], ["quadrado", 4], ["retângulo", 4], ["pentágono", 5], ["hexágono", 6], ["círculo", 0]];
  function figSvg(nome) {
    var s = "<svg viewBox='0 0 100 80' width='110' height='88' style='display:block;margin:0 auto'>", st = "fill='none' stroke='#000' stroke-width='2'";
    if (nome == "círculo") return s + "<circle cx='50' cy='40' r='32' " + st + "/></svg>";
    if (nome == "quadrado") return s + "<rect x='20' y='8' width='64' height='64' " + st + "/></svg>";
    if (nome == "retângulo") return s + "<rect x='8' y='18' width='84' height='44' " + st + "/></svg>";
    var n = nome == "triângulo" ? 3 : nome == "pentágono" ? 5 : 6, pts = [];
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push((50 + 36 * Math.cos(a)).toFixed(1) + "," + (42 + 36 * Math.sin(a)).toFixed(1)); }
    return s + "<polygon points='" + pts.join(" ") + "' " + st + "/></svg>";
  }
  function relogio(h, m) {
    var s = "<svg viewBox='0 0 100 100' width='120' height='120' style='display:block;margin:0 auto'><circle cx='50' cy='50' r='46' fill='#fff' stroke='#000' stroke-width='2'/>";
    for (var i = 1; i <= 12; i++) { var a = (i * 30 - 90) * Math.PI / 180; s += "<text x='" + (50 + 37 * Math.cos(a)).toFixed(1) + "' y='" + (54 + 37 * Math.sin(a)).toFixed(1) + "' font-size='10' text-anchor='middle'>" + i + "</text>"; }
    var ah = ((h % 12) * 30 + m * 0.5 - 90) * Math.PI / 180, am = (m * 6 - 90) * Math.PI / 180;
    return s + "<line x1='50' y1='50' x2='" + (50 + 22 * Math.cos(ah)).toFixed(1) + "' y2='" + (50 + 22 * Math.sin(ah)).toFixed(1) + "' stroke='#000' stroke-width='3.5' stroke-linecap='round'/><line x1='50' y1='50' x2='" + (50 + 33 * Math.cos(am)).toFixed(1) + "' y2='" + (50 + 33 * Math.sin(am)).toFixed(1) + "' stroke='#000' stroke-width='2' stroke-linecap='round'/><circle cx='50' cy='50' r='2.5'/></svg>";
  }

  // ===== geradores: cada um devolve { itens:[html], gab:[texto], cols, instr } =====
  function conta(op, n) {
    var a, b;
    if (op == "+") { if (n == 1) { a = ri(1, 9); b = ri(1, 9); } else if (n == 2) { a = ri(1, 8) * 10 + ri(0, 5); b = ri(1, 9 - Math.floor(a / 10)) * 10 + ri(0, 9 - a % 10); } else { a = ri(100, 899); b = ri(10, 99) + (rnd() < 0.5 ? ri(1, 8) * 100 : 0); if (a + b > 999) b = ri(10, 99); } return [a, b, a + b]; }
    if (op == "-") { if (n == 1) { a = ri(2, 18); b = ri(1, Math.min(9, a)); } else if (n == 2) { a = ri(2, 9) * 10 + ri(3, 9); b = ri(1, Math.floor(a / 10) - 0) * 10 + ri(0, a % 10); if (b >= a) b = ri(1, a % 10 || 1); } else { a = ri(300, 999); b = ri(101, a - 50); } return [a, b, a - b]; }
    if (op == "×") { if (n == 1) { a = ri(2, 9); b = ri(2, 5); } else if (n == 2) { a = ri(12, 49); b = ri(2, 9); } else { a = ri(12, 99); b = ri(11, 29); } return [a, b, a * b]; }
  }
  var GER = {
    adicao: { hab: "mt_adicao", titulo: "Adição", instr: "Resolva as contas de adição.", f: function (n) { var I = [], G = []; for (var i = 0; i < 20; i++) { var c = conta("+", n); I.push(armada(c[0], c[1], "+")); G.push(c[2]); } return { itens: I, gab: G, cols: 5 }; } },
    subtracao: { hab: "mt_subtracao", titulo: "Subtração", instr: "Resolva as contas de subtração.", f: function (n) { var I = [], G = []; for (var i = 0; i < 20; i++) { var c = conta("-", n); I.push(armada(c[0], c[1], "−")); G.push(c[2]); } return { itens: I, gab: G, cols: 5 }; } },
    multiplicacao: { hab: "mt_multiplicacao", titulo: "Multiplicação", instr: "Resolva as contas de multiplicação.", f: function (n) { var I = [], G = []; for (var i = 0; i < 20; i++) { var c = conta("×", n); I.push(armada(c[0], c[1], "×")); G.push(c[2]); } return { itens: I, gab: G, cols: 5 }; } },
    divisao: { hab: "mt_divisao", titulo: "Divisão", instr: "Resolva as divisões. Quando sobrar, escreva o resto.", f: function (n) { var I = [], G = []; for (var i = 0; i < 16; i++) { var b = n == 1 ? ri(2, 5) : ri(2, 9), q = n == 1 ? ri(2, 10) : n == 2 ? ri(5, 30) : ri(20, 120), r = n == 3 ? ri(0, b - 1) : 0, a = b * q + r; I.push("<span style='font-size:14pt'>" + a + " ÷ " + b + " = " + linha(50) + (n == 3 ? " resto " + linha(30) : "") + "</span>"); G.push(q + (n == 3 ? " (resto " + r + ")" : "")); } return { itens: I, gab: G, cols: 2 }; } },
    tabuada: { hab: "mt_tabuada", titulo: "Tabuada", instr: "Complete a tabuada.", f: function (n) { var base = n == 1 ? ri(2, 5) : n == 2 ? ri(6, 9) : 0, I = [], G = [], ks = emb([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); for (var i = 0; i < 20; i++) { var a = base || ri(2, 9), k = base ? ks[i % 10] : ri(2, 10); I.push("<span style='font-size:14pt'>" + a + " × " + k + " = " + linha(45) + "</span>"); G.push(a * k); } return { itens: I, gab: G, cols: 4, sub: base ? "Tabuada do " + base : "Tabuadas misturadas" }; } },
    numeros: { hab: "mt_numeros", titulo: "Antecessor e sucessor", instr: "Escreva o número que vem antes (antecessor) e o que vem depois (sucessor).", f: function (n) { var mx = n == 1 ? 99 : n == 2 ? 999 : 9999, I = [], G = []; for (var i = 0; i < 12; i++) { var x = ri(n == 1 ? 1 : 10, mx - 1); I.push("<span style='font-size:13pt'>" + linha(55) + " &nbsp; <b>" + x + "</b> &nbsp; " + linha(55) + "</span>"); G.push((x - 1) + " e " + (x + 1)); } return { itens: I, gab: G, cols: 2 }; } },
    ordem: { hab: "mt_numeros", titulo: "Ordem crescente", instr: "Escreva os números em ordem crescente (do menor para o maior).", f: function (n) { var mx = n == 1 ? 50 : n == 2 ? 500 : 5000, I = [], G = []; for (var i = 0; i < 6; i++) { var l = []; while (l.length < 5) { var x = ri(1, mx); if (l.indexOf(x) < 0) l.push(x); } I.push("<span style='font-size:13pt'>" + l.join(" &nbsp; ") + "</span><br>" + linha(320)); G.push(l.slice().sort(function (a, b) { return a - b; }).join(", ")); } return { itens: I, gab: G, cols: 1 }; } },
    extenso: { hab: "mt_numeros", titulo: "Números por extenso", instr: "Escreva os números por extenso.", f: function (n) { var mx = n == 1 ? 99 : n == 2 ? 999 : 9999, I = [], G = []; for (var i = 0; i < 10; i++) { var x = ri(n == 1 ? 11 : 101, mx); I.push("<span style='font-size:13pt'><b>" + x + "</b> " + linha(380) + "</span>"); G.push(x + ": " + extenso(x)); } return { itens: I, gab: G, cols: 1 }; } },
    problemas: { hab: "mt_problemas", titulo: "Situações-problema", instr: "Leia com atenção, faça o cálculo no espaço e escreva a resposta.", f: function (n) { var I = [], G = [], ps = emb(PROB); for (var i = 0; i < 6; i++) { var r = ps[i % ps.length](n); I.push("<p style='margin:0 0 4pt;font-size:12.5pt'>" + r[0] + "</p><div style='border:1px dashed #999;height:62pt;border-radius:4pt'></div><p style='margin:4pt 0 0'>Resposta: " + linha(260) + "</p>"); G.push(String(r[1])); } return { itens: I, gab: G, cols: 1 }; } },
    fracoes: { hab: "mt_fracoes", titulo: "Frações", instr: "Resolva as questões sobre frações.", f: function (n) { var I = [], G = []; for (var i = 0; i < 12; i++) { var d = n == 1 ? 2 : pega([2, 3, 4, 5], 1)[0], q = ri(2, 10) * d; if (n < 3) { I.push("<span style='font-size:13pt'>" + (d == 2 ? "Metade" : d == 3 ? "Um terço" : d == 4 ? "Um quarto" : "Um quinto") + " de " + q + " = " + linha(45) + "</span>"); G.push(q / d); } else { var den = pega([4, 5, 6, 8, 10], 1)[0], a = ri(1, den - 1), b = ri(1, den - a); I.push("<span style='font-size:13pt'><sup>" + a + "</sup>/<sub>" + den + "</sub> + <sup>" + b + "</sup>/<sub>" + den + "</sub> = " + linha(45) + "</span>"); G.push((a + b) + "/" + den); } } return { itens: I, gab: G, cols: 2 }; } },
    geometria: { hab: "mt_geometria", titulo: "Figuras geométricas", instr: "Escreva o nome de cada figura e quantos lados ela tem.", f: function () { var I = [], G = []; emb(FIGS).concat(emb(FIGS)).slice(0, 8).forEach(function (fg) { I.push(figSvg(fg[0]) + "<p style='margin:4pt 0 0;font-size:11pt'>Nome: " + linha(90) + "<br>Lados: " + linha(30) + "</p>"); G.push(fg[0] + " (" + fg[1] + " lados)"); }); return { itens: I, gab: G, cols: 4 }; } },
    horas: { hab: "mt_medidas", titulo: "Que horas são?", instr: "Observe os relógios e escreva as horas.", f: function (n) { var I = [], G = []; for (var i = 0; i < 9; i++) { var h = ri(1, 12), m = n == 1 ? 0 : n == 2 ? pega([0, 15, 30, 45], 1)[0] : ri(0, 11) * 5; I.push(relogio(h, m) + "<p style='text-align:center;margin:4pt 0 0'>" + linha(40) + " h " + linha(40) + " min</p>"); G.push(h + "h" + (m < 10 ? "0" : "") + m); } return { itens: I, gab: G, cols: 3 }; } },
    dinheiro: { hab: "mt_medidas", titulo: "Dinheiro e troco", instr: "Resolva as situações com dinheiro.", f: function (n) { var I = [], G = [], it = ["um lápis", "uma borracha", "um caderno", "um suco", "um pão", "uma bola", "um picolé", "uma revista"]; for (var i = 0; i < 8; i++) { var pr = n == 1 ? ri(1, 9) : n == 2 ? ri(2, 18) + pega([0, 0.5], 1)[0] : ri(3, 45) + ri(0, 19) * 0.05, pago = n == 1 ? 10 : pr < 20 ? 20 : 50, o = pega(it, 1)[0]; I.push("<span style='font-size:12.5pt'>Comprei " + o + " por <b>" + brl(pr) + "</b> e paguei com <b>" + brl(pago) + "</b>. Qual foi o troco? " + linha(80) + "</span>"); G.push(brl(pago - pr)); } return { itens: I, gab: G, cols: 1 }; } },
    alfabeto: { hab: "pt_alfabeto", titulo: "Letras do alfabeto", instr: "Escreva a letra que vem antes e a que vem depois.", f: function (n) { var AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", I = [], G = []; for (var i = 0; i < (n == 3 ? 10 : 16); i++) { var k = ri(1, 24), l = AB[k]; I.push("<span style='font-size:16pt'>" + linha(30) + " <b>" + (n == 1 ? l : l.toLowerCase()) + "</b> " + linha(30) + "</span>"); G.push(AB[k - 1] + " " + l + " " + AB[k + 1]); } if (n == 3) { var ws = pega(SIMPLES.map(function (w) { return w.replace(/-/g, ""); }), 5); I.push("<span style='font-size:13pt'>Coloque em ordem alfabética: <b>" + ws.join(", ") + "</b></span><br>" + linha(400)); G.push(ws.slice().sort(function (a, b) { return a.localeCompare(b); }).join(", ")); } return { itens: I, gab: G, cols: n == 3 ? 2 : 4 }; } },
    separar_simples: { hab: "pt_sil_simples", titulo: "Separando sílabas", instr: "Separe as sílabas e escreva quantas sílabas cada palavra tem.", f: function () { var I = [], G = []; pega(SIMPLES, 14).forEach(function (w) { I.push("<span style='font-size:14pt'><b>" + w.replace(/-/g, "") + "</b> &nbsp; " + linha(140) + " &nbsp; (" + linha(20) + ")</span>"); G.push(w + " (" + w.split("-").length + ")"); }); return { itens: I, gab: G, cols: 2 }; } },
    juntar_simples: { hab: "pt_sil_simples", titulo: "Juntando sílabas", instr: "Junte as sílabas e escreva a palavra.", f: function () { var I = [], G = []; pega(SIMPLES, 14).forEach(function (w) { I.push("<span style='font-size:14pt'>" + w.split("-").map(function (s) { return "<span style='border:1px solid #555;border-radius:4pt;padding:1pt 6pt;margin-right:3pt'>" + s.toUpperCase() + "</span>"; }).join("") + " → " + linha(110) + "</span>"); G.push(w.replace(/-/g, "")); }); return { itens: I, gab: G, cols: 2 }; } },
    separar_complexas: { hab: "pt_sil_complexas", titulo: "Sílabas complexas", instr: "Leia, separe as sílabas e circule a sílaba mais difícil.", f: function () { var I = [], G = []; pega(COMPLEXAS, 14).forEach(function (w) { I.push("<span style='font-size:14pt'><b>" + w.replace(/-/g, "") + "</b> &nbsp; " + linha(150) + "</span>"); G.push(w); }); return { itens: I, gab: G, cols: 2 }; } },
    completar_complexas: { hab: "pt_sil_complexas", titulo: "Complete a palavra", instr: "Complete com a sílaba que falta.", f: function () { var I = [], G = []; pega(COMPLEXAS.filter(function (w) { return w.split("-").length > 1; }), 14).forEach(function (w) { var s = w.split("-"), k = ri(0, s.length - 1), dica = s[k]; s[k] = "____"; I.push("<span style='font-size:15pt;letter-spacing:1pt'>" + s.join("") + "</span>"); G.push(w.replace(/-/g, "") + " (" + dica + ")"); }); return { itens: I, gab: G, cols: 3 }; } },
    ortografia: { hab: "pt_ortografia", titulo: "Ortografia", instr: "Complete as palavras com a letra correta e reescreva a palavra.", f: function () { var I = [], G = []; pega(ORTO, 16).forEach(function (o) { var op = o[1] == "s" || o[1] == "ss" || o[1] == "ç" ? "s / ss / ç" : o[1] == "r" || o[1] == "rr" ? "r / rr" : o[1] == "g" || o[1] == "j" ? "g / j" : "x / ch"; I.push("<span style='font-size:13.5pt'>" + o[0].replace("_", "___") + " <span style='font-size:9.5pt;color:#666'>(" + op + ")</span> → " + linha(100) + "</span>"); G.push(o[2]); }); return { itens: I, gab: G, cols: 2 }; } },
    classes: { hab: "pt_gramatica", titulo: "Classes de palavras", instr: "Escreva S para substantivo, A para adjetivo ou V para verbo.", f: function () { var I = [], G = [], l = []; Object.keys(GRAM).forEach(function (k) { pega(GRAM[k], 5).forEach(function (w) { l.push([w, k]); }); }); emb(l).forEach(function (x) { I.push("<span style='font-size:13.5pt'>(" + linha(20) + ") " + x[0] + "</span>"); G.push(x[0] + ": " + x[1]); }); return { itens: I, gab: G, cols: 3 }; } },
    plural: { hab: "pt_gramatica", titulo: "Singular e plural", instr: "Escreva as palavras no plural.", f: function () { var I = [], G = []; pega(PLURAL, 12).forEach(function (p) { I.push("<span style='font-size:13.5pt'>" + p[0] + " → " + linha(120) + "</span>"); G.push(p[1]); }); return { itens: I, gab: G, cols: 2 }; } },
    feminino: { hab: "pt_gramatica", titulo: "Masculino e feminino", instr: "Escreva o feminino de cada palavra.", f: function () { var I = [], G = []; pega(FEM, 12).forEach(function (p) { I.push("<span style='font-size:13.5pt'>" + p[0] + " → " + linha(120) + "</span>"); G.push(p[1]); }); return { itens: I, gab: G, cols: 2 }; } },
    leitura: { hab: "pt_interpretacao", titulo: "Leitura e interpretação", instr: "Leia o texto com atenção e responda.", f: function (n) { var tx = pega(TEXTOS.filter(function (t) { return t.n == n; }), 1)[0] || TEXTOS[0]; var I = ["<div style='border:1px solid #bbb;border-radius:6pt;padding:8pt 10pt;font-size:13pt;line-height:1.6;text-align:justify'><b style='display:block;text-align:center;margin-bottom:4pt'>" + tx.t + "</b>" + tx.x + "</div>"]; tx.p.forEach(function (p, i) { I.push("<p style='margin:6pt 0 2pt;font-size:12.5pt'>" + (i + 1) + ". " + p[0] + "</p>" + linha(520) + "<br>" + linha(520)); }); return { itens: I, gab: tx.p.map(function (p, i) { return (i + 1) + ". " + p[1]; }), cols: 1, num: false }; } },
    producao: { hab: "pt_escrita", titulo: "Produção de texto", instr: "Leia a proposta e escreva seu texto com começo, meio e fim.", f: function () { var p = pega(PROPOSTAS, 1)[0], l = ""; for (var i = 0; i < 16; i++) l += "<div style='border-bottom:1px solid #999;height:22pt'></div>"; return { itens: ["<p style='font-size:13pt;margin:0 0 6pt'><b>Proposta:</b> " + p + "</p><p style='margin:0 0 4pt'>Título: " + linha(300) + "</p>" + l], gab: [], cols: 1, num: false }; } },
    caligrafia: { hab: "pt_caligrafia", titulo: "Caligrafia", instr: "Copie as frases com letra caprichada.", f: function () { var I = []; pega(FRASES, 6).forEach(function (f) { I.push("<p style='font-size:14pt;margin:0 0 3pt'>" + f + "</p><div style='border-bottom:1px solid #888;height:24pt'></div><div style='border-bottom:1px solid #888;height:24pt;margin-bottom:6pt'></div>"); }); return { itens: I, gab: [], cols: 1, num: false }; } },
    ditado: { hab: "pt_ortografia", titulo: "Ditado", instr: "Escreva as palavras que a professora vai ditar.", f: function () { var ws = pega(COMPLEXAS.concat(SIMPLES), 15).map(function (w) { return w.replace(/-/g, ""); }), I = []; ws.forEach(function (w, i) { I.push("<span style='font-size:13pt'>" + (i + 1) + ". " + linha(180) + "</span>"); }); return { itens: I, gab: ws, cols: 2, gabTitulo: "Palavras para ditar" }; } }
  };
  Object.keys(GER).forEach(function (k) { GER[k].id = k; GER[k].materia = hab(GER[k].hab).materia; });

  function folhaHTML(o) {
    // o: { titulo, sub, instr, itens, cols, aluno, gab, gabTitulo, nivel }
    var cols = o.cols || 1, w = Math.floor(100 / cols), cel = "";
    for (var i = 0; i < o.itens.length; i += cols) {
      cel += "<tr>";
      for (var j = 0; j < cols; j++) { var it = o.itens[i + j]; cel += "<td style='width:" + w + "%;vertical-align:top;padding:6pt 5pt;border:0'>" + (it != null ? (o.numerar === false ? "" : "<span style='font-size:9pt;color:#777'>" + (i + j + 1) + ")</span> ") + it : "") + "</td>"; }
      cel += "</tr>";
    }
    var h = "<table style='width:100%;border-collapse:collapse;margin:0 0 6pt;font-size:11pt'><tr><td style='border:0;padding:0'>Nome: " + (o.aluno ? "<b>" + o.aluno + "</b>" : linha(300)) + "</td><td style='border:0;padding:0;text-align:right'>Data: ____/____/______</td></tr></table>" +
      "<p style='text-align:center;font-weight:bold;font-size:15pt;margin:4pt 0 0;color:#3d2575'>" + o.titulo + "</p>" + (o.sub ? "<p style='text-align:center;margin:0;font-size:11pt;color:#555'>" + o.sub + "</p>" : "") +
      "<p style='margin:6pt 0 4pt;font-size:12pt'><b>" + (o.instr || "") + "</b></p><table style='width:100%;border-collapse:collapse;table-layout:fixed'>" + cel + "</table>";
    return h;
  }
  function gabaritoHTML(o) {
    if (!o.gab || !o.gab.length) return "";
    return "<div class='pb'></div><p style='text-align:center;font-weight:bold;font-size:13pt;margin:0 0 6pt'>" + (o.gabTitulo || "Gabarito") + " · " + o.titulo + (o.aluno ? " · " + o.aluno : "") + "</p><p style='font-size:9.5pt;color:#666;text-align:center;margin:0 0 6pt'>Folha da professora</p><ol style='columns:3;font-size:11pt;margin:0'>" + o.gab.map(function (g) { return "<li>" + String(g).replace(/</g, "&lt;") + "</li>"; }).join("") + "</ol>";
  }

  window.PED = { HAB: HAB, MATERIAS: MATERIAS, hab: hab, DICAS: DICAS, NIVEL: NIVEL, HUMOR: HUMOR, analisar: analisar, textoLeitura: textoLeitura, f1: f1, GER: GER, folhaHTML: folhaHTML, gabaritoHTML: gabaritoHTML, extenso: extenso };
})();
