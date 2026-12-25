import { isStoreCurrentlyClosed, isSlotBlocked, isDateFullyBlocked, getNextAvailableRetrievalDate, getAvailableHoursForDate, getBrasiliaTime, isPast1930Brasilia, getTomorrowBrasiliaDate } from "../utils/storeStatus";
import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Cake,
  ShieldAlert,
  Info,
  Plus,
  Minus,
  Trash,
  Trash2,
  UploadCloud,
  Check,
  Sparkles,
  Loader2,
  ShoppingBag,
  CreditCard,
  Gift,
  ArrowLeft,
  Send,
  Copy,
  Lock,
  CheckCircle2
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { BlockedConfigs } from "../types";
import { prepareFileForUpload, MAX_IMAGE_SIZE_BEFORE_COMPRESSION, MAX_PDF_SIZE_BEFORE_COMPRESSION, PreparedUpload } from "../utils/fileOptimization";
import ProductImageThumbnail from "./ProductImageThumbnail";

function generatePixPayload(chave: string, nomeRemetente: string, cidade: string, valor: string): string {
  const pad = (s: string) => s.length.toString().padStart(2, "0");

  const gui = "br.gov.bcb.pix";
  const accountInfo = "00" + pad(gui) + gui + "01" + pad(chave) + chave;

  const txId = "***";
  const additionalData = "05" + pad(txId) + txId;

  const payload = [
    "000201",
    "26" + pad(accountInfo) + accountInfo,
    "52040000",
    "5303986",
    valor ? "54" + pad(valor) + valor : "",
    "5802BR",
    "59" + pad(nomeRemetente) + nomeRemetente,
    "60" + pad(cidade) + cidade,
    "62" + pad(additionalData) + additionalData,
    "6304"
  ].join("");

  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
    }
  }
  const crcHex = (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");

  return payload + crcHex;
}

interface AnoNovoFormViewProps {
  onBackToMenu: (createdProtocol?: string) => void;
  supabaseService: any;
  blockedConfigs?: BlockedConfigs;
}

interface AnoNovoTortaModel {
  id: string;
  nome: string;
  subtitulo: string;
  imagem: string;
  fotoReal: string;
  opcoesPeso: { id: string; label: string; price: number }[];
}

const ANONOVO_TORTAS_MODELOS: AnoNovoTortaModel[] = [
  {
    id: "Modelo 01",
    nome: "Modelo 01 - Cobertura em Chantininho",
    subtitulo: "Topo Feliz Ano Novo com Taças Incluso",
    imagem: "/assets/anonovo/modelo-01.jpeg",
    fotoReal: "/assets/anonovo/foto-01.jpeg",
    opcoesPeso: [
      { id: "Pequena", label: "Pequena (Aprox. 1,4kg)", price: 160 },
      { id: "Média", label: "Média (Aprox. 2,2kg)", price: 250 },
      { id: "Grande", label: "Grande (Aprox. 3,8kg)", price: 320 }
    ]
  },
  {
    id: "Modelo 02",
    nome: "Modelo 02 - Cobertura em Chantininho",
    subtitulo: "Topo Feliz Ano Novo Dourado e Branco Incluso",
    imagem: "/assets/anonovo/modelo-02.jpeg",
    fotoReal: "/assets/anonovo/foto-02.jpeg",
    opcoesPeso: [
      { id: "Pequena", label: "Pequena (Aprox. 1,4kg)", price: 160 },
      { id: "Média", label: "Média (Aprox. 2,2kg)", price: 250 },
      { id: "Grande", label: "Grande (Aprox. 3,8kg)", price: 320 }
    ]
  },
  {
    id: "Modelo 03",
    nome: "Modelo 03 - Cobertura em Chantininho",
    subtitulo: "Decoração especial com morangos e cerejas frescas",
    imagem: "/assets/anonovo/modelo-03.jpeg",
    fotoReal: "/assets/anonovo/foto-03.jpeg",
    opcoesPeso: [
      { id: "Pequena", label: "Pequena (Aprox. 1,4kg)", price: 160 },
      { id: "Média", label: "Média (Aprox. 2,2kg)", price: 250 },
      { id: "Grande", label: "Grande (Aprox. 3,8kg)", price: 320 }
    ]
  }
];

export default function AnoNovoFormView({ onBackToMenu, supabaseService, blockedConfigs }: AnoNovoFormViewProps): React.JSX.Element {
  const getInitialDraft = () => {
    try {
      const saved = localStorage.getItem("karolicias_draft_anonovo_v1");
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  };
  const draft = getInitialDraft();

  // CLIENT REGISTRATION INFO
  const [nome, setNome] = useState<string>(draft?.nome || "");
  const [telefone, setTelefone] = useState<string>(draft?.telefone || "");
  const [dataRetirada, setDataRetirada] = useState<string>(draft?.dataRetirada || "");
  const [horarioRetirada, setHorarioRetirada] = useState<string>(draft?.horarioRetirada || "");
  const [horariosDisponiveis, setHorariosDisponiveis] = useState<string[]>([]);

  // PRODUCT: TORTAS DE ANO NOVO (MODELOS 01 A 03)
  const [tortaAnoNovoModelo, setTortaAnoNovoModelo] = useState<string>(draft?.tortaAnoNovoModelo || "");
  const [tortaAnoNovoPeso, setTortaAnoNovoPeso] = useState<string>(draft?.tortaAnoNovoPeso || "");
  const [tortaAnoNovoMassa, setTortaAnoNovoMassa] = useState<string>(draft?.tortaAnoNovoMassa || "");
  const [tortaAnoNovoRecheiosTradicionais, setTortaAnoNovoRecheiosTradicionais] = useState<string[]>(draft?.tortaAnoNovoRecheiosTradicionais || []);
  const [tortaAnoNovoRecheioEspecial, setTortaAnoNovoRecheioEspecial] = useState<string>(draft?.tortaAnoNovoRecheioEspecial || "");

  // FILE UPLOAD AND METRICS
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [optimizationResult, setOptimizationResult] = useState<PreparedUpload | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // PORTAL MODALS & STATES
  const isResettingRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [protocolo, setProtocolo] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showComprovanteAlertModal, setShowComprovanteAlertModal] = useState(false);
  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [showRedVelvetModal, setShowRedVelvetModal] = useState(false);
  const [showNinhoFrutasModal, setShowNinhoFrutasModal] = useState(false);
  const [recheioPopupMessage, setRecheioPopupMessage] = useState("");
  const [genericError, setGenericError] = useState("");
  const [pixCopied, setPixCopied] = useState(false);

  const [redVelvetDataMin, setRedVelvetDataMin] = useState("");
  const [ninhoFrutasDataMin, setNinhoFrutasDataMin] = useState("");

  useEffect(() => {
    setDataRetirada((prev) => {
      if (!prev || isDateFullyBlocked(prev, blockedConfigs, true)) {
        return getNextAvailableRetrievalDate(blockedConfigs, true);
      }
      return prev;
    });
  }, [blockedConfigs]);

  useEffect(() => {
    if (!dataRetirada) {
      setHorariosDisponiveis([]);
      setHorarioRetirada("");
      return;
    }

    const list = getAvailableHoursForDate(dataRetirada, blockedConfigs, true);
    setHorariosDisponiveis(list);
    if (list.length > 0) {
      if (!list.includes(horarioRetirada)) {
        setHorarioRetirada(list[0]);
      }
    } else {
      setHorarioRetirada("");
    }
  }, [dataRetirada, blockedConfigs]);

  // Persist form selections to localStorage draft
  useEffect(() => {
    if (isResettingRef.current) return;

    const hasAnyContent = !!(
      nome.trim() ||
      telefone.trim() ||
      tortaAnoNovoModelo
    );

    if (!hasAnyContent) {
      try {
        localStorage.removeItem("karolicias_draft_anonovo_v1");
      } catch {}
      return;
    }

    const draftData = {
      nome,
      telefone,
      dataRetirada,
      horarioRetirada,
      tortaAnoNovoModelo,
      tortaAnoNovoPeso,
      tortaAnoNovoMassa,
      tortaAnoNovoRecheiosTradicionais,
      tortaAnoNovoRecheioEspecial
    };
    try {
      localStorage.setItem("karolicias_draft_anonovo_v1", JSON.stringify(draftData));
    } catch {}
  }, [
    nome,
    telefone,
    dataRetirada,
    horarioRetirada,
    tortaAnoNovoModelo,
    tortaAnoNovoPeso,
    tortaAnoNovoMassa,
    tortaAnoNovoRecheiosTradicionais,
    tortaAnoNovoRecheioEspecial
  ]);

  // Handle Admin / System validations
  useEffect(() => {
    if (tortaAnoNovoModelo && blockedConfigs?.anoNovoModelos?.includes(tortaAnoNovoModelo)) {
      setTortaAnoNovoModelo("");
      setTortaAnoNovoPeso("");
    } else if (tortaAnoNovoPeso && blockedConfigs?.anoNovoPesos?.includes(tortaAnoNovoPeso)) {
      setTortaAnoNovoPeso("");
    }
    if (tortaAnoNovoMassa && (blockedConfigs?.anoNovoMassas?.includes(tortaAnoNovoMassa) || blockedConfigs?.massas?.includes(tortaAnoNovoMassa))) {
      setTortaAnoNovoMassa("");
    }
    if (tortaAnoNovoRecheiosTradicionais.length > 0) {
      const filtered = tortaAnoNovoRecheiosTradicionais.filter(
        r => !blockedConfigs?.anoNovoRecheiosTradicionais?.includes(r) && !blockedConfigs?.recheiosTradicionais?.includes(r)
      );
      if (filtered.length !== tortaAnoNovoRecheiosTradicionais.length) {
        setTortaAnoNovoRecheiosTradicionais(filtered);
      }
    }
    if (tortaAnoNovoRecheioEspecial && (blockedConfigs?.anoNovoRecheiosEspeciais?.includes(tortaAnoNovoRecheioEspecial) || blockedConfigs?.recheiosEspeciais?.includes(tortaAnoNovoRecheioEspecial))) {
      setTortaAnoNovoRecheioEspecial("");
    }
  }, [blockedConfigs]);

  const handleSpecialRecheioClick = (spId: "red_velvet" | "ninho_frutas_vermelhas" | "ninho_morango") => {
    if (blockedConfigs?.anoNovoRecheiosEspeciais?.includes(spId) || blockedConfigs?.recheiosEspeciais?.includes(spId)) return;
    if (tortaAnoNovoRecheiosTradicionais.length > 0) {
      setRecheioPopupMessage("Não é possível selecionar um Recheio Especial porque você já escolheu Recheio(s) Tradicional(is). Desmarque os recheios tradicionais primeiro para liberar os recheios especiais.");
      return;
    }
    if (tortaAnoNovoRecheioEspecial === spId) {
      setTortaAnoNovoRecheioEspecial("");
      if (spId === "red_velvet") setRedVelvetDataMin("");
      if (spId === "ninho_frutas_vermelhas") setNinhoFrutasDataMin("");
      return;
    }
    if (tortaAnoNovoRecheioEspecial && tortaAnoNovoRecheioEspecial !== spId) {
      setRecheioPopupMessage("Você só pode escolher apenas 1 opção de Recheio Especial. Desmarque o recheio especial selecionado caso deseje escolher outro.");
      return;
    }

    setTortaAnoNovoRecheioEspecial(spId);
    if (spId === "red_velvet") {
      const minD = getNextAvailableRetrievalDate(blockedConfigs, true);
      setRedVelvetDataMin(minD);
      setShowRedVelvetModal(true);
    } else if (spId === "ninho_frutas_vermelhas") {
      const minD = getNextAvailableRetrievalDate(blockedConfigs, true);
      setNinhoFrutasDataMin(minD);
      setShowNinhoFrutasModal(true);
    }
  };

  const handleTraditionalRecheioToggle = (item: string) => {
    if (blockedConfigs?.anoNovoRecheiosTradicionais?.includes(item) || blockedConfigs?.recheiosTradicionais?.includes(item)) return;
    if (tortaAnoNovoRecheioEspecial) {
      setRecheioPopupMessage("Não é possível selecionar Recheios Tradicionais porque um Recheio Especial já está selecionado. Desmarque o recheio especial primeiro para liberar os tradicionais.");
      return;
    }
    const alreadySelected = tortaAnoNovoRecheiosTradicionais.includes(item);
    if (alreadySelected) {
      setTortaAnoNovoRecheiosTradicionais(prev => prev.filter(r => r !== item));
    } else {
      if (tortaAnoNovoRecheiosTradicionais.length >= 2) {
        setRecheioPopupMessage("Você pode selecionar no máximo 2 sabores de recheio tradicional.");
        return;
      }
      setTortaAnoNovoRecheiosTradicionais(prev => [...prev, item]);
    }
  };

  // Pricing calculation
  const selectedTortaModelObj = ANONOVO_TORTAS_MODELOS.find(m => m.id === tortaAnoNovoModelo);

  const getTortaAnoNovoPrice = (): number => {
    if (!selectedTortaModelObj || !tortaAnoNovoPeso) return 0;
    const pesoOpt = selectedTortaModelObj.opcoesPeso.find(p => p.id === tortaAnoNovoPeso);
    return pesoOpt ? pesoOpt.price : 0;
  };

  const totalGeral = getTortaAnoNovoPrice();

  // File handling
  const handleFileSelected = async (file: File) => {
    setGenericError("");
    setIsOptimizing(true);
    try {
      const res = await prepareFileForUpload(file);
      setOptimizationResult(res);
      setComprovante(file);
    } catch (err: any) {
      setGenericError(err.message || "Falha ao processar o arquivo anexado.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const isSubmitBlocked = blockedConfigs?.blockAnoNovoSubmit !== false;

  // Submit flow
  const handleInitialValidation = (e: React.FormEvent) => {
    e.preventDefault();
    setGenericError("");

    if (isSubmitBlocked) {
      setGenericError("O envio de novos pedidos de Ano Novo está temporariamente bloqueado pela administração.");
      return;
    }

    if (!nome.trim() || !telefone.trim()) {
      setGenericError("Por favor, preencha seu Nome e Telefone / WhatsApp.");
      return;
    }
    if (!dataRetirada) {
      setGenericError("Por favor, selecione a Data de Retirada.");
      return;
    }
    if (!horarioRetirada) {
      setGenericError("Por favor, selecione o Horário de Retirada.");
      return;
    }
    if (isDateFullyBlocked(dataRetirada, blockedConfigs, true)) {
      setGenericError("A data selecionada está bloqueada ou indisponível para novos pedidos. Escolha outra data.");
      return;
    }
    if (!tortaAnoNovoModelo) {
      setGenericError("Por favor, selecione um Modelo de Torta de Ano Novo.");
      return;
    }
    if (!tortaAnoNovoPeso) {
      setGenericError("Por favor, selecione o Tamanho / Peso da sua Torta de Ano Novo.");
      return;
    }
    if (blockedConfigs?.anoNovoModelos?.includes(tortaAnoNovoModelo)) {
      setGenericError("O modelo de torta selecionado está indisponível no momento.");
      return;
    }
    if (blockedConfigs?.anoNovoPesos?.includes(tortaAnoNovoPeso)) {
      setGenericError("O tamanho/peso selecionado está indisponível no momento.");
      return;
    }
    const isRedVelvetActive = tortaAnoNovoRecheioEspecial === "red_velvet";
    if (!isRedVelvetActive && !tortaAnoNovoMassa) {
      setGenericError("Por favor informe a massa da sua Torta de Ano Novo (Branca Amanteigada ou Chocolate).");
      return;
    }
    if (!isRedVelvetActive && (blockedConfigs?.anoNovoMassas?.includes(tortaAnoNovoMassa) || blockedConfigs?.massas?.includes(tortaAnoNovoMassa))) {
      setGenericError("A massa selecionada está temporariamente indisponível.");
      return;
    }
    if (!tortaAnoNovoRecheioEspecial && tortaAnoNovoRecheiosTradicionais.length === 0) {
      setGenericError("Escolha pelo menos uma opção de recheio (Tradicional ou Especial) para a sua Torta de Ano Novo.");
      return;
    }
    if (tortaAnoNovoRecheioEspecial && (blockedConfigs?.anoNovoRecheiosEspeciais?.includes(tortaAnoNovoRecheioEspecial) || blockedConfigs?.recheiosEspeciais?.includes(tortaAnoNovoRecheioEspecial))) {
      setGenericError("O recheio especial selecionado está bloqueado pela administração.");
      return;
    }
    if (tortaAnoNovoRecheiosTradicionais.some(r => blockedConfigs?.anoNovoRecheiosTradicionais?.includes(r) || blockedConfigs?.recheiosTradicionais?.includes(r))) {
      setGenericError("Um dos recheios tradicionais selecionados está bloqueado pela administração.");
      return;
    }
    if (tortaAnoNovoRecheioEspecial && tortaAnoNovoRecheiosTradicionais.length > 0) {
      setGenericError("Não é permitido misturar Recheio Especial com Recheio Tradicional.");
      return;
    }
    if (totalGeral <= 0) {
      setGenericError("O valor total do pedido não pode ser zero.");
      return;
    }
    if (!comprovante) {
      setShowComprovanteAlertModal(true);
      return;
    }

    setShowConfirmModal(true);
  };

  const executeOrderSubmission = async () => {
    if (isSubmitBlocked) {
      setShowConfirmModal(false);
      setGenericError("O envio de novos pedidos de Ano Novo está temporariamente bloqueado pela administração.");
      return;
    }
    setShowConfirmModal(false);
    setLoading(true);
    setGenericError("");

    try {
      const protocolNum = "KGL-" + Math.floor(100000 + Math.random() * 900000);
      let receipt_url: string | null = null;
      let comprovanteBase64 = "";

      if (optimizationResult?.file) {
        try {
          const url = await supabaseService.uploadComprovante(optimizationResult.file, protocolNum);
          if (url) {
            receipt_url = url;
          }
        } catch {}

        if (!receipt_url) {
          const reader = new FileReader();
          comprovanteBase64 = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => resolve("");
            reader.readAsDataURL(optimizationResult.file);
          });
        }
      }

      const orderPayload = {
        protocol: protocolNum,
        protocolo: protocolNum,
        clientName: nome.trim(),
        nome: nome.trim(),
        email: (nome.trim().toLowerCase().replace(/[^a-z0-9]/g, "") + "@cliente.com"),
        telefone: telefone.trim(),
        dataRetirada,
        horarioRetirada: horarioRetirada || "10:00",
        total: totalGeral,
        status: "AGUARDANDO_APROVACAO",
        formaPagamento: "PIX_SINAL_50",
        isAnoNovoOrder: true,
        hasTortaAnoNovo: true,
        tortaAnoNovoModelo: tortaAnoNovoModelo || null,
        tortaAnoNovoPeso: tortaAnoNovoPeso || null,
        tortaAnoNovoMassa: tortaAnoNovoRecheioEspecial === "red_velvet" ? "exclusiva_red_velvet" : (tortaAnoNovoMassa || null),
        tortaAnoNovoRecheiosTradicionais: tortaAnoNovoRecheiosTradicionais || [],
        tortaAnoNovoRecheioEspecial: tortaAnoNovoRecheioEspecial || null,
        comprovante: receipt_url || comprovanteBase64 || null,
        comprovante_base64: comprovanteBase64 || null,
        receipt_url: receipt_url || null,
        createdAt: new Date().toISOString()
      };

      const success = await supabaseService.createOrder(orderPayload);
      if (success) {
        setProtocolo(protocolNum);
        try {
          localStorage.removeItem("karolicias_draft_anonovo_v1");
        } catch {}
        setShowSuccessModal(true);
      } else {
        setGenericError("Houve um erro ao salvar seu pedido no servidor. Tente novamente.");
      }
    } catch (err: any) {
      setGenericError(err.message || "Erro inesperado ao enviar pedido.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Top Bar Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onBackToMenu()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/95 hover:bg-white text-gray-700 rounded-2xl border border-[#c8993a]/40 text-xs font-bold shadow-sm transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#c8993a]" />
          <span>Voltar ao Início</span>
        </button>
      </div>

      {/* Hero Banner with Gold Theme */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#1a2e22] via-[#243d2c] to-[#1a2e22] text-white p-6 sm:p-8 border-2 border-[#c8993a]/60 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#c8993a]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white/10 border-2 border-[#c8993a]/80 rounded-2xl flex items-center justify-center shrink-0 shadow-lg backdrop-blur-md">
            <Sparkles className="w-10 h-10 text-[#e5c678] animate-pulse" />
          </div>
          <div className="text-center sm:text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#c8993a]/25 border border-[#c8993a]/50 rounded-full text-[11px] font-black text-[#e5c678] uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>Cardápio Especial de Réveillon</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Pedidos de Ano Novo 2027
            </h1>
            <p className="text-xs sm:text-sm text-gray-200 font-medium max-w-xl leading-relaxed">
              Celebre a virada de ano com as tortas artesanais mais deliciosas de São Luís. Reserve com antecedência!
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleInitialValidation} className="space-y-6">
        {/* SEÇÃO 1: DADOS DO CLIENTE */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 flex items-center gap-2">
            <User className="w-4.5 h-4.5 text-[#c8993a]" />
            1. Identificação do Cliente
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block font-bold text-gray-700">Seu Nome Completo *</label>
              <input
                type="text"
                required
                placeholder="Ex: Maria da Silva"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full bg-[#fcf7f5] border border-[#c8993a]/35 rounded-xl px-4 py-2.5 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#c8993a]/30 focus:border-[#c8993a]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-gray-700">Telefone / WhatsApp com DDD *</label>
              <input
                type="text"
                required
                placeholder="(98) 99999-9999"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full bg-[#fcf7f5] border border-[#c8993a]/35 rounded-xl px-4 py-2.5 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#c8993a]/30 focus:border-[#c8993a]"
              />
            </div>
          </div>
        </div>

        {/* SEÇÃO 2: DATA E HORÁRIO DE RETIRADA */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 flex items-center gap-2">
            <Cake className="w-4.5 h-4.5 text-[#c8993a]" />
            2. Data e Horário de Retirada (Balcão) *
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block font-bold text-gray-700">Data de Retirada *</label>
              <input
                type="date"
                required
                value={dataRetirada}
                min={getTomorrowBrasiliaDate()}
                onChange={(e) => setDataRetirada(e.target.value)}
                className="w-full bg-[#fcf7f5] border border-[#c8993a]/35 rounded-xl px-4 py-2.5 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#c8993a]/30 focus:border-[#c8993a]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-gray-700">Horário de Retirada *</label>
              <select
                required
                value={horarioRetirada}
                onChange={(e) => setHorarioRetirada(e.target.value)}
                className="w-full bg-[#fcf7f5] border border-[#c8993a]/35 rounded-xl px-4 py-2.5 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#c8993a]/30 focus:border-[#c8993a]"
              >
                <option value="">Selecione um horário...</option>
                {horariosDisponiveis.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* SEÇÃO 3: TORTAS EXCLUSIVAS DE ANO NOVO */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-6">
          <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-[#c8993a]" />
            3. Escolha o Modelo da Torta de Ano Novo *
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ANONOVO_TORTAS_MODELOS.map((modelo) => {
              const isSelected = tortaAnoNovoModelo === modelo.id;
              const isBlocked = !!blockedConfigs?.anoNovoModelos?.includes(modelo.id);

              return (
                <div
                  key={modelo.id}
                  onClick={() => !isBlocked && setTortaAnoNovoModelo(modelo.id)}
                  className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-[#c8993a] bg-amber-50/40 shadow-md ring-2 ring-[#c8993a]/30"
                      : isBlocked
                      ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                      : "border-[#c8993a]/30 bg-white hover:border-[#c8993a]/70"
                  }`}
                >
                  <div>
                    <div className="relative h-44 rounded-xl overflow-hidden mb-3 border border-[#c8993a]/30 bg-gray-100">
                      <img src={modelo.imagem} alt={modelo.nome} className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-black text-[#e5c678]">
                        {modelo.id}
                      </div>
                    </div>
                    <h4 className="font-extrabold text-sm text-gray-900">{modelo.nome}</h4>
                    <p className="text-[11px] text-gray-600 font-medium mt-1">{modelo.subtitulo}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#c8993a]/20 flex items-center justify-between">
                    <span className="text-xs font-black text-[#1a3d28]">
                      {isSelected ? "Selecionado ✓" : "Selecionar Modelo"}
                    </span>
                    <span className="text-xs font-bold text-amber-800">
                      A partir de R$ 160
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SE ESCOLHEU UM MODELO, EXIBIR DETALHES, PESO, MASSA E RECHEIOS */}
          {tortaAnoNovoModelo && selectedTortaModelObj && (
            <div className="mt-6 p-6 bg-[#fcf7f5] rounded-3xl border border-[#c8993a]/40 space-y-6 animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#c8993a]/50 shrink-0">
                  <img src={selectedTortaModelObj.imagem} alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#1a3d28]">Opções para {selectedTortaModelObj.id}</h4>
                  <p className="text-xs text-gray-600 font-medium">{selectedTortaModelObj.nome}</p>
                </div>
              </div>

              {/* TAMANHO / PESO */}
              <div className="space-y-2">
                <label className="block font-bold text-[#1a3d28]">Tamanho e Peso Disponíveis *</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {selectedTortaModelObj.opcoesPeso.map((peso) => {
                    const isWeightBlocked = !!blockedConfigs?.anoNovoPesos?.includes(peso.id);
                    const isPesoSelected = tortaAnoNovoPeso === peso.id;

                    return (
                      <button
                        key={peso.id}
                        type="button"
                        disabled={isWeightBlocked}
                        onClick={() => !isWeightBlocked && setTortaAnoNovoPeso(peso.id)}
                        className={`p-3 border rounded-xl font-bold text-center transition ${
                          isPesoSelected
                            ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm"
                            : isWeightBlocked
                            ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                            : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/50 cursor-pointer"
                        }`}
                      >
                        <span className="block text-xs font-black">{peso.label}</span>
                        <span className="text-xs text-[#e5c678] block mt-1 font-mono font-black">R$ {peso.price},00</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* MASSA */}
              {tortaAnoNovoRecheioEspecial !== "red_velvet" ? (
                <div className="space-y-2">
                  <label className="block font-bold text-[#1a3d28]">Tipo de Massa de Base (Obrigatório):</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "branca", label: "Branca Amanteigada" },
                      { id: "chocolate", label: "Chocolate" }
                    ].map((m) => {
                      const isBlocked = !!(blockedConfigs?.anoNovoMassas?.includes(m.id) || blockedConfigs?.massas?.includes(m.id));
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => !isBlocked && setTortaAnoNovoMassa(m.id)}
                          className={`px-4 py-2.5 border rounded-xl font-bold flex-1 transition text-center ${
                            tortaAnoNovoMassa === m.id
                              ? "bg-[#1a3d28] border-[#c8993a] text-white"
                              : isBlocked
                              ? "bg-gray-100 border-gray-200 text-gray-400 opacity-70 cursor-not-allowed"
                              : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-white/80 cursor-pointer"
                          }`}
                        >
                          {m.label} {isBlocked ? "(Indisponível)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 text-[#1a3d28] rounded-2xl text-xs font-bold leading-relaxed flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-800">Massa Exclusiva Velvet:</strong> Tortas Red Velvet possuem massa lover velvet amanteigada própria.
                  </span>
                </div>
              )}

              {/* RECHEIOS TRADICIONAIS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-1 gap-2">
                  <label className="block text-[#1a3d28] font-bold">Recheio Tradicional (Selecione até 2 sabores):</label>
                  {tortaAnoNovoRecheiosTradicionais.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTortaAnoNovoRecheiosTradicionais([])}
                      className="text-[10px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 cursor-pointer"
                    >
                      Desmarcar ({tortaAnoNovoRecheiosTradicionais.length}/2)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    "Brigadeiro", "Beijinho (coco)", "Brigadeiro branco",
                    "Leite ninho", "Doce de leite", "Cupuaçu",
                    "Ameixa", "Baba de moça", "Castanha de caju", "100% cacau"
                  ].map((item) => {
                    const isChecked = tortaAnoNovoRecheiosTradicionais.includes(item);
                    const isAdminBlocked = !!(blockedConfigs?.anoNovoRecheiosTradicionais?.includes(item) || blockedConfigs?.recheiosTradicionais?.includes(item));
                    const isLockedBySpecial = !!tortaAnoNovoRecheioEspecial;
                    const isLockedByLimit = !isChecked && tortaAnoNovoRecheiosTradicionais.length >= 2;
                    const isVisuallyLocked = isAdminBlocked || isLockedBySpecial || isLockedByLimit;

                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleTraditionalRecheioToggle(item)}
                        className={`p-2.5 border rounded-xl flex items-center justify-between gap-2 text-left transition ${
                          isChecked
                            ? "bg-[#1a3d28] border-[#c8993a] text-white font-black cursor-pointer"
                            : isVisuallyLocked
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                            : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/50 cursor-pointer"
                        }`}
                      >
                        <span className="truncate">{item}</span>
                        {isChecked && <Check className="w-3.5 h-3.5 text-[#e5c678] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RECHEIOS ESPECIAIS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-1 gap-2">
                  <label className="block text-[#1a3d28] font-bold">Recheios Especiais Premium (Selecione apenas 1):</label>
                  {tortaAnoNovoRecheioEspecial && (
                    <button
                      type="button"
                      onClick={() => setTortaAnoNovoRecheioEspecial("")}
                      className="text-[10px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 cursor-pointer"
                    >
                      Desmarcar Especial
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {[
                    {
                      id: "red_velvet" as const,
                      title: "Red Velvet",
                      desc: "Cesta aveludada de massa vermelha com recheio duplo oficial de cream cheese."
                    },
                    {
                      id: "ninho_frutas_vermelhas" as const,
                      title: "Ninho com Geleia de Frutas Vermelhas",
                      desc: "Recheio aveludado de ninho com geleia vermelha e ácida de frutas."
                    },
                    {
                      id: "ninho_morango" as const,
                      title: "Ninho com Morangos Frescos",
                      desc: "O duplo recheio de ninho com fatias frescas do morango natural."
                    }
                  ].map((sp) => {
                    const isSelected = tortaAnoNovoRecheioEspecial === sp.id;
                    const isAdminBlocked = !!(blockedConfigs?.anoNovoRecheiosEspeciais?.includes(sp.id) || blockedConfigs?.recheiosEspeciais?.includes(sp.id));
                    const isLocked = isAdminBlocked || tortaAnoNovoRecheiosTradicionais.length > 0 || (!!tortaAnoNovoRecheioEspecial && !isSelected);

                    return (
                      <div
                        key={sp.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSpecialRecheioClick(sp.id)}
                        className={`p-3 border rounded-xl flex items-start gap-2.5 transition cursor-pointer ${
                          isSelected
                            ? "bg-[#1a3d28] text-white border-[#c8993a] font-black shadow-sm"
                            : isLocked
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                            : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/50"
                        }`}
                      >
                        <div className="flex-1">
                          <span className="block text-xs font-black">{sp.title}</span>
                          <span className={`text-[11px] block mt-0.5 ${isSelected ? "text-gray-200" : "text-gray-500"}`}>{sp.desc}</span>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#e5c678] shrink-0 mt-0.5" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SEÇÃO 4: PAGAMENTO E COMPROVANTE PIX */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 flex items-center gap-2">
            <CreditCard className="w-4.5 h-4.5 text-[#c8993a]" />
            4. Pagamento e Comprovante (Entrada de 50%) *
          </h3>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <p className="text-[11px] text-gray-500 font-bold leading-normal">
              Chave PIX Telefone do Karolícias: <strong className="text-[#1a3d28] font-mono">(98) 99111-4048</strong>. Envie 50% de sinal e anexe seu recibo oficial abaixo:
            </p>

            {/* RESUMO DOS ITENS */}
            <div className="bg-[#fcf7f5] rounded-2xl p-4 border border-[#c8993a]/40 space-y-2.5 my-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-2">
                <span className="text-[11px] font-black text-[#1a3d28] uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-[#c8993a]" />
                  Resumo do Pedido de Ano Novo
                </span>
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" />
                  Salvo Automaticamente
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {nome && (
                  <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 shadow-3xs">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">Cliente</span>
                    <span className="font-extrabold text-gray-800">{nome} {telefone ? `(${telefone})` : ""}</span>
                  </div>
                )}
                {dataRetirada && (
                  <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 shadow-3xs">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">Data & Horário de Retirada</span>
                    <span className="font-extrabold text-gray-800">{dataRetirada.split("-").reverse().join("/")} às {horarioRetirada || "A definir"}</span>
                  </div>
                )}
              </div>

              {tortaAnoNovoModelo && tortaAnoNovoPeso ? (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                  <div>
                    <span className="font-extrabold text-gray-800">
                      Torta de Ano Novo • {tortaAnoNovoModelo} ({tortaAnoNovoPeso})
                    </span>
                    <p className="text-[11px] text-gray-600 font-medium">
                      Massa: {tortaAnoNovoRecheioEspecial === "red_velvet" ? "Red Velvet Exclusiva" : (tortaAnoNovoMassa || "A selecionar")} |
                      Recheio: {tortaAnoNovoRecheioEspecial ? tortaAnoNovoRecheioEspecial.replace(/_/g, " ") : (tortaAnoNovoRecheiosTradicionais.join(", ") || "A selecionar")}
                    </p>
                  </div>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getTortaAnoNovoPrice().toFixed(2)}</span>
                </div>
              ) : (
                <p className="text-[#1a3d28] font-semibold italic text-center py-2 bg-white rounded-xl border border-[#c8993a]/25">
                  Selecione o modelo e tamanho da torta para exibir o resumo.
                </p>
              )}
            </div>

            {/* RESUMO DINÂMICO E QR CODE */}
            <div className="bg-gradient-to-r from-[#1a2e22]/5 via-[#fcf7f5] to-[#c8993a]/10 rounded-3xl p-5 border border-[#c8993a]/40 flex flex-col md:flex-row items-center justify-between gap-6 my-2">
              <div className="text-center md:text-left space-y-2.5 flex-1 w-full">
                <span className="text-[10px] text-[#1a3d28] font-black uppercase tracking-widest block">Valores do Pedido Atual</span>

                <span className="font-black text-[#1a3d28] text-3xl block leading-none font-sans">
                  R$ {totalGeral.toFixed(2)}
                </span>

                <div className="text-[10px] text-gray-600/90 leading-relaxed font-bold font-mono">
                  {totalGeral === 0 ? (
                    <span>Selecione a torta para calcular o sinal de 50%</span>
                  ) : (
                    <div className="space-y-1">
                      <p>Sinal de Entrada Necessário (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
                      <p>Restante no ato de retirada (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
                    </div>
                  )}
                </div>
              </div>

              {totalGeral > 0 && (
                <div className="flex flex-col items-center gap-2 shrink-0 bg-white p-3 rounded-2xl border border-[#c8993a]/40 shadow-sm w-full md:w-auto">
                  <span className="text-[10px] text-[#1a3d28] font-bold uppercase tracking-widest text-center block w-full border-b border-[#c8993a]/25 pb-1.5 mb-1">
                    PIX para Pagamento (Entrada)
                  </span>
                  <QRCodeSVG
                    value={generatePixPayload("+5598991114048", "Karolicias", "SAO LUIS", (totalGeral * 0.5).toFixed(2))}
                    size={120}
                    level="M"
                    className="rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatePixPayload("+5598991114048", "Karolicias", "SAO LUIS", (totalGeral * 0.5).toFixed(2)));
                      setPixCopied(true);
                      setTimeout(() => setPixCopied(false), 2000);
                    }}
                    className="w-full mt-1 py-1.5 bg-[#1a2e22] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/50 rounded-lg text-[10px] font-black transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {pixCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {pixCopied ? "Copiado!" : "Copiar Chave Copia e Cola"}
                  </button>
                </div>
              )}
            </div>

            {/* DROPZONE COMPROVANTE */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById("anonovo-hidden-file-input")?.click()}
              className={`border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center gap-2 ${
                comprovante
                  ? "bg-emerald-50/20 border-emerald-400/70 text-emerald-800"
                  : isDragOver
                  ? "bg-[#c8993a]/10 border-[#c8993a] text-[#1a3d28]"
                  : "bg-[#fcf7f5] border-[#c8993a]/50 hover:border-[#c8993a] text-gray-700"
              }`}
            >
              <input
                id="anonovo-hidden-file-input"
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelected(e.target.files[0]);
                  }
                }}
              />
              <div className="w-12 h-12 bg-white rounded-2xl border border-[#c8993a]/30 flex items-center justify-center shadow-xs mx-auto">
                <UploadCloud className={`w-6 h-6 ${comprovante ? "text-emerald-600" : "text-[#c8993a]"}`} />
              </div>
              {comprovante ? (
                <div className="space-y-1">
                  <p className="font-black text-sm text-emerald-800 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Comprovante Anexado: {comprovante.name}</span>
                  </p>
                  <p className="text-[11px] text-gray-500 font-medium">Clique ou arraste outro arquivo para substituir</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="font-extrabold text-sm text-[#1a3d28]">
                    Clique aqui para anexar o comprovante (Print do Pix ou PDF)
                  </p>
                  <p className="text-[11px] text-gray-500 font-medium">Suporta imagens (JPG, PNG) e arquivos PDF</p>
                </div>
              )}
            </div>

            {comprovante && (
              <div className="pt-2">
                <ProductImageThumbnail
                  src={URL.createObjectURL(comprovante)}
                  alt="Comprovante"
                  caption={comprovante.name}
                />
              </div>
            )}
          </div>
        </div>

        {genericError && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black rounded-2xl flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{genericError}</span>
          </div>
        )}

        {isSubmitBlocked && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-rose-700 text-xs font-bold">
            <Lock className="w-4.5 h-4.5 text-rose-600 shrink-0" />
            <span>O botão de enviar pedidos de Ano Novo está temporariamente bloqueado pela administração. Nenhum pedido pode ser enviado no momento.</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || isOptimizing || isSubmitBlocked}
          className={`w-full py-4 rounded-2xl font-black text-sm transition duration-200 flex items-center justify-center gap-2 ${
            isSubmitBlocked || isOptimizing
              ? "bg-gray-300 text-gray-600 border-2 border-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-[#1a2e22] via-[#243d2c] to-[#1a2e22] hover:opacity-95 text-[#e5c678] border-2 border-[#c8993a] shadow-xl cursor-pointer"
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Processando e enviando pedido de Ano Novo...</span>
            </>
          ) : isSubmitBlocked ? (
            <>
              <Lock className="w-5 h-5 text-gray-600" />
              <span>Envio de Pedidos Bloqueado</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Finalizar e Enviar Pedido de Ano Novo</span>
            </>
          )}
        </button>
      </form>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#c8993a]/50 text-center animate-in zoom-in-95 duration-200 space-y-4">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center text-[#c8993a] mx-auto border border-amber-200 shadow-sm">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-black text-gray-900">Confirmar Pedido de Ano Novo?</h3>
            <p className="text-xs text-gray-600 leading-relaxed font-medium">
              Você está agendando sua Torta de Ano Novo para retirada no dia <strong className="text-gray-900">{dataRetirada.split("-").reverse().join("/")}</strong> às <strong className="text-gray-900">{horarioRetirada}</strong>.
            </p>
            <div className="bg-[#fcf7f5] p-3 rounded-2xl border border-[#c8993a]/30 text-left text-xs space-y-1">
              <p>• <strong>Cliente:</strong> {nome}</p>
              <p>• <strong>Modelo:</strong> {tortaAnoNovoModelo} ({tortaAnoNovoPeso})</p>
              <p>• <strong>Valor Total:</strong> R$ {totalGeral.toFixed(2)} (Sinal: R$ {(totalGeral * 0.5).toFixed(2)})</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Revisar
              </button>
              <button
                type="button"
                onClick={executeOrderSubmission}
                disabled={loading || isSubmitBlocked}
                className={`flex-1 py-3 rounded-xl text-xs font-black shadow-md transition flex items-center justify-center gap-1.5 ${
                  isSubmitBlocked
                    ? "bg-gray-300 text-gray-600 border border-gray-400 cursor-not-allowed"
                    : "bg-[#1a2e22] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/60 cursor-pointer"
                }`}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isSubmitBlocked ? <Lock className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                <span>{isSubmitBlocked ? "Bloqueado" : "Sim, Enviar Pedido"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-emerald-200 text-center animate-in zoom-in-95 duration-200 space-y-4">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-200 shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-gray-900">Pedido Enviado com Sucesso!</h3>
            <p className="text-xs text-gray-600 leading-relaxed font-medium">
              Seu pedido de Ano Novo foi registrado e o comprovante foi enviado para nossa equipe.
            </p>
            <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-200 text-emerald-900 font-mono font-black text-sm">
              Protocolo: {protocolo}
            </div>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                onBackToMenu(protocolo);
              }}
              className="w-full py-3 bg-[#1a2e22] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/60 rounded-xl text-xs font-black shadow-md transition cursor-pointer"
            >
              Concluir e Acompanhar Pedido
            </button>
          </div>
        </div>
      )}

      {/* COMPROVANTE ALERT MODAL */}
      {showComprovanteAlertModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto select-none border border-rose-100 shadow-sm">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Comprovante Obrigatório!</h4>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              Para validar seu agendamento de Ano Novo, é obrigatório anexar o comprovante de pagamento de 50% via PIX.
            </p>
            <div className="my-4 p-3.5 bg-[#fcf7f5] border border-[#c8993a]/30 font-semibold text-left text-xs rounded-2xl space-y-1">
              <p>• <strong>Entrada Requerida:</strong> R$ {(totalGeral * 0.5).toFixed(2)}</p>
              <p>• <strong>Chave PIX Telefone:</strong> (98) 99111-4048</p>
            </div>
            <button
              onClick={() => setShowComprovanteAlertModal(false)}
              className="w-full py-2.5 bg-[#1a2e22] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendi e Vou Anexar
            </button>
          </div>
        </div>
      )}

      {/* RECHEIO POPUP */}
      {recheioPopupMessage && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto select-none border border-amber-200 shadow-sm">
              <Lock className="w-7 h-7" />
            </div>
            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Seleção Não Permitida</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed font-medium">{recheioPopupMessage}</p>
            <button
              type="button"
              onClick={() => setRecheioPopupMessage("")}
              className="w-full py-2.5 mt-5 bg-[#1a2e22] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
