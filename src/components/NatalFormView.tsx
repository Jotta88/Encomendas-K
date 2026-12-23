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
  TreePine,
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
    imagem: "/assets/natal/torta-modelo-1.jpg",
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
    imagem: "/assets/natal/torta-modelo-2.jpg",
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
    imagem: "/assets/natal/torta-modelo-3.jpg",
    opcoesPeso: [
      { id: "1.6kg", label: "Aprox. 1,6kg", price: 200 },
      { id: "2.6kg", label: "Aprox. 2,6kg", price: 370 }
    ]
  },
  {
    id: "Modelo 4",
    nome: "Modelo 4 - Cobertura em Merengue",
    subtitulo: "Merengue maçaricado com frutas frescas",
    imagem: "/assets/natal/torta-modelo-4.jpg",
    opcoesPeso: [
      { id: "1.3kg", label: "Aprox. 1,3kg", price: 150 },
      { id: "1.8kg", label: "Aprox. 1,8kg", price: 220 }
    ]
  }
];

const NATAL_BOX_TAMANHOS = [
  { id: "M", label: "Em média 1,200 kg" },
  { id: "G", label: "Em média 2,050 kg" }
];

const NATAL_BOX_SABORES = [
  {
    id: "sonho_valsa",
    label: "Sonho de Valsa",
    note: "",
    imagem: "/assets/natal/box-sonho-de-valsa.png"
  },
  {
    id: "ninho_morangos",
    label: "Ninho com morangos",
    note: "",
    imagem: "/assets/natal/box-ninho-morangos.png"
  },
  {
    id: "ouro_branco",
    label: "Ouro Branco",
    note: "",
    imagem: "/assets/natal/box-ouro-branco.png"
  },
  {
    id: "maracuja_choc_branco",
    label: "Maracujá com chocolate branco",
    note: "",
    imagem: "/assets/natal/box-maracuja-chocolate-branco.png"
  },
  {
    id: "delicia_abacaxi",
    label: "Delícia de abacaxi",
    note: "Não leva pedaços e bolo",
    imagem: "/assets/natal/box-delicia-abacaxi.png"
  },
  {
    id: "chocolate_morangos",
    label: "Chocolate com morangos",
    note: "",
    imagem: "/assets/natal/box-chocolate-morangos.png"
  }
];

const EMPADAO_RECHEIO_LABELS: Record<string, string> = {
  frango: "Frango",
  camarao: "Camarão",
  carne_sol: "Carne de sol"
};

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
  const [tortaKremosaAdicionais, setTortaKremosaAdicionais] = useState<string[]>(draft?.tortaKremosaAdicionais || []);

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
  const [showHorarioModal, setShowHorarioModal] = useState(false);
  const [showRedVelvetModal, setShowRedVelvetModal] = useState(false);
  const [showNinhoFrutasModal, setShowNinhoFrutasModal] = useState(false);
  const [showSameDayModal, setShowSameDayModal] = useState(false);
  const [recheioPopupMessage, setRecheioPopupMessage] = useState("");
  const [genericError, setGenericError] = useState("");
  const [pixCopied, setPixCopied] = useState(false);

  const [redVelvetDataMin, setRedVelvetDataMin] = useState("");
  const [ninhoFrutasDataMin, setNinhoFrutasDataMin] = useState("");

  // PRICING TABLES FROM UPDATED CARDAPIO
  const PRECO_BOLO_GUIRLANDA = 180;
  const PRECOS_TORTA_KREMOSA: Record<string, number> = {
    frango_cremoso: 150,
    camarao_cremoso: 180
  };
  const PRECO_TORTA_KREMOSA_ADICIONAL = 5;
  const PRECO_RABANADA = 80;
  const PRECOS_EMPADAO = {
    retangular: { frango: 90, carne_sol: 120, camarao: 140 },
    redonda: { frango: 150, carne_sol: 180, camarao: 180 }
  };
  const ADICIONAIS_EMPADAO_VAL = {
    retangular: 5,
    redonda: 15
  };
  const PRECOS_NATAL_BOX: Record<string, { M: number; G: number }> = {
    ninho_morangos: { M: 240, G: 340 },
    chocolate_morangos: { M: 240, G: 340 },
    sonho_valsa: { M: 240, G: 340 },
    ouro_branco: { M: 240, G: 340 },
    delicia_abacaxi: { M: 220, G: 320 },
    maracuja_choc_branco: { M: 220, G: 320 }
  };

  const isEmpadaoAdicionalBlocked = (ad: string): boolean => {
    const aliases: Record<string, string[]> = {
      Requeijão: ["Requeijão", "Requeijão Cremoso"],
      Azeitona: ["Azeitona", "Azeitonas"],
      "Cream Cheese": ["Cream Cheese"],
      Passas: ["Passas"]
    };
    const checks = aliases[ad] || [ad];
    return checks.some(
      (name) => !!blockedConfigs?.natalEmpadaoAdicionais?.includes(name) || !!blockedConfigs?.empadaoAdicionais?.includes(name)
    );
  };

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

  // Real-time enforcement: clear any selected Natal item if blocked by Admin
  useEffect(() => {
    if (!blockedConfigs) return;
    if (blockedConfigs.boloGuirlandaBlocked && boloGuirlandaQtd > 0) {
      setBoloGuirlandaQtd(0);
    }
    if (tortaKremosaSabor && blockedConfigs.tortaKremosaSabores?.includes(tortaKremosaSabor)) {
      setTortaKremosaSabor("");
      setTortaKremosaAdicionais([]);
    }
    if (tortaKremosaAdicionais.length > 0) {
      const filteredKremosa = tortaKremosaAdicionais.filter(
        ad => !blockedConfigs.tortaKremosaAdicionais?.includes(ad)
      );
      if (filteredKremosa.length !== tortaKremosaAdicionais.length) {
        setTortaKremosaAdicionais(filteredKremosa);
      }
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
        ad => !isEmpadaoAdicionalBlocked(ad)
      );
      if (filteredAds.length !== empadaoAdicionais.length) {
        setEmpadaoAdicionais(filteredAds);
      }
    }
    if (natalBoxTamanho && blockedConfigs.natalBoxTamanhos?.includes(natalBoxTamanho)) {
      setNatalBoxTamanho("");
      setNatalBoxSabor("");
    }
    if (natalBoxSabor && blockedConfigs.natalBoxSabores?.includes(natalBoxSabor)) {
      setNatalBoxSabor("");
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
      empadaoForma ||
      natalBoxTamanho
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
      tortaKremosaAdicionais,
      tortaNatalModelo,
      tortaNatalPeso,
      tortaNatalMassa,
      tortaNatalRecheiosTradicionais,
      tortaNatalRecheioEspecial,
      rabanadaQtd,
      empadaoForma,
      empadaoRecheio,
      empadaoAdicionais,
      natalBoxTamanho,
      natalBoxSabor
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
    tortaKremosaAdicionais,
    tortaNatalModelo,
    tortaNatalPeso,
    tortaNatalMassa,
    tortaNatalRecheiosTradicionais,
    tortaNatalRecheioEspecial,
    rabanadaQtd,
    empadaoForma,
    empadaoRecheio,
    empadaoAdicionais,
    natalBoxTamanho,
    natalBoxSabor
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
    if (!val) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs, true);
      e.target.value = nextValid;
      setDataRetirada(nextValid);
      return;
    }

    const { dateStr: hojeStr } = getBrasiliaTime();
    if (val <= hojeStr) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs, true);
      e.target.value = nextValid;
      setShowSameDayModal(true);
      setDataRetirada(nextValid);
      return;
    }

    const enforce1930 = blockedConfigs?.closeAfter19 !== false;
    if (enforce1930 && isPast1930Brasilia()) {
      const amanhaStr = getTomorrowBrasiliaDate();
      if (val <= amanhaStr) {
        const nextValid = getNextAvailableRetrievalDate(blockedConfigs, true);
        e.target.value = nextValid;
        setGenericError(
          `Após as 19h30, não é mais possível fazer pedidos de Natal para o dia posterior (${amanhaStr.split("-").reverse().join("/")}). Os pedidos agora estão liberados para datas a partir de ${nextValid.split("-").reverse().join("/")}.`
        );
        setDataRetirada(nextValid);
        return;
      }
    }

    if (isDateFullyBlocked(val, blockedConfigs, true)) {
      const nextValid = getNextAvailableRetrievalDate(blockedConfigs, true);
      e.target.value = nextValid;
      setGenericError("A data selecionada está indisponível para retiradas de encomendas de Natal!");
      setDataRetirada(nextValid);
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

  const handleTortaKremosaAdicionaisToggle = (val: string, checked: boolean) => {
    if (blockedConfigs?.tortaKremosaAdicionais?.includes(val)) return;
    if (checked) {
      setTortaKremosaAdicionais(prev => (prev.includes(val) ? prev : [...prev, val]));
    } else {
      setTortaKremosaAdicionais(prev => prev.filter(a => a !== val));
    }
  };

  const handleEmpadaoAdicionaisToggle = (val: string, checked: boolean) => {
    if (isEmpadaoAdicionalBlocked(val)) return;
    if (checked) {
      setEmpadaoAdicionais(prev => (prev.includes(val) ? prev : [...prev, val]));
    } else {
      setEmpadaoAdicionais(prev => prev.filter(a => a !== val));
    }
  };

  // REAL-TIME CALCULATIONS
  const selectedTortaModelObj = NATAL_TORTAS_MODELOS.find(m => m.id === tortaNatalModelo);

  const getBoloGuirlandaPrice = (): number => {
    return boloGuirlandaQtd > 0 ? boloGuirlandaQtd * PRECO_BOLO_GUIRLANDA : 0;
  };

  const getTortaKremosaAdicionaisPrice = (): number => {
    if (!tortaKremosaSabor || tortaKremosaAdicionais.length === 0) return 0;
    return tortaKremosaAdicionais.length * PRECO_TORTA_KREMOSA_ADICIONAL;
  };

  const getTortaKremosaPrice = (): number => {
    if (!tortaKremosaSabor) return 0;
    return (PRECOS_TORTA_KREMOSA[tortaKremosaSabor] || 0) + getTortaKremosaAdicionaisPrice();
  };

  const getTortaNatalPrice = (): number => {
    if (!selectedTortaModelObj || !tortaNatalPeso) return 0;
    const pesoOpt = selectedTortaModelObj.opcoesPeso.find(p => p.id === tortaNatalPeso);
    return pesoOpt ? pesoOpt.price : 0;
  };

  const getRabanadaPrice = (): number => {
    return rabanadaQtd > 0 ? rabanadaQtd * PRECO_RABANADA : 0;
  };

  const getEmpadaoBasePrice = (): number => {
    if (!empadaoForma || !empadaoRecheio) return 0;
    const map = PRECOS_EMPADAO[empadaoForma as keyof typeof PRECOS_EMPADAO];
    if (!map) return 0;
    return (map as any)[empadaoRecheio] || 0;
  };

  const getEmpadaoAdicionaisPrice = (): number => {
    if (!empadaoForma || empadaoAdicionais.length === 0) return 0;
    const unitPrice = ADICIONAIS_EMPADAO_VAL[empadaoForma as keyof typeof ADICIONAIS_EMPADAO_VAL] || 0;
    return empadaoAdicionais.length * unitPrice;
  };

  const getNatalBoxPrice = (): number => {
    if (!natalBoxTamanho || !natalBoxSabor) return 0;
    const prices = PRECOS_NATAL_BOX[natalBoxSabor];
    if (!prices) return 0;
    return natalBoxTamanho === "G" ? prices.G : natalBoxTamanho === "M" ? prices.M : 0;
  };

  const totalGeral =
    getBoloGuirlandaPrice() +
    getTortaKremosaPrice() +
    getTortaNatalPrice() +
    getRabanadaPrice() +
    getEmpadaoBasePrice() +
    getEmpadaoAdicionaisPrice() +
    getNatalBoxPrice();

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
    return !isStoreCurrentlyClosed(blockedConfigs, true).isClosed;
  };

  const validateBeforeCheckout = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nome.trim() || !telefone || !dataRetirada || !horarioRetirada) {
      setGenericError("Os dados de contato (Nome, Telefone, Data e Horário) são de preenchimento obrigatório!");
      return;
    }

    if (isDateFullyBlocked(dataRetirada, blockedConfigs, true)) {
      setGenericError("A data selecionada não está mais disponível para encomendas de Natal. Por favor, escolha outra data.");
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs, true));
      return;
    }

    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs, true)) {
      setGenericError("O horário selecionado para esta data foi bloqueado pela administração. Por favor, escolha outro horário disponível.");
      return;
    }

    const hasBoloGuirlanda = boloGuirlandaQtd > 0;
    const hasTortaKremosa = !!tortaKremosaSabor;
    const hasTortaNatal = !!tortaNatalModelo;
    const hasRabanada = rabanadaQtd > 0;
    const hasEmpadaoOrdered = !!empadaoForma;
    const hasNatalBoxOrdered = !!natalBoxTamanho;

    if (!hasBoloGuirlanda && !hasTortaKremosa && !hasTortaNatal && !hasRabanada && !hasEmpadaoOrdered && !hasNatalBoxOrdered) {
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

    if (hasTortaKremosa) {
      if (blockedConfigs?.tortaKremosaSabores?.includes(tortaKremosaSabor)) {
        setGenericError("O sabor selecionado de Torta Kremosa Salgada está bloqueado/esgotado.");
        return;
      }
      if (tortaKremosaAdicionais.some(ad => blockedConfigs?.tortaKremosaAdicionais?.includes(ad))) {
        setGenericError("Um dos adicionais selecionados na Torta Kremosa Salgada está bloqueado.");
        return;
      }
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
        setGenericError("A categoria de Empadão selecionada está bloqueada/esgotada.");
        return;
      }
      if (!empadaoRecheio) {
        setGenericError("Por favor, selecione o sabor do recheio do seu Empadão (Frango, Camarão ou Carne de sol).");
        return;
      }
      if (blockedConfigs?.natalEmpadaoRecheios?.includes(empadaoRecheio) || blockedConfigs?.empadaoRecheios?.includes(empadaoRecheio)) {
        setGenericError("O sabor de Empadão selecionado está bloqueado/esgotado.");
        return;
      }
      if (empadaoAdicionais.some(ad => isEmpadaoAdicionalBlocked(ad))) {
        setGenericError("Um dos adicionais do Empadão selecionado está bloqueado.");
        return;
      }
    }

    if (hasNatalBoxOrdered) {
      if (blockedConfigs?.natalBoxTamanhos?.includes(natalBoxTamanho)) {
        setGenericError("O tamanho selecionado de Sobremesas Box está bloqueado/esgotado.");
        return;
      }
      if (!natalBoxSabor) {
        setGenericError("Por favor, selecione o sabor da sua Sobremesa Box na seção Sobremesas Box.");
        return;
      }
      if (blockedConfigs?.natalBoxSabores?.includes(natalBoxSabor)) {
        setGenericError("O sabor selecionado de Sobremesas Box está bloqueado/esgotado.");
        return;
      }
    }

    if (totalGeral <= 0) {
      setGenericError("Por favor selecione pelo menos um produto com valor definido para finalizar seu pedido.");
      return;
    }

    if (!comprovante) {
      setShowComprovanteAlertModal(true);
      return;
    }

    const storeClosedCheck = isStoreCurrentlyClosed(blockedConfigs, true);
    if (storeClosedCheck.isClosed) {
      setGenericError(storeClosedCheck.reason || "O Cardápio de Pedidos de Natal está temporariamente bloqueado pela administração.");
      return;
    }
    if (!isBusinessHoursToOrder()) {
      setShowHorarioModal(true);
      return;
    }

    setShowConfirmModal(true);
  };

  const handleFinalSubmit = async () => {
    const storeStatusCheck = isStoreCurrentlyClosed(blockedConfigs, true);
    if (storeStatusCheck.isClosed) {
      setShowConfirmModal(false);
      setGenericError(storeStatusCheck.reason || "O Cardápio de Pedidos de Natal foi bloqueado pela administração.");
      return;
    }
    if (blockedConfigs?.natalBlocked) {
      setShowConfirmModal(false);
      setGenericError("O Cardápio de Pedidos de Natal foi bloqueado pela administração.");
      return;
    }
    if (isDateFullyBlocked(dataRetirada, blockedConfigs, true)) {
      setShowConfirmModal(false);
      setGenericError("A data selecionada acabou de ser bloqueada para novas encomendas de Natal. Por favor, escolha outra data.");
      setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs, true));
      return;
    }
    if (isSlotBlocked(dataRetirada, horarioRetirada, blockedConfigs, true)) {
      setShowConfirmModal(false);
      setGenericError("O horário selecionado acabou de ser bloqueado para novas encomendas de Natal. Por favor, escolha outro horário.");
      return;
    }
    if (
      (boloGuirlandaQtd > 0 && blockedConfigs?.boloGuirlandaBlocked) ||
      (tortaKremosaSabor && blockedConfigs?.tortaKremosaSabores?.includes(tortaKremosaSabor)) ||
      (tortaKremosaAdicionais.some(ad => blockedConfigs?.tortaKremosaAdicionais?.includes(ad))) ||
      (tortaNatalModelo && blockedConfigs?.tortaNatalModelos?.includes(tortaNatalModelo)) ||
      (tortaNatalPeso && blockedConfigs?.tortaNatalPesos?.includes(tortaNatalPeso)) ||
      (rabanadaQtd > 0 && blockedConfigs?.rabanadaBlocked) ||
      (empadaoForma && (blockedConfigs?.natalEmpadaoFormas?.includes(empadaoForma) || blockedConfigs?.empadaoFormas?.includes(empadaoForma))) ||
      (empadaoRecheio && (blockedConfigs?.natalEmpadaoRecheios?.includes(empadaoRecheio) || blockedConfigs?.empadaoRecheios?.includes(empadaoRecheio))) ||
      (empadaoAdicionais.some(ad => isEmpadaoAdicionalBlocked(ad))) ||
      (natalBoxTamanho && blockedConfigs?.natalBoxTamanhos?.includes(natalBoxTamanho)) ||
      (natalBoxSabor && blockedConfigs?.natalBoxSabores?.includes(natalBoxSabor))
    ) {
      setShowConfirmModal(false);
      setGenericError("Um dos itens selecionados no seu pedido acabou de ser bloqueado pela administração.");
      return;
    }
    if (totalGeral <= 0) {
      setShowConfirmModal(false);
      setGenericError("Não é possível finalizar o pedido sem valor total definido.");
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
        tortaKremosaAdicionais: tortaKremosaSabor ? tortaKremosaAdicionais : [],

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

        hasNatalBox: !!natalBoxTamanho && !!natalBoxSabor,
        natalBoxTamanho: natalBoxTamanho || null,
        natalBoxSabor: natalBoxSabor || null,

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
    setDataRetirada(getNextAvailableRetrievalDate(blockedConfigs, true));
    setHorarioRetirada("");
    setBoloGuirlandaQtd(0);
    setTortaKremosaSabor("");
    setTortaKremosaAdicionais([]);
    setTortaNatalModelo("");
    setTortaNatalPeso("");
    setTortaNatalMassa("");
    setTortaNatalRecheiosTradicionais([]);
    setTortaNatalRecheioEspecial("");
    setRabanadaQtd(0);
    setEmpadaoForma("");
    setEmpadaoRecheio("");
    setEmpadaoAdicionais([]);
    setNatalBoxTamanho("");
    setNatalBoxSabor("");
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

  const clearTortaKremosa = () => {
    setTortaKremosaSabor("");
    setTortaKremosaAdicionais([]);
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

  const clearNatalBox = () => {
    setNatalBoxTamanho("");
    setNatalBoxSabor("");
  };

  const { isClosed: isNatalEffectivelyClosed, reason: natalClosedReason } = isStoreCurrentlyClosed(blockedConfigs, true);
  const isNatalMenuBlocked = isNatalEffectivelyClosed || !!blockedConfigs?.natalBlocked;
  const isFormBlocked = isNatalMenuBlocked;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {isFormBlocked && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 text-center space-y-3">
          <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-rose-600" />
          </div>
          <h2 className="text-xl font-black text-rose-950">
            {blockedConfigs?.natalBlocked ? "Pedidos de Natal Temporariamente Bloqueados" : "Sistema Fechado para Pedidos de Natal"}
          </h2>
          <p className="text-sm font-semibold text-rose-800 max-w-md mx-auto leading-relaxed">
            {natalClosedReason || "O Cardápio Especial de Natal está temporariamente pausado pela administração. Em breve retornaremos com novas vagas!"}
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
              className="text-xs font-bold text-[#1a3d28] flex items-center space-x-1.5 hover:bg-[#fdeef3] px-3 py-1.5 rounded-xl transition duration-150 cursor-pointer border border-transparent hover:border-[#c8993a]/40"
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
                className="text-xs font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1 shadow-3xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Formulário</span>
              </button>
              <span className="text-[10px] bg-[#1a3d28] border border-[#c8993a] text-[#e5c678] px-3 py-1 rounded-lg font-black uppercase flex items-center gap-1.5 shadow-xs">
                <img src="/assets/natal-theme/web/02-estrela.webp" alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 object-contain" />
                Cardápio Natal
              </span>
            </div>
          </div>

          {/* Festive Header Banner */}
          <div className="rounded-3xl natal-pine-bg text-white shadow-xl border-2 border-[#c8993a] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-[#122b1c]/90 via-[#1a3d28]/80 to-[#122b1c]/90 pointer-events-none" />
            <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
              <div className="space-y-2.5 max-w-xl">
                <div className="inline-flex items-center gap-2 bg-white/12 backdrop-blur-xs border border-[#c8993a]/60 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-[#e5c678]">
                  <img src="/assets/natal-theme/web/02-estrela.webp" alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 object-contain" />
                  <span>Cardápio Especial de Natal</span>
                </div>
                <div className="pt-0.5">
                  <img
                    src="/assets/natal-theme/web/18-nome-karolicias.webp"
                    alt="Karolícias"
                    referrerPolicy="no-referrer"
                    className="h-8 sm:h-10 w-auto object-contain mb-1.5 drop-shadow"
                  />
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">Encomendas de Natal Karolícias</h2>
                </div>
                <p className="text-xs text-[#fde2ea] leading-relaxed font-medium">
                  Magia e sabor artesanal para a sua ceia: Bolo Guirlanda, Torta Kremosa Salgada, Tortas Temáticas de Natal, Rabanadas, Empadões e Sobremesas Box.
                </p>
              </div>

              {/* Composição visual natalina com imagens do Drive */}
              <div className="flex items-center justify-center sm:justify-end gap-2.5 shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 border border-[#c8993a]/50 p-1.5 flex items-center justify-center shadow-md backdrop-blur-xs">
                  <img
                    src="/assets/natal-theme/web/frase-3d.webp"
                    alt="O amor tem memória. E tem sabor."
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow"
                  />
                </div>
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 border border-[#c8993a]/50 p-1.5 flex items-center justify-center shadow-md backdrop-blur-xs">
                  <img
                    src="/assets/natal-theme/web/15-arvore-decorada.webp"
                    alt="Árvore Natalina Karolícias"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow"
                  />
                </div>
                <div className="hidden sm:flex w-24 h-24 rounded-2xl bg-white/10 border border-[#c8993a]/50 p-1.5 items-center justify-center shadow-md backdrop-blur-xs">
                  <img
                    src="/assets/natal-theme/web/16-gondola.webp"
                    alt="Vitrine de Presentes Karolícias"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow"
                  />
                </div>
              </div>
            </div>
            <div className="h-1.5 w-full natal-stripes-bar relative z-10" />
          </div>

          {/* Hero header instructions */}
          <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm space-y-3 relative overflow-hidden card-brand">
            <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
            <h4 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2 pt-1">
              <Info className="w-4.5 h-4.5 text-[#c8993a] shrink-0" />
              Como Encomendar Seu Cardápio de Natal
            </h4>
            <ul className="text-[11px] text-gray-600 font-bold space-y-2 pl-1 list-none">
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-[#1a3d28] font-black">✓</span>
                <span>Retirada EXCLUSIVA na Cohama (atrás do Mateus Cohama). Não entregamos tortas inteiras!</span>
              </li>
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-[#1a3d28] font-black">✓</span>
                <span>Exigido sinal de 50% via PIX para iniciar preparos. Forneça o comprovante anexado ao final do formulário.</span>
              </li>
              <li className="flex items-start gap-1.5 leading-relaxed">
                <span className="text-[#1a3d28] font-black">✓</span>
                <span>Antecedência de 24h para tradicionais e 48h para recheio especial Red Velvet ou Ninho c/ Frutas.</span>
              </li>
            </ul>

            <div className="pt-2 border-t border-[#c8993a]/25">
              <details className="group rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/30 p-3 text-xs">
                <summary className="font-extrabold text-[#1a3d28] cursor-pointer list-none flex items-center justify-between select-none">
                  <span className="flex items-center gap-1.5">
                    <span>⚠️</span>
                    <span>Política de Agendamento, Cancelamentos e Alterações</span>
                  </span>
                  <span className="text-[#e84878] text-[10px] group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <div className="mt-3 space-y-2 text-[11px] text-gray-600 leading-relaxed font-medium">
                  <p className="font-bold text-gray-800">
                    Para que tudo saia perfeito, gostaria de reforçar nossa política de agendamento:
                  </p>
                  <p>Como começamos a preparar tudo com antecedência, o valor de 50% da entrada não é reembolsável.</p>
                  <p>
                    Se surgir algum imprevisto, você pode remarcar seu pedido sem problemas, desde que nos avise com pelo menos 48 horas de antecedência, mas no caso de desistência não há reembolso.
                  </p>
                  <p className="font-semibold text-[#1a3d28]">
                    Fazemos somente uma alteração na comanda dentro do prazo de até 24h de antecedência.
                  </p>
                </div>
              </details>
            </div>
          </div>

          <form onSubmit={validateBeforeCheckout} className="space-y-6">
            {/* SEÇÃO 1: DADOS DE RETIRADA */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 mb-4 pt-1 flex items-center gap-2">
                <img src="/assets/natal-theme/web/14-enfeite-k.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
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
                      className="block w-full px-3.5 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28]"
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
                      className="block w-full px-3.5 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1.5">Data de Retirada *</label>
                    <input
                      type="date"
                      required
                      min={getNextAvailableRetrievalDate(blockedConfigs, true)}
                      value={dataRetirada}
                      onChange={validateDateRetrieval}
                      className="block w-full px-3.5 py-2 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28]"
                    />
                  </div>

                  <div>
                    <label className="block mb-1.5">Horário da Retirada *</label>
                    <select
                      required
                      value={horarioRetirada}
                      onChange={(e) => setHorarioRetirada(e.target.value)}
                      className="block w-full px-3.5 py-2 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] cursor-pointer"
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
                    <span>A data selecionada não possui horários disponíveis para retirada. Por favor, selecione outra data disponível.</span>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO 2: NOVIDADE - BOLO GUIRLANDA */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/17-guirlanda.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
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

              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3.5 sm:gap-5">
                  <ProductImageThumbnail
                    src="/assets/natal/bolo-guirlanda.jpg"
                    alt="Bolo Guirlanda"
                    caption="Novidade: Bolo Guirlanda"
                    subcaption="Bolo Matilda com briganache de chocolate, morangos e brigadeiros • ~1,1kg • Serve ~6 pessoas • R$ 180,00"
                    aspectClass="aspect-[2/3]"
                    sizeClass="w-[96px] sm:w-[118px] md:w-[128px]"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <span className="inline-block bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/50 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md">
                      Novidade Natal
                    </span>
                    <h4 className="font-black text-base text-[#1a3d28] leading-snug">Bolo Guirlanda</h4>
                    <p className="text-gray-600 font-medium leading-relaxed">
                      Delicioso bolo Matilda com decoração em briganache de chocolate, morangos e brigadeiros.
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] sm:text-[11px] font-bold text-gray-700 pt-0.5">
                      <span className="bg-[#fcf7f5] border border-[#c8993a]/35 px-2.5 py-1 rounded-lg">Peso médio: Aprox. 1,1kg</span>
                      <span className="bg-[#fcf7f5] border border-[#c8993a]/35 px-2.5 py-1 rounded-lg">Serve em média 6 pessoas</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#c8993a]/25 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase block">Valor unitário</span>
                    <span className="text-lg font-black text-[#1a3d28]">R$ 180,00</span>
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
                      className="px-4 py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 text-[#e5c678]" />
                      <span>Selecionar Bolo Guirlanda</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 bg-[#fcf7f5] border border-[#c8993a]/70 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setBoloGuirlandaQtd(Math.max(0, boloGuirlandaQtd - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-[#c8993a]/40 flex items-center justify-center text-[#1a3d28] hover:bg-[#fdeef3] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-black text-[#1a3d28] text-sm">{boloGuirlandaQtd} un</span>
                      <button
                        type="button"
                        onClick={() => setBoloGuirlandaQtd(boloGuirlandaQtd + 1)}
                        className="w-8 h-8 rounded-lg bg-[#1a3d28] text-white flex items-center justify-center hover:bg-[#122b1c] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#e5c678]" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SEÇÃO 3: TORTA KREMOSA SALGADA */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/11-enfeite-bola.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
                  3. Torta Kremosa Salgada
                </h3>
                {tortaKremosaSabor && (
                  <button
                    type="button"
                    onClick={clearTortaKremosa}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs font-bold text-gray-700">
                <p className="text-[11px] text-gray-600 font-semibold leading-relaxed">
                  22 cm de diâmetro, 3,5 cm de altura • Serve em média 8 pessoas. Escolha o sabor abaixo:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: "frango_cremoso",
                      label: "Frango Cremoso",
                      price: 150,
                      img: "/assets/natal/torta-kremosa-salgada.jpg"
                    },
                    {
                      id: "camarao_cremoso",
                      label: "Camarão Cremoso",
                      price: 180,
                      img: "/assets/natal/torta-kremosa-camarao.jpg"
                    }
                  ].map((item) => {
                    const isSelected = tortaKremosaSabor === item.id;
                    const isBlocked = !!blockedConfigs?.tortaKremosaSabores?.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={isBlocked ? -1 : 0}
                        aria-disabled={isBlocked}
                        aria-pressed={isSelected}
                        onClick={() => {
                          if (isBlocked) return;
                          if (isSelected) {
                            clearTortaKremosa();
                          } else {
                            setTortaKremosaSabor(item.id);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (isBlocked) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (isSelected) {
                              clearTortaKremosa();
                            } else {
                              setTortaKremosaSabor(item.id);
                            }
                          }
                        }}
                        className={`border rounded-2xl p-3 text-left transition-all duration-150 flex items-center gap-3.5 relative ${
                          isBlocked
                            ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                            : isSelected
                            ? "bg-[#1a3d28]/5 border-[#1a3d28] ring-2 ring-[#c8993a]/45 shadow-sm cursor-pointer"
                            : "bg-white border-[#c8993a]/35 hover:bg-[#fcf7f5] cursor-pointer"
                        }`}
                      >
                        <ProductImageThumbnail
                          src={item.img}
                          alt={`Torta Kremosa ${item.label}`}
                          caption={`Torta Kremosa Salgada • ${item.label}`}
                          subcaption={`22cm x 3,5cm • ~8 pessoas • R$ ${item.price},00`}
                          aspectClass="aspect-[3/4]"
                          sizeClass="w-[88px] sm:w-[104px] md:w-[114px]"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className={`block font-black text-sm leading-tight ${isSelected ? "text-[#1a3d28]" : "text-gray-900"}`}>
                              {item.label}
                            </span>
                            {isBlocked ? (
                              <span className="shrink-0 bg-rose-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> Off
                              </span>
                            ) : isSelected ? (
                              <span className="shrink-0 bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/60 text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Selecionado
                              </span>
                            ) : null}
                          </div>
                          <span className="text-[10px] text-gray-500 font-semibold block">
                            22cm x 3,5cm • ~8 pessoas
                          </span>
                          <div className="pt-0.5">
                            <span className="inline-block text-sm font-black text-[#1a3d28]">
                              R$ {item.price},00
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {tortaKremosaSabor && (
                  <div className="space-y-2 pt-2 border-t border-[#c8993a]/25">
                    <label className="block text-[#1a3d28]">Adicionais Opcionais (+R$ 5,00 cada):</label>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {["Azeitona", "Passas"].map((ad) => {
                        const isChecked = tortaKremosaAdicionais.includes(ad);
                        const isBlocked = !!blockedConfigs?.tortaKremosaAdicionais?.includes(ad);
                        return (
                          <label
                            key={ad}
                            className={`p-2.5 border rounded-xl flex items-center justify-between transition-all duration-150 ${
                              isChecked
                                ? "bg-[#fcf7f5] border-[#c8993a] text-[#1a3d28] font-black cursor-pointer"
                                : isBlocked
                                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-70"
                                : "bg-white border-[#c8993a]/35 text-gray-700 hover:bg-[#fcf7f5] cursor-pointer"
                            }`}
                          >
                            <span className="truncate pr-1">
                              {ad} (+R$ 5,00) {isBlocked ? "(Off)" : ""}
                            </span>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isBlocked}
                              onChange={(e) => handleTortaKremosaAdicionaisToggle(ad, e.target.checked)}
                              className="accent-[#1a3d28]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO 4: TORTAS DE NATAL (MODELOS 1 A 4) */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/15-arvore-decorada.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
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
                        <div
                          key={modelo.id}
                          role="button"
                          tabIndex={isModelBlocked ? -1 : 0}
                          aria-disabled={isModelBlocked}
                          aria-pressed={isSelected}
                          onClick={() => {
                            if (isModelBlocked) return;
                            if (isSelected) {
                              clearTortaNatal();
                            } else {
                              setTortaNatalModelo(modelo.id);
                              setTortaNatalPeso(firstAvailablePeso);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (isModelBlocked) return;
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              if (isSelected) {
                                clearTortaNatal();
                              } else {
                                setTortaNatalModelo(modelo.id);
                                setTortaNatalPeso(firstAvailablePeso);
                              }
                            }
                          }}
                          className={`border rounded-2xl p-3 text-left transition-all duration-150 flex items-start gap-3.5 relative ${
                            isModelBlocked
                              ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                              : isSelected
                              ? "bg-[#1a3d28]/5 border-[#1a3d28] ring-2 ring-[#c8993a]/45 shadow-sm cursor-pointer"
                              : "bg-white border-[#c8993a]/35 hover:bg-[#fcf7f5] cursor-pointer"
                          }`}
                        >
                          <ProductImageThumbnail
                            src={modelo.imagem}
                            alt={modelo.nome}
                            caption={modelo.nome}
                            subcaption={modelo.subtitulo}
                            aspectClass="aspect-[3/4]"
                            sizeClass="w-[90px] sm:w-[108px] md:w-[116px]"
                          />
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`block font-black text-xs leading-snug ${isSelected ? "text-[#1a3d28]" : "text-gray-900"}`}>
                                {modelo.nome}
                              </span>
                              {isModelBlocked ? (
                                <span className="shrink-0 bg-rose-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" /> Off
                                </span>
                              ) : isSelected ? (
                                <span className="shrink-0 bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/60 text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <CheckCircle2 className="w-2.5 h-2.5" /> Selecionado
                                </span>
                              ) : null}
                            </div>
                            <span className="text-[10px] text-gray-500 font-semibold block leading-snug">
                              {modelo.subtitulo}
                            </span>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {modelo.opcoesPeso.map((p) => {
                                const isWeightOff = !!blockedConfigs?.tortaNatalPesos?.includes(p.id);
                                return (
                                  <span
                                    key={p.id}
                                    className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold border ${
                                      isWeightOff
                                        ? "bg-gray-100 border-gray-200 text-gray-400 line-through"
                                        : "bg-[#fcf7f5] border-[#c8993a]/35 text-[#1a3d28]"
                                    }`}
                                  >
                                    {p.label}: R$ {p.price}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {selectedTortaModelObj && (
                  <div className="space-y-5 pt-2 border-t border-[#c8993a]/25">
                    {/* PESO / TAMANHO DO MODELO SELECIONADO */}
                    <div>
                      <label className="block mb-2 text-[#1a3d28]">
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
                                  ? "bg-[#1a3d28]/5 border-[#1a3d28] ring-2 ring-[#c8993a]/40 text-[#1a3d28] shadow-3xs cursor-pointer"
                                  : "bg-white border-[#c8993a]/35 text-gray-600 hover:bg-[#fcf7f5] cursor-pointer"
                              }`}
                            >
                              <span className="block font-black text-xs text-neutral-800">
                                {peso.label} {isWeightBlocked ? "(Indisponível)" : ""}
                              </span>
                              <span className="text-[11px] font-black text-[#1a3d28] block mt-0.5">R$ {peso.price},00</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* MASSA */}
                    {tortaNatalRecheioEspecial !== "red_velvet" ? (
                      <div className="space-y-2">
                        <label className="block font-bold text-[#1a3d28]">Tipo de Massa de Base (Obrigatório):</label>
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
                                    ? "bg-[#1a3d28] border-[#c8993a] text-white cursor-pointer"
                                    : isBlocked
                                    ? "bg-gray-100 border-gray-200 text-gray-400 opacity-70 cursor-not-allowed"
                                    : "bg-white border-[#c8993a]/35 text-gray-600 hover:bg-[#fcf7f5] cursor-pointer"
                                }`}
                              >
                                {m.label} {isBlocked ? "(Sem Estoque)" : ""}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-[#fdeef3] border border-[#e84878]/35 text-[#1a3d28] rounded-2xl text-[11px] font-bold leading-relaxed flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-[#e84878] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#e84878] underline decoration-[#e84878]/40">Massa Exclusiva Velvet:</strong> Tortas Red Velvet possuem massa lover velvet amanteigada própria.
                        </span>
                      </div>
                    )}

                    {/* RECHEIOS TRADICIONAIS */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-1 gap-2">
                        <label className="block text-[#1a3d28]">Recheio Tradicional (Selecione até 2 sabores):</label>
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
                                  ? "bg-[#1a3d28]/5 border-[#1a3d28] text-[#1a3d28] font-black cursor-pointer"
                                  : isVisuallyLocked
                                  ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-65"
                                  : "bg-white border-[#c8993a]/35 text-gray-600 hover:bg-[#fcf7f5] cursor-pointer"
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  readOnly
                                  tabIndex={-1}
                                  className="accent-[#1a3d28] pointer-events-none shrink-0"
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
                      <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-1 gap-2">
                        <label className="block text-[#1a3d28]">Recheios Especiais Premium (Selecione apenas 1):</label>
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
                                  ? "bg-[#fcf7f5] border-[#c8993a] ring-1 ring-[#c8993a]/50 font-black cursor-pointer"
                                  : isLocked
                                  ? "bg-gray-50 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed select-none"
                                  : "bg-white border-[#c8993a]/35 text-gray-600 hover:bg-[#fcf7f5] cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name="especialTortaNatal"
                                readOnly
                                tabIndex={-1}
                                checked={isSelected}
                                className="accent-[#1a3d28] mt-1 pointer-events-none"
                              />
                              <div className="flex-1 space-y-0.5 text-xs font-bold leading-relaxed">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={isLocked ? "text-gray-500" : "text-[#1a3d28]"}>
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
                                  <p className="text-[9px] text-amber-700 font-extrabold uppercase tracking-tight">{sp.extra}</p>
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
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/12-enfeite-coracao.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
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

              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3.5 sm:gap-5">
                  <ProductImageThumbnail
                    src="/assets/natal/rabanada.jpg"
                    alt="Rabanada Natalina"
                    caption="Rabanada • Porção com 10 Unidades"
                    subcaption="O gostinho do Natal que a gente ama • R$ 80,00"
                    aspectClass="aspect-[2/3]"
                    sizeClass="w-[96px] sm:w-[118px] md:w-[128px]"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <h4 className="font-black text-base text-[#1a3d28] leading-snug">
                      Rabanada • Porção com 10 Unidades
                    </h4>
                    <p className="text-gray-600 font-medium leading-relaxed">
                      O gostinho do Natal que a gente ama.
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] sm:text-[11px] font-bold text-gray-700 pt-0.5">
                      <span className="bg-[#fcf7f5] border border-[#c8993a]/35 px-2.5 py-1 rounded-lg">Porção com 10 unidades</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#c8993a]/25 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase block">Valor da porção (10 un)</span>
                    <span className="text-lg font-black text-[#1a3d28]">R$ 80,00</span>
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
                      className="px-4 py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 text-[#e5c678]" />
                      <span>Adicionar Porção</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 bg-[#fcf7f5] border border-[#c8993a]/70 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setRabanadaQtd(Math.max(0, rabanadaQtd - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-[#c8993a]/40 flex items-center justify-center text-[#1a3d28] hover:bg-[#fdeef3] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-black text-[#1a3d28] text-sm">
                        {rabanadaQtd} {rabanadaQtd === 1 ? "porção" : "porções"} ({rabanadaQtd * 10} un)
                      </span>
                      <button
                        type="button"
                        onClick={() => setRabanadaQtd(rabanadaQtd + 1)}
                        className="w-8 h-8 rounded-lg bg-[#1a3d28] text-white flex items-center justify-center hover:bg-[#122b1c] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#e5c678]" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SEÇÃO 6: EMPADÕES (EMPADÃO REDONDO E EMPADÃO RETANGULAR) */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/13-enfeite-gota.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
                  6. Empadões (Empadão Redondo & Empadão Retangular)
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

              <div className="space-y-4 text-xs font-bold text-gray-700">
                {/* PRIMEIRO: OPÇÕES DE TIPO DE EMPADÃO COM MINIATURAS CLICÁVEIS */}
                <div>
                  <label className="block mb-2">1. Escolha o Tipo de Empadão:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        id: "redonda",
                        label: "Empadão Redondo",
                        sub: "Frango: R$ 150 | Camarão: R$ 180 | Carne de sol: R$ 180",
                        extraInfo: "Adicionais: R$ 15,00 cada",
                        img: "/assets/natal/empadao-redondo.jpg"
                      },
                      {
                        id: "retangular",
                        label: "Empadão Retangular",
                        sub: "Frango: R$ 90 | Camarão: R$ 140 | Carne de sol: R$ 120",
                        extraInfo: "Adicionais: R$ 5,00 cada",
                        img: "/assets/natal/empadao-retangular.jpg"
                      }
                    ].map((f) => {
                      const isBlocked = !!(blockedConfigs?.natalEmpadaoFormas?.includes(f.id) || blockedConfigs?.empadaoFormas?.includes(f.id));
                      const isSelected = empadaoForma === f.id;
                      return (
                        <div
                          key={f.id}
                          role="button"
                          tabIndex={isBlocked ? -1 : 0}
                          aria-disabled={isBlocked}
                          aria-pressed={isSelected}
                          onClick={() => {
                            if (isBlocked) return;
                            if (isSelected) {
                              clearEmpadao();
                            } else {
                              setEmpadaoForma(f.id);
                              setEmpadaoRecheio("");
                            }
                          }}
                          onKeyDown={(e) => {
                            if (isBlocked) return;
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              if (isSelected) {
                                clearEmpadao();
                              } else {
                                setEmpadaoForma(f.id);
                                setEmpadaoRecheio("");
                              }
                            }
                          }}
                          className={`border rounded-2xl p-3 text-left transition-all duration-150 flex items-center gap-3.5 relative ${
                            isBlocked
                              ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                              : isSelected
                              ? "bg-[#1a3d28]/5 border-[#1a3d28] ring-2 ring-[#c8993a]/45 shadow-sm cursor-pointer"
                              : "bg-white border-[#c8993a]/35 hover:bg-[#fcf7f5] cursor-pointer"
                          }`}
                        >
                          <ProductImageThumbnail
                            src={f.img}
                            alt={f.label}
                            caption={f.label}
                            subcaption={`${f.sub} • ${f.extraInfo}`}
                            aspectClass="aspect-[3/4]"
                            sizeClass="w-[88px] sm:w-[104px] md:w-[112px]"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className={`block font-black text-sm leading-tight ${isSelected ? "text-[#1a3d28]" : "text-gray-900"}`}>
                                {f.label}
                              </span>
                              {isBlocked ? (
                                <span className="shrink-0 bg-rose-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" /> Off
                                </span>
                              ) : isSelected ? (
                                <span className="shrink-0 bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/60 text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <CheckCircle2 className="w-2.5 h-2.5" /> Selecionado
                                </span>
                              ) : null}
                            </div>
                            <span className="text-[10px] text-gray-600 font-semibold block leading-snug">
                              {f.sub}
                            </span>
                            <span className="text-[10px] text-[#1a3d28] font-black block">
                              {f.extraInfo}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SEGUNDO E TERCEIRO: ÁREA INDEPENDENTE ABAIXO PARA RECHEIOS E ADICIONAIS */}
                {empadaoForma && (
                  <div className="space-y-4 pt-2 border-t border-[#c8993a]/25">
                    {/* SEGUNDO: RECHEIOS DO TIPO SELECIONADO */}
                    <div className="bg-[#fcf7f5] border border-[#c8993a]/35 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                      <label className="block text-[#1a3d28] font-black">
                        2. Recheios ({empadaoForma === "redonda" ? "Empadão Redondo" : "Empadão Retangular"}):
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { id: "frango", label: "Frango", ret: 90, red: 150 },
                          { id: "camarao", label: "Camarão", ret: 140, red: 180 },
                          { id: "carne_sol", label: "Carne de sol", ret: 120, red: 180 }
                        ].map((s) => {
                          const precoExato = empadaoForma === "retangular" ? s.ret : s.red;
                          const isBlocked = !!(blockedConfigs?.natalEmpadaoRecheios?.includes(s.id) || blockedConfigs?.empadaoRecheios?.includes(s.id));
                          const isRecheioSelected = empadaoRecheio === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              disabled={isBlocked}
                              onClick={() => !isBlocked && setEmpadaoRecheio(s.id)}
                              className={`p-3 border rounded-xl text-center transition-all duration-150 ${
                                isRecheioSelected
                                  ? "bg-white border-[#1a3d28] ring-2 ring-[#c8993a]/45 text-[#1a3d28] shadow-xs cursor-pointer"
                                  : isBlocked
                                  ? "bg-gray-100 border-gray-200 text-gray-400 opacity-70 cursor-not-allowed"
                                  : "bg-white border-[#c8993a]/35 text-gray-700 hover:bg-[#fdeef3]/40 cursor-pointer"
                              }`}
                            >
                              <span className="block text-neutral-800 font-extrabold text-xs">
                                {s.label} {isBlocked ? "(Off)" : ""}
                              </span>
                              <span className="text-[11px] text-[#1a3d28] font-black block mt-0.5">
                                R$ {precoExato},00
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* TERCEIRO: ADICIONAIS DO TIPO SELECIONADO */}
                    <div className="bg-amber-50/30 border border-amber-200/80 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                      <label className="block text-amber-900 font-black">
                        3. Adicionais Opcionais (+R$ {empadaoForma === "retangular" ? "5,00" : "15,00"} cada):
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        {["Requeijão", "Cream Cheese", "Passas", "Azeitona"].map((ad) => {
                          const isChecked = empadaoAdicionais.includes(ad);
                          const isBlocked = isEmpadaoAdicionalBlocked(ad);
                          return (
                            <label
                              key={ad}
                              className={`p-2.5 border rounded-xl flex items-center justify-between transition-all duration-150 ${
                                isChecked
                                  ? "bg-[#fcf7f5] border-[#c8993a] text-[#1a3d28] font-black cursor-pointer shadow-2xs"
                                  : isBlocked
                                  ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-70"
                                  : "bg-white border-[#c8993a]/35 text-gray-700 hover:bg-amber-50/40 cursor-pointer"
                              }`}
                            >
                              <span className="truncate pr-1">{ad} {isBlocked ? "(Off)" : ""}</span>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={isBlocked}
                                onChange={(e) => handleEmpadaoAdicionaisToggle(ad, e.target.checked)}
                                className="accent-[#1a3d28] shrink-0"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO 7: SOBREMESAS BOX */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <div className="flex items-center justify-between border-b border-[#c8993a]/25 pb-3 mb-4 pt-1">
                <h3 className="font-extrabold text-[#1a3d28] text-sm flex items-center gap-2">
                  <img src="/assets/natal-theme/web/16-gondola.webp" alt="" referrerPolicy="no-referrer" className="w-6 h-6 object-contain shrink-0" />
                  7. Sobremesas Box
                </h3>
                {natalBoxTamanho && (
                  <button
                    type="button"
                    onClick={clearNatalBox}
                    className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 hover:bg-rose-100 px-2 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs font-bold text-gray-700">
                <div className="flex items-start gap-3.5 sm:gap-5">
                  <ProductImageThumbnail
                    src="/assets/natal/sobremesas-box.jpg"
                    alt="Sobremesas Box Karolícias"
                    caption="Sobremesas Box"
                    subcaption="Em média 1,200 kg e 2,050 kg • R$ 220,00 a R$ 340,00"
                    aspectClass="aspect-[2/3]"
                    sizeClass="w-[96px] sm:w-[118px] md:w-[128px]"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <span className="inline-block bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/50 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md">
                      Sobremesas na Box
                    </span>
                    <h4 className="font-black text-base text-[#1a3d28]">Sobremesas Box</h4>
                    <div className="text-[11px] text-gray-700 bg-[#fcf7f5] border border-[#c8993a]/30 rounded-xl p-2.5 font-semibold leading-relaxed space-y-1">
                      <p>
                        <strong className="text-[#1a3d28]">Ninho com morangos, Chocolate com morangos, Sonho de Valsa e Ouro Branco:</strong>{" "}
                        Em média 1,200 kg - R$ 240,00 • Em média 2,050 kg - R$ 340,00
                      </p>
                      <p>
                        <strong className="text-[#1a3d28]">Delícia de abacaxi e Maracujá:</strong>{" "}
                        Em média 1,2 kg - R$ 220,00 • Em média 2,050 kg - R$ 320,00
                      </p>
                    </div>
                  </div>
                </div>

                {/* TAMANHOS / PESOS */}
                <div className="space-y-2 pt-2 border-t border-[#c8993a]/25">
                  <label className="block text-[#1a3d28]">Escolha a Opção de Peso:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {NATAL_BOX_TAMANHOS.map((tam) => {
                      const isBlocked = !!blockedConfigs?.natalBoxTamanhos?.includes(tam.id);
                      const isSelected = natalBoxTamanho === tam.id;
                      const selectedFlavorPrice =
                        natalBoxSabor && PRECOS_NATAL_BOX[natalBoxSabor]
                          ? tam.id === "G"
                            ? PRECOS_NATAL_BOX[natalBoxSabor].G
                            : PRECOS_NATAL_BOX[natalBoxSabor].M
                          : null;
                      return (
                        <button
                          key={tam.id}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => {
                            if (isBlocked) return;
                            if (isSelected) {
                              clearNatalBox();
                            } else {
                              setNatalBoxTamanho(tam.id);
                            }
                          }}
                          className={`p-3 border rounded-xl text-left transition-all duration-150 ${
                            isBlocked
                              ? "bg-gray-100 border-gray-200 text-gray-400 opacity-65 cursor-not-allowed"
                              : isSelected
                              ? "bg-[#1a3d28]/5 border-[#1a3d28] text-[#1a3d28] ring-2 ring-[#c8993a]/45 shadow-3xs cursor-pointer"
                              : "bg-white border-[#c8993a]/35 text-gray-700 hover:bg-[#fcf7f5] cursor-pointer"
                          }`}
                        >
                          <span className="block font-black text-xs text-neutral-900">
                            {tam.label} {isBlocked ? "(Indisponível)" : ""}
                          </span>
                          <span className="text-[11px] font-black text-[#1a3d28] block mt-1">
                            {selectedFlavorPrice !== null
                              ? `R$ ${selectedFlavorPrice.toFixed(2)}`
                              : tam.id === "M"
                              ? "R$ 220,00 ou R$ 240,00 (conforme sabor)"
                              : "R$ 320,00 ou R$ 340,00 (conforme sabor)"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SABORES */}
                {natalBoxTamanho && (
                  <div className="space-y-2 pt-2 border-t border-[#c8993a]/25">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                      <label className="block text-[#1a3d28] font-extrabold text-xs">
                        Escolha o Sabor ({natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg"}):
                      </label>
                      <span className="text-[10px] text-gray-500 font-semibold">
                        Toque na foto para ampliar
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {NATAL_BOX_SABORES.map((sab) => {
                        const isBlocked = !!blockedConfigs?.natalBoxSabores?.includes(sab.id);
                        const isSelected = natalBoxSabor === sab.id;
                        const priceMap = PRECOS_NATAL_BOX[sab.id];
                        const priceForSize = priceMap ? (natalBoxTamanho === "G" ? priceMap.G : priceMap.M) : 0;
                        const tamLabel = natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg";

                        return (
                          <div
                            key={sab.id}
                            role="button"
                            tabIndex={isBlocked ? -1 : 0}
                            onClick={() => {
                              if (!isBlocked) {
                                setNatalBoxSabor(isSelected ? "" : sab.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if ((e.key === "Enter" || e.key === " ") && !isBlocked) {
                                e.preventDefault();
                                setNatalBoxSabor(isSelected ? "" : sab.id);
                              }
                            }}
                            className={`border rounded-2xl p-3 text-left transition-all duration-150 flex items-center gap-3.5 relative ${
                              isBlocked
                                ? "bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                                : isSelected
                                ? "bg-[#1a3d28]/5 border-[#1a3d28] ring-2 ring-[#c8993a]/45 shadow-sm cursor-pointer"
                                : "bg-white border-[#c8993a]/35 hover:bg-[#fcf7f5] cursor-pointer"
                            }`}
                          >
                            <ProductImageThumbnail
                              src={sab.imagem}
                              alt={`Sobremesa Box ${sab.label}`}
                              caption={`Sobremesa Box • ${sab.label}`}
                              subcaption={`${tamLabel}${priceForSize > 0 ? ` • R$ ${priceForSize.toFixed(2)}` : ""}${sab.note ? ` • ${sab.note}` : ""}`}
                              aspectClass="aspect-[3/4]"
                              sizeClass="w-[88px] sm:w-[100px] md:w-[108px]"
                            />

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-start justify-between gap-1.5">
                                <span className={`block font-black text-xs sm:text-sm leading-tight ${isSelected ? "text-[#1a3d28]" : "text-gray-900"}`}>
                                  {sab.label}
                                </span>
                                {isBlocked ? (
                                  <span className="shrink-0 bg-rose-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <Lock className="w-2.5 h-2.5" /> Off
                                  </span>
                                ) : isSelected ? (
                                  <span className="shrink-0 bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/60 text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <CheckCircle2 className="w-2.5 h-2.5" /> Selecionado
                                  </span>
                                ) : null}
                              </div>

                              {sab.note && (
                                <span className="text-[10px] text-rose-600 font-semibold block leading-tight">
                                  ({sab.note})
                                </span>
                              )}

                              <div className="pt-0.5 flex items-baseline justify-between gap-2">
                                <span className="text-[10px] text-gray-500 font-semibold">
                                  {natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg"}
                                </span>
                                {priceForSize > 0 && (
                                  <span className="text-sm font-black text-[#1a3d28] shrink-0">
                                    R$ {priceForSize.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO 8: COMPROVANTE DE PAGAMENTO E CONFERÊNCIA */}
            <div className="bg-white rounded-3xl p-5 border border-[#c8993a]/35 shadow-sm relative overflow-hidden card-brand">
              <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
              <h3 className="font-extrabold text-[#1a3d28] text-sm border-b border-[#c8993a]/25 pb-3 mb-4 pt-1 flex items-center gap-2">
                <img src="/assets/natal-theme/web/02-estrela.webp" alt="" referrerPolicy="no-referrer" className="w-5.5 h-5.5 object-contain shrink-0" />
                8. Comprovante de Pagamento (Entrada de 50%) *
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
                      Conferência do seu Pedido de Natal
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

                  <div className="space-y-1.5 text-xs pt-1">
                    {boloGuirlandaQtd > 0 && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">Bolo Guirlanda ({boloGuirlandaQtd}x)</span>
                          <p className="text-[11px] text-gray-600 font-medium">Aprox. 1,1kg • Briganache de chocolate, morangos e brigadeiros</p>
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">R$ {getBoloGuirlandaPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {tortaKremosaSabor && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Torta Kremosa Salgada • {tortaKremosaSabor === "frango_cremoso" ? "Frango Cremoso" : "Camarão Cremoso"}
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">22cm x 3,5cm • Serve em média 8 pessoas</p>
                          {tortaKremosaAdicionais.length > 0 && (
                            <p className="text-[11px] text-gray-600 font-medium">
                              Adicionais: {tortaKremosaAdicionais.join(", ")} (+R$ {getTortaKremosaAdicionaisPrice().toFixed(2)})
                            </p>
                          )}
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">R$ {getTortaKremosaPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {tortaNatalModelo && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Torta de Natal • {tortaNatalModelo} ({tortaNatalPeso || "A selecionar"})
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">
                            Massa: {tortaNatalRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : (tortaNatalMassa || "A selecionar")} |
                            Recheio: {tortaNatalRecheioEspecial ? tortaNatalRecheioEspecial.replace(/_/g, " ") : (tortaNatalRecheiosTradicionais.join(", ") || "A selecionar")}
                          </p>
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">R$ {getTortaNatalPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {rabanadaQtd > 0 && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Rabanada ({rabanadaQtd} {rabanadaQtd === 1 ? "porção" : "porções"} • {rabanadaQtd * 10} un)
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">O gostinho do Natal que a gente ama • R$ 80,00 / porção</p>
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">R$ {getRabanadaPrice().toFixed(2)}</span>
                      </div>
                    )}

                    {empadaoForma && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            {empadaoForma === "retangular" ? "Empadão Retangular" : "Empadão Redondo"} • {EMPADAO_RECHEIO_LABELS[empadaoRecheio] || "A selecionar"}
                          </span>
                          {empadaoAdicionais.length > 0 && (
                            <p className="text-[11px] text-gray-600 font-medium">
                              Adicionais: {empadaoAdicionais.join(", ")} (+R$ {getEmpadaoAdicionaisPrice().toFixed(2)})
                            </p>
                          )}
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">
                          R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}
                        </span>
                      </div>
                    )}

                    {natalBoxTamanho && (
                      <div className="bg-white p-2.5 rounded-xl border border-[#c8993a]/25 flex items-start justify-between gap-2 shadow-3xs">
                        <div>
                          <span className="font-extrabold text-gray-800">
                            Sobremesas Box • {natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg"}
                          </span>
                          <p className="text-[11px] text-gray-600 font-medium">
                            Sabor: {NATAL_BOX_SABORES.find(s => s.id === natalBoxSabor)?.label || "A selecionar"}
                          </p>
                        </div>
                        <span className="font-black text-[#1a3d28] text-xs">
                          {natalBoxSabor ? `R$ ${getNatalBoxPrice().toFixed(2)}` : "Selecione o sabor"}
                        </span>
                      </div>
                    )}

                    {boloGuirlandaQtd === 0 && !tortaKremosaSabor && !tortaNatalModelo && rabanadaQtd === 0 && !empadaoForma && !natalBoxTamanho && (
                      <p className="text-[#1a3d28] font-semibold italic text-center py-2 bg-white rounded-xl border border-[#c8993a]/25">
                        Selecione produtos nas seções acima para montar seu pedido de Natal.
                      </p>
                    )}
                  </div>
                </div>

                {/* RESUMO DINÂMICO E QR CODE */}
                <div className="bg-gradient-to-r from-[#1a3d28]/5 via-[#fcf7f5] to-[#e84878]/5 rounded-3xl p-5 border border-[#c8993a]/40 flex flex-col md:flex-row items-center justify-between gap-6 my-2">
                  <div className="text-center md:text-left space-y-2.5 flex-1 w-full">
                    <span className="text-[10px] text-[#1a3d28] font-black uppercase tracking-widest block">Valores do Pedido Atual</span>

                    <span className="font-black text-[#1a3d28] text-3xl block leading-none font-sans">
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
                        className="w-full mt-1 py-1.5 bg-[#1a3d28] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/50 rounded-lg text-[10px] font-black transition-colors flex items-center justify-center gap-1 cursor-pointer"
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
                      ? "bg-[#fdeef3]/60 border-[#e84878] text-[#1a3d28] translate-y-[-1px]"
                      : "bg-[#fcf7f5] border-[#c8993a]/50 text-gray-600 hover:bg-[#fdeef3]/40 hover:border-[#c8993a]"
                  }`}
                >
                  <input
                    type="file"
                    id="natal-hidden-file-input"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileSelectionChange}
                  />
                  <UploadCloud className={`w-10 h-10 ${comprovante ? "text-emerald-500 animate-bounce" : "text-[#c8993a]"}`} />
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
                className={`w-full py-4 ${isOptimizing ? "bg-gray-400 cursor-not-allowed" : "bg-[#1a3d28] hover:bg-[#122b1c] border-2 border-[#c8993a] cursor-pointer"} text-white font-black rounded-xl text-sm transition-all duration-150 shadow-md hover:shadow-lg flex items-center justify-center space-x-2`}
                disabled={isOptimizing}
              >
                <img src="/assets/natal-theme/web/02-estrela.webp" alt="" referrerPolicy="no-referrer" className="w-4 h-4 object-contain" />
                <span>Enviar Pedido de Natal</span>
              </button>
            </div>
          </form>

          {/* CONFIRM MODAL */}
          {showConfirmModal && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border-2 border-[#c8993a]/50 text-left animate-in zoom-in-95 duration-200 relative overflow-hidden">
                <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
                <h4 className="text-base font-black border-b border-[#c8993a]/25 pb-2 mb-3 pt-1 flex items-center gap-1.5 text-[#1a3d28]">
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
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">BOLO GUIRLANDA</span>
                        <span className="font-black text-[#1a3d28]">R$ {getBoloGuirlandaPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{boloGuirlandaQtd} unidade(s)</p>
                    </div>
                  )}

                  {tortaKremosaSabor && (
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">TORTA KREMOSA SALGADA</span>
                        <span className="font-black text-[#1a3d28]">R$ {getTortaKremosaPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">
                        {tortaKremosaSabor === "frango_cremoso" ? "Frango Cremoso" : "Camarão Cremoso"}
                      </p>
                      {tortaKremosaAdicionais.length > 0 && (
                        <p>Adicionais: {tortaKremosaAdicionais.join(", ")} (+R$ {getTortaKremosaAdicionaisPrice().toFixed(2)})</p>
                      )}
                    </div>
                  )}

                  {tortaNatalModelo && (
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">TORTA DE NATAL</span>
                        <span className="font-black text-[#1a3d28]">R$ {getTortaNatalPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{tortaNatalModelo} • {tortaNatalPeso}</p>
                      <p>Massa: {tortaNatalRecheioEspecial === "red_velvet" ? "Velvet Vermelha" : tortaNatalMassa}</p>
                      <p>Recheio: {tortaNatalRecheioEspecial || tortaNatalRecheiosTradicionais.join(", ")}</p>
                    </div>
                  )}

                  {rabanadaQtd > 0 && (
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">RABANADA</span>
                        <span className="font-black text-[#1a3d28]">R$ {getRabanadaPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">{rabanadaQtd} porção(ões) com 10 unidades</p>
                    </div>
                  )}

                  {empadaoForma && (
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">EMPADÃO</span>
                        <span className="font-black text-[#1a3d28]">
                          R$ {(getEmpadaoBasePrice() + getEmpadaoAdicionaisPrice()).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-neutral-800 font-bold">
                        {empadaoForma === "retangular" ? "Empadão Retangular" : "Empadão Redondo"} • {EMPADAO_RECHEIO_LABELS[empadaoRecheio] || empadaoRecheio}
                      </p>
                      {empadaoAdicionais.length > 0 && <p>Adicionais: {empadaoAdicionais.join(", ")}</p>}
                    </div>
                  )}

                  {natalBoxTamanho && (
                    <div className="space-y-1 border-t border-[#c8993a]/25 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">SOBREMESAS BOX</span>
                        <span className="font-black text-[#1a3d28]">R$ {getNatalBoxPrice().toFixed(2)}</span>
                      </div>
                      <p className="text-neutral-800 font-bold">
                        {natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg"} • {NATAL_BOX_SABORES.find(s => s.id === natalBoxSabor)?.label || natalBoxSabor}
                      </p>
                    </div>
                  )}

                  <div className="space-y-1 border-t border-[#c8993a]/25 pt-2 bg-[#fcf7f5] p-2.5 rounded-xl border border-[#c8993a]/30">
                    <span className="text-[10px] text-[#1a3d28] font-black uppercase tracking-wider block">SINAL E TOTAL</span>
                    <p className="text-neutral-800 font-black text-sm">TOTAL: R$ {totalGeral.toFixed(2)}</p>
                    <p className="text-[11px] font-black text-emerald-700">Sinal de Entrada (50%): R$ {(totalGeral * 0.5).toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex gap-2.5 mt-5">
                  <button
                    onClick={() => setShowConfirmModal(false)}
                    className="flex-1 py-2 bg-[#fcf7f5] border border-[#c8993a]/40 text-[#1a3d28] rounded-xl hover:bg-[#fdeef3] text-xs font-black transition duration-150 cursor-pointer text-center"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleFinalSubmit}
                    disabled={loading}
                    className="flex-1 py-2 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer flex items-center justify-center space-x-1"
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
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto select-none border border-rose-100 shadow-sm">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Comprovante Obrigatório!</h4>
                <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                  Para validar seu agendamento de Natal, é obrigatório anexar o comprovante de pagamento de 50% via PIX.
                </p>
                <div className="my-4 p-3.5 bg-[#fcf7f5] border border-[#c8993a]/30 font-semibold text-left text-xs rounded-2xl space-y-1">
                  <p>• <strong>Entrada Requerida:</strong> R$ {(totalGeral * 0.5).toFixed(2)}</p>
                  <p>• <strong>Chave PIX Telefone:</strong> (98) 99111-4048</p>
                </div>
                <button
                  onClick={() => setShowComprovanteAlertModal(false)}
                  className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
                >
                  Entendi e Vou Anexar
                </button>
              </div>
            </div>
          )}

          {/* RECHEIO CONFLICT POPUP */}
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
                  className="w-full py-2.5 mt-5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
                >
                  Entendi
                </button>
              </div>
            </div>
          )}

          {/* GENERIC ERROR MODAL */}
          {genericError && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto select-none border border-rose-100 shadow-sm">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Aviso Importante</h4>
                <p className="text-xs text-gray-700 mt-2 leading-relaxed">{genericError}</p>
                <button
                  onClick={() => setGenericError("")}
                  className="w-full py-2.5 mt-5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          )}

          {/* FORA DE HORÁRIO MODAL */}
          {showHorarioModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center">
                <ShieldAlert className="w-12 h-12 text-[#e84878] mx-auto" />
                <h4 className="mt-3 text-lg font-black text-gray-900 leading-tight">Painel Fora de Horário</h4>
                <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                  O horário de atendimento e envio de reservas finalizou hoje. Voltamos em nosso próximo horário operante!
                </p>
                <button
                  onClick={() => setShowHorarioModal(false)}
                  className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md mt-4 cursor-pointer"
                >
                  OK, Entendi
                </button>
              </div>
            </div>
          )}

          {/* SAME DAY MODAL */}
          {showSameDayModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center">
                <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
                <h4 className="mt-3 text-lg font-black text-gray-900 leading-tight">Retirada para o Mesmo Dia</h4>
                <p className="text-xs text-gray-700 mt-2 leading-relaxed">
                  Infelizmente não realizamos novos preparos para retiradas no <strong>mesmo dia</strong>. Recomenda-se selecionar datas a partir de amanhã.
                </p>
                <button
                  onClick={() => setShowSameDayModal(false)}
                  className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md mt-4 cursor-pointer animate-pulse"
                >
                  Escolher Outra Data
                </button>
              </div>
            </div>
          )}

          {/* RED VELVET 48H MODAL */}
          {showRedVelvetModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center">
                <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
                <h4 className="mt-3 text-lg font-black text-gray-950 leading-tight">Red Velvet - Exige 48h</h4>
                <p className="text-xs text-gray-700 mt-2 leading-relaxed">
                  O recheio aveludado duplo de Cream Cheese oficial do Red Velvet necessita de <strong>48 horas de prazo mínimo</strong> para pré-refrigeração.
                </p>
                <div className="my-3 p-3.5 bg-[#fcf7f5] text-left text-xs font-semibold rounded-2xl border border-[#c8993a]/30 block text-gray-700">
                  <p>• Data selecionada: {dataRetirada.split("-").reverse().join("/")}</p>
                  <p>• Data recomendável mínima: {redVelvetDataMin}</p>
                </div>
                <button
                  onClick={() => setShowRedVelvetModal(false)}
                  className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md cursor-pointer"
                >
                  OK, Prorrogar ou Mudar Sabor
                </button>
              </div>
            </div>
          )}

          {/* NINHO FRUTAS 48H MODAL */}
          {showNinhoFrutasModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#c8993a]/40 text-center">
                <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
                <h4 className="mt-3 text-lg font-black text-gray-950 leading-tight">Fruits Rouge - Exige 48h</h4>
                <p className="text-xs text-gray-700 mt-2 leading-relaxed">
                  O preparo artesanal da redução de Frutas Vermelhas necessita de <strong>48 horas de antecedência</strong> para cristalização perfeita.
                </p>
                <div className="my-3 p-3.5 bg-[#fcf7f5] text-left text-xs font-semibold rounded-2xl border border-[#c8993a]/30 block text-gray-700">
                  <p>• Data selecionada: {dataRetirada.split("-").reverse().join("/")}</p>
                  <p>• Data recomendável mínima: {ninhoFrutasDataMin}</p>
                </div>
                <button
                  onClick={() => setShowNinhoFrutasModal(false)}
                  className="w-full py-2.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md cursor-pointer"
                >
                  Mudar Data ou Sabores
                </button>
              </div>
            </div>
          )}

          {/* SUCCESS MODAL */}
          {showSuccessModal && (
            <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border-2 border-[#c8993a]/60 text-center animate-in zoom-in-95 duration-200 relative overflow-hidden">
                <div className="h-1.5 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
                <img
                  src="/assets/natal-theme/web/17-guirlanda.webp"
                  alt="Pedido Confirmado"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain mx-auto mt-1"
                />
                <h4 className="mt-3 text-lg font-black text-[#1a3d28]">Pedido de Natal Registrado!</h4>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                  Sua solicitação de encomenda de Natal foi enviada ao banco de dados com segurança.
                </p>
                <div className="my-4 py-4 px-4 bg-[#1a3d28]/5 text-neutral-800 font-mono text-center rounded-2xl border-2 border-dashed border-[#c8993a]/60">
                  <p className="text-[10px] text-[#1a3d28] font-black uppercase tracking-wider mb-1">CÓDIGO DE PROTOCOLO GERADO</p>
                  <strong className="text-[#e84878] text-xl font-extrabold tracking-widest block">{protocolo}</strong>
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
