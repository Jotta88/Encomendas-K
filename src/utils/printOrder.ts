import { Order } from "../types";

export function printOrder(order: Order): void {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const formatDatePtBr = (dateStr?: string) => {
    if (!dateStr) return 'Não informada';
    if (dateStr.includes('/')) return dateStr;
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
      }
    } catch {}
    return dateStr;
  };

  const protocol = order.protocol || order.protocolo || 'SEM-PROTOCOLO';
  const clientName = order.clientName || order.nomeCliente || 'Cliente não informado';
  const clientPhone = order.clientPhone || order.whatsapp || order.telefoneContato || 'Não informado';
  const dataEntrega = formatDatePtBr(order.pickupDate || order.date);
  const horaEntrega = order.pickupTime || order.time || 'Não informado';
  const unidadeRetirada = order.unidadeRetirada || order.unidade || 'Sede';
  const modalidade = order.deliveryType || order.modalidade || 'Retirada';
  const dataCriacao = order.createdAt ? new Date(order.createdAt).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR');

  const total = Number(order.total || order.valorTotal || order.totalValue || 0);
  const sinal = Number(order.sinal || order.valorSinal || order.entranceFee || (total * 0.5));
  const restante = Math.max(0, total - sinal);

  const itemsList: { title: string; details: string[] }[] = [];

  // 1. Torta Doce / Torta Clássica (Torta Inteira)
  if (order.hasTorta || order.hasTortaDoce || order.tortaDoceTamanho || order.tortaTamanho) {
    itemsList.push({
      title: `Torta Doce ${order.tortaDoceModelo === '2' ? 'Ninho & Morangos - Modelo 2' : order.tortaDoceModelo === '3' ? 'Red Velvet & Recheios Especiais Premium' : 'Clássica - Modelo 4'}${order.tortaRecheioEspecial ? ` (${order.tortaRecheioEspecial.replace(/_/g, ' ')})` : ''}`,
      details: [
        `Tamanho: ${order.tortaDoceTamanho || order.tortaTamanho || 'Padrão'}`,
        `Modelo de decoração: Modelo 4`,
        order.tortaDoceMassa || order.tortaMassa ? `Massa: ${order.tortaDoceMassa === 'red_velvet' || order.tortaRecheioEspecial === 'red_velvet' ? 'Red Velvet Exclusiva' : order.tortaDoceMassa || order.tortaMassa}` : '',
        order.tortaRecheioEspecial ? `Recheio Especial: ${order.tortaRecheioEspecial.replace(/_/g, ' ')}` : '',
        order.tortaRecheiosTradicionais?.length ? `Recheios Tradicionais: ${order.tortaRecheiosTradicionais.join(', ')}` : '',
        order.tortaDoceRecheiosTradicionais?.length ? `Recheios Tradicionais: ${order.tortaDoceRecheiosTradicionais.join(', ')}` : '',
        order.hasMorangoAdicional ? `Adicional de Morangos: Sim (Tamanho ${order.morangoTamanho || order.tortaTamanho || 'P'})` : '',
        order.observacoesTorta || order.observacoes ? `Observações / Tema: ${order.observacoesTorta || order.observacoes}` : ''
      ].filter(Boolean)
    });
  }

  // 2. Torta Salgada
  if (order.hasTortaSalgada || order.tortaSalgadaTamanho || order.tortaSalgadaSabor) {
    const saborStr = order.tortaSalgadaSabor ? order.tortaSalgadaSabor.replace(/_/g, ' ') : 'Especial';
    const fullName = saborStr.toLowerCase().includes('camarao') ? 'Torta Salgada Nobre de Camarão' : 'Torta Salgada de Frango Cremoso';
    itemsList.push({
      title: fullName,
      details: [
        `Tamanho: ${order.tortaSalgadaTamanho || 'Único'}`,
        order.tortaSalgadaSabores?.length ? `Sabores: ${order.tortaSalgadaSabores.join(', ')}` : `Sabor: ${saborStr}`,
        order.observacoesTortaSalgada ? `Observações: ${order.observacoesTortaSalgada}` : ''
      ].filter(Boolean)
    });
  }

  // 3. Empadão
  if (order.hasEmpadao || order.empadaoTipo || order.empadaoForma) {
    const recheioStr = order.empadaoRecheio ? order.empadaoRecheio.replace(/_/g, ' ') : 'Frango Supremo';
    const empadaoName = recheioStr.toLowerCase().includes('camarao') 
      ? 'Empadão Artesanal de Camarão Fresco' 
      : recheioStr.toLowerCase().includes('carne') || recheioStr.toLowerCase().includes('sol') 
      ? 'Empadão Artesanal de Carne de Sol' 
      : 'Empadão Artesanal de Frango Supremo';
    itemsList.push({
      title: empadaoName,
      details: [
        `Forma / Tamanho: ${order.empadaoForma || 'Retangular'}`,
        `Recheio: ${recheioStr}`,
        order.empadaoAdicionais?.length ? `Adicionais: ${order.empadaoAdicionais.join(', ')}` : ''
      ].filter(Boolean)
    });
  }

  // 4. Mini Salgados
  if (order.hasMiniSalgados || (order.miniSalgadoQtd && Number(order.miniSalgadoQtd) > 0)) {
    const qtd = order.miniSalgadoQtd || '50';
    const salgName = Number(qtd) >= 100 ? 'Cento de Mini Salgados Fritos para Festa (18g)' : 'Meio Cento de Mini Salgados Fritos (18g)';
    itemsList.push({
      title: salgName,
      details: [
        `Quantidade: ${qtd} unidades (18g)`,
        order.miniSalgadoSabores?.length ? `Sabores: ${order.miniSalgadoSabores.map(s => s.replace(/_/g, ' ')).join(', ')}` : ''
      ].filter(Boolean)
    });
  }

  // 5. Sobremesa no Box
  if (order.hasBox || order.boxTamanho || order.boxTam || order.boxSabor) {
    const tam = order.boxTamanho || order.boxTam || 'P';
    itemsList.push({
      title: `Sobremesa no Box Karolícias (Tamanho ${tam})`,
      details: [
        `Tamanho: ${tam}`,
        order.boxSabor ? `Sabor / Camada: ${order.boxSabor.replace(/_/g, ' ')}` : ''
      ].filter(Boolean)
    });
  }

  // 6. Mini Bolo
  if (order.hasMiniBolo || order.miniBoloTipo) {
    itemsList.push({
      title: `Mini Bolo Artesanal Karolícias (Opção ${order.miniBoloTipo || '1'})`,
      details: [
        `Tipo / Opção: ${order.miniBoloTipo || '1'}`,
        order.miniBoloMassa ? `Massa: ${order.miniBoloMassa}` : '',
        order.miniBoloSabores?.length ? `Recheios: ${order.miniBoloSabores.join(' e ')}` : '',
        order.miniBoloTopoMensagem ? `Mensagem do Topo: "${order.miniBoloTopoMensagem}"` : ''
      ].filter(Boolean)
    });
  }

  // 7. Dia dos Pais / Coleções Especiais
  if (order.hasDiaDosPaisTorta || order.diaDosPaisTortaTamanho) {
    itemsList.push({
      title: `Torta Dia dos Pais: ${order.diaDosPaisTortaModelo || 'Especial'}`,
      details: [
        `Tamanho: ${order.diaDosPaisTortaTamanho}`,
        order.diaDosPaisTortaMassa ? `Massa: ${order.diaDosPaisTortaMassa}` : '',
        order.diaDosPaisTortaRecheios?.length ? `Recheios: ${order.diaDosPaisTortaRecheios.join(', ')}` : ''
      ].filter(Boolean)
    });
  }

  if (order.hasDiaDosPaisBox || order.diaDosPaisBoxSabor) {
    itemsList.push({
      title: `Box Dia dos Pais`,
      details: [
        order.diaDosPaisBoxSabor ? `Sabor: ${order.diaDosPaisBoxSabor}` : ''
      ].filter(Boolean)
    });
  }

  // 7.5. Cardápio de Natal
  if (order.hasBoloGuirlanda) {
    itemsList.push({
      title: `Bolo Guirlanda (Natal)`,
      details: [
        `Quantidade: ${order.boloGuirlandaQtd || 1} unidade(s)`,
        `Peso médio: Aprox. 1,1kg`,
        `Decoração: Briganache de chocolate, morangos e brigadeiros`
      ]
    });
  }

  if (order.hasTortaKremosa) {
    itemsList.push({
      title: `Torta Kremosa Salgada (Natal)`,
      details: [
        `Sabor: ${order.tortaKremosaSabor === 'camarao_cremoso' ? 'Camarão Cremoso' : 'Frango Cremoso'}`,
        `Dimensões: 22cm de diâmetro x 3,5cm de altura (~8 pessoas)`
      ]
    });
  }

  if (order.hasTortaNatal) {
    itemsList.push({
      title: `Torta de Natal - ${order.tortaNatalModelo || 'Modelo 1'}`,
      details: [
        `Peso/Tamanho: ${order.tortaNatalPeso || 'Padrão'}`,
        order.tortaNatalMassa ? `Massa: ${order.tortaNatalMassa === 'exclusiva_red_velvet' ? 'Velvet Vermelha' : order.tortaNatalMassa}` : '',
        order.tortaNatalRecheioEspecial ? `Recheio Especial: ${String(order.tortaNatalRecheioEspecial).replace(/_/g, ' ')}` : '',
        order.tortaNatalRecheiosTradicionais?.length ? `Recheios Tradicionais: ${order.tortaNatalRecheiosTradicionais.join(', ')}` : ''
      ].filter(Boolean)
    });
  }

  if (order.hasRabanada) {
    itemsList.push({
      title: `Rabanada (Natal)`,
      details: [
        `Quantidade: ${order.rabanadaQtd || 1} porção(ões) com 10 unidades`,
        `Valor: A confirmar / sob consulta`
      ]
    });
  }

  // 8. General Items array
  if (order.items && Array.isArray(order.items) && order.items.length > 0) {
    order.items.forEach((it: any) => {
      itemsList.push({
        title: it.name || it.title || 'Item do Pedido',
        details: [
          `Quantidade: ${it.quantity || 1}`,
          it.observation ? `Observação: ${it.observation}` : '',
          it.price ? `Preço Unitário: ${formatCurrency(it.price)}` : ''
        ].filter(Boolean)
      });
    });
  }

  if (itemsList.length === 0) {
    const rawDetails: string[] = [];
    Object.keys(order).forEach(k => {
      if (!['id', 'protocol', 'protocolo', 'clientName', 'nomeCliente', 'clientPhone', 'whatsapp', 'status', 'total', 'valorTotal', 'totalValue', 'sinal', 'valorSinal', 'entranceFee', 'createdAt', 'receipt_url', 'comprovante'].includes(k)) {
        const val = order[k];
        if (val !== null && val !== undefined && val !== '' && typeof val !== 'object') {
          rawDetails.push(`${k}: ${val}`);
        } else if (Array.isArray(val) && val.length > 0) {
          rawDetails.push(`${k}: ${val.join(', ')}`);
        }
      }
    });

    itemsList.push({
      title: `Solicitação / Encomenda Geral`,
      details: rawDetails.length > 0 ? rawDetails : [`Protocolo único: ${protocol}`]
    });
  }

  const printHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Comandas Elgin i9 - ${protocol}</title>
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
          <span class="protocol-box">PEDIDO #${protocol}</span>
          <span class="status-badge">[${order.status || "PENDENTE"}]</span>
        </div>
      </div>

      <div class="section-title">DADOS DO CLIENTE / RETIRADA</div>
      <div style="font-size: 11px; line-height: 1.3;">
        <div style="margin-bottom: 2px;"><strong>CLIENTE:</strong> ${clientName}</div>
        <div style="margin-bottom: 2px;"><strong>FONE:</strong> ${clientPhone}</div>
        <div style="margin-bottom: 2px;"><strong>RETIRADA:</strong> ${dataEntrega} AS ${horaEntrega}</div>
        <div style="margin-bottom: 2px;"><strong>LOCAL:</strong> ${modalidade} - ${unidadeRetirada}</div>
        <div><strong>REGISTRO:</strong> ${dataCriacao}</div>
      </div>

      <div class="section-title">PRODUTO DA COMANDA</div>
      <div class="items-list">
        <div class="item-block" style="border-bottom: none;">
          <div class="item-title">* ${item.title}</div>
          <ul class="item-details">
            ${item.details.map(d => `<li>${d}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="values-box">
        <div class="values-row">
          <span>Sinal Entrada (50%):</span>
          <strong>${formatCurrency(sinal)}</strong>
        </div>
        <div class="values-row">
          <span>Restante Retirada:</span>
          <strong>${formatCurrency(restante)}</strong>
        </div>
        <div style="font-size: 10px; margin-top: 2px;">
          ${(order.receipt_url || order.comprovante || order.receipt_base64 || order.comprovante_base64) ? "[X] COMPROVANTE ANEXADO" : "[ ] AGUARDANDO COMPROVANTE"}
        </div>
        <div class="total-row">
          <span>VALOR TOTAL:</span>
          <span>${formatCurrency(total)}</span>
        </div>
      </div>

      <div class="footer">
        <div>Karolicias Confeitaria - Amor em cada detalhe</div>
        <div>Protocolo: ${protocol}</div>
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
      }, 400);
    };
  </script>
</body>
</html>`;

  const printWindow = window.open('', '_blank', 'width=850,height=950');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();
    printWindow.focus();
  } else {
    const iframe = document.createElement("iframe");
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
      setTimeout(() => {
        try {
          iframe.contentWindow?.print();
        } catch {}
      }, 500);
    }
  }
}
