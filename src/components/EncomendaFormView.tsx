import { isStoreCurrentlyClosed, isSlotBlocked, isDateFullyBlocked, getNextAvailableRetrievalDate, getAvailableHoursForDate, getBrasiliaTime, isPast1930Brasilia, getTomorrowBrasiliaDate } from "../utils/storeStatus";
import React, { useState, useEffect, useRef } from "react";
import { 
  User, 
  Phone, 
  Calendar, 
  Clock, 
  Cake, 
  ShieldAlert, 
  Wallet, 
  Compass, 
  Info, 
  Coins, 
  Plus, 
  Trash, 
  Trash2, 
  FileText, 
  UploadCloud, 
  Check, 
  Sparkles, 
  Loader2, 
  ShoppingBag, 
  X,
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

interface EncomendaFormViewProps {
  onBackToMenu: (createdProtocol?: string) => void;
  supabaseService: any;
  blockedConfigs?: BlockedConfigs;
}

export default function EncomendaFormView({ onBackToMenu, supabaseService, blockedConfigs }: EncomendaFormViewProps): React.JSX.Element {
  // Auto-recovery draft from localStorage to prevent loss of selections when switching apps/pages
  const getInitialDraft = () => {
    try {
      const saved = localStorage.getItem("karolicias_draft_order_v2");
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  };
  const draft = getInitialDraft();

  // CLIENT REGISTRATION INFO
  const [nome, setNome] = useState(draft?.nome || "");
  const [telefone, setTelefone] = useState(draft?.telefone || "");
  const [dataRetirada, setDataRetirada] = useState(draft?.dataRetirada || "");
  const [horarioRetirada, setHorarioRetirada] = useState(draft?.horarioRetirada || "");
  const [horariosDisponiveis, setHorariosDisponiveis] = useState<string[]>([]);

  // PRODUCT 5: MINI BOLO STATES
  const [miniBoloTipo, setMiniBoloTipo] = useState(draft?.miniBoloTipo || "");
  const [miniBoloMassa, setMiniBoloMassa] = useState(draft?.miniBoloMassa || "");
  const [miniBoloSabores, setMiniBoloSabores] = useState<string[]>(draft?.miniBoloSabores || []);

  // PRODUCT 6: TORTA SALGADA STATES
  const [tortaSalgadaTamanho, setTortaSalgadaTamanho] = useState(
    draft?.tortaSalgadaTamanho === "P" || draft?.tortaSalgadaTamanho === "M" ? draft.tortaSalgadaTamanho : ""
  );
  const [tortaSalgadaSabor, setTortaSalgadaSabor] = useState(draft?.tortaSalgadaSabor || "");

  // PRODUCT 1: TORTA INTEIRA STATES
  const [tortaTamanho, setTortaTamanho] = useState(draft?.tortaTamanho || "");
  const [tortaModelo, setTortaModelo] = useState(draft?.tortaModelo || "");
  const [tortaMassa, setTortaMassa] = useState(draft?.tortaMassa || "");
  const [tortaRecheiosTradicionais, setTortaRecheiosTradicionais] = useState<string[]>(draft?.tortaRecheiosTradicionais || []);
  const [tortaRecheioEspecial, setTortaRecheioEspecial] = useState(draft?.tortaRecheioEspecial || "");
  const [hasMorangoAdicional, setHasMorangoAdicional] = useState(draft?.hasMorangoAdicional || false);
  const [morangoTamanho, setMorangoTamanho] = useState(draft?.morangoTamanho || "");

  // PRODUCT 2: EMPADAO STATES
  const [empadaoForma, setEmpadaoForma] = useState(draft?.empadaoForma || "");
  const [empadaoRecheio, setEmpadaoRecheio] = useState(draft?.empadaoRecheio || "");
  const [empadaoAdicionais, setEmpadaoAdicionais] = useState<string[]>(draft?.empadaoAdicionais || []);

  // PRODUCT 3: SOBREMESA NO BOX STATES
  const [boxTamanho, setBoxTamanho] = useState(draft?.boxTamanho || "");
  const [boxSabor, setBoxSabor] = useState(draft?.boxSabor || "");

  // PRODUCT 4: MINI SALGADOS STATES
  const [miniSalgadoQtd, setMiniSalgadoQtd] = useState(draft?.miniSalgadoQtd || "");
  const [miniSalgadoSabores, setMiniSalgadoSabores] = useState<string[]>(draft?.miniSalgadoSabores || []);

  // FILE UPLOAD AND METRICS
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [optimizationResult, setOptimizationResult] = useState<PreparedUpload | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // APP PORTAL FEEDBACK OVERLAYS
  const isResettingRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [protocolo, setProtocolo] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showComprovanteAlertModal, setShowComprovanteAlertModal] = useState(false);
  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [showRedVelvetModal, setShowRedVelvetModal] = useState(false);
  const [showNinhoFrutasModal, setShowNinhoFrutasModal] = useState(false);
  const [showSameDayModal, setShowSameDayModal] = useState(false);
  const [recheioPopupMessage, setRecheioPopupMessage] = useState("");
  const [genericError, setGenericError] = useState("");
  const [pixCopied, setPixCopied] = useState(false);

  // Helper date calculations
  const [redVelvetDataMin, setRedVelvetDataMin] = useState("");
  const [ninhoFrutasDataMin, setNinhoFrutasDataMin] = useState("");

  // CONSTANTS VALUES
  const PRECOS_TORTAS = {
    P: 130,
    M: 220,
    G: 280
  };
  const PRECOS_MORANGOS = {
    P: 10,
    M: 15,
    G: 20
  };
  const PRECOS_EMPADAO = {
    retangular: { frango: 90, carne_sol: 120, camarao: 140 },
    redonda: { frango: 150, carne_sol: 180, camarao: 180 }
  };
  const ADICIONAIS_EMPADAO_VAL = {
    retangular: 5,
    redonda: 15
  };
  const PRECOS_BOX = {
    base: { P: 95, M: 145, G: 195 },
    plus: { P: 100, M: 150, G: 200 },
    maracuja_preto: { P: 90, M: 140, G: 190 }
  };

  const HORARIOS_OPERACIONAIS = {
    0: { inicio: 10, fim: 18, label: "Domingo" },
    1: { inicio: 10, fim: 18, label: "Segunda-feira" },
    2: { inicio: 10, fim: 18, label: "Terça-feira" },
    3: { inicio: 10, fim: 18, label: "Quarta-feira" },
    4: { inicio: 10, fim: 18, label: "Quinta-feira" },
    5: { inicio: 10, fim: 18, label: "Sexta-feira" },
    6: { inicio: 10, fim: 18, label: "Sábado" }
  };

  // Configure setup conditions on mount
  useEffect(() => {
    setDataRetirada((prev) => {
      if (!prev || isDateFullyBlocked(prev, blockedConfigs)) {
        return getNextAvailableRetrievalDate(blockedConfigs);
      }
      return prev;
    });
  }, [blockedConfigs]);

    // Sync hour listings when retrieval date changes
  useEffect(() => {
    if (!dataRetirada) {
      setHorariosDisponiveis([]);
      setHorarioRetirada("");
      return;
    }

    const list = getAvailableHoursForDate(dataRetirada, blockedConfigs);
    setHorariosDisponiveis(list);
    if (list.length > 0) {
      if (!list.includes(horarioRetirada)) {
        setHorarioRetirada(list[0]);
      }
    } else {
      setHorarioRetirada("");
    }
  }, [dataRetirada, blockedConfigs]);

  // Auto-clear blocked Morangos Extras selection if blocked by admin
  useEffect(() => {
    if (blockedConfigs?.adicionaisTorta?.includes("morangos_extras") && (hasMorangoAdicional || morangoTamanho)) {
      setHasMorangoAdicional(false);
      setMorangoTamanho("");
    }
  }, [blockedConfigs?.adicionaisTorta, hasMorangoAdicional, morangoTamanho]);

  // Persist form selections to localStorage draft
  useEffect(() => {
    if (isResettingRef.current) return;

    const hasAnyContent = !!(
      nome.trim() ||
      telefone.trim() ||
      tortaTamanho ||
      empadaoForma ||
      boxTamanho ||
      miniSalgadoQtd ||
      miniBoloTipo ||
      tortaSalgadaTamanho ||
      tortaSalgadaSabor
    );

    if (!hasAnyContent) {
      try {
        localStorage.removeItem("karolicias_draft_order_v2");
      } catch {}
      return;
    }

    const draftData = {
      nome,
      telefone,
      dataRetirada,
      horarioRetirada,
      miniBoloTipo,
      miniBoloMassa,
      miniBoloSabores,
      tortaSalgadaTamanho,
      tortaSalgadaSabor,
      tortaTamanho,
      tortaModelo,
      tortaMassa,
      tortaRecheiosTradicionais,
      tortaRecheioEspecial,
      hasMorangoAdicional,
      morangoTamanho,
      empadaoForma,
      empadaoRecheio,
      empadaoAdicionais,
      boxTamanho,
      boxSabor,
      miniSalgadoQtd,
      miniSalgadoSabores
    };
    try {
      localStorage.setItem("karolicias_draft_order_v2", JSON.stringify(draftData));
    } catch {}
  }, [
    nome,
    telefone,
    dataRetirada,
    horarioRetirada,
    miniBoloTipo,
    miniBoloMassa,
    miniBoloSabores,
    tortaSalgadaTamanho,
    tortaSalgadaSabor,
    tortaTamanho,
    tortaModelo,
    tortaMassa,
    tortaRecheiosTradicionais,
    tortaRecheioEspecial,
    hasMorangoAdicional,
    morangoTamanho,
    empadaoForma,
    empadaoRecheio,
    empadaoAdicionais,
    boxTamanho,
    boxSabor,
    miniSalgadoQtd,
    miniSalgadoSabores
  ]);

  // Telefone masking
  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length <= 11) {
      if (val.length > 6) val = val.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
      else if (val.length > 2) val = val.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
      else if (val.length > 0) val = val.replace(/^(\d*)/, "($1");
      setTelefone(val);
    }
  };

    // Same day block validation and administratively blocked dates
  const validateDateRetrieval = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs);
      e.target.value = nextValid;
      setDataRetirada(nextValid);
      return;
    }

    const { dateStr: hojeStr } = getBrasiliaTime();
    if (val <= hojeStr) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs);
      e.target.value = nextValid;
      setShowSameDayModal(true);
      setDataRetirada(nextValid);
      return;
    }

    const enforce1930 = blockedConfigs?.closeAfter19 !== false;
    if (enforce1930 && isPast1930Brasilia()) {
      const amanhaStr = getTomorrowBrasiliaDate();
      if (val <= amanhaStr) {
        const nextValid = getNextAvailableRetrievalDate(blockedConfigs);
        e.target.value = nextValid;
        setGenericError(
          `Após as 19h30, não é mais possível fazer encomendas para o dia seguinte (${amanhaStr.split("-").reverse().join("/")}). As encomendas agora são aceitas para datas a partir de ${nextValid.split("-").reverse().join("/")}.`
        );
        setDataRetirada(nextValid);
        return;
      }
    }

    if (isDateFullyBlocked(val, blockedConfigs)) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs);
      e.target.value = nextValid;
      setGenericError("A data selecionada está indisponível para retiradas de encomendas (bloqueada ou com todos os horários preenchidos)!");
      setDataRetirada(nextValid);
      return;
    }

    setDataRetirada(val);
  };

  // Unified Special Recheio handler (Max 1 special, blocks/conflicts with traditional)
  const handleSpecialRecheioClick = (specialId: "red_velvet" | "ninho_frutas_vermelhas" | "ninho_morango") => {
    if (blockedConfigs?.recheiosEspeciais?.includes(specialId)) return;

    // Se já houver recheio tradicional selecionado, bloqueia e exibe pop-up informativo
    if (tortaRecheiosTradicionais.length > 0) {
      setRecheioPopupMessage(
        "Não é possível selecionar um Recheio Especial porque você já escolheu Recheio(s) Tradicional(is). Desmarque os recheios tradicionais primeiro para liberar os recheios especiais."
      );
      return;
    }

    // Se clicar no mesmo recheio especial já selecionado, desmarca para liberar os tradicionais
    if (tortaRecheioEspecial === specialId) {
      setTortaRecheioEspecial("");
      return;
    }

    // Se já houver outro recheio especial selecionado, exige desmarcar ou informa limite de 1
    if (tortaRecheioEspecial && tortaRecheioEspecial !== specialId) {
      setRecheioPopupMessage(
        "Você só pode escolher apenas 1 opção de Recheio Especial. Desmarque o recheio especial selecionado caso deseje escolher outro."
      );
      return;
    }

    if (specialId === "red_velvet") {
      if (!dataRetirada) return;
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const partes = dataRetirada.split("-");
      const dataRetObj = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]));
      dataRetObj.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((dataRetObj.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays < 2) {
        const minDataVal = new Date(hoje);
        minDataVal.setDate(hoje.getDate() + 2);
        setRedVelvetDataMin(minDataVal.toLocaleDateString("pt-BR"));
        setShowRedVelvetModal(true);
        setTortaRecheioEspecial("");
      } else {
        setTortaRecheioEspecial("red_velvet");
        setTortaRecheiosTradicionais([]);
        setTortaMassa("");
      }
      return;
    }

    if (specialId === "ninho_frutas_vermelhas") {
      if (!dataRetirada) return;
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const partes = dataRetirada.split("-");
      const dataRetObj = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]));
      dataRetObj.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((dataRetObj.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays < 2) {
        const minDataVal = new Date(hoje);
        minDataVal.setDate(hoje.getDate() + 2);
        setNinhoFrutasDataMin(minDataVal.toLocaleDateString("pt-BR"));
        setShowNinhoFrutasModal(true);
        setTortaRecheioEspecial("");
      } else {
        setTortaRecheioEspecial("ninho_frutas_vermelhas");
        setTortaRecheiosTradicionais([]);
      }
      return;
    }

    setTortaRecheioEspecial("ninho_morango");
    setTortaRecheiosTradicionais([]);
  };

  // BOX Sabor check for Ninho c/ Frutas Vermelhas
  const handleBoxSaborCheck = (sabor: string) => {
    if (sabor === "ninho_frutas_vermelhas" && dataRetirada) {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const partes = dataRetirada.split("-");
      const dataRetObj = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]));
      const diffDays = Math.ceil((dataRetObj.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays < 2) {
        setGenericError('O sabor "Ninho c/ Frutas Vermelhas" no Box necessita de 48 horas de antecedência. Selecione outra data ou sabor.');
        setBoxSabor("");
        return;
      }
    }
    setBoxSabor(sabor);
  };

  // Double traditional recheios limitation (Limit up to 2 items max, blocked if special is active)
  const handleTraditionalRecheioToggle = (val: string) => {
    if (blockedConfigs?.recheiosTradicionais?.includes(val)) return;

    // Se escolheu recheio especial, tradicionais são bloqueados e exibem pop-up
    if (tortaRecheioEspecial) {
      setRecheioPopupMessage(
        "Não é possível selecionar Recheios Tradicionais porque um Recheio Especial já está selecionado. Os recheios especiais ocupam toda a torta. Desmarque o recheio especial primeiro para liberar os tradicionais."
      );
      return;
    }

    const alreadySelected = tortaRecheiosTradicionais.includes(val);
    if (alreadySelected) {
      setTortaRecheiosTradicionais(prev => prev.filter(r => r !== val));
    } else {
      if (tortaRecheiosTradicionais.length >= 2) {
        setRecheioPopupMessage(
          "Você só pode escolher no máximo 2 opções em Recheio Tradicional. Desmarque uma das opções selecionadas para escolher outro sabor."
        );
        return;
      }
      setTortaRecheiosTradicionais(prev => [...prev, val]);
    }
  };

  // Adicionais empadão controller
  const handleEmpadaoAdicionaisToggle = (val: string, checked: boolean) => {
    if (checked) {
      setEmpadaoAdicionais(prev => [...prev, val]);
    } else {
      setEmpadaoAdicionais(prev => prev.filter(a => a !== val));
    }
  };

  // CALCULATION MATRIX IN REAL-TIME
  const PRECO_MINI_BOLO = 60;
  const PRECOS_TORTA_SALGADA = {
    frango: 140,
    frango_passas: 145,
    camarao: 200
  };

  const getTortaBasePrice = (): number => {
    if (!tortaTamanho) return 0;
    return PRECOS_TORTAS[tortaTamanho as keyof typeof PRECOS_TORTAS] || 0;
  };

  const getTortaMorangoPrice = (): number => {
    if (!tortaTamanho || !hasMorangoAdicional || blockedConfigs?.adicionaisTorta?.includes("morangos_extras")) return 0;
    const tam = (morangoTamanho || tortaTamanho) as keyof typeof PRECOS_MORANGOS;
    return PRECOS_MORANGOS[tam] || 0;
  };

  const getEmpadaoBasePrice = (): number => {
    if (!empadaoForma) return 0;
    const map = PRECOS_EMPADAO[empadaoForma as keyof typeof PRECOS_EMPADAO];
    if (!map) return 0;
    if (empadaoRecheio && (map as any)[empadaoRecheio]) {
      return (map as any)[empadaoRecheio];
    }
    // Preço base de entrada do formato selecionado caso o recheio ainda esteja em seleção
    return map.frango || 0;
  };

  const getEmpadaoAdicionaisPrice = (): number => {
    if (!empadaoForma || empadaoAdicionais.length === 0) return 0;
    const unitPrice = ADICIONAIS_EMPADAO_VAL[empadaoForma as keyof typeof ADICIONAIS_EMPADAO_VAL] || 0;
    return empadaoAdicionais.length * unitPrice;
  };

  const getBoxPrice = (): number => {
    if (!boxTamanho) return 0;
    const tam = boxTamanho as "P" | "M" | "G";
    if (boxSabor && ["ninho_frutas_vermelhas", "ferrero_rocher"].includes(boxSabor)) {
      return PRECOS_BOX.plus[tam] || 0;
    } else if (boxSabor === "maracuja_choc_preto") {
      return PRECOS_BOX.maracuja_preto[tam] || 0;
    } else {
      return PRECOS_BOX.base[tam] || 0;
    }
  };

  const getMiniSalgadosPrice = (): number => {
    if (!miniSalgadoQtd) return 0;
    if (miniSalgadoQtd === "50") return 85;
    if (miniSalgadoQtd === "100") return 149.9;
    return 0;
  };

  const getMiniBoloPrice = (): number => {
    if (!miniBoloTipo) return 0;
    return PRECO_MINI_BOLO; 
  };

  const getTortaSalgadaPrice = (): number => {
    if (!tortaSalgadaSabor) return 0;
    return PRECOS_TORTA_SALGADA[tortaSalgadaSabor as keyof typeof PRECOS_TORTA_SALGADA] || 0;
  };

  const totalGeral = getTortaBasePrice() + 
                     getTortaMorangoPrice() + 
                     getEmpadaoBasePrice() + 
                     getEmpadaoAdicionaisPrice() + 
                     getBoxPrice() + 
                     getMiniSalgadosPrice() + 
                     getMiniBoloPrice() + 
                     getTortaSalgadaPrice();
                     


  // Drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelectionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = async (file: File) => {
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
    
    setIsOptimizing(true);
    setGenericError("");
    setOptimizationResult(null);
    setComprovante(null);

    try {
      const prepared = await prepareFileForUpload(file);
      setOptimizationResult(prepared);
      setComprovante(prepared.file);
    } catch (err) {
      console.error(err);
      setGenericError("Falha na otimização do arquivo. Tente selecionar uma imagem ou PDF com tamanho menor.");
    } finally {
      setIsOptimizing(false);
    }
  };

  // CHECK BUSINESS ACCEPTTIME (Operational hour check for sending orders)
  const isBusinessHoursToOrder = (): boolean => {
    return !isStoreCurrentlyClosed(blockedConfigs).isClosed;
  };

  const isSubmitBlocked = blockedConfigs?.blockEncomendaSubmit !== false;

  // Form submission sequence validation
  const validateBeforeCheckout = (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitBlocked) {
      setGenericError("O envio de novos pedidos está temporariamente bloqueado pela administração.");
      return;
    }

    if (!nome.trim() || !telefone || !dataRetirada || !horarioRetirada) {
      setGenericError("Os dados de contato (Nome, Telefone, Data e Horário) são de preenchimento obrigatório!");
      return;
    }

    if (isDateFullyBlocked(dataRetirada, blockedConfigs)) {
      setGenericError("A data selecionada não está disponível para encomendas. Por favor, escolha outra data.");
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
      return;
    }

    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs)) {
      setGenericError("O horário selecionado não está disponível para esta data (horário bloqueado). Por favor, escolha outro horário.");
      return;
    }

    const hasTortaOrdered = !!tortaTamanho;
    const hasEmpadaoOrdered = !!empadaoForma;
    const hasBoxOrdered = !!boxTamanho;
    const hasMiniSalgadosOrdered = !!miniSalgadoQtd;
    const hasMiniBoloOrdered = !!miniBoloTipo;
    const hasTortaSalgadaOrdered = !!tortaSalgadaSabor;

    if (!hasTortaOrdered && !hasEmpadaoOrdered && !hasBoxOrdered && !hasMiniSalgadosOrdered && !hasMiniBoloOrdered && !hasTortaSalgadaOrdered) {
      setGenericError("Por favor selecione pelo menos um produto do Karolícias para realizar a encomenda.");
      return;
    }

    // Empadão validation
    if (hasEmpadaoOrdered && !empadaoRecheio) {
      setGenericError("Por favor, selecione o sabor do recheio do seu Empadão (Frango Supremo, Carne de Sol ou Camarão Fresco).");
      return;
    }

    // Box validation
    if (hasBoxOrdered && !boxSabor) {
      setGenericError("Por favor, selecione o sabor da sua Sobremesa no Box.");
      return;
    }

    // Mini Salgados validation
    if (hasMiniSalgadosOrdered) {
      if (miniSalgadoSabores.length === 0) {
        setGenericError("Por favor, selecione pelo menos um sabor para os seus Mini Salgados.");
        return;
      }
      if (miniSalgadoQtd === "50" && miniSalgadoSabores.length > 2) {
        setGenericError("Para 50 Mini Salgados, você pode escolher no máximo 2 sabores.");
        return;
      }
      if (miniSalgadoQtd === "100" && miniSalgadoSabores.length > 4) {
        setGenericError("Para 100 Mini Salgados, você pode escolher no máximo 4 sabores.");
        return;
      }
    }

    // Torta internal validation checking
    if (hasTortaOrdered) {
      const isRedVelvetActive = tortaRecheioEspecial === "red_velvet";
      if (!isRedVelvetActive && !tortaMassa) {
        setGenericError("Prezado cliente, por favor informe a massa da sua torta (Branca ou Chocolate).");
        return;
      }
      if (!tortaRecheioEspecial && tortaRecheiosTradicionais.length === 0) {
        setGenericError("Escolha pelo menos uma opção de recheio (Tradicional ou Especial) para confeccionar sua torta.");
        return;
      }
      if (tortaRecheioEspecial && tortaRecheiosTradicionais.length > 0) {
        setGenericError("Não é possível combinar Recheio Tradicional com Recheio Especial na mesma torta. Escolha apenas um tipo.");
        return;
      }
      if (tortaRecheiosTradicionais.length > 2) {
        setGenericError("Selecione no máximo 2 opções de Recheio Tradicional.");
        return;
      }
      if (!tortaModelo) {
        setGenericError("É necessário escolher o modelo de decoração da sua torta (Opções de 1 a 6).");
        return;
      }
      if (hasMorangoAdicional && blockedConfigs?.adicionaisTorta?.includes("morangos_extras")) {
        setGenericError("O adicional de Morangos Extras foi bloqueado pela administração. Desmarque-o para continuar.");
        return;
      }
      if (hasMorangoAdicional && !morangoTamanho) {
        setMorangoTamanho(tortaTamanho);
      }
    }

    // Mini Bolo validation
    if (hasMiniBoloOrdered) {
      if (!miniBoloMassa) {
        setMiniBoloMassa("branca");
      }
      if (miniBoloSabores.length === 0) {
        setGenericError("Por favor, selecione pelo menos um recheio para o seu Mini Bolo.");
        return;
      }
    }

    // Torta Salgada validation

    // Torta Doce validation

    // Comprovante validation trigger
    if (!comprovante) {
      setShowComprovanteAlertModal(true);
      return;
    }

    // Time validation checking
    const storeClosedCheck = isStoreCurrentlyClosed(blockedConfigs);
    if (storeClosedCheck.isClosed) {
      setGenericError(storeClosedCheck.reason || "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário.");
      return;
    }
    if (!isBusinessHoursToOrder()) {
      setShowHorarioModal(true);
      return;
    }

    // Geração de sumário e modal de confirmação do pedido
    setShowConfirmModal(true);
  };

  // Final API push webhook calls
  const handleFinalSubmit = async () => {
    if (isSubmitBlocked) {
      setShowConfirmModal(false);
      setGenericError("O envio de novos pedidos está temporariamente bloqueado pela administração.");
      return;
    }
    // Re-validate blocks in case they changed while modal was open
    const storeStatusCheck = isStoreCurrentlyClosed(blockedConfigs);
    if (storeStatusCheck.isClosed) {
      setShowConfirmModal(false);
      setGenericError(storeStatusCheck.reason || "A loja está fechada para novas encomendas após as 19:30.");
      return;
    }
    if (isDateFullyBlocked(dataRetirada, blockedConfigs)) {
      setShowConfirmModal(false);
      setGenericError("A data selecionada acabou de ser bloqueada para novas encomendas. Por favor, escolha outra data.");
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
      return;
    }
    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs)) {
      setShowConfirmModal(false);
      setGenericError("O horário selecionado foi bloqueado para esta data. Por favor, escolha outro horário.");
      return;
    }
    if (tortaTamanho && hasMorangoAdicional && blockedConfigs?.adicionaisTorta?.includes("morangos_extras")) {
      setShowConfirmModal(false);
      setGenericError("O adicional de Morangos Extras acabou de ser bloqueado pela administração.");
      return;
    }

    setLoading(true);
    const pinString = await supabaseService.generateUniqueProtocol();
    setProtocolo(pinString);

    // Helper function for Base64 conversion
    const fileToBase64 = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
      });
    };

    let comprovanteBase64: string | null = null;
    if (comprovante) {
      try {
        comprovanteBase64 = await fileToBase64(comprovante);
      } catch (err) {
        console.error("Erro ao converter comprovante em Base64", err);
      }
    }

    const payload = {
      protocolo: pinString,
      nome: nome.trim(),
      telefone: "55" + telefone.replace(/\D/g, ""),
      dataRetirada: dataRetirada,
      horarioRetirada: horarioRetirada,
      total: totalGeral,
      entrada: (totalGeral * 0.5).toFixed(2),
      torta: tortaTamanho ? {
        tamanho: tortaTamanho,
        modelo: tortaModelo,
        massa: tortaRecheioEspecial === "red_velvet" ? "exclusiva_red_velvet" : tortaMassa,
        recheiosTradicionais: tortaRecheiosTradicionais,
        recheioEspecial: tortaRecheioEspecial || "nenhum",
        adicionalMorango: hasMorangoAdicional ? morangoTamanho : "nenhum"
      } : null,
      empadao: empadaoForma ? {
        forma: empadaoForma,
        recheio: empadaoRecheio,
        adicionais: empadaoAdicionais
      } : null,
      box: boxTamanho ? {
        tamanho: boxTamanho,
        sabor: boxSabor
      } : null,
      miniBolo: miniBoloTipo ? {
        tipo: miniBoloTipo,
        massa: miniBoloMassa,
        sabores: miniBoloSabores,
        price: getMiniBoloPrice()
      } : null,
      tortaSalgada: tortaSalgadaSabor ? {
        tamanho: "Único",
        sabor: tortaSalgadaSabor,
        price: getTortaSalgadaPrice()
      } : null,
      tortaDoce: null,
      miniSalgados: miniSalgadoQtd ? {
        quantidade: miniSalgadoQtd,
        sabores: miniSalgadoSabores
      } : null,
      timestamp: new Date().toISOString(),
      origem: "Portal do Cliente (Encomendas React)",
      comprovante: comprovanteBase64
    };

    try {
      let receipt_url: string | null = null;
      if (comprovante && supabaseService && supabaseService.isConfigured()) {
        const url = await supabaseService.uploadComprovante(comprovante, pinString);
        if (url) {
          receipt_url = url;
        }
      }

      const orderData = {
        protocol: pinString,
        createdAt: new Date().toISOString(),
        clientName: nome.trim(),
        clientPhone: telefone,
        status: "Pendente",
        pickupDate: dataRetirada,
        pickupTime: horarioRetirada,
        totalValue: totalGeral,
        entranceFee: totalGeral * 0.5,
        hasTorta: !!tortaTamanho,
        tortaTamanho: tortaTamanho || null,
        tortaMassa: tortaMassa || null,
        tortaRecheiosTradicionais: tortaRecheiosTradicionais || [],
        tortaRecheioEspecial: tortaRecheioEspecial || null,
        tortaModelo: tortaModelo || null,
        hasMorangoAdicional: hasMorangoAdicional,
        morangoTamanho: morangoTamanho || null,
        hasEmpadao: !!empadaoForma,
        empadaoForma: empadaoForma || null,
        empadaoRecheio: empadaoRecheio || null,
        empadaoAdicionais: empadaoAdicionais || [],
        hasBox: !!boxTamanho,
        boxTam: boxTamanho || null,
        boxSabor: boxSabor || null,
        
        hasMiniBolo: !!miniBoloTipo,
        miniBoloTipo: miniBoloTipo || null,
        miniBoloMassa: miniBoloMassa || null,
        miniBoloSabores: miniBoloSabores || [],
        hasTortaSalgada: !!tortaSalgadaSabor,
        tortaSalgadaTamanho: tortaSalgadaSabor ? "Único" : null,
        tortaSalgadaSabor: tortaSalgadaSabor || null,

        hasTortaDoce: false,
        tortaDoceModelo: null,
        tortaDoceTamanho: null,
        tortaDoceMassa: null,
        tortaDoceRecheio: null,
        tortaDoceRecheiosTradicionais: [],
        tortaDoceRecheioEspecial: null,

        hasMiniSalgados: !!miniSalgadoQtd,
        miniSalgadoQtd: miniSalgadoQtd || null,
        miniSalgadoSabores: miniSalgadoSabores || [],
        receipt_url: receipt_url || comprovanteBase64,
        receipt_base64: receipt_url || comprovanteBase64,
        comprovante_base64: receipt_url || comprovanteBase64,
        comprovante: receipt_url || comprovanteBase64,
        // Novos metadados de compressão
        original_file_name: comprovante ? comprovante.name : null,
        stored_file_name: receipt_url ? receipt_url.split('/').pop() : null,
        original_size: optimizationResult ? optimizationResult.originalSize : null,
        compressed_size: optimizationResult ? optimizationResult.finalSize : null,
        compression_percentage: optimizationResult ? optimizationResult.reductionPercentage : null,
        mime_type: comprovante ? comprovante.type : null,
        bucket_name: "comprovantes",
        storage_path: receipt_url || null
      };

      if (comprovante && !receipt_url && !comprovanteBase64) {
        throw new Error("Não foi possível anexar nem enviar o comprovante. Selecione o arquivo novamente e tente enviar.");
      }

      if (supabaseService && supabaseService.isConfigured()) {
        const savedOrder = await supabaseService.createOrder(orderData);
        if (savedOrder && (savedOrder.protocol || savedOrder.protocolo)) {
          setProtocolo(savedOrder.protocol || savedOrder.protocolo);
        }
      } else {
        throw new Error("Serviço de banco de dados indisponível no momento. Tente novamente em instantes.");
      }

      setLoading(false);
      setShowConfirmModal(false);
      setShowSuccessModal(true);

      // Limpeza completa e definitiva de todas as seleções do pedido
      resetEntireOrderForm();
    } catch (err: any) {
      console.error(err);
      setLoading(false);
      setShowConfirmModal(false);
      setGenericError(`Falha ao enviar o pedido para o banco de dados. Motivo: ${err.message}`);
    }
  };

  // Limpa todos os estados, seleções, comprovante e rascunho para permitir novo pedido limpo
  const resetEntireOrderForm = () => {
    isResettingRef.current = true;
    setNome("");
    setTelefone("");
    setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
    setHorarioRetirada("");
    setTortaTamanho("");
    setTortaModelo("");
    setTortaMassa("");
    setTortaRecheioEspecial("");
    setTortaRecheiosTradicionais([]);
    setHasMorangoAdicional(false);
    setMorangoTamanho("");
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
    setBoxTamanho("");
    setBoxSabor("");
    setMiniSalgadoQtd("");
    setMiniSalgadoSabores([]);
    setMiniBoloTipo("");
    setMiniBoloMassa("");
    setMiniBoloSabores([]);
    setTortaSalgadaTamanho("");
    setTortaSalgadaSabor("");
    setComprovante(null);
    setOptimizationResult(null);
    setPixCopied(false);
    setRecheioPopupMessage("");
    setGenericError("");

    const fileInput = document.getElementById("hidden-file-input") as HTMLInputElement;
    if (fileInput) fileInput.value = "";

    try {
      localStorage.removeItem("karolicias_draft_order_v2");
    } catch {}

    setTimeout(() => {
      isResettingRef.current = false;
    }, 400);
  };

  const clearTorta = () => {
    setTortaTamanho("");
    setTortaModelo("");
    setTortaMassa("");
    setTortaRecheiosTradicionais([]);
    setTortaRecheioEspecial("");
    setHasMorangoAdicional(false);
    setMorangoTamanho("");
  };

  const clearEmpadao = () => {
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
  };

  const clearBox = () => {
    setBoxTamanho("");
    setBoxSabor("");
  };

  const clearMiniSalgados = () => {
    setMiniSalgadoQtd("");
    setMiniSalgadoSabores([]);
  };

  const clearMiniBolo = () => {
    setMiniBoloTipo("");
    setMiniBoloMassa("");
    setMiniBoloSabores([]);
  };

  const clearTortaSalgada = () => {
    setTortaSalgadaTamanho("");
    setTortaSalgadaSabor("");
  };

  const { isClosed: isStoreEffectivelyClosed, reason: storeClosedReason } = isStoreCurrentlyClosed(blockedConfigs);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {isStoreEffectivelyClosed && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 text-center space-y-3">
          <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-rose-600" />
          </div>
          <h2 className="text-xl font-black text-rose-950">Sistema Fechado para Novas Encomendas</h2>
          <p className="text-sm font-semibold text-rose-800 max-w-md mx-auto leading-relaxed">
            {storeClosedReason || "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário. Retornaremos às 08h."}
          </p>
          <div className="pt-2">
            <button
              onClick={() => onBackToMenu()}
              className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-sm transition-colors cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      )}

      {!isStoreEffectivelyClosed && (
        <>
          {/* Page Title & Go Back */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => onBackToMenu()}
              className="text-xs font-bold text-gray-600 hover flex items-center space-x-1.5 hover:bg-pink-100 px-3 py-1.5 rounded-xl transition duration-150 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar ao Menu</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Deseja realmente limpar todos os campos e seleções deste formulário?")) {
                    resetEntireOrderForm();
                  }
                }}
                className="text-xs font-bold text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1 shadow-3xs"
                title="Limpar todos os campos e seleções para começar um novo pedido"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Formulário</span>
              </button>
              <span className="text-[10px] bg-[#1a3d28] border border-[#c8993a]/60 text-[#e5c678] px-2.5 py-0.5 rounded font-black uppercase flex items-center gap-1">
                <img src="/assets/natal-theme/web/02-estrela.webp" alt="" referrerPolicy="no-referrer" className="w-3 h-3 object-contain" />
                Torta & Salgado
              </span>
            </div>
          </div>

      {/* Hero header instructions */}
      <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-3xs space-y-3 relative overflow-hidden card-brand">
        <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
        <h4 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-1.5 pt-1">
          <Info className="w-4.5 h-4.5 text-[#c8993a] shrink-0" />
          Como Encomendar Seus Doces
        </h4>
        <ul className="text-[11px] text-gray-600 font-bold space-y-2 pl-1 list-none">
          <li className="flex items-start gap-1.5 leading-relaxed">
            <span className="text-pink-500">✓</span>
            <span>Retirada EXCLUSIVA na Cohama (atrás do Mateus Cohama). Não entregamos tortas inteiras!</span>
          </li>
          <li className="flex items-start gap-1.5 leading-relaxed">
            <span className="text-pink-500">✓</span>
            <span>Exigido sinal de 50% via PIX para iniciar preparos. Forneça o anexo no final do formulário.</span>
          </li>
          <li className="flex items-start gap-1.5 leading-relaxed">
            <span className="text-pink-500">✓</span>
            <span>Antecedência de 24h para tradicionais e 48h para recheio especial Red Velvet ou Ninho c/ Frutas.</span>
          </li>
          <li className="flex items-start gap-1.5 leading-relaxed text-gray-700">
            <span className="text-pink-500">✓</span>
            <span>De segunda a sexta recebemos as encomendas para o dia seguinte de 10h às 18h, no sábado para realizar a encomenda para o domingo, recebemos de 10h às 12h.</span>
          </li>
          <li className="flex items-start gap-2 leading-relaxed text-amber-800 bg-amber-50/80 p-2.5 rounded-xl border border-amber-200">
            <span className="text-amber-600 shrink-0">⚠️</span>
            <span>Atentem-se aos horários. Para atender sua encomenda com todo primor, conseguimos recebê-la para o dia seguinte até as 18h.</span>
          </li>
        </ul>

        {/* Política de Agendamento, Cancelamentos e Alterações */}
        <div className="pt-2 border-t border-pink-100">
          <details className="group rounded-2xl bg-pink-50/50 border border-pink-100 p-3 text-xs">
            <summary className="font-extrabold text-pink-800 cursor-pointer list-none flex items-center justify-between select-none">
              <span className="flex items-center gap-1.5">
                <span>⚠️</span>
                <span>Política de Agendamento, Cancelamentos e Alterações</span>
              </span>
              <span className="text-pink-500 text-[10px] group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div className="mt-3 space-y-2 text-[11px] text-gray-600 leading-relaxed font-medium">
              <p className="font-bold text-gray-800">
                Para que tudo saia perfeito, gostaria de reforçar nossa política de agendamento:
              </p>
              <p>
                Como começamos a preparar tudo com antecedência, o valor de 50% da entrada não é reembolsável.
              </p>
              <p>
                Se surgir algum imprevisto, você pode remarcar seu pedido sem problemas, desde que nos avise com pelo menos 48 horas de antecedência, mas no caso de desistência não há reembolso.
              </p>
              <p className="font-semibold text-pink-700">
                Fazemos somente uma alteração na comanda dentro do prazo de até 24h de antecedência.
              </p>
              <p className="font-bold text-pink-600 pt-1">
                Mal podemos esperar para preparar seu pedido com todo carinho! 💖
              </p>
            </div>
          </details>
        </div>
      </div>

      <form onSubmit={validateBeforeCheckout} className="space-y-6">
        
        {/* SEÇÃO 1: DADOS CADASTRO DE CONTATO */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <h3 className="font-extrabold text-gray-800 text-sm border-b border-pink-100 pb-3 mb-4 flex items-center gap-1.5">
            <User className="w-4.5 h-4.5 text-pink-500" />
            1. Seus Dados de Retirada
          </h3>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1.5">Seu Nome Completo *</label>
                <input 
                   type="text" 
                   required
                   value={nome}
                   onChange={(e) => setNome(e.target.value)}
                   placeholder="Nome do responsável"
                   className="block w-full px-3.5 py-2.5 bg-pink-50/60 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="block mb-1.5">WhatsApp para confirmação *</label>
                <input 
                   type="tel" 
                   required
                   value={telefone}
                   onChange={handleTelefoneChange}
                   placeholder="(98) 98100-6698"
                   className="block w-full px-3.5 py-2.5 bg-pink-50/60 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block mb-1.5">Data de Retirada *</label>
                <input 
                   type="date" 
                   required
                   min={getNextAvailableRetrievalDate(blockedConfigs)}
                   value={dataRetirada}
                   onChange={validateDateRetrieval}
                   className="block w-full px-3.5 py-2 bg-pink-50/60 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="block mb-1.5">Horário da Retirada *</label>
                <select
                  required
                  value={horarioRetirada}
                  onChange={(e) => setHorarioRetirada(e.target.value)}
                  className="block w-full px-3.5 py-2 bg-pink-50/60 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none h-[34px]"
                >
                  {horariosDisponiveis.length === 0 ? (
                    <option value="">Nenhum horário disponível</option>
                  ) : (
                    horariosDisponiveis.map((h) => <option key={h} value={h}>{h}</option>)
                  )}
                </select>
              </div>
            </div>
            {horariosDisponiveis.length === 0 && dataRetirada && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] font-bold flex items-center gap-2 mt-2">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Todos os horários de retirada para esta data estão bloqueados pela administração. Por favor, selecione outra data disponível.</span>
              </div>
            )}
          </div>
        </div>

        {/* SEÇÃO 2: PORTAL TORTA INTEIRA */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Cake className="w-4.5 h-4.5 text-pink-500" />
              2. Torta Inteira
            </h3>
            {tortaTamanho && (
              <button 
                type="button" 
                onClick={clearTorta}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Selecione o tamanho desejado da torta:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "P", label: "Tamanho P", sub: "Aprox 1.5kg (15cm) - Até 10 pessoas - R$ 130" },
                  { id: "M", label: "Tamanho M", sub: "Aprox 2.2kg (20cm) - Até 18 pessoas - R$ 220" },
                  { id: "G", label: "Tamanho G", sub: "Aprox 3.8kg (25cm) - Até 35 pessoas - R$ 280" }
                ].map((t) => {
                  const isBlocked = blockedConfigs?.sizes?.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        setTortaTamanho(t.id);
                        if (hasMorangoAdicional) {
                          setMorangoTamanho(t.id);
                        }
                      }}
                      className={`p-3 border rounded-xl flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
                        tortaTamanho === t.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                      }`}
                    >
                      <span className={`block font-black text-[12px] leading-tight ${tortaTamanho === t.id ? "" : "text-neutral-800"}`}>{t.label} {isBlocked ? " (Esgotado)" : ""}</span>
                      <span className={`text-[9px] font-normal block mt-1 leading-tight ${tortaTamanho === t.id ? "text-pink-600" : "text-gray-500"}`}>{t.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {tortaTamanho && (
              <>
                {/* MODELOS FRAMEWORK */}
                <div className="space-y-3 pt-2">
                  <label className="block mb-1.5 flex items-center gap-1 text-gray-700">
                    <Sparkles className="w-4 h-4 text-pink-500" />
                    <span>Escolha um Modelo de Confeite (1 a 6):</span>
                  </label>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Models selection numbers */}
                    <div className="space-y-2">
                      <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Clique no número escolhido:</p>
                      <div className="flex flex-wrap gap-2">
                        {["1", "2", "3", "4", "5", "6"].map((num) => {
                          const isBlocked = blockedConfigs?.models?.includes(num);
                          return (
                            <button
                              key={num}
                              type="button"
                              disabled={isBlocked}
                              onClick={() => setTortaModelo(num)}
                              className={`w-9 h-9 rounded-xl border-2 font-black transition-all duration-150 flex items-center justify-center cursor-pointer ${
                                tortaModelo === num 
                                  ? "bg-pink-100 border-pink-500 text-pink-700 shadow-sm" 
                                  : isBlocked
                                  ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                                  : "bg-pink-50 border-pink-200 text-gray-600 hover:border-pink-300:border-pink-700"
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* REFERENCE PHOTO SECTION - STANDARDIZED CLICKABLE THUMBNAIL */}
                    <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-pink-50/50 border border-pink-100">
                      <ProductImageThumbnail
                        src="https://i.ibb.co/KpLbyJML/modelo-de-torta.png"
                        alt="Catálogo Geral Karolícias"
                        caption="Catálogo de Modelos de Confeite (1 a 6)"
                        subcaption="Toque para ampliar e escolher o número do modelo desejado"
                        fit="contain"
                        aspectClass="aspect-[4/3]"
                        sizeClass="w-[104px] sm:w-[124px] md:w-[136px]"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <span className="block text-[11px] font-black text-pink-800">
                          Catálogo Geral (Modelos 1 a 6)
                        </span>
                        <p className="text-[10px] font-medium text-gray-500 leading-snug">
                          Toque na miniatura ao lado para ampliar o catálogo de confeites e escolher o seu número.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MASSA CHOICE - AMANTEIGADA OU CHOCOLATE */}
                {tortaRecheioEspecial !== "red_velvet" ? (
                  <div className="space-y-2 pt-2">
                    <label className="block font-bold mb-2 text-pink-700">Tipo de Massa de Base (Obrigatório):</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "branca", label: "Branca Amanteigada" },
                        { id: "chocolate", label: "Chocolate" }
                      ].map((m) => {
                        const isBlocked = blockedConfigs?.massas?.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={isBlocked}
                            onClick={() => setTortaMassa(m.id)}
                            className={`px-3 py-2 border rounded-xl font-bold flex-1 cursor-pointer transition-all duration-150 text-center ${
                              tortaMassa === m.id 
                                ? "bg-pink-50 border-pink-500 text-pink-700" 
                                : isBlocked
                                ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                                : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/20"
                            }`}
                          >
                            {m.label} {isBlocked ? " (Sem Estoque)" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-[11px] font-bold leading-relaxed flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />
                    <span><strong className="text-pink-700 underline decoration-pink-300">Massa Exclusiva Velvet:</strong> Tortas Red Velvet possuem massa lover velvet amanteigada própria. A escolha da massa foi configurada automaticamente para seu conforto!</span>
                  </div>
                )}

                {/* RECHEIOS CATEGORY - TRADITIONAL vs SPECIALS */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-b border-pink-100 pb-1 mb-2 gap-2">
                    <label className="block">Recheio Tradicional (Selecione até 2 sabores):</label>
                    {tortaRecheiosTradicionais.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTortaRecheiosTradicionais([])}
                        className="text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 cursor-pointer shrink-0"
                      >
                        Desmarcar ({tortaRecheiosTradicionais.length}/2)
                      </button>
                    )}
                  </div>

                  {tortaRecheioEspecial && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-bold flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Recheios tradicionais bloqueados enquanto um Recheio Especial estiver selecionado.
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    {[
                      "Brigadeiro", "Beijinho (coco)", "Brigadeiro branco", 
                      "Leite ninho", "Doce de leite", "Cupuaçu", 
                      "Ameixa", "Baba de moça", "Castanha de caju", "100% cacau"
                    ].map((item) => {
                      const isChecked = tortaRecheiosTradicionais.includes(item);
                      const isAdminBlocked = blockedConfigs?.recheiosTradicionais?.includes(item);
                      const isLockedBySpecial = !!tortaRecheioEspecial;
                      const isLockedByLimit = !isChecked && tortaRecheiosTradicionais.length >= 2;
                      const isVisuallyLocked = isAdminBlocked || isLockedBySpecial || isLockedByLimit;

                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleTraditionalRecheioToggle(item)}
                          className={`p-2 border rounded-lg flex items-center justify-between gap-2 text-left transition duration-150 ${
                            isChecked
                              ? "bg-pink-50 border-pink-400 text-pink-700 font-black cursor-pointer"
                              : isVisuallyLocked
                              ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-65"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              tabIndex={-1}
                              className="accent-pink-600 pointer-events-none shrink-0"
                            />
                            <span className="truncate">{item} {isAdminBlocked ? " (Off)" : ""}</span>
                          </span>
                          {isLockedBySpecial && !isAdminBlocked && (
                            <Lock className="w-3 h-3 text-gray-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-b border-pink-100 pb-1 mb-2 gap-2">
                    <label className="block">Recheios Especiais Premium (Selecione apenas 1):</label>
                    {tortaRecheioEspecial && (
                      <button
                        type="button"
                        onClick={() => setTortaRecheioEspecial("")}
                        className="text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 cursor-pointer shrink-0"
                      >
                        Desmarcar Especial
                      </button>
                    )}
                  </div>

                  {tortaRecheiosTradicionais.length > 0 && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-bold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Recheios especiais bloqueados porque há recheio tradicional selecionado.</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    {/* RED VELVET */}
                    {(() => {
                      const isSelected = tortaRecheioEspecial === "red_velvet";
                      const isAdminBlocked = blockedConfigs?.recheiosEspeciais?.includes("red_velvet");
                      const isLockedByTraditional = tortaRecheiosTradicionais.length > 0;
                      const isLockedByOtherSpecial = !!tortaRecheioEspecial && !isSelected;
                      const isLocked = isAdminBlocked || isLockedByTraditional || isLockedByOtherSpecial;
                      return (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSpecialRecheioClick("red_velvet")}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSpecialRecheioClick("red_velvet");
                            }
                          }}
                          className={`p-3 border rounded-xl flex items-start gap-2.5 transition duration-150 ${
                            isSelected
                              ? "bg-amber-50/50 border-pink-400 text-neutral-850 font-black cursor-pointer"
                              : isLocked
                              ? "bg-gray-50 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed select-none"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="especialTorta"
                            readOnly
                            tabIndex={-1}
                            checked={isSelected}
                            className="accent-pink-600 mt-1 pointer-events-none"
                          />
                          <div className="flex-1 space-y-0.5 text-xs font-bold leading-relaxed">
                            <div className="flex items-center justify-between gap-2">
                              <span className={isLocked ? "text-gray-500" : "text-neutral-800"}>
                                Red Velvet {isAdminBlocked ? " (Indisponível)" : ""}
                              </span>
                              {isLocked && !isAdminBlocked && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-gray-200/80 text-gray-600 px-2 py-0.5 rounded-md">
                                  <Lock className="w-2.5 h-2.5" /> Bloqueado
                                </span>
                              )}
                            </div>
                            <p className="font-normal text-[10px] text-gray-500">Cesta aveludada de massa vermelha com recheio duplo oficial de cream cheese.</p>
                            <p className="text-[9px] text-amber-600 font-extrabold uppercase tracking-tight">⏰ Exige 48h de antecedência mínima!</p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* NINHO C/ FRUTAS VERMELHAS */}
                    {(() => {
                      const isSelected = tortaRecheioEspecial === "ninho_frutas_vermelhas";
                      const isAdminBlocked = blockedConfigs?.recheiosEspeciais?.includes("ninho_frutas_vermelhas");
                      const isLockedByTraditional = tortaRecheiosTradicionais.length > 0;
                      const isLockedByOtherSpecial = !!tortaRecheioEspecial && !isSelected;
                      const isLocked = isAdminBlocked || isLockedByTraditional || isLockedByOtherSpecial;
                      return (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSpecialRecheioClick("ninho_frutas_vermelhas")}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSpecialRecheioClick("ninho_frutas_vermelhas");
                            }
                          }}
                          className={`p-3 border rounded-xl flex items-start gap-2.5 transition duration-150 ${
                            isSelected
                              ? "bg-amber-50/50 border-pink-400 text-neutral-850 font-black cursor-pointer"
                              : isLocked
                              ? "bg-gray-50 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed select-none"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="especialTorta"
                            readOnly
                            tabIndex={-1}
                            checked={isSelected}
                            className="accent-pink-600 mt-1 pointer-events-none"
                          />
                          <div className="flex-1 space-y-0.5 text-xs font-bold leading-relaxed">
                            <div className="flex items-center justify-between gap-2">
                              <span className={isLocked ? "text-gray-500" : "text-neutral-800"}>
                                Ninho com Geleia de Frutas Vermelhas {isAdminBlocked ? " (Indisponível)" : ""}
                              </span>
                              {isLocked && !isAdminBlocked && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-gray-200/80 text-gray-600 px-2 py-0.5 rounded-md">
                                  <Lock className="w-2.5 h-2.5" /> Bloqueado
                                </span>
                              )}
                            </div>
                            <p className="font-normal text-[10px] text-gray-500">Recheio aveludado de ninho com a geleia vermelha e acida de frutas da casa.</p>
                            <p className="text-[9px] text-amber-600 font-extrabold uppercase tracking-tight">⏰ Exige 48h de antecedência mínima!</p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* NINHO C/ MORANGOS */}
                    {(() => {
                      const isSelected = tortaRecheioEspecial === "ninho_morango";
                      const isAdminBlocked = blockedConfigs?.recheiosEspeciais?.includes("ninho_morango");
                      const isLockedByTraditional = tortaRecheiosTradicionais.length > 0;
                      const isLockedByOtherSpecial = !!tortaRecheioEspecial && !isSelected;
                      const isLocked = isAdminBlocked || isLockedByTraditional || isLockedByOtherSpecial;
                      return (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSpecialRecheioClick("ninho_morango")}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSpecialRecheioClick("ninho_morango");
                            }
                          }}
                          className={`p-3 border rounded-xl flex items-start gap-2.5 transition duration-150 ${
                            isSelected
                              ? "bg-pink-50/20 border-pink-400 text-neutral-850 font-black cursor-pointer"
                              : isLocked
                              ? "bg-gray-50 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed select-none"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="especialTorta"
                            readOnly
                            tabIndex={-1}
                            checked={isSelected}
                            className="accent-pink-600 mt-1 pointer-events-none"
                          />
                          <div className="flex-1 space-y-0.5 text-xs font-bold leading-relaxed">
                            <div className="flex items-center justify-between gap-2">
                              <span className={isLocked ? "text-gray-500" : "text-neutral-800"}>
                                Ninho com Morangos Frescos {isAdminBlocked ? " (Indisponível)" : ""}
                              </span>
                              {isLocked && !isAdminBlocked && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-gray-200/80 text-gray-600 px-2 py-0.5 rounded-md">
                                  <Lock className="w-2.5 h-2.5" /> Bloqueado
                                </span>
                              )}
                            </div>
                            <p className="font-normal text-[10px] text-gray-500">O duplo recheio de ninho com fatias frescas do morango natural.</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* ADICIONAL DE MORANGO */}
                {(() => {
                  const isMorangoBlocked = !!blockedConfigs?.adicionaisTorta?.includes("morangos_extras");
                  return (
                    <div className="space-y-3 pt-2">
                      <label className="block border-b border-pink-100 pb-1 mb-2">Adicionais Extras:</label>
                      
                      <div className={`p-3 border rounded-xl transition duration-150 space-y-3 ${
                        isMorangoBlocked
                          ? "bg-gray-50 border-gray-200 text-gray-400 opacity-70 cursor-not-allowed"
                          : hasMorangoAdicional
                          ? "bg-amber-50/20 border-pink-300"
                          : "bg-white border-pink-200"
                      }`}>
                        <label className={`flex items-center justify-between gap-2 font-bold select-none ${
                          isMorangoBlocked ? "cursor-not-allowed text-gray-500" : "cursor-pointer text-neutral-800"
                        }`}>
                          <span className="flex items-center gap-2">
                            <input 
                              type="checkbox"
                              disabled={isMorangoBlocked}
                              checked={!isMorangoBlocked && hasMorangoAdicional}
                              onChange={(e) => {
                                if (isMorangoBlocked) return;
                                setHasMorangoAdicional(e.target.checked);
                                if (!e.target.checked) setMorangoTamanho("");
                                else if (tortaTamanho) setMorangoTamanho(tortaTamanho);
                              }}
                              className="accent-pink-600 disabled:opacity-50"
                            />
                            <span>Adicionar Morangos Extras? {isMorangoBlocked ? "(Indisponível)" : ""}</span>
                          </span>
                          {isMorangoBlocked && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md shrink-0">
                              <Lock className="w-2.5 h-2.5" /> Bloqueado
                            </span>
                          )}
                        </label>

                        {!isMorangoBlocked && hasMorangoAdicional && (
                          <div className="flex gap-2">
                            {["P", "M", "G"].filter(tam => !tortaTamanho || tam === tortaTamanho).map((tam) => (
                              <button
                                key={tam}
                                type="button"
                                onClick={() => setMorangoTamanho(tam)}
                                className={`p-2 border rounded-lg flex-1 text-center font-bold tracking-tight cursor-pointer transition-colors ${
                                  morangoTamanho === tam 
                                    ? "bg-pink-100 border-pink-500 text-pink-700" 
                                    : "bg-white border-gray-250 text-gray-600 hover:bg-pink-50/20"
                                }`}
                              >
                                Tamanho {tam} (+R$ {PRECOS_MORANGOS[tam as keyof typeof PRECOS_MORANGOS]},00)
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

          </div>
        </div>

        {/* SEÇÃO 3: EMPADÕES PORTAL */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <ShoppingBag className="w-4.5 h-4.5 text-pink-500" />
              3. Empadão
            </h3>
            {empadaoForma && (
              <button 
                type="button" 
                onClick={clearEmpadao}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="mb-4 flex items-center gap-3.5 p-2.5 rounded-2xl bg-pink-50/40 border border-pink-100">
            <ProductImageThumbnail
              src="https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg"
              alt="Empadão de Frango"
              caption="Empadão Artesanal Karolícias"
              subcaption="Formatos Retangular (4 pessoas) e Redondo Festas (10 pessoas)"
              aspectClass="aspect-[4/3]"
              sizeClass="w-[96px] sm:w-[116px] md:w-[128px]"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-xs font-black text-gray-800">Empadão Artesanal</span>
              <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                Massa amanteigada artesanal com recheio cremoso. Toque na miniatura para ampliar.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Formato do Empadão:</label>
              <div className="flex gap-3">
                {[
                  { id: "retangular", label: "Retangular (4 pessoas)", sub: "A partir de R$ 90" },
                  { id: "redonda", label: "Redondo Festas (10 pessoas)", sub: "A partir de R$ 150" }
                ].map((f) => {
                  const isBlocked = blockedConfigs?.empadaoFormas?.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        setEmpadaoForma(f.id);
                        // Limpar recheio para validar alteração de preço
                        setEmpadaoRecheio("");
                      }}
                      className={`p-3 border rounded-xl flex-1 text-center cursor-pointer transition-all duration-150 ${
                        empadaoForma === f.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                      }`}
                    >
                      <span className="block font-black text-neutral-800">{f.label} {isBlocked ? " (Esgotado)" : ""}</span>
                      <span className="text-[10px] text-pink-600 block mt-0.5">{f.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {empadaoForma && (
              <>
                <div className="space-y-2 pt-1">
                  <label className="block">Selecione o Sabor do Recheio:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: "frango", label: "Frango Supremo", ret: 90, red: 150 },
                      { id: "carne_sol", label: "Carne de Sol", ret: 120, red: 180 },
                      { id: "camarao", label: "Camarão Fresco", ret: 140, red: 180 }
                    ].map((s) => {
                      const precoExato = empadaoForma === "retangular" ? s.ret : s.red;
                      const isBlocked = blockedConfigs?.empadaoRecheios?.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => setEmpadaoRecheio(s.id)}
                          className={`p-2.5 border rounded-xl text-center cursor-pointer transition-all duration-150 ${
                            empadaoRecheio === s.id 
                              ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                              : isBlocked
                              ? "bg-gray-155 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                              : "bg-white border-gray-250 text-gray-600"
                          }`}
                        >
                          <span className="block text-neutral-800 font-extrabold">{s.label} {isBlocked ? " (Off)" : ""}</span>
                          <span className="text-[10px] text-pink-600 font-black block mt-0.5">R$ {precoExato},00</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="block">Adicionais Extras (+R$ {empadaoForma === "retangular" ? "5" : "15"},00 cada):</label>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    {["Requeijão Cremoso", "Geleia de Pimenta", "Cream Cheese", "Azeitonas"].map((ad) => {
                      const isChecked = empadaoAdicionais.includes(ad);
                      const isBlocked = blockedConfigs?.empadaoAdicionais?.includes(ad);
                      return (
                        <label 
                          key={ad}
                          className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all duration-150 ${
                            isChecked ? "bg-amber-50/40 border-amber-300 text-neutral-800 font-black" : isBlocked ? "bg-white border-pink-200 text-pink-800/50 cursor-not-allowed opacity-70" : "bg-white border-pink-200 text-gray-600"
                          }`}
                        >
                          <span className="truncate pr-1">{ad} {isBlocked ? " (Off)" : ""}</span>
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            disabled={isBlocked}
                            onChange={(e) => handleEmpadaoAdicionaisToggle(ad, e.target.checked)}
                            className="accent-amber-500"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

          </div>
        </div>

        {/* SEÇÃO 4: SOBREMESA NO BOX */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Gift className="w-4.5 h-4.5 text-pink-500" />
              4. Sobremesa no Box
            </h3>
            {boxTamanho && (
              <button 
                type="button" 
                onClick={clearBox}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="mb-4 flex items-center gap-3.5 p-2.5 rounded-2xl bg-pink-50/40 border border-pink-100">
            <ProductImageThumbnail
              src="https://i.ibb.co/zhNTfyf2/sobremesa-no-box-tamanhos.jpg"
              alt="Tamanhos Sobremesa no Box"
              caption="Tamanhos Sobremesa no Box"
              subcaption="Pequeno (950ml), Médio (1,45L) e Grande (2,2L)"
              fit="contain"
              aspectClass="aspect-[4/3]"
              sizeClass="w-[104px] sm:w-[124px] md:w-[136px]"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-xs font-black text-gray-800">Guia Visual de Tamanhos</span>
              <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                Toque na imagem para ampliar e comparar os tamanhos Pequeno, Médio e Grande no Box.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Selecione o tamanho do Box:</label>
              <div className="flex gap-2">
                {[
                  { id: "P", label: "Pequeno", sub: "950ml (até 3 pessoas)" },
                  { id: "M", label: "Médio", sub: "1,45L (até 8 pessoas)" },
                  { id: "G", label: "Grande", sub: "2,2L (até 15 pessoas)" }
                ].map((b) => {
                  const isBlocked = blockedConfigs?.boxTamanhos?.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => setBoxTamanho(b.id)}
                      className={`p-2 border rounded-xl flex-1 text-center cursor-pointer transition-all duration-150 ${
                        boxTamanho === b.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 font-bold shadow-3xs" 
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/15"
                      }`}
                    >
                      <span className={`block font-black text-[11px] leading-tight ${boxTamanho === b.id ? "" : "text-neutral-800"}`}>{b.label} {isBlocked ? " (Off)" : ""}</span>
                      <span className={`text-[8px] font-normal block mt-0.5 leading-none ${boxTamanho === b.id ? "text-pink-600" : "text-gray-500"}`}>{b.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {boxTamanho && (
              <div className="space-y-2 pt-1">
                <label className="block border-b border-pink-100 pb-1 mb-2">Selecione o Sabor:</label>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {[
                    { id: "ninho_morangos", label: "Ninho c/ Morangos" },
                    { id: "chocolate_morangos", label: "Chocolate c/ Morangos" },
                    { id: "ouro_branco", label: "Ouro Branco" },
                    { id: "sonho_valsa", label: "Sonho de Valsa" },
                    { id: "maracuja_choc_branco", label: "Maracujá / Choc Branco" },
                    { id: "limao", label: "Limão Suave" },
                    { id: "abacaxi", label: "Delícia de Abacaxi" },
                    { id: "surpresa_uva", label: "Surpresa de Uva" },
                    { id: "ninho_frutas_vermelhas", label: "Ninho c/ Frutas Vermelhas (Plus)" },
                    { id: "ferrero_rocher", label: "Ferrero Rocher (Plus)" },
                    { id: "maracuja_choc_preto", label: "Maracujá / Choc Preto" }
                  ].map((sab) => {
                    const isSelected = boxSabor === sab.id;
                    const isBlocked = blockedConfigs?.boxSabores?.includes(sab.id);
                    return (
                      <button
                        key={sab.id}
                        type="button"
                        disabled={isBlocked}
                        onClick={() => handleBoxSaborCheck(sab.id)}
                        className={`p-2.5 border rounded-xl text-left cursor-pointer transition-all duration-150 font-bold ${
                          isSelected 
                            ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs" 
                            : isBlocked
                            ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                            : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                        }`}
                      >
                        {sab.label} {isBlocked ? " (Off)" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SEÇÃO 5: MINI SALGADOS */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <ShoppingBag className="w-4.5 h-4.5 text-pink-500" />
              5. Mini Salgados
            </h3>
            {miniSalgadoQtd && (
              <button 
                type="button" 
                onClick={clearMiniSalgados}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="mb-4 flex items-center gap-3.5 p-2.5 rounded-2xl bg-pink-50/40 border border-pink-100">
            <ProductImageThumbnail
              src="https://i.ibb.co/Fbk51C34/mini-salgados.jpg"
              alt="Mini Salgados Fritos"
              caption="Mini Salgados Fritos (18g cada)"
              subcaption="Porções de 50 ou 100 unidades • Coxinha, Risole, Quibe e Bolinha de Queijo"
              aspectClass="aspect-[4/3]"
              sizeClass="w-[96px] sm:w-[116px] md:w-[128px]"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-xs font-black text-gray-800">Mini Salgados Fritos • 18g</span>
              <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                Salgadinhos crocantes preparados na hora para sua comemoração. Toque na foto para ampliar.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-2">Tamanho de 18g cada</p><label className="block border-pink-100 pb-1 mb-2 border-b">Escolha a Quantidade:</label>
              <div className="flex flex-col sm:flex-row gap-2.5 font-sans">
                {[
                  { id: "50", label: "50 unidades", sub: "Até 2 sabores (R$ 85)" },
                  { id: "100", label: "100 unidades", sub: "Até 4 sabores (R$ 149,90)" },
                ].map((b) => {
                  const isBlocked = blockedConfigs?.miniSalgadoQtds?.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        setMiniSalgadoQtd(b.id);
                        setMiniSalgadoSabores([]); // reset sabores
                      }}
                      className={`p-2 border rounded-xl flex-1 text-center cursor-pointer transition-all duration-150 ${
                        miniSalgadoQtd === b.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 font-bold shadow-3xs" 
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/15"
                      }`}
                    >
                      <span className={`block font-black text-[11px] leading-tight ${miniSalgadoQtd === b.id ? "" : "text-neutral-800"}`}>{b.label} {isBlocked ? " (Off)" : ""}</span>
                      <span className={`text-[8px] font-normal block mt-0.5 leading-none ${miniSalgadoQtd === b.id ? "text-pink-600" : "text-gray-500"}`}>{b.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {miniSalgadoQtd && (
              <div className="space-y-2 pt-1">
                <label className="block border-b border-pink-100 pb-1 mb-2">Selecione os Sabores (Mín 1, Máx {miniSalgadoQtd === "50" ? "2" : "4"}):</label>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {[
                    { id: "coxinha_frango", label: "Coxinha de frango 18g" },
                    { id: "risole_carne_sol", label: "Risole carne de sol 18g" },
                    { id: "quibe", label: "Quibe 18g" },
                    { id: "bolinha_pizza", label: "Risole de Pizza 18g" },
                    { id: "bolinha_queijo", label: "Bolinha de queijo 18g" },
                  ].map((sab) => {
                    const isSelected = miniSalgadoSabores.includes(sab.id);
                    const isBlocked = blockedConfigs?.miniSalgadoSabores?.includes(sab.id);
                    return (
                      <button
                        key={sab.id}
                        type="button"
                        disabled={isBlocked && !isSelected}
                        onClick={() => {
                          if (isBlocked) return;
                          if (isSelected) {
                            setMiniSalgadoSabores(miniSalgadoSabores.filter(s => s !== sab.id));
                          } else {
                            const limit = miniSalgadoQtd === "50" ? 2 : 4;
                            if (miniSalgadoSabores.length < limit) {
                              setMiniSalgadoSabores([...miniSalgadoSabores, sab.id]);
                            }
                          }
                        }}
                        className={`p-2.5 border rounded-xl text-left cursor-pointer transition-all duration-150 font-bold ${
                          isSelected 
                            ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs" 
                            : isBlocked
                            ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                            : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                        }`}
                      >
                        {sab.label} {isBlocked && !isSelected ? " (Off)" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* TARJA / BANNER: CARDÁPIO DIA DOS PAIS */}
        <div className="my-2 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-600 via-pink-600 to-amber-700 text-white shadow-md border-2 border-amber-300/40 relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/40 shadow-xs">
                <Gift className="w-6 h-6 text-amber-200" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="bg-amber-300 text-amber-950 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                    Edição Especial
                  </span>
                  <h4 className="font-black text-sm sm:text-base text-white tracking-wide">
                    CARDÁPIO DIA DOS PAIS 💙
                  </h4>
                </div>
                <p className="text-[11px] text-amber-100 font-medium leading-tight mt-1">
                  Atenção: Os pedidos a seguir (Opções 6 e 7: Mini Bolo e Torta Salgada) fazem parte do Cardápio do Dia dos Pais.
                </p>
              </div>
            </div>
            <div className="self-start sm:self-center shrink-0">
              <span className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-xl border border-white/30 backdrop-blur-xs text-[11px] font-extrabold text-white shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Setor de Pedidos 6 e 7</span>
              </span>
            </div>
          </div>
        </div>

        {/* SEÇÃO 6: MINI BOLO */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Cake className="w-4.5 h-4.5 text-pink-500" />
              6. Mini Bolo (Dia dos Pais)
            </h3>
            {miniBoloTipo && (
              <button 
                type="button" 
                onClick={clearMiniBolo}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <p className="text-[10px] text-gray-500 mb-2 leading-relaxed">
                Nossos Mini Bolos possuem tamanho único de aprox. 450g. Perfeitos para presentear seu pai! Valor: <strong>R$ 60,00</strong>.
              </p>
              <label className="block mb-2">Deseja encomendar um Mini Bolo?</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: "1",
                    label: "Mini Bolo Opção 1",
                    sub: "R$ 60,00",
                    img: "https://i.ibb.co/VpNQTbkW/mini-bolo-1.jpg"
                  },
                  {
                    id: "2",
                    label: "Mini Bolo Opção 2",
                    sub: "R$ 60,00",
                    img: "https://i.ibb.co/JN0chFY/mini-bolo-2.jpg"
                  }
                ].map((b) => {
                  const isBlocked = blockedConfigs.miniBoloTipos?.includes(b.id);
                  const isSelected = miniBoloTipo === b.id;
                  const selectMiniBolo = () => {
                    if (isBlocked) return;
                    setMiniBoloTipo(b.id);
                    if (!miniBoloMassa) setMiniBoloMassa("branca");
                  };
                  return (
                    <div
                      key={b.id}
                      role="button"
                      tabIndex={isBlocked ? -1 : 0}
                      aria-disabled={isBlocked}
                      aria-pressed={isSelected}
                      onClick={selectMiniBolo}
                      onKeyDown={(e) => {
                        if (isBlocked) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          selectMiniBolo();
                        }
                      }}
                      className={`p-2.5 border rounded-2xl text-left transition-all duration-150 flex items-center gap-3 relative ${
                        isSelected
                          ? "bg-pink-50 border-pink-500 ring-2 ring-pink-200 text-pink-700 shadow-3xs cursor-pointer"
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/15 cursor-pointer"
                      }`}
                    >
                      <ProductImageThumbnail
                        src={b.img}
                        alt={b.label}
                        caption={b.label}
                        subcaption="Tamanho único aprox. 450g • R$ 60,00"
                        aspectClass="aspect-square"
                        sizeClass="w-[88px] sm:w-[104px] md:w-[112px]"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className={`font-black text-xs leading-tight ${isSelected ? "text-pink-700" : "text-gray-900"}`}>
                            {b.label}
                          </span>
                          {isBlocked ? (
                            <span className="shrink-0 bg-rose-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                              Off
                            </span>
                          ) : isSelected ? (
                            <span className="shrink-0 bg-pink-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Ok
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] font-black text-pink-600 leading-tight">{b.sub}</div>
                        <div className="text-[10px] text-gray-500 font-medium">Aprox. 450g</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {miniBoloTipo && (
              <>
                <div>
                  <label className="block mb-1.5">Escolha a Massa:</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "branca", label: "Massa Branca" },
                      { id: "chocolate", label: "Massa Chocolate" }
                    ].map((m) => {
                      const isBlocked = blockedConfigs.miniBoloMassas?.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => setMiniBoloMassa(m.id)}
                          className={`py-2 border rounded-xl text-center cursor-pointer transition-all duration-150 ${
                            miniBoloMassa === m.id
                              ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs" 
                              : isBlocked
                              ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                          }`}
                        >
                          {m.label} {isBlocked ? " (Off)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block mb-1.5">Selecione até 2 Recheios:</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "Brigadeiro", label: "Brigadeiro" },
                      { id: "Leite Ninho", label: "Leite Ninho" },
                      { id: "Doce de Leite", label: "Doce de Leite" },
                      { id: "Brigadeiro Branco", label: "Brigadeiro Branco" }
                    ].map((sab) => {
                      const isSelected = miniBoloSabores.includes(sab.id);
                      const isBlocked = blockedConfigs.miniBoloSabores?.includes(sab.id);
                      return (
                        <button
                          key={sab.id}
                          type="button"
                          disabled={isBlocked && !isSelected}
                          onClick={() => {
                            if (isBlocked) return;
                            if (isSelected) {
                              setMiniBoloSabores(miniBoloSabores.filter(s => s !== sab.id));
                            } else {
                              if (miniBoloSabores.length < 2) {
                                setMiniBoloSabores([...miniBoloSabores, sab.id]);
                              } else {
                                setMiniBoloSabores([miniBoloSabores[1], sab.id]);
                              }
                            }
                          }}
                          className={`p-2 border rounded-xl text-center cursor-pointer transition-all duration-150 ${
                            isSelected
                              ? "bg-pink-50 border-pink-500 text-pink-700 font-extrabold shadow-3xs"
                              : isBlocked
                              ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                          }`}
                        >
                          {sab.label} {isBlocked && !isSelected ? " (Off)" : ""}
                        </button>
                      );
                    })}
                  </div>
                  {miniBoloSabores.length > 0 && (
                    <p className="text-[10px] text-pink-600 font-bold mt-1">
                      Selecionado: {miniBoloSabores.join(" e ")}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* SEÇÃO 8: TORTA SALGADA */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <Gift className="w-4.5 h-4.5 text-pink-500" />
              7. Torta Salgada
            </h3>
            {(tortaSalgadaTamanho || tortaSalgadaSabor) && (
              <button 
                type="button" 
                onClick={clearTortaSalgada}
                className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          <div className="mb-4 flex items-center gap-3.5 p-2.5 rounded-2xl bg-pink-50/40 border border-pink-100">
            <ProductImageThumbnail
              src="https://i.ibb.co/cKW8z3hj/torta-salgada.jpg"
              alt="Torta Salgada"
              caption="Torta Salgada"
              subcaption="Pão de forma intercalado com recheio, cenoura, batata palha e requeijão • Serve ~8 pessoas"
              aspectClass="aspect-[4/3]"
              sizeClass="w-[96px] sm:w-[116px] md:w-[128px]"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-xs font-black text-gray-800">Torta Salgada Especial</span>
              <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                Deliciosa torta de pão de forma intercalada com recheio, cenoura e batata palha, finalizada com requeijão.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-bold text-gray-700">
            <div>
              <label className="block mb-1.5">Selecione o sabor da sua Torta Salgada:</label>
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { id: "frango", label: "Frango", sub: "Aprox. 1.300kg - Serve ~8 pessoas - R$ 140,00" },
                  { id: "frango_passas", label: "Frango c/ Passas", sub: "Aprox. 1.300kg - Serve ~8 pessoas - R$ 145,00" },
                  { id: "camarao", label: "Camarão", sub: "Aprox. 998g - Serve ~8 pessoas - R$ 200,00" }
                ].map((sab) => {
                  const isBlocked = (blockedConfigs.tortaSalgadaSabores || []).includes(sab.id);
                  return (
                    <button
                      key={sab.id}
                      type="button"
                      disabled={isBlocked}
                      onClick={() => {
                        setTortaSalgadaSabor(sab.id);
                        setTortaSalgadaTamanho("Único");
                      }}
                      className={`p-3 border rounded-xl text-left cursor-pointer transition-all duration-150 flex flex-col justify-between ${
                        tortaSalgadaSabor === sab.id 
                          ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs" 
                          : isBlocked
                          ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                          : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10"
                      }`}
                    >
                      <span className="font-extrabold text-[12px]">{sab.label} {isBlocked ? " (Off)" : ""}</span>
                      <span className={`text-[10px] font-normal block mt-1 leading-tight ${tortaSalgadaSabor === sab.id ? "text-pink-600" : "text-gray-500"}`}>{sab.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SEÇÃO 9: COMPROVANTE DE PAGAMENTO */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
          <h3 className="font-extrabold text-gray-800 text-sm border-b border-pink-100 pb-3 mb-4 flex items-center gap-1.5">
            <CreditCard className="w-4.5 h-4.5 text-pink-500" />
            9. Comprovante de Pagamento (Entrada de 50%) *
          </h3>

          <div className="space-y-4 text-xs font-bold text-gray-700">
             <p className="text-[11px] text-gray-500 font-bold leading-normal">
               Chave PIX Telefone do Karolícias: <strong className="text-pink-600 font-mono">(98) 99111-4048</strong>. Envie 50% de sinal e anexe seu recibo oficial abaixo:
             </p>

            {/* RESUMO DOS ITENS SELECIONADOS NO PEDIDO */}
            <div className="bg-pink-50/70 rounded-2xl p-4 border border-pink-200 space-y-2.5 my-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-pink-200/80 pb-2">
                <span className="text-[11px] font-black text-pink-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-pink-600" />
                  Conferência do seu Pedido (Opções Selecionadas)
                </span>
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" />
                  Salvo Automaticamente
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {nome && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 shadow-3xs">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">Cliente</span>
                    <span className="font-extrabold text-gray-800">{nome} {telefone ? `(${telefone})` : ''}</span>
                  </div>
                )}
                {dataRetirada && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 shadow-3xs">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">Data & Horário de Retirada</span>
                    <span className="font-extrabold text-gray-800">{dataRetirada.split("-").reverse().join("/")} às {horarioRetirada || 'A definir'}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs pt-1">
                {tortaTamanho && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">🎂 Torta:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">Tamanho {tortaTamanho} • Modelo {tortaModelo || '1'}</span>
                        <span className="font-black text-pink-600 text-xs">R$ {(getTortaBasePrice() + getTortaMorangoPrice()).toFixed(2)}</span>
                      </div>
                      <p className="text-[11px] text-gray-600 font-medium">
                        Massa: {tortaRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : (tortaMassa || 'Padrão')} | 
                        Recheio: {tortaRecheioEspecial ? tortaRecheioEspecial : (tortaRecheiosTradicionais.join(", ") || 'Tradicional')}
                        {hasMorangoAdicional && ` | Morangos Extras (+R$ ${getTortaMorangoPrice()})`}
                      </p>
                    </div>
                  </div>
                )}

                {empadaoForma && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">🥧 Empadão:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">Forma {empadaoForma === 'retangular' ? 'Retangular' : 'Redonda'} • Recheio {empadaoRecheio || 'A selecionar'}</span>
                        <span className="font-black text-pink-600 text-xs">R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}</span>
                      </div>
                      {empadaoAdicionais.length > 0 && (
                        <p className="text-[11px] text-gray-600 font-medium">Adicionais: {empadaoAdicionais.join(", ")} (+R$ {getEmpadaoAdicionaisPrice()})</p>
                      )}
                    </div>
                  </div>
                )}

                {boxTamanho && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">📦 Box:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">Tamanho {boxTamanho} • Sabor {boxSabor || 'A selecionar'}</span>
                        <span className="font-black text-pink-600 text-xs">R$ {getBoxPrice().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {miniSalgadoQtd && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">🥟 Mini Salgados:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">{miniSalgadoQtd} unidades (18g)</span>
                        <span className="font-black text-pink-600 text-xs">R$ {getMiniSalgadosPrice().toFixed(2)}</span>
                      </div>
                      {miniSalgadoSabores.length > 0 && (
                        <p className="text-[11px] text-gray-600 font-medium">Sabores: {miniSalgadoSabores.join(", ")}</p>
                      )}
                    </div>
                  </div>
                )}

                {miniBoloTipo && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">🧁 Mini Bolo:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">Opção {miniBoloTipo} • Massa {miniBoloMassa || 'Branca'}</span>
                        <span className="font-black text-pink-600 text-xs">R$ {getMiniBoloPrice().toFixed(2)}</span>
                      </div>
                      {miniBoloSabores.length > 0 && (
                        <p className="text-[11px] text-gray-600 font-medium">Recheios: {miniBoloSabores.join(" e ")}</p>
                      )}
                    </div>
                  </div>
                )}

                {tortaSalgadaSabor && (
                  <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start gap-2 shadow-3xs">
                    <span className="font-black text-pink-600 shrink-0">🥧 Torta Salgada:</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-gray-800">Sabor {tortaSalgadaSabor}</span>
                        <span className="font-black text-pink-600 text-xs">R$ {getTortaSalgadaPrice().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {!tortaTamanho && !empadaoForma && !boxTamanho && !miniSalgadoQtd && !miniBoloTipo && !tortaSalgadaTamanho && !tortaSalgadaSabor && (
                  <p className="text-pink-700 font-semibold italic text-center py-1 bg-white rounded-xl border border-pink-100">
                    Selecione produtos nas seções acima para montar sua encomenda.
                  </p>
                )}
              </div>
            </div>

            {/* REGULADOR DE PREÇO / RESUMO DINÂMICO */}
            <div className="bg-gradient-to-r from-amber-400/5 to-pink-500/5 rounded-3xl p-5 border border-pink-200 flex flex-col md:flex-row items-center justify-between gap-6 my-2">
              <div className="text-center md:text-left space-y-2.5 flex-1 w-full">
                <span className="text-[10px] text-pink-700 font-black uppercase tracking-widest block">Valores do Pedido Atual</span>
                
                <span className="font-black text-pink-600 text-3xl block leading-none font-sans" id="checkout-total-value">
                  R$ {totalGeral.toFixed(2)}
                </span>

                <div className="text-[10px] text-gray-600/90 leading-relaxed font-bold font-mono">
                  {totalGeral === 0 ? (
                    <span>Selecione itens no formulário para iniciar faturamento</span>
                  ) : (
                    <div className="space-y-1">
                      <p>Sinal de Entrada Necessário (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
                      <p>Restante no ato de retirada (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {totalGeral > 0 && (
                <div className="flex flex-col items-center gap-2 shrink-0 bg-white p-3 rounded-2xl border border-pink-100 shadow-sm w-full md:w-auto">
                   <span className="text-[10px] text-pink-700 font-bold uppercase tracking-widest text-center block w-full border-b border-pink-50 pb-1.5 mb-1">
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
                      className="w-full mt-1 py-1.5 bg-pink-50 hover:bg-pink-100 text-pink-700 rounded-lg text-[10px] font-black transition-colors flex items-center justify-center gap-1 cursor-pointer"
                   >
                      {pixCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {pixCopied ? "Copiado!" : "Copiar Chave Copia e Cola"}
                   </button>
                </div>
              )}
            </div>

            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById("hidden-file-input")?.click()}
              className={`border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center gap-2 ${
                comprovante 
                  ? "bg-emerald-50/20 border-emerald-400/70 text-emerald-800"
                  : isDragOver 
                  ? "bg-pink-50/30 border-pink-400 text-pink-700 translate-y-[-1px]"
                  : "bg-pink-50/40 border-gray-250 text-gray-600 hover:bg-pink-50 hover:border-pink-300"
              }`}
            >
              <input 
                type="file" 
                id="hidden-file-input"
                className="hidden"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleFileSelectionChange}
              />
              <UploadCloud className={`w-10 h-10 ${comprovante ? "text-emerald-500 animate-bounce" : "text-pink-400"}`} />
              <span className="font-black text-xs text-neutral-800 block">
                {isOptimizing ? "Otimizando arquivo..." : comprovante ? "Comprovante Recebido Com Sucesso!" : "Clique para selecionar ou arraste o comprovante"}
              </span>
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block leading-none">
                Formatos aceitos: JPG, PNG, PDF (Máximo: 10MB)
              </span>
            </div>

            {comprovante && (
              <div className="flex items-center justify-between p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
                <div className="flex-1 min-w-0 space-y-0.5">
                  <span className="text-xs font-black text-gray-800 truncate block">{comprovante.name}</span>
                  <span className="text-[10px] text-gray-500 font-bold block">
                    Tamanho: {(comprovante.size / 1024 / 1024).toFixed(2)} MB
                    {optimizationResult?.wasCompressed && (
                      <span className="ml-1 text-emerald-600 font-black">
                        (Economia de {optimizationResult.reductionPercentage.toFixed(0)}%)
                      </span>
                    )}
                  </span>
                  {optimizationResult?.wasCompressed ? (
                    <span className="text-[10px] text-emerald-600 block">
                      Tamanho original: {(optimizationResult.originalSize / 1024 / 1024).toFixed(2)} MB → Final: {(optimizationResult.finalSize / 1024 / 1024).toFixed(2)} MB
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setComprovante(null)}
                  className="p-1.5 bg-rose-50 border border-rose-150 hover:bg-rose-100 rounded-xl text-rose-600 transition duration-150 cursor-pointer"
                >
                  <Trash className="w-4.5 h-4.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        <div className="pt-2 space-y-2.5">
          {isSubmitBlocked && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-rose-700 text-xs font-bold">
              <Lock className="w-4.5 h-4.5 text-rose-600 shrink-0" />
              <span>O botão de enviar pedidos está temporariamente bloqueado pela administração. Nenhum pedido pode ser enviado no momento.</span>
            </div>
          )}
          <button
            type="submit"
            className={`w-full py-4 ${
              isSubmitBlocked || isOptimizing
                ? "bg-gray-300 text-gray-600 border border-gray-400 cursor-not-allowed"
                : "bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white cursor-pointer shadow-md hover:shadow-lg"
            } font-black rounded-xl text-sm transition-all duration-150 flex items-center justify-center space-x-2`}
            disabled={isSubmitBlocked || isOptimizing}
          >
            {isSubmitBlocked ? (
              <>
                <Lock className="w-4 h-4 text-gray-600" />
                <span>Envio de Pedidos Bloqueado</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-[#e5c678]" />
                <span>Encomendar</span>
              </>
            )}
          </button>
        </div>

      </form>

      {/* CONFIRM ORDER MODAL PORTAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-left animate-in zoom-in-95 duration-200">
            <h4 className="text-base font-black text-gray-850 border-b border-pink-100 pb-2 mb-3 flex items-center gap-1.5 text-neutral-800">
              <Check className="w-5 h-5 text-emerald-600" />
              Revisar Detalhes Encomenda
            </h4>

            {/* Resume data representation */}
            <div className="space-y-3.5 text-xs text-neutral-500 max-h-[300px] overflow-y-auto pr-1">
              <div className="space-y-1">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">DADOS RETIRANTE</span>
                <p className="text-neutral-800 font-bold">{nome}</p>
                <p>Retirada: <strong>{dataRetirada.split("-").reverse().join("/")}</strong> às <strong>{horarioRetirada}</strong></p>
                <p>Contato: {telefone}</p>
              </div>

              {tortaTamanho && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">TORTA INTEIRA</span>
                    <span className="font-black text-pink-600 text-xs">R$ {(getTortaBasePrice() + getTortaMorangoPrice()).toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">Tamanho {tortaTamanho} - Modelo {tortaModelo}</p>
                  {!tortaTamanho.includes("Dia dos Pais") && (
                    <>
                      <p>Massa: {tortaRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : tortaMassa}</p>
                      {tortaRecheioEspecial ? (
                        <p>Recheio Especial: <strong className="text-pink-600">{tortaRecheioEspecial}</strong></p>
                      ) : (
                        <p>Recheio Tradicional: {tortaRecheiosTradicionais.join(", ")}</p>
                      )}
                    </>
                  )}
                  {hasMorangoAdicional && <p>Adicional: Morangos extra (+R$ {getTortaMorangoPrice()})</p>}
                </div>
              )}

              {empadaoForma && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">EMPADÃO</span>
                    <span className="font-black text-pink-600 text-xs">R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">Forma {empadaoForma === 'retangular' ? 'Retangular' : 'Redonda'} de {empadaoRecheio}</p>
                  {empadaoAdicionais.length > 0 && <p>Adicionais: {empadaoAdicionais.join(", ")} (+R$ {getEmpadaoAdicionaisPrice()})</p>}
                </div>
              )}

              {boxTamanho && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">SOBREMESA NO BOX</span>
                    <span className="font-black text-pink-600 text-xs">R$ {getBoxPrice().toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">Tamanho {boxTamanho} - Sabor {boxSabor}</p>
                </div>
              )}

              {miniSalgadoQtd && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">MINI SALGADOS (18g CADA)</span>
                    <span className="font-black text-pink-600 text-xs">R$ {getMiniSalgadosPrice().toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">{miniSalgadoQtd} unidades (18g)</p>
                  {miniSalgadoSabores.length > 0 && (
                    <p className="text-[11px] text-gray-600">
                      Sabores: {miniSalgadoSabores.map(s => {
                        const map: Record<string, string> = {
                          coxinha_frango: "Coxinha de frango 18g",
                          risole_carne_sol: "Risole carne de sol 18g",
                          quibe: "Quibe 18g",
                          bolinha_pizza: "Risole de Pizza 18g",
                          bolinha_queijo: "Bolinha de queijo 18g"
                        };
                        return map[s] || s.replace(/_/g, " ");
                      }).join(", ")}
                    </p>
                  )}
                </div>
              )}

              {miniBoloTipo && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">MINI BOLO</span>
                    <span className="font-black text-pink-600 text-xs">R$ {getMiniBoloPrice().toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">Opção {miniBoloTipo} (Massa {miniBoloMassa})</p>
                  <p>Recheio(s): {miniBoloSabores.join(" e ")}</p>
                </div>
              )}

              {tortaSalgadaSabor && (
                <div className="space-y-1 border-t border-pink-100 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">TORTA SALGADA</span>
                    <span className="font-black text-pink-600 text-xs">R$ {getTortaSalgadaPrice().toFixed(2)}</span>
                  </div>
                  <p className="text-neutral-800 font-bold">
                    {tortaSalgadaSabor === "frango" ? "Frango" : tortaSalgadaSabor === "frango_passas" ? "Frango c/ Passas" : "Camarão"}
                  </p>
                </div>
              )}

              <div className="space-y-1 border-t border-pink-100 pt-2 bg-pink-50/20 p-2.5 rounded-xl border border-pink-100">
                <span className="text-[10px] text-pink-700 font-black uppercase tracking-wider block">SINAL E TOTAL</span>
                <p className="text-neutral-800 font-black text-sm">TOTAL: R$ {totalGeral.toFixed(2)}</p>
                <p className="text-[11px] font-black text-emerald-700">Sinal de Entrada Encomenda (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
              </div>
            </div>

            <div className="flex gap-2.5 mt-5">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2 bg-pink-50 border border-pink-200 text-gray-700 rounded-xl hover:bg-white/70 text-xs font-black transition duration-150 cursor-pointer text-center"
              >
                Voltar
              </button>
              
              <button
                onClick={handleFinalSubmit}
                disabled={loading || isSubmitBlocked}
                className={`flex-1 py-2 rounded-xl text-xs font-black shadow-md transition duration-150 flex items-center justify-center space-x-1 ${
                  isSubmitBlocked
                    ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                    : "bg-pink-600 hover:bg-pink-700 text-white cursor-pointer"
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Enviando...</span>
                  </>
                ) : isSubmitBlocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bloqueado</span>
                  </>
                ) : (
                  <span>Enviar Pedido</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPROVANTE ALERT MODAL */}
      {showComprovanteAlertModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto select-none border border-rose-100 shadow-sm">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Comprovante Obrigatório!</h4>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              Para validar seu agendamento e iniciar as compras dos ingredientes na confeitaria, é obrigatório o anexo de pagamento de 50% via PIX.
            </p>

            <div className="my-4 p-3.5 bg-pink-100/40 text-neutral-850 font-semibold text-left text-xs rounded-2xl space-y-1">
              <p>• <strong>Entrada Requerida:</strong> R$ {(totalGeral * 0.5).toFixed(2)}</p>
              <p>• <strong>Chave PIX Telefone:</strong> (98) 99111-4048</p>
            </div>

            <button
              onClick={() => setShowComprovanteAlertModal(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendi e Vou Anexar
            </button>
          </div>
        </div>
      )}

      {/* RECHEIO CONFLICT / LIMIT POPUP MODAL */}
      {recheioPopupMessage && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto select-none border border-amber-200 shadow-sm">
              <Lock className="w-7 h-7" />
            </div>

            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Seleção Não Permitida</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed font-medium">
              {recheioPopupMessage}
            </p>

            <button
              type="button"
              onClick={() => setRecheioPopupMessage("")}
              className="w-full py-2.5 mt-5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      {/* GENERIC ERROR MODAL */}
      {genericError && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto select-none border border-rose-100 shadow-sm">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Aviso Importante</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed">
              {genericError}
            </p>

            <button
              onClick={() => setGenericError("")}
              className="w-full py-2.5 mt-5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* WEBHOUR WORK WARNING MODAL */}
      {showHorarioModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center">
            <ShieldAlert className="w-12 h-12 text-pink-500 mx-auto" />
            <h4 className="mt-3 text-lg font-black text-gray-900 leading-tight">Painel Fora de Horário</h4>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              O horário de atendimento e envio de reservas finalizou hoje. Voltamos em nosso próximo horário operante!
            </p>
            <button
              onClick={() => setShowHorarioModal(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md mt-4 cursor-pointer"
            >
              OK, Entendi
            </button>
          </div>
        </div>
      )}

      {/* SAME DAY RESERVATION BLOCKED WARNING MODAL */}
      {showSameDayModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
            <h4 className="mt-3 text-lg font-black text-gray-900 leading-tight">Retirada para o Mesmo Dia</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed">
              Infelizmente não realizamos novos preparos para retiradas no <strong>mesmo dia</strong>. Recomenda-se selecionar datas a partir de amanhã.
            </p>
            <button
              onClick={() => setShowSameDayModal(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md mt-4 cursor-pointer animate-pulse"
            >
              Escolher Outra Data
            </button>
          </div>
        </div>
      )}

      {/* RED VELVET 48H BLOCKED WARNING MODAL */}
      {showRedVelvetModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
            <h4 className="mt-3 text-lg font-black text-gray-950 leading-tight">Red Velvet - Exige 48h</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed">
              O recheio aveludado duplo de Cream Cheese oficial do Red Velvet necessita de <strong>48 horas de prazo mínimo</strong> para pré-refrigeração.
            </p>
            <div className="my-3 p-3.5 bg-pink-50 text-left text-xs font-semibold rounded-2xl border block text-gray-700">
              <p>• Data selecionada: {dataRetirada.split("-").reverse().join("/")}</p>
              <p>• Data recomendável mínima: {redVelvetDataMin}</p>
            </div>
            <button
              onClick={() => setShowRedVelvetModal(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md cursor-pointer"
            >
              OK, Prorrogar ou Mudar Sabor
            </button>
          </div>
        </div>
      )}

      {/* NINHO C/ FRUTAS 48H BLOCKED WARNING MODAL */}
      {showNinhoFrutasModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
            <h4 className="mt-3 text-lg font-black text-gray-950 leading-tight">Fruits Rouge - Exige 48h</h4>
            <p className="text-xs text-gray-700 mt-2 leading-relaxed">
              O preparo artesanal da redução de Frutas Vermelhas necessita de <strong>48 horas de antecedência</strong> para cristalização perfeita.
            </p>
            <div className="my-3 p-3.5 bg-pink-50 text-left text-xs font-semibold rounded-2xl border block text-gray-700">
              <p>• Data selecionada: {dataRetirada.split("-").reverse().join("/")}</p>
              <p>• Data recomendável mínima: {ninhoFrutasDataMin}</p>
            </div>
            <button
              onClick={() => setShowNinhoFrutasModal(false)}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md cursor-pointer"
            >
              Mudar Data ou Sabores
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS RESERVATION PROTOCOLO PORTAL SUCCESS */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-100 shadow-sm leading-none">
              <Check className="w-7 h-7" />
            </div>

            <h4 className="mt-4 text-lg font-black text-gray-905">Pedido de Encomenda Registrado!</h4>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
              Sua solicitação de fabricação artesanal foi enviada ao banco de dados com segurança.
            </p>

            <div className="my-4 py-4 px-4 bg-emerald-50/20 text-neutral-800 font-mono text-center rounded-2xl border-2 border-dashed border-emerald-500/30">
              <p className="text-[10px] text-emerald-700/80 font-black uppercase tracking-wider mb-1">CÓDIGO DE PROTOCOLO GERADO</p>
              <strong className="text-pink-600 text-xl font-extrabold tracking-widest block">{protocolo}</strong>
            </div>

            <p className="text-[11px] text-gray-500 font-bold mb-4">
              Use este protocolo para rastrear o andamento de fabricação na aba "Acompanhar Pedido"!
            </p>

            <div className="space-y-2 mt-2">
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  onBackToMenu(protocolo);
                }}
                className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white text-xs font-black rounded-xl shadow-md transition duration-150 cursor-pointer"
              >
                Ir ao Acompanhamento
              </button>

              <button
                type="button"
                onClick={() => {
                  resetEntireOrderForm();
                  setShowSuccessModal(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full py-2 bg-[#fcf7f5] hover:bg-[#fdeef3] text-[#1a3d28] border border-[#c8993a]/40 text-xs font-black rounded-xl transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Fazer Novo Pedido</span>
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
