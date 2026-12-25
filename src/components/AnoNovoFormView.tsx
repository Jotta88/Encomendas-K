import { isStoreCurrentlyClosed, isSlotBlocked, isDateFullyBlocked, getNextAvailableRetrievalDate, getAvailableHoursForDate, getBrasiliaTime, isPast1930Brasilia, getTomorrowBrasiliaDate } from "../utils/storeStatus";
import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Cake,
  ShieldAlert,
  Info,
  Plus,
  Minus,
  Trash2,
  UploadCloud,
  Check,
  Sparkles,
  Loader2,
  ShoppingBag,
  CreditCard,
  Gift,
  ArrowLeft,
  Copy,
  Lock,
  CheckCircle2,
  UtensilsCrossed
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
  tabelaImagem: string;
  opcoesPeso: { id: string; label: string; price: number }[];
}

const ANONOVO_TORTAS_MODELOS: AnoNovoTortaModel[] = [
  {
    id: "Modelo 01",
    nome: "Modelo 01 - Cobertura em Chantininho",
    subtitulo: "Topo Feliz Ano Novo com Taças Incluso",
    imagem: "/assets/aistudio/WhatsApp_Image_2026-12-23_at_04.43.34__1__bd5bcb90.jpeg",
    tabelaImagem: "/assets/anonovo/modelo-01.jpeg",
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
    imagem: "/assets/aistudio/WhatsApp_Image_2026-12-23_at_04.43.34_bb26a69d.jpeg",
    tabelaImagem: "/assets/anonovo/modelo-02.jpeg",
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
    imagem: "/assets/aistudio/WhatsApp_Image_2026-12-23_at_04.43.33_dbfe9576.jpeg",
    tabelaImagem: "/assets/anonovo/modelo-03.jpeg",
    opcoesPeso: [
      { id: "Pequena", label: "Pequena (Aprox. 1,4kg)", price: 160 },
      { id: "Média", label: "Média (Aprox. 2,2kg)", price: 250 },
      { id: "Grande", label: "Grande (Aprox. 3,8kg)", price: 320 }
    ]
  }
];

const ANONOVO_PESOS_PADRAO = [
  { id: "Pequena", label: "Pequena (Aprox. 1,4kg)", price: 160 },
  { id: "Média", label: "Média (Aprox. 2,2kg)", price: 250 },
  { id: "Grande", label: "Grande (Aprox. 3,8kg)", price: 320 }
];

const PRECOS_EMPADAO_ANONOVO = {
  retangular: { frango: 90, carne_sol: 120, camarao: 140 },
  redonda: { frango: 150, carne_sol: 180, camarao: 180 }
};

const ADICIONAIS_EMPADAO_ANONOVO_VAL = {
  retangular: 5,
  redonda: 15
};

const ANONOVO_BOX_SABORES = [
  {
    id: "ninho_morangos",
    label: "Ninho com morangos",
    image: "/assets/natal/box-ninho-morangos.png",
    prices: { M: 240, G: 340 }
  },
  {
    id: "chocolate_morangos",
    label: "Chocolate com morangos",
    image: "/assets/natal/box-chocolate-morangos.png",
    prices: { M: 240, G: 340 }
  },
  {
    id: "sonho_valsa",
    label: "Sonho de Valsa",
    image: "/assets/natal/box-sonho-de-valsa.png",
    prices: { M: 240, G: 340 }
  },
  {
    id: "ouro_branco",
    label: "Ouro Branco",
    image: "/assets/natal/box-ouro-branco.png",
    prices: { M: 240, G: 340 }
  },
  {
    id: "delicia_abacaxi",
    label: "Delícia de abacaxi (não leva pedaços e bolo)",
    image: "/assets/natal/box-delicia-abacaxi.png",
    prices: { M: 220, G: 320 }
  },
  {
    id: "maracuja_choc_branco",
    label: "Maracujá com chocolate branco",
    image: "/assets/natal/box-maracuja-chocolate-branco.png",
    prices: { M: 220, G: 320 }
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

  // PRODUCT 1: TORTAS DE ANO NOVO (MODELOS 01 A 03)
  const [tortaAnoNovoModelo, setTortaAnoNovoModelo] = useState<string>(draft?.tortaAnoNovoModelo || "");
  const [tortaAnoNovoPeso, setTortaAnoNovoPeso] = useState<string>(draft?.tortaAnoNovoPeso || "");
  const [tortaAnoNovoMassa, setTortaAnoNovoMassa] = useState<string>(draft?.tortaAnoNovoMassa || "");
  const [tortaAnoNovoRecheiosTradicionais, setTortaAnoNovoRecheiosTradicionais] = useState<string[]>(draft?.tortaAnoNovoRecheiosTradicionais || []);
  const [tortaAnoNovoRecheioEspecial, setTortaAnoNovoRecheioEspecial] = useState<string>(draft?.tortaAnoNovoRecheioEspecial || "");

  // PRODUCT 2: EMPADÃO ARTESANAL
  const [empadaoForma, setEmpadaoForma] = useState<string>(draft?.empadaoForma || "");
  const [empadaoRecheio, setEmpadaoRecheio] = useState<string>(draft?.empadaoRecheio || "");
  const [empadaoAdicionais, setEmpadaoAdicionais] = useState<string[]>(draft?.empadaoAdicionais || []);

  // PRODUCT 3: TORTA KREMOSA SALGADA
  const [tortaKremosaSabor, setTortaKremosaSabor] = useState<string>(draft?.tortaKremosaSabor || "");
  const [tortaKremosaAdicionais, setTortaKremosaAdicionais] = useState<string[]>(draft?.tortaKremosaAdicionais || []);

  // PRODUCT 4: BOLO GUIRLANDA
  const [boloGuirlandaQtd, setBoloGuirlandaQtd] = useState<number>(Number(draft?.boloGuirlandaQtd || 0));

  // PRODUCT 5: RABANADA
  const [rabanadaQtd, setRabanadaQtd] = useState<number>(Number(draft?.rabanadaQtd || 0));

  // PRODUCT 6: SOBREMESAS BOX
  const [natalBoxTamanho, setNatalBoxTamanho] = useState<string>(draft?.natalBoxTamanho || "");
  const [natalBoxSabor, setNatalBoxSabor] = useState<string>(draft?.natalBoxSabor || "");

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
      tortaAnoNovoModelo ||
      tortaAnoNovoPeso ||
      tortaAnoNovoMassa ||
      tortaAnoNovoRecheiosTradicionais.length > 0 ||
      tortaAnoNovoRecheioEspecial ||
      empadaoForma ||
      empadaoRecheio ||
      tortaKremosaSabor ||
      boloGuirlandaQtd > 0 ||
      rabanadaQtd > 0 ||
      natalBoxTamanho ||
      natalBoxSabor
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
      tortaAnoNovoRecheioEspecial,
      empadaoForma,
      empadaoRecheio,
      empadaoAdicionais,
      tortaKremosaSabor,
      tortaKremosaAdicionais,
      boloGuirlandaQtd,
      rabanadaQtd,
      natalBoxTamanho,
      natalBoxSabor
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
    tortaAnoNovoRecheioEspecial,
    empadaoForma,
    empadaoRecheio,
    empadaoAdicionais,
    tortaKremosaSabor,
    tortaKremosaAdicionais,
    boloGuirlandaQtd,
    rabanadaQtd,
    natalBoxTamanho,
    natalBoxSabor
  ]);

  // Handle Admin / System validations
  useEffect(() => {
    if (tortaAnoNovoModelo && blockedConfigs?.anoNovoModelos?.includes(tortaAnoNovoModelo)) {
      setTortaAnoNovoModelo("");
    }
    if (tortaAnoNovoPeso && blockedConfigs?.anoNovoPesos?.includes(tortaAnoNovoPeso)) {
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
    if (boloGuirlandaQtd > 0 && blockedConfigs?.boloGuirlandaBlocked) {
      setBoloGuirlandaQtd(0);
    }
    if (rabanadaQtd > 0 && blockedConfigs?.rabanadaBlocked) {
      setRabanadaQtd(0);
    }
    if (tortaKremosaSabor && blockedConfigs?.tortaKremosaSabores?.includes(tortaKremosaSabor)) {
      setTortaKremosaSabor("");
      setTortaKremosaAdicionais([]);
    }
    if (empadaoForma && blockedConfigs?.natalEmpadaoFormas?.includes(empadaoForma)) {
      setEmpadaoForma("");
      setEmpadaoRecheio("");
      setEmpadaoAdicionais([]);
    }
    if (empadaoRecheio && blockedConfigs?.natalEmpadaoRecheios?.includes(empadaoRecheio)) {
      setEmpadaoRecheio("");
    }
    if (natalBoxTamanho && blockedConfigs?.natalBoxTamanhos?.includes(natalBoxTamanho)) {
      setNatalBoxTamanho("");
    }
    if (natalBoxSabor && blockedConfigs?.natalBoxSabores?.includes(natalBoxSabor)) {
      setNatalBoxSabor("");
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

  // Clear helpers
  const clearTortaAnoNovo = () => {
    setTortaAnoNovoModelo("");
    setTortaAnoNovoPeso("");
    setTortaAnoNovoMassa("");
    setTortaAnoNovoRecheiosTradicionais([]);
    setTortaAnoNovoRecheioEspecial("");
  };

  const clearEmpadao = () => {
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
  };

  const clearTortaKremosa = () => {
    setTortaKremosaSabor("");
    setTortaKremosaAdicionais([]);
  };

  const clearNatalBox = () => {
    setNatalBoxTamanho("");
    setNatalBoxSabor("");
  };

  // Pricing calculation
  const selectedTortaModelObj = ANONOVO_TORTAS_MODELOS.find(m => m.id === tortaAnoNovoModelo);

  const getTortaAnoNovoPrice = (): number => {
    if (!tortaAnoNovoPeso) return 0;
    const list = selectedTortaModelObj ? selectedTortaModelObj.opcoesPeso : ANONOVO_PESOS_PADRAO;
    const pesoOpt = list.find(p => p.id === tortaAnoNovoPeso);
    return pesoOpt ? pesoOpt.price : 0;
  };

  const getEmpadaoPrice = (): number => {
    if (!empadaoForma) return 0;
    const map = PRECOS_EMPADAO_ANONOVO[empadaoForma as keyof typeof PRECOS_EMPADAO_ANONOVO];
    if (!map) return 0;
    const base = empadaoRecheio && (map as any)[empadaoRecheio] ? (map as any)[empadaoRecheio] : (map.frango || 0);
    const adUnit = ADICIONAIS_EMPADAO_ANONOVO_VAL[empadaoForma as keyof typeof ADICIONAIS_EMPADAO_ANONOVO_VAL] || 0;
    return base + empadaoAdicionais.length * adUnit;
  };

  const getTortaKremosaPrice = (): number => {
    if (!tortaKremosaSabor) return 0;
    const base = tortaKremosaSabor === "camarao_cremoso" ? 180 : 150;
    return base + tortaKremosaAdicionais.length * 5;
  };

  const getBoloGuirlandaPrice = (): number => boloGuirlandaQtd * 180;
  const getRabanadaPrice = (): number => rabanadaQtd * 80;

  const getNatalBoxPrice = (): number => {
    if (!natalBoxTamanho || !natalBoxSabor) return 0;
    const boxObj = ANONOVO_BOX_SABORES.find(b => b.id === natalBoxSabor);
    if (!boxObj) return 0;
    const tamKey = natalBoxTamanho === "G" ? "G" : "M";
    return boxObj.prices[tamKey] || 0;
  };

  const hasAnyTortaField = !!(
    tortaAnoNovoModelo ||
    tortaAnoNovoPeso ||
    tortaAnoNovoMassa ||
    tortaAnoNovoRecheiosTradicionais.length > 0 ||
    tortaAnoNovoRecheioEspecial
  );

  const totalGeral =
    (tortaAnoNovoModelo && tortaAnoNovoPeso ? getTortaAnoNovoPrice() : 0) +
    getEmpadaoPrice() +
    getTortaKremosaPrice() +
    getBoloGuirlandaPrice() +
    getRabanadaPrice() +
    getNatalBoxPrice();

  // File handling
  const handleFileSelected = async (file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf", "image/heic", "image/heif"];
    if (!validTypes.includes(file.type) && !file.name.toLowerCase().endsWith(".pdf")) {
      setGenericError("Comprovante rejeitado! Por favor selecione um arquivo válido (JPG, PNG, WEBP, PDF).");
      return;
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const maxSize = isPdf ? MAX_PDF_SIZE_BEFORE_COMPRESSION : MAX_IMAGE_SIZE_BEFORE_COMPRESSION;
    if (file.size > maxSize) {
      setGenericError(`Arquivo grande demais! O tamanho limite permitido antes da compressão é de ${maxSize / (1024 * 1024)}MB.`);
      return;
    }

    setGenericError("");
    setIsOptimizing(true);
    try {
      const res = await prepareFileForUpload(file);
      setOptimizationResult(res);
      setComprovante(res.file);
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

    const hasEmpadaoOrdered = !!empadaoForma;
    const hasTortaKremosaOrdered = !!tortaKremosaSabor;
    const hasBoloGuirlandaOrdered = boloGuirlandaQtd > 0;
    const hasRabanadaOrdered = rabanadaQtd > 0;
    const hasNatalBoxOrdered = !!(natalBoxTamanho || natalBoxSabor);

    if (!hasAnyTortaField && !hasEmpadaoOrdered && !hasTortaKremosaOrdered && !hasBoloGuirlandaOrdered && !hasRabanadaOrdered && !hasNatalBoxOrdered) {
      setGenericError("Selecione pelo menos um produto do cardápio de Ano Novo para continuar.");
      return;
    }

    if (hasAnyTortaField) {
      if (!tortaAnoNovoModelo) {
        setGenericError("Por favor, selecione o Modelo da Torta de Ano Novo (Modelo 01, 02 ou 03).");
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
    }

    if (hasEmpadaoOrdered && !empadaoRecheio) {
      setGenericError("Selecione o sabor do recheio para o Empadão Artesanal.");
      return;
    }

    if (hasNatalBoxOrdered && (!natalBoxTamanho || !natalBoxSabor)) {
      setGenericError("Selecione tanto o tamanho quanto o sabor da Sobremesas Box.");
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

  const resetEntireForm = () => {
    isResettingRef.current = true;
    setNome("");
    setTelefone("");
    setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs, true));
    setHorarioRetirada("");
    clearTortaAnoNovo();
    clearEmpadao();
    clearTortaKremosa();
    setBoloGuirlandaQtd(0);
    setRabanadaQtd(0);
    clearNatalBox();
    setComprovante(null);
    setOptimizationResult(null);
    setPixCopied(false);
    setRecheioPopupMessage("");
    setGenericError("");

    const fileInput = document.getElementById("anonovo-hidden-file-input") as HTMLInputElement;
    if (fileInput) fileInput.value = "";

    try {
      localStorage.removeItem("karolicias_draft_anonovo_v1");
    } catch {}

    setTimeout(() => {
      isResettingRef.current = false;
    }, 400);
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
      const protocolNum = await supabaseService.generateUniqueNatalProtocol();
      let receipt_url: string | null = null;
      let comprovanteBase64 = "";

      if (optimizationResult?.file) {
        try {
          const url = await supabaseService.uploadComprovante(optimizationResult.file, protocolNum);
          if (url) {
            receipt_url = url;
          }
        } catch {}

        const reader = new FileReader();
        comprovanteBase64 = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => resolve("");
          reader.readAsDataURL(optimizationResult.file);
        });
      }

      if (comprovante && !receipt_url && !comprovanteBase64) {
        throw new Error("Não foi possível processar o comprovante anexado. Tente selecioná-lo novamente.");
      }

      const hasTortaComplete = !!(tortaAnoNovoModelo && tortaAnoNovoPeso);

      const orderPayload = {
        protocol: protocolNum,
        protocolo: protocolNum,
        createdAt: new Date().toISOString(),
        clientName: nome.trim(),
        clientPhone: telefone.trim(),
        nome: nome.trim(),
        telefone: telefone.trim(),
        status: "Pendente",
        pickupDate: dataRetirada,
        pickupTime: horarioRetirada || "10:00",
        dataRetirada,
        horarioRetirada: horarioRetirada || "10:00",
        totalValue: totalGeral,
        entranceFee: totalGeral * 0.5,
        formaPagamento: "PIX_SINAL_50",
        isAnoNovoOrder: true,

        hasTortaAnoNovo: hasTortaComplete,
        tortaAnoNovoModelo: hasTortaComplete ? tortaAnoNovoModelo : null,
        tortaAnoNovoPeso: hasTortaComplete ? tortaAnoNovoPeso : null,
        tortaAnoNovoMassa: hasTortaComplete ? (tortaAnoNovoRecheioEspecial === "red_velvet" ? "exclusiva_red_velvet" : (tortaAnoNovoMassa || null)) : null,
        tortaAnoNovoRecheiosTradicionais: hasTortaComplete ? (tortaAnoNovoRecheiosTradicionais || []) : [],
        tortaAnoNovoRecheioEspecial: hasTortaComplete ? (tortaAnoNovoRecheioEspecial || null) : null,

        hasEmpadao: !!empadaoForma,
        empadaoForma: empadaoForma || null,
        empadaoRecheio: empadaoRecheio || null,
        empadaoAdicionais: empadaoAdicionais || [],

        hasTortaKremosa: !!tortaKremosaSabor,
        tortaKremosaSabor: tortaKremosaSabor || null,
        tortaKremosaAdicionais: tortaKremosaAdicionais || [],

        hasBoloGuirlanda: boloGuirlandaQtd > 0,
        boloGuirlandaQtd: boloGuirlandaQtd,

        hasRabanada: rabanadaQtd > 0,
        rabanadaQtd: rabanadaQtd,

        hasNatalBox: !!(natalBoxTamanho && natalBoxSabor),
        natalBoxTamanho: natalBoxTamanho || null,
        natalBoxSabor: natalBoxSabor || null,

        receipt_url: receipt_url || comprovanteBase64 || null,
        receipt_base64: receipt_url || comprovanteBase64 || null,
        comprovante_base64: receipt_url || comprovanteBase64 || null,
        comprovante: receipt_url || comprovanteBase64 || null,
        original_file_name: comprovante ? comprovante.name : null,
        stored_file_name: receipt_url ? receipt_url.split("/").pop() : null,
        original_size: optimizationResult ? optimizationResult.originalSize : null,
        compressed_size: optimizationResult ? optimizationResult.finalSize : null,
        compression_percentage: optimizationResult ? optimizationResult.reductionPercentage : null,
        mime_type: comprovante ? comprovante.type : null,
        bucket_name: "comprovantes",
        storage_path: receipt_url || null
      };

      const savedOrder = await supabaseService.createOrder(orderPayload);
      if (savedOrder) {
        setProtocolo(savedOrder.protocol || savedOrder.protocolo || protocolNum);
        resetEntireForm();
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
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#122b1c] border-2 border-[#c8993a]/80 rounded-2xl flex items-center justify-center shrink-0 shadow-lg p-1.5 overflow-hidden">
            <img
              src="/assets/aistudio/Design_sem_nome_9093c74c.png"
              alt="Pedidos de Ano Novo"
              className="w-full h-full object-contain drop-shadow"
            />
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
              Celebre a virada de ano com as tortas, empadões, rabanadas e sobremesas artesanais mais deliciosas de São Luís. Reserve com antecedência!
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
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 gap-2">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-[#c8993a]" />
              3. Tortas Especiais de Ano Novo (Modelos 01 a 03)
            </h3>
            {hasAnyTortaField && (
              <button
                type="button"
                onClick={clearTortaAnoNovo}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ANONOVO_TORTAS_MODELOS.map((modelo) => {
              const isSelected = tortaAnoNovoModelo === modelo.id;
              const isBlocked = !!blockedConfigs?.anoNovoModelos?.includes(modelo.id);

              return (
                <div
                  key={modelo.id}
                  onClick={() => !isBlocked && setTortaAnoNovoModelo(isSelected ? "" : modelo.id)}
                  className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-[#c8993a] bg-amber-50/40 shadow-md ring-2 ring-[#c8993a]/30"
                      : isBlocked
                      ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                      : "border-[#c8993a]/30 bg-white hover:border-[#c8993a]/70"
                  }`}
                >
                  <div>
                    <div className="mb-3">
                      <ProductImageThumbnail
                        src={modelo.imagem}
                        alt={modelo.nome}
                        caption={`${modelo.id} — Torta de Ano Novo`}
                        subcaption={`${modelo.subtitulo} • Pequena R$ 160 | Média R$ 250 | Grande R$ 320`}
                        fit="cover"
                        aspectClass="h-48 sm:h-52"
                        sizeClass="w-full"
                        badgeText={modelo.id}
                      />
                    </div>
                    <h4 className="font-extrabold text-sm text-gray-900">{modelo.nome}</h4>
                    <p className="text-[11px] text-gray-600 font-medium mt-1">{modelo.subtitulo}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#c8993a]/20 flex items-center justify-between">
                    <span className="text-xs font-black text-[#1a3d28]">
                      {isBlocked ? "Indisponível" : isSelected ? "Selecionado ✓" : "Selecionar Modelo"}
                    </span>
                    <span className="text-xs font-bold text-amber-800">
                      A partir de R$ 160
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* DETALHES, PESO, MASSA E RECHEIOS DA TORTA DE ANO NOVO (SEMPRE VISÍVEIS) */}
          <div className="p-5 sm:p-6 bg-[#fcf7f5] rounded-3xl border border-[#c8993a]/40 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedTortaModelObj && (
                  <ProductImageThumbnail
                    src={selectedTortaModelObj.imagem}
                    alt={selectedTortaModelObj.nome}
                    caption={`${selectedTortaModelObj.id} — Torta de Ano Novo`}
                    subcaption={`${selectedTortaModelObj.subtitulo} • Pequena R$ 160 | Média R$ 250 | Grande R$ 320`}
                    sizeClass="w-12 h-12"
                    aspectClass="aspect-square"
                  />
                )}
                <div>
                  <h4 className="font-black text-sm text-[#1a3d28]">
                    {selectedTortaModelObj ? `Opções para ${selectedTortaModelObj.id}` : "Opções da Torta de Ano Novo (Tamanho, Massa e Recheios)"}
                  </h4>
                  <p className="text-xs text-gray-600 font-medium">
                    {selectedTortaModelObj ? selectedTortaModelObj.nome : "Escolha um dos modelos acima e personalize o tamanho, a massa e o recheio abaixo."}
                  </p>
                </div>
              </div>
              {selectedTortaModelObj && (
                <ProductImageThumbnail
                  src={selectedTortaModelObj.tabelaImagem}
                  alt={`Tabela ${selectedTortaModelObj.id}`}
                  caption={`Tabela de Valores — ${selectedTortaModelObj.id}`}
                  subcaption="Pequena R$ 160 | Média R$ 250 | Grande R$ 320"
                  fit="contain"
                  sizeClass="w-16"
                  aspectClass="aspect-[3/4]"
                  badgeText="Tabela"
                />
              )}
            </div>

            {/* TAMANHO / PESO */}
            <div className="space-y-2">
              <label className="block font-bold text-xs text-[#1a3d28]">Tamanho e Peso Disponíveis *</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(selectedTortaModelObj ? selectedTortaModelObj.opcoesPeso : ANONOVO_PESOS_PADRAO).map((peso) => {
                  const isWeightBlocked = !!blockedConfigs?.anoNovoPesos?.includes(peso.id);
                  const isPesoSelected = tortaAnoNovoPeso === peso.id;

                  return (
                    <button
                      key={peso.id}
                      type="button"
                      disabled={isWeightBlocked}
                      onClick={() => !isWeightBlocked && setTortaAnoNovoPeso(isPesoSelected ? "" : peso.id)}
                      className={`p-3 border rounded-xl font-bold text-center transition ${
                        isPesoSelected
                          ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm cursor-pointer"
                          : isWeightBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                          : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/50 cursor-pointer"
                      }`}
                    >
                      <span className="block text-xs font-black">{peso.label} {isWeightBlocked ? "(Indisponível)" : ""}</span>
                      <span className={`text-xs block mt-1 font-mono font-black ${isPesoSelected ? "text-[#e5c678]" : "text-amber-800"}`}>R$ {peso.price},00</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MASSA */}
            {tortaAnoNovoRecheioEspecial !== "red_velvet" ? (
              <div className="space-y-2">
                <label className="block font-bold text-xs text-[#1a3d28]">Tipo de Massa de Base (Obrigatório):</label>
                <div className="flex flex-wrap gap-2 text-xs">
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
                        onClick={() => !isBlocked && setTortaAnoNovoMassa(tortaAnoNovoMassa === m.id ? "" : m.id)}
                        className={`px-4 py-2.5 border rounded-xl font-bold flex-1 transition text-center ${
                          tortaAnoNovoMassa === m.id
                            ? "bg-[#1a3d28] border-[#c8993a] text-white cursor-pointer"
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
                <label className="block text-xs text-[#1a3d28] font-bold">Recheio Tradicional (Selecione até 2 sabores):</label>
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
                      className={`p-2.5 border rounded-xl flex items-center justify-between gap-2 text-left transition font-bold ${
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
                <label className="block text-xs text-[#1a3d28] font-bold">Recheios Especiais Premium (Selecione apenas 1):</label>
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
        </div>

        {/* SEÇÃO 4: EMPADÃO ARTESANAL */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <ShoppingBag className="w-4.5 h-4.5 text-[#c8993a]" />
              4. Empadão Artesanal (Opcional)
            </h3>
            {empadaoForma && (
              <button
                type="button"
                onClick={clearEmpadao}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/30">
              <ProductImageThumbnail
                src="/assets/natal/empadao-retangular.jpg"
                alt="Empadão Retangular"
                caption="Empadão Retangular (4 pessoas)"
                subcaption="Frango R$ 90 | Carne de Sol R$ 120 | Camarão R$ 140"
                sizeClass="w-20 sm:w-24"
                aspectClass="aspect-[4/3]"
              />
              <div className="flex-1 min-w-0">
                <p className="font-black text-xs text-[#1a3d28]">Retangular (4 pessoas)</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Toque na foto para ampliar</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/30">
              <ProductImageThumbnail
                src="/assets/natal/empadao-redondo.jpg"
                alt="Empadão Redondo Festas"
                caption="Empadão Redondo Festas (10 pessoas)"
                subcaption="Frango R$ 150 | Carne de Sol R$ 180 | Camarão R$ 180"
                sizeClass="w-20 sm:w-24"
                aspectClass="aspect-[4/3]"
              />
              <div className="flex-1 min-w-0">
                <p className="font-black text-xs text-[#1a3d28]">Redondo Festas (10 pessoas)</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Toque na foto para ampliar</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5 text-[#1a3d28]">Formato do Empadão:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "retangular", label: "Retangular (4 pessoas)", sub: "A partir de R$ 90" },
                  { id: "redonda", label: "Redondo Festas (10 pessoas)", sub: "A partir de R$ 150" }
                ].map((f) => {
                  const isBlocked = !!blockedConfigs?.natalEmpadaoFormas?.includes(f.id);
                  const isSelected = empadaoForma === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        if (isSelected) {
                          clearEmpadao();
                        } else {
                          setEmpadaoForma(f.id);
                          setEmpadaoRecheio("");
                        }
                      }}
                      className={`p-3 border rounded-xl text-center transition ${
                        isSelected
                          ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm cursor-pointer"
                          : isBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                          : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/40 cursor-pointer"
                      }`}
                    >
                      <span className="block font-black">{f.label} {isBlocked ? "(Esgotado)" : ""}</span>
                      <span className={`text-[10px] block mt-0.5 ${isSelected ? "text-[#e5c678]" : "text-amber-800"}`}>{f.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[#1a3d28]">Recheio do Empadão:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "frango", label: "Frango Supremo", ret: 90, red: 150 },
                  { id: "carne_sol", label: "Carne de Sol", ret: 120, red: 180 },
                  { id: "camarao", label: "Camarão Fresco", ret: 140, red: 180 }
                ].map((s) => {
                  const isBlocked = !!blockedConfigs?.natalEmpadaoRecheios?.includes(s.id);
                  const isSelected = empadaoRecheio === s.id;
                  const priceStr = empadaoForma === "retangular"
                    ? `R$ ${s.ret},00`
                    : empadaoForma === "redonda"
                    ? `R$ ${s.red},00`
                    : `Ret. R$ ${s.ret} | Red. R$ ${s.red}`;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        if (!empadaoForma) setEmpadaoForma("retangular");
                        setEmpadaoRecheio(isSelected ? "" : s.id);
                      }}
                      className={`p-2.5 border rounded-xl text-center transition ${
                        isSelected
                          ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm cursor-pointer"
                          : isBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                          : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/40 cursor-pointer"
                      }`}
                    >
                      <span className="block font-extrabold">{s.label} {isBlocked ? "(Off)" : ""}</span>
                      <span className={`text-[10px] font-black block mt-0.5 ${isSelected ? "text-[#e5c678]" : "text-amber-800"}`}>{priceStr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[#1a3d28]">
                Adicionais Extras (+R$ {empadaoForma === "redonda" ? "15" : "5"},00 cada):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {["Requeijão", "Cream Cheese", "Azeitona", "Geleia de Pimenta"].map((ad) => {
                  const isChecked = empadaoAdicionais.includes(ad);
                  const isBlocked = !!blockedConfigs?.natalEmpadaoAdicionais?.includes(ad);
                  return (
                    <label
                      key={ad}
                      className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isChecked
                          ? "bg-[#1a3d28] border-[#c8993a] text-white font-black"
                          : isBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                          : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/40"
                      }`}
                    >
                      <span className="truncate pr-1">{ad}</span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isBlocked}
                        onChange={(e) => {
                          if (!empadaoForma) setEmpadaoForma("retangular");
                          setEmpadaoAdicionais(prev =>
                            e.target.checked ? [...prev, ad] : prev.filter(x => x !== ad)
                          );
                        }}
                        className="accent-[#c8993a]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SEÇÃO 5: TORTA KREMOSA SALGADA */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <UtensilsCrossed className="w-4.5 h-4.5 text-[#c8993a]" />
              5. Torta Kremosa Salgada (Opcional)
            </h3>
            {tortaKremosaSabor && (
              <button
                type="button"
                onClick={clearTortaKremosa}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-gray-600 font-medium">
            22cm de diâmetro x 3,5cm de altura (serve aproximadamente 8 pessoas). Toque na foto para ampliar.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                id: "frango_cremoso",
                label: "Frango Cremoso",
                price: 150,
                image: "/assets/natal/torta-kremosa-salgada.jpg"
              },
              {
                id: "camarao_cremoso",
                label: "Camarão Cremoso",
                price: 180,
                image: "/assets/natal/torta-kremosa-camarao.jpg"
              }
            ].map((item) => {
              const isSelected = tortaKremosaSabor === item.id;
              const isBlocked = !!blockedConfigs?.tortaKremosaSabores?.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => !isBlocked && setTortaKremosaSabor(isSelected ? "" : item.id)}
                  className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition cursor-pointer ${
                    isSelected
                      ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm"
                      : isBlocked
                      ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                      : "bg-[#fcf7f5] border-[#c8993a]/35 text-gray-800 hover:border-[#c8993a]"
                  }`}
                >
                  <ProductImageThumbnail
                    src={item.image}
                    alt={item.label}
                    caption={`Torta Kremosa — ${item.label}`}
                    subcaption={`22cm x 3,5cm (~8 pessoas) • R$ ${item.price},00`}
                    sizeClass="w-20"
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="block font-black text-xs">{item.label}</span>
                    <span className={`block text-xs font-mono font-black mt-1 ${isSelected ? "text-[#e5c678]" : "text-amber-800"}`}>
                      R$ {item.price},00
                    </span>
                    <span className={`block text-[10px] mt-1 font-bold ${isSelected ? "text-emerald-300" : "text-gray-500"}`}>
                      {isBlocked ? "Indisponível" : isSelected ? "Selecionado ✓" : "Clique para selecionar"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 text-xs font-bold">
            <label className="block text-[#1a3d28]">Adicionais Torta Kremosa (+R$ 5,00 cada):</label>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {["Requeijão", "Cream Cheese", "Azeitona"].map((ad) => {
                const isChecked = tortaKremosaAdicionais.includes(ad);
                const isBlocked = !!blockedConfigs?.tortaKremosaAdicionais?.includes(ad);
                return (
                  <label
                    key={ad}
                    className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                      isChecked
                        ? "bg-[#1a3d28] border-[#c8993a] text-white font-black"
                        : isBlocked
                        ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                        : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/40"
                    }`}
                  >
                    <span className="truncate pr-1">{ad}</span>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={isBlocked}
                      onChange={(e) => {
                        setTortaKremosaAdicionais(prev =>
                          e.target.checked ? [...prev, ad] : prev.filter(x => x !== ad)
                        );
                      }}
                      className="accent-[#c8993a]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* SEÇÃO 6: BOLO GUIRLANDA */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <Gift className="w-4.5 h-4.5 text-[#c8993a]" />
              6. Bolo Guirlanda (Opcional)
            </h3>
            {boloGuirlandaQtd > 0 && (
              <button
                type="button"
                onClick={() => setBoloGuirlandaQtd(0)}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/35">
            <div className="flex items-center gap-3.5 w-full sm:w-auto">
              <ProductImageThumbnail
                src="/assets/natal/bolo-guirlanda.jpg"
                alt="Bolo Guirlanda"
                caption="Bolo Guirlanda Karolícias"
                subcaption="Aprox. 1,1kg • Briganache de chocolate, morangos e brigadeiros • R$ 180,00"
                sizeClass="w-24 sm:w-28"
                aspectClass="aspect-[4/3]"
              />
              <div className="space-y-1">
                <h4 className="font-black text-sm text-[#1a3d28]">Bolo Guirlanda (Aprox. 1,1kg)</h4>
                <p className="text-[11px] text-gray-600 font-medium">
                  Briganache de chocolate, morangos frescos e brigadeiros.
                </p>
                <p className="text-xs font-mono font-black text-amber-800">R$ 180,00 / unidade</p>
              </div>
            </div>

            {blockedConfigs?.boloGuirlandaBlocked ? (
              <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                Indisponível
              </span>
            ) : (
              <div className="flex items-center gap-3 bg-white px-3 py-2 rounded-2xl border border-[#c8993a]/40 shadow-2xs shrink-0">
                <button
                  type="button"
                  onClick={() => setBoloGuirlandaQtd(q => Math.max(0, q - 1))}
                  className="w-8 h-8 rounded-xl bg-[#fcf7f5] hover:bg-amber-100 border border-[#c8993a]/40 flex items-center justify-center text-[#1a3d28] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-black text-sm text-[#1a3d28] min-w-[24px] text-center">{boloGuirlandaQtd}</span>
                <button
                  type="button"
                  onClick={() => setBoloGuirlandaQtd(q => q + 1)}
                  className="w-8 h-8 rounded-xl bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a] flex items-center justify-center text-[#e5c678] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SEÇÃO 7: RABANADA */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-[#c8993a]" />
              7. Rabanada Tradicional (Opcional)
            </h3>
            {rabanadaQtd > 0 && (
              <button
                type="button"
                onClick={() => setRabanadaQtd(0)}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/35">
            <div className="flex items-center gap-3.5 w-full sm:w-auto">
              <ProductImageThumbnail
                src="/assets/natal/rabanada.jpg"
                alt="Rabanada Tradicional"
                caption="Rabanada Artesanal Karolícias"
                subcaption="Porção com 10 unidades • R$ 80,00"
                sizeClass="w-24 sm:w-28"
                aspectClass="aspect-[4/3]"
              />
              <div className="space-y-1">
                <h4 className="font-black text-sm text-[#1a3d28]">Porção com 10 Unidades</h4>
                <p className="text-[11px] text-gray-600 font-medium">
                  Douradinhas no açúcar e canela, macias por dentro.
                </p>
                <p className="text-xs font-mono font-black text-amber-800">R$ 80,00 / porção</p>
              </div>
            </div>

            {blockedConfigs?.rabanadaBlocked ? (
              <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                Indisponível
              </span>
            ) : (
              <div className="flex items-center gap-3 bg-white px-3 py-2 rounded-2xl border border-[#c8993a]/40 shadow-2xs shrink-0">
                <button
                  type="button"
                  onClick={() => setRabanadaQtd(q => Math.max(0, q - 1))}
                  className="w-8 h-8 rounded-xl bg-[#fcf7f5] hover:bg-amber-100 border border-[#c8993a]/40 flex items-center justify-center text-[#1a3d28] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-black text-sm text-[#1a3d28] min-w-[24px] text-center">{rabanadaQtd}</span>
                <button
                  type="button"
                  onClick={() => setRabanadaQtd(q => q + 1)}
                  className="w-8 h-8 rounded-xl bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a] flex items-center justify-center text-[#e5c678] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SEÇÃO 8: SOBREMESAS BOX */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3">
            <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
              <Gift className="w-4.5 h-4.5 text-[#c8993a]" />
              8. Sobremesas Box (Opcional)
            </h3>
            {(natalBoxTamanho || natalBoxSabor) && (
              <button
                type="button"
                onClick={clearNatalBox}
                className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/35">
            <ProductImageThumbnail
              src="/assets/natal/sobremesas-box.jpg"
              alt="Sobremesas Box"
              caption="Sobremesas Box Karolícias"
              subcaption="Tamanho M (~1,200 kg) e Tamanho G (~2,050 kg) • A partir de R$ 220"
              sizeClass="w-24 sm:w-28"
              aspectClass="aspect-[4/3]"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-xs font-black text-[#1a3d28]">Sobremesas na Box para Compartilhar</span>
              <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                Disponível nos tamanhos M (média 1,200 kg) e G (média 2,050 kg). Toque em qualquer foto para ampliar.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5 text-[#1a3d28]">Tamanho da Box:</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "M", label: "Box M", sub: "Em média 1,200 kg (R$ 220 a R$ 240)" },
                  { id: "G", label: "Box G", sub: "Em média 2,050 kg (R$ 320 a R$ 340)" }
                ].map((b) => {
                  const isBlocked = !!blockedConfigs?.natalBoxTamanhos?.includes(b.id);
                  const isSelected = natalBoxTamanho === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => setNatalBoxTamanho(isSelected ? "" : b.id)}
                      className={`p-3 border rounded-xl text-center transition ${
                        isSelected
                          ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm cursor-pointer"
                          : isBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                          : "bg-white border-[#c8993a]/40 text-gray-700 hover:bg-amber-50/40 cursor-pointer"
                      }`}
                    >
                      <span className="block font-black">{b.label} {isBlocked ? "(Off)" : ""}</span>
                      <span className={`text-[10px] block mt-0.5 ${isSelected ? "text-[#e5c678]" : "text-amber-800"}`}>{b.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block mb-2 text-[#1a3d28]">Sabor da Sobremesas Box:</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ANONOVO_BOX_SABORES.map((sab) => {
                  const isSelected = natalBoxSabor === sab.id;
                  const isBlocked = !!blockedConfigs?.natalBoxSabores?.includes(sab.id);
                  const tamKey = natalBoxTamanho === "G" ? "G" : natalBoxTamanho === "M" ? "M" : null;
                  const priceLabel = tamKey
                    ? `R$ ${sab.prices[tamKey]},00`
                    : `M: R$ ${sab.prices.M} | G: R$ ${sab.prices.G}`;
                  return (
                    <div
                      key={sab.id}
                      onClick={() => {
                        if (isBlocked) return;
                        if (!natalBoxTamanho) setNatalBoxTamanho("M");
                        setNatalBoxSabor(isSelected ? "" : sab.id);
                      }}
                      className={`p-2.5 border rounded-2xl flex items-center gap-3 transition cursor-pointer ${
                        isSelected
                          ? "bg-[#1a3d28] border-[#c8993a] text-white shadow-sm"
                          : isBlocked
                          ? "bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed"
                          : "bg-white border-[#c8993a]/35 text-gray-700 hover:bg-amber-50/40"
                      }`}
                    >
                      <ProductImageThumbnail
                        src={sab.image}
                        alt={sab.label}
                        caption={`Sobremesas Box — ${sab.label}`}
                        subcaption={`M (1,200kg): R$ ${sab.prices.M},00 • G (2,050kg): R$ ${sab.prices.G},00`}
                        sizeClass="w-16"
                        aspectClass="aspect-square"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="block font-black text-xs leading-snug">{sab.label}</span>
                        <span className={`block text-[11px] font-mono font-black mt-1 ${isSelected ? "text-[#e5c678]" : "text-amber-800"}`}>
                          {priceLabel}
                        </span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#e5c678] shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SEÇÃO 9: PAGAMENTO E COMPROVANTE PIX */}
        <div className="bg-white rounded-3xl p-6 border border-[#c8993a]/35 shadow-sm space-y-4">
          <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 flex items-center gap-2">
            <CreditCard className="w-4.5 h-4.5 text-[#c8993a]" />
            9. Pagamento e Comprovante (Entrada de 50%) *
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

              {tortaAnoNovoModelo && tortaAnoNovoPeso && (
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
              )}

              {empadaoForma && (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                  <div>
                    <span className="font-extrabold text-gray-800">
                      Empadão Artesanal ({empadaoForma === "redonda" ? "Redondo Festas" : "Retangular"}) • {empadaoRecheio || "A selecionar"}
                    </span>
                    {empadaoAdicionais.length > 0 && (
                      <p className="text-[11px] text-gray-600 font-medium">Adicionais: {empadaoAdicionais.join(", ")}</p>
                    )}
                  </div>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getEmpadaoPrice().toFixed(2)}</span>
                </div>
              )}

              {tortaKremosaSabor && (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                  <div>
                    <span className="font-extrabold text-gray-800">
                      Torta Kremosa Salgada • {tortaKremosaSabor === "camarao_cremoso" ? "Camarão Cremoso" : "Frango Cremoso"}
                    </span>
                    {tortaKremosaAdicionais.length > 0 && (
                      <p className="text-[11px] text-gray-600 font-medium">Adicionais: {tortaKremosaAdicionais.join(", ")}</p>
                    )}
                  </div>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getTortaKremosaPrice().toFixed(2)}</span>
                </div>
              )}

              {boloGuirlandaQtd > 0 && (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-center justify-between gap-2 shadow-3xs">
                  <span className="font-extrabold text-gray-800">Bolo Guirlanda ({boloGuirlandaQtd}x)</span>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getBoloGuirlandaPrice().toFixed(2)}</span>
                </div>
              )}

              {rabanadaQtd > 0 && (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-center justify-between gap-2 shadow-3xs">
                  <span className="font-extrabold text-gray-800">Rabanada ({rabanadaQtd} porção(ões) c/ 10 un)</span>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getRabanadaPrice().toFixed(2)}</span>
                </div>
              )}

              {natalBoxTamanho && natalBoxSabor && (
                <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-center justify-between gap-2 shadow-3xs">
                  <span className="font-extrabold text-gray-800">
                    Sobremesas Box ({natalBoxTamanho}) • {ANONOVO_BOX_SABORES.find(b => b.id === natalBoxSabor)?.label || natalBoxSabor}
                  </span>
                  <span className="font-black text-[#1a3d28] text-xs">R$ {getNatalBoxPrice().toFixed(2)}</span>
                </div>
              )}

              {totalGeral === 0 && (
                <p className="text-[#1a3d28] font-semibold italic text-center py-2 bg-white rounded-xl border border-[#c8993a]/25">
                  Selecione os itens desejados acima para calcular o valor do pedido.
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
                    <span>Selecione ao menos um item para calcular o sinal de 50%</span>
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
              Você está agendando seu pedido de Ano Novo para retirada no dia <strong className="text-gray-900">{dataRetirada.split("-").reverse().join("/")}</strong> às <strong className="text-gray-900">{horarioRetirada}</strong>.
            </p>
            <div className="bg-[#fcf7f5] p-3 rounded-2xl border border-[#c8993a]/30 text-left text-xs space-y-1">
              <p>• <strong>Cliente:</strong> {nome}</p>
              {tortaAnoNovoModelo && tortaAnoNovoPeso && (
                <p>• <strong>Torta de Ano Novo:</strong> {tortaAnoNovoModelo} ({tortaAnoNovoPeso})</p>
              )}
              {empadaoForma && <p>• <strong>Empadão:</strong> {empadaoForma} ({empadaoRecheio})</p>}
              {tortaKremosaSabor && <p>• <strong>Torta Kremosa:</strong> {tortaKremosaSabor === "camarao_cremoso" ? "Camarão Cremoso" : "Frango Cremoso"}</p>}
              {boloGuirlandaQtd > 0 && <p>• <strong>Bolo Guirlanda:</strong> {boloGuirlandaQtd}x</p>}
              {rabanadaQtd > 0 && <p>• <strong>Rabanada:</strong> {rabanadaQtd} porção(ões)</p>}
              {natalBoxTamanho && natalBoxSabor && <p>• <strong>Sobremesas Box:</strong> {natalBoxTamanho}</p>}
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

      {/* RED VELVET NOTICE MODAL */}
      {showRedVelvetModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200 space-y-3">
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-[#c8993a] mx-auto border border-amber-200">
              <Info className="w-6 h-6" />
            </div>
            <h4 className="text-base font-black text-gray-900">Recheio Especial Red Velvet</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              O sabor Red Velvet possui massa amanteigada vermelha exclusiva e cream cheese, exigindo preparo especial antecipado{redVelvetDataMin ? ` (disponível a partir de ${redVelvetDataMin.split("-").reverse().join("/")})` : ""}.
            </p>
            <button
              type="button"
              onClick={() => setShowRedVelvetModal(false)}
              className="w-full py-2.5 bg-[#1a2e22] hover:bg-[#122b1c] text-white rounded-xl text-xs font-black cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      {/* NINHO FRUTAS VERMELHAS NOTICE MODAL */}
      {showNinhoFrutasModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200 space-y-3">
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-[#c8993a] mx-auto border border-amber-200">
              <Info className="w-6 h-6" />
            </div>
            <h4 className="text-base font-black text-gray-900">Ninho com Geleia de Frutas Vermelhas</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              A geleia artesanal de frutas vermelhas é produzida sob encomenda{ninhoFrutasDataMin ? ` (disponível a partir de ${ninhoFrutasDataMin.split("-").reverse().join("/")})` : ""}.
            </p>
            <button
              type="button"
              onClick={() => setShowNinhoFrutasModal(false)}
              className="w-full py-2.5 bg-[#1a2e22] hover:bg-[#122b1c] text-white rounded-xl text-xs font-black cursor-pointer"
            >
              Entendi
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
