import React, { useState, useEffect } from "react";
import { Calendar, Clock, Cake, ShoppingBag, Gift, BadgeCent, Eye, FileDown, Printer } from "lucide-react";
import { Order } from "../types";
import { formatDateToBR } from "../utils/dateUtils";
import { printOrder } from "../utils/printOrder";

function OrderReceiptViewer({ fileSource, protocol }: { fileSource: string; protocol: string }) {
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);

  if (!fileSource) return null;

  const getCleanUrl = (source: string): string => {
    if (!source || typeof source !== "string") return "";
    if (source.startsWith("data:")) return source;
    
    let clean = source.trim();
    if (clean.includes("agkkzrvsbojpjmyoioaw.supabase.co") || clean.includes("tfjgtsqdsforybfltxua.supabase.co")) {
      clean = clean
        .replace("agkkzrvsbojpjmyoioaw.supabase.co", "ynbnshwexitzzyowboex.supabase.co")
        .replace("tfjgtsqdsforybfltxua.supabase.co", "ynbnshwexitzzyowboex.supabase.co")
        .replace("/object/authenticated/", "/object/public/");
    }
    
    if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
      const isPdf = clean.toLowerCase().endsWith(".pdf");
      const subFolder = isPdf ? "pdf/" : "";
      const path = clean.startsWith("pdf/") ? clean : `${subFolder}${clean}`;
      clean = `https://ynbnshwexitzzyowboex.supabase.co/storage/v1/object/public/comprovantes/${path}`;
    }
    return clean;
  };

  const resolvedSrc = getCleanUrl(fileSource);
  const isPdfData = fileSource.startsWith("data:application/pdf");
  const isPdfUrl = (resolvedSrc || fileSource).toLowerCase().includes(".pdf");
  const isPdf = isPdfData || isPdfUrl;

  if (isPdf) {
    return (
      <div className="w-full space-y-2.5">
        <div className="border border-[#c8993a]/40 rounded-2xl overflow-hidden bg-white p-3 shadow-3xs space-y-2">
          <div className="flex items-center justify-between border-b border-[#c8993a]/20 pb-2">
            <span className="text-[11px] font-black text-[#1a3d28] flex items-center gap-1.5">
              <span>📄</span>
              <span>Comprovante em PDF ({protocol})</span>
            </span>
            <a 
              href={resolvedSrc} 
              target="_blank" 
              rel="noopener noreferrer"
              className="px-3 py-1 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/50 text-white rounded-lg text-[10px] font-black transition duration-150 flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Eye className="w-3 h-3 text-[#e5c678]" />
              <span>Abrir PDF em Nova Aba</span>
            </a>
          </div>
          <iframe 
            src={resolvedSrc} 
            title={`Comprovante PDF ${protocol}`}
            className="w-full h-64 rounded-xl border border-[#c8993a]/25 bg-[#fcf7f5]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div className="border border-[#c8993a]/40 rounded-2xl overflow-hidden bg-[#fcf7f5] relative min-h-[140px] flex items-center justify-center p-3">
        {loading && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#fcf7f5]/80 z-10">
            <span className="w-5 h-5 border-2 border-[#1a3d28] border-t-transparent rounded-full animate-spin"></span>
          </div>
        )}
        {hasError ? (
          <div className="text-center p-4 space-y-2">
            <span className="text-2xl">🧾</span>
            <p className="text-[11px] font-bold text-gray-700">Comprovante em Anexo</p>
            <p className="text-[10px] text-gray-400">Arquivo registrado com o protocolo {protocol}</p>
            <a 
              href={resolvedSrc} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1 bg-[#1a3d28] text-white rounded-lg text-[10px] font-extrabold hover:bg-[#122b1c] transition cursor-pointer"
            >
              <Eye className="w-3 h-3 text-[#e5c678]" />
              <span>Visualizar / Abrir Arquivo</span>
            </a>
          </div>
        ) : (
          <img 
            src={resolvedSrc} 
            alt={`Comprovante do Pedido ${protocol}`} 
            className={`max-h-[220px] w-auto mx-auto object-contain rounded-xl shadow-2xs transition-all ${loading ? 'opacity-0' : 'opacity-100'}`}
            onLoad={() => setLoading(false)}
            onError={() => {
              setHasError(true);
              setLoading(false);
            }}
          />
        )}
      </div>

      {!hasError && (
        <div className="flex gap-2">
          <a 
            href={resolvedSrc} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex-1 text-center py-2 bg-white text-[#1a3d28] font-black rounded-xl text-[10px] hover:bg-[#fcf7f5] transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 border border-[#c8993a]/40 shadow-3xs"
          >
            <Eye className="w-3.5 h-3.5 text-[#c8993a]" />
            <span>Abrir Imagem em Tamanho Cheio</span>
          </a>
        </div>
      )}
    </div>
  );
}

interface OrderCardProps {
  order: Order;
}

export default function OrderCard({ order }: OrderCardProps): React.JSX.Element {
  // Determine status color system
  let statusBg = "bg-neutral-800 text-white border-neutral-700";
  let statusLabel = order.status || "Pendente";
  
  const statusLower = statusLabel.toLowerCase();

  // We keep the same dark background for all statuses as requested by user
  // but we can vary the border or a small dot if we want to keep some distinction, 
  // though the user asked for "fundo escuro e letra branca" for all.


  // Compile list of ordered details
  const items: { type: "torta" | "empadao" | "box" | "tortaSalgada" | "miniBolo" | "miniSalgados"; label: string }[] = [];

  if (order.hasTorta) {
    const modeloStr = order.tortaModelo ? `Modelo ${order.tortaModelo}` : "Padrão";
    const recheioStr = order.tortaRecheioEspecial && order.tortaRecheioEspecial !== "nenhum"
      ? String(order.tortaRecheioEspecial).replace(/_/g, " ")
      : (order.tortaRecheiosTradicionais || []).join(", ");
    items.push({
      type: "torta",
      label: `Torta ${order.tortaTamanho || "P"} (${modeloStr})${recheioStr ? ` - ${recheioStr}` : ""}`
    });
  }
  if (order.hasEmpadao) {
    const recMap: Record<string, string> = {
      frango: "Frango Supremo",
      carne_sol: "Carne de Sol",
      camarao: "Camarão Fresco"
    };
    const recLabel = (order.empadaoRecheio && recMap[order.empadaoRecheio]) || order.empadaoRecheio || "Frango Supremo";
    const formaLabel = order.empadaoForma === "redonda" ? "Redondo" : order.empadaoForma === "retangular" ? "Retangular" : (order.empadaoForma || "");
    items.push({
      type: "empadao",
      label: `Empadão ${formaLabel ? `(${formaLabel}) ` : ""}de ${recLabel}`
    });
  }
  if (order.hasBox) {
    const boxMap: Record<string, string> = {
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
    const boxTam = order.boxTamanho || order.boxTam || "M";
    const boxFlavor = (order.boxSabor && boxMap[order.boxSabor]) || (order.boxSabor ? order.boxSabor.replace(/_/g, " ") : "Tradicional");
    items.push({
      type: "box",
      label: `Sobremesa no Box ${boxTam} - ${boxFlavor}`
    });
  }
  
  if (order.hasMiniBolo) {
    items.push({
      type: "miniBolo",
      label: `Mini Bolo Opção ${order.miniBoloTipo} - Massa ${order.miniBoloMassa === "chocolate" ? "Chocolate" : "Branca"} - Recheio: ${(order.miniBoloSabores || []).join(" e ")}`
    });
  }

  if (order.hasTortaSalgada) {
    items.push({
      type: "tortaSalgada",
      label: `Torta Salgada${order.tortaSalgadaTamanho ? ` (${order.tortaSalgadaTamanho})` : ""}: ${order.tortaSalgadaSabor === "frango" ? "Frango" : order.tortaSalgadaSabor === "frango_passas" ? "Frango c/ Passas" : "Camarão"}`
    });
  }

  if (order.hasTortaDoce) {
    const modelStr = order.tortaDoceModelo ? `Modelo ${order.tortaDoceModelo}` : "";
    const recheioStr = order.tortaDoceRecheio === "brigadeiro" ? "Brigadeiro Gourmet" : order.tortaDoceRecheio === "beijinho" ? "Beijinho" : order.tortaDoceRecheio === "doce_leite" ? "Doce de Leite" : order.tortaDoceRecheio === "leite_ninho" ? "Leite Ninho" : order.tortaDoceRecheio === "prestigio" ? "Prestígio" : order.tortaDoceRecheio === "ninho_brigadeiro" ? "Ninho + Brigadeiro" : order.tortaDoceRecheio || "";
    items.push({
      type: "torta",
      label: `Torta Doce (${order.tortaDoceTamanho}) - ${modelStr} - Massa: ${order.tortaDoceMassa} - Recheio: ${recheioStr}`
    });
  }

  if (order.hasDiaDosPaisTorta) {
    items.push({
      type: "torta",
      label: `Torta Especial Dia dos Pais (${order.diaDosPaisTortaTamanho || "P"}) - Modelo ${order.diaDosPaisTortaModelo === "1" ? "Ferrero Rocher" : order.diaDosPaisTortaModelo === "2" ? "Dois Tons / Ouro" : "Chocolate Trufado"} - Massa ${order.diaDosPaisTortaMassa} - Recheio: ${(order.diaDosPaisTortaRecheios || []).join(" e ")}`
    });
  }

  if (order.hasDiaDosPaisCoracaoTrufado) {
    items.push({
      type: "box",
      label: `Coração Trufado Dia dos Pais (R$ 90,00)`
    });
  }

  if (order.hasDiaDosPaisTortaNaTaca) {
    items.push({
      type: "box",
      label: `Torta na Taça Dia dos Pais (R$ 150,00)`
    });
  }

  if (order.hasDiaDosPaisBox) {
    items.push({
      type: "box",
      label: `Festa na Box Dia dos Pais (Refrigerante: ${order.diaDosPaisBoxSabor || "Guaraná"}) (R$ 120,00)`
    });
  }

  if (order.hasBoloGuirlanda) {
    items.push({
      type: "torta",
      label: `Bolo Guirlanda (${order.boloGuirlandaQtd || 1}x - Aprox. 1,1kg)`
    });
  }

  if (order.hasTortaKremosa) {
    const kremosaAds = Array.isArray(order.tortaKremosaAdicionais) && order.tortaKremosaAdicionais.length > 0
      ? ` • Adicionais: ${order.tortaKremosaAdicionais.join(", ")}`
      : "";
    items.push({
      type: "tortaSalgada",
      label: `Torta Kremosa Salgada: ${order.tortaKremosaSabor === "camarao_cremoso" ? "Camarão Cremoso" : "Frango Cremoso"}${kremosaAds}`
    });
  }

  if (order.hasTortaNatal) {
    const recheioText = order.tortaNatalRecheioEspecial
      ? String(order.tortaNatalRecheioEspecial).replace(/_/g, " ")
      : (order.tortaNatalRecheiosTradicionais || []).join(" e ");
    const massaNatalText = order.tortaNatalMassa === "exclusiva_red_velvet" || order.tortaNatalRecheioEspecial === "red_velvet"
      ? "Red Velvet Exclusiva"
      : order.tortaNatalMassa === "branca"
      ? "Branca Amanteigada"
      : order.tortaNatalMassa === "chocolate"
      ? "Chocolate"
      : (order.tortaNatalMassa || "Padrão");
    items.push({
      type: "torta",
      label: `Torta de Natal (${order.tortaNatalModelo || "Modelo 1"} • ${order.tortaNatalPeso || ""}) - Massa: ${massaNatalText}${recheioText ? ` - Recheio: ${recheioText}` : ""}`
    });
  }

  if (order.hasRabanada) {
    items.push({
      type: "box",
      label: `Rabanada (${order.rabanadaQtd || 1} porção(ões) c/ 10 un)`
    });
  }

  if (order.hasNatalBox) {
    const natalBoxFlavors: Record<string, string> = {
      ninho_morangos: "Ninho com morangos",
      chocolate_morangos: "Chocolate com morangos",
      maracuja_choc_branco: "Maracujá com chocolate branco",
      delicia_abacaxi: "Delícia de abacaxi (não leva pedaços e bolo)",
      sonho_valsa: "Sonho de Valsa",
      ouro_branco: "Ouro Branco"
    };
    const natalBoxPrices: Record<string, { M: number; G: number }> = {
      ninho_morangos: { M: 240, G: 340 },
      chocolate_morangos: { M: 240, G: 340 },
      sonho_valsa: { M: 240, G: 340 },
      ouro_branco: { M: 240, G: 340 },
      delicia_abacaxi: { M: 220, G: 320 },
      maracuja_choc_branco: { M: 220, G: 320 }
    };
    const tamKey = order.natalBoxTamanho === "G" ? "G" : "M";
    const tamStr = order.natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg";
    const sabStr = (order.natalBoxSabor && natalBoxFlavors[order.natalBoxSabor]) || order.natalBoxSabor || "";
    const boxPrice = order.natalBoxSabor && natalBoxPrices[order.natalBoxSabor] ? natalBoxPrices[order.natalBoxSabor][tamKey] : 0;
    items.push({
      type: "box",
      label: `Sobremesas Box (Natal) • ${tamStr}${sabStr ? ` - ${sabStr}` : ""}${boxPrice > 0 ? ` (R$ ${boxPrice.toFixed(2).replace(".", ",")})` : ""}`
    });
  }

  if (order.hasMiniSalgados) {
    const formatSabores = (sabores: any) => {
      if (!sabores) return "";
      const list = Array.isArray(sabores) ? sabores : [sabores];
      const map: Record<string, string> = {
        coxinha_frango: "Coxinha de frango 18g",
        risole_carne_sol: "Risole carne de sol 18g",
        quibe: "Quibe 18g",
        bolinha_pizza: "Risole de Pizza 18g",
        bolinha_queijo: "Bolinha de queijo 18g"
      };
      return list.map(s => map[s] || String(s).replace(/_/g, " ")).join(", ");
    };

    items.push({
      type: "miniSalgados",
      label: `Mini Salgados (${order.miniSalgadoQtd} un - 18g) - ${formatSabores(order.miniSalgadoSabores)}`
    });
  }

  // Format currency
  const formatValue = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return "R$ 0,00";
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  return (
    <div 
      className="bg-[#fcf7f5] border border-[#c8993a]/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
      id={`order-card-${order.protocol}`}
    >
      {/* Decorative side accent */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#1a3d28] via-[#c8993a] to-[#e84878]"></div>

      <div className="flex items-center justify-between gap-2">
        <span className="font-extrabold text-[#1a3d28] text-sm tracking-wide bg-white border border-[#c8993a]/50 px-3 py-1 rounded-full">
          {order.protocol}
        </span>
        <span className={`text-[10px] font-extrabold uppercase tracking-wider border px-2.5 py-1 rounded-lg ${statusBg}`}>
          {statusLabel}
        </span>
      </div>
      
      <div className="mt-4">
        <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Cliente</span>
        <h5 className="text-base font-bold text-gray-800 leading-tight">
          {order.clientName}
        </h5>
        
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs text-gray-600">
          <span className="flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1a3d28] shrink-0" />
            <span>Retirada: <strong>{formatDateToBR(order.pickupDate)}</strong></span>
          </span>
          <span className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-[#c8993a] shrink-0" />
            <span>Horário: <strong>{order.pickupTime}</strong></span>
          </span>
        </div>
      </div>
      
      {/* Order Items Breakdown */}
      {items.length > 0 && (
        <div className="border-t border-dashed border-[#c8993a]/30 pt-3.5 mt-3.5">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2 block">Itens do Pedido</span>
          <ul className="space-y-2">
            {items.map((item, idx) => (
              <li key={idx} className="text-xs text-gray-700 flex items-start space-x-2.5 leading-tight">
                {item.type === "torta" && <Cake className="w-4 h-4 text-[#e84878] shrink-0 mt-0.5" />}
                {item.type === "empadao" && <ShoppingBag className="w-4 h-4 text-[#c8993a] shrink-0 mt-0.5" />}
                {item.type === "box" && <Gift className="w-4 h-4 text-[#1a3d28] shrink-0 mt-0.5" />}
                {item.type === "miniBolo" && <Cake className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                {item.type === "tortaSalgada" && <ShoppingBag className="w-4 h-4 text-[#1a3d28] shrink-0 mt-0.5" />}
                {item.type === "miniSalgados" && <Gift className="w-4 h-4 text-[#c8993a] shrink-0 mt-0.5" />}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {/* COMPROVANTE PREVIEW FOR CLIENT TRACKING */}
      {(order.receipt_url || order.comprovante || order.receipt_base64 || order.comprovante_base64) && (
        <div className="border-t border-dashed border-[#c8993a]/30 pt-3.5 mt-3.5 space-y-2">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider block">Comprovante de Pagamento Anexado</span>
          <OrderReceiptViewer 
            fileSource={order.receipt_url || order.comprovante || order.receipt_base64 || order.comprovante_base64 || ""} 
            protocol={order.protocol} 
          />
        </div>
      )}
      
      <div className="border-t border-[#c8993a]/25 pt-3.5 mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-gray-600">
          Total: <strong className="text-[#1a3d28] text-base font-extrabold">{formatValue(order.totalValue)}</strong>
        </div>
        
        <div className="flex items-center gap-2">
          {order.entranceFee !== undefined && order.entranceFee > 0 && (
            <span className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md flex items-center gap-1">
              <BadgeCent className="w-3.5 h-3.5" />
              Sinal Pago: {formatValue(order.entranceFee)}
            </span>
          )}

          <button
            type="button"
            onClick={() => printOrder(order)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/50 text-white font-extrabold text-[11px] rounded-xl shadow-xs hover:shadow transition cursor-pointer"
            title="Imprimir ficha completa deste pedido"
          >
            <Printer className="w-3.5 h-3.5 text-[#e5c678]" />
            <span>Imprimir Pedido</span>
          </button>
        </div>
      </div>
    </div>
  );
}
