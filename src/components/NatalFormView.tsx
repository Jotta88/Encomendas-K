import { isStoreCurrentlyClosed, isSlotBlocked, isDateFullyBlocked, getNextAvailableRetrievalDate, getAvailableHoursForDate, getBrasiliaTime } from "../utils/storeStatus";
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
  TreePine
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { BlockedConfigs } from "../types";
import { prepareFileForUpload, MAX_IMAGE_SIZE_BEFORE_COMPRESSION, MAX_PDF_SIZE_BEFORE_COMPRESSION, PreparedUpload } from "../utils/fileOptimization";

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

interface NatalFormViewProps {
  onBackToMenu: (createdProtocol?: string) => void;
  supabaseService: any;
  blockedConfigs?: BlockedConfigs;
}

interface NatalTortaModel {
  id: string;
  nome: string;
  subtitulo: string;
  imagem: string;
  opcoesPeso: { id: string; label: string; price: number }[];
}

const NATAL_TORTAS_MODELOS: NatalTortaModel[] = [
  {
    id: "Modelo 1",
    nome: "Modelo 1 - Cobertura em Chantininho",
    subtitulo: "Topo Feliz Natal Incluso",
    imagem: "/assets/natal/natal_img_4.jpg",
    opcoesPeso: [
      { id: "1.4kg", label: "Aprox. 1,4kg", price: 160 },
      { id: "2.2kg", label: "Aprox. 2,2kg", price: 240 },
      { id: "3.8kg", label: "Aprox. 3,8kg", price: 310 }
    ]
  },
  {
    id: "Modelo 2",
    nome: "Modelo 2 - Cobertura em Chantinho",
    subtitulo: "Decoração natalina com morangos e cerejas",
    imagem: "/assets/natal/natal_img_5.jpg",
    opcoesPeso: [
      { id: "1.4kg", label: "Aprox. 1,4kg", price: 150 },
      { id: "2.2kg", label: "Aprox. 2,2kg", price: 240 },
      { id: "3.8kg", label: "Aprox. 3,8kg", price: 310 }
    ]
  },
  {
    id: "Modelo 3",
    nome: "Modelo 3 - Em Ganache de Chocolate",
    subtitulo: "Cobertura em ganache com brigadeiros e pérolas douradas",
    imagem: "/assets/natal/natal_img_6.jpg",
    opcoesPeso: [
      { id: "1.6kg", label: "Aprox. 1,6kg", price: 200 },
      { id: "2.6kg", label: "Aprox. 2,6kg", price: 370 }
    ]
  },
  {
    id: "Modelo 4",
    nome: "Modelo 4 - Cobertura em Merengue",
    subtitulo: "Merengue maçaricado com frutas frescas",
    imagem: "/assets/natal/natal_img_7.jpg",
    opcoesPeso: [
      { id: "1.3kg", label: "Aprox. 1,3kg", price: 150 },
      { id: "1.8kg", label: "Aprox. 1,8kg", price: 220 }
    ]
  }
];

export default function NatalFormView({ onBackToMenu, supabaseService, blockedConfigs }: NatalFormViewProps): React.JSX.Element {
  const getInitialDraft = () => {
    try {
      const saved = localStorage.getItem("karolicias_draft_natal_v1");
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

  // PRODUCT 1: BOLO GUIRLANDA (NOVIDADES)
  const [boloGuirlandaQtd, setBoloGuirlandaQtd] = useState<number>(Number(draft?.boloGuirlandaQtd) || 0);

  // PRODUCT 2: TORTA KREMOSA SALGADA
  const [tortaKremosaSabor, setTortaKremosaSabor] = useState<string>(draft?.tortaKremosaSabor || "");

  // PRODUCT 3: TORTAS DE NATAL (MODELOS 1 A 4)
  const [tortaNatalModelo, setTortaNatalModelo] = useState<string>(draft?.tortaNatalModelo || "");
  const [tortaNatalPeso, setTortaNatalPeso] = useState<string>(draft?.tortaNatalPeso || "");
  const [tortaNatalMassa, setTortaNatalMassa] = useState<string>(draft?.tortaNatalMassa || "");
  const [tortaNatalRecheiosTradicionais, setTortaNatalRecheiosTradicionais] = useState<string[]>(draft?.tortaNatalRecheiosTradicionais || []);
  const [tortaNatalRecheioEspecial, setTortaNatalRecheioEspecial] = useState<string>(draft?.tortaNatalRecheioEspecial || "");

  // PRODUCT 4: RABANADA
  const [rabanadaQtd, setRabanadaQtd] = useState<number>(Number(draft?.rabanadaQtd) || 0);

  // PRODUCT 5: EMPADÃO
  const [empadaoForma, setEmpadaoForma] = useState<string>(draft?.empadaoForma || "");
  const [empadaoRecheio, setEmpadaoRecheio] = useState<string>(draft?.empadaoRecheio || "");
  const [empadaoAdicionais, setEmpadaoAdicionais] = useState<string[]>(draft?.empadaoAdicionais || []);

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
  const [showSameDayModal, setShowSameDayModal] = useState(false);
  const [recheioPopupMessage, setRecheioPopupMessage] = useState("");
  const [genericError, setGenericError] = useState("");
  const [pixCopied, setPixCopied] = useState(false);

  const [redVelvetDataMin, setRedVelvetDataMin] = useState("");
  const [ninhoFrutasDataMin, setNinhoFrutasDataMin] = useState("");

  // PRICING TABLES FROM PDF
  const PRECO_BOLO_GUIRLANDA = 180;
  const PRECOS_TORTA_KREMOSA: Record<string, number> = {
    frango_cremoso: 150,
    camarao_cremoso: 180
  };
  const PRECOS_EMPADAO = {
    retangular: { frango: 90, carne_sol: 120, camarao: 140 },
    redonda: { frango: 150, carne_sol: 180, camarao: 180 }
  };
  const ADICIONAIS_EMPADAO_VAL = {
    retangular: 5,
    redonda: 15
  };

  useEffect(() => {
    setDataRetirada((prev) => {
      if (!prev || isDateFullyBlocked(prev, blockedConfigs)) {
        return getNextAvailableRetrievalDate(blockedConfigs);
      }
      return prev;
    });
  }, [blockedConfigs?.dates, blockedConfigs?.hours]);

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

  // Real-time enforcement: clear any selected Natal item if blocked by Admin
  useEffect(() => {
    if (!blockedConfigs) return;
    if (blockedConfigs.boloGuirlandaBlocked && boloGuirlandaQtd > 0) {
      setBoloGuirlandaQtd(0);
    }
    if (tortaKremosaSabor && blockedConfigs.tortaKremosaSabores?.includes(tortaKremosaSabor)) {
      setTortaKremosaSabor("");
    }
    if (tortaNatalModelo && blockedConfigs.tortaNatalModelos?.includes(tortaNatalModelo)) {
      setTortaNatalModelo("");
      setTortaNatalPeso("");
      setTortaNatalMassa("");
      setTortaNatalRecheiosTradicionais([]);
      setTortaNatalRecheioEspecial("");
    } else if (tortaNatalPeso && blockedConfigs.tortaNatalPesos?.includes(tortaNatalPeso)) {
      setTortaNatalPeso("");
    }
    if (tortaNatalMassa && (blockedConfigs.tortaNatalMassas?.includes(tortaNatalMassa) || blockedConfigs.massas?.includes(tortaNatalMassa))) {
      setTortaNatalMassa("");
    }
    if (tortaNatalRecheiosTradicionais.length > 0) {
      const filtered = tortaNatalRecheiosTradicionais.filter(
        r => !blockedConfigs.tortaNatalRecheiosTradicionais?.includes(r) && !blockedConfigs.recheiosTradicionais?.includes(r)
      );
      if (filtered.length !== tortaNatalRecheiosTradicionais.length) {
        setTortaNatalRecheiosTradicionais(filtered);
      }
    }
    if (tortaNatalRecheioEspecial && (blockedConfigs.tortaNatalRecheiosEspeciais?.includes(tortaNatalRecheioEspecial) || blockedConfigs.recheiosEspeciais?.includes(tortaNatalRecheioEspecial))) {
      setTortaNatalRecheioEspecial("");
    }
    if (blockedConfigs.rabanadaBlocked && rabanadaQtd > 0) {
      setRabanadaQtd(0);
    }
    if (empadaoForma && (blockedConfigs.natalEmpadaoFormas?.includes(empadaoForma) || blockedConfigs.empadaoFormas?.includes(empadaoForma))) {
      setEmpadaoForma("");
      setEmpadaoRecheio("");
      setEmpadaoAdicionais([]);
    }
    if (empadaoRecheio && (blockedConfigs.natalEmpadaoRecheios?.includes(empadaoRecheio) || blockedConfigs.empadaoRecheios?.includes(empadaoRecheio))) {
      setEmpadaoRecheio("");
    }
    if (empadaoAdicionais.length > 0) {
      const filteredAds = empadaoAdicionais.filter(
        ad => !blockedConfigs.natalEmpadaoAdicionais?.includes(ad) && !blockedConfigs.empadaoAdicionais?.includes(ad)
      );
      if (filteredAds.length !== empadaoAdicionais.length) {
        setEmpadaoAdicionais(filteredAds);
      }
    }
  }, [blockedConfigs]);

  useEffect(() => {
    if (isResettingRef.current) return;

    const hasAnyContent = !!(
      nome.trim() ||
      telefone.trim() ||
      boloGuirlandaQtd > 0 ||
      tortaKremosaSabor ||
      tortaNatalModelo ||
      rabanadaQtd > 0 ||
      empadaoForma
    );

    if (!hasAnyContent) {
      try {
        localStorage.removeItem("karolicias_draft_natal_v1");
      } catch {}
      return;
    }

    const draftData = {
      nome,
      telefone,
      dataRetirada,
      horarioRetirada,
      boloGuirlandaQtd,
      tortaKremosaSabor,
      tortaNatalModelo,
      tortaNatalPeso,
      tortaNatalMassa,
      tortaNatalRecheiosTradicionais,
      tortaNatalRecheioEspecial,
      rabanadaQtd,
      empadaoForma,
      empadaoRecheio,
      empadaoAdicionais
    };
    try {
      localStorage.setItem("karolicias_draft_natal_v1", JSON.stringify(draftData));
    } catch {}
  }, [
    nome,
    telefone,
    dataRetirada,
    horarioRetirada,
    boloGuirlandaQtd,
    tortaKremosaSabor,
    tortaNatalModelo,
    tortaNatalPeso,
    tortaNatalMassa,
    tortaNatalRecheiosTradicionais,
    tortaNatalRecheioEspecial,
    rabanadaQtd,
    empadaoForma,
    empadaoRecheio,
    empadaoAdicionais
  ]);

  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length <= 11) {
      if (val.length > 6) val = val.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
      else if (val.length > 2) val = val.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
      else if (val.length > 0) val = val.replace(/^(\d*)/, "($1");
      setTelefone(val);
    }
  };

  const validateDateRetrieval = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;

    if (isDateFullyBlocked(val, blockedConfigs)) {
      setGenericError("A data selecionada está indisponível para retiradas de encomendas (bloqueada ou com todos os horários preenchidos)!");
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
      return;
    }

    const { dateStr: hojeStr } = getBrasiliaTime();
    if (val <= hojeStr) {
      setShowSameDayModal(true);
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
      return;
    }

    setDataRetirada(val);
  };

  const handleSpecialRecheioClick = (specialId: "red_velvet" | "ninho_frutas_vermelhas" | "ninho_morango") => {
    if (blockedConfigs?.tortaNatalRecheiosEspeciais?.includes(specialId) || blockedConfigs?.recheiosEspeciais?.includes(specialId)) return;

    if (tortaNatalRecheiosTradicionais.length > 0) {
      setRecheioPopupMessage(
        "Não é possível selecionar um Recheio Especial porque você já escolheu Recheio(s) Tradicional(is). Desmarque os recheios tradicionais primeiro para liberar os recheios especiais."
      );
      return;
    }

    if (tortaNatalRecheioEspecial === specialId) {
      setTortaNatalRecheioEspecial("");
      return;
    }

    if (tortaNatalRecheioEspecial && tortaNatalRecheioEspecial !== specialId) {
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
        setTortaNatalRecheioEspecial("");
      } else {
        setTortaNatalRecheioEspecial("red_velvet");
        setTortaNatalRecheiosTradicionais([]);
        setTortaNatalMassa("");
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
        setTortaNatalRecheioEspecial("");
      } else {
        setTortaNatalRecheioEspecial("ninho_frutas_vermelhas");
        setTortaNatalRecheiosTradicionais([]);
      }
      return;
    }

    setTortaNatalRecheioEspecial("ninho_morango");
    setTortaNatalRecheiosTradicionais([]);
  };

  const handleTraditionalRecheioToggle = (val: string) => {
    if (blockedConfigs?.tortaNatalRecheiosTradicionais?.includes(val) || blockedConfigs?.recheiosTradicionais?.includes(val)) return;

    if (tortaNatalRecheioEspecial) {
      setRecheioPopupMessage(
        "Não é possível selecionar Recheios Tradicionais porque um Recheio Especial já está selecionado. Desmarque o recheio especial primeiro para liberar os tradicionais."
      );
      return;
    }

    const alreadySelected = tortaNatalRecheiosTradicionais.includes(val);
    if (alreadySelected) {
      setTortaNatalRecheiosTradicionais(prev => prev.filter(r => r !== val));
    } else {
      if (tortaNatalRecheiosTradicionais.length >= 2) {
        setRecheioPopupMessage(
          "Você só pode escolher no máximo 2 opções em Recheio Tradicional. Desmarque uma das opções selecionadas para escolher outro sabor."
        );
        return;
      }
      setTortaNatalRecheiosTradicionais(prev => [...prev, val]);
    }
  };

  const handleEmpadaoAdicionaisToggle = (val: string, checked: boolean) => {
    if (blockedConfigs?.natalEmpadaoAdicionais?.includes(val) || blockedConfigs?.empadaoAdicionais?.includes(val)) return;
    if (checked) {
      setEmpadaoAdicionais(prev => [...prev, val]);
    } else {
      setEmpadaoAdicionais(prev => prev.filter(a => a !== val));
    }
  };

  // REAL-TIME CALCULATIONS
  const selectedTortaModelObj = NATAL_TORTAS_MODELOS.find(m => m.id === tortaNatalModelo);

  const getBoloGuirlandaPrice = (): number => {
    return boloGuirlandaQtd > 0 ? boloGuirlandaQtd * PRECO_BOLO_GUIRLANDA : 0;
  };

  const getTortaKremosaPrice = (): number => {
    if (!tortaKremosaSabor) return 0;
    return PRECOS_TORTA_KREMOSA[tortaKremosaSabor] || 0;
  };

  const getTortaNatalPrice = (): number => {
    if (!selectedTortaModelObj || !tortaNatalPeso) return 0;
    const pesoOpt = selectedTortaModelObj.opcoesPeso.find(p => p.id === tortaNatalPeso);
    return pesoOpt ? pesoOpt.price : 0;
  };

  const getEmpadaoBasePrice = (): number => {
    if (!empadaoForma) return 0;
    const map = PRECOS_EMPADAO[empadaoForma as keyof typeof PRECOS_EMPADAO];
    if (!map) return 0;
    if (empadaoRecheio && (map as any)[empadaoRecheio]) {
      return (map as any)[empadaoRecheio];
    }
    return map.frango || 0;
  };

  const getEmpadaoAdicionaisPrice = (): number => {
    if (!empadaoForma || empadaoAdicionais.length === 0) return 0;
    const unitPrice = ADICIONAIS_EMPADAO_VAL[empadaoForma as keyof typeof ADICIONAIS_EMPADAO_VAL] || 0;
    return empadaoAdicionais.length * unitPrice;
  };

  const totalGeral =
    getBoloGuirlandaPrice() +
    getTortaKremosaPrice() +
    getTortaNatalPrice() +
    getEmpadaoBasePrice() +
    getEmpadaoAdicionaisPrice();

  // FILE UPLOAD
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

  const isBusinessHoursToOrder = (): boolean => {
    return !isStoreCurrentlyClosed(blockedConfigs).isClosed;
  };

  const validateBeforeCheckout = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nome.trim() || !telefone || !dataRetirada || !horarioRetirada) {
      setGenericError("Os dados de contato (Nome, Telefone, Data e Horário) são de preenchimento obrigatório!");
      return;
    }

    if (blockedConfigs?.dates?.includes(dataRetirada)) {
      setGenericError("A data selecionada não está mais disponível para encomendas. Por favor, escolha outra data.");
      return;
    }

    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs)) {
      setGenericError("O horário selecionado não está disponível para esta data (horário bloqueado). Por favor, escolha outro horário.");
      return;
    }

    const hasBoloGuirlanda = boloGuirlandaQtd > 0;
    const hasTortaKremosa = !!tortaKremosaSabor;
    const hasTortaNatal = !!tortaNatalModelo;
    const hasRabanada = rabanadaQtd > 0;
    const hasEmpadaoOrdered = !!empadaoForma;

    if (!hasBoloGuirlanda && !hasTortaKremosa && !hasTortaNatal && !hasRabanada && !hasEmpadaoOrdered) {
      setGenericError("Por favor selecione pelo menos um item do Cardápio de Natal para realizar a encomenda.");
      return;
    }

    if (blockedConfigs?.natalBlocked) {
      setGenericError("O Cardápio de Pedidos de Natal está temporariamente bloqueado pela administração.");
      return;
    }

    if (hasBoloGuirlanda && blockedConfigs?.boloGuirlandaBlocked) {
      setGenericError("O Bolo Guirlanda está temporariamente bloqueado/esgotado.");
      return;
    }

    if (hasTortaKremosa && blockedConfigs?.tortaKremosaSabores?.includes(tortaKremosaSabor)) {
      setGenericError("O sabor selecionado de Torta Kremosa Salgada está bloqueado/esgotado.");
      return;
    }

    if (hasTortaNatal) {
      if (blockedConfigs?.tortaNatalModelos?.includes(tortaNatalModelo)) {
        setGenericError("O modelo selecionado de Torta de Natal está bloqueado/indisponível.");
        return;
      }
      if (!tortaNatalPeso) {
        setGenericError("Por favor, selecione o tamanho/peso da Torta de Natal escolhida.");
        return;
      }
      if (blockedConfigs?.tortaNatalPesos?.includes(tortaNatalPeso)) {
        setGenericError("O peso selecionado de Torta de Natal está bloqueado/indisponível.");
        return;
      }
      const isRedVelvetActive = tortaNatalRecheioEspecial === "red_velvet";
      if (!isRedVelvetActive && !tortaNatalMassa) {
        setGenericError("Por favor informe a massa da sua Torta de Natal (Branca Amanteigada ou Chocolate).");
        return;
      }
      if (!isRedVelvetActive && (blockedConfigs?.tortaNatalMassas?.includes(tortaNatalMassa) || blockedConfigs?.massas?.includes(tortaNatalMassa))) {
        setGenericError("A massa selecionada está temporariamente indisponível.");
        return;
      }
      if (!tortaNatalRecheioEspecial && tortaNatalRecheiosTradicionais.length === 0) {
        setGenericError("Escolha pelo menos uma opção de recheio (Tradicional ou Especial) para a sua Torta de Natal.");
        return;
      }
      if (tortaNatalRecheioEspecial && (blockedConfigs?.tortaNatalRecheiosEspeciais?.includes(tortaNatalRecheioEspecial) || blockedConfigs?.recheiosEspeciais?.includes(tortaNatalRecheioEspecial))) {
        setGenericError("O recheio especial selecionado está bloqueado pela administração.");
        return;
      }
      if (tortaNatalRecheiosTradicionais.some(r => blockedConfigs?.tortaNatalRecheiosTradicionais?.includes(r) || blockedConfigs?.recheiosTradicionais?.includes(r))) {
        setGenericError("Um dos recheios tradicionais selecionados está bloqueado pela administração.");
        return;
      }
      if (tortaNatalRecheioEspecial && tortaNatalRecheiosTradicionais.length > 0) {
        setGenericError("Não é possível combinar Recheio Tradicional com Recheio Especial na mesma torta.");
        return;
      }
    }

    if (hasRabanada && blockedConfigs?.rabanadaBlocked) {
      setGenericError("As Rabanadas estão temporariamente bloqueadas/esgotadas.");
      return;
    }

    if (hasEmpadaoOrdered) {
      if (blockedConfigs?.natalEmpadaoFormas?.includes(empadaoForma) || blockedConfigs?.empadaoFormas?.includes(empadaoForma)) {
        setGenericError("O formato de Empadão selecionado está bloqueado/esgotado.");
        return;
      }
      if (!empadaoRecheio) {
        setGenericError("Por favor, selecione o sabor do recheio do seu Empadão (Frango Supremo, Carne de Sol ou Camarão Fresco).");
        return;
      }
      if (blockedConfigs?.natalEmpadaoRecheios?.includes(empadaoRecheio) || blockedConfigs?.empadaoRecheios?.includes(empadaoRecheio)) {
        setGenericError("O sabor de Empadão selecionado está bloqueado/esgotado.");
        return;
      }
      if (empadaoAdicionais.some(ad => blockedConfigs?.natalEmpadaoAdicionais?.includes(ad) || blockedConfigs?.empadaoAdicionais?.includes(ad))) {
        setGenericError("Um dos adicionais do Empadão selecionado está bloqueado.");
        return;
      }
    }

    if (totalGeral <= 0) {
      setGenericError("O valor da Rabanada ainda está sob consulta. Para fechar o pedido pelo portal com pagamento de 50%, adicione outro item com valor definido ou consulte nossa equipe no suporte.");
      return;
    }

    if (!comprovante) {
      setShowComprovanteAlertModal(true);
      return;
    }

    const storeClosedCheck = isStoreCurrentlyClosed(blockedConfigs);
    if (storeClosedCheck.isClosed) {
      setGenericError(storeClosedCheck.reason || "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário.");
      return;
    }
    if (!isBusinessHoursToOrder()) {
      setShowHorarioModal(true);
      return;
    }

    setShowConfirmModal(true);
  };

  const handleFinalSubmit = async () => {
    const storeStatusCheck = isStoreCurrentlyClosed(blockedConfigs);
    if (storeStatusCheck.isClosed) {
      setShowConfirmModal(false);
      setGenericError(storeStatusCheck.reason || "A loja está fechada para novas encomendas após as 19:30.");
      return;
    }
    if (blockedConfigs?.natalBlocked) {
      setShowConfirmModal(false);
      setGenericError("O Cardápio de Pedidos de Natal foi bloqueado pela administração.");
      return;
    }
    if (blockedConfigs?.dates?.includes(dataRetirada)) {
      setShowConfirmModal(false);
      setGenericError("A data selecionada acabou de ser bloqueada para novas encomendas. Por favor, escolha outra data.");
      return;
    }
    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs)) {
      setShowConfirmModal(false);
      setGenericError("O horário selecionado foi bloqueado para esta data. Por favor, escolha outro horário.");
      return;
    }
    if (
      (boloGuirlandaQtd > 0 && blockedConfigs?.boloGuirlandaBlocked) ||
      (tortaKremosaSabor && blockedConfigs?.tortaKremosaSabores?.includes(tortaKremosaSabor)) ||
      (tortaNatalModelo && blockedConfigs?.tortaNatalModelos?.includes(tortaNatalModelo)) ||
      (tortaNatalPeso && blockedConfigs?.tortaNatalPesos?.includes(tortaNatalPeso)) ||
      (rabanadaQtd > 0 && blockedConfigs?.rabanadaBlocked) ||
      (empadaoForma && (blockedConfigs?.natalEmpadaoFormas?.includes(empadaoForma) || blockedConfigs?.empadaoFormas?.includes(empadaoForma))) ||
      (empadaoRecheio && (blockedConfigs?.natalEmpadaoRecheios?.includes(empadaoRecheio) || blockedConfigs?.empadaoRecheios?.includes(empadaoRecheio)))
    ) {
      setShowConfirmModal(false);
      setGenericError("Um dos itens selecionados no seu pedido acabou de ser bloqueado pela administração.");
      return;
    }

    setLoading(true);
    const pinString = await supabaseService.generateUniqueNatalProtocol();
    setProtocolo(pinString);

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
        isNatalOrder: true,

        hasBoloGuirlanda: boloGuirlandaQtd > 0,
        boloGuirlandaQtd: boloGuirlandaQtd > 0 ? boloGuirlandaQtd : 0,

        hasTortaKremosa: !!tortaKremosaSabor,
        tortaKremosaSabor: tortaKremosaSabor || null,

        hasTortaNatal: !!tortaNatalModelo && !!tortaNatalPeso,
        tortaNatalModelo: tortaNatalModelo || null,
        tortaNatalPeso: tortaNatalPeso || null,
        tortaNatalMassa: tortaNatalRecheioEspecial === "red_velvet" ? "exclusiva_red_velvet" : (tortaNatalMassa || null),
        tortaNatalRecheiosTradicionais: tortaNatalRecheiosTradicionais || [],
        tortaNatalRecheioEspecial: tortaNatalRecheioEspecial || null,

        hasRabanada: rabanadaQtd > 0,
        rabanadaQtd: rabanadaQtd > 0 ? rabanadaQtd : 0,

        hasEmpadao: !!empadaoForma,
        empadaoForma: empadaoForma || null,
        empadaoRecheio: empadaoRecheio || null,
        empadaoAdicionais: empadaoAdicionais || [],

        receipt_url: receipt_url || comprovanteBase64,
        receipt_base64: receipt_url || comprovanteBase64,
        comprovante_base64: receipt_url || comprovanteBase64,
        comprovante: receipt_url || comprovanteBase64,
        original_file_name: comprovante ? comprovante.name : null,
        stored_file_name: receipt_url ? receipt_url.split("/").pop() : null,
        original_size: optimizationResult ? optimizationResult.originalSize : null,
        compressed_size: optimizationResult ? optimizationResult.finalSize : null,
        compression_percentage: optimizationResult ? optimizationResult.reductionPercentage : null,
        mime_type: comprovante ? comprovante.type : null,
        bucket_name: "comprovantes",
        storage_path: receipt_url || null
      };

      if (supabaseService && supabaseService.isConfigured()) {
        const savedOrder = await supabaseService.createOrder(orderData);
        if (savedOrder && (savedOrder.protocol || savedOrder.protocolo)) {
          setProtocolo(savedOrder.protocol || savedOrder.protocolo);
        }
      }

      setLoading(false);
      setShowConfirmModal(false);
      setShowSuccessModal(true);
      resetEntireOrderForm();
    } catch (err: any) {
      console.error(err);
      setLoading(false);
      setShowConfirmModal(false);
      setGenericError(`Falha ao enviar o pedido para o banco de dados. Motivo: ${err.message}`);
    }
  };

  const resetEntireOrderForm = () => {
    isResettingRef.current = true;
    setNome("");
    setTelefone("");
    setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs));
    setHorarioRetirada("");
    setBoloGuirlandaQtd(0);
    setTortaKremosaSabor("");
    setTortaNatalModelo("");
    setTortaNatalPeso("");
    setTortaNatalMassa("");
    setTortaNatalRecheiosTradicionais([]);
    setTortaNatalRecheioEspecial("");
    setRabanadaQtd(0);
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
    setComprovante(null);
    setOptimizationResult(null);
    setPixCopied(false);
    setRecheioPopupMessage("");
    setGenericError("");

    const fileInput = document.getElementById("natal-hidden-file-input") as HTMLInputElement;
    if (fileInput) fileInput.value = "";

    try {
      localStorage.removeItem("karolicias_draft_natal_v1");
    } catch {}

    setTimeout(() => {
      isResettingRef.current = false;
    }, 400);
  };

  const clearTortaNatal = () => {
    setTortaNatalModelo("");
    setTortaNatalPeso("");
    setTortaNatalMassa("");
    setTortaNatalRecheiosTradicionais([]);
    setTortaNatalRecheioEspecial("");
  };

  const clearEmpadao = () => {
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
  };

  const { isClosed: isStoreEffectivelyClosed, reason: storeClosedReason } = isStoreCurrentlyClosed(blockedConfigs);
  const isNatalMenuBlocked = !!blockedConfigs?.natalBlocked;
  const isFormBlocked = isStoreEffectivelyClosed || isNatalMenuBlocked;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {isFormBlocked && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 text-center space-y-3">
          <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-rose-600" />
          </div>
          <h2 className="text-xl font-black text-rose-950">
            {isNatalMenuBlocked && !isStoreEffectivelyClosed
              ? "Pedidos de Natal Temporariamente Bloqueados"
              : "Sistema Fechado para Novas Encomendas"}
          </h2>
          <p className="text-sm font-semibold text-rose-800 max-w-md mx-auto leading-relaxed">
            {isNatalMenuBlocked && !isStoreEffectivelyClosed
              ? "O Cardápio Especial de Natal está temporariamente pausado pela administração. Em breve retornaremos com novas vagas!"
              : storeClosedReason || "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário. Retornaremos às 08h."}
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

      {!isFormBlocked && (
        <>
          {/* Page Title & Go Back */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              onClick={() => onBackToMenu()}
              className="text-xs font-bold text-gray-600 flex items-center space-x-1.5 hover:bg-pink-100 px-3 py-1.5 rounded-xl transition duration-150 cursor-pointer"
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
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Formulário</span>
              </button>
              <span className="text-[10px] bg-rose-100 border border-rose-200 text-rose-800 px-2.5 py-1 rounded-lg font-black uppercase flex items-center gap-1">
                <TreePine className="w-3 h-3 text-emerald-700" />
                Cardápio Natal
              </span>
            </div>
          </div>

          {/* Festive Header Banner */}
          <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-emerald-800 via-rose-700 to-red-700 text-white shadow-lg border-2 border-amber-300/40 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 bg-amber-300/20 border border-amber-300/40 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-amber-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Cardápio Especial de Natal 🎄</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">Encomendas de Natal Karolícias</h2>
                <p className="text-xs text-rose-100 max-w-xl leading-relaxed">
                  Magia e sabor artesanal para a sua ceia: Bolo Guirlanda, Torta Kremosa Salgada, Tortas Temáticas de Natal, Rabanadas e Empadões.
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 self-start sm:self-center shadow-md">
                <TreePine className="w-7 h-7 text-amber-200" />
              </div>
            </div>
          </div>

          {/* Hero header instructions */}
          <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-3xs space-y-3">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5">
              <Info className="w-4.5 h-4.5 text-pink-500 shrink-0" />
              Como Encomendar Seu Cardápio de Natal
            </h4>
            <ul className="text-[11px] text-gray-600 font-bold space-y-2 pl-1 list-none">
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-pink-500">✓</span>
                <span>Retirada EXCLUSIVA na Cohama (atrás do Mateus Cohama). Não entregamos tortas inteiras!</span>
              </li>
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-pink-500">✓</span>
                <span>Exigido sinal de 50% via PIX para iniciar preparos. Forneça o comprovante anexado ao final do formulário.</span>
              </li>
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-pink-500">✓</span>
                <span>Antecedência de 24h para tradicionais e 48h para recheio especial Red Velvet ou Ninho c/ Frutas.</span>
              </li>
            </ul>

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
                  <p>Como começamos a preparar tudo com antecedência, o valor de 50% da entrada não é reembolsável.</p>
                  <p>
                    Se surgir algum imprevisto, você pode remarcar seu pedido sem problemas, desde que nos avise com pelo menos 48 horas de antecedência, mas no caso de desistência não há reembolso.
                  </p>
                  <p className="font-semibold text-pink-700">
                    Fazemos somente uma alteração na comanda dentro do prazo de até 24h de antecedência.
                  </p>
                </div>
              </details>
            </div>
          </div>

          <form onSubmit={validateBeforeCheckout} className="space-y-6">
            {/* SEÇÃO 1: DADOS DE RETIRADA */}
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
                      className="block w-full px-3.5 py-2 bg-pink-50/60 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none cursor-pointer"
                    >
                      {horariosDisponiveis.length === 0 ? (
                        <option value="">Nenhum horário disponível</option>
                      ) : (
                        horariosDisponiveis.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))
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

            {/* SEÇÃO 2: NOVIDADE - BOLO GUIRLANDA */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
                <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4.5 h-4.5 text-rose-600" />
                  2. Novidade: Bolo Guirlanda
                </h3>
                {boloGuirlandaQtd > 0 && (
                  <button
                    type="button"
                    onClick={() => setBoloGuirlandaQtd(0)}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 rounded-2xl overflow-hidden border border-pink-100 bg-pink-50">
                  <img
                    src="/assets/natal/natal_img_1.jpg"
                    alt="Bolo Guirlanda"
                    className="w-full h-56 sm:h-48 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="sm:col-span-7 space-y-3 text-xs">
                  <div>
                    <span className="inline-block bg-rose-100 text-rose-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-md mb-1">
                      Novidade Natal
                    </span>
                    <h4 className="font-black text-base text-gray-900">Bolo Guirlanda</h4>
                    <p className="text-gray-600 font-medium leading-relaxed mt-1">
                      Delicioso Bolo Matilda com decoração em briganache de chocolate, morangos e brigadeiros.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] font-bold text-gray-700">
                    <span className="bg-pink-50 border border-pink-100 px-2.5 py-1 rounded-lg">Peso médio: Aprox. 1,1kg</span>
                    <span className="bg-pink-50 border border-pink-100 px-2.5 py-1 rounded-lg">Serve em média 6 pessoas</span>
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Valor unitário</span>
                      <span className="text-lg font-black text-pink-600">R$ 180,00</span>
                    </div>

                    {blockedConfigs?.boloGuirlandaBlocked ? (
                      <div className="px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-not-allowed">
                        <Lock className="w-4 h-4 text-rose-600" />
                        <span>Indisponível / Bloqueado</span>
                      </div>
                    ) : boloGuirlandaQtd === 0 ? (
                      <button
                        type="button"
                        onClick={() => setBoloGuirlandaQtd(1)}
                        className="px-4 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Selecionar Bolo Guirlanda</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-pink-50 border border-pink-300 rounded-xl p-1">
                        <button
                          type="button"
                          onClick={() => setBoloGuirlandaQtd(Math.max(0, boloGuirlandaQtd - 1))}
                          className="w-8 h-8 rounded-lg bg-white border border-pink-200 flex items-center justify-center text-pink-700 hover:bg-pink-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 font-black text-pink-800 text-sm">{boloGuirlandaQtd} un</span>
                        <button
                          type="button"
                          onClick={() => setBoloGuirlandaQtd(boloGuirlandaQtd + 1)}
                          className="w-8 h-8 rounded-lg bg-pink-600 text-white flex items-center justify-center hover:bg-pink-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* SEÇÃO 3: TORTA KREMOSA SALGADA */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
                <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                  <ShoppingBag className="w-4.5 h-4.5 text-pink-500" />
                  3. Torta Kremosa Salgada
                </h3>
                {tortaKremosaSabor && (
                  <button
                    type="button"
                    onClick={() => setTortaKremosaSabor("")}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs font-bold text-gray-700">
                <p className="text-[11px] text-gray-600 font-semibold leading-relaxed">
                  22 cm de diâmetro, 3,5cm de altura • Serve em média 8 pessoas. Escolha o sabor abaixo:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: "frango_cremoso",
                      label: "Frango Cremoso",
                      price: 150,
                      img: "/assets/natal/natal_img_2.jpg"
                    },
                    {
                      id: "camarao_cremoso",
                      label: "Camarão Cremoso",
                      price: 180,
                      img: "/assets/natal/natal_img_3.jpg"
                    }
                  ].map((item) => {
                    const isSelected = tortaKremosaSabor === item.id;
                    const isBlocked = !!blockedConfigs?.tortaKremosaSabores?.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isBlocked}
                        onClick={() => !isBlocked && setTortaKremosaSabor(isSelected ? "" : item.id)}
                        className={`border rounded-2xl overflow-hidden text-left transition-all duration-150 flex flex-col relative ${
                          isBlocked
                            ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                            : isSelected
                            ? "bg-pink-50 border-pink-500 ring-2 ring-pink-200 shadow-sm cursor-pointer"
                            : "bg-white border-pink-200 hover:bg-pink-50/20 cursor-pointer"
                        }`}
                      >
                        {isBlocked && (
                          <span className="absolute top-2.5 right-2.5 bg-rose-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                            <Lock className="w-3 h-3" /> Indisponível
                          </span>
                        )}
                        <img
                          src={item.img}
                          alt={`Torta Kremosa ${item.label}`}
                          className="w-full h-44 object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="p-3.5 flex items-center justify-between gap-2">
                          <div>
                            <span className={`block font-black text-sm ${isSelected ? "text-pink-700" : "text-gray-900"}`}>
                              {item.label} {isBlocked ? "(Bloqueado)" : ""}
                            </span>
                            <span className="text-[10px] text-gray-500 font-semibold block mt-0.5">
                              22cm x 3,5cm • ~8 pessoas
                            </span>
                          </div>
                          <span className="text-sm font-black text-pink-600 shrink-0">
                            R$ {item.price},00
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SEÇÃO 4: TORTAS DE NATAL (MODELOS 1 A 4) */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
                <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                  <Cake className="w-4.5 h-4.5 text-pink-500" />
                  4. Tortas Temáticas de Natal
                </h3>
                {tortaNatalModelo && (
                  <button
                    type="button"
                    onClick={clearTortaNatal}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="space-y-5 text-xs font-bold text-gray-700">
                <div>
                  <label className="block mb-2">Escolha o Modelo da sua Torta de Natal:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {NATAL_TORTAS_MODELOS.map((modelo) => {
                      const isSelected = tortaNatalModelo === modelo.id;
                      const isModelBlocked = !!blockedConfigs?.tortaNatalModelos?.includes(modelo.id);
                      const firstAvailablePeso = modelo.opcoesPeso.find(p => !blockedConfigs?.tortaNatalPesos?.includes(p.id))?.id || "";
                      return (
                        <button
                          key={modelo.id}
                          type="button"
                          disabled={isModelBlocked}
                          onClick={() => {
                            if (isModelBlocked) return;
                            if (isSelected) {
                              clearTortaNatal();
                            } else {
                              setTortaNatalModelo(modelo.id);
                              setTortaNatalPeso(firstAvailablePeso);
                            }
                          }}
                          className={`border rounded-2xl overflow-hidden text-left transition-all duration-150 flex flex-col relative ${
                            isModelBlocked
                              ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                              : isSelected
                              ? "bg-pink-50 border-pink-500 ring-2 ring-pink-200 shadow-sm cursor-pointer"
                              : "bg-white border-pink-200 hover:bg-pink-50/20 cursor-pointer"
                          }`}
                        >
                          {isModelBlocked && (
                            <span className="absolute top-2.5 right-2.5 bg-rose-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                              <Lock className="w-3 h-3" /> Indisponível
                            </span>
                          )}
                          <img
                            src={modelo.imagem}
                            alt={modelo.nome}
                            className="w-full h-48 object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                            <div>
                              <span className={`block font-black text-xs leading-snug ${isSelected ? "text-pink-700" : "text-gray-900"}`}>
                                {modelo.nome} {isModelBlocked ? "(Bloqueado)" : ""}
                              </span>
                              <span className="text-[10px] text-gray-500 font-semibold block mt-0.5">
                                {modelo.subtitulo}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {modelo.opcoesPeso.map((p) => {
                                const isWeightOff = !!blockedConfigs?.tortaNatalPesos?.includes(p.id);
                                return (
                                  <span
                                    key={p.id}
                                    className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold border ${
                                      isWeightOff
                                        ? "bg-gray-100 border-gray-200 text-gray-400 line-through"
                                        : "bg-pink-50 border-pink-100 text-pink-700"
                                    }`}
                                  >
                                    {p.label}: R$ {p.price}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedTortaModelObj && (
                  <div className="space-y-5 pt-2 border-t border-pink-100">
                    {/* PESO / TAMANHO DO MODELO SELECIONADO */}
                    <div>
                      <label className="block mb-2 text-pink-700">
                        Selecione o Peso / Tamanho ({selectedTortaModelObj.id}):
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {selectedTortaModelObj.opcoesPeso.map((peso) => {
                          const isWeightBlocked = !!blockedConfigs?.tortaNatalPesos?.includes(peso.id);
                          return (
                            <button
                              key={peso.id}
                              type="button"
                              disabled={isWeightBlocked}
                              onClick={() => !isWeightBlocked && setTortaNatalPeso(peso.id)}
                              className={`p-3 border rounded-xl text-center transition-all duration-150 ${
                                isWeightBlocked
                                  ? "bg-gray-100 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed"
                                  : tortaNatalPeso === peso.id
                                  ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs cursor-pointer"
                                  : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                              }`}
                            >
                              <span className="block font-black text-xs text-neutral-800">
                                {peso.label} {isWeightBlocked ? "(Indisponível)" : ""}
                              </span>
                              <span className="text-[11px] font-black text-pink-600 block mt-0.5">R$ {peso.price},00</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* MASSA */}
                    {tortaNatalRecheioEspecial !== "red_velvet" ? (
                      <div className="space-y-2">
                        <label className="block font-bold text-pink-700">Tipo de Massa de Base (Obrigatório):</label>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { id: "branca", label: "Branca Amanteigada" },
                            { id: "chocolate", label: "Chocolate" }
                          ].map((m) => {
                            const isBlocked = !!(blockedConfigs?.tortaNatalMassas?.includes(m.id) || blockedConfigs?.massas?.includes(m.id));
                            return (
                              <button
                                key={m.id}
                                type="button"
                                disabled={isBlocked}
                                onClick={() => !isBlocked && setTortaNatalMassa(m.id)}
                                className={`px-3 py-2 border rounded-xl font-bold flex-1 transition-all duration-150 text-center ${
                                  tortaNatalMassa === m.id
                                    ? "bg-pink-50 border-pink-500 text-pink-700 cursor-pointer"
                                    : isBlocked
                                    ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                                    : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/20 cursor-pointer"
                                }`}
                              >
                                {m.label} {isBlocked ? "(Sem Estoque)" : ""}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-[11px] font-bold leading-relaxed flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-pink-500 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-pink-700 underline decoration-pink-300">Massa Exclusiva Velvet:</strong> Tortas Red Velvet possuem massa lover velvet amanteigada própria.
                        </span>
                      </div>
                    )}

                    {/* RECHEIOS TRADICIONAIS */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-pink-100 pb-1 gap-2">
                        <label className="block">Recheio Tradicional (Selecione até 2 sabores):</label>
                        {tortaNatalRecheiosTradicionais.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setTortaNatalRecheiosTradicionais([])}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 cursor-pointer shrink-0"
                          >
                            Desmarcar ({tortaNatalRecheiosTradicionais.length}/2)
                          </button>
                        )}
                      </div>

                      {tortaNatalRecheioEspecial && (
                        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-bold flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Recheios tradicionais bloqueados enquanto um Recheio Especial estiver selecionado.</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        {[
                          "Brigadeiro", "Beijinho (coco)", "Brigadeiro branco",
                          "Leite ninho", "Doce de leite", "Cupuaçu",
                          "Ameixa", "Baba de moça", "Castanha de caju", "100% cacau"
                        ].map((item) => {
                          const isChecked = tortaNatalRecheiosTradicionais.includes(item);
                          const isAdminBlocked = !!(blockedConfigs?.tortaNatalRecheiosTradicionais?.includes(item) || blockedConfigs?.recheiosTradicionais?.includes(item));
                          const isLockedBySpecial = !!tortaNatalRecheioEspecial;
                          const isLockedByLimit = !isChecked && tortaNatalRecheiosTradicionais.length >= 2;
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
                                <span className="truncate">{item} {isAdminBlocked ? "(Off)" : ""}</span>
                              </span>
                              {isLockedBySpecial && !isAdminBlocked && (
                                <Lock className="w-3 h-3 text-gray-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* RECHEIOS ESPECIAIS */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-pink-100 pb-1 gap-2">
                        <label className="block">Recheios Especiais Premium (Selecione apenas 1):</label>
                        {tortaNatalRecheioEspecial && (
                          <button
                            type="button"
                            onClick={() => setTortaNatalRecheioEspecial("")}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 cursor-pointer shrink-0"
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
                            desc: "Cesta aveludada de massa vermelha com recheio duplo oficial de cream cheese.",
                            extra: "⏰ Exige 48h de antecedência mínima!"
                          },
                          {
                            id: "ninho_frutas_vermelhas" as const,
                            title: "Ninho com Geleia de Frutas Vermelhas",
                            desc: "Recheio aveludado de ninho com a geleia vermelha e ácida de frutas da casa.",
                            extra: "⏰ Exige 48h de antecedência mínima!"
                          },
                          {
                            id: "ninho_morango" as const,
                            title: "Ninho com Morangos Frescos",
                            desc: "O duplo recheio de ninho com fatias frescas do morango natural.",
                            extra: ""
                          }
                        ].map((sp) => {
                          const isSelected = tortaNatalRecheioEspecial === sp.id;
                          const isAdminBlocked = !!(blockedConfigs?.tortaNatalRecheiosEspeciais?.includes(sp.id) || blockedConfigs?.recheiosEspeciais?.includes(sp.id));
                          const isLocked = isAdminBlocked || tortaNatalRecheiosTradicionais.length > 0 || (!!tortaNatalRecheioEspecial && !isSelected);
                          return (
                            <div
                              key={sp.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleSpecialRecheioClick(sp.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleSpecialRecheioClick(sp.id);
                                }
                              }}
                              className={`p-3 border rounded-xl flex items-start gap-2.5 transition duration-150 ${
                                isSelected
                                  ? "bg-amber-50/50 border-pink-400 font-black cursor-pointer"
                                  : isLocked
                                  ? "bg-gray-50 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed select-none"
                                  : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name="especialTortaNatal"
                                readOnly
                                tabIndex={-1}
                                checked={isSelected}
                                className="accent-pink-600 mt-1 pointer-events-none"
                              />
                              <div className="flex-1 space-y-0.5 text-xs font-bold leading-relaxed">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={isLocked ? "text-gray-500" : "text-neutral-800"}>
                                    {sp.title} {isAdminBlocked ? "(Indisponível)" : ""}
                                  </span>
                                  {isLocked && !isAdminBlocked && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-gray-200/80 text-gray-600 px-2 py-0.5 rounded-md">
                                      <Lock className="w-2.5 h-2.5" /> Bloqueado
                                    </span>
                                  )}
                                </div>
                                <p className="font-normal text-[10px] text-gray-500">{sp.desc}</p>
                                {sp.extra && (
                                  <p className="text-[9px] text-amber-600 font-extrabold uppercase tracking-tight">{sp.extra}</p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO 5: RABANADA */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
                <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                  <Gift className="w-4.5 h-4.5 text-pink-500" />
                  5. Rabanada
                </h3>
                {rabanadaQtd > 0 && (
                  <button
                    type="button"
                    onClick={() => setRabanadaQtd(0)}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 rounded-2xl overflow-hidden border border-pink-100 bg-pink-50">
                  <img
                    src="/assets/natal/natal_img_8.jpg"
                    alt="Rabanada Natalina"
                    className="w-full h-48 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="sm:col-span-7 space-y-3 text-xs">
                  <div>
                    <h4 className="font-black text-base text-gray-900">Porção com 10 Unidades</h4>
                    <p className="text-gray-600 font-medium leading-relaxed mt-1">
                      Rabanadas artesanais tradicionais polvilhadas com açúcar e canela.
                    </p>
                  </div>

                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-bold">
                    Valor sob consulta (preço não informado no PDF do cardápio). Você pode incluí-la junto a outros itens do pedido.
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Porção (10 un)</span>
                      <span className="text-sm font-black text-amber-700">Valor a confirmar</span>
                    </div>

                    {blockedConfigs?.rabanadaBlocked ? (
                      <div className="px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-not-allowed">
                        <Lock className="w-4 h-4 text-rose-600" />
                        <span>Indisponível / Bloqueado</span>
                      </div>
                    ) : rabanadaQtd === 0 ? (
                      <button
                        type="button"
                        onClick={() => setRabanadaQtd(1)}
                        className="px-4 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Adicionar Porção</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-pink-50 border border-pink-300 rounded-xl p-1">
                        <button
                          type="button"
                          onClick={() => setRabanadaQtd(Math.max(0, rabanadaQtd - 1))}
                          className="w-8 h-8 rounded-lg bg-white border border-pink-200 flex items-center justify-center text-pink-700 hover:bg-pink-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 font-black text-pink-800 text-sm">
                          {rabanadaQtd} {rabanadaQtd === 1 ? "porção" : "porções"} ({rabanadaQtd * 10} un)
                        </span>
                        <button
                          type="button"
                          onClick={() => setRabanadaQtd(rabanadaQtd + 1)}
                          className="w-8 h-8 rounded-lg bg-pink-600 text-white flex items-center justify-center hover:bg-pink-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* SEÇÃO 6: EMPADÕES */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <div className="flex items-center justify-between border-b border-pink-100 pb-3 mb-4">
                <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                  <ShoppingBag className="w-4.5 h-4.5 text-pink-500" />
                  6. Empadões
                </h3>
                {empadaoForma && (
                  <button
                    type="button"
                    onClick={clearEmpadao}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="mb-4 rounded-xl border border-pink-100 overflow-hidden">
                <img
                  src="https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg"
                  alt="Empadão Karolícias"
                  className="w-full h-32 object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="space-y-4 text-xs font-bold text-gray-700">
                <div>
                  <label className="block mb-1.5">Formato do Empadão:</label>
                  <div className="flex gap-3">
                    {[
                      { id: "retangular", label: "Retangular (4 pessoas)", sub: "A partir de R$ 90" },
                      { id: "redonda", label: "Redondo Festas (10 pessoas)", sub: "A partir de R$ 150" }
                    ].map((f) => {
                      const isBlocked = !!(blockedConfigs?.natalEmpadaoFormas?.includes(f.id) || blockedConfigs?.empadaoFormas?.includes(f.id));
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => {
                            if (isBlocked) return;
                            setEmpadaoForma(f.id);
                            setEmpadaoRecheio("");
                          }}
                          className={`p-3 border rounded-xl flex-1 text-center transition-all duration-150 ${
                            empadaoForma === f.id
                              ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs cursor-pointer"
                              : isBlocked
                              ? "bg-pink-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                              : "bg-white border-pink-200 text-gray-600 hover:bg-pink-50/10 cursor-pointer"
                          }`}
                        >
                          <span className="block font-black text-neutral-800">{f.label} {isBlocked ? "(Esgotado)" : ""}</span>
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
                          const isBlocked = !!(blockedConfigs?.natalEmpadaoRecheios?.includes(s.id) || blockedConfigs?.empadaoRecheios?.includes(s.id));
                          return (
                            <button
                              key={s.id}
                              type="button"
                              disabled={isBlocked}
                              onClick={() => !isBlocked && setEmpadaoRecheio(s.id)}
                              className={`p-2.5 border rounded-xl text-center transition-all duration-150 ${
                                empadaoRecheio === s.id
                                  ? "bg-pink-50 border-pink-500 text-pink-700 shadow-3xs cursor-pointer"
                                  : isBlocked
                                  ? "bg-gray-100 border-pink-100 text-pink-800/50 opacity-70 cursor-not-allowed"
                                  : "bg-white border-pink-200 text-gray-600 cursor-pointer"
                              }`}
                            >
                              <span className="block text-neutral-800 font-extrabold">{s.label} {isBlocked ? "(Off)" : ""}</span>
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
                          const isBlocked = !!(blockedConfigs?.natalEmpadaoAdicionais?.includes(ad) || blockedConfigs?.empadaoAdicionais?.includes(ad));
                          return (
                            <label
                              key={ad}
                              className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all duration-150 ${
                                isChecked
                                  ? "bg-amber-50/40 border-amber-300 text-neutral-800 font-black"
                                  : isBlocked
                                  ? "bg-white border-pink-200 text-pink-800/50 cursor-not-allowed opacity-70"
                                  : "bg-white border-pink-200 text-gray-600"
                              }`}
                            >
                              <span className="truncate pr-1">{ad} {isBlocked ? "(Off)" : ""}</span>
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

            {/* SEÇÃO 7: COMPROVANTE DE PAGAMENTO E CONFERÊNCIA */}
            <div className="bg-white rounded-3xl p-5 border border-pink-100/50 shadow-sm relative overflow-hidden card-brand">
              <h3 className="font-extrabold text-gray-800 text-sm border-b border-pink-100 pb-3 mb-4 flex items-center gap-1.5">
                <CreditCard className="w-4.5 h-4.5 text-pink-500" />
                7. Comprovante de Pagamento (Entrada de 50%) *
              </h3>

              <div className="space-y-4 text-xs font-bold text-gray-700">
                <p className="text-[11px] text-gray-500 font-bold leading-normal">
                  Chave PIX CNPJ do Karolícias: <strong className="text-pink-600 font-mono">20.359.275/0001-23</strong>. Envie 50% de sinal e anexe seu recibo oficial abaixo:
                </p>

                {/* RESUMO DOS ITENS */}
                <div className="bg-pink-50/70 rounded-2xl p-4 border border-pink-200 space-y-2.5 my-3 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-pink-200/80 pb-2">
                    <span className="text-[11px] font-black text-pink-800 uppercase tracking-wider flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-pink-600" />
                      Conferência do seu Pedido de Natal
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
                        <span className="font-extrabold text-gray-800">{nome} {telefone ? `(${telefone})` : ""}</span>
                      </div>
                    )}
                    {dataRetirada && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 shadow-3xs">
                        <span className="text-[10px] text-gray-500 font-bold block uppercase">Data & Horário de Retirada</span>
                        <span className="font-extrabold text-gray-800">{dataRetirada.split("-").reverse().join("/")} às {horarioRetirada || "A definir"}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs pt-1">
                    {boloGuirlandaQtd > 0 && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">Bolo Guirlanda ({boloGuirlandaQtd}x)</span>
                          <p className="text-[11px] text-gray-600 font-medium">Aprox. 1,1kg • Briganache de chocolate, morangos e brigadeiros</p>
                        </div>
                        <span className="font-black text-pink-600 text-xs">R$ {getBoloGuirlandaPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {tortaKremosaSabor && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Torta Kremosa Salgada • {tortaKremosaSabor === "frango_cremoso" ? "Frango Cremoso" : "Camarão Cremoso"}
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">22cm x 3,5cm • Serve em média 8 pessoas</p>
                        </div>
                        <span className="font-black text-pink-600 text-xs">R$ {getTortaKremosaPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {tortaNatalModelo && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Torta de Natal • {tortaNatalModelo} ({tortaNatalPeso || "A selecionar"})
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">
                            Massa: {tortaNatalRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : (tortaNatalMassa || "A selecionar")} |
                            Recheio: {tortaNatalRecheioEspecial ? tortaNatalRecheioEspecial.replace(/_/g, " ") : (tortaNatalRecheiosTradicionais.join(", ") || "A selecionar")}
                          </p>
                        </div>
                        <span className="font-black text-pink-600 text-xs">R$ {getTortaNatalPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {rabanadaQtd > 0 && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Rabanada ({rabanadaQtd} {rabanadaQtd === 1 ? "porção" : "porções"} • {rabanadaQtd * 10} un)
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">Porção com 10 unidades</p>
                        </div>
                        <span className="font-black text-amber-700 text-xs">A confirmar</span>
                      </div>
                    )}

                    {empadaoForma && (
                      <div className="bg-white p-2.5 rounded-xl border border-pink-100 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Empadão {empadaoForma === "retangular" ? "Retangular" : "Redondo"} • {empadaoRecheio || "A selecionar"}
                          </span>
                          {empadaoAdicionais.length > 0 && (
                            <p className="text-[11px] text-gray-600 font-medium">
                              Adicionais: {empadaoAdicionais.join(", ")} (+R$ {getEmpadaoAdicionaisPrice()})
                            </p>
                          )}
                        </div>
                        <span className="font-black text-pink-600 text-xs">
                          R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}
                        </span>
                      </div>
                    )}

                    {boloGuirlandaQtd === 0 && !tortaKremosaSabor && !tortaNatalModelo && rabanadaQtd === 0 && !empadaoForma && (
                      <p className="text-pink-700 font-semibold italic text-center py-1 bg-white rounded-xl border border-pink-100">
                        Selecione produtos nas seções acima para montar seu pedido de Natal.
                      </p>
                    )}
                  </div>
                </div>

                {/* RESUMO DINÂMICO E QR CODE */}
                <div className="bg-gradient-to-r from-amber-400/5 to-pink-500/5 rounded-3xl p-5 border border-pink-200 flex flex-col md:flex-row items-center justify-between gap-6 my-2">
                  <div className="text-center md:text-left space-y-2.5 flex-1 w-full">
                    <span className="text-[10px] text-pink-700 font-black uppercase tracking-widest block">Valores do Pedido Atual</span>

                    <span className="font-black text-pink-600 text-3xl block leading-none font-sans">
                      R$ {totalGeral.toFixed(2)}
                    </span>

                    <div className="text-[10px] text-gray-600/90 leading-relaxed font-bold font-mono">
                      {totalGeral === 0 ? (
                        <span>Selecione itens com valor definido para calcular o sinal de 50%</span>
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
                        value={generatePixPayload("20359275000123", "Karolicias", "SAO LUIS", (totalGeral * 0.5).toFixed(2))}
                        size={120}
                        level="M"
                        className="rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(generatePixPayload("20359275000123", "Karolicias", "SAO LUIS", (totalGeral * 0.5).toFixed(2)));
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

                {/* DROPZONE COMPROVANTE */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("natal-hidden-file-input")?.click()}
                  className={`border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center gap-2 ${
                    comprovante
                      ? "bg-emerald-50/20 border-emerald-400/70 text-emerald-800"
                      : isDragOver
                      ? "bg-pink-50/30 border-pink-400 text-pink-700 translate-y-[-1px]"
                      : "bg-pink-50/40 border-pink-200 text-gray-600 hover:bg-pink-50 hover:border-pink-300"
                  }`}
                >
                  <input
                    type="file"
                    id="natal-hidden-file-input"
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
                    </div>
                    <button
                      type="button"
                      onClick={() => setComprovante(null)}
                      className="p-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl text-rose-600 transition duration-150 cursor-pointer"
                    >
                      <Trash className="w-4.5 h-4.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <div className="pt-2">
              <button
                type="submit"
                className={`w-full py-4 ${isOptimizing ? "bg-gray-400 cursor-not-allowed" : "bg-pink-600 hover:bg-pink-700 cursor-pointer"} text-white font-black rounded-xl text-sm transition-all duration-150 shadow-md hover:shadow-lg flex items-center justify-center space-x-2`}
                disabled={isOptimizing}
              >
                <Send className="w-4 h-4 text-amber-400" />
                <span>Enviar Pedido de Natal</span>
              </button>
            </div>
          </form>

          {/* CONFIRM MODAL */}
          {showConfirmModal && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-left animate-in zoom-in-95 duration-200">
                <h4 className="text-base font-black border-b border-pink-100 pb-2 mb-3 flex items-center gap-1.5 text-neutral-800">
                  <Check className="w-5 h-5 text-emerald-600" />
                  Revisar Pedido de Natal
                </h4>

                <div className="space-y-3.5 text-xs text-neutral-600 max-h-[300px] overflow-y-auto pr-1">
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">DADOS RETIRANTE</span>
                    <p className="text-neutral-800 font-bold">{nome}</p>
                    <p>Retirada: <strong>{dataRetirada.split("-").reverse().join("/")}</strong> às <strong>{horarioRetirada}</strong></p>
                    <p>Contato: {telefone}</p>
                  </div>

                  {boloGuirlandaQtd > 0 && (
                    <div className="space-y-1 border-t border-pink-100 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">BOLO GUIRLANDA</span>
                        <span className="font-black text-pink-600">R$ {getBoloGuirlandaPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{boloGuirlandaQtd} unidade(s)</p>
                    </div>
                  )}

                  {tortaKremosaSabor && (
                    <div className="space-y-1 border-t border-pink-100 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">TORTA KREMOSA SALGADA</span>
                        <span className="font-black text-pink-600">R$ {getTortaKremosaPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">
                        {tortaKremosaSabor === "frango_cremoso" ? "Frango Cremoso" : "Camarão Cremoso"}
                      </p>
                    </div>
                  )}

                  {tortaNatalModelo && (
                    <div className="space-y-1 border-t border-pink-100 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">TORTA DE NATAL</span>
                        <span className="font-black text-pink-600">R$ {getTortaNatalPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{tortaNatalModelo} • {tortaNatalPeso}</p>
                      <p>Massa: {tortaNatalRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : tortaNatalMassa}</p>
                      <p>Recheio: {tortaNatalRecheioEspecial || tortaNatalRecheiosTradicionais.join(", ")}</p>
                    </div>
                  )}

                  {rabanadaQtd > 0 && (
                    <div className="space-y-1 border-t border-pink-100 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">RABANADA</span>
                        <span className="font-black text-amber-700">A confirmar</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{rabanadaQtd} porção(ões) com 10 unidades</p>
                    </div>
                  )}

                  {empadaoForma && (
                    <div className="space-y-1 border-t border-pink-100 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">EMPADÃO</span>
                        <span className="font-black text-pink-600">
                          R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-neutral-800 font-bold">Forma {empadaoForma === "retangular" ? "Retangular" : "Redonda"} de {empadaoRecheio}</p>
                      {empadaoAdicionais.length > 0 && <p>Adicionais: {empadaoAdicionais.join(", ")}</p>}
                    </div>
                  )}

                  <div className="space-y-1 border-t border-pink-100 pt-2 bg-pink-50/20 p-2.5 rounded-xl border">
                    <span className="text-[10px] text-pink-700 font-black uppercase tracking-wider block">SINAL E TOTAL</span>
                    <p className="text-neutral-800 font-black text-sm">TOTAL: R$ {totalGeral.toFixed(2)}</p>
                    <p className="text-[11px] font-black text-emerald-700">Sinal de Entrada (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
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
                    disabled={loading}
                    className="flex-1 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer flex items-center justify-center space-x-1"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Enviando...</span>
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
                  Para validar seu agendamento de Natal, é obrigatório anexar o comprovante de pagamento de 50% via PIX.
                </p>
                <div className="my-4 p-3.5 bg-pink-100/40 font-semibold text-left text-xs rounded-2xl space-y-1">
                  <p>• <strong>Entrada Requerida:</strong> R$ {(totalGeral * 0.5).toFixed(2)}</p>
                  <p>• <strong>Chave PIX CNPJ:</strong> 20359275000123</p>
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

          {/* RECHEIO CONFLICT POPUP */}
          {recheioPopupMessage && (
            <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 mx-auto select-none border border-amber-200 shadow-sm">
                  <Lock className="w-7 h-7" />
                </div>
                <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Seleção Não Permitida</h4>
                <p className="text-xs text-gray-700 mt-2 leading-relaxed font-medium">{recheioPopupMessage}</p>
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
                <p className="text-xs text-gray-700 mt-2 leading-relaxed">{genericError}</p>
                <button
                  onClick={() => setGenericError("")}
                  className="w-full py-2.5 mt-5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          )}

          {/* FORA DE HORÁRIO MODAL */}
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

          {/* SAME DAY MODAL */}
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

          {/* RED VELVET 48H MODAL */}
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

          {/* NINHO FRUTAS 48H MODAL */}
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

          {/* SUCCESS MODAL */}
          {showSuccessModal && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-100 shadow-sm leading-none">
                  <Check className="w-7 h-7" />
                </div>
                <h4 className="mt-4 text-lg font-black text-gray-900">Pedido de Natal Registrado!</h4>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Sua solicitação de encomenda de Natal foi enviada ao banco de dados com segurança.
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
                    className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black rounded-xl shadow-md transition duration-150 cursor-pointer"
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
                    className="w-full py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-black rounded-xl transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Fazer Novo Pedido de Natal</span>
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
