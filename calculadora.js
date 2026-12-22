(function () {
  "use strict";
  var WHATS = "5567998360504";
  var MSG = "Olá! Usei a calculadora de preços do site da Conplena e quero revisar meus preços.";

  // Valores oficiais de 2026. Atualizar em 2027.
  var DAS_MEI = { "mei-c": 82.05, "mei-i": 82.05, "mei-s": 86.05, "mei-cs": 87.05 }; // 5% de R$ 1.621 + ICMS R$ 1 e/ou ISS R$ 5
  var LIMITE_MEI = 81000;
  var SM = 1621, TETO = 8475.55;                       // salário mínimo e teto do INSS em 2026
  var IR = [[2428.80, 0, 0], [2826.65, 7.5, 182.16], [3751.05, 15, 394.16], [4664.68, 22.5, 675.49], [Infinity, 27.5, 908.73]];
  var PRESUMIDO = { produto: 5.93, servico: 11.33 };   // IRPJ + CSLL + PIS + Cofins (cumulativos)

  // Simples Nacional: LC 123/2006, anexos I a V
  var LIMITES = [180000, 360000, 720000, 1800000, 3600000, 4800000];
  var ANEXOS = {
    I:   { aliq: [4, 7.3, 9.5, 10.7, 14.3, 19],     ded: [0, 5940, 13860, 22500, 87300, 378000] },
    II:  { aliq: [4.5, 7.8, 10, 11.2, 14.7, 30],    ded: [0, 5940, 13860, 22500, 85500, 720000] },
    III: { aliq: [6, 11.2, 13.5, 16, 21, 33],       ded: [0, 9360, 17640, 35640, 125640, 648000] },
    IV:  { aliq: [4.5, 9, 10.2, 14, 22, 33],        ded: [0, 8100, 12420, 39780, 183780, 828000] },
    V:   { aliq: [15.5, 18, 19.5, 20.5, 23, 30.5],  ded: [0, 4500, 9900, 17100, 62100, 540000] }
  };
  // Serviços: [anexo, nome]. FR = depende do Fator R (Anexo III ou V). X = não pode ser do Simples.
  var GRUPOS = [
    ["Beleza e bem-estar", [["III", "Salão de beleza, barbearia ou manicure"], ["III", "Clínica de estética"], ["III", "Academia, personal ou estúdio de pilates"], ["III", "Tatuagem e piercing"]]],
    ["Saúde", [["FR", "Medicina ou clínica médica"], ["FR", "Odontologia"], ["FR", "Psicologia ou terapias"], ["FR", "Nutrição ou fonoaudiologia"], ["III", "Fisioterapia"], ["FR", "Veterinária"], ["FR", "Laboratório de análises"], ["FR", "Cuidador de idosos e enfermagem"]]],
    ["Educação", [["III", "Escola, creche ou cursos"], ["III", "Aulas particulares ou idiomas"], ["III", "Autoescola"]]],
    ["Reparos, instalação e transporte", [["III", "Oficina mecânica ou funilaria"], ["III", "Conserto e manutenção de aparelhos"], ["III", "Instalação de aparelhos (ar-condicionado, câmeras, portões)"], ["III", "Transporte, frete e entregas na cidade"], ["III", "Banho e tosa (pet)"], ["III", "Lavanderia"], ["III", "Lava-jato e estética automotiva"], ["III", "Eletricista, encanador e pequenos reparos (fora de obra)"], ["III", "Costura, ajustes e consertos de roupa"], ["III", "Locação de equipamentos, brinquedos ou andaimes"]]],
    ["Obras, limpeza e terceirização", [["IV", "Construção, reforma ou obras"], ["IV", "Instalação em obra: elétrica, hidráulica ou energia solar"], ["IV", "Limpeza e conservação"], ["IV", "Vigilância e segurança"], ["IV", "Terceirização de limpeza, portaria ou vigilância"], ["X", "Outra terceirização de mão de obra"]]],
    ["Profissionais e técnicos", [["FR", "Engenharia ou arquitetura"], ["FR", "Topografia e agrimensura"], ["FR", "Tecnologia e software"], ["FR", "Publicidade, marketing ou design"], ["FR", "Consultoria"], ["FR", "Despachante"], ["FR", "Representação comercial"], ["IV", "Advocacia"], ["III", "Escritório de contabilidade"], ["III", "Corretagem de imóveis ou de seguros"], ["III", "Fotografia e filmagem"], ["III", "Agência de viagens"], ["III", "Imobiliária (administração de imóveis)"], ["III", "Gráfica e comunicação visual sob encomenda"], ["III", "Eventos, festas e decoração"], ["III", "Hotel e pousada"]]],
    ["Outros", [["III", "Outros serviços em geral"], ["FR", "Outros serviços técnicos ou profissionais"]]]
  ];
  var ATIV_S = [];
  GRUPOS.forEach(function (g) { g[1].forEach(function (a) { ATIV_S.push([a[0], a[1], g[0]]); }); });
  function idxAtiv(nome) { for (var i = 0; i < ATIV_S.length; i++) if (ATIV_S[i][1] === nome) return i; return 0; }
  var ATIV_S_PADRAO = { servico: idxAtiv("Conserto e manutenção de aparelhos"), misto: idxAtiv("Instalação de aparelhos (ar-condicionado, câmeras, portões)") };
  var CORES = ["#13253F", "#4A6283", "#A9B6C8", "#E2D6C6", "#C9B39C", "#7A5A45", "#B8734C"];
  var SUB = {
    produto: "Você revende ou fabrica produtos.",
    alimento: "Ficha técnica: ingredientes, rendimento e embalagem.",
    servico: "Você cobra pelo seu trabalho.",
    misto: "Você vende o produto e cobra a instalação, como ar-condicionado, energia solar ou móveis planejados."
  };
  var EXEMPLOS = {
    produto: { "p-nome": "Camiseta básica", "p-custo": "35,00", "p-frete": "2,00", "p-emb": "3,00", "p-mo": "" },
    alimento: { "a-nome": "Marmita de frango", "a-porcoes": "10", "a-emb": "1,50" },
    servico: { "s-nome": "Serviço de manutenção", "s-duracao": "3", "s-material": "60,00" },
    misto: { "p-nome": "Ar-condicionado instalado", "p-custo": "2.200,00", "p-frete": "80,00", "p-mo": "", "s-duracao": "4", "s-material": "150,00" }
  };
  var INGR_EX = [["Arroz", "6,00"], ["Feijão", "4,00"], ["Frango", "18,00"], ["Legumes e salada", "6,00"], ["Temperos e óleo", "3,00"]];

  var URL_CALC = "https://conplena.com.br/calculadora-de-precificacao.html";
  var TXT_CALC = "Calculadora de precificação grátis da Conplena: descubra o preço certo do seu produto ou serviço, com custos, impostos e lucro na conta.";
  var modo = null, resumo = "", limpo = false, descPct = 10, ultimoPreco = 0;
  var app = document.getElementById("cp-app");
  function $(id) { return document.getElementById("cp-" + id); }
  function reais(v) { return "R$\u00a0" + (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(v, c) { return (Math.abs(v) < 0.0005 ? 0 : v * 100).toLocaleString("pt-BR", { maximumFractionDigits: c === undefined ? 1 : c }) + "%"; }
  function ler(texto) {
    var t = String(texto).replace(/[R$%\s]/g, "");
    if (!t) return 0;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return /^(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
  }
  function n(id) { return ler($(id).value); }
  function unitario() { return modo === "produto" || modo === "alimento"; }
  function temProd() { return modo !== "servico"; }
  function temServ() { return modo === "servico" || modo === "misto"; }
  function ehMei(r) { return r.indexOf("mei") === 0; }
  function fabrica() { return $("tipo-fab").checked; }

  function faixa(rbt12) { for (var i = 0; i < LIMITES.length; i++) if (rbt12 <= LIMITES[i]) return i; return -1; }
  function aliquotaSimples(anexo, rbt12) {
    var a = ANEXOS[anexo];
    if (rbt12 <= 0) return a.aliq[0] / 100;
    var i = faixa(rbt12);
    return i < 0 ? null : (rbt12 * a.aliq[i] / 100 - a.ded[i]) / rbt12;
  }
  // Partilha do Anexo I (LC 123): parte do ICMS e de PIS + Cofins em cada faixa
  var PARTILHA_I = { icms: [34, 34, 33.5, 33.5, 33.5, 0], piscofins: [15.5, 15.5, 15.5, 15.5, 15.5, 34.4] };
  function ajusteST(aliq, rbt12) {
    var i = Math.max(0, faixa(rbt12)), red = 0;
    if ($("st").checked) red += PARTILHA_I.icms[i];
    if ($("mono").checked) red += PARTILHA_I.piscofins[i];
    return aliq * (1 - red / 100);
  }
  function caixasST() { return (modo === "produto" || modo === "misto") && !fabrica() && ($("regime").value === "simples" || $("regime").value === "presumido"); }
  function anexoServico(fat) {
    var v = ATIV_S[+$("ativ-s").value][0];
    if (v !== "FR") return { anexo: v };
    var fr = fat > 0 ? n("folha") / fat : 0;
    return { anexo: fr >= 0.28 ? "III" : "V", fr: fr };
  }
  function anexoProduto() { return modo === "alimento" ? $("ativ-a").value : (fabrica() ? "II" : "I"); }
  function impostoPF(g, despesas) {
    var inss = ($("pf-cli").value === "empresas" ? 0.11 : 0.2) * Math.min(Math.max(g, SM), TETO);
    var base = Math.max(0, g - inss - despesas), ir = 0;
    for (var i = 0; i < IR.length; i++) if (base <= IR[i][0]) { ir = Math.max(0, base * IR[i][1] / 100 - IR[i][2]); break; }
    var red = g <= 5000 ? 312.89 : (g <= 7350 ? 978.62 - 0.133145 * g : 0);
    ir = Math.max(0, ir - Math.max(0, red));
    return (inss + ir) / g;
  }
  function arredondar(p) {
    if (p >= 1000) return Math.ceil(p / 10 - 1e-9) * 10;
    if (p >= 100) return Math.ceil(p - 0.9 - 1e-9) + 0.9;
    var a = Math.floor(p) + 0.5, b = Math.floor(p) + 0.9;
    return p <= a + 1e-9 ? a : (p <= b + 1e-9 ? b : Math.floor(p) + 1);
  }
  function erro(t, x) { return { erro: true, titulo: t, texto: x }; }

  function somaIngredientes() {
    var s = 0;
    $("ingr").querySelectorAll(".cp-ingr-valor").forEach(function (i) { s += ler(i.value) || 0; });
    return s;
  }

  function calcular() {
    var invalido = false;
    app.querySelectorAll("[data-num]").forEach(function (c) {
      var ruim = !c.closest("[hidden]") && isNaN(ler(c.value));
      c.parentNode.classList.toggle("cp-invalida", ruim);
      if (ruim) { c.setAttribute("aria-invalid", "true"); invalido = true; } else c.removeAttribute("aria-invalid");
    });
    if (invalido) return erro("Confira o campo em vermelho", "Use só números, como 1.250,00.");

    var regime = $("regime").value, fat = n("fat"), das = DAS_MEI[regime] || 0;
    var impP = 0, impS = 0, info = {};
    if (regime === "simples") {
      if (temProd()) { impP = aliquotaSimples(anexoProduto(), fat * 12); if (impP !== null && caixasST()) impP = ajusteST(impP, fat * 12); }
      if (temServ()) {
        var as = anexoServico(fat); info.anexoS = as.anexo; info.fr = as.fr;
        if (as.anexo === "X") return erro("Essa atividade não pode ser do Simples", "A cessão de mão de obra só é permitida no Simples para limpeza, vigilância e obras. Escolha Lucro Presumido.");
        impS = aliquotaSimples(as.anexo, fat * 12);
      }
      if (impP === null || impS === null) return erro("Faturamento acima do Simples", "O limite do Simples Nacional é de R$ 4,8 milhões por ano. Escolha Lucro Presumido.");
    } else if (regime === "presumido") {
      impP = (PRESUMIDO.produto - (caixasST() && $("mono").checked ? 3.65 : 0) + (caixasST() && $("st").checked ? 0 : n("icms"))) / 100;
      impS = (PRESUMIDO.servico + n("iss")) / 100;
    } else if (regime === "aliq") {
      impP = impS = n("aliq") / 100;
    } else if (regime === "pf") {
      if (fat <= 0) return erro("Informe quanto você recebe por mês", "O imposto da pessoa física depende do quanto você recebe no mês.");
      impS = impostoPF(fat, n("s-fixas"));
    }

    var hora = 0, ganhoH = 0, fixaH = 0, dur = 0, mat = 0;
    if (temServ()) {
      var horasMes = n("s-pessoas") * n("s-dias") * n("s-horas") * $("s-aprov").value / 100;
      if (n("s-dias") > 31 || n("s-horas") > 24) return erro("Confira os dias e as horas", "O mês tem até 31 dias e o dia tem 24 horas.");
      if (horasMes <= 0) return erro("Informe as horas de trabalho", "Preencha pessoas, dias por mês e horas por dia.");
      dur = n("s-duracao"); mat = n("s-material");
      if (dur <= 0) return erro("Informe as horas do serviço", "Preencha quantas horas o serviço leva.");
      ganhoH = n("s-ganho") / horasMes; fixaH = (n("s-fixas") + das) / horasMes; hora = ganhoH + fixaH;
    }

    var comMarket = unitario();
    var taxas = (n("cartao") + n("comissao") + (comMarket ? n("market") : 0)) / 100;
    var taxaFixa = comMarket ? n("taxafixa") : 0;
    var lucro = n("lucro") / 100, partes = [], fixasPct = 0, preco, custoTotal, custoDireto, impostos, precoP = 0, precoS = 0;
    function naoFecha(soma) {
      return erro("Essa conta não fecha", "Impostos, taxas" + (fixasPct ? ", despesas fixas" : "") + " e lucro somam " + pct(soma, 0) + " do preço. " +
        (fixasPct > 0.5 ? "Suas despesas fixas consomem " + pct(fixasPct, 0) + " do faturamento. Reveja esses valores." : "Reduza algum percentual."));
    }

    if (unitario()) {
      var base;
      if (modo === "alimento") {
        var porc = n("a-porcoes"), ing = somaIngredientes();
        if (ing <= 0) return erro("Informe os ingredientes", "Coloque o valor gasto com cada ingrediente para fazer a receita toda.");
        if (porc <= 0) return erro("Informe o rendimento", "Preencha quantas porções a receita rende.");
        base = ing / porc + n("a-emb");
        partes.push(["Ingredientes e embalagem", base, 0]);
      } else {
        base = n("p-custo") + n("p-frete") + n("p-emb") + (fabrica() ? n("p-mo") : 0);
        if (n("p-custo") <= 0) return erro(fabrica() ? "Informe a matéria-prima" : "Informe o custo do produto", fabrica() ? "Preencha quanto custa o material de uma unidade." : "Preencha quanto você paga por uma unidade ao fornecedor.");
        partes.push(["Custo do produto", base, 0]);
      }
      var fixas = n("p-fixas") + das;
      if (fixas > 0 && fat <= 0) return erro("Informe o faturamento médio", "Ele é usado para dividir as despesas fixas entre as vendas.");
      fixasPct = fixas > 0 ? fixas / fat : 0;
      if (impP + taxas + fixasPct + lucro >= 0.99) return naoFecha(impP + taxas + fixasPct + lucro);
      custoTotal = base + taxaFixa; custoDireto = base;
      preco = custoTotal / (1 - impP - taxas - fixasPct - lucro);
      impostos = preco * impP;
      partes.push(["Despesas fixas", preco * fixasPct, 1]);
    } else if (modo === "servico") {
      custoTotal = custoDireto = hora * dur + mat;
      if (impS + taxas + lucro >= 0.99) return naoFecha(impS + taxas + lucro);
      preco = custoTotal / (1 - impS - taxas - lucro);
      impostos = preco * impS;
      partes.push(["Seu pró-labore", ganhoH * dur, 0], ["Despesas fixas", fixaH * dur, 1], ["Material e deslocamento", mat, 2]);
    } else {
      var baseP = n("p-custo") + n("p-frete") + (fabrica() ? n("p-mo") : 0), baseS = hora * dur + mat;
      if (n("p-custo") <= 0) return erro("Informe o custo do equipamento", "Preencha quanto custa o produto que você vai instalar.");
      var m = Math.max(impP, impS) + taxas + lucro;
      if (m >= 0.99) return naoFecha(m);
      precoP = baseP / (1 - impP - taxas - lucro);
      precoS = baseS / (1 - impS - taxas - lucro);
      preco = precoP + precoS; custoTotal = custoDireto = baseP + baseS;
      impostos = precoP * impP + precoS * impS;
      partes.push(["Equipamento", baseP, 0], ["Mão de obra", ganhoH * dur, 1], ["Despesas fixas", fixaH * dur, 2], ["Material da instalação", mat, 3]);
    }
    partes.push(["Taxas e comissões", preco * taxas + taxaFixa, 4], ["Impostos", impostos, 5], ["Lucro", preco * lucro, 6]);
    // Para descontos: custos em reais ficam iguais; imposto e taxas acompanham o preço; o lucro é o que sobra.
    var v = taxas + impostos / preco, C = 0;
    partes.forEach(function (p) { if (["Taxas e comissões", "Impostos", "Lucro"].indexOf(p[0]) < 0) C += p[1]; });
    C += taxaFixa;
    return {
      preco: preco, precoP: precoP, precoS: precoS, minimo: C / (1 - v), partes: partes, regime: regime, v: v, C: C, taxaFixa: taxaFixa,
      impP: impP, impS: impS, info: info, fat: fat, das: das, fixasPct: fixasPct, lucroPct: lucro, soma: 1 - custoTotal / preco,
      custoTotal: custoTotal, markup: preco / custoDireto, horaVenda: hora / (1 - impS - taxas - lucro),
      lucroEm: function (p) { return p * (1 - v) - C; }
    };
  }

  function frasePreco(p, r) {
    var l = r.lucroEm(p);
    return Math.abs(l) < 0.005 ? "não sobra lucro nem falta dinheiro." :
      l > 0 ? "sobram <b class=\"cp-bom\">" + reais(l) + "</b> de lucro, ou " + pct(l / p) + " do preço." :
      "você perde <b class=\"cp-ruim\">" + reais(-l) + "</b> em cada venda.";
  }
  function escreverPreco(el, v) {
    var t = v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split(",");
    el.innerHTML = "<small>R$</small><b>" + t[0] + "</b><sup>," + t[1] + "</sup>";
    var tam = 88;
    do { el.style.setProperty("--cp-tam", tam + "px"); tam -= 4; } while (el.scrollWidth > el.clientWidth && tam >= 30);
  }
  function lista(itens, total) {
    return itens.filter(function (p) { return p[1] > 0.004; }).map(function (p) {
      return "<li" + (p[0] === "Lucro" ? " class=\"cp-total\"" : "") + "><i style=\"background:" + CORES[p[2]] + "\"></i><span>" + p[0] + "</span><span>" + reais(p[1]) + "</span><em>" + pct(p[1] / total) + "</em></li>";
    }).join("");
  }
  function barra(itens, total) {
    return itens.filter(function (p) { return p[1] > 0.004; }).map(function (p) { return "<i style=\"flex:" + p[1] / total + " 1 0;background:" + CORES[p[2]] + "\"></i>"; }).join("");
  }

  function textosProduto() {
    var fab = fabrica(), mi = modo === "misto";
    $("lb-custo").textContent = fab ? "Matéria-prima por unidade" : (mi ? "Custo do equipamento ou produto" : "Custo de compra");
    $("dc-custo").textContent = fab ? "Tudo o que entra para fazer uma unidade." : (mi ? "Quanto você paga pelo que vai instalar." : "Quanto você paga por uma unidade ao fornecedor.");
    $("lb-frete").textContent = fab ? "Frete por unidade" : "Frete da compra por unidade";
    $("dc-frete").textContent = fab ? "Divida o frete dos materiais pela quantidade produzida." : "Divida o frete da compra pela quantidade que veio.";
    $("c-mo").hidden = !fab;
  }

  function mostrar() {
    var regime = $("regime").value, simples = regime === "simples";
    textosProduto();
    $("c-ativ-a").hidden = !(simples && modo === "alimento");
    $("c-ativ-s").hidden = !(simples && temServ());
    $("c-folha").hidden = !(simples && temServ() && ATIV_S[+$("ativ-s").value][0] === "FR");
    $("c-icms").hidden = !(regime === "presumido" && temProd());
    $("c-iss").hidden = !(regime === "presumido" && temServ());
    $("c-aliq").hidden = regime !== "aliq";
    $("c-pf-cli").hidden = regime !== "pf";
    $("c-st").hidden = !caixasST();
    $("c-icms").hidden = $("c-icms").hidden || (caixasST() && $("st").checked);
    $("c-fixas").hidden = !unitario();
    $("c-fat").hidden = !(unitario() || simples || ehMei(regime) || regime === "pf");
    $("lb-fat").textContent = regime === "pf" ? "Quanto você recebe por mês" : "Faturamento médio por mês";
    $("dc-fat").textContent = regime === "pf" ? "A média do que os clientes pagam a você por mês." : "Some as vendas dos últimos 12 meses e divida por 12.";
    $("lb-market").textContent = modo === "alimento" ? "Comissão do aplicativo de entrega" : "Comissão do marketplace";
    var h = n("s-pessoas") * n("s-dias") * n("s-horas") * $("s-aprov").value / 100;
    $("s-aprov-valor").textContent = $("s-aprov").value + "%";
    var ht = n("s-pessoas") * n("s-dias") * n("s-horas");
    $("s-aprov-dica").innerHTML = isNaN(h) || ht <= 0 ? "" : "Na sua conta: <b>" + h.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " horas por mês</b> atendendo clientes e " + (ht - h).toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " horas para o resto. O preço é calculado só sobre as horas de atendimento.";

    var r = calcular(), res = $("imposto-resumo");
    $("erro").hidden = !r.erro; $("ok").hidden = !!r.erro;
    $("mini-preco").textContent = r.erro ? "Falta algo" : reais(r.preco);
    res.className = "cp-dica cp-largo";
    if (r.erro) { $("erro-titulo").textContent = r.titulo; $("erro-texto").textContent = r.texto; res.textContent = ""; return; }

    var info = [];
    if (simples) {
      if (temProd()) info.push((modo === "misto" ? "Imposto do equipamento: " : "Imposto estimado: ") + pct(r.impP, 2) + ".");
      if (temServ()) info.push((modo === "misto" ? "Imposto da instalação: " : "Imposto estimado: ") + pct(r.impS, 2) + (r.info.fr !== undefined ? " (Fator R de " + pct(r.info.fr) + ", Anexo " + r.info.anexoS + ")" : "") + ".");
      if (r.fat * 12 > 3600000) info.push("Acima de R$ 3,6 milhões por ano, ICMS e ISS passam a ser pagos fora do DAS. O valor real pode ser diferente.");
    } else if (ehMei(regime)) {
      info.push("O DAS de " + reais(r.das) + " por mês (valor de 2026) entra nas despesas fixas.");
      if (r.fat * 12 > LIMITE_MEI) { info.push("Esse faturamento passa do limite do MEI em 2026 (R$ 81 mil por ano)."); res.className += " cp-alerta-txt"; }
    } else if (regime === "pf") info.push("INSS e Imposto de Renda estimados: " + pct(r.impS) + " do que você recebe. O ISS da prefeitura não está incluído.");
    else if (regime === "presumido") info.push("Impostos estimados: " + (temProd() ? pct(r.impP, 2) + " no produto" : "") + (modo === "misto" ? " e " : "") + (temServ() ? pct(r.impS, 2) + " no serviço" : "") + ".");
    else if (regime === "aliq") info.push("Impostos informados: " + pct(r.impP, 2) + " sobre a venda.");
    if (unitario() && r.fixasPct > 0) info.push("Suas despesas fixas consomem " + pct(r.fixasPct) + " do faturamento.");
    res.textContent = info.join(" ");

    var nomeEl = modo === "servico" ? $("s-nome") : (modo === "alimento" ? $("a-nome") : $("p-nome"));
    var nome = nomeEl.value.trim() || { produto: "Seu produto", alimento: "Seu prato", servico: "Seu serviço", misto: "Seu projeto" }[modo];
    $("r-nome").textContent = nome;
    escreverPreco($("r-preco"), r.preco);
    var rod;
    if (unitario()) rod = (modo === "alimento" ? "Preço por porção." : "Preço por unidade.") + (arredondar(r.preco) - r.preco > 0.004 ? " Para arredondar, use " + reais(arredondar(r.preco)) + "." : "");
    else if (modo === "servico") rod = "Preço do serviço. Sua hora sai por " + reais(r.horaVenda) + (n("s-material") > 0 ? ", sem material." : ".");
    else rod = "Equipamento " + reais(r.precoP) + " + instalação " + reais(r.precoS) + ".";
    $("r-rodape").textContent = rod;
    $("r-lucro").textContent = reais(r.preco * r.lucroPct);
    $("r-minimo").textContent = reais(r.minimo);
    $("r-markup").textContent = r.markup.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "×";
    $("r-markup-txt").textContent = "O preço é " + r.markup.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " vezes o custo " + (modo === "servico" ? "do serviço" : modo === "misto" ? "do projeto" : "da unidade") + ".";

    $("r-barra").innerHTML = barra(r.partes, r.preco);
    $("r-partes").innerHTML = lista(r.partes, r.preco);

    var atual = n("atual");
    $("r-atual-bloco").hidden = !(atual > 0);
    if (atual > 0) $("r-atual").innerHTML = "Cobrando " + reais(atual) + ", " + frasePreco(atual, r);

    var d = Math.min(99, Math.max(0, descPct)), pd = r.preco * (1 - d / 100), ld = r.lucroEm(pd);
    $("desconto").value = Math.round(d);
    if (document.activeElement !== $("d-inpct")) $("d-inpct").value = d.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    if (document.activeElement !== $("d-inrs")) $("d-inrs").value = (r.preco - pd).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $("d-preco").textContent = reais(pd); ultimoPreco = r.preco;
    var lucroBase = r.preco * r.lucroPct;
    $("d-texto").innerHTML = d === 0 ? "Mexa na régua para ver o efeito no seu lucro." :
      (ld > 0.004 && lucroBase > 0 ? "O lucro cai de " + reais(lucroBase) + " para <b class=\"cp-bom\">" + reais(ld) + "</b>, ou " + pct(1 - ld / lucroBase, 0) + " a menos." :
       "Com esse desconto, " + frasePreco(pd, r));
    var imp = r.partes.filter(function (p) { return p[0] === "Impostos"; })[0][1] / r.preco;
    var dPartes = r.partes.filter(function (p) { return ["Taxas e comissões", "Impostos", "Lucro"].indexOf(p[0]) < 0; }).map(function (p) { return p.slice(); });
    dPartes.push(["Taxas e comissões", pd * (r.v - imp) + r.taxaFixa, 4], ["Impostos", pd * imp, 5]);
    if (ld > 0.004) dPartes.push(["Lucro", ld, 6]);
    var tot = Math.max(pd, pd - ld);
    $("d-barra").innerHTML = barra(dPartes, tot) + (ld < -0.004 ? "<i style=\"flex:" + (-ld) / tot + " 1 0;background:repeating-linear-gradient(45deg,#a8323e 0 4px,#fff 4px 7px)\"></i>" : "");
    $("d-partes").innerHTML = lista(dPartes, pd) + (ld < -0.004 ? "<li class=\"cp-total cp-ruim\"><i style=\"background:#a8323e\"></i><span>Prejuízo</span><span>" + reais(-ld) + "</span><em></em></li>" : "");
    var dmax = Math.max(0, Math.floor((1 - r.minimo / r.preco) * 100) / 100);
    if (dmax <= 0) $("d-max").innerHTML = "Com esse lucro, <b>qualquer desconto dá prejuízo</b>. O preço não pode ficar abaixo de " + reais(r.minimo) + ".";
    else $("d-max").innerHTML = "Desconto máximo sem prejuízo: <b>" + pct(dmax, 0) + "</b>, ou " + reais(r.preco * dmax) + ". O preço não pode ficar abaixo de " + reais(r.minimo) + ": abaixo disso, você paga para vender.";

    var ing = r.custoTotal * (1 + r.soma);
    $("r-erro-bloco").hidden = r.soma < 0.05;
    $("r-comum").innerHTML = "Somar " + pct(r.soma) + " ao custo daria " + reais(ing) + ". Nesse preço, " + frasePreco(ing, r);

    var vis = r.partes.filter(function (p) { return p[1] > 0.004; });
    resumo = nome + "\nPreço calculado: " + reais(r.preco) + (modo === "misto" ? " (equipamento " + reais(r.precoP) + " + instalação " + reais(r.precoS) + ")" : "") +
      "\nPreço mínimo, sem lucro: " + reais(r.minimo) + "\n" +
      vis.map(function (p) { return p[0] + ": " + reais(p[1]) + " (" + pct(p[1] / r.preco) + ")"; }).join("\n") +
      (atual > 0 ? "\nPreço de hoje: " + reais(atual) : "");
    $("whats").href = "https://wa.me/" + WHATS + "?text=" + encodeURIComponent(MSG + "\n\n" + resumo);
    $("sh-res").href = "https://wa.me/?text=" + encodeURIComponent("Calculei meu preço na calculadora de precificação da Conplena:\n\n" + resumo + "\n\nCalcule o seu: " + URL_CALC);
  }

  function novoIngrediente(nome, valor) {
    var d = document.createElement("div");
    d.className = "cp-ingr-linha";
    d.innerHTML = "<div class=\"cp-entrada\"><input class=\"cp-ingr-nome\" type=\"text\" maxlength=\"40\" placeholder=\"Ingrediente\" aria-label=\"Ingrediente\"></div>" +
      "<div class=\"cp-entrada\"><span>R$</span><input class=\"cp-ingr-valor\" data-num=\"R$\" type=\"text\" inputmode=\"decimal\" aria-label=\"Valor do ingrediente\"></div>" +
      "<button type=\"button\" class=\"cp-ingr-tirar\" aria-label=\"Tirar ingrediente\">×</button>";
    d.querySelector(".cp-ingr-nome").value = nome || "";
    d.querySelector(".cp-ingr-valor").value = valor || "";
    $("ingr").appendChild(d);
    return d;
  }

  function preencherAtividades() {
    $("ativ-s").innerHTML = GRUPOS.map(function (g) {
      return "<optgroup label=\"" + g[0] + "\">" + g[1].map(function (a) { var i = idxAtiv(a[1]); return "<option value=\"" + i + "\">" + a[1] + "</option>"; }).join("") + "</optgroup>";
    }).join("");
  }

  function trocar(novo, foco) {
    modo = novo;
    ["produto", "alimento", "servico", "misto"].forEach(function (m) {
      var a = $("aba-" + m), sel = m === novo;
      a.setAttribute("aria-selected", sel); a.tabIndex = sel ? 0 : -1; if (sel && foco) a.focus();
    });
    $("form").setAttribute("aria-labelledby", "cp-aba-" + novo);
    $("sub").textContent = SUB[novo];
    app.querySelectorAll("[data-modos]").forEach(function (e) { e.hidden = e.dataset.modos.split(" ").indexOf(novo) < 0; });
    $("lg-produto").textContent = novo === "misto" ? "O equipamento ou produto" : "Quanto o produto custa para você";
    if (novo === "misto") { $("lg-hora").textContent = "Quanto custa a hora da sua equipe"; $("lg-servico").textContent = "A instalação"; $("lb-duracao").textContent = "Horas de instalação"; $("lb-material").textContent = "Material da instalação e deslocamento"; }
    if (novo === "servico") { $("lg-hora").textContent = "Quanto custa a sua hora"; $("lg-servico").textContent = "O serviço que você quer precificar"; $("lb-duracao").textContent = "Horas para fazer o serviço"; $("lb-material").textContent = "Material e deslocamento"; }
    $("lb-nome").textContent = novo === "misto" ? "Nome do projeto (opcional)" : "Nome do produto (opcional)";
    $("lb-ativ-s").textContent = novo === "misto" ? "Qual é o serviço de instalação" : "Qual é o seu serviço";
    if (!limpo) Object.keys(EXEMPLOS[novo]).forEach(function (k) {
      var v = $(k).value, ex = Object.keys(EXEMPLOS).some(function (m) { return EXEMPLOS[m][k] === v; });
      if (!v || ex) $(k).value = EXEMPLOS[novo][k];
    });
    if (temServ()) $("ativ-s").value = ATIV_S_PADRAO[novo];
    var pf = $("regime").querySelector("option[value=pf]");
    pf.disabled = novo !== "servico"; pf.hidden = novo !== "servico";
    if (novo !== "servico" && $("regime").value === "pf") $("regime").value = "simples";
    mostrar();
  }

  // Início
  preencherAtividades();
  INGR_EX.forEach(function (i) { novoIngrediente(i[0], i[1]); });
  app.querySelectorAll("[data-num]").forEach(function (c) { c.type = "text"; c.inputMode = "decimal"; });
  app.addEventListener("focusout", function (e) {
    var c = e.target;
    if (!c.dataset || c.dataset.num !== "R$") return;
    var v = ler(c.value);
    if (c.value.trim() && !isNaN(v)) c.value = v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  app.addEventListener("input", function (e) {
    var t = e.target, v;
    if (t === $("desconto")) descPct = +t.value;
    else if (t === $("d-inpct")) { v = ler(t.value); if (!isNaN(v)) descPct = v; }
    else if (t === $("d-inrs")) { v = ler(t.value); if (!isNaN(v) && ultimoPreco > 0) descPct = v / ultimoPreco * 100; }
    mostrar();
  });
  app.addEventListener("change", mostrar);
  $("ativ-s").addEventListener("change", function () { if (temServ()) ATIV_S_PADRAO[modo] = +$("ativ-s").value; });
  $("add-ingr").addEventListener("click", function () { novoIngrediente().querySelector(".cp-ingr-nome").focus(); mostrar(); });
  $("ingr").addEventListener("click", function (e) {
    if (!e.target.classList.contains("cp-ingr-tirar")) return;
    e.target.parentNode.remove();
    if (!$("ingr").children.length) novoIngrediente();
    mostrar();
  });
  // Exemplos que mudam com o regime: [outros, MEI]
  var EX_REG = { "fat": ["25.000,00", "5.000,00"], "p-fixas": ["5.000,00", "800,00"] };
  $("regime").addEventListener("change", function () {
    var mei = ehMei($("regime").value);
    Object.keys(EX_REG).forEach(function (k) {
      var v = $(k).value;
      if (EX_REG[k].indexOf(v) >= 0 || !v && !limpo) $(k).value = EX_REG[k][mei ? 1 : 0];
    });
    mostrar();
  });
  var ABAS = ["produto", "alimento", "servico", "misto"];
  ABAS.forEach(function (m, i) {
    $("aba-" + m).addEventListener("click", function () { trocar(m); });
    $("aba-" + m).addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); trocar(ABAS[(i + 1) % 4], true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); trocar(ABAS[(i + 3) % 4], true); }
    });
  });
  $("limpar").addEventListener("click", function () {
    limpo = true;
    $("form").querySelectorAll("input[type=text]").forEach(function (c) { c.value = ""; });
    $("ingr").innerHTML = ""; novoIngrediente(); novoIngrediente();
    $("exemplo-texto").textContent = "Preencha com os seus números.";
    mostrar();
    $(modo === "servico" ? "s-ganho" : modo === "alimento" ? "a-nome" : "p-nome").focus();
  });
  $("mini").addEventListener("click", function () {
    var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("resultado").scrollIntoView({ behavior: calmo ? "auto" : "smooth" });
    $("resultado").focus({ preventScroll: true });
  });
  $("copiar").addEventListener("click", function () {
    var b = $("copiar");
    function aviso(t) { b.textContent = t; setTimeout(function () { b.textContent = "Copiar resumo"; }, 2500); }
    function antigo() {
      var a = document.createElement("textarea"); a.value = resumo; a.style.position = "fixed"; a.style.opacity = "0";
      document.body.appendChild(a); a.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      a.remove(); aviso(ok ? "Resumo copiado" : "Não foi possível copiar");
    }
    if (navigator.clipboard) navigator.clipboard.writeText(resumo).then(function () { aviso("Resumo copiado"); }, antigo); else antigo();
  });
  $("sh-wa").href = "https://wa.me/?text=" + encodeURIComponent(TXT_CALC + " " + URL_CALC);
  $("sh-fb").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(URL_CALC);
  $("sh-li").href = "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(URL_CALC);
  function copiarLink(msg) {
    var a = $("sh-aviso");
    function ok() { a.textContent = msg; setTimeout(function () { a.textContent = ""; }, 4000); }
    if (navigator.clipboard) navigator.clipboard.writeText(URL_CALC).then(ok, function () {}); else ok();
  }
  function compartilhar(msg) {
    if (navigator.share) { navigator.share({ title: "Calculadora de precificação", text: TXT_CALC, url: URL_CALC }).catch(function () {}); return; }
    copiarLink(msg);
  }
  $("sh-ig").addEventListener("click", function () { compartilhar("Link copiado. Cole no Instagram."); });
  $("sh-link").addEventListener("click", function () { copiarLink("Link copiado."); });
  window.addEventListener("resize", mostrar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mostrar);
  trocar("produto");
})();
