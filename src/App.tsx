import { isStoreCurrentlyClosed } from "./utils/storeStatus";
import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  MapPin, 
  BookOpen, 
  ShoppingBag, 
  Search, 
  Headset, 
  MessageSquare,
  MessageCircle,
  Calendar,
  Layers,
  ChevronRight,
  Cake,
  AlertCircle,
  Users,
  X,
  Moon,
  Sun,
  Download,
  TreePine
} from "lucide-react";
import { Order, SupabaseConfig, BlockedConfigs } from "./types";
import { SupabaseService, isAdminTeamEmail, getUserProfileLookupKeys } from "./utils/supabase";
import { isDateBeforeToday } from "./utils/dateUtils";

// Brand Components
import Header from "./components/Header";
import AuthForm from "./components/AuthForm";

// Portal Modular Views
import MenuView from "./components/MenuView";
import CardapioView from "./components/CardapioView";
import EncomendaFormView from "./components/EncomendaFormView";
import AnoNovoFormView from "./components/AnoNovoFormView";
import SaksFormView from "./components/SaksFormView";
import SuporteFormView from "./components/SuporteFormView";
import UnidadesView from "./components/UnidadesView";
import PoliticasView from "./components/PoliticasView";
import AdminView from "./components/AdminView";
import UserChatView from "./components/UserChatView";
import UserProfileModal from "./components/UserProfileModal";
import SnowfallOverlay from "./components/SnowfallOverlay";
import MessengerToast, { MessengerAlertData } from "./components/MessengerToast";
import { playOrderChimeSound, playMessengerDingSound } from "./utils/soundAlert";

// Primary Supabase credentials for the app (uooqgfszuhybybqzcmui - Pro)
const FIXED_SUPABASE_URL = "https://uooqgfszuhybybqzcmui.supabase.co";
const FIXED_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvb3FnZnN6dWh5YnlicXpjbXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyOTYxMDksImV4cCI6MjExMTg3MjEwOX0.J__JbUkPgkL5aWO4-l4o8SAaovicBOdjr9IB6Z-UKss";

const FIXED_CONFIG: SupabaseConfig = {
  url: FIXED_SUPABASE_URL,
  key: FIXED_SUPABASE_KEY
};

const USER_SESSION_KEY = "karolicias_user_session";

export const sanitizeBlockedConfigs = (raw: any): BlockedConfigs => {
  if (!raw || typeof raw !== "object") {
    return {
      isStoreClosed: false,
      closeAfter19: true,
      blockEncomendaSubmit: true,
      blockAnoNovoSubmit: true,
      dates: [],
      hours: [],
      sizes: [],
      models: [],
      massas: [],
      recheiosTradicionais: [],
      recheiosEspeciais: [],
      adicionaisTorta: [],
      empadaoFormas: [],
      empadaoRecheios: [],
      empadaoAdicionais: [],
      boxTamanhos: [],
      boxSabores: [],
      miniSalgadoQtds: [],
      miniSalgadoSabores: [],
      miniBoloTipos: [],
      miniBoloMassas: [],
      miniBoloSabores: [],
      tortaSalgadaSabores: [],
      natalBlocked: false,
      natalHours: [],
      anoNovoBlocked: false,
      anoNovoHours: [],
      boloGuirlandaBlocked: false,
      tortaKremosaSabores: [],
      tortaKremosaAdicionais: [],
      tortaNatalModelos: [],
      tortaNatalPesos: [],
      tortaNatalMassas: [],
      tortaNatalRecheiosTradicionais: [],
      tortaNatalRecheiosEspeciais: [],
      anoNovoModelos: [],
      anoNovoPesos: [],
      anoNovoMassas: [],
      anoNovoRecheiosTradicionais: [],
      anoNovoRecheiosEspeciais: [],
      rabanadaBlocked: false,
      natalEmpadaoFormas: [],
      natalEmpadaoRecheios: [],
      natalEmpadaoAdicionais: [],
      natalBoxTamanhos: [],
      natalBoxSabores: []
    };
  }
  return {
    isStoreClosed: !!raw.isStoreClosed,
    closeAfter19: raw.closeAfter19 !== false,
    blockEncomendaSubmit: raw.blockEncomendaSubmit !== false,
    blockAnoNovoSubmit: raw.blockAnoNovoSubmit !== false,
    dates: Array.isArray(raw.dates) ? raw.dates : [],
    hours: Array.isArray(raw.hours) ? raw.hours : [],
    sizes: Array.isArray(raw.sizes) ? raw.sizes : [],
    models: Array.isArray(raw.models) ? raw.models : [],
    massas: Array.isArray(raw.massas) ? raw.massas : [],
    recheiosTradicionais: Array.isArray(raw.recheiosTradicionais) ? raw.recheiosTradicionais : [],
    recheiosEspeciais: Array.isArray(raw.recheiosEspeciais) ? raw.recheiosEspeciais : [],
    adicionaisTorta: Array.isArray(raw.adicionaisTorta) ? raw.adicionaisTorta : [],
    empadaoFormas: Array.isArray(raw.empadaoFormas) ? raw.empadaoFormas : [],
    empadaoRecheios: Array.isArray(raw.empadaoRecheios) ? raw.empadaoRecheios : [],
    empadaoAdicionais: Array.isArray(raw.empadaoAdicionais) ? raw.empadaoAdicionais : [],
    boxTamanhos: Array.isArray(raw.boxTamanhos) ? raw.boxTamanhos : [],
    boxSabores: Array.isArray(raw.boxSabores) ? raw.boxSabores : [],
    miniSalgadoQtds: Array.isArray(raw.miniSalgadoQtds) ? raw.miniSalgadoQtds : [],
    miniSalgadoSabores: Array.isArray(raw.miniSalgadoSabores) ? raw.miniSalgadoSabores : [],
    miniBoloTipos: Array.isArray(raw.miniBoloTipos) ? raw.miniBoloTipos : [],
    miniBoloMassas: Array.isArray(raw.miniBoloMassas) ? raw.miniBoloMassas : [],
    miniBoloSabores: Array.isArray(raw.miniBoloSabores) ? raw.miniBoloSabores : [],
    tortaSalgadaSabores: Array.isArray(raw.tortaSalgadaSabores) ? raw.tortaSalgadaSabores : [],
    natalBlocked: !!raw.natalBlocked,
    natalHours: Array.isArray(raw.natalHours) ? raw.natalHours : [],
    anoNovoBlocked: !!raw.anoNovoBlocked,
    anoNovoHours: Array.isArray(raw.anoNovoHours) ? raw.anoNovoHours : [],
    boloGuirlandaBlocked: !!raw.boloGuirlandaBlocked,
    tortaKremosaSabores: Array.isArray(raw.tortaKremosaSabores) ? raw.tortaKremosaSabores : [],
    tortaKremosaAdicionais: Array.isArray(raw.tortaKremosaAdicionais) ? raw.tortaKremosaAdicionais : [],
    tortaNatalModelos: Array.isArray(raw.tortaNatalModelos) ? raw.tortaNatalModelos : [],
    tortaNatalPesos: Array.isArray(raw.tortaNatalPesos) ? raw.tortaNatalPesos : [],
    tortaNatalMassas: Array.isArray(raw.tortaNatalMassas) ? raw.tortaNatalMassas : [],
    tortaNatalRecheiosTradicionais: Array.isArray(raw.tortaNatalRecheiosTradicionais) ? raw.tortaNatalRecheiosTradicionais : [],
    tortaNatalRecheiosEspeciais: Array.isArray(raw.tortaNatalRecheiosEspeciais) ? raw.tortaNatalRecheiosEspeciais : [],
    anoNovoModelos: Array.isArray(raw.anoNovoModelos) ? raw.anoNovoModelos : [],
    anoNovoPesos: Array.isArray(raw.anoNovoPesos) ? raw.anoNovoPesos : [],
    anoNovoMassas: Array.isArray(raw.anoNovoMassas) ? raw.anoNovoMassas : [],
    anoNovoRecheiosTradicionais: Array.isArray(raw.anoNovoRecheiosTradicionais) ? raw.anoNovoRecheiosTradicionais : [],
    anoNovoRecheiosEspeciais: Array.isArray(raw.anoNovoRecheiosEspeciais) ? raw.anoNovoRecheiosEspeciais : [],
    rabanadaBlocked: !!raw.rabanadaBlocked,
    natalEmpadaoFormas: Array.isArray(raw.natalEmpadaoFormas) ? raw.natalEmpadaoFormas : [],
    natalEmpadaoRecheios: Array.isArray(raw.natalEmpadaoRecheios) ? raw.natalEmpadaoRecheios : [],
    natalEmpadaoAdicionais: Array.isArray(raw.natalEmpadaoAdicionais) ? raw.natalEmpadaoAdicionais : [],
    natalBoxTamanhos: Array.isArray(raw.natalBoxTamanhos) ? raw.natalBoxTamanhos : [],
    natalBoxSabores: Array.isArray(raw.natalBoxSabores) ? raw.natalBoxSabores : []
  };
};

export default function App(): React.JSX.Element {
  // Navigation State: "menu", "cardapio", "encomenda", "saks", "atendente", "unidades", "politicas", "admin"
  const [activeTab, setActiveTab] = useState("menu");

  // Supabase service instance is initialized permanently with the actual keys
  const [supabaseService] = useState<SupabaseService>(new SupabaseService(FIXED_CONFIG));

  // User Auth State
  const [loggedUserEmail, setLoggedUserEmail] = useState<string | null>(null);
  const [loggedUserRole, setLoggedUserRole] = useState<string | null>(null);
  
  const [isCupTheme, setIsCupTheme] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("karolicias_cup_theme") === "true";
    }
    return false;
  });

  // Apply theme class to html element
  useEffect(() => {
    document.documentElement.classList.remove("dark"); // Force light mode
    if (isCupTheme) {
      document.documentElement.classList.add("theme-cup");
    } else {
      document.documentElement.classList.remove("theme-cup");
    }
  }, [isCupTheme]);

  // Camadas de proteção contra cópia não autorizada de imagens e inspeção direta
  useEffect(() => {
    // 1. Bloqueio de clique com o botão direito nas imagens e no conteúdo
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      // Permitir contexto caso seja um campo de texto digitável (input / textarea)
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
    };

    // 2. Bloqueio de arraste de imagens para fora do navegador
    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "IMG" || target.closest("img") || target.tagName === "PICTURE")) {
        e.preventDefault();
      }
    };

    // 3. Bloqueio de atalhos comuns de inspeção e código fonte (F12, Ctrl+U, Ctrl+Shift+I/J/C)
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === "F12" || e.keyCode === 123) {
        e.preventDefault();
        return false;
      }

      // Ctrl + Shift + I / J / C (Inspecionar / Console)
      if (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) {
        e.preventDefault();
        return false;
      }

      // Ctrl + U (Ver código fonte)
      if (e.ctrlKey && (e.key === "u" || e.key === "U")) {
        e.preventDefault();
        return false;
      }

      // Ctrl + S (Salvar página)
      if (e.ctrlKey && (e.key === "s" || e.key === "S")) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
        e.preventDefault();
        return false;
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("dragstart", handleDragStart);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("dragstart", handleDragStart);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
  
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const toggleCupTheme = () => {
    const newMode = !isCupTheme;
    setIsCupTheme(newMode);
    localStorage.setItem("karolicias_cup_theme", String(newMode));
  };
  
  // Auth Modal State (Pop-up/New panel)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);

  useEffect(() => {
    // Show register prompt if no user session is found
    const savedEmail = localStorage.getItem(USER_SESSION_KEY);
    if (!savedEmail) {
      setShowRegisterPrompt(true);
    }
  }, []);

  // Search/Tracking States
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Order[] | null>(null);
  const [searchHasRun, setSearchHasRun] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  // Chat State
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatToast, setChatToast] = useState<{show: boolean, message: string}>({show: false, message: ""});
  const [loggedUserName, setLoggedUserName] = useState<string | null>(null);
  const [loggedUserAvatar, setLoggedUserAvatar] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Administrative Block Configurations
  const [blockedConfigs, setBlockedConfigs] = useState<BlockedConfigs>(() => {
    try {
      const saved = localStorage.getItem("karolicias_blocked_configs");
      if (saved) {
        return sanitizeBlockedConfigs(JSON.parse(saved));
      }
    } catch (e) {}
    return sanitizeBlockedConfigs(null);
  });

  // Admin orders and refresh status
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [saksTickets, setSaksTickets] = useState<any[]>([]);
  const [supportMessages, setSupportMessages] = useState<any[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [adminSubTab, setAdminSubTab] = useState<"orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage" | "logs">("orders");

  // Global Pop-Up Alert State for new arrivals (Orders, SAKs, Support, Chat)
  const [globalArrivalAlert, setGlobalArrivalAlert] = useState<MessengerAlertData | null>(null);
  const [adminChatTargetUser, setAdminChatTargetUser] = useState<string | null>(null);

  // Registra o timestamp em que esta sessão foi iniciada no navegador
  // Pedidos e chamados criados antes dessa sessão NÃO devem disparar alertas de novidade
  const sessionStartTimeRef = useRef<number>(Date.now());
  const knownOrdersRef = useRef<Set<string>>(new Set());
  const knownSaksRef = useRef<Set<string>>(new Set());
  const knownSupportRef = useRef<Set<string>>(new Set());
  const knownChatCountRef = useRef<number>(-1);
  const isInitialDataLoadedRef = useRef<boolean>(false);

  // Recupera chaves já conhecidas nesta aba para evitar repetições
  useEffect(() => {
    try {
      const storedOrders = sessionStorage.getItem("karolicias_known_orders");
      if (storedOrders) {
        const arr = JSON.parse(storedOrders);
        if (Array.isArray(arr)) arr.forEach((k: string) => knownOrdersRef.current.add(String(k).trim().toUpperCase()));
      }
      const storedSaks = sessionStorage.getItem("karolicias_known_saks");
      if (storedSaks) {
        const arr = JSON.parse(storedSaks);
        if (Array.isArray(arr)) arr.forEach((k: string) => knownSaksRef.current.add(String(k).trim().toUpperCase()));
      }
      const storedSupp = sessionStorage.getItem("karolicias_known_support");
      if (storedSupp) {
        const arr = JSON.parse(storedSupp);
        if (Array.isArray(arr)) arr.forEach((k: string) => knownSupportRef.current.add(String(k).trim().toUpperCase()));
      }
    } catch {}
  }, []);

  // Auto-dismiss do alerta pop-up após 10 segundos ou tecla ESC para não travar o uso do sistema
  useEffect(() => {
    if (!globalArrivalAlert) return;
    const timer = setTimeout(() => {
      setGlobalArrivalAlert(null);
    }, 10000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGlobalArrivalAlert(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [globalArrivalAlert]);

  // Multi-frequency chime sound alert
  const playNewArrivalAlertSound = (type: "pedido" | "sak" | "suporte" | "chat") => {
    try {
      if (type === "chat") {
        playMessengerDingSound();
        return;
      }
      if (type === "pedido") {
        playOrderChimeSound();
        return;
      }

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }

      const playNote = (freq: number, startTime: number, duration: number, oscType: OscillatorType = "sine") => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.setValueAtTime(freq, startTime);
        osc.type = oscType;
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = audioCtx.currentTime;
      if (type === "sak") {
        playNote(880.00, now, 0.25, "square"); // A5
        playNote(1174.66, now + 0.15, 0.35, "square"); // D6
      } else {
        playNote(659.25, now, 0.3, "sine");
        playNote(880.00, now + 0.15, 0.4, "sine");
      }
    } catch (e) {
      console.warn("AudioContext alert warning:", e);
    }
  };

  // Helper de validação: Apenas Sofia e Jeosadaque (administradores master) podem receber notificações e alertas de pedidos
  const isAuthorizedManager = (email: string | null, role: string | null): boolean => {
    if (!email || role !== "gestor") return false;
    const clean = email.trim().toLowerCase();
    // jeosadaque.silva (conta de usuário padrão) nunca tem permissões de gestor; apenas jeosadaque.silva@gmail.com (login admin)
    return (
      clean === "jeosadaque.silva@gmail.com" ||
      clean.startsWith("jeosadaque@") ||
      clean === "sofia" ||
      clean === "sofia.karolicias" ||
      clean.startsWith("sofia@") ||
      clean.startsWith("sofia.karolicias") ||
      clean === "admin@karolicias.com.br" ||
      clean === "gestor"
    );
  };

  const triggerGlobalArrivalAlert = (alertData: MessengerAlertData) => {
    // BLOQUEIO RESTRITO: Clientes NUNCA devem receber alertas ou notificações de pedidos de terceiros.
    // Somente Sofia e Jeosadaque têm autorização para receber pedidos, SAK e suporte de outros clientes.
    // MENSAGENS DE CHAT: Devem ser recebidas tanto por gestores (quando cliente manda) quanto por clientes (quando equipe responde)!
    if (alertData.type !== "chat" && !isAuthorizedManager(loggedUserEmail, loggedUserRole)) {
      return;
    }

    playNewArrivalAlertSound(alertData.type);
    setGlobalArrivalAlert(alertData);

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(alertData.title, {
          body: alertData.messageText || alertData.description,
          icon: "/favicon.ico"
        });
      } catch {}
    }
  };

  // Helper de verificação: Pedido histórico ou já processado/entregue NUNCA deve disparar alerta de novo pedido
  const isOrderHistoricOrProcessed = (order: Order): boolean => {
    const st = String(order.status || "").toLowerCase().trim();
    // Se já está entregue, finalizado, cancelado, aprovado ou em preparo/rota, NÃO é novo pedido
    if (
      st === "finalizado" || 
      st === "entregue" || 
      st === "cancelado" || 
      st === "pronto" || 
      st === "em rota" || 
      st === "saiu para entrega" ||
      st === "aprovado" || 
      st === "preparando"
    ) {
      return true;
    }

    // Se a data de criação do pedido é anterior ao início da sessão desta aba (com tolerância de 2 min)
    const createdTime = order.createdAt ? new Date(order.createdAt).getTime() : 0;
    if (createdTime > 0 && createdTime < (sessionStartTimeRef.current - 120000)) {
      return true;
    }

    return false;
  };

  // Helper para SAKs: chamados antigos ou já resolvidos não disparam alerta
  const isSakHistoricOrProcessed = (sak: any): boolean => {
    const st = String(sak.status || "").toLowerCase().trim();
    if (st === "resolvido" || st === "finalizado" || st === "concluído" || st === "cancelado" || st === "fechado") {
      return true;
    }
    const createdTime = (sak.created_at || sak.createdAt) ? new Date(sak.created_at || sak.createdAt).getTime() : 0;
    if (createdTime > 0 && createdTime < (sessionStartTimeRef.current - 120000)) {
      return true;
    }
    return false;
  };

  // Helper para Suporte: mensagens antigas ou resolvidas não disparam alerta
  const isSupportHistoricOrProcessed = (supp: any): boolean => {
    const st = String(supp.status || "").toLowerCase().trim();
    if (st === "respondido" || st === "resolvido" || st === "finalizado" || st === "concluído") {
      return true;
    }
    const createdTime = (supp.created_at || supp.createdAt) ? new Date(supp.created_at || supp.createdAt).getTime() : 0;
    if (createdTime > 0 && createdTime < (sessionStartTimeRef.current - 120000)) {
      return true;
    }
    return false;
  };

  // Fetch all orders, saks, support & chat with background pop-up alert integration
  const loadAllOrders = async (silent = false, forceRefresh = false) => {
    if (!supabaseService.isConfigured()) return;
    // SEGURANÇA E PRIVACIDADE: Clientes comuns não devem sincronizar pedidos em massa
    if (!isAuthorizedManager(loggedUserEmail, loggedUserRole)) {
      return;
    }

    if (!silent || allOrders.length === 0) setIsRefreshing(true);
    try {
      const mappedData: Order[] = await supabaseService.getOrders(undefined, false, forceRefresh);
      const saksResp = await supabaseService.getSaksTickets();
      const supportResp = await supabaseService.getSupportMessages();
      const receiver = loggedUserRole === "gestor" ? "admin@karolicias.com.br" : (loggedUserEmail || "admin@karolicias.com.br");
      const unreadCount = await supabaseService.getUnreadCount(receiver);

      if (mappedData) {
        mappedData.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });

        // Auto-finalize orders whose pickup date has passed
        const ordersToAutoFinalize = mappedData.filter(o => {
          const isDone = o.status === "Finalizado" || o.status === "Cancelado" ||
                         o.status?.toLowerCase() === "finalizado" || o.status?.toLowerCase() === "cancelado";
          if (isDone) return false;
          return isDateBeforeToday(o.pickupDate);
        });

        if (ordersToAutoFinalize.length > 0) {
          ordersToAutoFinalize.forEach(order => { order.status = "Finalizado"; });
          Promise.all(ordersToAutoFinalize.map(order => 
            supabaseService.updateOrderStatus(order.id || "", order.protocol, "Finalizado")
          )).catch(() => {});
        }

        setAllOrders(mappedData);
      }

      if (saksResp) setSaksTickets(saksResp);
      if (supportResp) setSupportMessages(supportResp);

      // 1. CARGA INICIAL: Preenche todas as entidades existentes no banco sem disparar nenhum alerta
      if (!isInitialDataLoadedRef.current) {
        if (mappedData) {
          mappedData.forEach(o => {
            if (o.protocol) knownOrdersRef.current.add(String(o.protocol).trim().toUpperCase());
            if (o.id) knownOrdersRef.current.add(String(o.id).trim().toUpperCase());
          });
        }
        if (saksResp) {
          saksResp.forEach(s => {
            const key = String(s.protocolo || s.protocol || s.id || "").trim().toUpperCase();
            if (key) knownSaksRef.current.add(key);
          });
        }
        if (supportResp) {
          supportResp.forEach(s => {
            const key = String(s.protocolo || s.protocol || s.id || "").trim().toUpperCase();
            if (key) knownSupportRef.current.add(key);
          });
        }
        knownChatCountRef.current = unreadCount;
        isInitialDataLoadedRef.current = true;

        try {
          sessionStorage.setItem("karolicias_known_orders", JSON.stringify(Array.from(knownOrdersRef.current)));
          sessionStorage.setItem("karolicias_known_saks", JSON.stringify(Array.from(knownSaksRef.current)));
          sessionStorage.setItem("karolicias_known_support", JSON.stringify(Array.from(knownSupportRef.current)));
        } catch {}

        return;
      }

      // 2. DETECÇÃO RESTRITA DE NOVOS ITENS REAIS (Somente itens genuinamente novos cadastrados no banco)

      // A. Novos Pedidos
      if (mappedData && mappedData.length > 0) {
        let alerted = false;
        for (const order of mappedData) {
          const protoKey = order.protocol ? String(order.protocol).trim().toUpperCase() : "";
          const idKey = order.id ? String(order.id).trim().toUpperCase() : "";
          const isKnown = (protoKey && knownOrdersRef.current.has(protoKey)) || (idKey && knownOrdersRef.current.has(idKey));

          if (isKnown) {
            continue;
          }

          // Se é histórico antigo ou pedido já entregue/finalizado/aprovado, marca silenciosamente como conhecido
          if (isOrderHistoricOrProcessed(order)) {
            if (protoKey) knownOrdersRef.current.add(protoKey);
            if (idKey) knownOrdersRef.current.add(idKey);
            continue;
          }

          // Se passou aqui, é um NOVO PEDIDO legítimo recebido em tempo real!
          if (protoKey) knownOrdersRef.current.add(protoKey);
          if (idKey) knownOrdersRef.current.add(idKey);

          if (!alerted) {
            alerted = true;
            triggerGlobalArrivalAlert({
              type: "pedido",
              title: "🎉 Novo Pedido Recebido!",
              description: `O cliente ${order.clientName || 'Cliente'} (Protocolo: #${order.protocol}) acabou de enviar uma nova encomenda de R$ ${order.totalValue}.`,
              protocol: order.protocol,
              client: order.clientName,
              subTab: "orders"
            });
          }
        }

        // Registra todos os pedidos carregados para que nenhum histórico remanescente seja alertado
        mappedData.forEach(o => {
          if (o.protocol) knownOrdersRef.current.add(String(o.protocol).trim().toUpperCase());
          if (o.id) knownOrdersRef.current.add(String(o.id).trim().toUpperCase());
        });
      }

      // B. Novos Chamados SAK
      if (saksResp && saksResp.length > 0) {
        let alertedSak = false;
        for (const sak of saksResp) {
          const key = String(sak.protocolo || sak.protocol || sak.id || "").trim().toUpperCase();
          if (!key || knownSaksRef.current.has(key)) continue;

          if (isSakHistoricOrProcessed(sak)) {
            knownSaksRef.current.add(key);
            continue;
          }

          knownSaksRef.current.add(key);
          if (!alertedSak) {
            alertedSak = true;
            const name = sak.nomeCompleto || sak.author || "Cliente";
            const prot = sak.protocolo || sak.protocol || "SAK";
            triggerGlobalArrivalAlert({
              type: "sak",
              title: "⚠️ Novo Chamado SAK!",
              description: `Um novo chamado de ouvidoria/SAK (Protocolo: #${prot}) foi aberto por ${name}.`,
              protocol: prot,
              client: name,
              subTab: "saks"
            });
          }
        }

        saksResp.forEach(s => {
          const key = String(s.protocolo || s.protocol || s.id || "").trim().toUpperCase();
          if (key) knownSaksRef.current.add(key);
        });
      }

      // C. Novas Mensagens de Suporte
      if (supportResp && supportResp.length > 0) {
        let alertedSupport = false;
        for (const supp of supportResp) {
          const key = String(supp.protocolo || supp.protocol || supp.id || "").trim().toUpperCase();
          if (!key || knownSupportRef.current.has(key)) continue;

          if (isSupportHistoricOrProcessed(supp)) {
            knownSupportRef.current.add(key);
            continue;
          }

          knownSupportRef.current.add(key);
          if (!alertedSupport) {
            alertedSupport = true;
            const name = supp.nomeCompleto || supp.author || "Cliente";
            const prot = supp.protocolo || supp.protocol || "SUPORTE";
            const subject = supp.assuntoPrincipal || supp.details || "Dúvida";
            triggerGlobalArrivalAlert({
              type: "suporte",
              title: "💬 Nova Solicitação de Suporte!",
              description: `Solicitação de atendimento (${subject}) enviada por ${name}.`,
              protocol: prot,
              client: name,
              subTab: "suporte"
            });
          }
        }

        supportResp.forEach(s => {
          const key = String(s.protocolo || s.protocol || s.id || "").trim().toUpperCase();
          if (key) knownSupportRef.current.add(key);
        });
      }

      // D. Contagem de chat é gerenciada exclusivamente pelo listener em tempo real (subscribeToIncomingChat + checkChat)
      knownChatCountRef.current = unreadCount;

      // Salva snapshot na sessionStorage
      try {
        sessionStorage.setItem("karolicias_known_orders", JSON.stringify(Array.from(knownOrdersRef.current)));
        sessionStorage.setItem("karolicias_known_saks", JSON.stringify(Array.from(knownSaksRef.current)));
        sessionStorage.setItem("karolicias_known_support", JSON.stringify(Array.from(knownSupportRef.current)));
      } catch {}

    } catch (err: any) {
      console.warn("Aviso na sincronização:", err?.message || err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Load configs and user session on mount + Request Notification Permission
  useEffect(() => {
    const savedUser = localStorage.getItem(USER_SESSION_KEY);
    const rawSavedRole = localStorage.getItem("karolicias_user_role") || "client";
    const cleanSavedUser = (savedUser || "").trim().toLowerCase();
    const isCanonicalManager = Boolean(
      cleanSavedUser && (
        cleanSavedUser === "sofia" ||
        cleanSavedUser === "sofia.karolicias" ||
        cleanSavedUser.startsWith("sofia@") ||
        cleanSavedUser.startsWith("sofia.karolicias") ||
        cleanSavedUser === "jeosadaque.silva@gmail.com" ||
        cleanSavedUser.startsWith("jeosadaque@") ||
        cleanSavedUser === "admin@karolicias.com.br" ||
        cleanSavedUser === "gestor"
      )
    );
    const isPlainJeosadaqueUser = cleanSavedUser === "jeosadaque.silva" || cleanSavedUser === "jeosadaque";
    const savedRole = isCanonicalManager ? "gestor" : (isPlainJeosadaqueUser && rawSavedRole === "gestor" ? "user" : rawSavedRole);

    if (savedUser) {
      if (isCanonicalManager && rawSavedRole !== "gestor") {
        localStorage.setItem("karolicias_user_role", "gestor");
      } else if (isPlainJeosadaqueUser && rawSavedRole === "gestor") {
        localStorage.setItem("karolicias_user_role", "user");
      }
      setLoggedUserEmail(savedUser);
      setLoggedUserRole(savedRole);
      if (savedRole === "gestor") {
        setActiveTab("admin");
      }
      Promise.all([
        supabaseService.getAppUsers().catch(() => []),
        supabaseService.getUserAvatarsMap().catch(() => ({} as Record<string, any>))
      ]).then(([users, avatarsMap]) => {
        const lookupKeys = getUserProfileLookupKeys(savedUser);
        const found = users.find(u => lookupKeys.includes(String(u.email || "").trim().toLowerCase()));
        let resolvedName = found?.nome || found?.name || "";
        let resolvedAvatar = found?.avatar_url || "";
        for (const k of lookupKeys) {
          const av = avatarsMap[k];
          if (av) {
            if (!resolvedName && av.nome) resolvedName = av.nome;
            if (!resolvedAvatar && av.avatar_url) resolvedAvatar = av.avatar_url;
          }
        }
        if (resolvedName) setLoggedUserName(resolvedName);
        if (resolvedAvatar) setLoggedUserAvatar(resolvedAvatar);
      }).catch(() => {});
    }

    const isManager = isAuthorizedManager(savedUser, savedRole);

    // Permissão de notificação é exclusiva para gestores (o carregamento de pedidos ocorre no efeito de sessão abaixo)
    if (isManager) {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }

    // 1. Subscribe to blocked configs in real-time (já executa a leitura inicial)
    const unsubscribe = supabaseService.subscribeToBlockedConfigs((realtimeConfigs) => {
      if (realtimeConfigs) {
        const sanitized = sanitizeBlockedConfigs(realtimeConfigs);
        setBlockedConfigs(sanitized);
        localStorage.setItem("karolicias_blocked_configs", JSON.stringify(sanitized));
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Poll backup a cada 3 min + Realtime para novas encomendas EXCLUSIVAMENTE para Sofia e Jeosadaque (Gestores)
  useEffect(() => {
    if (!isAuthorizedManager(loggedUserEmail, loggedUserRole)) {
      return;
    }

    loadAllOrders(true);

    let realtimeDebounce: any = null;
    const unsubRealtime = supabaseService.subscribeToOrdersRealtime(() => {
      if (realtimeDebounce) clearTimeout(realtimeDebounce);
      realtimeDebounce = setTimeout(() => {
        if (!document.hidden) {
          loadAllOrders(true);
        }
      }, 4000);
    });

    const interval = setInterval(() => {
      if (!document.hidden) {
        loadAllOrders(true);
      }
    }, 180000);

    return () => {
      if (realtimeDebounce) clearTimeout(realtimeDebounce);
      unsubRealtime();
      clearInterval(interval);
    };
  }, [loggedUserEmail, loggedUserRole]);

  // Realtime & Periodic Poll for chat messages
  useEffect(() => {
    if (!loggedUserEmail) return;

    const cleanCurrentUser = loggedUserEmail.trim().toLowerCase();
    const isManager = isAuthorizedManager(loggedUserEmail, loggedUserRole);
    const receiver = isManager ? "admin@karolicias.com.br" : cleanCurrentUser;
    let unreadInitialized = false;

    const isMessageFromSelf = (rawSender: string): boolean => {
      const s = String(rawSender || "").trim().toLowerCase();
      if (!s) return true;
      if (s === cleanCurrentUser) return true;
      if (cleanCurrentUser === "sofia@karolicias.com.br" && (s === "sofia.karolicias" || s === "sofia")) return true;
      if (isManager && s === "admin@karolicias.com.br") return true;
      return false;
    };

    const resolveChatSenderInfo = async (rawSender: string) => {
      const sender = String(rawSender || "").trim().toLowerCase();
      if (!sender) {
        return { senderName: "Cliente", senderAvatar: "" };
      }

      const lookupKeys = getUserProfileLookupKeys(sender);
      const localPart = sender.split("@")[0];
      let senderName = sender === "admin@karolicias.com.br" ? "Karolícias Confeitaria" : localPart || "Cliente";
      let senderAvatar = "";

      try {
        const [avatarsMap, users] = await Promise.all([
          supabaseService.getUserAvatarsMap().catch(() => ({} as Record<string, any>)),
          supabaseService.getAppUsers().catch(() => [])
        ]);

        for (const k of lookupKeys) {
          const av = avatarsMap[k];
          if (av) {
            if (av.nome && (senderName === localPart || senderName === "Cliente" || senderName === "Karolícias Confeitaria")) {
              senderName = av.nome;
            }
            if (av.avatar_url && !senderAvatar) {
              senderAvatar = av.avatar_url;
            }
          }
        }

        const found = users.find(u => lookupKeys.includes(String(u.email || "").trim().toLowerCase()));
        if (found) {
          if ((found.nome || found.name) && (senderName === localPart || senderName === "Cliente")) {
            senderName = found.nome || found.name;
          }
          if (found.avatar_url && !senderAvatar) {
            senderAvatar = found.avatar_url;
          }
        }
      } catch {}

      if (!isAdminTeamEmail(sender) && (!senderName || senderName === localPart)) {
        const orderMatch = allOrders.find(
          o => String((o as any).email || "").trim().toLowerCase() === sender && o.clientName
        );
        if (orderMatch?.clientName) {
          senderName = orderMatch.clientName;
        }
      }

      return { senderName, senderAvatar };
    };

    // 1. Inscrição em tempo real (Firestore onSnapshot limitado + canal Supabase)
    const unsubRealtimeChat = supabaseService.subscribeToIncomingChat(receiver, async (msg: any) => {
      const sender = String(msg.sender_email || "").trim().toLowerCase();
      if (isMessageFromSelf(sender)) return;

      const { senderName, senderAvatar } = await resolveChatSenderInfo(sender);

      try {
        window.dispatchEvent(new CustomEvent("karolicias_chat_message", { detail: msg }));
      } catch {}

      setUnreadChatCount((prev) => prev + 1);

      triggerGlobalArrivalAlert({
        type: "chat",
        title: senderName,
        description: msg.message || "Nova mensagem recebida.",
        senderName,
        senderEmail: sender,
        senderAvatar,
        messageText: msg.message || "",
        protocol: "CHAT",
        client: senderName,
        subTab: "chat"
      });
    }, cleanCurrentUser);

    // 2. Fallback de contagem (executa na montagem e a cada 45s)
    const checkChat = async (force = false) => {
      if (document.hidden) return;
      const count = await supabaseService.getUnreadCount(receiver, force, cleanCurrentUser);
      const wasInitialized = unreadInitialized;
      unreadInitialized = true;

      setUnreadChatCount((prevCount) => {
        if (wasInitialized && count > prevCount && prevCount >= 0 && !force) {
          const diff = count - prevCount;
          supabaseService.getLatestUnreadMessage(receiver, cleanCurrentUser).then(async (latest: any) => {
            if (!latest) return;
            const sender = String(latest?.sender_email || "").trim().toLowerCase();
            if (isMessageFromSelf(sender)) return;
            const msgTime = latest.created_at ? new Date(latest.created_at).getTime() : 0;
            if (msgTime > 0 && msgTime < sessionStartTimeRef.current - 120000) return;

            const { senderName, senderAvatar } = await resolveChatSenderInfo(sender);

            triggerGlobalArrivalAlert({
              type: "chat",
              title: senderName,
              description: latest?.message || `Você recebeu ${diff === 1 ? 'uma nova mensagem' : `${diff} novas mensagens`} no chat.`,
              senderName,
              senderEmail: sender,
              senderAvatar,
              messageText: latest?.message || `Você recebeu ${diff === 1 ? 'uma nova mensagem' : `${diff} novas mensagens`} no chat.`,
              protocol: "CHAT",
              client: senderName,
              subTab: "chat"
            });
          });
        }
        return count;
      });
    };

    const handleChatRead = () => {
      checkChat(true);
    };

    checkChat(false);
    window.addEventListener("karolicias_chat_read", handleChatRead);
    const interval = setInterval(() => checkChat(false), 45000);

    return () => {
      unsubRealtimeChat();
      window.removeEventListener("karolicias_chat_read", handleChatRead);
      clearInterval(interval);
    };
  }, [loggedUserEmail, loggedUserRole]);

  // Update user presence periodically (every 75 seconds) if logged in
  useEffect(() => {
    let interval: any;
    if (loggedUserEmail) {
      const updatePresence = async () => {
        if (!document.hidden) {
          await supabaseService.updateUserPresence(loggedUserEmail);
        }
      };
      updatePresence();
      interval = setInterval(updatePresence, 75000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loggedUserEmail]);

  // Scroll to active content area when swapping tabs
  const handleTabTransition = (tab: string) => {
    // Cardápio invisível para o cliente
    if (tab === "cardapio") {
      setActiveTab("menu");
      return;
    }

    // Se um gestor clicar na aba "Chat", direciona diretamente para a Central de Atendimento (AdminChatView)
    if (tab === "chat" && isAuthorizedManager(loggedUserEmail, loggedUserRole)) {
      setAdminSubTab("chat");
      setActiveTab("admin");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // If they were navigating to "rastreamento", scroll them to tracking field directly
    if (tab === "rastreamento") {
      setActiveTab("menu");
      setTimeout(() => {
        const el = document.getElementById("tracking-input-field");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
      }, 100);
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Auth Operations Handler
  const handleAuthSubmit = async (
    email: string,
    password: string,
    isRegistering: boolean,
    name?: string,
    phone?: string,
    birthDate?: string
  ): Promise<{ success: boolean; message: string }> => {
    try {
      if (isRegistering) {
        const exists = await supabaseService.checkUserExists(email);
        if (exists) {
          return { success: false, message: "Este nome de usuário já está cadastrado!" };
        }

        await supabaseService.registerUser(email, password, name, phone, birthDate);
        return { success: true, message: "Cadastro realizado com sucesso na nuvem!" };
      } else {
        const user = await supabaseService.loginUser(email, password);
        if (user) {
          const canonicalEmail = String(user.email || email).trim().toLowerCase();
          localStorage.setItem(USER_SESSION_KEY, canonicalEmail);
          localStorage.setItem("karolicias_user_role", user.role);
          setLoggedUserEmail(canonicalEmail);
          setLoggedUserRole(user.role);
          setLoggedUserName(user.nome || user.name || null);
          setLoggedUserAvatar(user.avatar_url || null);
          if (user.role === "gestor") {
            handleTabTransition("admin");
            if ("Notification" in window && Notification.permission === "default") {
              Notification.requestPermission().catch(() => {});
            }
          } else if (activeTab === "admin") {
            handleTabTransition("menu");
          }
          return { success: true, message: "Login realizado com sucesso! Sincronizado." };
        } else {
          return { success: false, message: "Usuário ou senha incorretos." };
        }
      }
    } catch (err: any) {
      return { success: false, message: err.message || "Falha na conexão com o Supabase." };
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(USER_SESSION_KEY);
    localStorage.removeItem("karolicias_user_role");
    setLoggedUserEmail(null);
    setLoggedUserRole(null);
    setLoggedUserName(null);
    setLoggedUserAvatar(null);
    setAllOrders([]);
    setSaksTickets([]);
    setSupportMessages([]);
    setGlobalArrivalAlert(null);
    handleTabTransition("menu");
  };

  const handleSearchWithQuery = async (queryToSearch: string) => {
    const query = queryToSearch.trim();
    if (!query) {
      setFeedbackError("Por favor, digite seu nome ou número de protocolo (KGL-xxx) para buscar.");
      return;
    }

    setFeedbackError("");
    setIsSearching(true);
    setSearchHasRun(true);

    try {
      const results = await supabaseService.searchOrders(query);
      setSearchResults(results);
    } catch (err: any) {
      console.error(err);
      setFeedbackError(err.message || "Houve uma falha na consulta dos dados.");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Order search action
  const handleSearch = async () => {
    await handleSearchWithQuery(searchQuery);
  };

  // Navigation menu buttons definition
  const baseButtons = [
    { id: "menu", label: "Início", icon: Layers },
    ...(loggedUserRole === "gestor" ? [{ id: "admin", label: "Administração ⚙️", icon: Users }] : []),
    // Cardápio temporariamente invisível para clientes conforme solicitação
    { id: "encomenda", label: "Encomendas", icon: ShoppingBag },
    { id: "anonovo", label: "Pedidos de Ano Novo", icon: Sparkles },
    { id: "saks", label: "SAK's", icon: Headset },
    { id: "atendente", label: "Suporte", icon: MessageSquare },
    { id: "unidades", label: "Endereços", icon: MapPin }
  ];

  if (loggedUserEmail) {
    baseButtons.push({ id: "chat", label: "Chat", icon: MessageCircle });
  }

  const tabButtons = baseButtons;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 bg-[#fcf7f5] text-gray-800 selection:bg-amber-100 selection relative overflow-hidden theme-natal-site`}>
      
      {/* 1. FLOATING WATERMARK DECORATION */}
      <div className="karolicias-watermark" />

      {/* 2. GENTLE CHRISTMAS SNOWFALL */}
      <SnowfallOverlay />

      {/* Universal Chat Toast */}
      {chatToast.show && (
        <div className="fixed top-4 right-4 z-50 bg-[#1a3d28] border border-[#c8993a]/70 text-white px-5 py-3 rounded-2xl shadow-lg shadow-[#1a3d28]/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <MessageCircle className="w-6 h-6 text-[#e5c678] animate-pulse" />
          <p className="font-bold text-sm">{chatToast.message}</p>
        </div>
      )}

      {/* Brand Header */}
      <Header 
        userEmail={loggedUserEmail} 
        userName={loggedUserName}
        userAvatarUrl={loggedUserAvatar}
        onLogout={handleLogout} 
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        isCupTheme={isCupTheme}
        onToggleCupTheme={toggleCupTheme}
        canInstall={!!deferredPrompt}
        onInstall={handleInstallClick}
        setActiveTab={handleTabTransition}
      />

      {/* User Profile Modal */}
      {isProfileModalOpen && loggedUserEmail && (
        <UserProfileModal
          userEmail={loggedUserEmail}
          supabase={supabaseService}
          onClose={() => setIsProfileModalOpen(false)}
          onProfileUpdated={(newName, newAvatar) => {
            setLoggedUserName(newName);
            if (newAvatar !== undefined) setLoggedUserAvatar(newAvatar);
          }}
        />
      )}

      {/* Main Container */}
      <main className="flex-grow w-full mx-auto px-4 sm:px-6 py-4 space-y-6 relative z-10 transition-all duration-300 max-w-7xl">
        
        {/* PWA INSTALL BANNER */}
        {deferredPrompt && (
          <div className="natal-pine-bg border border-[#c8993a]/60 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3 text-white">
              <div className="bg-white/15 border border-[#c8993a]/40 p-2 rounded-xl">
                <Download className="w-6 h-6 text-[#e5c678]" />
              </div>
              <div>
                <h4 className="font-black">Instale o App Karolícias</h4>
                <p className="text-xs text-[#fde2ea]">Tenha acesso rápido e fácil direto do seu celular, computador ou tablet!</p>
              </div>
            </div>
            <div className="flex w-full sm:w-auto gap-2">
              <button 
                onClick={() => setDeferredPrompt(null)}
                className="flex-1 sm:flex-none px-4 py-2 bg-[#122b1c] hover:bg-[#0d1f14] border border-white/15 text-white font-bold rounded-xl text-sm transition text-center cursor-pointer"
              >
                Agora não
              </button>
              <button 
                onClick={handleInstallClick}
                className="flex-1 sm:flex-none px-6 py-2 bg-[#e84878] hover:bg-[#d63667] text-white font-black rounded-xl text-sm shadow transition flex items-center justify-center gap-2 cursor-pointer"
              >
                Instalar App
              </button>
            </div>
          </div>
        )}

        {/* UPPER TAB SELECTOR BAR */}
        <div className="relative -mx-4 md:mx-0">
          <div className={`absolute top-0 bottom-4 right-0 w-10 bg-gradient-to-l pointer-events-none md:hidden z-10 from-[#fcf7f5] to-transparent`} />
          <div className={`absolute top-0 bottom-4 left-0 w-6 bg-gradient-to-r pointer-events-none md:hidden z-10 from-[#fcf7f5] to-transparent`} />
          
          <div className="overflow-x-auto scrollbar-none px-4 md:px-0 pb-4 pt-2" id="global-scroller-tabs">
            <div className="flex items-center md:justify-center gap-2 w-max min-w-full">
              {tabButtons.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                const isStoreEffectivelyClosed = isStoreCurrentlyClosed(blockedConfigs).isClosed;
                const isAnoNovoClosed = isStoreCurrentlyClosed(blockedConfigs, true).isClosed;
                const isAnoNovoMenuBlocked = tab.id === "anonovo" && (isAnoNovoClosed || !!blockedConfigs?.anoNovoBlocked);
                const isEncomendaDisabled = tab.id === "encomenda" && isStoreEffectivelyClosed;
                const isTabDisabled = isEncomendaDisabled || isAnoNovoMenuBlocked;
                const isAnoNovoTab = tab.id === "anonovo";
                return (
                  <button
                    key={tab.id}
                    disabled={isTabDisabled}
                    onClick={() => {
                      if (!isTabDisabled) handleTabTransition(tab.id);
                    }}
                    className={`p-2.5 md:px-4 md:py-2.5 rounded-full shrink-0 flex items-center justify-center md:space-x-1.5 transition duration-150 border relative ${
                      isTabDisabled 
                        ? ("bg-white border-pink-200 text-gray-500 opacity-60 cursor-not-allowed hidden md:flex") 
                        : isActive 
                        ? "bg-[#1a2e22] border-[#c8993a] text-white shadow-md transform scale-105 cursor-pointer" 
                        : isAnoNovoTab
                        ? "bg-[#1a2e22]/10 border-[#c8993a]/70 text-[#1a2e22] hover:bg-[#1a2e22]/20 shadow-sm cursor-pointer"
                        : ("bg-white/95 backdrop-blur-sm border-[#c8993a]/30 text-gray-700 hover:border-[#c8993a] hover:text-[#1a2e22] hover:bg-white shadow-sm cursor-pointer")
                    }`}
                    id={`tab-pill-${tab.id}`}
                  >
                    <TabIcon className={`w-5 h-5 md:w-4.5 md:h-4.5 shrink-0 ${isTabDisabled ? "grayscale" : isActive ? "text-[#e5c678]" : isAnoNovoTab ? "text-[#1a2e22]" : "text-[#e84878]"}`} />
                    <span className="hidden md:inline md:text-[13px] font-black">{tab.label}</span>
                    {tab.id === "chat" && unreadChatCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black h-4 min-w-[16px] flex items-center justify-center rounded-full px-1 shadow-sm border border-white z-10">
                        {unreadChatCount}
                      </span>
                    )}
                    {tab.id === "chat" && unreadChatCount === 0 && (
                       <span className="relative flex h-2.5 w-2.5 ml-1 z-10">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500 border border-white"></span>
                      </span>
                    )}
                    {isTabDisabled && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3 z-10">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RENDERING ROTATOR ENGINE */}
        <div className="transition-all duration-300" id="portal-content-viewbox">
          
          {activeTab === "menu" && (
            <MenuView 
              onNavigate={handleTabTransition}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              isSearching={isSearching}
              searchResults={searchResults}
              setSearchResults={setSearchResults}
              searchHasRun={searchHasRun}
              setSearchHasRun={setSearchHasRun}
              feedbackError={feedbackError}
              setFeedbackError={setFeedbackError}
              handleSearch={handleSearch}
              blockedConfigs={blockedConfigs}
              loggedUserEmail={loggedUserEmail}
              />
          )}

          {/* Cardápio mantido no código para futuras melhorias, invisível para clientes */}
          {activeTab === "cardapio" && loggedUserRole === "gestor" && (
            <CardapioView 
              onNavigate={handleTabTransition}
              onSelectProduct={() => handleTabTransition("encomenda")}
              blockedConfigs={blockedConfigs}
            />
          )}

          {activeTab === "encomenda" && (
            <EncomendaFormView 
              onBackToMenu={(createdProtocol?: string) => {
                if (createdProtocol) {
                  setSearchQuery(createdProtocol);
                  handleSearchWithQuery(createdProtocol);
                }
                handleTabTransition("menu");
              }} 
              supabaseService={supabaseService}
              blockedConfigs={blockedConfigs}
              />
          )}

          {activeTab === "anonovo" && (
            <AnoNovoFormView 
              onBackToMenu={(createdProtocol?: string) => {
                if (createdProtocol) {
                  setSearchQuery(createdProtocol);
                  handleSearchWithQuery(createdProtocol);
                }
                handleTabTransition("menu");
              }} 
              supabaseService={supabaseService}
              blockedConfigs={blockedConfigs}
            />
          )}

          {activeTab === "saks" && (
            <SaksFormView 
              onBackToMenu={() => handleTabTransition("menu")} 
              supabaseService={supabaseService}
              />
          )}

          {activeTab === "chat" && loggedUserEmail && !isAuthorizedManager(loggedUserEmail, loggedUserRole) && (
            <div className="max-w-4xl mx-auto w-full pt-4 pb-12 px-4 fade-in">
               <UserChatView 
                 userEmail={loggedUserEmail} 
                 userName={loggedUserName}
                 userAvatarUrl={loggedUserAvatar}
                 supabase={supabaseService} 
               />
            </div>
          )}

          {activeTab === "atendente" && (
            <SuporteFormView 
              onBackToMenu={() => handleTabTransition("menu")} 
              supabaseService={supabaseService}
              />
          )}

          {activeTab === "unidades" && (
            <UnidadesView />
          )}

          {activeTab === "politicas" && (
            <PoliticasView />
          )}

          {activeTab === "admin" && isAuthorizedManager(loggedUserEmail, loggedUserRole) && (
            <AdminView 
              supabaseService={supabaseService}
              blockedConfigs={blockedConfigs}
              setBlockedConfigs={async (configs: any) => {
                setBlockedConfigs(configs);
                localStorage.setItem("karolicias_blocked_configs", JSON.stringify(configs));
                await supabaseService.updateBlockedConfigs(configs);
              }}
              orders={allOrders}
              saksTickets={saksTickets}
              supportMessages={supportMessages}
              unreadChatCount={unreadChatCount}
              onRefreshOrders={async () => {
                await loadAllOrders(false, true);
              }}
              isRefreshing={isRefreshing}
              loggedUserEmail={loggedUserEmail}
              loggedUserName={loggedUserName}
              loggedUserAvatar={loggedUserAvatar}
              initialAdminSubTab={adminSubTab}
              initialChatContact={adminChatTargetUser}
              />
          )}

        </div>
      </main>

      {/* WINDOWS LIVE MESSENGER NOTIFICATION TOAST POP-UP (CANTO INFERIOR DIREITO) */}
      {globalArrivalAlert && (
        <MessengerToast
          alert={globalArrivalAlert}
          onOpen={(alert) => {
            if (alert.type === "chat") {
              if (isAuthorizedManager(loggedUserEmail, loggedUserRole)) {
                if (alert.senderEmail && alert.senderEmail !== "admin@karolicias.com.br") {
                  setAdminChatTargetUser(alert.senderEmail);
                }
                setAdminSubTab("chat");
                setActiveTab("admin");
              } else {
                setActiveTab("chat");
              }
            } else {
              if (alert.subTab) {
                setAdminSubTab(alert.subTab);
              }
              setActiveTab("admin");
            }
            setGlobalArrivalAlert(null);
          }}
          onClose={() => setGlobalArrivalAlert(null)}
        />
      )}

      {/* REGISTRATION PROMPT MODAL */}
      {showRegisterPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`relative w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border-2 animate-in zoom-in-95 duration-200 text-center p-6 bg-white border-[#c8993a]/50`}>
            <div className="h-1.5 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
            <img
              src="/assets/natal-theme/web/14-enfeite-k.webp"
              alt="Enfeite Karolícias"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain mx-auto mb-2 mt-1 animate-natal-sway"
            />
            <h3 className={`font-extrabold text-xl mb-2 text-[#1a3d28]`}>Bem vindo a Karolicias!</h3>
            <p className={`text-sm mb-6 text-gray-600`}>
              Cadastre-se para acompanhar suas encomendas com facilidade e ter acesso ao chat exclusivo para conversar em tempo real com a nossa equipe. Leva só um minutinho!
            </p>
            <div className="space-y-3">
              <button 
                onClick={() => {
                  setShowRegisterPrompt(false);
                  setIsAuthModalOpen(true);
                }}
                className={`w-full py-3 font-bold text-white rounded-xl transition bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 cursor-pointer`}
              >
                Sim, quero me cadastrar
              </button>
              <button 
                onClick={() => {
                  setShowRegisterPrompt(false);
                  localStorage.setItem("karolicias_prompt_dismissed", "true");
                }}
                className={`w-full py-2.5 font-semibold text-sm rounded-xl transition bg-white text-gray-700 hover:bg-[#fdeef3] cursor-pointer`}
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP / AUTH MODAL FOR LOGGING IN AND SIGNING UP */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`relative w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border-2 animate-in zoom-in-95 duration-200 bg-[#fcf7f5] border-[#c8993a]/50`}>
            <div className="h-1.5 w-full natal-stripes-bar" />
            {/* Close Button */}
            <div className="absolute right-4 top-5 z-10">
              <button 
                onClick={() => setIsAuthModalOpen(false)}
                className={`p-1.5 rounded-full transition-colors cursor-pointer text-gray-500 hover:text-gray-700 hover:bg-[#fdeef3]`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-1 max-h-[90vh] overflow-y-auto">
              <div className={`p-3 text-center border-b mt-3 border-[#c8993a]/25`}>
                <h3 className={`font-extrabold text-lg text-[#1a3d28]`}>Acessar Conta Karolícias</h3>
                <p className={`text-[11px] font-bold mt-2 text-gray-500 max-w-sm mx-auto leading-tight`}>
                  Conecte-se para gerenciar seus pedidos e ter acesso ao nosso chat exclusivo para conversar em tempo real com a equipe!
                </p>
              </div>

              <div className="px-5 pb-5 pt-3">
                <AuthForm 
                  onAuthSubmit={handleAuthSubmit}
                  isSupabaseConfigured={true}
                  onOpenConfig={() => {}}
                  onSuccess={() => setIsAuthModalOpen(false)}
                  />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Universal footer */}
      <footer className={`border-t transition-colors duration-300 py-5 mt-6 text-center text-xs text-gray-600 relative z-10 bg-white/95 border-[#c8993a]/30`}>
        <div className="max-w-5xl mx-auto px-4 space-y-2">
          <div className="flex items-center justify-center gap-2">
            <img
              src="/assets/natal-theme/web/02-estrela.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="w-4 h-4 object-contain"
            />
            <p className={`font-extrabold tracking-wide text-[#1a3d28]`}>
              Karolícias © {new Date().getFullYear()}
            </p>
            <img
              src="/assets/natal-theme/web/02-estrela.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="w-4 h-4 object-contain"
            />
          </div>
          <p className={`text-[10px] font-medium opacity-70 text-gray-600`}>
            Construido por JS Informática
          </p>
        </div>
      </footer>
    </div>
  );
}
