(function () {
  "use strict";
  var WHATS = "5567998360504";
  var MSG = "Olá! Usei a calculadora de precificação do site da Conplena e quero revisar meus preços.";
  var URL_CALC = "https://conplena.com.br/calculadora-de-precificacao.html";
  var TXT_CALC = "Calculadora de precificação grátis da Conplena: descubra o preço certo do seu produto ou serviço, com custos, impostos e lucro na conta.";

  // Valores oficiais de 2026. Atualizar em 2027.
  var DAS_MEI = { comercio: 82.05, industria: 82.05, servico: 86.05, ambos: 87.05 }; // 5% de R$ 1.621 + ICMS R$ 1 e/ou ISS R$ 5
  var LIMITE_MEI = 81000;
  var SM = 1621, TETO = 8475.55;                       // salário mínimo e teto do INSS em 2026
  var IR = [[2428.80, 0, 0], [2826.65, 7.5, 182.16], [3751.05, 15, 394.16], [4664.68, 22.5, 675.49], [Infinity, 27.5, 908.73]];
  var CPP = 0.20;
  // Lucro Presumido: presunção (Lei 9.249, arts. 15 e 20), IRPJ 15% + adicional de 10% sobre o lucro presumido acima de R$ 20 mil por mês,
  // CSLL 9%, PIS 0,65% e Cofins 3%. LC 224/2025: presunção 10% maior sobre a receita que passa de R$ 5 milhões por ano.
  var PRES = { produto: { irpj: 0.08, csll: 0.12 }, servico: { irpj: 0.32, csll: 0.32 } };
  var LIM_LC224 = 5000000, LIM_ADIC = 20000;                                      // INSS da empresa sobre o pró-labore (Lucro Presumido e Anexo IV)

  // Simples Nacional: LC 123/2006, anexos I a V
  var LIMITES = [180000, 360000, 720000, 1800000, 3600000, 4800000];
  var ANEXOS = {
    I:   { aliq: [4, 7.3, 9.5, 10.7, 14.3, 19],     ded: [0, 5940, 13860, 22500, 87300, 378000] },
    II:  { aliq: [4.5, 7.8, 10, 11.2, 14.7, 30],    ded: [0, 5940, 13860, 22500, 85500, 720000] },
    III: { aliq: [6, 11.2, 13.5, 16, 21, 33],       ded: [0, 9360, 17640, 35640, 125640, 648000] },
    IV:  { aliq: [4.5, 9, 10.2, 14, 22, 33],        ded: [0, 8100, 12420, 39780, 183780, 828000] },
    V:   { aliq: [15.5, 18, 19.5, 20.5, 23, 30.5],  ded: [0, 4500, 9900, 17100, 62100, 540000] }
  };
  var PARTILHA_I = { icms: [34, 34, 33.5, 33.5, 33.5, 0], piscofins: [15.5, 15.5, 15.5, 15.5, 15.5, 34.4] };
  // Serviços: [anexo, nome, pode ser MEI]. FR = Fator R (Anexo III ou V). X = não pode ser do Simples.
  var GRUPOS = [
    ["Beleza e bem-estar", [["III", "Salão de beleza, barbearia ou manicure", 1], ["III", "Clínica de estética", 1], ["III", "Academia, personal ou estúdio de pilates", 1], ["III", "Tatuagem e piercing", 1]]],
    ["Saúde", [["FR", "Medicina ou clínica médica", 0], ["FR", "Odontologia", 0], ["FR", "Psicologia ou terapias", 0], ["FR", "Nutrição ou fonoaudiologia", 0], ["III", "Fisioterapia", 0], ["FR", "Veterinária", 0], ["FR", "Laboratório de análises", 0], ["FR", "Cuidador de idosos e enfermagem", 1]]],
    ["Educação", [["III", "Escola, creche ou cursos", 1], ["III", "Aulas particulares ou idiomas", 1], ["III", "Autoescola", 1]]],
    ["Reparos, instalação e transporte", [["III", "Oficina mecânica ou funilaria", 1], ["III", "Conserto e manutenção de aparelhos", 1], ["III", "Instalação de aparelhos (ar-condicionado, câmeras, portões)", 1], ["III", "Transporte, frete e entregas na cidade", 1], ["III", "Banho e tosa (pet)", 1], ["III", "Lavanderia", 1], ["III", "Lava-jato e estética automotiva", 1], ["III", "Eletricista, encanador e pequenos reparos (fora de obra)", 1], ["III", "Costura, ajustes e consertos de roupa", 1], ["III", "Locação de equipamentos, brinquedos ou andaimes", 1]]],
    ["Obras, limpeza e terceirização", [["IV", "Construção, reforma ou obras", 1], ["IV", "Instalação em obra: elétrica, hidráulica ou energia solar", 1], ["IV", "Limpeza e conservação", 1], ["IV", "Vigilância e segurança", 0], ["IV", "Terceirização de limpeza, portaria ou vigilância", 0], ["X", "Outra terceirização de mão de obra", 0]]],
    ["Profissionais e técnicos", [["FR", "Engenharia ou arquitetura", 0], ["FR", "Topografia e agrimensura", 0], ["FR", "Tecnologia e software", 0], ["FR", "Publicidade, marketing ou design", 0], ["FR", "Consultoria", 0], ["FR", "Despachante", 0], ["FR", "Representação comercial", 0], ["IV", "Advocacia", 0], ["III", "Escritório de contabilidade", 0], ["III", "Corretagem de imóveis ou de seguros", 0], ["III", "Fotografia e filmagem", 1], ["III", "Agência de viagens", 1], ["III", "Imobiliária (administração de imóveis)", 0], ["III", "Gráfica e comunicação visual sob encomenda", 1], ["III", "Eventos, festas e decoração", 1], ["III", "Hotel e pousada", 1]]],
    ["Outros", [["III", "Outros serviços em geral", 1], ["FR", "Outros serviços técnicos ou profissionais", 0]]]
  ];
  var ATIV_S = [];
  GRUPOS.forEach(function (g) { g[1].forEach(function (a) { ATIV_S.push(a); }); });
  function idxAtiv(nome) { for (var i = 0; i < ATIV_S.length; i++) if (ATIV_S[i][1] === nome) return i; return 0; }
  var ATIV_S_PADRAO = { servico: idxAtiv("Conserto e manutenção de aparelhos"), misto: idxAtiv("Instalação de aparelhos (ar-condicionado, câmeras, portões)") };
  var CORES = ["#13253F", "#4A6283", "#A9B6C8", "#E2D6C6", "#C9B39C", "#7A5A45", "#B8734C", "#6E8AA8"];
  var SUB = {
    produto: "Você revende ou fabrica produtos.",
    alimento: "Ficha técnica: ingredientes, rendimento e embalagem.",
    servico: "Você cobra pelo seu trabalho.",
    misto: "Você vende o produto e cobra a instalação, como ar-condicionado, energia solar ou móveis planejados."
  };
  var EXEMPLOS = {
    produto: { "p-nome": "Camiseta básica", "p-custo": "35,00", "p-frete": "2,00", "p-emb": "3,00", "p-mo": "" },
    alimento: { "a-nome": "Marmita de frango", "a-porcoes": "10", "a-emb": "1,50" },
    servico: { "s-nome": "Serviço de manutenção", "s-duracao": "3", "s-material": "50,00", "s-desloc": "10,00" },
    misto: { "p-nome": "Ar-condicionado instalado", "p-custo": "2.200,00", "p-frete": "80,00", "p-mo": "", "s-duracao": "4", "s-material": "130,00", "s-desloc": "20,00" }
  };
  var INGR_EX = [["Arroz", "6,00"], ["Feijão", "4,00"], ["Frango", "18,00"], ["Legumes e salada", "6,00"], ["Temperos e óleo", "3,00"]];
  // Exemplos que mudam entre empresa (Simples, Presumido) e MEI ou pessoa física: [empresa, MEI/PF]
  var EX_REG = { "fat": ["25.000,00", "5.000,00"], "fixas": ["3.000,00", "800,00"], "lucro-m": ["2.000,00", "4.000,00"] };

  // Como o prestador cobra. Sugestão pela atividade; a pessoa pode trocar.
  var POR_HORA = ["Advocacia", "Consultoria", "Escritório de contabilidade", "Engenharia ou arquitetura", "Tecnologia e software", "Publicidade, marketing ou design", "Aulas particulares ou idiomas", "Cuidador de idosos e enfermagem", "Outros serviços técnicos ou profissionais", "Representação comercial"];
  var POR_ATEND = ["Salão de beleza, barbearia ou manicure", "Clínica de estética", "Academia, personal ou estúdio de pilates", "Tatuagem e piercing", "Medicina ou clínica médica", "Odontologia", "Psicologia ou terapias", "Nutrição ou fonoaudiologia", "Fisioterapia", "Veterinária", "Laboratório de análises", "Autoescola", "Banho e tosa (pet)", "Lava-jato e estética automotiva"];
  function cobraPadrao(nome) { return POR_HORA.indexOf(nome) >= 0 ? "hora" : (POR_ATEND.indexOf(nome) >= 0 ? "atendimento" : "servico"); }
  var DUR_PADRAO = { atendimento: "60", servico: "3" };

  var modo = null, resumo = "", limpo = false, descPct = 10, ultimoPreco = 0, margemEm = "pct", cobraAnt = "servico", cobraManual = false;
  var app = document.getElementById("cp-app");
  function $(id) { return document.getElementById("cp-" + id); }
  function reais(v) { return "R$\u00a0" + (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(v, c) { return (Math.abs(v) < 0.0005 ? 0 : v * 100).toLocaleString("pt-BR", { maximumFractionDigits: c === undefined ? 1 : c }) + "%"; }
  function qtd(v) { return Math.max(0, Math.ceil(v - 0.01)); }
  function inteiro(v) { return qtd(v).toLocaleString("pt-BR"); }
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
  function ehEmpresa(r) { return r !== "mei" && r !== "pf"; }
  function fabrica() { return $("tipo-fab").checked; }
  function cobra() { return modo === "misto" ? "servico" : $("s-cobra").value; }
  function atividade() { return ATIV_S[+$("ativ-s").value]; }
  // O tipo de MEI sai do que a pessoa faz
  function tipoMei() {
    if (modo === "servico") return "servico";
    if (modo === "misto") return "ambos";
    if (modo === "alimento") return $("ativ-a").value === "II" ? "industria" : "comercio";
    return fabrica() ? "industria" : "comercio";
  }

  function faixa(rbt12) { for (var i = 0; i < LIMITES.length; i++) if (rbt12 <= LIMITES[i]) return i; return -1; }
  function aliquotaSimples(anexo, rbt12) {
    var a = ANEXOS[anexo];
    if (rbt12 <= 0) return a.aliq[0] / 100;
    var i = faixa(rbt12);
    return i < 0 ? null : (rbt12 * a.aliq[i] / 100 - a.ded[i]) / rbt12;
  }
  function caixasST() { return (modo === "produto" || modo === "misto") && !fabrica() && ($("regime").value === "simples" || $("regime").value === "presumido"); }
  function ajusteST(aliq, rbt12) {
    var i = Math.max(0, faixa(rbt12)), red = 0;
    if ($("st").checked) red += PARTILHA_I.icms[i];
    if ($("mono").checked) red += PARTILHA_I.piscofins[i];
    return aliq * (1 - red / 100);
  }
  function anexoServico(fat) {
    var v = atividade()[0];
    if (v !== "FR") return { anexo: v };
    var fr = fat > 0 ? n("folha") / fat : 0;
    return { anexo: fr >= 0.28 ? "III" : "V", fr: fr };
  }
  function anexoProduto() { return modo === "alimento" ? $("ativ-a").value : (fabrica() ? "II" : "I"); }
  // Pessoa física: INSS (20% ou 11%, até o teto) e Imposto de Renda do mês (carnê-leão), sobre o que entra no mês
  function pfDetalhe(g, despesas) {
    var inss = ($("pf-cli").value === "empresas" ? 0.11 : 0.2) * Math.min(Math.max(g, SM), TETO);
    var base = Math.max(0, g - inss - despesas), ir = 0;
    for (var i = 0; i < IR.length; i++) if (base <= IR[i][0]) { ir = Math.max(0, base * IR[i][1] / 100 - IR[i][2]); break; }
    var red = g <= 5000 ? 312.89 : (g <= 7350 ? 978.62 - 0.133145 * g : 0);
    ir = Math.max(0, ir - Math.max(0, red));
    return { g: g, inss: inss, ir: ir, aliq: (inss + ir) / g };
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

    var regime = $("regime").value, emp = ehEmpresa(regime), fat = n("fat"), das = regime === "mei" ? DAS_MEI[tipoMei()] : 0;
    var impP = 0, impS = 0, info = {}, anexoS = null, pres = null;
    // ws = parte do faturamento que vem de serviços (para o adicional do IRPJ)
    function presumido(ws) {
      var F = fat, ano = F * 12, k = ano > LIM_LC224 ? 1 + 0.1 * (ano - LIM_LC224) / ano : 1;
      var mono = caixasST() && $("mono").checked, st = caixasST() && $("st").checked;
      var irP = 0.15 * PRES.produto.irpj, csP = 0.09 * PRES.produto.csll, irS = 0.15 * PRES.servico.irpj, csS = 0.09 * PRES.servico.csll;
      var base = F * (ws * PRES.servico.irpj + (1 - ws) * PRES.produto.irpj) * k;
      var ad = F > 0 ? 0.10 * Math.max(0, base - LIM_ADIC) / F : 0;
      var pc = mono ? 0 : 0.0365, icms = st ? 0 : n("icms") / 100, iss = n("iss") / 100;
      return { k: k, ad: ad, irP: irP, csP: csP, irS: irS, csS: csS, mono: mono, st: st, icms: icms, iss: iss, ws: ws,
        impP: (irP + csP) * k + ad + pc + icms, impS: (irS + csS) * k + ad + 0.0365 + iss };
    }
    if (regime === "simples") {
      if (temProd()) { impP = aliquotaSimples(anexoProduto(), fat * 12); if (impP !== null && caixasST()) impP = ajusteST(impP, fat * 12); }
      if (temServ()) {
        var as = anexoServico(fat); info.anexoS = anexoS = as.anexo; info.fr = as.fr;
        if (as.anexo === "X") return erro("Essa atividade não pode ser do Simples", "A cessão de mão de obra só é permitida no Simples para limpeza, vigilância e obras. Escolha Lucro Presumido.");
        impS = aliquotaSimples(as.anexo, fat * 12);
      }
      if (impP === null || impS === null) return erro("Faturamento acima do Simples", "O limite do Simples Nacional é de R$ 4,8 milhões por ano. Escolha Lucro Presumido.");
    } else if (regime === "presumido") {
      pres = presumido(modo === "servico" ? 1 : (modo === "misto" ? 0.5 : 0));
      impP = pres.impP; impS = pres.impS;
    } else if (regime === "aliq") {
      impP = impS = n("aliq") / 100;
    }

    // Passo 3: o mês
    var PL = emp ? n("pl") : 0;
    var enc = emp && (regime === "presumido" || anexoS === "IV") ? CPP * PL : 0;
    var fixasEmp = n("fixas") + das + enc;            // despesas da empresa, sem o pró-labore
    var fixasM = fixasEmp + PL;                         // tudo o que sai todo mês
    var lucroM = unitario() ? 0 : n("lucro-m");         // serviço: lucro (empresa) ou ganho (MEI e PF) por mês

    var taxas = (n("cartao") + n("comissao") + (unitario() ? n("market") : 0)) / 100;
    var taxaFixa = n("taxafixa");                        // produto: tarifa por venda; serviço: tarifa por cobrança (boleto, link)
    var margem = temProd() && margemEm === "pct" ? n("margem") / 100 : 0;
    var lucroR = temProd() && margemEm === "reais" ? n("margem-r") : 0;     // lucro em reais por unidade
    var partes = [], preco, custoDireto, impostos, precoP = 0, precoS = 0, varUnit = 0, cap = null, unidade;
    function naoFecha(soma, fx) {
      return erro("Essa conta não fecha", "Impostos, taxas" + (fx ? ", despesas do mês" : "") + " e lucro somam " + pct(soma, 0) + " do preço. " +
        (fx > 0.5 ? "Suas despesas do mês consomem " + pct(fx, 0) + " do faturamento. Reveja esses valores." : "Reduza algum percentual."));
    }

    var H = 0, dur = 0, mat = 0, desl = 0;
    if (temServ()) {
      if (n("s-dias") > 31 || n("s-horas") > 24) return erro("Confira os dias e as horas", "O mês tem até 31 dias e o dia tem 24 horas.");
      H = n("s-pessoas") * n("s-dias") * n("s-horas") * $("s-aprov").value / 100;
      if (H <= 0) return erro("Informe as horas de trabalho", "Preencha pessoas, dias por mês e horas por dia.");
      var cb = cobra();
      dur = cb === "hora" ? 1 : (cb === "atendimento" ? n("s-duracao") / 60 : n("s-duracao"));
      mat = cb === "hora" ? 0 : n("s-material"); desl = cb === "hora" ? 0 : n("s-desloc");
      if (dur <= 0) return erro(cb === "atendimento" ? "Informe o tempo do atendimento" : "Informe o tempo do serviço", cb === "atendimento" ? "Preencha quantos minutos dura cada atendimento." : "Preencha quantas horas o serviço leva.");
    }

    if (unitario()) {
      var base;
      if (modo === "alimento") {
        var porc = n("a-porcoes"), ing = somaIngredientes();
        if (ing <= 0) return erro("Informe os ingredientes", "Coloque o valor gasto com cada ingrediente para fazer a receita toda.");
        if (porc <= 0) return erro("Informe o rendimento", "Preencha quantas porções a receita rende.");
        base = ing / porc + n("a-emb");
        partes.push(["Ingredientes e embalagem", base, 0]);
        unidade = ["porção", "porções"];
      } else {
        if (n("p-custo") <= 0) return erro(fabrica() ? "Informe a matéria-prima" : "Informe o custo do produto", fabrica() ? "Preencha quanto custa o material de uma unidade." : "Preencha quanto você paga por uma unidade ao fornecedor.");
        base = n("p-custo") + n("p-frete") + n("p-emb") + (fabrica() ? n("p-mo") : 0);
        partes.push(["Custo do produto", base, 0]);
        unidade = ["unidade", "unidades"];
      }
      if (fixasM > 0 && fat <= 0) return erro("Informe o faturamento médio", "Ele é usado para dividir as despesas do mês entre as vendas.");
      var fxE = fixasM > 0 ? fixasEmp / fat : 0, fxP = fixasM > 0 ? PL / fat : 0;
      if (impP + taxas + fxE + fxP + margem >= 0.99) return naoFecha(impP + taxas + fxE + fxP + margem, fxE + fxP);
      preco = (base + taxaFixa + lucroR) / (1 - impP - taxas - fxE - fxP - margem);
      if (lucroR > 0) margem = lucroR / preco;
      impostos = preco * impP; custoDireto = base; varUnit = base + taxaFixa;
      if (PL > 0) partes.push(["Pró-labore", preco * fxP, 1]);
      partes.push(["Despesas fixas", preco * fxE, 2], ["Taxas e comissões", preco * taxas + taxaFixa, 4], ["Impostos", impostos, 5], [emp ? "Lucro" : "Seu ganho", preco * margem, 6]);
    } else {
      // Despesas, pró-labore e lucro do mês divididos pelas horas de atendimento
      var fxH = fixasEmp / H, plH = PL / H, luH = lucroM / H, pfd = null;
      if (regime === "pf") {
        // O imposto da pessoa física depende do que ela vai receber com o preço novo: a conta é repetida até estabilizar
        var R = Math.max(SM, n("fixas") + lucroM);
        for (var k = 0; k < 60; k++) {
          pfd = pfDetalhe(R, n("fixas")); impS = pfd.aliq;
          if (impS + taxas >= 0.99) break;
          var pS = ((fxH + luH) * dur + mat + desl + taxaFixa) / (1 - impS - taxas), R2 = pS * H / dur;
          if (Math.abs(R2 - R) < 0.001) { R = R2; break; }
          R = R2;
        }
        pfd = pfDetalhe(R, n("fixas")); impS = pfd.aliq;
      }
      if (impS + taxas >= 0.99) return naoFecha(impS + taxas, 0);
      precoS = ((fxH + plH + luH) * dur + mat + desl + taxaFixa) / (1 - impS - taxas);
      var baseP = 0;
      if (modo === "misto") {
        if (n("p-custo") <= 0) return erro("Informe o custo do equipamento", "Preencha quanto custa o produto que você vai instalar.");
        baseP = n("p-custo") + n("p-frete") + (fabrica() ? n("p-mo") : 0);
        if (impP + taxas + margem >= 0.99) return naoFecha(impP + taxas + margem, 0);
        var margem0 = margem;
        precoP = (baseP + lucroR) / (1 - impP - taxas - margem0);
        if (regime === "presumido") {
          // O adicional do IRPJ depende de quanto do faturamento é serviço: a conta é repetida até estabilizar
          for (var it = 0; it < 30; it++) {
            pres = presumido(precoS / (precoP + precoS)); impP = pres.impP; impS = pres.impS;
            if (impP + taxas + margem0 >= 0.99 || impS + taxas >= 0.99) return naoFecha(Math.max(impP + margem0, impS) + taxas, 0);
            precoS = ((fxH + plH + luH) * dur + mat + desl + taxaFixa) / (1 - impS - taxas);
            precoP = (baseP + lucroR) / (1 - impP - taxas - margem0);
          }
        }
        if (lucroR > 0) margem = lucroR / precoP;
        partes.push(["Equipamento", baseP, 0]);
      }
      preco = precoP + precoS; impostos = precoP * impP + precoS * impS;
      custoDireto = baseP + (fxH + plH) * dur + mat + desl; varUnit = baseP + mat + desl + taxaFixa;
      cap = H / dur;
      unidade = modo === "misto" ? ["projeto", "projetos"] : { hora: ["hora", "horas"], atendimento: ["atendimento", "atendimentos"], servico: ["serviço", "serviços"] }[cobra()];
      if (PL > 0) partes.push(["Pró-labore", plH * dur, 1]);
      partes.push(["Despesas fixas", fxH * dur, 2], ["Material", mat, 3], ["Deslocamento", desl, 7],
        ["Taxas e comissões", preco * taxas + taxaFixa, 4], ["Impostos", impostos, 5], [emp || modo === "misto" ? "Lucro" : "Seu ganho", luH * dur + precoP * margem, 6]);
    }
    var v = taxas + impostos / preco, C = 0;
    partes.forEach(function (p) { if (["Taxas e comissões", "Impostos", "Lucro", "Seu ganho"].indexOf(p[0]) < 0) C += p[1]; });
    C += taxaFixa;
    var lucroUn = partes.filter(function (p) { return p[0] === "Lucro" || p[0] === "Seu ganho"; })[0][1];
    return {
      preco: preco, precoP: precoP, precoS: precoS, minimo: C / (1 - v), partes: partes, regime: regime, emp: emp, v: v, C: C, taxaFixa: taxaFixa,
      margem: margem, lucroProd: (modo === "misto" ? precoP : preco) * margem,
      impP: impP, impS: impS, info: info, fat: fat, das: das, enc: enc, PL: PL, lucroM: lucroM, fixasM: fixasM, lucroUn: lucroUn,
      varUnit: varUnit, cap: cap, unidade: unidade, markup: preco / custoDireto, mat: mat, desl: desl,
      pres: pres, horaVenda: temServ() ? (precoS - mat - desl - taxaFixa) / dur : 0, dur: dur, pfd: temServ() ? pfd : null, anexoS: anexoS, soma: 1 - C / preco,
      lucroEm: function (p) { return p * (1 - v) - C; },
      contrib: function (p) { return p * (1 - v) - varUnit; }
    };
  }

  function ganhoTxt(r) { return r.emp || modo === "misto" ? "lucro" : "ganho"; }
  function frasePreco(p, r) {
    var l = r.lucroEm(p);
    return Math.abs(l) < 0.005 ? "não sobra " + ganhoTxt(r) + " nem falta dinheiro." :
      l > 0 ? "sobram <b class=\"cp-bom\">" + reais(l) + "</b> de " + ganhoTxt(r) + ", ou " + pct(l / p) + " do preço." :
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
      return "<li" + (p[0] === "Lucro" || p[0] === "Seu ganho" ? " class=\"cp-total\"" : "") + "><i style=\"background:" + CORES[p[2]] + "\"></i><span>" + p[0] + "</span><span>" + reais(p[1]) + "</span><em>" + pct(p[1] / total) + "</em></li>";
    }).join("");
  }
  function barra(itens, total) {
    return itens.filter(function (p) { return p[1] > 0.004; }).map(function (p) { return "<i style=\"flex:" + p[1] / total + " 1 0;background:" + CORES[p[2]] + "\"></i>"; }).join("");
  }
  function linhaMeta(txt, q, u, valor) {
    return "<div class=\"cp-meta-linha\"><span>" + txt + "</span><b>" + q + " " + u + "</b><em>" + valor + "</em></div>";
  }
  // Meta do mês: quantas vendas pagam as contas e quantas chegam ao que a pessoa quer
  function meta(r, preco) {
    var c = r.contrib(preco), u = r.unidade;
    if (unitario()) return metaUnidade(r, preco, c);
    var alvo = r.emp ? "ter " + reais(r.lucroM) + " de lucro" : "ganhar " + reais(r.lucroM);
    if (c <= 0.004) return "<p class=\"cp-nota cp-ruim\">Com esse preço, cada venda não paga nem os próprios custos. Não existe quantidade que feche a conta.</p>";
    var n0 = r.fixasM / c, n1 = (r.fixasM + r.lucroM) / c, html = "";
    // A meta principal é o faturamento; a quantidade vale se a pessoa vendesse só este item
    html += linhaMeta("Para pagar as contas do mês", reais(n0 * preco), "", "cerca de " + inteiro(n0) + " " + (qtd(n0) === 1 ? u[0] : u[1]) + "*");
    html += linhaMeta("Para " + alvo, reais(n1 * preco), "", "cerca de " + inteiro(n1) + " " + (qtd(n1) === 1 ? u[0] : u[1]) + "*");
    if (r.cap === null) {
      if (r.fat > 0) {
        var hoje = r.fat / preco;
        html += "<p class=\"cp-nota\">Hoje você fatura " + reais(r.fat) + " por mês, cerca de " + inteiro(hoje) + " " + u[1] + " nesse preço. " +
          (hoje + 1e-9 >= n1 ? "<b class=\"cp-bom\">Dá para chegar ao que você quer.</b>" : "<b class=\"cp-ruim\">Faltam cerca de " + inteiro(n1 - hoje) + " " + u[1] + " por mês.</b>") + "</p>";
      }
    } else {
      html += linhaMeta("O que o seu horário permite", reais(r.cap * preco), "", "cerca de " + inteiro(r.cap) + " " + (qtd(r.cap) === 1 ? u[0] : u[1]) + "*");
      if (n1 > r.cap + 0.01) html += capacidade();
      else html += "<p class=\"cp-nota\">Com o preço sugerido, o seu horário cheio leva ao que você quer. Cada " + u[0] + " a menos reduz o seu " + ganhoTxt(r) + ".</p>";
    }
    return html + notaSo(u);
  }
  // Produto: o lucro já está em cada unidade. A meta mostra o ponto de equilíbrio e o resultado com o faturamento de hoje.
  function metaUnidade(r, preco, c) {
    var u = r.unidade, pal = r.emp ? "lucro" : "ganho", html = "";
    if (c <= 0.004) return "<p class=\"cp-nota cp-ruim\">Com esse preço, cada venda não paga nem os próprios custos. Não existe quantidade que feche a conta.</p>";
    var n0 = r.fixasM / c;
    html += linhaMeta("Para pagar as contas do mês", reais(n0 * preco), "", "cerca de " + inteiro(n0) + " " + (qtd(n0) === 1 ? u[0] : u[1]) + "*");
    if (r.fat > 0) {
      var hoje = r.fat / preco, res = hoje * c - r.fixasM;
      html += linhaMeta("Com o faturamento de hoje", reais(r.fat), "", "cerca de " + inteiro(hoje) + " " + u[1] + "*");
      html += "<p class=\"cp-nota\">" + (res > 0.004 ? "Vendendo isso por mês nesse preço, sobram cerca de <b class=\"cp-bom\">" + reais(res) + "</b> de " + pal + " por mês." :
        "<b class=\"cp-ruim\">Vendendo isso por mês nesse preço, as contas não fecham: faltam cerca de " + reais(-res) + ".</b>") +
        " Cada " + u[0] + " a mais vendida acrescenta " + reais(c) + " ao seu " + pal + ", depois de pagar custos, impostos e taxas.</p>";
    }
    return html + notaSo(u);
  }
  // Quais impostos estão no preço
  function impostosHtml(r) {
    var regime = r.regime, linhas = [], notas = [], un = r.unidade[0];
    var pP = modo === "misto" ? r.precoP : (temProd() ? r.preco : 0), pS = r.precoS;
    function add(nome, v) { if (v > 0.004) { for (var i = 0; i < linhas.length; i++) if (linhas[i][0] === nome) { linhas[i][1] += v; return; } linhas.push([nome, v]); } }
    if (regime === "simples") {
      if (temProd()) add("DAS do Simples" + (modo === "misto" ? " no equipamento" : "") + " (Anexo " + anexoProduto() + ")", pP * r.impP);
      if (temServ()) add("DAS do Simples" + (modo === "misto" ? " na instalação" : "") + " (Anexo " + r.anexoS + ")", pS * r.impS);
      notas.push("O DAS junta numa guia só o IRPJ, a CSLL, o PIS, a Cofins, o INSS da empresa e o ICMS ou o ISS." + (r.anexoS === "IV" ? " No Anexo IV, o INSS da empresa fica fora do DAS." : "") +
        (caixasST() && ($("st").checked || $("mono").checked) ? " As partes já pagas na compra (" + [$("st").checked ? "ICMS" : "", $("mono").checked ? "PIS e Cofins" : ""].filter(Boolean).join(", ") + ") saem da conta." : ""));
    } else if (regime === "presumido") {
      var q = r.pres, st = q.st, mono = q.mono;
      if (temProd()) { add("IRPJ", pP * q.irP); add("CSLL", pP * q.csP); if (!mono) { add("PIS", pP * 0.0065); add("Cofins", pP * 0.03); } if (!st) add("ICMS", pP * q.icms); }
      if (temServ()) { add("IRPJ", pS * q.irS); add("CSLL", pS * q.csS); add("PIS", pS * 0.0065); add("Cofins", pS * 0.03); add("ISS", pS * q.iss); }
      add("Adicional do IRPJ", r.preco * q.ad);
      add("Acréscimo da LC 224/2025", (q.k - 1) * ((temProd() ? pP * (q.irP + q.csP) : 0) + (temServ() ? pS * (q.irS + q.csS) : 0)));
      notas.push("No Lucro Presumido, o IRPJ (15%) e a CSLL (9%) são calculados sobre uma parte do faturamento: " + (temProd() ? "8% e 12% na venda de produtos" : "") + (modo === "misto" ? "; " : "") + (temServ() ? "32% nos serviços" : "") + ". PIS e Cofins somam 3,65%." + (mono ? " No produto monofásico, PIS e Cofins já foram pagos na compra." : "") + (st ? " O ICMS já foi pago na compra (substituição tributária)." : ""));
      if (q.ad > 0) notas.push("Adicional do IRPJ: 10% sobre o lucro presumido que passa de R$ 20 mil por mês. Com o seu faturamento, equivale a " + pct(q.ad, 2) + " das vendas.");
      if (q.k > 1) notas.push("LC 224/2025: acima de R$ 5 milhões por ano, os percentuais de presunção sobem 10% sobre a parte que passa desse valor. A regra é questionada na Justiça, mas está em vigor.");
    } else if (regime === "aliq") {
      add("Impostos informados (" + pct(r.impP, 2) + ")", r.preco * r.impP);
    } else if (regime === "pf" && r.pfd) {
      add("INSS", pS * r.pfd.inss / r.pfd.g); add("Imposto de Renda", pS * r.pfd.ir / r.pfd.g);
      notas.push("Recebendo cerca de " + reais(r.pfd.g) + " por mês com esse preço, você paga cerca de " + reais(r.pfd.inss) + " de INSS (" + ($("pf-cli").value === "empresas" ? "11%, descontado pela empresa" : "20%, pelo carnê do INSS") + ", até o teto) e " + reais(r.pfd.ir) + " de Imposto de Renda (carnê-leão), já com a redução de 2026. O ISS da prefeitura não está incluído.");
    } else if (regime === "mei") {
      var t = tipoMei(), icms = t === "servico" ? 0 : 1, iss = t === "comercio" || t === "industria" ? 0 : 5;
      notas.push("No MEI o imposto é fixo: o DAS de " + reais(r.das) + " por mês, com " + reais(SM * 0.05) + " de INSS (5% do salário mínimo)" + (icms ? ", " + reais(icms) + " de ICMS" : "") + (iss ? ", " + reais(iss) + " de ISS" : "") + ". Ele já está nas despesas do mês, por isso não aparece como imposto em cada " + un + ".");
    }
    if (r.enc > 0) notas.push("Além disso, a empresa paga " + reais(r.enc) + " por mês de INSS sobre o pró-labore (20%). Esse valor já está nas despesas.");
    var html = linhas.length ? "<ul class=\"cp-partes\">" + linhas.map(function (l) { return "<li><i style=\"background:" + CORES[5] + "\"></i><span>" + l[0] + "</span><span>" + reais(l[1]) + "</span><em>" + pct(l[1] / r.preco) + "</em></li>"; }).join("") + "</ul>" : "";
    if (linhas.length > 1) html += "<p class=\"cp-dica\">Total em cada " + un + ": " + reais(linhas.reduce(function (s, l) { return s + l[1]; }, 0)) + ".</p>";
    return html + notas.map(function (t) { return "<p class=\"cp-nota\">" + t + "</p>"; }).join("");
  }
  function notaSo(u) {
    return "<p class=\"cp-dica\">* Quantidade como se você vendesse só " + (u[0] === "hora" ? "horas" : "este " + ({ "porção": "prato", unidade: "produto" }[u[0]] || u[0])) + " a esse preço. Se você vende outros itens, vale o faturamento.</p>";
  }
  function capacidade() {
    return "<p class=\"cp-aviso-cap\"><b>Com esse preço, o seu horário não chega ao que você quer.</b> Para chegar lá, você pode: aumentar o preço; aumentar o tempo de atendimento, com mais horas ou mais dias; ou aumentar a equipe.</p>";
  }

  function textos() {
    var fab = fabrica(), mi = modo === "misto", regime = $("regime").value, emp = ehEmpresa(regime);
    $("lb-custo").textContent = fab ? "Matéria-prima por unidade" : (mi ? "Custo do equipamento ou produto" : "Custo de compra");
    $("dc-custo").textContent = fab ? "Tudo o que entra para fazer uma unidade." : (mi ? "Quanto você paga pelo que vai instalar." : "Quanto você paga por uma unidade ao fornecedor.");
    $("lb-frete").textContent = fab ? "Frete por unidade" : "Frete da compra por unidade";
    $("dc-frete").textContent = fab ? "Divida o frete dos materiais pela quantidade produzida." : "Divida o frete da compra pela quantidade que veio.";
    $("c-mo").hidden = !fab;
    $("c-pl").hidden = !emp;
    $("dc-fixas").textContent = emp ? "Aluguel, salários e encargos da equipe, energia, internet, contador e sistemas. O pró-labore fica no campo ao lado." :
      "Aluguel, salários e encargos de quem trabalha com você, energia, internet, contador e sistemas." + (regime === "mei" ? " O DAS do MEI a calculadora já soma." : "");
    $("lb-lucro-m").textContent = emp ? "Lucro que você quer por mês" : "Quanto você quer ganhar por mês";
    $("dc-lucro-m").textContent = emp ? (unitario() ? "O que você quer que sobre para a empresa. Usado na meta do mês." : "O que você quer que sobre para a empresa, além do pró-labore.") :
      (unitario() ? "O que você quer que sobre para você. Usado na meta do mês." : "O que você quer que sobre para você, depois de pagar as despesas.");
    var un = mi ? "equipamento" : (modo === "alimento" ? "porção" : "unidade");
    $("lb-margem").textContent = (emp || mi ? "Lucro que você quer em cada " : "Quanto você quer ganhar em cada ") + un;
    $("dc-margem").textContent = "Em % do preço de venda, depois de pagar tudo.";
    $("dc-margem-r").textContent = "Quanto sobra em cada " + un + ". Preencha um dos dois: o outro se ajusta.";
    $("lg-mes").textContent = unitario() ? (emp ? "Seu mês: despesas e pró-labore" : "Seu mês: despesas") : (emp ? "Seu mês: custos, pró-labore e lucro" : "Seu mês: custos e quanto você quer ganhar");
    var cb = cobra();
    $("lb-duracao").textContent = mi ? "Quanto tempo leva a instalação" : (cb === "atendimento" ? "Quanto tempo dura cada atendimento ou sessão" : "Quanto tempo leva cada serviço ou projeto");
    var porQue = mi ? "por projeto" : modo === "servico" ? { hora: "por hora", atendimento: "por atendimento ou sessão", servico: "por serviço ou projeto" }[cb] : (modo === "alimento" ? "por porção" : "por unidade");
    $("lb-atual").textContent = "Quanto você cobra hoje " + porQue;
    $("lb-taxafixa").textContent = unitario() ? "Taxa fixa por venda" : "Tarifa por cobrança";
    $("dc-taxafixa").textContent = unitario() ? "Valor em reais cobrado em cada pedido, além da comissão, como a tarifa de marketplaces e aplicativos de entrega. Se não tiver, deixe zero." :
      "Se você cobra por boleto ou link de pagamento, o valor em reais que o banco cobra em cada cobrança. Se não usa, deixe zero.";
    $("lg-taxas").textContent = temProd() ? "Taxas para receber e o seu lucro" : "Taxas para receber";
    $("s-unid").textContent = cb === "atendimento" ? "minutos" : "horas";
    $("dc-duracao").textContent = cb === "atendimento" ? "Em minutos, como 50 ou 90. Conte também o preparo e a limpeza entre um cliente e outro." :
      "Some as horas de todos que participam. 30 minutos são 0,5; 50 minutos são 0,83.";
    $("dc-cobra").textContent = { hora: "Como advogado, consultor, contador ou professor. O resultado mostra o preço da sua hora.", atendimento: "Como psicóloga, cabeleireira, manicure ou estética. O resultado mostra o preço de cada atendimento.", servico: "Como instalação, conserto, reforma ou topografia. O resultado mostra o preço do serviço inteiro, com material e deslocamento." }[cb];
    $("c-duracao").hidden = $("c-material").hidden = $("c-desloc").hidden = modo === "servico" && cb === "hora";
  }

  function mostrar() {
    var regime = $("regime").value, simples = regime === "simples";
    textos();
    $("c-folha").hidden = !(simples && temServ() && atividade()[0] === "FR");
    $("c-icms").hidden = !(regime === "presumido" && temProd()) || (caixasST() && $("st").checked);
    $("c-iss").hidden = !(regime === "presumido" && temServ());
    $("c-aliq").hidden = regime !== "aliq";
    $("c-pf-cli").hidden = regime !== "pf";
    $("c-st").hidden = !caixasST();
    $("c-fat").hidden = !(unitario() || simples || regime === "mei" || regime === "presumido");
    $("lb-fat").textContent = simples ? "Faturamento médio dos últimos 12 meses" : "Faturamento médio por mês";
    $("dc-fat").textContent = simples ? "Some o faturamento dos últimos 12 meses e divida por 12. Define a faixa do imposto no Simples" + (unitario() ? " e divide as despesas do mês entre as vendas." : ".") :
      regime === "mei" ? (unitario() ? "Divide as despesas do mês entre as vendas e confere o limite do MEI." : "Usado só para conferir o limite do MEI.") :
      regime === "presumido" ? "Define o adicional do Imposto de Renda e o acréscimo da LC 224/2025" + (unitario() ? ", e divide as despesas do mês entre as vendas." : ".") :
      "Divide as despesas do mês entre as vendas.";
    $("lb-market").textContent = modo === "alimento" ? "Comissão do aplicativo de entrega" : "Comissão do marketplace";
    var aviso = regime === "mei" && temServ() && !atividade()[2];
    $("mei-aviso").hidden = !aviso;
    $("mei-aviso").textContent = aviso ? "Em regra, essa atividade não pode ser MEI. Confira a lista de ocupações permitidas no Portal do Empreendedor ou escolha outra opção." : "";
    var h = n("s-pessoas") * n("s-dias") * n("s-horas") * $("s-aprov").value / 100, ht = n("s-pessoas") * n("s-dias") * n("s-horas");
    $("s-aprov-valor").textContent = $("s-aprov").value + "%";
    $("s-aprov-dica").innerHTML = isNaN(h) || ht <= 0 ? "" : "Na sua conta: <b>" + h.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " horas por mês</b> atendendo clientes e " + (ht - h).toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " horas para o resto. O preço é calculado só sobre as horas de atendimento." +
      (+$("s-aprov").value > 85 ? " <b class=\"cp-ruim\">Atenção: mais de 85% é difícil de cumprir. Sobra pouco tempo para mensagens, deslocamento, faltas e administração, e o preço sai baixo demais.</b>" : "");

    var r = calcular(), res = $("imposto-resumo");
    $("erro").hidden = !r.erro; $("ok").hidden = !!r.erro;
    res.className = "cp-dica cp-largo";
    if (r.erro) { $("erro-titulo").textContent = r.titulo; $("erro-texto").textContent = r.texto; res.textContent = ""; return; }

    var info = [];
    if (simples) {
      if (temProd()) info.push((modo === "misto" ? "Imposto do equipamento: " : "Imposto estimado: ") + pct(r.impP, 2) + ".");
      if (temServ()) info.push((modo === "misto" ? "Imposto da instalação: " : "Imposto estimado: ") + pct(r.impS, 2) + (r.info.fr !== undefined ? " (Fator R de " + pct(r.info.fr) + ", Anexo " + r.info.anexoS + ")" : "") + ".");
      if (r.fat * 12 > 3600000) info.push("Acima de R$ 3,6 milhões por ano, ICMS e ISS passam a ser pagos fora do DAS. O valor real pode ser diferente.");
    } else if (regime === "mei") {
      info.push("O DAS de " + reais(r.das) + " por mês (MEI " + { comercio: "comércio", industria: "indústria", servico: "serviço", ambos: "comércio e serviço" }[tipoMei()] + ", valor de 2026) entra nas despesas.");
      if (r.fat * 12 > LIMITE_MEI) { info.push("Esse faturamento passa do limite do MEI em 2026 (R$ 81 mil por ano)."); res.className += " cp-alerta-txt"; }
    } else if (regime === "pf") info.push("A calculadora estima o INSS e o Imposto de Renda sobre o que você vai receber com o preço novo. O detalhe aparece no resultado.");
    else if (regime === "presumido") info.push("Impostos estimados: " + (temProd() ? pct(r.impP, 2) + " no produto" : "") + (modo === "misto" ? " e " : "") + (temServ() ? pct(r.impS, 2) + " no serviço" : "") + ".");
    else if (regime === "aliq") info.push("Impostos informados: " + pct(r.impP, 2) + " sobre a venda.");
    if (r.enc > 0) info.push("O INSS da empresa sobre o pró-labore (20%, " + reais(r.enc) + " por mês) entra nas despesas.");
    res.textContent = info.join(" ");

    var nomeEl = modo === "servico" ? $("s-nome") : (modo === "alimento" ? $("a-nome") : $("p-nome"));
    var nome = nomeEl.value.trim() || { produto: "Seu produto", alimento: "Seu prato", servico: "Seu serviço", misto: "Seu projeto" }[modo];
    $("r-nome").textContent = nome;
    escreverPreco($("r-preco"), r.preco);
    var rod;
    if (unitario()) rod = (modo === "alimento" ? "Preço por porção." : "Preço por unidade.") + (arredondar(r.preco) - r.preco > 0.004 ? " Para arredondar, use " + reais(arredondar(r.preco)) + "." : "");
    else if (modo === "servico") rod = cobra() === "hora" ? "Preço da sua hora de atendimento." :
      (cobra() === "atendimento" ? "Preço do atendimento ou sessão." : "Preço do serviço ou projeto.") +
      (Math.abs(r.dur - 1) < 1e-9 && r.mat + r.desl === 0 ? "" : " Sua hora sai por " + reais(r.horaVenda) + (r.mat + r.desl > 0 ? ", sem material e deslocamento." : "."));
    else rod = "Equipamento " + reais(r.precoP) + " + instalação " + reais(r.precoS) + ".";
    $("r-rodape").textContent = rod;
    $("dt-lucro").textContent = (r.emp || modo === "misto" ? "Lucro em cada " : "O seu ganho em cada ") + r.unidade[0];
    $("r-lucro").textContent = reais(r.lucroUn);
    $("r-minimo").textContent = reais(r.minimo);
    var mk = r.markup.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $("r-markup").textContent = mk + "×";
    $("r-markup-txt").textContent = "O preço é " + mk + " vezes o custo " + (modo === "servico" ? { hora: "da hora", atendimento: "do atendimento", servico: "do serviço" }[cobra()] : modo === "misto" ? "do projeto" : (modo === "alimento" ? "da porção" : "da unidade")) + ".";
    // Lucro por unidade: o campo que a pessoa não está usando acompanha o outro
    if (temProd()) {
      if (margemEm === "pct" && document.activeElement !== $("margem-r")) $("margem-r").value = r.lucroProd.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (margemEm === "reais" && document.activeElement !== $("margem")) $("margem").value = (r.margem * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    }
    $("r-barra").innerHTML = barra(r.partes, r.preco);
    $("r-partes").innerHTML = lista(r.partes, r.preco);
    $("meta").innerHTML = meta(r, r.preco);
    $("imp").innerHTML = impostosHtml(r);
    var serv = modo === "servico";
    $("c-markup").hidden = $("r-markup-txt").hidden = serv;
    $("r-erro-bloco").hidden = serv;
    $("dt-minimo").textContent = serv && !r.emp ? "Preço que só paga as despesas" : "Preço mínimo, sem " + ganhoTxt(r);

    var atual = n("atual");
    $("r-atual-bloco").hidden = !(atual > 0);
    if (atual > 0) {
      var c = r.contrib(atual), txt = "Cobrando " + reais(atual) + ", " + frasePreco(atual, r);
      if (c > 0.004 && unitario()) {
        var n0a = r.fixasM / c;
        txt += " Com esse preço, você precisa faturar <b>" + reais(n0a * atual) + " por mês</b> só para pagar as contas (cerca de " + inteiro(n0a) + " " + r.unidade[1] + ", se vendesse só este item)." +
          (r.fat > 0 ? " Com o faturamento de hoje, " + (r.fat / atual * c - r.fixasM >= 0 ? "sobram cerca de " + reais(r.fat / atual * c - r.fixasM) + " por mês." : "faltam cerca de " + reais(r.fixasM - r.fat / atual * c) + " por mês.") : "");
      } else if (c > 0.004) {
        var n1 = (r.fixasM + r.lucroM) / c;
        txt += " Com esse preço, você precisa faturar <b>" + reais(n1 * atual) + " por mês</b> para " + (r.emp ? "ter o lucro" : "ganhar o") + " que quer (cerca de " + inteiro(n1) + " " + r.unidade[1] + ").";
        if (r.cap !== null && n1 > r.cap + 0.01) txt += " <b class=\"cp-ruim\">Isso passa do que o seu horário permite (cerca de " + inteiro(r.cap) + ").</b> Para chegar lá: aumente o preço, o tempo de atendimento ou a equipe.";
      }
      $("r-atual").innerHTML = txt;
    }

    var d = Math.min(99, Math.max(0, descPct)), pd = r.preco * (1 - d / 100), ld = r.lucroEm(pd);
    $("desconto").value = Math.round(d);
    if (document.activeElement !== $("d-inpct")) $("d-inpct").value = d.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    if (document.activeElement !== $("d-inrs")) $("d-inrs").value = (r.preco - pd).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $("d-preco").textContent = reais(pd); ultimoPreco = r.preco;
    var lb = r.lucroUn, pal = r.emp || modo === "misto" ? "O lucro" : "O seu ganho";
    $("d-texto").innerHTML = d === 0 ? "Mexa na régua para ver o efeito no seu " + ganhoTxt(r) + "." :
      (ld > 0.004 && lb > 0 ? pal + " cai de " + reais(lb) + " para <b class=\"cp-bom\">" + reais(ld) + "</b>, ou " + pct(1 - ld / lb, 0) + " a menos." :
       "Com esse desconto, " + frasePreco(pd, r));
    var nomeL = r.partes.filter(function (p) { return p[0] === "Lucro" || p[0] === "Seu ganho"; })[0][0];
    var imp = r.partes.filter(function (p) { return p[0] === "Impostos"; })[0][1] / r.preco;
    var dPartes = r.partes.filter(function (p) { return ["Taxas e comissões", "Impostos", "Lucro", "Seu ganho"].indexOf(p[0]) < 0; }).map(function (p) { return p.slice(); });
    dPartes.push(["Taxas e comissões", pd * (r.v - imp) + r.taxaFixa, 4], ["Impostos", pd * imp, 5]);
    if (ld > 0.004) dPartes.push([nomeL, ld, 6]);
    var tot = Math.max(pd, pd - ld);
    $("d-barra").innerHTML = barra(dPartes, tot) + (ld < -0.004 ? "<i style=\"flex:" + (-ld) / tot + " 1 0;background:repeating-linear-gradient(45deg,#a8323e 0 4px,#fff 4px 7px)\"></i>" : "");
    $("d-partes").innerHTML = lista(dPartes, pd) + (ld < -0.004 ? "<li class=\"cp-total cp-ruim\"><i style=\"background:#a8323e\"></i><span>Prejuízo</span><span>" + reais(-ld) + "</span><em></em></li>" : "");
    var dmax = Math.max(0, Math.floor((1 - r.minimo / r.preco) * 100) / 100);
    if (dmax <= 0) $("d-max").innerHTML = "Com esse " + ganhoTxt(r) + ", <b>qualquer desconto dá prejuízo</b>. O preço não pode ficar abaixo de " + reais(r.minimo) + ".";
    else if (serv && !r.emp) $("d-max").innerHTML = "Com até <b>" + pct(dmax, 0) + "</b> de desconto, o preço ainda paga as despesas e os impostos, mas o seu ganho vai a zero. O seu ganho é o seu salário: cada 1% de desconto tira " + reais(r.preco * 0.01 * (1 - r.v)) + " dele.";
    else $("d-max").innerHTML = "Desconto máximo sem prejuízo: <b>" + pct(dmax, 0) + "</b>, ou " + reais(r.preco * dmax) + ". O preço não pode ficar abaixo de " + reais(r.minimo) + ": abaixo disso, você paga para vender.";

    var ing = r.C * (1 + r.soma);
    if (!serv) $("r-erro-bloco").hidden = r.soma < 0.05;
    $("r-comum").innerHTML = "Somar " + pct(r.soma) + " ao custo daria " + reais(ing) + ". Nesse preço, " + frasePreco(ing, r);

    var vis = r.partes.filter(function (p) { return p[1] > 0.004; });
    resumo = nome + "\nPreço calculado: " + reais(r.preco) + (modo === "misto" ? " (equipamento " + reais(r.precoP) + " + instalação " + reais(r.precoS) + ")" : "") +
      "\nPreço mínimo, sem " + ganhoTxt(r) + ": " + reais(r.minimo) + "\n" +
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
      return "<optgroup label=\"" + g[0] + "\">" + g[1].map(function (a) { return "<option value=\"" + idxAtiv(a[1]) + "\">" + a[1] + "</option>"; }).join("") + "</optgroup>";
    }).join("");
  }
  function exemplosRegime() {
    var pessoa = !ehEmpresa($("regime").value);
    Object.keys(EX_REG).forEach(function (k) {
      var v = $(k).value;
      if (EX_REG[k].indexOf(v) >= 0 || !v && !limpo) $(k).value = EX_REG[k][pessoa ? 1 : 0];
    });
  }

  function trocar(novo, foco) {
    modo = novo;
    ["produto", "alimento", "servico", "misto"].forEach(function (m) {
      var a = $("aba-" + m), sel = m === novo;
      a.setAttribute("aria-selected", sel); a.tabIndex = sel ? 0 : -1; if (sel && foco) a.focus();
    });
    $("sub").textContent = SUB[novo];
    app.querySelectorAll("[data-modos]").forEach(function (e) { e.hidden = e.dataset.modos.split(" ").indexOf(novo) < 0; });
    $("lb-nome").textContent = novo === "misto" ? "Nome do projeto (opcional)" : "Nome do produto (opcional)";
    $("lb-ativ-s").textContent = novo === "misto" ? "Qual é o serviço de instalação" : "Qual é o seu serviço";
    if (!limpo) Object.keys(EXEMPLOS[novo]).forEach(function (k) {
      var v = $(k).value, ex = Object.keys(EXEMPLOS).some(function (m) { return EXEMPLOS[m][k] === v; });
      if (!v || ex) $(k).value = EXEMPLOS[novo][k];
    });
    if (temServ()) $("ativ-s").value = ATIV_S_PADRAO[novo];
    // A instalação é sempre medida em horas; o serviço segue o jeito de cobrar
    if (novo === "misto" && cobraAnt !== "servico") {
      var dv = ler($("s-duracao").value);
      $("s-duracao").value = cobraAnt === "atendimento" && dv > 0 ? (dv / 60).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : EXEMPLOS.misto["s-duracao"];
      cobraAnt = "servico";
    }
    if (novo === "servico") mudarCobra(cobraManual ? $("s-cobra").value : cobraPadrao(atividade()[1]), !cobraManual);
    var pf = $("regime").querySelector("option[value=pf]");
    pf.disabled = novo !== "servico"; pf.hidden = novo !== "servico";
    if (novo !== "servico" && $("regime").value === "pf") { $("regime").value = "simples"; exemplosRegime(); }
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
    if (t === $("margem")) margemEm = "pct";
    else if (t === $("margem-r")) margemEm = "reais";
    if (t === $("desconto")) descPct = +t.value;
    else if (t === $("d-inpct")) { v = ler(t.value); if (!isNaN(v)) descPct = v; }
    else if (t === $("d-inrs")) { v = ler(t.value); if (!isNaN(v) && ultimoPreco > 0) descPct = v / ultimoPreco * 100; }
    mostrar();
  });
  app.addEventListener("change", mostrar);
  function mudarCobra(novo, auto) {
    var d = $("s-duracao"), v = ler(d.value);
    if (auto && !limpo) {
      // Troca pela atividade: os exemplos acompanham o jeito de cobrar
      var ex = EXEMPLOS.servico;
      if (novo !== "servico" && $("s-nome").value === ex["s-nome"]) $("s-nome").value = "";
      if (novo !== "servico") ["s-material", "s-desloc"].forEach(function (k) { if ($(k).value === ex[k]) $(k).value = "0,00"; });
      if (novo !== "hora" && novo !== cobraAnt) d.value = DUR_PADRAO[novo];
    } else if (novo !== "hora") {
      if (cobraAnt === "hora" || !(v > 0)) d.value = DUR_PADRAO[novo];
      else if (novo === "atendimento" && cobraAnt === "servico") d.value = (v * 60).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
      else if (novo === "servico" && cobraAnt === "atendimento") d.value = (v / 60).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    }
    $("s-cobra").value = novo; cobraAnt = novo;
  }
  $("ativ-s").addEventListener("change", function () {
    if (temServ()) ATIV_S_PADRAO[modo] = +$("ativ-s").value;
    if (modo === "servico" && !cobraManual) mudarCobra(cobraPadrao(atividade()[1]), true);
    mostrar();
  });
  $("s-cobra").addEventListener("change", function () { cobraManual = true; mudarCobra($("s-cobra").value); mostrar(); });
  $("regime").addEventListener("change", function () { exemplosRegime(); mostrar(); });
  $("add-ingr").addEventListener("click", function () { novoIngrediente().querySelector(".cp-ingr-nome").focus(); mostrar(); });
  $("ingr").addEventListener("click", function (e) {
    if (!e.target.classList.contains("cp-ingr-tirar")) return;
    e.target.parentNode.remove();
    if (!$("ingr").children.length) novoIngrediente();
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
  });
  $("ver").addEventListener("click", function () {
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
  $("mix-whats").href = "https://wa.me/" + WHATS + "?text=" + encodeURIComponent("Olá! Usei a calculadora de precificação e vendo mais de um produto ou serviço. Quero saber mais sobre a consultoria para calcular o meu mix.");
  $("sh-wa").href = "https://wa.me/?text=" + encodeURIComponent(TXT_CALC + " " + URL_CALC);
  $("sh-fb").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(URL_CALC);
  $("sh-li").href = "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(URL_CALC);
  function copiarLink(msg) {
    var a = $("sh-aviso");
    function ok() { a.textContent = msg; setTimeout(function () { a.textContent = ""; }, 4000); }
    if (navigator.clipboard) navigator.clipboard.writeText(URL_CALC).then(ok, function () {}); else ok();
  }
  $("sh-ig").addEventListener("click", function () {
    if (navigator.share) { navigator.share({ title: "Calculadora de precificação", text: TXT_CALC, url: URL_CALC }).catch(function () {}); return; }
    copiarLink("Link copiado. Cole no Instagram.");
  });
  $("sh-link").addEventListener("click", function () { copiarLink("Link copiado."); });
  window.addEventListener("resize", mostrar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mostrar);
  trocar("produto");
})();
