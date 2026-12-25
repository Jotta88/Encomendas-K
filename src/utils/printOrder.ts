import { Order } from "../types";

export function printOrder(rawOrder: Order): void {
  // Unpack rawOrder.items if it holds a JSON stringified full order object (e.g. from legacy DB or un-normalized rows)
  let order: Order = { ...rawOrder };
  let parsedItemsArray: any[] | null = null;

  if (typeof rawOrder.items === "string" && rawOrder.items.trim().length > 0) {
    try {
      const parsed = JSON.parse(rawOrder.items);
      if (Array.isArray(parsed)) {
        parsedItemsArray = parsed;
      } else if (parsed && typeof parsed === "object") {
        order = { ...parsed, ...rawOrder };
        if (Array.isArray(parsed.items)) {
          parsedItemsArray = parsed.items;
        }
      }
    } catch {
      // Ignore invalid JSON strings
    }
  } else if (Array.isArray(rawOrder.items)) {
    parsedItemsArray = rawOrder.items;
  } else if (rawOrder.items && typeof rawOrder.items === "object") {
    order = { ...rawOrder.items, ...rawOrder };
    if (Array.isArray(rawOrder.items.items)) {
      parsedItemsArray = rawOrder.items.items;
    }
  }

  const escapeHtml = (str: any): string => {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  const isTruthyFlag = (val: any): boolean => {
    if (val === undefined || val === null || val === false || val === 0) return false;
    if (typeof val === "string") {
      const s = val.trim().toLowerCase();
      if (!s || s === "false" || s === "0" || s === "null" || s === "undefined" || s === "nao" || s === "não" || s === "nenhum") {
        return false;
      }
    }
    return Boolean(val);
  };

  const isValidStr = (val: any): boolean => {
    if (val === undefined || val === null) return false;
    const s = String(val).trim().toLowerCase();
    return Boolean(s && s !== "null" && s !== "undefined" && s !== "nenhum" && s !== "nenhuma" && s !== "false" && s !== "n/a");
  };

  const toArray = (val: any): string[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(v => String(v).trim()).filter(v => isValidStr(v));
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!isValidStr(trimmed)) return [];
      if (trimmed.startsWith("[")) {
        try {
          const arr = JSON.parse(trimmed);
          if (Array.isArray(arr)) return arr.map(v => String(v).trim()).filter(v => isValidStr(v));
        } catch {}
      }
      return trimmed.split(",").map(s => s.trim()).filter(v => isValidStr(v));
    }
    return [];
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val || 0);
  };

  const formatDatePtBr = (dateStr?: string) => {
    if (!isValidStr(dateStr)) return "Não informada";
    const s = String(dateStr).trim();
    if (s.includes("/")) return s;
    try {
      const parts = s.split("T")[0].split("-");
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      const d = new Date(s.includes("T") ? s : s + "T00:00:00");
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
      }
    } catch {}
    return s;
  };

  const formatDateTimePtBr = (dateStr?: string) => {
    if (dateStr) {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString("pt-BR");
      }
    }
    return new Date().toLocaleString("pt-BR");
  };

  // Label Mappers (synchronized 100% with EncomendaFormView.tsx & NatalFormView.tsx)
  const mapTortaTamanho = (tam?: string): string => {
    const map: Record<string, string> = {
      P: "P (Aprox. 1,5kg / 15cm - até 10 pessoas)",
      M: "M (Aprox. 2,2kg / 20cm - até 18 pessoas)",
      G: "G (Aprox. 3,8kg / 25cm - até 35 pessoas)"
    };
    return tam && map[tam] ? map[tam] : (tam || "Padrão");
  };

  const mapMassa = (massa?: string, especial?: string): string => {
    if (especial === "red_velvet" || massa === "exclusiva_red_velvet" || massa === "red_velvet") {
      return "Red Velvet Exclusiva";
    }
    if (!isValidStr(massa)) return "";
    const m = String(massa).trim().toLowerCase();
    if (m === "branca") return "Branca Amanteigada";
    if (m === "chocolate") return "Chocolate";
    return String(massa).replace(/_/g, " ");
  };

  const mapRecheioEspecial = (esp?: string): string => {
    if (!isValidStr(esp)) return "";
    const map: Record<string, string> = {
      red_velvet: "Red Velvet (Cream Cheese)",
      ninho_frutas_vermelhas: "Ninho com Geleia de Frutas Vermelhas",
      ninho_morango: "Ninho com Morangos Frescos",
      ninho_morangos: "Ninho com Morangos Frescos"
    };
    return map[esp!] || String(esp).replace(/_/g, " ");
  };

  const mapEmpadaoForma = (forma?: string): string => {
    const map: Record<string, string> = {
      retangular: "Retangular (4 pessoas)",
      redonda: "Redondo Festas (10 pessoas)"
    };
    return forma && map[forma.toLowerCase()] ? map[forma.toLowerCase()] : (forma || "Retangular");
  };

  const mapEmpadaoRecheio = (recheio?: string): string => {
    const map: Record<string, string> = {
      frango: "Frango Supremo",
      carne_sol: "Carne de Sol",
      camarao: "Camarão Fresco"
    };
    return recheio && map[recheio.toLowerCase()] ? map[recheio.toLowerCase()] : (recheio ? String(recheio).replace(/_/g, " ") : "Frango Supremo");
  };

  const mapBoxTamanho = (tam?: string): string => {
    const map: Record<string, string> = {
      P: "Pequeno (950ml - até 3 pessoas)",
      M: "Médio (1,45L - até 8 pessoas)",
      G: "Grande (2,2L - até 15 pessoas)"
    };
    return tam && map[tam.toUpperCase()] ? map[tam.toUpperCase()] : (tam || "P");
  };

  const mapBoxSabor = (sabor?: string): string => {
    if (!isValidStr(sabor)) return "";
    const map: Record<string, string> = {
      ninho_morangos: "Ninho c/ Morangos",
      chocolate_morangos: "Chocolate c/ Morangos",
      ouro_branco: "Ouro Branco",
      sonho_valsa: "Sonho de Valsa",
      maracuja_choc_branco: "Maracujá / Choc Branco",
      limao: "Limão Suave",
      abacaxi: "Delícia de Abacaxi",
      surpresa_uva: "Surpresa de Uva",
      ninho_frutas_vermelhas: "Ninho c/ Frutas Vermelhas (Plus)",
      ferrero_rocher: "Ferrero Rocher (Plus)",
      maracuja_choc_preto: "Maracujá / Choc Preto"
    };
    return map[sabor!] || String(sabor).replace(/_/g, " ");
  };

  const mapMiniSalgadoSabor = (sabor: string): string => {
    const map: Record<string, string> = {
      coxinha_frango: "Coxinha de frango 18g",
      risole_carne_sol: "Risole carne de sol 18g",
      quibe: "Quibe 18g",
      bolinha_pizza: "Risole de Pizza 18g",
      bolinha_queijo: "Bolinha de queijo 18g"
    };
    return map[sabor] || String(sabor).replace(/_/g, " ");
  };

  const mapTortaSalgadaSabor = (sabor?: string): string => {
    if (!isValidStr(sabor)) return "Especial";
    const s = String(sabor).trim().toLowerCase();
    if (s === "frango_passas" || s === "frango_com_passas") return "Frango c/ Passas (Aprox. 1,3kg)";
    if (s === "frango") return "Frango (Aprox. 1,3kg)";
    if (s === "camarao") return "Camarão (Aprox. 998g)";
    return String(sabor).replace(/_/g, " ");
  };

  const mapTortaNatalModelo = (modelo?: string): string => {
    const map: Record<string, string> = {
      "Modelo 1": "Modelo 1 - Cobertura em Chantininho",
      "Modelo 2": "Modelo 2 - Cobertura em Chantinho",
      "Modelo 3": "Modelo 3 - Em Ganache de Chocolate",
      "Modelo 4": "Modelo 4 - Cobertura em Merengue"
    };
    return modelo && map[modelo] ? map[modelo] : (modelo || "Modelo 1");
  };

  const mapTortaNatalPeso = (peso?: string): string => {
    if (!isValidStr(peso)) return "Padrão";
    const p = String(peso).trim();
    return p.toLowerCase().includes("aprox") ? p : `Aprox. ${p.replace(".", ",")}`;
  };

  const mapNatalBoxTamanho = (tam?: string): string => {
    if (!isValidStr(tam)) return "Padrão";
    const t = String(tam).trim().toUpperCase();
    if (t === "M") return "Em média 1,200 kg";
    if (t === "G") return "Em média 2,050 kg";
    return String(tam);
  };

  const mapNatalBoxSabor = (sabor?: string): string => {
    if (!isValidStr(sabor)) return "";
    const map: Record<string, string> = {
      ninho_morangos: "Ninho com morangos",
      chocolate_morangos: "Chocolate com morangos",
      maracuja_choc_branco: "Maracujá com chocolate branco",
      delicia_abacaxi: "Delícia de abacaxi (não leva pedaços e bolo)",
      sonho_valsa: "Sonho de Valsa",
      ouro_branco: "Ouro Branco"
    };
    return map[sabor!] || String(sabor).replace(/_/g, " ");
  };

  const mapTortaDoceRecheio = (rec?: string): string => {
    if (!isValidStr(rec)) return "";
    const map: Record<string, string> = {
      brigadeiro: "Brigadeiro Gourmet",
      beijinho: "Beijinho de Côco",
      doce_leite: "Doce de Leite Cremoso",
      leite_ninho: "Leite Ninho",
      prestigio: "Prestígio",
      ninho_brigadeiro: "Dois Amores (Ninho + Brigadeiro)"
    };
    return map[rec!] || String(rec).replace(/_/g, " ");
  };

  const protocol = String(order.protocol || order.protocolo || "SEM-PROTOCOLO").trim();
  const clientName = String(order.clientName || order.clientname || order.client_name || order.nomeCliente || order.nome || "Cliente não informado").trim();
  const clientPhone = String(order.clientPhone || order.clientphone || order.client_phone || order.whatsapp || order.telefoneContato || order.telefone || "Não informado").trim();
  const dataEntrega = formatDatePtBr(order.pickupDate || order.deliveryDate || order.deliverydate || order.delivery_date || order.date);
  const horaEntrega = String(order.pickupTime || order.deliveryTime || order.deliverytime || order.delivery_time || order.time || "Não informado").trim();
  const unidadeRetirada = String(order.unidadeRetirada || order.unidade || "Cohama").trim();
  const rawModalidade = String(order.deliveryType || order.deliverytype || order.modalidade || "Retirada").trim();
  const modalidade = rawModalidade.toLowerCase() === "retirada" ? "Retirada" : rawModalidade;
  const dataCriacao = formatDateTimePtBr(order.createdAt || order.created_at);

  const total = Number(order.totalValue ?? order.totalvalue ?? order.total_value ?? order.total ?? order.valorTotal ?? 0);
  const rawSinal = order.entranceFee ?? order.sinal ?? order.valorSinal;
  const sinal = rawSinal !== undefined && rawSinal !== null && rawSinal !== "" ? Number(rawSinal) : total * 0.5;
  const restante = Math.max(0, total - sinal);

  const itemsList: { title: string; details: string[] }[] = [];

  // 1. Torta Inteira (Encomenda padrão)
  const hasNormalTorta =
    isTruthyFlag(order.hasTorta) ||
    (order.hasTorta === undefined && !isTruthyFlag(order.hasTortaDoce) && isValidStr(order.tortaTamanho));

  if (hasNormalTorta) {
    const tamanho = isValidStr(order.tortaTamanho) ? String(order.tortaTamanho).trim() : "P";
    const modelo = isValidStr(order.tortaModelo) ? String(order.tortaModelo).trim() : "";
    const modeloLabel = modelo ? (modelo.toLowerCase().startsWith("modelo") ? modelo : `Modelo ${modelo}`) : "Padrão";
    const recEsp = isValidStr(order.tortaRecheioEspecial) ? String(order.tortaRecheioEspecial).trim() : "";
    const recTrad = toArray(order.tortaRecheiosTradicionais);
    const massaLabel = mapMassa(order.tortaMassa, recEsp);

    itemsList.push({
      title: `Torta Inteira - Tamanho ${tamanho}${modelo ? ` (${modeloLabel})` : ""}`,
      details: [
        `Tamanho: ${mapTortaTamanho(tamanho)}`,
        `Modelo de decoração: ${modeloLabel}`,
        massaLabel ? `Massa: ${massaLabel}` : "",
        recEsp ? `Recheio Especial: ${mapRecheioEspecial(recEsp)}` : "",
        recTrad.length > 0 ? `Recheios Tradicionais: ${recTrad.join(", ")}` : "",
        isTruthyFlag(order.hasMorangoAdicional)
          ? `Adicional de Morangos: Sim (Tamanho ${isValidStr(order.morangoTamanho) ? order.morangoTamanho : tamanho})`
          : "",
        isValidStr(order.observacoesTorta || order.observacoes)
          ? `Observações / Tema: ${order.observacoesTorta || order.observacoes}`
          : ""
      ].filter(Boolean)
    });
  }

  // 1.5 Torta Doce (Dia dos Pais - legado)
  const hasTortaDoce =
    isTruthyFlag(order.hasTortaDoce) ||
    (order.hasTortaDoce === undefined && (isValidStr(order.tortaDoceTamanho) || isValidStr(order.tortaDoceModelo)));

  if (hasTortaDoce) {
    const modeloStr = isValidStr(order.tortaDoceModelo) ? `Modelo ${order.tortaDoceModelo}` : "Padrão";
    const massaStr = mapMassa(order.tortaDoceMassa, order.tortaDoceRecheioEspecial);
    const recheioStr = mapTortaDoceRecheio(order.tortaDoceRecheio);
    const recTrad = toArray(order.tortaDoceRecheiosTradicionais);
    const recEsp = isValidStr(order.tortaDoceRecheioEspecial) ? mapRecheioEspecial(order.tortaDoceRecheioEspecial) : "";

    itemsList.push({
      title: `Torta Doce (${order.tortaDoceTamanho || "P"} - ${modeloStr})`,
      details: [
        `Tamanho: ${order.tortaDoceTamanho || "Padrão"}`,
        `Modelo de decoração: ${modeloStr}`,
        massaStr ? `Massa: ${massaStr}` : "",
        recheioStr ? `Recheio: ${recheioStr}` : "",
        recEsp ? `Recheio Especial: ${recEsp}` : "",
        recTrad.length > 0 ? `Recheios Tradicionais: ${recTrad.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  // 2. Torta Salgada
  const hasTortaSalgada =
    isTruthyFlag(order.hasTortaSalgada) ||
    (order.hasTortaSalgada === undefined && isValidStr(order.tortaSalgadaSabor));

  if (hasTortaSalgada) {
    const saborLabel = mapTortaSalgadaSabor(order.tortaSalgadaSabor);
    const saboresArr = toArray(order.tortaSalgadaSabores);
    itemsList.push({
      title: `Torta Salgada - ${saborLabel}`,
      details: [
        `Tamanho: ${isValidStr(order.tortaSalgadaTamanho) ? order.tortaSalgadaTamanho : "Único"}`,
        saboresArr.length > 0 ? `Sabores: ${saboresArr.join(", ")}` : `Sabor: ${saborLabel}`,
        isValidStr(order.observacoesTortaSalgada) ? `Observações: ${order.observacoesTortaSalgada}` : ""
      ].filter(Boolean)
    });
  }

  // 3. Empadão
  const hasEmpadao =
    isTruthyFlag(order.hasEmpadao) ||
    (order.hasEmpadao === undefined && (isValidStr(order.empadaoForma) || isValidStr(order.empadaoTipo)));

  if (hasEmpadao) {
    const formaLabel = mapEmpadaoForma(order.empadaoForma || order.empadaoTipo);
    const recheioLabel = mapEmpadaoRecheio(order.empadaoRecheio);
    const adicionaisArr = toArray(order.empadaoAdicionais);

    itemsList.push({
      title: `Empadão Artesanal de ${recheioLabel}`,
      details: [
        `Forma / Tamanho: ${formaLabel}`,
        `Recheio: ${recheioLabel}`,
        adicionaisArr.length > 0 ? `Adicionais: ${adicionaisArr.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  // 4. Mini Salgados
  const hasMiniSalgados =
    isTruthyFlag(order.hasMiniSalgados) ||
    (order.hasMiniSalgados === undefined && Number(order.miniSalgadoQtd) > 0);

  if (hasMiniSalgados) {
    const qtd = order.miniSalgadoQtd || "50";
    const saboresArr = toArray(order.miniSalgadoSabores).map(mapMiniSalgadoSabor);
    itemsList.push({
      title: `Mini Salgados Fritos (${qtd} un - 18g)`,
      details: [
        `Quantidade: ${qtd} unidades (18g cada)`,
        saboresArr.length > 0 ? `Sabores: ${saboresArr.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  // 5. Sobremesa no Box
  const hasBox =
    isTruthyFlag(order.hasBox) ||
    (order.hasBox === undefined && (isValidStr(order.boxTamanho) || isValidStr(order.boxTam)));

  if (hasBox) {
    const tam = String(order.boxTamanho || order.boxTam || "P").trim();
    const saborLabel = mapBoxSabor(order.boxSabor);
    itemsList.push({
      title: `Sobremesa no Box Karolícias (Tamanho ${tam})`,
      details: [
        `Tamanho: ${mapBoxTamanho(tam)}`,
        saborLabel ? `Sabor: ${saborLabel}` : ""
      ].filter(Boolean)
    });
  }

  // 6. Mini Bolo
  const hasMiniBolo =
    isTruthyFlag(order.hasMiniBolo) ||
    (order.hasMiniBolo === undefined && isValidStr(order.miniBoloTipo));

  if (hasMiniBolo) {
    const tipo = isValidStr(order.miniBoloTipo) ? String(order.miniBoloTipo).trim() : "1";
    const massa = mapMassa(order.miniBoloMassa);
    const saboresArr = toArray(order.miniBoloSabores);
    itemsList.push({
      title: `Mini Bolo Artesanal (Opção ${tipo})`,
      details: [
        `Tipo / Opção: Opção ${tipo}`,
        massa ? `Massa: ${massa}` : "",
        saboresArr.length > 0 ? `Recheios: ${saboresArr.join(" e ")}` : "",
        isValidStr(order.miniBoloTopoMensagem) ? `Mensagem do Topo: "${order.miniBoloTopoMensagem}"` : ""
      ].filter(Boolean)
    });
  }

  // 7. Dia dos Pais / Coleções Especiais
  if (isTruthyFlag(order.hasDiaDosPaisTorta) || (order.hasDiaDosPaisTorta === undefined && isValidStr(order.diaDosPaisTortaTamanho))) {
    const modeloMap: Record<string, string> = {
      "1": "Modelo 1 (Ferrero Rocher)",
      "2": "Modelo 2 (Dois Tons / Ouro)",
      "3": "Modelo 3 (Chocolate Trufado)"
    };
    const modeloVal = String(order.diaDosPaisTortaModelo || "").trim();
    const modeloStr = modeloMap[modeloVal] || modeloVal || "Especial";
    const recheiosArr = toArray(order.diaDosPaisTortaRecheios);

    itemsList.push({
      title: `Torta Dia dos Pais: ${modeloStr}`,
      details: [
        `Tamanho: ${order.diaDosPaisTortaTamanho || "Padrão"}`,
        isValidStr(order.diaDosPaisTortaMassa) ? `Massa: ${mapMassa(order.diaDosPaisTortaMassa)}` : "",
        recheiosArr.length > 0 ? `Recheios: ${recheiosArr.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  if (isTruthyFlag(order.hasDiaDosPaisCoracaoTrufado)) {
    itemsList.push({
      title: `Coração Trufado Dia dos Pais`,
      details: [`Item: Coração Trufado Dia dos Pais (Edição Especial)`]
    });
  }

  if (isTruthyFlag(order.hasDiaDosPaisTortaNaTaca)) {
    itemsList.push({
      title: `Torta na Taça Dia dos Pais`,
      details: [`Item: Torta na Taça Dia dos Pais (Edição Especial)`]
    });
  }

  if (isTruthyFlag(order.hasDiaDosPaisBox) || (order.hasDiaDosPaisBox === undefined && isValidStr(order.diaDosPaisBoxSabor))) {
    itemsList.push({
      title: `Festa na Box Dia dos Pais`,
      details: [
        isValidStr(order.diaDosPaisBoxSabor) ? `Refrigerante: ${order.diaDosPaisBoxSabor}` : ""
      ].filter(Boolean)
    });
  }

  // 7.5. Cardápio de Natal
  if (isTruthyFlag(order.hasBoloGuirlanda)) {
    itemsList.push({
      title: `Bolo Guirlanda (Natal)`,
      details: [
        `Quantidade: ${order.boloGuirlandaQtd || 1} unidade(s)`,
        `Peso médio: Aprox. 1,1kg`,
        `Decoração: Briganache de chocolate, morangos e brigadeiros`
      ]
    });
  }

  if (isTruthyFlag(order.hasTortaKremosa) || (order.hasTortaKremosa === undefined && isValidStr(order.tortaKremosaSabor))) {
    const kremosaAdicionais = toArray(order.tortaKremosaAdicionais);
    itemsList.push({
      title: `Torta Kremosa Salgada (Natal)`,
      details: [
        `Sabor: ${order.tortaKremosaSabor === "camarao_cremoso" ? "Camarão Cremoso" : "Frango Cremoso"}`,
        `Dimensões: 22cm de diâmetro x 3,5cm de altura (~8 pessoas)`,
        kremosaAdicionais.length > 0 ? `Adicionais: ${kremosaAdicionais.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  if (
    isTruthyFlag(order.hasTortaAnoNovo) ||
    isTruthyFlag(order.hasTortaNatal) ||
    (order.hasTortaAnoNovo === undefined && order.hasTortaNatal === undefined && (isValidStr(order.tortaAnoNovoModelo) || isValidStr(order.tortaNatalModelo)))
  ) {
    const isAnoNovoTorta = isTruthyFlag(order.hasTortaAnoNovo) || isValidStr(order.tortaAnoNovoModelo);
    const modeloVal = order.tortaAnoNovoModelo ?? order.tortaNatalModelo;
    const pesoVal = order.tortaAnoNovoPeso ?? order.tortaNatalPeso;
    const massaVal = order.tortaAnoNovoMassa ?? order.tortaNatalMassa;
    const recEspRaw = order.tortaAnoNovoRecheioEspecial ?? order.tortaNatalRecheioEspecial;
    const recTradRaw = order.tortaAnoNovoRecheiosTradicionais ?? order.tortaNatalRecheiosTradicionais;

    const modeloLabel = mapTortaNatalModelo(modeloVal);
    const recEsp = isValidStr(recEspRaw) ? String(recEspRaw).trim() : "";
    const recTrad = toArray(recTradRaw);
    const massaLabel = mapMassa(massaVal, recEsp);

    itemsList.push({
      title: `${isAnoNovoTorta ? "Torta de Ano Novo" : "Torta de Natal"} - ${modeloLabel}`,
      details: [
        `Peso/Tamanho: ${mapTortaNatalPeso(pesoVal)}`,
        massaLabel ? `Massa: ${massaLabel}` : "",
        recEsp ? `Recheio Especial: ${mapRecheioEspecial(recEsp)}` : "",
        recTrad.length > 0 ? `Recheios Tradicionais: ${recTrad.join(", ")}` : ""
      ].filter(Boolean)
    });
  }

  if (isTruthyFlag(order.hasRabanada)) {
    const qtd = Number(order.rabanadaQtd) || 1;
    itemsList.push({
      title: `Rabanada (Natal)`,
      details: [
        `Quantidade: ${qtd} porção(ões) (${qtd * 10} unidades)`,
        total >= qtd * 80
          ? `Valor da porção: R$ 80,00 (Subtotal: ${formatCurrency(qtd * 80)})`
          : `Descrição: Porção com 10 unidades`
      ]
    });
  }

  if (isTruthyFlag(order.hasNatalBox) || (order.hasNatalBox === undefined && (isValidStr(order.natalBoxTamanho) || isValidStr(order.natalBoxSabor)))) {
    const tamLabel = mapNatalBoxTamanho(order.natalBoxTamanho);
    const saborLabel = mapNatalBoxSabor(order.natalBoxSabor);
    const boxPrices: Record<string, { M: number; G: number }> = {
      ninho_morangos: { M: 240, G: 340 },
      chocolate_morangos: { M: 240, G: 340 },
      sonho_valsa: { M: 240, G: 340 },
      ouro_branco: { M: 240, G: 340 },
      delicia_abacaxi: { M: 220, G: 320 },
      maracuja_choc_branco: { M: 220, G: 320 }
    };
    const tamKey = String(order.natalBoxTamanho || "").trim().toUpperCase() === "G" ? "G" : "M";
    const boxPrice = order.natalBoxSabor && boxPrices[order.natalBoxSabor] ? boxPrices[order.natalBoxSabor][tamKey] : 0;
    itemsList.push({
      title: `Sobremesas Box (Natal)`,
      details: [
        `Peso: ${tamLabel}`,
        saborLabel ? `Sabor: ${saborLabel}` : "",
        boxPrice > 0 ? `Valor: ${formatCurrency(boxPrice)}` : ""
      ].filter(Boolean)
    });
  }

  // 8. General Items array (only when order explicitly carries an items array)
  if (parsedItemsArray && parsedItemsArray.length > 0) {
    parsedItemsArray.forEach((it: any) => {
      if (!it || typeof it !== "object") return;
      itemsList.push({
        title: it.name || it.title || "Item do Pedido",
        details: [
          `Quantidade: ${it.quantity || 1}`,
          it.observation ? `Observação: ${it.observation}` : "",
          it.price ? `Preço Unitário: ${formatCurrency(it.price)}` : ""
        ].filter(Boolean)
      });
    });
  }

  if (itemsList.length === 0) {
    const ignoredKeys = new Set([
      "id", "protocol", "protocolo", "clientName", "clientname", "client_name", "nomeCliente", "nome",
      "clientPhone", "clientphone", "client_phone", "whatsapp", "telefone", "telefoneContato",
      "status", "total", "valorTotal", "totalValue", "totalvalue", "total_value",
      "sinal", "valorSinal", "entranceFee", "createdAt", "created_at",
      "receipt_url", "comprovante", "receipt_base64", "comprovante_base64", "storage_path",
      "items", "pickupDate", "deliveryDate", "deliverydate", "delivery_date", "pickupTime",
      "deliveryTime", "deliverytime", "delivery_time", "deliveryType", "deliverytype", "delivery_type"
    ]);
    const rawDetails: string[] = [];
    Object.keys(order).forEach(k => {
      if (!ignoredKeys.has(k) && !k.startsWith("has")) {
        const val = order[k];
        if (isValidStr(val) && typeof val !== "object" && String(val).length < 200) {
          rawDetails.push(`${k}: ${val}`);
        } else if (Array.isArray(val) && val.length > 0) {
          rawDetails.push(`${k}: ${val.join(", ")}`);
        }
      }
    });

    itemsList.push({
      title: `Solicitação / Encomenda Geral`,
      details: rawDetails.length > 0 ? rawDetails : [`Protocolo único: ${protocol}`]
    });
  }

  const hasReceipt = Boolean(order.receipt_url || order.comprovante || order.receipt_base64 || order.comprovante_base64);

  const printHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comandas Elgin i9 - ${escapeHtml(protocol)}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 0mm 2mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: "Courier New", Courier, monospace, sans-serif;
    }
    body {
      background: #ffffff;
      color: #000000;
      font-size: 11.5px;
      font-weight: bold;
      line-height: 1.25;
      width: 76mm;
      max-width: 76mm;
      margin: 0 auto;
      padding: 2mm 0;
    }
    .ticket-page {
      width: 100%;
      padding-bottom: 10mm;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .ticket-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .header {
      text-align: center;
      border-bottom: 1px dashed #000000;
      padding-bottom: 6px;
      margin-bottom: 6px;
    }
    .brand-title {
      font-size: 15px;
      font-weight: bold;
      text-transform: uppercase;
    }
    .brand-subtitle {
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 2px;
    }
    .protocol-box {
      margin-top: 4px;
      font-size: 14px;
      font-weight: bold;
      border: 1px solid #000000;
      padding: 3px 6px;
      display: inline-block;
    }
    .status-badge {
      font-size: 10px;
      font-weight: bold;
      text-transform: uppercase;
      margin-left: 4px;
    }
    .section-title {
      font-size: 10.5px;
      text-transform: uppercase;
      font-weight: bold;
      border-bottom: 1px solid #000000;
      padding-bottom: 2px;
      margin-top: 8px;
      margin-bottom: 4px;
    }
    .items-list {
      margin-top: 4px;
    }
    .item-block {
      border-bottom: 1px dotted #000000;
      padding-bottom: 4px;
      margin-bottom: 4px;
    }
    .item-title {
      font-weight: bold;
      font-size: 12px;
      text-transform: uppercase;
    }
    .item-details {
      margin-left: 10px;
      font-size: 10.5px;
      list-style-type: square;
    }
    .values-box {
      border-top: 1px dashed #000000;
      border-bottom: 1px dashed #000000;
      padding: 6px 0;
      margin-top: 8px;
      font-size: 11px;
    }
    .values-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 2px;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      font-size: 14px;
      font-weight: bold;
      margin-top: 4px;
      border-top: 1px solid #000000;
      padding-top: 4px;
    }
    .footer {
      text-align: center;
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px dashed #000000;
      font-size: 9.5px;
    }
    .guillotine-cut {
      text-align: center;
      margin-top: 12px;
      font-size: 10px;
      font-weight: bold;
      border-top: 2px dashed #000000;
      padding-top: 6px;
    }
    @media print {
      body { width: 76mm; padding: 0; }
    }
  </style>
</head>
<body>
  ${itemsList.map((item, idx) => `
    <div class="ticket-page">
      <div class="header">
        <div class="brand-title">KAROLICIAS CONFEITARIA</div>
        <div class="brand-subtitle">Comanda Individual (${idx + 1}/${itemsList.length})</div>
        <div style="margin-top: 4px;">
          <span class="protocol-box">PEDIDO #${escapeHtml(protocol)}</span>
          <span class="status-badge">[${escapeHtml(order.status || "PENDENTE")}]</span>
        </div>
      </div>

      <div class="section-title">DADOS DO CLIENTE / RETIRADA</div>
      <div style="font-size: 11px; line-height: 1.3;">
        <div style="margin-bottom: 2px;"><strong>CLIENTE:</strong> ${escapeHtml(clientName)}</div>
        <div style="margin-bottom: 2px;"><strong>FONE:</strong> ${escapeHtml(clientPhone)}</div>
        <div style="margin-bottom: 2px;"><strong>RETIRADA:</strong> ${escapeHtml(dataEntrega)} AS ${escapeHtml(horaEntrega)}</div>
        <div style="margin-bottom: 2px;"><strong>LOCAL:</strong> ${escapeHtml(modalidade)} - ${escapeHtml(unidadeRetirada)}</div>
        <div><strong>REGISTRO:</strong> ${escapeHtml(dataCriacao)}</div>
      </div>

      <div class="section-title">PRODUTO DA COMANDA</div>
      <div class="items-list">
        <div class="item-block" style="border-bottom: none;">
          <div class="item-title">* ${escapeHtml(item.title)}</div>
          <ul class="item-details">
            ${item.details.map(d => `<li>${escapeHtml(d)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="values-box">
        <div class="values-row">
          <span>Sinal Entrada (50%):</span>
          <strong>${escapeHtml(formatCurrency(sinal))}</strong>
        </div>
        <div class="values-row">
          <span>Restante Retirada:</span>
          <strong>${escapeHtml(formatCurrency(restante))}</strong>
        </div>
        <div style="font-size: 10px; margin-top: 2px;">
          ${hasReceipt ? "[X] COMPROVANTE ANEXADO" : "[ ] AGUARDANDO COMPROVANTE"}
        </div>
        <div class="total-row">
          <span>VALOR TOTAL:</span>
          <span>${escapeHtml(formatCurrency(total))}</span>
        </div>
      </div>

      <div class="footer">
        <div>Karolicias Confeitaria - Amor em cada detalhe</div>
        <div>Protocolo: ${escapeHtml(protocol)}</div>
      </div>

      <div class="guillotine-cut">
        ✂ - - - - - - - - - - - - - - - - - - - - ✂<br/>
        [ CORTE AUTOMATICO - GUILHOTINA ELGIN i9 ]
      </div>
    </div>
  `).join("")}

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 350);
    };
  </script>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=850,height=950");
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();
    printWindow.focus();
  } else {
    const existingIframe = document.getElementById("karolicias-print-iframe");
    if (existingIframe) {
      existingIframe.remove();
    }
    const iframe = document.createElement("iframe");
    iframe.id = "karolicias-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(printHtml);
      doc.close();
    }
  }
}
