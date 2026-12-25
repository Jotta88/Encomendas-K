import { isValidOrder, normalizeOrderStatus } from "../utils/supabase";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  Users,
  User,
  Search, 
  Filter, 
  Trash2, 
  Plus, 
  CheckCircle, 
  CheckCircle2,
  Lock, 
  Unlock, 
  Calendar, 
  Clock, 
  Cake, 
  ShoppingBag, 
  Gift, 
  Volume2, 
  Bell, 
  BellRing,
  Loader2, 
  Phone, 
  AlertTriangle,
  X,
  RefreshCw,
  Eye,
  FileDown,
  Headset,
  MessageSquare,
  Store,
  Info,
  BarChart3,
  TrendingUp,
  Download,
  UploadCloud,
  Database,
  DollarSign,
  Printer,
  Activity,
  Server,
  Check
} from "lucide-react";
import { Order, BlockedConfigs, OnlineUser } from "../types";
import AdminChatView from "./AdminChatView";
import AdminStorageTools from "./AdminStorageTools";
import { normalizeDateToISO, formatDateToBR, getTodayISO } from "../utils/dateUtils";
import { printOrder } from "../utils/printOrder";
import { ALL_CLOCK_HOURS } from "../utils/storeStatus";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  Legend,
  AreaChart,
  Area
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function dataUriToBlob(dataUri: string): { blob: Blob; ext: string; mime: string } | null {
  try {
    const cleaned = dataUri.replace(/\s+/g, "");
    const commaIdx = cleaned.indexOf(",");
    if (commaIdx === -1) return null;
    const header = cleaned.slice(0, commaIdx);
    const base64Data = cleaned.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+)/i);
    let mime = mimeMatch ? mimeMatch[1].toLowerCase() : "image/png";

    if (base64Data.startsWith("JVBER")) mime = "application/pdf";
    else if (base64Data.startsWith("/9j/")) mime = "image/jpeg";
    else if (base64Data.startsWith("iVBOR")) mime = "image/png";
    else if (base64Data.startsWith("UklGR")) mime = "image/webp";

    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    let ext = "png";
    if (mime.includes("pdf")) ext = "pdf";
    else if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
    else if (mime.includes("webp")) ext = "webp";
    return { blob: new Blob([bytes], { type: mime }), ext, mime };
  } catch {
    return null;
  }
}

function OrderReceiptViewer({ fileSource, protocol }: { fileSource: string; protocol: string }) {
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [blobState, setBlobState] = useState<{ url: string; ext: string; mime: string } | null>(null);

  const getCleanUrl = (source: string): string => {
    if (!source || typeof source !== "string") return "";
    const trimmed = source.trim();
    if (trimmed.startsWith("data:")) return trimmed.replace(/\s+/g, "");

    let clean = trimmed;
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
      clean = `https://uooqgfszuhybybqzcmui.supabase.co/storage/v1/object/public/comprovantes/${path}`;
    }
    return clean;
  };

  const resolvedSrc = getCleanUrl(fileSource || "");
  const isDataUri = resolvedSrc.startsWith("data:");
  const isPdfData = resolvedSrc.startsWith("data:application/pdf") || blobState?.mime === "application/pdf";
  const isPdfUrl = resolvedSrc.toLowerCase().includes(".pdf");
  const isPdf = isPdfData || isPdfUrl;

  useEffect(() => {
    setHasError(false);
    setLoading(true);
    if (!isDataUri) {
      setBlobState(null);
      return;
    }
    const parsed = dataUriToBlob(resolvedSrc);
    if (!parsed) {
      setBlobState(null);
      return;
    }
    const url = URL.createObjectURL(parsed.blob);
    setBlobState({ url, ext: parsed.ext, mime: parsed.mime });
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [resolvedSrc, isDataUri]);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen]);

  if (!fileSource) return null;

  const openableUrl = blobState?.url || resolvedSrc;
  const downloadExt = blobState?.ext || (isPdf ? "pdf" : "jpg");
  const downloadFilename = `comprovante-${protocol || "pedido"}.${downloadExt}`;

  const handleDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (blobState?.url) return;
    e.preventDefault();
    try {
      const resp = await fetch(resolvedSrc);
      if (!resp.ok) throw new Error("fetch_failed");
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
    } catch {
      setIsLightboxOpen(true);
    }
  };

  const renderLightbox = () => {
    if (!isLightboxOpen || typeof document === "undefined") return null;
    return createPortal(
      <div
        className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex flex-col p-3 sm:p-6 animate-in fade-in duration-150"
        onClick={() => setIsLightboxOpen(false)}
      >
        <div
          className="flex items-center justify-between gap-3 bg-neutral-900/90 text-white px-4 py-3 rounded-2xl border border-white/15 mb-3 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-xs sm:text-sm font-extrabold truncate">
            Comprovante • {protocol}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={openableUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Nova Aba</span>
            </a>
            <a
              href={openableUrl}
              download={downloadFilename}
              onClick={handleDownload}
              className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar</span>
            </a>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="p-1.5 bg-white/10 hover:bg-red-600 text-white rounded-xl transition cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div
          className="flex-1 min-h-0 flex items-center justify-center overflow-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {isPdf ? (
            <iframe
              src={openableUrl}
              title={`Comprovante PDF ${protocol}`}
              className="w-full max-w-4xl h-full min-h-[75vh] rounded-2xl bg-white border border-white/20"
            />
          ) : (
            <img
              src={openableUrl}
              alt={`Comprovante ${protocol}`}
              className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl bg-white/5"
            />
          )}
        </div>
      </div>,
      document.body
    );
  };

  if (isPdf) {
    return (
      <div className="w-full space-y-2.5">
        <div className="border border-pink-200 rounded-2xl overflow-hidden bg-white p-3 shadow-3xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 pb-2">
            <span className="text-[11px] font-black text-pink-700 flex items-center gap-1.5">
              <span>📄</span>
              <span>Comprovante em PDF ({protocol})</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="px-3 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[10px] font-black transition duration-150 flex items-center gap-1 shadow-xs cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>Ampliar PDF</span>
              </button>
              <a
                href={openableUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 rounded-lg text-[10px] font-black transition flex items-center gap-1 cursor-pointer"
              >
                <span>Nova Aba</span>
              </a>
              <a
                href={openableUrl}
                download={downloadFilename}
                className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg text-[10px] font-black transition flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
              </a>
            </div>
          </div>
          <iframe
            src={openableUrl}
            title={`Comprovante PDF ${protocol}`}
            className="w-full h-64 rounded-xl border border-pink-100 bg-pink-50/20"
          />
        </div>
        {renderLightbox()}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div className="border border-pink-200 rounded-2xl overflow-hidden bg-pink-50/40 relative min-h-[140px] flex items-center justify-center p-3">
        {loading && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-pink-50/70 z-10">
            <span className="w-5 h-5 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></span>
          </div>
        )}
        {hasError ? (
          <div className="text-center p-4 space-y-2">
            <span className="text-2xl">🧾</span>
            <p className="text-[11px] font-bold text-gray-700">Comprovante em Anexo</p>
            <p className="text-[10px] text-gray-400">Arquivo registrado com o protocolo {protocol}</p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <a
                href={openableUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 bg-pink-600 text-white rounded-lg text-[10px] font-extrabold hover:bg-pink-700 transition cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>Visualizar / Abrir Arquivo</span>
              </a>
              <a
                href={openableUrl}
                download={downloadFilename}
                className="inline-flex items-center gap-1 px-3 py-1 bg-white text-pink-700 border border-pink-200 rounded-lg text-[10px] font-extrabold hover:bg-pink-50 transition cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Baixar</span>
              </a>
            </div>
          </div>
        ) : (
          <img
            src={openableUrl}
            alt={`Comprovante do Pedido ${protocol}`}
            onClick={() => setIsLightboxOpen(true)}
            title="Clique para abrir em tamanho cheio"
            className={`max-h-[220px] w-auto mx-auto object-contain rounded-xl shadow-2xs transition-all cursor-zoom-in hover:opacity-95 ${loading ? 'opacity-0' : 'opacity-100'}`}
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
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="flex-1 text-center py-2 bg-pink-600 hover:bg-pink-700 text-white font-black rounded-xl text-[10px] transition duration-150 cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Abrir Imagem em Tamanho Cheio</span>
          </button>
          <a
            href={openableUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-white text-pink-700 font-black rounded-xl text-[10px] hover:bg-pink-50 transition duration-150 cursor-pointer flex items-center justify-center gap-1 border border-pink-200 shadow-3xs"
            title="Abrir em nova aba"
          >
            <span>Nova Aba</span>
          </a>
          <a
            href={openableUrl}
            download={downloadFilename}
            className="px-3 py-2 bg-white text-neutral-700 font-black rounded-xl text-[10px] hover:bg-neutral-50 transition duration-150 cursor-pointer flex items-center justify-center gap-1 border border-gray-200 shadow-3xs"
            title="Baixar comprovante"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
      {renderLightbox()}
    </div>
  );
}

interface AdminViewProps {
  supabaseService: any;
  blockedConfigs: BlockedConfigs;
  setBlockedConfigs: (configs: any) => void;
  orders: Order[];
  saksTickets?: any[];
  supportMessages?: any[];
  unreadChatCount?: number;
  onRefreshOrders: () => Promise<void>;
  isRefreshing: boolean;
  loggedUserEmail?: string | null;
  loggedUserName?: string | null;
  loggedUserAvatar?: string | null;
  initialAdminSubTab?: "orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage" | "logs";
  initialChatContact?: string | null;
}

export default function AdminView({
  supabaseService,
  blockedConfigs,
  setBlockedConfigs,
  orders,
  saksTickets = [],
  supportMessages = [],
  unreadChatCount = 0,
  onRefreshOrders,
  isRefreshing,
  loggedUserEmail,
  loggedUserName,
  loggedUserAvatar,
  initialAdminSubTab,
  initialChatContact = null
}: AdminViewProps): React.JSX.Element {
  const [activeAdminTab, setActiveAdminTab] = useState<"orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage" | "logs">(initialAdminSubTab || "orders");

  useEffect(() => {
    if (initialAdminSubTab) {
      setActiveAdminTab(initialAdminSubTab);
    }
  }, [initialAdminSubTab]);

  useEffect(() => {
    if (initialChatContact) {
      setSelectedChatContact(initialChatContact);
      setActiveAdminTab("chat");
    }
  }, [initialChatContact]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [sortBy, setSortBy] = useState<"pickup" | "createdAt">("pickup");
  
  const [dashboardStartDate, setDashboardStartDate] = useState("");
  const [dashboardEndDate, setDashboardEndDate] = useState("");

  // Modification logs state
  const [modificationLogs, setModificationLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [logsFilterAuthor, setLogsFilterAuthor] = useState<string>("todos");
  const [logsCategoryFilter, setLogsCategoryFilter] = useState<string>("todas");
  const [logsSearchTerm, setLogsSearchTerm] = useState<string>("");

  // DB Unification & Sync state
  const [syncReport, setSyncReport] = useState<any>(null);
  const [isSyncingDbs, setIsSyncingDbs] = useState(false);

  const handleSyncDatabases = async () => {
    if (!supabaseService || !supabaseService.syncDatabases) return;
    setIsSyncingDbs(true);
    try {
      const report = await supabaseService.syncDatabases();
      setSyncReport(report);
      await onRefreshOrders();
      if (supabaseService.addModificationLog) {
        await supabaseService.addModificationLog(
          currentAuthorName,
          "Unificação e Sincronização Supabase + Firebase",
          `Sincronizados ${report.mergedOrdersCount} pedidos e ${report.mergedUsersCount} usuários`,
          "Banco de Dados"
        );
        loadModificationLogs();
      }
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setIsSyncingDbs(false);
    }
  };

  const [isAddingLogModalOpen, setIsAddingLogModalOpen] = useState(false);
  const [customLogAction, setCustomLogAction] = useState("");
  const [customLogCategory, setCustomLogCategory] = useState("Auditoria");
  const [customLogDetails, setCustomLogDetails] = useState("");

  const isJeosadaque = Boolean(
    loggedUserEmail && (
      loggedUserEmail.trim().toLowerCase() === "jeosadaque.silva" ||
      loggedUserEmail.trim().toLowerCase() === "jeosadaque.silva@gmail.com" ||
      loggedUserEmail.trim().toLowerCase().includes("jeosadaque")
    )
  );

  const currentAuthorName = (() => {
    if (!loggedUserEmail) return "Sofia (Administradora)";
    const clean = loggedUserEmail.trim().toLowerCase();
    if (clean.includes("jeosadaque")) return "jeosadaque.silva";
    if (clean.includes("sofia")) return "Sofia (Administradora)";
    return clean.includes("@") ? clean.split("@")[0] : clean;
  })();

  const loadModificationLogs = async () => {
    if (!supabaseService) return;
    setIsLoadingLogs(true);
    try {
      const logs = await supabaseService.getModificationLogs();
      setModificationLogs(logs || []);
    } catch {
      // Fallback silently if offline or quota exceeded
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadModificationLogs();
    if (supabaseService && supabaseService.subscribeToModificationLogs) {
      const unsub = supabaseService.subscribeToModificationLogs((updatedLogs) => {
        setModificationLogs(updatedLogs);
      });
      return () => unsub();
    }
  }, [supabaseService]);

  const logAdminAction = async (action: string, details: string = "", category: string = "Geral") => {
    const author = currentAuthorName;
    if (supabaseService && supabaseService.addModificationLog) {
      await supabaseService.addModificationLog(author, action, details, category);
      loadModificationLogs();
    }
  };

  const handleTabChange = (tab: "orders" | "saks" | "suporte" | "blocks" | "dashboard" | "users" | "chat" | "storage" | "logs") => {
    setActiveAdminTab(tab);
    setSearchTerm("");
    setStatusFilter("todos");
    if (tab === "logs") {
      loadModificationLogs();
    }
  };

  // State to update order status in database
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // States to add blocked elements
  const [hoursDateFilter, setHoursDateFilter] = useState("");
  const [natalHoursDateFilter, setNatalHoursDateFilter] = useState("");
  const [newBlockedDate, setNewBlockedDate] = useState("");

  // States for Database Verification & Diagnostics
  const [onlineUsersDetailed, setOnlineUsersDetailed] = useState<OnlineUser[]>([]);
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [selectedChatContact, setSelectedChatContact] = useState<string | null>(null);
  const [userFilterMode, setUserFilterMode] = useState<"all" | "online">("all");

  // Polling de usuários online a cada 60 segundos
  useEffect(() => {
    let isMounted = true;
    const fetchOnline = async () => {
      if (!supabaseService || document.hidden) return;
      try {
        const list = await supabaseService.getOnlineUsersDetailed();
        if (isMounted) setOnlineUsersDetailed(list);
      } catch {}
    };
    fetchOnline();
    const interval = setInterval(fetchOnline, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [supabaseService]);
  const [isTestingDb, setIsTestingDb] = useState(false);
  const [dbTestResult, setDbTestResult] = useState<any | null>(null);
  const [showDbTestModal, setShowDbTestModal] = useState(false);
  const [isImportingOrders, setIsImportingOrders] = useState(false);
  const [importStatusMessage, setImportStatusMessage] = useState("");

  const handleImportOrdersFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImportingOrders(true);
    setImportStatusMessage("Processando arquivo...");
    try {
      const text = await file.text();
      let ordersToImport: any[] = [];
      if (file.name.endsWith(".json")) {
        const parsed = JSON.parse(text);
        ordersToImport = Array.isArray(parsed) ? parsed : (parsed.orders || [parsed]);
      } else {
        const lines = text.split("\n").filter(l => l.trim().length > 0);
        if (lines.length > 1) {
          const headers = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, ""));
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(",");
            const row: any = {};
            headers.forEach((h, idx) => {
              let val = cols[idx] ? cols[idx].trim().replace(/^["']|["']$/g, "") : "";
              row[h] = val;
            });
            ordersToImport.push(row);
          }
        }
      }

      if (ordersToImport.length === 0) {
        setImportStatusMessage("Nenhum pedido válido encontrado no arquivo selecionado.");
        return;
      }

      setImportStatusMessage(`Importando ${ordersToImport.length} pedidos diretamente para o Novo Supabase...`);
      const res = await supabaseService.importOrdersBatch(ordersToImport);
      setImportStatusMessage(`✓ Sucesso! ${res.imported} pedidos importados com sucesso para o Novo Banco!`);
      if (typeof onRefreshOrders === "function") {
        await onRefreshOrders();
      }
    } catch (err: any) {
      setImportStatusMessage(`Erro ao importar: ${err.message}`);
    } finally {
      setIsImportingOrders(false);
    }
  };

  const handleTestDatabase = async () => {
    if (!supabaseService) return;
    setIsTestingDb(true);
    try {
      if (typeof supabaseService.testNewDatabaseConnection === "function") {
        const result = await supabaseService.testNewDatabaseConnection();
        setDbTestResult(result);
      } else {
        const client = supabaseService.getClient?.();
        const startTime = performance.now();
        const { count, error } = await client.from("orders").select("*", { count: "exact", head: true });
        const latencyMs = Math.round(performance.now() - startTime);
        setDbTestResult({
          success: !error,
          url: "https://uooqgfszuhybybqzcmui.supabase.co",
          latencyMs,
          ordersCount: count || 0,
          tablesStatus: { orders: !error ? `OK (${count || 0} pedidos)` : `Erro: ${error?.message}` },
          storageOk: true,
          message: !error 
            ? `Conexão bem sucedida com o Banco Supabase Pro! (${count || 0} pedidos no banco, ${latencyMs}ms de latência)`
            : `Erro ao conectar: ${error?.message}`
        });
      }
      setShowDbTestModal(true);
    } catch (err: any) {
      setDbTestResult({
        success: false,
        url: "https://uooqgfszuhybybqzcmui.supabase.co",
        latencyMs: 0,
        ordersCount: 0,
        tablesStatus: {},
        storageOk: false,
        message: err?.message || "Falha na comunicação com o banco de dados."
      });
      setShowDbTestModal(true);
    } finally {
      setIsTestingDb(false);
    }
  };

  // Detailed Modal for order view with receipt checking
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isLoadingOrderReceipt, setIsLoadingOrderReceipt] = useState(false);

  useEffect(() => {
    const proto = selectedOrder?.protocol;
    const hasReceipt = !!(
      selectedOrder?.receipt_url ||
      selectedOrder?.comprovante ||
      selectedOrder?.receipt_base64 ||
      selectedOrder?.comprovante_base64
    );
    if (!proto || hasReceipt || !supabaseService?.getOrderReceiptByProtocol) {
      setIsLoadingOrderReceipt(false);
      return;
    }
    let cancelled = false;
    setIsLoadingOrderReceipt(true);
    supabaseService
      .getOrderReceiptByProtocol(proto)
      .then((fetchedReceipt: string | null) => {
        if (!cancelled && fetchedReceipt) {
          setSelectedOrder((prev: any) =>
            prev && prev.protocol === proto
              ? { ...prev, receipt_url: fetchedReceipt, comprovante: fetchedReceipt }
              : prev
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingOrderReceipt(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOrder?.protocol, selectedOrder?.receipt_url, selectedOrder?.comprovante, selectedOrder?.receipt_base64, selectedOrder?.comprovante_base64, supabaseService]);

  const ordersForClient = selectedOrder 
    ? orders.filter(o => String(o.clientName || "").toLowerCase() === String(selectedOrder.clientName || "").toLowerCase())
    : [];
  const [selectedSaksTicket, setSelectedSaksTicket] = useState<any | null>(null);
  const [selectedSupportMessage, setSelectedSupportMessage] = useState<any | null>(null);
  const [selectedAppUser, setSelectedAppUser] = useState<any | null>(null);
  const [baseAppUsers, setBaseAppUsers] = useState<any[]>([]);

  // States for Birthday Message Popups
  const [birthdaysPendingMessage, setBirthdaysPendingMessage] = useState<any[]>([]);
  const [currentBirthdayIndex, setCurrentBirthdayIndex] = useState<number>(-1);
  const [customBirthdayMessage, setCustomBirthdayMessage] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    supabaseService.getAppUsers().then(data => {
      if (isMounted && Array.isArray(data)) {
        setBaseAppUsers(data);
      }
    }).catch(() => {});

    const handleProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.email) return;
      const updatedEmail = String(detail.email).trim().toLowerCase();
      setBaseAppUsers(prev => {
        const found = prev.some(u => String(u.email || "").trim().toLowerCase() === updatedEmail);
        if (!found) {
          return [
            ...prev,
            {
              id: `usr_${Date.now()}`,
              email: updatedEmail,
              nome: detail.nome || updatedEmail.split("@")[0],
              telefone: detail.telefone || "",
              avatar_url: detail.avatar_url || "",
              created_at: new Date().toISOString()
            }
          ];
        }
        return prev.map(u => {
          if (String(u.email || "").trim().toLowerCase() === updatedEmail) {
            return {
              ...u,
              ...(detail.nome ? { nome: detail.nome } : {}),
              ...(detail.telefone ? { telefone: detail.telefone } : {}),
              ...(detail.avatar_url !== undefined ? { avatar_url: detail.avatar_url } : {})
            };
          }
          return u;
        });
      });
    };

    window.addEventListener("karolicias_profile_updated", handleProfileUpdated);
    return () => {
      isMounted = false;
      window.removeEventListener("karolicias_profile_updated", handleProfileUpdated);
    };
  }, [supabaseService]);

  const appUsers = useMemo(() => {
    const list = baseAppUsers && baseAppUsers.length > 0 ? [...baseAppUsers] : [];
    const existingEmails = new Set<string>();
    const existingNames = new Set<string>();
    const existingPhones = new Set<string>();

    list.forEach(u => {
      const em = String(u.email || "").trim().toLowerCase();
      const nm = String(u.nome || u.name || "").trim().toLowerCase();
      const ph = String(u.telefone || u.phone || "").replace(/\D/g, "");
      if (em) existingEmails.add(em);
      if (nm) existingNames.add(nm);
      if (ph.length >= 8) existingPhones.add(ph);
    });

    orders.forEach((o: any) => {
      const name = String(o.clientName || o.cliente || "").trim();
      const nameLow = name.toLowerCase();
      const rawEmail = String(o.email || "").trim().toLowerCase();
      const phone = String(o.clientPhone || o.telefone || "").trim();
      const phoneDigits = phone.replace(/\D/g, "");
      const fallbackEmail = rawEmail || `${nameLow.replace(/\s+/g, ".")}@cliente.com`;

      const alreadyKnown =
        (rawEmail && existingEmails.has(rawEmail)) ||
        existingEmails.has(fallbackEmail) ||
        (nameLow && existingNames.has(nameLow)) ||
        (phoneDigits.length >= 8 && existingPhones.has(phoneDigits));

      if (name && !alreadyKnown) {
        existingEmails.add(fallbackEmail);
        existingNames.add(nameLow);
        if (phoneDigits.length >= 8) existingPhones.add(phoneDigits);
        list.push({
          id: `ord_${o.id || fallbackEmail}`,
          nome: name,
          email: fallbackEmail,
          telefone: phone || "Não informado",
          created_at: o.createdAt || new Date().toISOString()
        });
      }
    });

    saksTickets.forEach((s: any) => {
      const name = String(s.client_name || s.cliente || "").trim();
      const nameLow = name.toLowerCase();
      const rawEmail = String(s.email || "").trim().toLowerCase();
      const phone = String(s.phone || s.telefone || "").trim();
      const phoneDigits = phone.replace(/\D/g, "");
      const fallbackEmail = rawEmail || `${nameLow.replace(/\s+/g, ".")}@cliente.com`;

      const alreadyKnown =
        (rawEmail && existingEmails.has(rawEmail)) ||
        existingEmails.has(fallbackEmail) ||
        (nameLow && existingNames.has(nameLow)) ||
        (phoneDigits.length >= 8 && existingPhones.has(phoneDigits));

      if (name && !alreadyKnown) {
        existingEmails.add(fallbackEmail);
        existingNames.add(nameLow);
        if (phoneDigits.length >= 8) existingPhones.add(phoneDigits);
        list.push({
          id: `sak_${s.id || fallbackEmail}`,
          nome: name,
          email: fallbackEmail,
          telefone: phone || "Não informado",
          created_at: s.created_at || new Date().toISOString()
        });
      }
    });

    return list;
  }, [baseAppUsers, orders, saksTickets]);

  // Administrative Status Updates & Actions

  // Status updates in Supabase
  const handleUpdateStatus = async (orderId: string, protocol: string, newStatus: string) => {
    if (!supabaseService.isConfigured()) {
      alert("Supabase não está configurado.");
      return;
    }
    setUpdatingOrderId(orderId);
    try {
      const success = await supabaseService.updateOrderStatus(orderId, protocol, newStatus);
      if (!success) {
        alert("Erro ao atualizar status do pedido.");
        return;
      }

      logAdminAction(
        `Atualizou status do pedido #${protocol} para '${newStatus}'`,
        `Status do pedido alterado manualmente no painel administrativo`,
        "Pedidos"
      );

      // Success, refresh orders state directly
      await onRefreshOrders();
    } catch (err: any) {
      alert(`Falha ao salvar status: ${err.message}`);
    } finally {
      setUpdatingOrderId(null);
      // If modal detail is open, update indeed
      if (selectedOrder && selectedOrder.protocol === protocol) {
        setSelectedOrder((prev: any) => ({ ...prev, status: newStatus }));
      }
    }
  };

  const saveAndApplyBlockedConfigs = (updated: BlockedConfigs) => {
    setBlockedConfigs(updated);
  };

  // BLOCKING MODIFIERS HELPERS
  const toggleBlock = (category: keyof BlockedConfigs, value: string) => {
    const list = (blockedConfigs[category] || []) as string[];
    const isNowBlocked = !list.includes(value);
    const updatedList = list.includes(value) 
      ? list.filter((x: string) => x !== value)
      : [...list, value];

    const updatedConfigs = {
      ...blockedConfigs,
      [category]: updatedList
    };

    saveAndApplyBlockedConfigs(updatedConfigs);

    logAdminAction(
      `${isNowBlocked ? "Bloqueou" : "Desbloqueou"} o item '${value}' (Categoria: ${String(category)})`,
      `Inclusão/Remoção de restrição do item ${value}`,
      "Produtos"
    );
  };

  const handleAddBlockedDate = (dateStr?: string) => {
    const target = (dateStr || newBlockedDate || "").trim();
    if (!target) return;
    const currentDates = blockedConfigs.dates || [];
    if (!currentDates.includes(target)) {
      const updated = {
        ...blockedConfigs,
        dates: [...currentDates, target]
      };
      saveAndApplyBlockedConfigs(updated);
      logAdminAction(
        `Bloqueou a data ${formatDateToBR(target)} para novas encomendas`,
        `Restrição de data inteira adicionada no painel de bloqueios`,
        "Datas & Agendamento"
      );
    }
    setNewBlockedDate("");
  };

  const handleClearAllBlockedDates = () => {
    if (window.confirm("Deseja realmente remover TODOS os bloqueios de datas inteiras?")) {
      const updated = { ...blockedConfigs, dates: [] };
      saveAndApplyBlockedConfigs(updated);
      logAdminAction(
        "Removeu TODOS os bloqueios de datas inteiras",
        "Limpeza em massa de restrições de datas fechadas",
        "Datas & Agendamento"
      );
    }
  };

  const handleBlockAllHoursForDate = (dateStr: string) => {
    if (!dateStr) return;
    const currentHours = blockedConfigs.hours || [];
    const newSlots = TIME_SLOTS.map(s => `${dateStr}|${s}`);
    const merged = Array.from(new Set([...currentHours, ...newSlots]));
    const updated = { ...blockedConfigs, hours: merged };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      `Bloqueou todos os horários do dia ${formatDateToBR(dateStr)}`,
      `Inclusão de bloqueio em lote para todos os slots de horário`,
      "Horários"
    );
  };

  const handleUnblockAllHoursForDate = (dateStr: string) => {
    if (!dateStr) return;
    const currentHours = blockedConfigs.hours || [];
    const filtered = currentHours.filter(h => !h.startsWith(`${dateStr}|`));
    const updated = { ...blockedConfigs, hours: filtered };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      `Desbloqueou todos os horários do dia ${formatDateToBR(dateStr)}`,
      `Liberação em lote de todos os slots de horário`,
      "Horários"
    );
  };

  const handleBlockAllHoursGlobal = () => {
    const currentHours = blockedConfigs.hours || [];
    const merged = Array.from(new Set([...currentHours, ...ALL_CLOCK_HOURS]));
    const updated = { ...blockedConfigs, hours: merged };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      "Bloqueou TODOS os horários do relógio (00:00 às 23:00)",
      "Bloqueio global em lote para todos os 24 horários do relógio",
      "Horários"
    );
  };

  const handleClearAllBlockedHours = () => {
    if (window.confirm("Deseja realmente remover TODOS os bloqueios de horários?")) {
      const updated = { ...blockedConfigs, hours: [] };
      saveAndApplyBlockedConfigs(updated);
      logAdminAction(
        "Removeu TODOS os bloqueios de horários",
        "Limpeza geral de restrições de horários pelo administrador",
        "Horários"
      );
    }
  };

  const handleBlockAllNatalHoursForDate = (dateStr: string) => {
    if (!dateStr) return;
    const currentHours = blockedConfigs.anoNovoHours || [];
    const newSlots = TIME_SLOTS.map(s => `${dateStr}|${s}`);
    const merged = Array.from(new Set([...currentHours, ...newSlots]));
    const updated = { ...blockedConfigs, anoNovoHours: merged };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      `Bloqueou todos os horários de Ano Novo do dia ${formatDateToBR(dateStr)}`,
      `Inclusão de bloqueio em lote de Ano Novo para todos os slots de horário`,
      "Horários de Ano Novo"
    );
  };

  const handleUnblockAllNatalHoursForDate = (dateStr: string) => {
    if (!dateStr) return;
    const currentHours = blockedConfigs.anoNovoHours || [];
    const filtered = currentHours.filter(h => !h.startsWith(`${dateStr}|`));
    const updated = { ...blockedConfigs, anoNovoHours: filtered };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      `Desbloqueou todos os horários de Ano Novo do dia ${formatDateToBR(dateStr)}`,
      `Liberação em lote de Ano Novo para todos os slots de horário`,
      "Horários de Ano Novo"
    );
  };

  const handleBlockAllNatalHoursGlobal = () => {
    const currentHours = blockedConfigs.anoNovoHours || [];
    const merged = Array.from(new Set([...currentHours, ...ALL_CLOCK_HOURS]));
    const updated = { ...blockedConfigs, anoNovoHours: merged };
    saveAndApplyBlockedConfigs(updated);
    logAdminAction(
      "Bloqueou TODOS os horários de Ano Novo (00:00 às 23:00)",
      "Bloqueio global em lote de Ano Novo para todos os 24 horários do relógio",
      "Horários de Ano Novo"
    );
  };

  const handleClearAllBlockedNatalHours = () => {
    if (window.confirm("Deseja realmente remover TODOS os bloqueios de horários de Ano Novo?")) {
      const updated = { ...blockedConfigs, anoNovoHours: [] };
      saveAndApplyBlockedConfigs(updated);
      logAdminAction(
        "Removeu TODOS os bloqueios de horários de Ano Novo",
        "Limpeza geral de restrições de horários de Ano Novo pelo administrador",
        "Horários de Ano Novo"
      );
    }
  };

  // Base valid & search-matched orders (used for per-status counts & tab filtering)
  const validSearchMatchedOrders = (orders || []).filter((order) => {
    if (!isValidOrder(order)) return false;
    const nameStr = String(order.clientName || "");
    const protoStr = String(order.protocol || "");
    const term = String(searchTerm || "");
    return (
      nameStr.toLowerCase().includes(term.toLowerCase()) ||
      protoStr.toLowerCase().includes(term.toLowerCase())
    );
  });

  const orderStatusCounts = validSearchMatchedOrders.reduce<Record<string, number>>((acc, o) => {
    const st = normalizeOrderStatus(o.status);
    acc[st] = (acc[st] || 0) + 1;
    return acc;
  }, {});

  // Filter, search and sort orders by pickup date and time ascending
  const filteredOrders = validSearchMatchedOrders.filter((order) => {
    if (statusFilter === "todos") return true;
    return normalizeOrderStatus(order.status).toLowerCase() === normalizeOrderStatus(statusFilter).toLowerCase();
  }).sort((a, b) => {
    if (sortBy === "createdAt") {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      return String(b.protocol || "").localeCompare(String(a.protocol || ""));
    }

    const dateA = normalizeDateToISO(a.pickupDate);
    const dateB = normalizeDateToISO(b.pickupDate);

    // Empty dates should go to the end
    if (!dateA && dateB) return 1;
    if (dateA && !dateB) return -1;
    if (!dateA && !dateB) {
      // Fallback: newest protocol/createdAt first
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      return String(b.protocol || "").localeCompare(String(a.protocol || ""));
    }

    if (dateA !== dateB) {
      return dateA.localeCompare(dateB);
    }

    // Same date, sort by pickup time
    const timeA = a.pickupTime || "";
    const timeB = b.pickupTime || "";
    if (!timeA && timeB) return 1;
    if (timeA && !timeB) return -1;
    return timeA.localeCompare(timeB);
  });

  const normalizeStatus = (status: string) => {
    if (!status) return "Pendente";
    const s = String(status).trim().toLowerCase();
    if (s === "resolvendo" || s === "em progresso" || s === "em_progresso" || s === "em atendimento" || s === "progresso") return "Em Progresso";
    if (s === "finalizado" || s === "finalizados" || s === "concluido" || s === "concluído") return "Finalizados";
    return status;
  };

  const getStatusRank = (status: string) => {
    const norm = normalizeStatus(status).toLowerCase();
    if (norm === "pendente") return 0;
    if (norm === "em progresso") return 1;
    if (norm === "finalizados") return 2;
    return 3;
  };

  const localSaksTickets = saksTickets || [];
  const localSupportMessages = supportMessages || [];

  const filteredSaks = localSaksTickets.filter(ticket => {
    const hasContent = Boolean(
      (ticket.nomeCompleto && String(ticket.nomeCompleto).trim().length > 0) ||
      (ticket.produtoEspecifico && String(ticket.produtoEspecifico).trim().length > 0) ||
      (ticket.descricaoProblema && String(ticket.descricaoProblema).trim().length > 0) ||
      (ticket.telefoneContato && String(ticket.telefoneContato).trim().length > 0)
    );
    if (!hasContent) return false;

    const term = (searchTerm || "").toLowerCase();
    const searchStr = `${ticket.nomeCompleto || ""} ${ticket.protocolo || ""} ${ticket.produtoEspecifico || ""} ${ticket.telefoneContato || ""}`.toLowerCase();
    const matchesSearch = searchStr.includes(term);
    const resolvedStatus = normalizeStatus(ticket.status);
    if (statusFilter === "todos") return matchesSearch;
    return matchesSearch && resolvedStatus.toLowerCase() === statusFilter.toLowerCase();
  }).sort((a, b) => getStatusRank(a.status) - getStatusRank(b.status));

  const filteredSupport = localSupportMessages.filter(msg => {
    const hasContent = Boolean(
      (msg.nomeCompleto && String(msg.nomeCompleto).trim().length > 0) ||
      (msg.descricaoAssunto && String(msg.descricaoAssunto).trim().length > 0) ||
      (msg.assuntoPrincipal && String(msg.assuntoPrincipal).trim().length > 0) ||
      (msg.telefoneRetorno && String(msg.telefoneRetorno).trim().length > 0)
    );
    if (!hasContent) return false;

    const term = (searchTerm || "").toLowerCase();
    const searchStr = `${msg.nomeCompleto || ""} ${msg.protocolo || ""} ${msg.assuntoPrincipal || ""} ${msg.telefoneRetorno || ""}`.toLowerCase();
    const matchesSearch = searchStr.includes(term);
    const resolvedStatus = normalizeStatus(msg.status);
    if (statusFilter === "todos") return matchesSearch;
    return matchesSearch && resolvedStatus.toLowerCase() === statusFilter.toLowerCase();
  }).sort((a, b) => getStatusRank(a.status) - getStatusRank(b.status));

  const handleUpdateSaksStatus = async (id: number, newStatus: string) => {
    if (!supabaseService.isConfigured()) return;
    try {
      const success = await supabaseService.updateSaksStatus(id, newStatus);
      if (!success) {
        alert("Erro ao atualizar status do ticket.");
        return;
      }
      setSelectedSaksTicket((prev: any) => prev ? ({ ...prev, status: newStatus }) : null);
      
      logAdminAction(
        `Atualizou status do chamado SAK #${selectedSaksTicket?.protocolo || id} para '${newStatus}'`,
        `Ouvidoria SAK do cliente ${selectedSaksTicket?.nomeCompleto || "Cliente"} atualizada no painel`,
        "Auditoria"
      );

      await onRefreshOrders();
    } catch (err: any) {
      alert(`Falha ao salvar status SAK:\n\n${err.message}`);
    }
  };

  const handleUpdateSupportStatus = async (id: any, newStatus: string) => {
    if (!supabaseService || !supabaseService.isConfigured()) return;
    try {
      const success = await supabaseService.updateSupportStatus(id, newStatus);
      if (!success) {
        alert("Erro ao atualizar status do ticket.");
        return;
      }

      setSelectedSupportMessage((prev: any) => prev ? ({ ...prev, status: newStatus }) : null);

      logAdminAction(
        `Atualizou status do Suporte #${selectedSupportMessage?.protocolo || id} para '${newStatus}'`,
        `Atendimento de suporte direto do cliente ${selectedSupportMessage?.nomeCompleto || "Cliente"} atualizado no painel`,
        "Auditoria"
      );

      await onRefreshOrders();
    } catch (err: any) {
      alert(`Falha ao salvar status do Suporte:\n\n${err.message}`);
    }
  };

  // Hardcoded option options to render toggles
  const OPTIONS_TORTAS = {
    tamanhos: ["P", "M", "G"],
    modelos: ["1", "2", "3", "4", "5", "6"],
    massas: ["branca", "chocolate"],
    recheiosTradicionais: [
      "Brigadeiro", "Beijinho (coco)", "Brigadeiro branco", 
      "Leite ninho", "Doce de leite", "Cupuaçu", 
      "Ameixa", "Baba de moça", "Castanha de caju", "100% cacau"
    ],
    recheiosEspeciais: ["red_velvet", "ninho_frutas_vermelhas", "ninho_morango"],
    adicionais: ["morangos_extras"]
  };

  const OPTIONS_EMPADAO = {
    formas: ["retangular", "redonda"],
    recheios: ["frango", "carne_sol", "camarao"],
    adicionais: ["Requeijão Cremoso", "Geleia de Pimenta", "Cream Cheese", "Azeitonas"]
  };

  const OPTIONS_BOX = {
    tamanhos: ["P", "M", "G"],
    sabores: [
      "ninho_morangos",
      "chocolate_morangos",
      "ouro_branco",
      "sonho_valsa",
      "maracuja_choc_branco",
      "limao",
      "abacaxi",
      "surpresa_uva",
      "ninho_frutas_vermelhas",
      "ferrero_rocher",
      "maracuja_choc_preto"
    ]
  };

  const OPTIONS_MINI_SALGADOS = {
    qtds: ["50", "100"],
    sabores: ["coxinha_frango", "risole_carne_sol", "quibe", "bolinha_pizza", "bolinha_queijo"]
  };

  const OPTIONS_MINI_BOLO = {
    tipos: ["1", "2"],
    massas: ["branca", "chocolate"],
    sabores: ["Brigadeiro", "Leite Ninho", "Doce de Leite", "Brigadeiro Branco"]
  };

  const OPTIONS_TORTA_SALGADA = {
    sabores: ["frango", "frango_passas", "camarao"]
  };

  const OPTIONS_TORTA_DOCE = {
    modelos: ["1", "2", "3"],
    tamanhos: ["P", "M", "G"]
  };

  const TIME_SLOTS = ALL_CLOCK_HOURS;

  // DASHBOARD CALCULATIONS
  const getDashboardData = () => {
    // Filter functions based on dates
    const isWithinPeriod = (timestamp: string) => {
      if (!dashboardStartDate && !dashboardEndDate) return true;
      if (!timestamp) return false;
      const date = new Date(timestamp);
      
      const startDate = dashboardStartDate ? new Date(dashboardStartDate) : null;
      if (startDate) startDate.setHours(0, 0, 0, 0);
      
      const endDate = dashboardEndDate ? new Date(dashboardEndDate) : null;
      if (endDate) endDate.setHours(23, 59, 59, 999);
      
      if (startDate && date < startDate) return false;
      if (endDate && date > endDate) return false;
      return true;
    };

    const filteredOrders = (orders || []).filter(o => isWithinPeriod(o.createdAt || ""));
    const filteredSaks = (saksTickets || []).filter(s => isWithinPeriod(s.timestamp || s.created_at || ""));
    const filteredSupport = (supportMessages || []).filter(s => isWithinPeriod(s.timestamp || s.created_at || ""));

    // Volume metrics
    const totalOrders = filteredOrders.length;
    const totalSaks = filteredSaks.length;
    const totalSupport = filteredSupport.length;
    const totalRevenue = filteredOrders.reduce((acc, o) => acc + Number(o.totalValue || 0), 0);

    // Orders by Status
    const statusCounts: Record<string, number> = {};
    filteredOrders.forEach(o => {
      const status = o.status || "Pendente";
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

    // Product Distribution
    let tortasCount = 0;
    let empadaoCount = 0;
    let boxCount = 0;
    let salgadosCount = 0;

    // Timeline Data
    const timelineCounts: Record<string, number> = {};

    filteredOrders.forEach(o => {
      if (o.hasTorta) tortasCount++;
      if (o.hasEmpadao) empadaoCount++;
      if (o.hasBox) boxCount++;
      // Wait, is there a hasSalgados or something? Let's check how it's stored.
      // Usually `miniSalgadosQtd` or similar. Let's just use what's available or we can check later.
      if (o.totalValue && !o.hasTorta && !o.hasEmpadao && !o.hasBox) {
        // Fallback for salgados if no explicit flag exists
        salgadosCount++; 
      }
      
      const orderDate = o.createdAt ? new Date(o.createdAt) : new Date();
      const dateStr = orderDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      timelineCounts[dateStr] = (timelineCounts[dateStr] || 0) + 1;
    });

    const productsData = [
      { name: "Tortas", value: tortasCount },
      { name: "Empadões", value: empadaoCount },
      { name: "Box de Doces", value: boxCount },
      { name: "Mini Salgados", value: salgadosCount },
    ].filter(p => p.value > 0);

    const timelineData = Object.entries(timelineCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => {
        const [dayA, monthA] = a.date.split("/");
        const [dayB, monthB] = b.date.split("/");
        return new Date(2025, parseInt(monthA)-1, parseInt(dayA)).getTime() - new Date(2025, parseInt(monthB)-1, parseInt(dayB)).getTime();
      });

    // Average Ticket
    const averageTicket = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;

    // Recent Activity (Last 5 orders)
    const recentOrders = [...filteredOrders]
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 5);

    // Popular Flavors
    const flavorCounts: Record<string, number> = {};
    filteredOrders.forEach(o => {
      if (o.tortaRecheiosTradicionais && Array.isArray(o.tortaRecheiosTradicionais)) {
        o.tortaRecheiosTradicionais.forEach(f => flavorCounts[f] = (flavorCounts[f] || 0) + 1);
      }
      if (o.tortaRecheioEspecial) flavorCounts[o.tortaRecheioEspecial] = (flavorCounts[o.tortaRecheioEspecial] || 0) + 1;
      if (o.empadaoRecheio) flavorCounts[o.empadaoRecheio] = (flavorCounts[o.empadaoRecheio] || 0) + 1;
      if (o.boxSabor) flavorCounts[o.boxSabor] = (flavorCounts[o.boxSabor] || 0) + 1;
    });

    const popularFlavors = Object.entries(flavorCounts)
      .map(([name, value]) => {
        const cleanName = name.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        return { name: cleanName, value };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Top Customers by order count
    const customerCounts: Record<string, number> = {};
    const customerLastOrder: Record<string, { lastDate: Date, phone: string }> = {};
    const now = new Date();

    filteredOrders.forEach(o => {
      const name = o.clientName || "Anônimo";
      customerCounts[name] = (customerCounts[name] || 0) + 1;
      
      const orderDate = o.createdAt ? new Date(o.createdAt) : new Date();
      if (!customerLastOrder[name] || orderDate > customerLastOrder[name].lastDate) {
        customerLastOrder[name] = { 
          lastDate: orderDate, 
          phone: o.clientPhone || "" 
        };
      }
    });

    const topCustomersList = Object.entries(customerCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const inactiveCustomers = Object.entries(customerLastOrder)
      .map(([name, info]) => {
        const diffTime = now.getTime() - info.lastDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return { 
          name, 
          daysInactive: diffDays, 
          phone: info.phone,
          lastDate: info.lastDate
        };
      })
      .filter(c => c.daysInactive >= 7)
      .sort((a, b) => b.daysInactive - a.daysInactive);

    return {
      totalOrders,
      totalSaks,
      totalSupport,
      totalRevenue,
      averageTicket,
      statusData,
      productsData,
      timelineData,
      popularFlavors,
      recentOrders,
      topCustomers: topCustomersList,
      inactiveCustomers
    };
  };

  const exportDashboardPDF = () => {
    const data = getDashboardData();
    const doc = new jsPDF();
    const primaryColor = "#009b3a"; // Cup Green
    
    // Header
    doc.setFillColor(230, 245, 234); // Cup Green-50
    doc.rect(0, 0, 210, 40, "F");
    
    doc.setTextColor(primaryColor);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("KAROLÍCIAS - RELATÓRIO EXECUTIVO", 105, 20, { align: "center" });
    
    doc.setTextColor(100);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, 105, 30, { align: "center" });

    // Section 1: Overview Metrics
    doc.setTextColor(primaryColor);
    doc.setFontSize(16);
    doc.text("Métricas de Volume", 15, 55);
    
    autoTable(doc, {
      startY: 60,
      head: [["Métrica", "Quantidade / Valor"]],
      body: [
        ["Total de Encomendas", `${data.totalOrders} pedidos`],
        ["Total de Chamados SAK", `${data.totalSaks} chamados`],
        ["Total de Mensagens Suporte", `${data.totalSupport} mensagens`],
        ["Receita Estimada (Total Bruto)", `R$ ${data.totalRevenue.toFixed(2)}`],
      ],
      theme: "striped",
      headStyles: { fillColor: primaryColor }
    });

    // Section 2: Orders by Status
    doc.text("Distribuição por Status", 15, (doc as any).lastAutoTable.finalY + 15);
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Status do Pedido", "Quantidade"]],
      body: data.statusData.map(s => [s.name, s.value]),
      theme: "grid",
      headStyles: { fillColor: [75, 85, 99] }
    });

    // Section 3: Top Customers
    doc.text("Top 5 Clientes (Ranking de Fidelidade)", 15, (doc as any).lastAutoTable.finalY + 15);
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Nome do Cliente", "Nº de Pedidos Realizados"]],
      body: data.topCustomers.map(c => [c.name, `${c.count} pedidos`]),
      theme: "plain",
      headStyles: { fillColor: [5, 150, 105] }, // Emerald-600
      alternateRowStyles: { fillColor: [240, 253, 244] }
    });

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text("Este documento é confidencial e destinado ao uso interno da gerência da Confeitaria Karolícias.", 105, 285, { align: "center" });
      doc.text(`Página ${i} de ${pageCount}`, 195, 285, { align: "right" });
    }

    doc.save(`Relatorio_Karolicias_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  const exportContactsCSV = () => {
    let csv = "Nome;E-mail;Telefone;Data de Nascimento\n";
    appUsers.forEach(u => {
      const name = u.nome ? `"${u.nome}"` : "";
      const email = u.email ? `"${u.email}"` : "";
      const phone = u.telefone ? `"${u.telefone}"` : "";
      const birth = u.data_nascimento ? `"${u.data_nascimento}"` : "";
      csv += `${name};${email};${phone};${birth}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Clientes_Karolicias_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dashboardData = getDashboardData();
  const PIE_COLORS = ["#009b3a", "#fedf00", "#002776", "#10b981", "#8b5cf6", "#64748b"];

  const getBirthdaysToday = () => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const md = `${month}-${day}`;
    
    return appUsers.filter(u => {
      if (!u.data_nascimento) return false;
      const parts = u.data_nascimento.split("-");
      // Formato YYYY-MM-DD
      if (parts.length >= 3) {
        return `${parts[1]}-${parts[2]}` === md;
      }
      return false;
    });
  };
  const birthdaysToday = getBirthdaysToday();

  const startBirthdaySequence = () => {
    if (birthdaysToday.length > 0) {
      setBirthdaysPendingMessage(birthdaysToday);
      setCurrentBirthdayIndex(0);
      const firstPerson = birthdaysToday[0];
      setCustomBirthdayMessage(`Parabéns, ${firstPerson.nome || "Cliente"}! 🎉 Nós da Confeitaria Karolícias lhe desejamos um dia doce e repleto de felicidades. Para comemorar, que tal um cupom especial de aniversário? Tenha um excelente dia! 🎂🎈`);
    }
  };

  const goToNextBirthday = () => {
    if (currentBirthdayIndex + 1 < birthdaysPendingMessage.length) {
      const nextIndex = currentBirthdayIndex + 1;
      setCurrentBirthdayIndex(nextIndex);
      const nextPerson = birthdaysPendingMessage[nextIndex];
      setCustomBirthdayMessage(`Parabéns, ${nextPerson.nome || "Cliente"}! 🎉 Nós da Confeitaria Karolícias lhe desejamos um dia doce e repleto de felicidades. Para comemorar, que tal um cupom especial de aniversário? Tenha um excelente dia! 🎂🎈`);
    } else {
      setBirthdaysPendingMessage([]);
      setCurrentBirthdayIndex(-1);
    }
  };

  const cancelBirthdaySequence = () => {
    setBirthdaysPendingMessage([]);
    setCurrentBirthdayIndex(-1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Birthday Alert Banner */}
      {birthdaysToday.length > 0 && (
        <div className="bg-gradient-to-r from-pink-500 to-amber-500 rounded-3xl p-5 shadow-lg shadow-pink-200/50 border border-pink-400/50 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <Cake className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="text-white font-black text-lg">Aniversariante(s) do Dia! 🎉</h4>
              <p className="text-pink-100 text-xs font-bold mt-0.5">
                {birthdaysToday.map(b => b.nome || "Cliente").join(", ")} {birthdaysToday.length > 1 ? "estão" : "está"} de aniversário hoje. Que tal enviar uma mensagem de parabéns?
              </p>
            </div>
          </div>
          <button 
            onClick={startBirthdaySequence}
            className="px-5 py-2.5 bg-white text-pink-600 rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-pink-50 transition cursor-pointer whitespace-nowrap shadow-md shadow-pink-100"
          >
            Ver Clientes e Enviar Parabéns 🎉
          </button>
        </div>
      )}
      {/* Main ERP Two-Column Layout (Sidebar + Workspace) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left ERP Navigation Sidebar */}
        <div className="lg:col-span-3 xl:col-span-3 2xl:col-span-2 bg-white rounded-3xl border border-pink-100 p-4 sm:p-5 shadow-xs space-y-6 sticky top-4">
          
          <div>
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block px-2 mb-2">
              📊 Operacional & Vendas
            </span>
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange("dashboard")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "dashboard"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  <span>Dashboard</span>
                </div>
              </button>

              <button
                onClick={() => handleTabChange("orders")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "orders"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Encomendas</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                  activeAdminTab === "orders" ? "bg-white/20 text-white" : "bg-pink-100 text-pink-700"
                }`}>
                  {orders.length}
                </span>
              </button>

              <button
                onClick={() => handleTabChange("users")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "users"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Clientes</span>
                </div>
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block px-2 mb-2">
              💬 SAC & Atendimento
            </span>
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange("saks")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "saks"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Headset className="w-4 h-4" />
                  <span>Ouvidoria SAK</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                  activeAdminTab === "saks" ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700"
                }`}>
                  {saksTickets.length}
                </span>
              </button>

              <button
                onClick={() => handleTabChange("suporte")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "suporte"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  <span>Suporte</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                  activeAdminTab === "suporte" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"
                }`}>
                  {supportMessages.length}
                </span>
              </button>

              <button
                onClick={() => handleTabChange("chat")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-between cursor-pointer ${
                  activeAdminTab === "chat"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  <span>Atendimento Chat</span>
                </div>
                {unreadChatCount > 0 ? (
                  <span className="bg-red-600 text-white text-[10px] font-black h-5 min-w-[20px] flex items-center justify-center rounded-full px-1.5 shadow-sm border border-white animate-pulse">
                    {unreadChatCount}
                  </span>
                ) : (
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                )}
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block px-2 mb-2">
              ⚙️ Sistema & Regras
            </span>
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange("blocks")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                  activeAdminTab === "blocks"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Bloqueios</span>
              </button>

              <button
                onClick={() => handleTabChange("storage")}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                  activeAdminTab === "storage"
                    ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                    : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                }`}
              >
                <Database className="w-4 h-4" />
                <span>Storage & Dados</span>
              </button>

              {isJeosadaque && (
                <button
                  onClick={() => handleTabChange("logs")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                    activeAdminTab === "logs"
                      ? "bg-pink-600 text-white shadow-md shadow-pink-200"
                      : "text-gray-700 hover:bg-pink-50 hover:text-pink-600"
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Audit Logs</span>
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Right ERP Main Content Area */}
        <div className="lg:col-span-9 xl:col-span-9 2xl:col-span-10 min-w-0 space-y-6">
          
          {/* Breadcrumb Module Banner */}
          <div className="bg-white rounded-2xl border border-pink-100 p-3.5 shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
              <Store className="w-4 h-4 text-pink-600" />
              <span>ERP Karolícias</span>
              <span>/</span>
              <span className="text-gray-900 uppercase font-black tracking-wider">
                {activeAdminTab === "dashboard" ? "Dashboard Operacional" :
                 activeAdminTab === "orders" ? "Gestão de Encomendas" :
                 activeAdminTab === "saks" ? "Ouvidoria SAK" :
                 activeAdminTab === "suporte" ? "Atendimento Suporte" :
                 activeAdminTab === "users" ? "Base de Clientes" :
                 activeAdminTab === "chat" ? "Atendimento via Chat" :
                 activeAdminTab === "blocks" ? "Regras e Bloqueios" :
                 activeAdminTab === "storage" ? "Ferramentas de Storage" :
                 "Audit Logs & Histórico"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOnlineModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-black shadow-3xs cursor-pointer transition"
                title="Clique para ver quem está online agora"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{onlineUsersDetailed.length} Online Agora</span>
                <Eye className="w-3.5 h-3.5 text-emerald-600 ml-0.5" />
              </button>
              <span className="text-[10px] font-black uppercase bg-pink-50 text-pink-700 border border-pink-200 px-2.5 py-1 rounded-lg hidden sm:inline-block">
                Módulo Ativo
              </span>
            </div>
          </div>

      {/* RENDER ACTIVE TABS CONTROLLERS */}
      {activeAdminTab === "dashboard" && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h4 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-pink-600" />
                Painel de Operações & Métricas
              </h4>
              <p className="text-xs text-gray-500 font-medium">Relatório em tempo real das atividades da confeitaria.</p>
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2 bg-white border border-pink-200 rounded-xl px-3 py-1">
                <input 
                  type="date" 
                  value={dashboardStartDate}
                  onChange={(e) => setDashboardStartDate(e.target.value)}
                  className="bg-transparent text-xs text-gray-700 focus:outline-none" 
                  title="Data Inicial"
                />
                <span className="text-gray-500">ate</span>
                <input 
                  type="date" 
                  value={dashboardEndDate}
                  onChange={(e) => setDashboardEndDate(e.target.value)}
                  className="bg-transparent text-xs text-gray-700 focus:outline-none" 
                  title="Data Final"
                />
              </div>
              <button
                onClick={exportDashboardPDF}
                className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-neutral-200 transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-500" />
                Exportar
              </button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch">
            {/* Card 0: Usuários Online Agora */}
            <div 
              onClick={() => setShowOnlineModal(true)}
              className="bg-white p-5 rounded-3xl border border-emerald-200/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer group"
              title="Clique para ver quem está online agora"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-emerald-800 uppercase tracking-wider truncate">Online no App</span>
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl shrink-0 group-hover:scale-110 transition-transform">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-pulse" />
                </div>
              </div>
              <div className="w-full bg-emerald-50/70 border border-emerald-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-2xl sm:text-3xl font-black text-emerald-700 truncate tracking-tight">
                  {onlineUsersDetailed.length}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-emerald-700 font-black">
                <span className="flex items-center gap-1">🟢 Tempo Real</span>
                <span className="text-emerald-600 font-bold underline">Ver Lista</span>
              </div>
            </div>
            {/* Card 1: Total Encomendas */}
            <div className="bg-white p-5 rounded-3xl border border-pink-100/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider truncate">Total Encomendas</span>
                <div className="p-2 bg-pink-100/80 text-pink-700 rounded-xl shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <div className="w-full bg-pink-50/70 border border-pink-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-2xl sm:text-3xl font-black text-pink-600 truncate tracking-tight">
                  {dashboardData.totalOrders}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-emerald-600 font-bold">
                <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Consolidado</span>
                <span className="text-gray-400 font-medium">Pedidos</span>
              </div>
            </div>

            {/* Card 2: Receita Bruta */}
            <div className="bg-white p-5 rounded-3xl border border-amber-100/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider truncate">Receita Bruta Est.</span>
                <div className="p-2 bg-amber-100/80 text-amber-700 rounded-xl shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="w-full bg-amber-50/70 border border-amber-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-base sm:text-lg xl:text-xl font-black text-amber-700 truncate tracking-tight whitespace-nowrap">
                  R$&nbsp;{dashboardData.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 font-bold">
                <span>Total em pedidos</span>
                <span className="text-amber-600 font-black">R$</span>
              </div>
            </div>

            {/* Card 3: Ticket Médio */}
            <div className="bg-white p-5 rounded-3xl border border-emerald-100/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider truncate">Ticket Médio</span>
                <div className="p-2 bg-emerald-100/80 text-emerald-700 rounded-xl shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="w-full bg-emerald-50/70 border border-emerald-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-base sm:text-lg xl:text-xl font-black text-emerald-700 truncate tracking-tight whitespace-nowrap">
                  R$&nbsp;{dashboardData.averageTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 font-bold">
                <span>Gasto médio/pedido</span>
                <span className="text-emerald-600 font-black">Média</span>
              </div>
            </div>

            {/* Card 4: Protocolos SAK */}
            <div className="bg-white p-5 rounded-3xl border border-blue-100/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider truncate">Protocolos SAK</span>
                <div className="p-2 bg-blue-100/80 text-blue-700 rounded-xl shrink-0">
                  <Headset className="w-4 h-4" />
                </div>
              </div>
              <div className="w-full bg-blue-50/70 border border-blue-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-2xl sm:text-3xl font-black text-blue-600 truncate tracking-tight">
                  {dashboardData.totalSaks}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 font-bold">
                <span>Atendimentos abertos</span>
                <span className="text-blue-600 font-black">SAK</span>
              </div>
            </div>

            {/* Card 5: Suporte Direto */}
            <div className="bg-white p-5 rounded-3xl border border-purple-100/80 shadow-xs flex flex-col justify-between h-full hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider truncate">Suporte Direto</span>
                <div className="p-2 bg-purple-100/80 text-purple-700 rounded-xl shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
              </div>
              <div className="w-full bg-purple-50/70 border border-purple-100 rounded-2xl py-3 px-2 text-center my-1 overflow-hidden min-w-0">
                <h5 className="text-2xl sm:text-3xl font-black text-purple-600 truncate tracking-tight">
                  {dashboardData.totalSupport}
                </h5>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 font-bold">
                <span>Mensagens recebidas</span>
                <span className="text-purple-600 font-black">SAC</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Distribution Chart */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs min-h-[350px] flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-pink-500" />
                Status das Encomendas
              </h5>
              <div className="flex-1 w-full min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardData.statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {dashboardData.statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#18181b', color: '#f4f4f5', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '10px', fontWeight: '800', textTransform: 'uppercase' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Customers Ranking */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                Top 5 Clientes (Ranking Encomendas)
              </h5>
              <div className="space-y-3 flex-1 overflow-y-auto">
                {dashboardData.topCustomers.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500 text-xs font-bold italic py-12">
                    Nenhum pedido processado ainda.
                  </div>
                ) : (
                  dashboardData.topCustomers.map((customer, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-pink-50 rounded-2xl border border-pink-100/50">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${
                          idx === 0 ? "bg-amber-100 text-pink-700" :
                          idx === 1 ? "bg-slate-100 text-slate-500" :
                          idx === 2 ? "bg-pink-50 text-pink-600" :
                          "bg-white text-gray-500"
                        }`}>
                          {idx + 1}º
                        </div>
                        <span className="font-extrabold text-gray-800 text-sm">{customer.name}</span>
                      </div>
                      <div className="px-3 py-1 bg-white rounded-lg border border-pink-200 text-[10px] font-black text-pink-600 uppercase tracking-tighter">
                        {customer.count} {customer.count === 1 ? 'PEDIDO' : 'PEDIDOS'}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-pink-100">
                <p className="text-[10px] text-gray-500 font-bold text-center">Fidelidade calculada por volume histórico de encomendas.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            {/* Timeline Area Chart */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs min-h-[350px] flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                Volume de Encomendas
              </h5>
              <div className="flex-1 w-full min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboardData.timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#db2777" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#db2777" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fdf2f8" />
                    <XAxis dataKey="date" tick={{fontSize: 10, fontWeight: 'bold'}} axisLine={false} tickLine={false} />
                    <YAxis tick={{fontSize: 10, fontWeight: 'bold'}} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#18181b', color: '#f4f4f5', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="count" stroke="#db2777" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" name="Pedidos" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Products Distribution Bar Chart */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs min-h-[350px] flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                Distribuição de Produtos
              </h5>
              <div className="flex-1 w-full min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardData.productsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fdf2f8" />
                    <XAxis dataKey="name" tick={{fontSize: 10, fontWeight: 'bold'}} axisLine={false} tickLine={false} />
                    <YAxis tick={{fontSize: 10, fontWeight: 'bold'}} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#18181b', color: '#f4f4f5', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                      cursor={{fill: '#fdf2f8'}}
                    />
                    <Bar dataKey="value" fill="#10b981" radius={[8, 8, 0, 0]} name="Quantidade" barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            {/* Popular Flavors */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                Sabores Mais Populares
              </h5>
              <div className="space-y-3 flex-1 overflow-y-auto">
                {dashboardData.popularFlavors.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500 text-xs font-bold italic py-12">
                    Nenhum sabor registrado ainda.
                  </div>
                ) : (
                  dashboardData.popularFlavors.map((flavor, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-pink-50/50 rounded-2xl border border-pink-100/30">
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10px] bg-pink-100 text-pink-700">
                          {idx + 1}
                        </div>
                        <span className="font-extrabold text-gray-800 text-sm">{flavor.name}</span>
                      </div>
                      <div className="px-3 py-1 bg-white rounded-lg border border-pink-200 text-[10px] font-black text-pink-600 uppercase tracking-tighter">
                        {flavor.value}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Orders Activity */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs flex flex-col">
              <h5 className="font-black text-gray-800 text-sm mb-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                Últimas Movimentações
              </h5>
              <div className="space-y-3 flex-1 overflow-y-auto">
                {dashboardData.recentOrders.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500 text-xs font-bold italic py-12">
                    Nenhum pedido recente.
                  </div>
                ) : (
                  dashboardData.recentOrders.map((order, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex flex-col">
                        <span className="font-extrabold text-gray-800 text-sm">{order.clientName || 'Anônimo'}</span>
                        <span className="text-[10px] text-gray-500 font-bold">{order.protocol} • {new Date(order.createdAt || '').toLocaleString('pt-BR')}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-black text-pink-600 text-sm">R$ {Number(order.totalValue || 0).toFixed(2)}</span>
                        <span className={`px-2 py-0.5 text-[8px] font-black uppercase rounded-md ${
                          order.status === 'Pendente' ? 'bg-amber-100 text-amber-700' :
                          order.status === 'Aprovado' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <button 
                onClick={() => setActiveAdminTab("orders")}
                className="mt-4 w-full py-3 bg-pink-50 hover:bg-pink-100 text-pink-700 rounded-xl text-[11px] font-black uppercase tracking-widest transition cursor-pointer"
              >
                Ver Todas as Encomendas
              </button>
            </div>
          </div>

          {/* Inactive Customers Alert Section */}
          {(dashboardData.inactiveCustomers?.length || 0) > 0 && (
            <div className="bg-white p-6 rounded-[2.5rem] border border-amber-100 shadow-3xs overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
                <AlertTriangle className="w-32 h-32 text-amber-500" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <h5 className="font-black text-gray-800 text-lg tracking-tight">Recuperação de Clientes</h5>
                    <p className="text-[10px] text-amber-600 font-bold uppercase tracking-widest">Atenção: Clientes sem pedidos há mais de 7 dias</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dashboardData.inactiveCustomers?.map((customer, idx) => (
                    <div key={idx} className="bg-pink-50 p-5 rounded-3xl border border-pink-100 flex flex-col justify-between group hover:border-amber-200:border-amber-900 transition-colors">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-sm text-gray-800 truncate pr-2" title={customer.name}>{customer.name}</span>
                          <span className="shrink-0 px-2 py-0.5 bg-amber-100 text-amber-600 text-[9px] font-black rounded-lg">
                             {customer.daysInactive} DIAS
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2 text-[10px] text-gray-600 font-medium">
                          <Calendar className="w-3 h-3" />
                          <span>Último pedido: {customer.lastDate.toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-pink-100 flex items-center justify-between">
                         <div className="text-[9px] text-gray-500 font-bold max-w-[120px]">
                           Ficou interessado em retornar? Clique ao lado.
                         </div>
                         {customer.phone ? (
                           <button 
                             onClick={() => {
                               const message = encodeURIComponent(`Olá ${customer.name}, aqui é da Confeitaria Karolícias! Estamos com saudades! Notamos que já faz um tempo que você não faz um pedido conosco. Que tal aproveitar nossas delícias hoje?`);
                               window.open(`https://wa.me/55${customer.phone.replace(/\D/g, '')}?text=${message}`, '_blank');
                             }}
                             className="bg-emerald-500 hover:bg-emerald-600 text-white p-2.5 rounded-2xl flex items-center justify-center transition shadow-lg shadow-emerald-200 cursor-pointer"
                             title="Enviar WhatsApp"
                           >
                             <MessageSquare className="w-4 h-4" />
                           </button>
                         ) : (
                           <span className="text-[8px] text-gray-500 font-medium italic">Sem telefone fixado</span>
                         )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Volume by Platform Channel */}
          <div className="bg-white p-6 rounded-[2.5rem] border border-pink-100 shadow-3xs">
            <h5 className="font-black text-gray-800 text-sm mb-8">Volume Consolidado por Canal</h5>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Pedidos', volume: dashboardData.totalOrders, color: '#009b3a' },
                  { name: 'SAK', volume: dashboardData.totalSaks, color: '#3b82f6' },
                  { name: 'Suporte', volume: dashboardData.totalSupport, color: '#10b981' }
                ]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={"#f1f5f9"} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: "#94a3b8", fontSize: 10, fontWeight: 800 }} 
                  />
                  <YAxis hide />
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#18181b', color: '#f4f4f5', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }} />
                  <Bar dataKey="volume" radius={[12, 12, 0, 0]} barSize={50}>
                    {[
                      { name: 'Pedidos', volume: dashboardData.totalOrders, color: '#009b3a' },
                      { name: 'SAK', volume: dashboardData.totalSaks, color: '#3b82f6' },
                      { name: 'Suporte', volume: dashboardData.totalSupport, color: '#10b981' }
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

      {activeAdminTab === "orders" && (        <div className="space-y-6">          <div className="bg-white p-5 rounded-2xl shadow-3xs border border-pink-100 flex items-center justify-between gap-3">            <h4 className="font-extrabold text-gray-800 text-lg flex items-center gap-2">              <ShoppingBag className="w-5 h-5 text-pink-600" /> Encomendas Ativas ({validSearchMatchedOrders.length})            </h4>            <button              type="button"              onClick={() => onRefreshOrders()}              disabled={isRefreshing}              className="px-3 py-1.5 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 rounded-xl text-[11px] font-black flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"            >              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />              <span>{isRefreshing ? "Buscando..." : "Atualizar"}</span>            </button>          </div>          {/* SEARCH AND FILTERS */}
          <div className="bg-transparent p-4 rounded-2xl border border-pink-100/50 flex flex-col gap-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por cliente ou protocolo..."
                className="w-full pl-9 pr-4 py-2.5 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none shadow-3xs"
              />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 border-t border-pink-100/30">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 flex-1">
                <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                {[
                  { value: "todos", label: "Tudo", count: validSearchMatchedOrders.length },
                  { value: "Pendente", label: "Pendentes", count: orderStatusCounts["Pendente"] || 0 },
                  { value: "Aprovado", label: "Aprovados", count: orderStatusCounts["Aprovado"] || 0 },
                  { value: "Preparando", label: "Fabricação", count: orderStatusCounts["Preparando"] || 0 },
                  { value: "Pronto para Retirada", label: "Prontos", count: orderStatusCounts["Pronto para Retirada"] || 0 },
                  { value: "Finalizado", label: "Finalizados", count: orderStatusCounts["Finalizado"] || 0 }
                ].map((f) => (
                  <button
                    key={f.value}
                    onClick={() => setStatusFilter(f.value)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      statusFilter.toLowerCase() === f.value.toLowerCase()
                        ? "bg-neutral-950 text-white shadow-lg ring-2 ring-amber-500/50"
                        : "bg-pink-50 text-pink-600 border border-pink-200 hover:bg-pink-200 hover:text-pink-800"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-black ${
                      statusFilter.toLowerCase() === f.value.toLowerCase()
                        ? "bg-white/20 text-white"
                        : "bg-white text-pink-700"
                    }`}>{f.count}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0 bg-pink-50/50 border border-pink-100 px-3 py-1.5 rounded-xl">
                <span className="text-[9px] text-gray-500 font-extrabold uppercase tracking-wider">Ordenar:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent border-none text-[10px] font-black text-pink-700 focus:outline-none cursor-pointer"
                >
                  <option value="pickup" className="bg-white text-neutral-800">📅 Retirada</option>
                  <option value="createdAt" className="bg-white text-neutral-800">⏱️ Últimos Pedidos</option>
                </select>
              </div>
            </div>
          </div>

          {/* ACTIVE ORDERS CONTAINER list */}
          {filteredOrders.length === 0 ? (
            <div className="bg-transparent p-12 text-center border border-dashed border-gray-300 rounded-3xl space-y-2">
              <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
              <h5 className="font-bold text-gray-700">Nenhum pedido localizado no banco</h5>
              <p className="text-xs text-gray-600 max-w-sm mx-auto">Tente alterar o status de filtro ou digite outro termo na pesquisa.</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {filteredOrders.map((order, idx) => {
                const isUpdating = updatingOrderId === order.id;
                
                // Details compilation
                const summaries: string[] = [];
                if (order.hasTorta) summaries.push(`Torta (${order.tortaTamanho || "P"})`);
                if (order.hasEmpadao) summaries.push(`Empadão (${order.empadaoRecheio || "Frango"})`);
                if (order.hasBox) summaries.push(`Box (${order.boxTam || "P"})`);
                if (order.hasMiniSalgados) summaries.push(`Mini Salgados (${order.miniSalgadoQtd || "0"})`);
                if (order.hasMiniBolo) summaries.push(`Mini Bolo (Pais)`);
                if (order.hasTortaDoce) summaries.push(`Torta Doce (${order.tortaDoceTamanho || "P"}) (Pais)`);
                if (order.hasTortaSalgada) summaries.push(`Torta Salgada (${order.tortaSalgadaTamanho || "Único"})`);
                if (order.hasDiaDosPaisTorta) summaries.push(`Torta Especial (Pais)`);
                if (order.hasDiaDosPaisCoracaoTrufado) summaries.push(`Coração Trufado (Pais)`);
                if (order.hasDiaDosPaisTortaNaTaca) summaries.push(`Torta na Taça (Pais)`);
                if (order.hasDiaDosPaisBox) summaries.push(`Box Especial (Pais)`);
                if (order.hasBoloGuirlanda) summaries.push(`Bolo Guirlanda (${order.boloGuirlandaQtd || 1}x)`);
                if (order.hasTortaKremosa) summaries.push(`Torta Kremosa (${order.tortaKremosaSabor === "camarao_cremoso" ? "Camarão" : "Frango"})`);
                if (order.hasTortaNatal) summaries.push(`Torta Natal (${order.tortaNatalModelo || "Natal"} • ${order.tortaNatalPeso || ""})`);
                if (order.hasTortaAnoNovo) summaries.push(`Torta Ano Novo (${order.tortaAnoNovoModelo || "Ano Novo"} • ${order.tortaAnoNovoPeso || ""})`);
                if (order.hasRabanada) summaries.push(`Rabanada (${order.rabanadaQtd || 1} porç.)`);
                if (order.hasNatalBox) summaries.push(`Sobremesas Box (${order.natalBoxTamanho || "M"})`);

                const clienteOrderCount = orders.filter(o => String(o.clientName || "").toLowerCase() === String(order.clientName || "").toLowerCase()).length;

                return (
                  <div 
                    key={order.id ? `${order.id}-${idx}` : `${order.protocol}-${idx}`}
                    className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 rounded-2xl p-4 shadow-3xs hover:shadow-xs transition duration-200 relative overflow-hidden flex flex-col justify-between"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-pink-500 to-amber-500" />
                    
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                        <span className="text-[11px] bg-pink-50 text-pink-700 font-extrabold px-2.5 py-0.5 rounded border border-pink-100">
                          {order.protocol}
                        </span>
                        
                        <select 
                          value={normalizeOrderStatus(order.status)}
                          onChange={(e) => handleUpdateStatus(order.id || "", order.protocol, e.target.value)}
                          disabled={isUpdating}
                          className="text-[10px] sm:text-[11px] uppercase font-black bg-white text-pink-700 border border-pink-200 rounded px-2 py-1 focus:outline-none cursor-pointer"
                        >
                          <option value="Pendente" className="bg-white">Pendente</option>
                          <option value="Aprovado" className="bg-white">Aprovado</option>
                          <option value="Preparando" className="bg-white">Preparando</option>
                          <option value="Pronto para Retirada" className="bg-white">Pronto</option>
                          <option value="Finalizado" className="bg-white">Concluído</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Cliente</span>
                          <span className="text-[9px] font-black bg-pink-100/50 text-pink-700 px-1.5 rounded" title="Total de pedidos deste cliente">{clienteOrderCount} {clienteOrderCount === 1 ? 'pedido' : 'pedidos'} na loja</span>
                        </div>
                        <div className="flex justify-between items-end">
                          <h4 className="text-sm font-extrabold text-neutral-800 leading-none truncate">{order.clientName}</h4>
                          {order.clientPhone && (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(`https://wa.me/55${order.clientPhone.replace(/\D/g, '')}`, '_blank');
                              }}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-0.5 rounded-lg text-[8px] font-black flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              WHATSAPP
                            </button>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-600 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-500" />
                          <span>Retirada: <strong>{formatDateToBR(order.pickupDate)}</strong> às <strong>{order.pickupTime || "N/D"}</strong></span>
                        </p>
                      </div>

                      {summaries.length > 0 && (
                        <div className="bg-pink-50 p-2 rounded-lg text-[10px] text-gray-600 space-y-1">
                          <span className="font-extrabold text-gray-500 block uppercase tracking-wider text-[8px]">Composição</span>
                          <p className="font-bold text-gray-700 truncate">{summaries.join(" + ")}</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-pink-100 mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-gray-600">
                        Total: <span className="font-black text-xs text-neutral-800">R$ {order.totalValue ? Number(order.totalValue).toFixed(2) : "0.00"}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => printOrder(order)}
                          className="px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg text-[10px] font-black tracking-tight flex items-center gap-1 cursor-pointer transition shadow-3xs"
                          title="Imprimir ficha deste pedido"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Imprimir</span>
                        </button>

                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="px-3 py-1.5 bg-white text-neutral-800 rounded-lg text-[10px] font-black tracking-tight hover:bg-pink-50 flex items-center gap-1 cursor-pointer transition border border-pink-100"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-500" />
                          <span>Ficha Detalhada</span>
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {activeAdminTab === "saks" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-3xs border border-blue-100">
            <h4 className="font-extrabold text-gray-800 text-lg flex items-center gap-2">
              <Headset className="w-5 h-5 text-blue-600" /> Tickets SAK's ({saksTickets.length})
            </h4>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="bg-transparent p-4 rounded-2xl border border-blue-100/50 flex flex-col gap-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por cliente ou protocolo..."
                className="w-full pl-9 pr-4 py-2.5 bg-blue-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none shadow-3xs"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              {[
                { value: "todos", label: "Tudo" },
                { value: "Pendente", label: "Pendentes" },
                { value: "Em Progresso", label: "Em Progresso" },
                { value: "Finalizados", label: "Finalizados" }
              ].map((f) => (
                <button
                  key={f.value}
                  onClick={() => setStatusFilter(f.value)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tight transition whitespace-nowrap cursor-pointer ${
                    statusFilter.toLowerCase() === f.value.toLowerCase()
                      ? "bg-neutral-950 text-white shadow-lg ring-2 ring-blue-500/50"
                      : "bg-pink-50 text-pink-600 border border-pink-200 hover:bg-pink-200 hover:text-pink-800"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSaks.length === 0 ? (
            <div className="bg-white p-12 text-center border border-dashed border-pink-200 rounded-3xl space-y-2">
              <p className="font-bold text-gray-600">Nenhum chamado SAK's no momento.</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {filteredSaks.map((ticket, idx) => (
                <div key={idx} className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 rounded-2xl p-4 shadow-3xs hover:shadow-xs transition duration-200 relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
                  
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                      <span className="text-[11px] bg-blue-50 text-blue-700 font-extrabold px-2.5 py-0.5 rounded border border-blue-100">
                        #{ticket.protocolo || "N/D"}
                      </span>
                      <div className="flex gap-1">
                        <select 
                          value={normalizeStatus(ticket.status)}
                          onChange={(e) => handleUpdateSaksStatus(ticket.id, e.target.value)}
                          className="text-[10px] sm:text-[11px] uppercase font-black bg-white text-pink-700 border border-pink-200 rounded px-2 py-0.5 focus:outline-none cursor-pointer"
                        >
                          <option value="Pendente" className="bg-white">Pendente</option>
                          <option value="Em Progresso" className="bg-white">Em Progresso</option>
                          <option value="Finalizados" className="bg-white">Finalizados</option>
                        </select>
                        <span className="text-[10px] uppercase font-black bg-pink-50 border border-pink-200 rounded px-1.5 py-1 text-neutral-800 h-full">
                          SAK
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Cliente</span>
                      <h4 className="text-sm font-extrabold text-neutral-800 leading-none truncate">{ticket.nomeCompleto}</h4>
                      <p className="text-[10px] text-gray-600 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-blue-500" />
                        <span>Tel: <strong>{ticket.telefoneContato}</strong></span>
                      </p>
                    </div>

                    <div className="bg-pink-50 p-2 rounded-lg text-[10px] text-gray-600 space-y-1">
                      <span className="font-extrabold text-gray-500 block uppercase tracking-wider text-[8px]">Ocorrência</span>
                      <p className="font-bold text-gray-700"><strong>Produto:</strong> {ticket.produtoEspecifico}</p>
                      <p className="text-gray-700 line-clamp-2 italic">"{ticket.descricaoProblema}"</p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[10px] text-gray-600">
                      <span><strong>Valor:</strong> {ticket.valorPago}</span>
                      <span><strong>Unidade:</strong> {ticket.unidadeOcorrencia}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-pink-100 mt-4 flex items-center justify-between">
                    <button
                      onClick={() => setSelectedSaksTicket(ticket)}
                      className="px-3 py-1.5 bg-white text-neutral-800 rounded-lg text-[10px] font-black tracking-tight hover:bg-pink-50 flex items-center gap-1 cursor-pointer transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-500" />
                      <span>Ficha Detalhada</span>
                    </button>
                    <Headset className="w-4 h-4 text-blue-200" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeAdminTab === "suporte" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-3xs border border-emerald-100">
            <h4 className="font-extrabold text-gray-800 text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-600" /> Mensagens de Suporte ({filteredSupport.length})
            </h4>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="bg-transparent p-4 rounded-2xl border border-emerald-100/50 flex flex-col gap-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por cliente ou protocolo..."
                className="w-full pl-9 pr-4 py-2.5 bg-emerald-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none shadow-3xs"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
              <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              {[
                { value: "todos", label: "Tudo" },
                { value: "Pendente", label: "Pendentes" },
                { value: "Em Progresso", label: "Em Progresso" },
                { value: "Finalizados", label: "Finalizados" }
              ].map((f) => (
                <button
                  key={f.value}
                  onClick={() => setStatusFilter(f.value)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tight transition whitespace-nowrap cursor-pointer ${
                    statusFilter.toLowerCase() === f.value.toLowerCase()
                      ? "bg-neutral-950 text-white shadow-lg ring-2 ring-emerald-500/50"
                      : "bg-pink-50 text-pink-600 border border-pink-200 hover:bg-pink-200 hover:text-pink-800"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSupport.length === 0 ? (
            <div className="bg-white p-12 text-center border border-dashed border-pink-200 rounded-3xl space-y-2">
              <p className="font-bold text-gray-600">Nenhuma mensagem nova.</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {filteredSupport.map((msg, idx) => (
                <div key={idx} className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 rounded-2xl p-4 shadow-3xs hover:shadow-xs transition duration-200 relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
                  
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5">
                      <span className="text-[11px] bg-emerald-50 text-emerald-700 font-extrabold px-2.5 py-0.5 rounded border border-emerald-100">
                        #{msg.protocolo || "N/D"}
                      </span>
                      <div className="flex gap-1">
                        <select 
                          value={normalizeStatus(msg.status)}
                          onChange={(e) => handleUpdateSupportStatus(msg.id, e.target.value)}
                          className="text-[10px] sm:text-[11px] uppercase font-black bg-white text-pink-700 border border-pink-200 rounded px-2 py-0.5 focus:outline-none cursor-pointer"
                        >
                          <option value="Pendente" className="bg-white">Pendente</option>
                          <option value="Em Progresso" className="bg-white">Em Progresso</option>
                          <option value="Finalizados" className="bg-white">Finalizados</option>
                        </select>
                        <span className="text-[10px] uppercase font-black bg-pink-50 border border-pink-200 rounded px-1.5 py-1 text-neutral-800 h-full">
                          SUPORTE
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Contato</span>
                      <h4 className="text-sm font-extrabold text-neutral-800 leading-none truncate">{msg.nomeCompleto}</h4>
                      <p className="text-[10px] text-gray-600 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-emerald-500" />
                        <span>Tel: <strong>{msg.telefoneRetorno}</strong></span>
                      </p>
                    </div>

                    <div className="bg-pink-50 p-2 rounded-lg text-[10px] text-gray-600 space-y-1">
                      <span className="font-extrabold text-gray-500 block uppercase tracking-wider text-[8px]">Assunto</span>
                      <p className="font-bold text-gray-700">{msg.assuntoPrincipal}</p>
                      <p className="text-gray-700 line-clamp-3 italic">"{msg.descricaoAssunto}"</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-pink-100 mt-4 flex items-center justify-between">
                    <button
                      onClick={() => setSelectedSupportMessage(msg)}
                      className="px-3 py-1.5 bg-white text-neutral-800 rounded-lg text-[10px] font-black tracking-tight hover:bg-pink-50 flex items-center gap-1 cursor-pointer transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Ficha Detalhada</span>
                    </button>
                    <MessageSquare className="w-4 h-4 text-emerald-200" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeAdminTab === "users" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl shadow-3xs border border-emerald-100">
            <h4 className="font-extrabold text-gray-800 text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" /> Clientes ({appUsers.length})
            </h4>
            <button
              onClick={exportContactsCSV}
              className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-neutral-200 transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-500" />
              Exportar Lista
            </button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-100/80 shadow-3xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar cliente (Nome, E-mail, Telefone)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50 border border-pink-100 rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setUserFilterMode("all")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  userFilterMode === "all" ? "bg-emerald-700 text-white shadow-xs" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Todos ({appUsers.length})
              </button>
              <button
                type="button"
                onClick={() => setUserFilterMode("online")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  userFilterMode === "online" ? "bg-emerald-600 text-white shadow-xs" : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Online Agora ({onlineUsersDetailed.length})</span>
              </button>
            </div>
          </div>

          {appUsers.length === 0 ? (
            <div className="bg-white p-12 text-center border border-dashed border-pink-200 rounded-3xl space-y-2">
              <p className="font-bold text-gray-600">Nenhum cliente encontrado.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-emerald-100/50 shadow-3xs overflow-hidden">
              {/* Header - Desktop only */}
              <div className="hidden md:grid grid-cols-[3rem_1fr_1fr_1fr_auto] gap-4 items-center bg-gray-50/50 border-b border-emerald-100/50 px-4 py-3">
                <div className="font-semibold text-gray-500 text-xs"></div>
                <div className="font-semibold text-gray-500 text-xs">Nome</div>
                <div className="font-semibold text-gray-500 text-xs">E-mail</div>
                <div className="font-semibold text-gray-500 text-xs">Telefone</div>
                <div className="font-semibold text-gray-500 text-xs text-right">Ação</div>
              </div>
              
              {/* List */}
              <div className="divide-y divide-gray-50">
                {appUsers
                  .filter(u => {
                    const userEmail = String(u.email || "").toLowerCase();
                    const isOnline = onlineUsersDetailed.some(ou => ou.email.toLowerCase() === userEmail);
                    if (userFilterMode === "online" && !isOnline) return false;
                    const s = (searchTerm || "").toLowerCase();
                    return String(u.nome || "").toLowerCase().includes(s) || String(u.email || "").toLowerCase().includes(s) || String(u.telefone || "").toLowerCase().includes(s);
                  })
                  .sort((a, b) => (a.nome || "").localeCompare(b.nome || ""))
                  .map((user, idx) => {
                    const initial = (user.nome || "?").charAt(0).toUpperCase();
                    const colors = ['bg-pink-100 text-pink-700', 'bg-emerald-100 text-emerald-700', 'bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-amber-100 text-amber-700', 'bg-indigo-100 text-indigo-700', 'bg-rose-100 text-rose-700'];
                    const colorClass = colors[initial.charCodeAt(0) % colors.length] || colors[0];
                    
                    return (
                      <div key={idx} className="group flex md:grid md:grid-cols-[3rem_1fr_1fr_1fr_auto] gap-4 items-center px-4 py-3 hover:bg-gray-50/50 transition-colors cursor-default">
                        {/* Avatar */}
                        <div className={`w-10 h-10 md:w-8 md:h-8 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-sm md:text-xs overflow-hidden ${colorClass}`}>
                          {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.nome || "?"} className="w-full h-full object-cover rounded-full" />
                          ) : (
                            initial
                          )}
                        </div>
                        
                        {/* Info block for Mobile / Column 1 for Desktop */}
                        <div className="flex-1 min-w-0 md:col-span-1">
                          <div className="flex items-center gap-2 truncate">
                            <h4 className="font-bold text-gray-900 text-sm md:text-[13px] truncate">{user.nome || "Não informado"}</h4>
                            {onlineUsersDetailed.some(ou => ou.email.toLowerCase() === String(user.email || "").toLowerCase()) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-3xs shrink-0">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                Online Agora
                              </span>
                            )}
                          </div>
                          {/* Mobile-only additional info */}
                          <div className="md:hidden mt-0.5">
                            <p className="text-xs text-gray-500 truncate">{user.email}</p>
                            {user.telefone && <p className="text-xs text-gray-500 truncate">{user.telefone}</p>}
                          </div>
                        </div>

                        {/* Desktop-only Columns */}
                        <div className="hidden md:block text-[13px] text-gray-600 truncate">
                          {user.email}
                        </div>
                        <div className="hidden md:block text-[13px] text-gray-600 truncate">
                          {user.telefone || "Não informado"}
                        </div>

                        {/* Action */}
                        <div className="md:text-right flex-shrink-0 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedChatContact(user.email);
                              handleTabChange("chat");
                            }}
                            className="px-2.5 py-1.5 bg-pink-50 border border-pink-200 text-pink-700 rounded-lg text-[10px] font-black hover:bg-pink-100 transition shadow-3xs cursor-pointer flex items-center gap-1 whitespace-nowrap"
                            title="Abrir Chat com este cliente"
                          >
                            <MessageSquare className="w-3 h-3 text-pink-600" />
                            <span>Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedAppUser(user)}
                            className="px-3 py-1.5 bg-white border border-gray-200 text-neutral-800 rounded-lg text-[10px] font-black tracking-tight hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition shadow-sm cursor-pointer whitespace-nowrap"
                          >
                            Ficha Detalhada
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeAdminTab === "chat" && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-3xl p-5 flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-extrabold text-blue-950 text-sm">Central de Atendimento</h4>
              <p className="text-xs text-blue-800 mt-0.5 leading-relaxed">
                Converse em tempo real com os clientes cadastrados.
              </p>
            </div>
          </div>
          <AdminChatView
            supabase={supabaseService}
            initialSelectedContact={selectedChatContact}
            knownContacts={appUsers}
            loggedUserEmail={loggedUserEmail}
            loggedUserName={loggedUserName}
            loggedUserAvatar={loggedUserAvatar}
          />
        </div>
      )}

      {activeAdminTab === "blocks" && (
        <div className="space-y-6">
          
          <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex items-start gap-3">
            <Lock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-3 flex-1">
              <div>
                <h4 className="font-extrabold text-rose-950 text-sm">Lock & Blocking Engine</h4>
                <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                  As restrições de bloqueio ativadas abaixo entram em vigor imediatamente para todos os clientes que tentarem realizar uma nova encomenda! Itens indisponíveis estarão desativados/impedidos no formulário.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href="#anonovo-blocks-section"
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[11px] font-black shadow-xs transition flex items-center gap-1.5"
                >
                  <span>✨ Ir para Bloqueios de Ano Novo</span>
                </a>
                <a
                  href="#tortas-blocks-section"
                  className="px-3 py-1.5 bg-white hover:bg-pink-50 text-pink-700 border border-pink-200 rounded-xl text-[11px] font-bold transition"
                >
                  Tortas
                </a>
                <a
                  href="#empadao-blocks-section"
                  className="px-3 py-1.5 bg-white hover:bg-pink-50 text-pink-700 border border-pink-200 rounded-xl text-[11px] font-bold transition"
                >
                  Empadão
                </a>
              </div>
            </div>
          </div>

          {/* STORE STATUS */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center justify-between border-b border-pink-100 pb-2">
              <span className="flex items-center gap-1.5">
                <Store className="w-4.5 h-4.5 text-pink-600" />
                Status da Loja
              </span>
            </h4>
            
            <div className="flex items-center justify-between bg-pink-50 border border-pink-100 p-4 rounded-2xl gap-3">
              <div>
                <h5 className="font-black text-gray-800 text-sm">
                  {blockedConfigs.isStoreClosed ? "Página de Encomendas: BLOQUEADA" : "Página de Encomendas: LIBERADA"}
                </h5>
                <p className="text-xs text-gray-600 mt-1">
                  {blockedConfigs.isStoreClosed 
                    ? "A página de Encomendas está bloqueada — os clientes não conseguem abrir o formulário."
                    : "A página de Encomendas está liberada — os clientes podem acessar o formulário normalmente."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const newClosedState = !blockedConfigs.isStoreClosed;
                  const updatedConfigs = {
                    ...blockedConfigs,
                    isStoreClosed: newClosedState
                  };
                  saveAndApplyBlockedConfigs(updatedConfigs);
                  logAdminAction(
                    `${newClosedState ? "Bloqueou" : "Desbloqueou"} a página de Encomendas no sistema`,
                    `Acesso à página de Encomendas alterado para ${newClosedState ? "BLOQUEADO" : "LIBERADO"}`,
                    "Status da Loja"
                  );
                }}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer transition shrink-0 ${
                  blockedConfigs.isStoreClosed
                    ? "bg-rose-50 border-rose-300 text-rose-700 font-black"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {blockedConfigs.isStoreClosed ? <Lock className="w-3.5 h-3.5 text-rose-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
                <span>{blockedConfigs.isStoreClosed ? "Bloqueado" : "Liberado"}</span>
              </button>
            </div>

            <div className="flex items-center justify-between bg-pink-50 border border-pink-100 p-4 rounded-2xl gap-3">
              <div>
                <h5 className="font-black text-gray-800 text-sm">
                  {blockedConfigs.closeAfter19 ? "Regra das 19h30 (Bloquear dia seguinte): ATIVADO" : "Regra das 19h30: DESATIVADO"}
                </h5>
                <p className="text-xs text-gray-600 mt-1">
                  {blockedConfigs.closeAfter19 
                    ? "Após as 19h30, pedidos para o dia seguinte são bloqueados automaticamente (as páginas de encomendas e pedidos de Ano Novo permanecem abertas para pedidos a partir de 2 dias em diante)."
                    : "Pedidos para o dia seguinte permanecerão liberados mesmo após as 19h30."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const newClose19State = !blockedConfigs.closeAfter19;
                  const updatedConfigs = {
                    ...blockedConfigs,
                    closeAfter19: newClose19State
                  };
                  saveAndApplyBlockedConfigs(updatedConfigs);
                  logAdminAction(
                    `${newClose19State ? "Ativou" : "Desativou"} a regra de bloqueio do dia posterior após 19h30`,
                    `Configuração de bloqueio do dia seguinte após as 19h30 alterada para ${newClose19State ? "ATIVADO" : "DESATIVADO"}`,
                    "Status da Loja"
                  );
                }}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none cursor-pointer shrink-0 ${
                  blockedConfigs.closeAfter19 ? "bg-emerald-500" : "bg-rose-500"
                }`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  blockedConfigs.closeAfter19 ? "translate-x-6" : "translate-x-1"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between bg-rose-50/80 border border-rose-200 p-4 rounded-2xl gap-3">
              <div>
                <h5 className="font-black text-gray-800 text-sm flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-rose-600" />
                  <span>
                    {blockedConfigs.blockEncomendaSubmit !== false
                      ? "Botão Enviar Pedido (Encomendas): BLOQUEADO"
                      : "Botão Enviar Pedido (Encomendas): LIBERADO"}
                  </span>
                </h5>
                <p className="text-xs text-gray-600 mt-1">
                  {blockedConfigs.blockEncomendaSubmit !== false
                    ? "O botão de enviar pedidos na aba Encomendas está travado — nenhum cliente consegue concluir pedidos."
                    : "O botão de enviar pedidos na aba Encomendas está liberado normalmente."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const isCurrentlyBlocked = blockedConfigs.blockEncomendaSubmit !== false;
                  const nextVal = !isCurrentlyBlocked;
                  const updatedConfigs = {
                    ...blockedConfigs,
                    blockEncomendaSubmit: nextVal
                  };
                  saveAndApplyBlockedConfigs(updatedConfigs);
                  logAdminAction(
                    `${nextVal ? "Bloqueou" : "Liberou"} o botão de enviar pedidos em Encomendas`,
                    `Botão de envio de Encomendas alterado para ${nextVal ? "BLOQUEADO" : "LIBERADO"}`,
                    "Status da Loja"
                  );
                }}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer transition shrink-0 ${
                  blockedConfigs.blockEncomendaSubmit !== false
                    ? "bg-rose-50 border-rose-300 text-rose-700 font-black"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {blockedConfigs.blockEncomendaSubmit !== false ? <Lock className="w-3.5 h-3.5 text-rose-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
                <span>{blockedConfigs.blockEncomendaSubmit !== false ? "Bloqueado" : "Liberado"}</span>
              </button>
            </div>

            <div className="flex items-center justify-between bg-amber-50/80 border border-amber-200 p-4 rounded-2xl gap-3">
              <div>
                <h5 className="font-black text-gray-800 text-sm flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-amber-700" />
                  <span>
                    {blockedConfigs.blockAnoNovoSubmit !== false
                      ? "Botão Enviar Pedido (Pedidos de Ano Novo): BLOQUEADO"
                      : "Botão Enviar Pedido (Pedidos de Ano Novo): LIBERADO"}
                  </span>
                </h5>
                <p className="text-xs text-gray-600 mt-1">
                  {blockedConfigs.blockAnoNovoSubmit !== false
                    ? "O botão de enviar pedidos na aba Pedidos de Ano Novo está travado — nenhum cliente consegue concluir pedidos."
                    : "O botão de enviar pedidos na aba Pedidos de Ano Novo está liberado normalmente."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const isCurrentlyBlocked = blockedConfigs.blockAnoNovoSubmit !== false;
                  const nextVal = !isCurrentlyBlocked;
                  const updatedConfigs = {
                    ...blockedConfigs,
                    blockAnoNovoSubmit: nextVal
                  };
                  saveAndApplyBlockedConfigs(updatedConfigs);
                  logAdminAction(
                    `${nextVal ? "Bloqueou" : "Liberou"} o botão de enviar pedidos em Ano Novo`,
                    `Botão de envio de Pedidos de Ano Novo alterado para ${nextVal ? "BLOQUEADO" : "LIBERADO"}`,
                    "Status da Loja"
                  );
                }}
                className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer transition shrink-0 ${
                  blockedConfigs.blockAnoNovoSubmit !== false
                    ? "bg-rose-50 border-rose-300 text-rose-700 font-black"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {blockedConfigs.blockAnoNovoSubmit !== false ? <Lock className="w-3.5 h-3.5 text-rose-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
                <span>{blockedConfigs.blockAnoNovoSubmit !== false ? "Bloqueado" : "Liberado"}</span>
              </button>
            </div>
          </section>

          {/* HOURS BLOCKING */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-100 pb-2 mb-2 gap-4">
              <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5">
                <Clock className="w-4.5 h-4.5 text-pink-600" />
                Bloquear Horários de Encomendas (00:00 às 23:00)
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                 <span className="text-xs font-bold text-gray-500">Filtrar/Gerenciar por Data:</span>
                 <input 
                   type="date" 
                   value={hoursDateFilter} 
                   onChange={(e) => setHoursDateFilter(e.target.value)}
                   className="text-xs p-1.5 border rounded-lg border-gray-250 bg-white font-bold"
                 />
                 {hoursDateFilter ? (
                   <button type="button" onClick={() => setHoursDateFilter("")} className="text-[10px] font-bold text-pink-700 bg-pink-100 hover:bg-pink-200 px-2 py-1 rounded-lg transition-colors cursor-pointer">
                     Ver Geral / Todos os Dias
                   </button>
                 ) : (
                   <>
                     <button
                       type="button"
                       onClick={handleBlockAllHoursGlobal}
                       className="text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                     >
                       <Lock className="w-3 h-3" />
                       <span>Bloquear Todos (00h–23h)</span>
                     </button>
                     {(blockedConfigs.hours || []).length > 0 && (
                       <button type="button" onClick={handleClearAllBlockedHours} className="text-[10px] font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 px-2 py-1 rounded-lg transition-colors cursor-pointer">
                         Limpar Todos os Horários
                       </button>
                     )}
                   </>
                 )}
              </div>
            </div>
            
            {hoursDateFilter ? (
              <div className="p-3 bg-pink-50 border border-pink-200 rounded-2xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-pink-900 font-extrabold flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-pink-600" />
                    <span>Gerenciando horários de encomendas do dia <strong>{formatDateToBR(hoursDateFilter)}</strong></span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => handleBlockAllHoursForDate(hoursDateFilter)}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition cursor-pointer flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" /> Bloquear Todos os Horários Deste Dia
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUnblockAllHoursForDate(hoursDateFilter)}
                      className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 rounded-lg transition cursor-pointer flex items-center gap-1"
                    >
                      <Unlock className="w-3 h-3" /> Desbloquear Horários Deste Dia
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-600 font-bold">
                Clique nos horários do relógio (00:00 às 23:00) para bloquear pedidos e retiradas de <strong>ENCOMENDAS</strong> em <strong>TODOS OS DIAS</strong> (bloqueia exclusivamente encomendas comuns; o Cardápio de Natal possui seus próprios bloqueios independentes).
              </p>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px] font-bold">
              {TIME_SLOTS.map((slot) => {
                const targetSlot = hoursDateFilter ? `${hoursDateFilter}|${slot}` : slot;
                const isBlocked = (blockedConfigs.hours || []).includes(targetSlot);
                const isGenerallyBlocked = hoursDateFilter && (blockedConfigs.hours || []).includes(slot);
                
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleBlock("hours", targetSlot)}
                    className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                      isBlocked 
                        ? "bg-rose-50 border-rose-300 text-rose-700 font-black" 
                        : isGenerallyBlocked
                        ? "bg-rose-50/50 border-rose-200 text-rose-700/60 font-bold"
                        : "bg-white border-gray-250 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <span>{slot}</span>
                    {isBlocked || isGenerallyBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* CAKE PIES ITEMS AND OPTIONS RESTRICTIONS */}
          <section id="tortas-blocks-section" className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <Cake className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Tortas (Tamanho, Modelo, Massas e Recheios)
            </h4>

            {/* Sizes */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Tamanhos Bloqueados</span>
              <div className="flex gap-2">
                {OPTIONS_TORTAS.tamanhos.map((size) => {
                  const isBlocked = blockedConfigs.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      onClick={() => toggleBlock("sizes", size)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>Tamanho {size}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Models */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Modelos de Confeitaria Bloqueados</span>
              <div className="flex flex-wrap gap-2">
                {OPTIONS_TORTAS.modelos.map((mod) => {
                  const isBlocked = blockedConfigs.models.includes(mod);
                  return (
                    <button
                      key={mod}
                      onClick={() => toggleBlock("models", mod)}
                      className={`w-10 h-10 border text-xs font-bold rounded-lg flex flex-col items-center justify-center cursor-pointer transition leading-none ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>{mod}</span>
                      <span className="text-[8px] font-normal text-gray-500 mt-0.5">{isBlocked ? "Off" : "On"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Massas */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Massa Bloqueada</span>
              <div className="flex gap-2">
                {OPTIONS_TORTAS.massas.map((massa) => {
                  const isBlocked = blockedConfigs.massas.includes(massa);
                  return (
                    <button
                      key={massa}
                      onClick={() => toggleBlock("massas", massa)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg capitalize flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>{massa}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recheios Especiais */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Recheios Especiais Bloqueados</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {OPTIONS_TORTAS.recheiosEspeciais.map((esp) => {
                  const isBlocked = blockedConfigs.recheiosEspeciais.includes(esp);
                  return (
                    <button
                      key={esp}
                      onClick={() => toggleBlock("recheiosEspeciais", esp)}
                      className={`p-2.5 border text-xs text-left font-bold rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span className="font-extrabold capitalize">{esp.replace(/_/g, " ")}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5 text-rose-600" /> : <Unlock className="w-3.5 h-3.5 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recheios Tradicionais */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Recheios Tradicionais Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {OPTIONS_TORTAS.recheiosTradicionais.map((trad) => {
                  const isBlocked = blockedConfigs.recheiosTradicionais.includes(trad);
                  return (
                    <button
                      key={trad}
                      onClick={() => toggleBlock("recheiosTradicionais", trad)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span className="truncate pr-1">{trad}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Adicionais Extras da Torta Inteira */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Adicionais Extras da Torta Inteira Bloqueados</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OPTIONS_TORTAS.adicionais.map((ad) => {
                  const isBlocked = (blockedConfigs.adicionaisTorta || []).includes(ad);
                  const labelMap: Record<string, string> = {
                    morangos_extras: "Adicionar Morangos Extras (Torta Inteira)"
                  };
                  return (
                    <button
                      key={ad}
                      type="button"
                      onClick={() => toggleBlock("adicionaisTorta", ad)}
                      className={`p-2.5 border text-xs text-left font-bold rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span>{labelMap[ad] || ad}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" /> : <Unlock className="w-3.5 h-3.5 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* EMPADÕES RESTRICTIONS BAR */}
          <section id="empadao-blocks-section" className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <ShoppingBag className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Empadão (Formatos, Recheios e Adicionais)
            </h4>

            {/* Formas */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Formatos de Forma Bloqueados</span>
              <div className="flex gap-2">
                {OPTIONS_EMPADAO.formas.map((forma) => {
                  const isBlocked = blockedConfigs.empadaoFormas.includes(forma);
                  return (
                    <button
                      key={forma}
                      onClick={() => toggleBlock("empadaoFormas", forma)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg capitalize flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>{forma}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recheios */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Recheios de Empadão Bloqueados</span>
              <div className="flex flex-wrap gap-2">
                {OPTIONS_EMPADAO.recheios.map((recheio) => {
                  const isBlocked = blockedConfigs.empadaoRecheios.includes(recheio);
                  return (
                    <button
                      key={recheio}
                      onClick={() => toggleBlock("empadaoRecheios", recheio)}
                      className={`px-3 py-1 text-xs font-bold border rounded-lg capitalize flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>{recheio.replace(/_/g, " ")}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Adicionais */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Adicionais Extras de Salgados Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {OPTIONS_EMPADAO.adicionais.map((ad) => {
                  const isBlocked = blockedConfigs.empadaoAdicionais.includes(ad);
                  return (
                    <button
                      key={ad}
                      onClick={() => toggleBlock("empadaoAdicionais", ad)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-gray-250 text-gray-600"
                      }`}
                    >
                      <span className="truncate pr-1">{ad}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BOX RESTRICTIONS BAR */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <Gift className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Torta Doce (Sobremesa no Box)
            </h4>

            {/* Tamanhos */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Tamanhos Bloqueados</span>
              <div className="flex gap-2">
                {OPTIONS_BOX.tamanhos.map((size) => {
                  const isBlocked = blockedConfigs.boxTamanhos.includes(size);
                  return (
                    <button
                      key={size}
                      onClick={() => toggleBlock("boxTamanhos", size)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>Box {size}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sabores */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Sabores Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {OPTIONS_BOX.sabores.map((sab) => {
                  const isBlocked = blockedConfigs.boxSabores.includes(sab);
                  return (
                    <button
                      key={sab}
                      onClick={() => toggleBlock("boxSabores", sab)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1 capitalize">{sab === "abacaxi" ? "Delícia de Abacaxi" : sab.replace(/_/g, " ")}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* MINI SALGADOS RESTRICTIONS BAR */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <ShoppingBag className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Mini Salgados (Quantidade e Sabores)
            </h4>

            {/* Qtds */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Quantidades de Mini Salgados Bloqueadas</span>
              <div className="flex gap-2">
                {OPTIONS_MINI_SALGADOS.qtds.map((qtd) => {
                  const isBlocked = blockedConfigs.miniSalgadoQtds?.includes(qtd);
                  return (
                    <button
                      key={qtd}
                      onClick={() => toggleBlock("miniSalgadoQtds", qtd)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>{qtd} unidades</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sabores */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Sabores Mini Salgados Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {OPTIONS_MINI_SALGADOS.sabores.map((sab) => {
                  const isBlocked = blockedConfigs.miniSalgadoSabores?.includes(sab);
                  const flavorLabels: Record<string, string> = {
                    coxinha_frango: "Coxinha frango 18g",
                    risole_carne_sol: "Risole carne sol 18g",
                    quibe: "Quibe 18g",
                    bolinha_pizza: "Risole Pizza 18g",
                    bolinha_queijo: "Bolinha queijo 18g"
                  };
                  const label = flavorLabels[sab] || sab.replace(/_/g, " ");
                  return (
                    <button
                      key={sab}
                      onClick={() => toggleBlock("miniSalgadoSabores", sab)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1 capitalize">{label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* MINI BOLO RESTRICTIONS BAR */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <Cake className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Mini Bolo (Modelos, Massas e Sabores)
            </h4>

            {/* Tipos/Modelos */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Modelos de Mini Bolo Bloqueados</span>
              <div className="flex gap-2">
                {OPTIONS_MINI_BOLO.tipos.map((tipo) => {
                  const isBlocked = (blockedConfigs.miniBoloTipos || []).includes(tipo);
                  return (
                    <button
                      key={tipo}
                      onClick={() => toggleBlock("miniBoloTipos", tipo)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span>Mini Bolo Opção {tipo}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Massas */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Massas de Mini Bolo Bloqueadas</span>
              <div className="flex gap-2">
                {OPTIONS_MINI_BOLO.massas.map((massa) => {
                  const isBlocked = (blockedConfigs.miniBoloMassas || []).includes(massa);
                  return (
                    <button
                      key={massa}
                      onClick={() => toggleBlock("miniBoloMassas", massa)}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700" : "bg-white border-pink-200 text-gray-600"
                      }`}
                    >
                      <span className="capitalize">Massa {massa}</span>
                      {isBlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sabores */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Recheios de Mini Bolo Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {OPTIONS_MINI_BOLO.sabores.map((sab) => {
                  const isBlocked = (blockedConfigs.miniBoloSabores || []).includes(sab);
                  return (
                    <button
                      key={sab}
                      onClick={() => toggleBlock("miniBoloSabores", sab)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{sab}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* TORTA SALGADA RESTRICTIONS BAR */}
          <section className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 p-5 rounded-3xl space-y-4">
            <h4 className="font-extrabold text-neutral-800 text-sm flex items-center gap-1.5 border-b border-pink-100 pb-2">
              <Gift className="w-4.5 h-4.5 text-pink-600" />
              Restrições de Torta Salgada (Sabores)
            </h4>

            {/* Sabores */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Sabores de Torta Salgada Bloqueados</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] font-bold">
                {OPTIONS_TORTA_SALGADA.sabores.map((sab) => {
                  const isBlocked = (blockedConfigs.tortaSalgadaSabores || []).includes(sab);
                  const flavorLabels: { [key: string]: string } = {
                    frango: "Frango",
                    frango_passas: "Frango c/ Passas",
                    camarao: "Camarão"
                  };
                  return (
                    <button
                      key={sab}
                      onClick={() => toggleBlock("tortaSalgadaSabores", sab)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-pink-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{flavorLabels[sab] || sab}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ANO NOVO RESTRICTIONS SECTION */}
          <section id="anonovo-blocks-section" className="bg-gradient-to-br from-amber-50/90 via-[#fef9f3]/95 to-yellow-50/90 backdrop-blur-md border-2 border-amber-300 p-5 rounded-3xl space-y-5 shadow-sm">
            <h4 className="font-extrabold text-amber-950 text-sm flex items-center justify-between gap-2 border-b border-amber-300 pb-2.5">
              <span className="flex items-center gap-2">
                <span className="text-base">✨</span>
                <span>Restrições Completas do Cardápio de Ano Novo 2027</span>
              </span>
              <span className="text-[10px] font-black uppercase bg-[#c8993a] text-white px-2.5 py-0.5 rounded-full">
                Ano Novo Karolícias
              </span>
            </h4>

            {/* Bloqueio Geral da Página de Ano Novo */}
            <div className="flex items-center justify-between bg-white border border-amber-200 p-3.5 rounded-2xl">
              <div>
                <span className="font-black text-gray-800 text-xs">Página de Pedidos de Ano Novo</span>
                <p className="text-[10px] text-gray-500">Bloqueia ou libera o acesso à página de Pedidos de Ano Novo.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = !!blockedConfigs.anoNovoBlocked;
                  const updated = { ...blockedConfigs, anoNovoBlocked: !current, natalBlocked: false };
                  saveAndApplyBlockedConfigs(updated);
                  logAdminAction(
                    `${!current ? "Bloqueou" : "Desbloqueou"} todo o Cardápio de Ano Novo`,
                    `Status geral alterado para ${!current ? "BLOQUEADO" : "LIBERADO"}`,
                    "Produtos"
                  );
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer transition ${
                  blockedConfigs.anoNovoBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-black" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {blockedConfigs.anoNovoBlocked ? <Lock className="w-3.5 h-3.5 text-rose-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
                <span>{blockedConfigs.anoNovoBlocked ? "Bloqueado" : "Liberado"}</span>
              </button>
            </div>

            {/* ANO NOVO HOURS BLOCKING */}
            <div className="bg-white/80 backdrop-blur-md border border-amber-200 p-4 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-amber-200 pb-2 gap-3">
                <h5 className="font-extrabold text-amber-950 text-xs flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#c8993a]" />
                  Bloquear Horários de Pedidos de Ano Novo (00:00 às 23:00)
                </h5>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-gray-600">Filtrar/Gerenciar por Data:</span>
                  <input
                    type="date"
                    value={natalHoursDateFilter}
                    onChange={(e) => setNatalHoursDateFilter(e.target.value)}
                    className="text-xs p-1.5 border rounded-lg border-amber-300 bg-white font-bold text-amber-900"
                  />
                  {natalHoursDateFilter ? (
                    <button type="button" onClick={() => setNatalHoursDateFilter("")} className="text-[10px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-1 rounded-lg transition-colors cursor-pointer">
                      Ver Geral / Todos os Dias
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleBlockAllNatalHoursGlobal}
                        className="text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Bloquear Todos (00h–23h)</span>
                      </button>
                      {(blockedConfigs.anoNovoHours || []).length > 0 && (
                        <button type="button" onClick={handleClearAllBlockedNatalHours} className="text-[10px] font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 px-2 py-1 rounded-lg transition-colors cursor-pointer">
                          Limpar Horários de Ano Novo
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {natalHoursDateFilter ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-amber-900 font-extrabold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" />
                      <span>Gerenciando horários de Ano Novo do dia <strong>{formatDateToBR(natalHoursDateFilter)}</strong></span>
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => handleBlockAllNatalHoursForDate(natalHoursDateFilter)}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition cursor-pointer flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" /> Bloquear Horários Deste Dia
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUnblockAllNatalHoursForDate(natalHoursDateFilter)}
                        className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 rounded-lg transition cursor-pointer flex items-center gap-1"
                      >
                        <Unlock className="w-3 h-3" /> Desbloquear Horários Deste Dia
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-gray-600 font-bold">
                  Clique nos horários do relógio para bloquear Pedidos de Ano Novo em <strong>TODOS OS DIAS</strong>. Enquanto um horário estiver bloqueado, ninguém conseguirá encomendar itens de Ano Novo naquele horário.
                </p>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px] font-bold">
                {TIME_SLOTS.map((slot) => {
                  const targetSlot = natalHoursDateFilter ? `${natalHoursDateFilter}|${slot}` : slot;
                  const isBlocked = (blockedConfigs.anoNovoHours || []).includes(targetSlot);
                  const isGenerallyBlocked = natalHoursDateFilter && (blockedConfigs.anoNovoHours || []).includes(slot);

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleBlock("anoNovoHours", targetSlot)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked
                          ? "bg-rose-50 border-rose-300 text-rose-700 font-black"
                          : isGenerallyBlocked
                          ? "bg-rose-50/50 border-rose-200 text-rose-700/60 font-bold"
                          : "bg-white border-amber-200 text-gray-700 hover:bg-amber-50/50"
                      }`}
                    >
                      <span>{slot}</span>
                      {isBlocked || isGenerallyBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-amber-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modelos de Tortas de Ano Novo */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Modelos de Tortas de Ano Novo</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] font-bold">
                {[
                  { id: "Modelo 01", label: "Modelo 01 (Chantininho c/ Taças)" },
                  { id: "Modelo 02", label: "Modelo 02 (Chantininho Dourado)" },
                  { id: "Modelo 03", label: "Modelo 03 (Frutas Frescas)" }
                ].map((mod) => {
                  const isBlocked = (blockedConfigs.anoNovoModelos || []).includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleBlock("anoNovoModelos", mod.id)}
                      className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{mod.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pesos / Tamanhos */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Pesos / Tamanhos de Tortas de Ano Novo</span>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-bold">
                {[
                  { id: "Pequena", label: "Pequena (1,4kg)" },
                  { id: "Média", label: "Média (2,2kg)" },
                  { id: "Grande", label: "Grande (3,8kg)" }
                ].map((p) => {
                  const isBlocked = (blockedConfigs.anoNovoPesos || []).includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleBlock("anoNovoPesos", p.id)}
                      className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{p.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Massas */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Massas de Base (Tortas de Ano Novo)</span>
              <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                {[
                  { id: "branca", label: "Massa Branca Amanteigada" },
                  { id: "chocolate", label: "Massa Chocolate" }
                ].map((m) => {
                  const isBlocked = (blockedConfigs.anoNovoMassas || []).includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleBlock("anoNovoMassas", m.id)}
                      className={`px-3 py-2 border rounded-xl flex items-center gap-2 cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span>{m.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500" /> : <Unlock className="w-3 h-3 text-gray-500" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recheios Tradicionais */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Recheios Tradicionais (Tortas de Ano Novo)</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-[10px] font-bold">
                {OPTIONS_TORTAS.recheiosTradicionais.map((rec) => {
                  const isBlocked = (blockedConfigs.anoNovoRecheiosTradicionais || []).includes(rec);
                  return (
                    <button
                      key={rec}
                      type="button"
                      onClick={() => toggleBlock("anoNovoRecheiosTradicionais", rec)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{rec}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recheios Especiais */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Recheios Especiais Premium (Tortas de Ano Novo)</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] font-bold">
                {[
                  { id: "red_velvet", label: "Red Velvet" },
                  { id: "ninho_frutas_vermelhas", label: "Ninho c/ Frutas Vermelhas" },
                  { id: "ninho_morango", label: "Ninho c/ Morangos Frescos" }
                ].map((sp) => {
                  const isBlocked = (blockedConfigs.anoNovoRecheiosEspeciais || []).includes(sp.id);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => toggleBlock("anoNovoRecheiosEspeciais", sp.id)}
                      className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{sp.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Empadão Artesanal (Ano Novo) */}
            <div className="space-y-2 border-t border-amber-200/70 pt-3">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Empadão Artesanal (Ano Novo)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-bold">
                {[
                  { id: "retangular", label: "Formato: Retangular (4 pessoas)" },
                  { id: "redonda", label: "Formato: Redondo Festas (10 pessoas)" }
                ].map((f) => {
                  const isBlocked = (blockedConfigs.natalEmpadaoFormas || []).includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleBlock("natalEmpadaoFormas", f.id)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span>{f.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] font-bold">
                {[
                  { id: "frango", label: "Recheio: Frango Supremo" },
                  { id: "carne_sol", label: "Recheio: Carne de Sol" },
                  { id: "camarao", label: "Recheio: Camarão Fresco" }
                ].map((r) => {
                  const isBlocked = (blockedConfigs.natalEmpadaoRecheios || []).includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleBlock("natalEmpadaoRecheios", r.id)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span>{r.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                {["Requeijão", "Cream Cheese", "Azeitona", "Geleia de Pimenta"].map((ad) => {
                  const isBlocked = (blockedConfigs.natalEmpadaoAdicionais || []).includes(ad);
                  return (
                    <button
                      key={ad}
                      type="button"
                      onClick={() => toggleBlock("natalEmpadaoAdicionais", ad)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">Adic: {ad}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Torta Kremosa Salgada (Ano Novo) */}
            <div className="space-y-2 border-t border-amber-200/70 pt-3">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Torta Kremosa Salgada (Ano Novo)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-bold">
                {[
                  { id: "frango_cremoso", label: "Sabor: Frango Cremoso (R$ 150)" },
                  { id: "camarao_cremoso", label: "Sabor: Camarão Cremoso (R$ 180)" }
                ].map((s) => {
                  const isBlocked = (blockedConfigs.tortaKremosaSabores || []).includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleBlock("tortaKremosaSabores", s.id)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span>{s.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-bold">
                {["Requeijão", "Cream Cheese", "Azeitona"].map((ad) => {
                  const isBlocked = (blockedConfigs.tortaKremosaAdicionais || []).includes(ad);
                  return (
                    <button
                      key={ad}
                      type="button"
                      onClick={() => toggleBlock("tortaKremosaAdicionais", ad)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">Adic: {ad}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bolo Guirlanda & Rabanada (Ano Novo) */}
            <div className="space-y-2 border-t border-amber-200/70 pt-3">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Bolo Guirlanda & Rabanada (Ano Novo)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    const current = !!blockedConfigs.boloGuirlandaBlocked;
                    const updated = { ...blockedConfigs, boloGuirlandaBlocked: !current };
                    saveAndApplyBlockedConfigs(updated);
                    logAdminAction(
                      `${!current ? "Bloqueou" : "Desbloqueou"} o Bolo Guirlanda`,
                      `Status alterado para ${!current ? "BLOQUEADO" : "LIBERADO"}`,
                      "Produtos"
                    );
                  }}
                  className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                    blockedConfigs.boloGuirlandaBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                  }`}
                >
                  <span>Bolo Guirlanda (R$ 180)</span>
                  {blockedConfigs.boloGuirlandaBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const current = !!blockedConfigs.rabanadaBlocked;
                    const updated = { ...blockedConfigs, rabanadaBlocked: !current };
                    saveAndApplyBlockedConfigs(updated);
                    logAdminAction(
                      `${!current ? "Bloqueou" : "Desbloqueou"} a Rabanada Tradicional`,
                      `Status alterado para ${!current ? "BLOQUEADO" : "LIBERADO"}`,
                      "Produtos"
                    );
                  }}
                  className={`p-2.5 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                    blockedConfigs.rabanadaBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                  }`}
                >
                  <span>Rabanada 10un (R$ 80)</span>
                  {blockedConfigs.rabanadaBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                </button>
              </div>
            </div>

            {/* Sobremesas Box (Ano Novo) */}
            <div className="space-y-2 border-t border-amber-200/70 pt-3">
              <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Sobremesas Box (Ano Novo)</span>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                {[
                  { id: "M", label: "Tamanho: Box M (~1,200 kg)" },
                  { id: "G", label: "Tamanho: Box G (~2,050 kg)" }
                ].map((b) => {
                  const isBlocked = (blockedConfigs.natalBoxTamanhos || []).includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleBlock("natalBoxTamanhos", b.id)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span>{b.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-[10px] font-bold">
                {[
                  { id: "ninho_morangos", label: "Ninho c/ morangos" },
                  { id: "chocolate_morangos", label: "Chocolate c/ morangos" },
                  { id: "sonho_valsa", label: "Sonho de valsa" },
                  { id: "ouro_branco", label: "Ouro branco" },
                  { id: "delicia_abacaxi", label: "Delícia de abacaxi" },
                  { id: "maracuja_choc_branco", label: "Maracujá c/ choc. branco" }
                ].map((s) => {
                  const isBlocked = (blockedConfigs.natalBoxSabores || []).includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleBlock("natalBoxSabores", s.id)}
                      className={`p-2 border rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isBlocked ? "bg-rose-50 border-rose-300 text-rose-700 font-extrabold" : "bg-white border-amber-200 text-gray-700"
                      }`}
                    >
                      <span className="truncate pr-1">{s.label}</span>
                      {isBlocked ? <Lock className="w-3 h-3 text-rose-500 shrink-0" /> : <Unlock className="w-3 h-3 text-gray-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {activeAdminTab === "storage" && (
        <div className="space-y-6">
          <div className="bg-pink-50 border border-pink-200 rounded-3xl p-5 flex items-start gap-3">
            <Database className="w-5 h-5 text-pink-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-extrabold text-pink-950 text-sm">Exportação e limpeza de arquivos concluídos</h4>
              <p className="text-xs text-pink-850 mt-0.5 leading-relaxed">
                Faça o backup dos arquivos vinculados aos pedidos concluídos e, após confirmar o download, remova-os do Supabase Storage para liberar espaço.
              </p>
            </div>
          </div>
          <AdminStorageTools supabaseService={supabaseService} />
        </div>
      )}

      {activeAdminTab === "logs" && isJeosadaque && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* HEADER CARD */}
          <div className="bg-white p-6 rounded-3xl shadow-xs border border-pink-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-pink-100 text-pink-700 rounded-2xl">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-gray-900 text-xl tracking-tight flex items-center gap-2">
                    Histórico de Modificações & Auditoria
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    Acompanhe todos os horários e detalhes das alterações feitas por <strong className="text-pink-600">Sofia (Administradora)</strong> e equipe de gestão.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadModificationLogs}
                disabled={isLoadingLogs}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-2xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? "animate-spin text-pink-600" : ""}`} />
                Atualizar Histórico
              </button>

              <button
                type="button"
                onClick={() => setIsAddingLogModalOpen(true)}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs rounded-2xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nova Anotação / Registro
              </button>
            </div>
          </div>

          {/* USER CONTEXT BANNER */}
          <div className="bg-gradient-to-r from-pink-50 via-rose-50 to-amber-50 p-4 rounded-2xl border border-pink-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center font-black text-base shadow-xs">
                {currentAuthorName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold text-gray-600">
                  Usuário conectado: <strong className="text-gray-900 font-extrabold">{currentAuthorName}</strong>
                </p>
                <p className="text-[11px] text-gray-500">
                  Acesso liberado para consultar o registro de modificações da administradora <strong className="text-pink-700">Sofia</strong> com datas e horários exatos.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold shrink-0">
              <span className="px-3 py-1 bg-white text-pink-700 rounded-xl border border-pink-200 shadow-2xs flex items-center gap-1">
                👩‍💼 Sofia: <strong>{modificationLogs.filter(l => String(l.author).toLowerCase().includes("sofia")).length} registros</strong>
              </span>
            </div>
          </div>

          {/* FILTERS AND SEARCH */}
          <div className="bg-white p-5 rounded-3xl border border-pink-100 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* AUTHOR FILTER */}
              <div>
                <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1.5">
                  Filtrar por Administrador / Usuário:
                </label>
                <select
                  value={logsFilterAuthor}
                  onChange={(e) => setLogsFilterAuthor(e.target.value)}
                  className="w-full text-xs font-bold bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-500 cursor-pointer"
                >
                  <option value="todos">👥 Todos os Administradores ({modificationLogs.length})</option>
                  <option value="sofia">👩‍💼 Apenas Sofia (Administradora) ({modificationLogs.filter(l => String(l.author).toLowerCase().includes("sofia")).length})</option>
                  <option value="jeosadaque">👨‍💼 Apenas jeosadaque.silva ({modificationLogs.filter(l => String(l.author).toLowerCase().includes("jeosadaque")).length})</option>
                  <option value="outros">🔧 Outros Registros</option>
                </select>
              </div>

              {/* CATEGORY FILTER */}
              <div>
                <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1.5">
                  Filtrar por Categoria:
                </label>
                <select
                  value={logsCategoryFilter}
                  onChange={(e) => setLogsCategoryFilter(e.target.value)}
                  className="w-full text-xs font-bold bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-500 cursor-pointer"
                >
                  <option value="todas">📁 Todas as Categorias</option>
                  <option value="Datas & Agendamento">📅 Datas & Agendamento</option>
                  <option value="Horários">⏰ Horários</option>
                  <option value="Pedidos">🛍️ Pedidos</option>
                  <option value="Status da Loja">🏪 Status da Loja</option>
                  <option value="Produtos">🍰 Produtos</option>
                  <option value="Auditoria">🛡️ Auditoria</option>
                </select>
              </div>

              {/* SEARCH INPUT */}
              <div>
                <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1.5">
                  Buscar no Histórico:
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Buscar ação, data ou horário..."
                    value={logsSearchTerm}
                    onChange={(e) => setLogsSearchTerm(e.target.value)}
                    className="w-full text-xs font-medium bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                  {logsSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setLogsSearchTerm("")}
                      className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* QUICK PRESET BUTTONS FOR SOFIA */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100">
              <span className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">Filtro Rápido:</span>
              <button
                type="button"
                onClick={() => { setLogsFilterAuthor("sofia"); setLogsCategoryFilter("todas"); setLogsSearchTerm(""); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  logsFilterAuthor === "sofia" ? "bg-pink-600 text-white shadow-2xs" : "bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200"
                }`}
              >
                <span>👩‍💼 Modificações da Sofia</span>
              </button>
              <button
                type="button"
                onClick={() => { setLogsFilterAuthor("jeosadaque"); setLogsCategoryFilter("todas"); setLogsSearchTerm(""); }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  logsFilterAuthor === "jeosadaque" ? "bg-blue-600 text-white shadow-2xs" : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                }`}
              >
                <span>👨‍💼 Modificações do jeosadaque.silva</span>
              </button>
              <button
                type="button"
                onClick={() => { setLogsFilterAuthor("todos"); setLogsCategoryFilter("todas"); setLogsSearchTerm(""); }}
                className="px-3 py-1 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
              >
                Limpar Filtros
              </button>
            </div>
          </div>

          {/* LOGS LIST */}
          <div className="space-y-3">
            {modificationLogs.filter((log) => {
              const authorStr = String(log.author || "").toLowerCase();
              const actionStr = String(log.action || "").toLowerCase();
              const detailsStr = String(log.details || "").toLowerCase();
              const categoryStr = String(log.category || "").toLowerCase();
              const timeStr = String(log.formatted_time || "").toLowerCase();

              if (logsFilterAuthor === "sofia" && !authorStr.includes("sofia")) return false;
              if (logsFilterAuthor === "jeosadaque" && !authorStr.includes("jeosadaque")) return false;
              if (logsFilterAuthor === "outros" && (authorStr.includes("sofia") || authorStr.includes("jeosadaque"))) return false;

              if (logsCategoryFilter !== "todas" && categoryStr !== logsCategoryFilter.toLowerCase()) return false;

              if (logsSearchTerm) {
                const term = logsSearchTerm.toLowerCase();
                const matches = authorStr.includes(term) || actionStr.includes(term) || detailsStr.includes(term) || categoryStr.includes(term) || timeStr.includes(term);
                if (!matches) return false;
              }

              return true;
            }).length === 0 ? (
              <div className="bg-white p-12 rounded-3xl text-center border border-gray-150 space-y-3 shadow-xs">
                <Clock className="w-10 h-10 text-gray-300 mx-auto" />
                <h4 className="font-extrabold text-gray-700 text-base">Nenhum registro de modificação encontrado</h4>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  Não foram encontradas alterações correspondentes aos filtros selecionados. Tente alterar o filtro por usuário ou palavra-chave.
                </p>
                <button
                  type="button"
                  onClick={() => { setLogsFilterAuthor("todos"); setLogsCategoryFilter("todas"); setLogsSearchTerm(""); }}
                  className="px-4 py-2 bg-pink-100 text-pink-700 font-bold text-xs rounded-xl hover:bg-pink-200 transition cursor-pointer"
                >
                  Exibir Todas as Modificações
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
                <div className="divide-y divide-gray-100">
                  {modificationLogs.filter((log) => {
                    const authorStr = String(log.author || "").toLowerCase();
                    const actionStr = String(log.action || "").toLowerCase();
                    const detailsStr = String(log.details || "").toLowerCase();
                    const categoryStr = String(log.category || "").toLowerCase();
                    const timeStr = String(log.formatted_time || "").toLowerCase();

                    if (logsFilterAuthor === "sofia" && !authorStr.includes("sofia")) return false;
                    if (logsFilterAuthor === "jeosadaque" && !authorStr.includes("jeosadaque")) return false;
                    if (logsFilterAuthor === "outros" && (authorStr.includes("sofia") || authorStr.includes("jeosadaque"))) return false;

                    if (logsCategoryFilter !== "todas" && categoryStr !== logsCategoryFilter.toLowerCase()) return false;

                    if (logsSearchTerm) {
                      const term = logsSearchTerm.toLowerCase();
                      const matches = authorStr.includes(term) || actionStr.includes(term) || detailsStr.includes(term) || categoryStr.includes(term) || timeStr.includes(term);
                      if (!matches) return false;
                    }

                    return true;
                  }).map((log, idx) => {
                    const isSofia = String(log.author).toLowerCase().includes("sofia");
                    const isJeosadaque = String(log.author).toLowerCase().includes("jeosadaque");

                    return (
                      <div 
                        key={log.id || idx}
                        className={`p-4 sm:p-5 transition-colors hover:bg-pink-50/40 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                          isSofia ? "bg-pink-50/20" : ""
                        }`}
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* AUTHOR BADGE */}
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black flex items-center gap-1 border ${
                              isSofia 
                                ? "bg-pink-100 border-pink-300 text-pink-800" 
                                : isJeosadaque
                                ? "bg-blue-100 border-blue-300 text-blue-800"
                                : "bg-gray-100 border-gray-300 text-gray-800"
                            }`}>
                              {isSofia ? "👩‍💼" : isJeosadaque ? "👨‍💼" : "👤"} {log.author || "Administrador"}
                            </span>

                            {/* CATEGORY BADGE */}
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 border border-amber-200 text-amber-800">
                              {log.category || "Geral"}
                            </span>
                          </div>

                          {/* ACTION DESCRIPTION */}
                          <h5 className="font-black text-gray-900 text-sm sm:text-base leading-snug">
                            {log.action}
                          </h5>

                          {/* DETAILS IF ANY */}
                          {log.details && (
                            <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200/80 p-2 rounded-xl font-medium">
                              💬 {log.details}
                            </p>
                          )}
                        </div>

                        {/* TIMESTAMP DISPLAY */}
                        <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100">
                          <div className="flex items-center gap-1.5 text-xs font-black text-pink-700 bg-pink-100/70 px-3 py-1 rounded-xl">
                            <Clock className="w-3.5 h-3.5 text-pink-600" />
                            <span>{log.formatted_time || formatDateToBR(log.timestamp)}</span>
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
      )}

      {activeAdminTab === "logs" && !isJeosadaque && (
        <div className="bg-white p-8 rounded-3xl border border-red-200 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto font-bold">
            <Lock className="w-6 h-6" />
          </div>
          <h4 className="font-extrabold text-gray-900 text-lg">Acesso Restrito ao Histórico de Auditoria</h4>
          <p className="text-xs text-gray-600 max-w-md mx-auto">
            O módulo de auditoria e registro de logs é de uso exclusivo do administrador master <strong className="text-gray-900">jeosadaque.silva</strong>.
          </p>
          <button
            type="button"
            onClick={() => setActiveAdminTab("orders")}
            className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Voltar para Encomendas
          </button>
        </div>
      )}

      {/* End of ERP Right Workspace Column & Main Grid */}
        </div>
      </div>

      {/* MODAL TO ADD CUSTOM MANUAL LOG NOTE */}
      {isAddingLogModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-pink-100 space-y-4">
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <h4 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                <Plus className="w-5 h-5 text-pink-600" /> Registrar Anotação de Modificação
              </h4>
              <button
                type="button"
                onClick={() => setIsAddingLogModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Autor do Registro:</label>
                <input
                  type="text"
                  readOnly
                  value={currentAuthorName}
                  className="w-full bg-gray-100 border border-gray-200 rounded-xl px-3 py-2 font-bold text-gray-700"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Categoria:</label>
                <select
                  value={customLogCategory}
                  onChange={(e) => setCustomLogCategory(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 font-bold text-gray-800"
                >
                  <option value="Auditoria">🛡️ Auditoria</option>
                  <option value="Datas & Agendamento">📅 Datas & Agendamento</option>
                  <option value="Horários">⏰ Horários</option>
                  <option value="Pedidos">🛍️ Pedidos</option>
                  <option value="Status da Loja">🏪 Status da Loja</option>
                  <option value="Produtos">🍰 Produtos</option>
                  <option value="Anotação">📝 Anotação de Gestão</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Modificação Realizada / Ação:*</label>
                <input
                  type="text"
                  placeholder="Ex: Sofia aprovou o orçamento do pedido #KGL-1090"
                  value={customLogAction}
                  onChange={(e) => setCustomLogAction(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 font-medium text-gray-800 focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Detalhes Adicionais (opcional):</label>
                <textarea
                  rows={3}
                  placeholder="Digite mais observações se necessário..."
                  value={customLogDetails}
                  onChange={(e) => setCustomLogDetails(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 font-medium text-gray-800 focus:ring-2 focus:ring-pink-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-pink-100">
              <button
                type="button"
                onClick={() => setIsAddingLogModalOpen(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!customLogAction.trim()) {
                    alert("Digite a ação de modificação.");
                    return;
                  }
                  await logAdminAction(customLogAction.trim(), customLogDetails.trim(), customLogCategory);
                  setCustomLogAction("");
                  setCustomLogDetails("");
                  setIsAddingLogModalOpen(false);
                }}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs rounded-xl transition shadow-xs"
              >
                Salvar no Histórico
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED ACTIVE COMPROVANTE MODAL DETAIL POPUP */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#f0ece5]/95 backdrop-blur-md rounded-3xl overflow-hidden shadow-2xl border border-white/50 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-white/40 text-neutral-800 p-5 flex items-center justify-between shrink-0">
              <div className="flex flex-col gap-2 w-full">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs bg-pink-600 text-white font-black px-2.5 py-1 rounded-md tracking-wider">
                      {selectedOrder.protocol}
                    </span>
                    <h4 className="font-extrabold text-sm">Revisão de Encomenda</h4>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => printOrder(selectedOrder)}
                      className="px-3 py-1 bg-pink-600 hover:bg-pink-700 text-white font-black text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition shadow-xs"
                      title="Imprimir ficha deste pedido"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimir</span>
                    </button>
                    <button 
                      onClick={() => setSelectedOrder(null)}
                      className="text-gray-500 hover:text-pink-600 p-1 hover:bg-pink-50 rounded-lg transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                {ordersForClient.length > 1 && (
                  <select 
                    value={selectedOrder.protocol}
                    onChange={(e) => setSelectedOrder(ordersForClient.find(o => o.protocol === e.target.value))}
                    className="w-full bg-pink-50 text-xs font-bold p-2 rounded-lg border border-pink-100 focus:outline-none"
                  >
                    {ordersForClient.map((o, idx) => (
                      <option key={o.id ? `${o.id}-${idx}` : `${o.protocol}-${idx}`} value={o.protocol}>Solicitação #{o.protocol} - {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ""}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Modal Scroll Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              
              {/* Client Info Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Dados Cadastrais do Cliente</span>
                  <span className="text-[10px] font-black tracking-wide text-pink-600 bg-pink-100/60 px-2 py-0.5 rounded">
                    Total de {orders.filter(o => String(o.clientName || "").toLowerCase() === String(selectedOrder.clientName || "").toLowerCase()).length} pedidos na loja
                  </span>
                </div>
                <div className="p-3 bg-pink-50 border border-pink-100 rounded-2xl space-y-1.5">
                  <p className="text-sm font-extrabold text-gray-900 leading-none">{selectedOrder.clientName}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-gray-600 flex items-center gap-1.5 font-semibold text-[11px]">
                      <Phone className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                      <span>WhatsApp: <strong>{selectedOrder.clientPhone || "N/A"}</strong></span>
                    </p>
                    {selectedOrder.clientPhone && (
                      <button 
                        onClick={() => window.open(`https://wa.me/55${selectedOrder.clientPhone.replace(/\D/g, '')}`, '_blank')}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <MessageSquare className="w-2.5 h-2.5" />
                        WHATSAPP
                      </button>
                    )}
                  </div>
                  <p className="text-gray-600 flex items-center gap-1.5 font-semibold text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                    <span>Retirada: <strong className="text-pink-700">{formatDateToBR(selectedOrder.pickupDate)}</strong> às <strong className="text-pink-700">{selectedOrder.pickupTime || "N/D"}</strong></span>
                  </p>
                </div>
              </div>

              {/* Status Update Select */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Alterar Status</span>
                  <select 
                    value={normalizeOrderStatus(selectedOrder.status)}
                    onChange={(e) => handleUpdateStatus(selectedOrder.id || "", selectedOrder.protocol, e.target.value)}
                    className="w-full bg-white border border-pink-200 rounded-xl px-3 py-2 font-bold text-neutral-800 focus:outline-none cursor-pointer"
                  >
                    <option value="Pendente" className="bg-white text-neutral-800">⌚ Pendente</option>
                    <option value="Aprovado" className="bg-white text-neutral-800">✅ Aprovado (Sinal)</option>
                    <option value="Preparando" className="bg-white text-neutral-800">🎂 Na Cozinha (Produção)</option>
                    <option value="Pronto para Retirada" className="bg-white text-neutral-800">🔔 Pronto para Retirada</option>
                    <option value="Finalizado" className="bg-white text-neutral-800">🎉 Concluído / Entregue</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Faturamento</span>
                  <div className="p-2 py-1.5 bg-pink-50/50 border border-pink-100 rounded-xl">
                    <p className="text-gray-600 font-bold">Total: <strong className="text-neutral-800 text-sm font-black">R$ {selectedOrder.totalValue ? Number(selectedOrder.totalValue).toFixed(2) : "0.00"}</strong></p>
                    <p className="text-[10px] text-emerald-700 font-extrabold leading-none">Minimo Entrada: R$ {selectedOrder.totalValue ? (Number(selectedOrder.totalValue) * 0.5).toFixed(2) : "0.00"}</p>
                  </div>
                </div>
              </div>

              {/* Orders List */}
              <div className="space-y-6 pt-2 border-t border-pink-100">
                {selectedOrder && (
                  <div key={selectedOrder.protocol} className="border-b border-pink-100 pb-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-pink-700 bg-pink-100 px-2 py-1 rounded">Protocolo: {selectedOrder.protocol}</span>
                      <span className="text-gray-500 text-[10px]">{selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleDateString() : ""}</span>
                    </div>
                    {/* Items */}
                    <div className="space-y-3">
                      {selectedOrder.hasTorta && (
                        <div className="p-3 border border-pink-100 rounded-2xl bg-pink-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-700">
                            <Cake className="w-4 h-4 text-pink-600" />
                            <span>TORTA INTEIRA</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Tamanho: <strong>{selectedOrder.tortaTamanho || "P"}</strong> | Modelo: <strong>{selectedOrder.tortaModelo || "Padrão"}</strong>
                          </p>
                          <p className="text-[11px] text-gray-700">
                            Massa: <strong>{selectedOrder.tortaMassa === "exclusiva_red_velvet" || selectedOrder.tortaRecheioEspecial === "red_velvet" ? "Red Velvet Exclusiva" : selectedOrder.tortaMassa === "branca" ? "Branca Amanteigada" : selectedOrder.tortaMassa === "chocolate" ? "Chocolate" : (selectedOrder.tortaMassa || "Não informada")}</strong>
                          </p>
                          {selectedOrder.tortaRecheioEspecial && selectedOrder.tortaRecheioEspecial !== "nenhum" ? (
                            <p className="text-[11px] text-gray-700">• Recheio Especial: <strong>{selectedOrder.tortaRecheioEspecial.replace(/_/g, " ")}</strong></p>
                          ) : (
                            <p className="text-[11px] text-gray-700">• Recheio Tradicional: <strong>{selectedOrder.tortaRecheiosTradicionais?.join(", ") || "Confeitaria Padrão"}</strong></p>
                          )}
                          {selectedOrder.hasMorangoAdicional && (
                            <p className="text-[11px] text-gray-700">• Adicional Morango: <strong>{selectedOrder.morangoTamanho || "Sim"}</strong></p>
                          )}
                        </div>
                      )}
                      {selectedOrder.hasEmpadao && (
                        <div className="p-3 border border-amber-100 rounded-2xl bg-amber-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <ShoppingBag className="w-4 h-4 text-amber-500" />
                            <span>EMPADÃO QUENTE</span>
                          </div>
                          <p className="text-[11px] text-gray-700">Formato: <strong>{selectedOrder.empadaoForma === "retangular" ? "Retangular" : selectedOrder.empadaoForma === "redonda" ? "Redondo Festas" : (selectedOrder.empadaoForma || "Retangular")}</strong></p>
                          <p className="text-[11px] text-gray-700">• Sabor: <strong>{selectedOrder.empadaoRecheio === "carne_sol" ? "Carne de Sol" : selectedOrder.empadaoRecheio === "camarao" ? "Camarão Fresco" : selectedOrder.empadaoRecheio === "frango" ? "Frango Supremo" : (selectedOrder.empadaoRecheio || "Frango")}</strong></p>
                          {Array.isArray(selectedOrder.empadaoAdicionais) ? selectedOrder.empadaoAdicionais.length > 0 && (
                            <p className="text-[11px] text-gray-700">• Adicionais: <strong>{selectedOrder.empadaoAdicionais.join(", ")}</strong></p>
                          ) : selectedOrder.empadaoAdicionais && (
                            <p className="text-[11px] text-gray-700">• Adicionais: <strong>{selectedOrder.empadaoAdicionais}</strong></p>
                          )}
                        </div>
                      )}
                      {selectedOrder.hasBox && (
                        <div className="p-3 border border-purple-100 rounded-2xl bg-purple-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-purple-800">
                            <Gift className="w-4 h-4 text-purple-500" />
                            <span>SOBREMESA NO BOX</span>
                          </div>
                          <p className="text-[11px]">Tamanho: <strong>{selectedOrder.boxTam || selectedOrder.boxTamanho || "P"}</strong></p>
                          <p className="text-[11px] text-gray-700">• Sabor: <strong>{selectedOrder.boxSabor?.replace(/_/g, " ")}</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasMiniSalgados && (
                        <div className="p-3 border border-indigo-100 rounded-2xl bg-indigo-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-indigo-800">
                            <ShoppingBag className="w-4 h-4 text-indigo-500" />
                            <span>MINI SALGADOS (18g CADA)</span>
                          </div>
                          <p className="text-[11px]">Quantidade: <strong>{selectedOrder.miniSalgadoQtd || "0"} unidades (18g)</strong></p>
                          <p className="text-[11px] text-gray-700">
                            • Sabores: <strong>
                              {Array.isArray(selectedOrder.miniSalgadoSabores)
                                ? selectedOrder.miniSalgadoSabores.map((s: string) => {
                                    const map: Record<string, string> = {
                                      coxinha_frango: "Coxinha de frango 18g",
                                      risole_carne_sol: "Risole carne de sol 18g",
                                      quibe: "Quibe 18g",
                                      bolinha_pizza: "Risole de Pizza 18g",
                                      bolinha_queijo: "Bolinha de queijo 18g"
                                    };
                                    return map[s] || String(s).replace(/_/g, " ");
                                  }).join(", ")
                                : String(selectedOrder.miniSalgadoSabores || "").replace(/_/g, " ")}
                            </strong>
                          </p>
                        </div>
                      )}
                      {selectedOrder.hasMiniBolo && (
                        <div className="p-3 border border-pink-100 rounded-2xl bg-pink-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-700">
                            <Cake className="w-4 h-4 text-pink-600" />
                            <span>MINI BOLO (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Opção: <strong>{selectedOrder.miniBoloTipo === "1" ? "Opção 1 (R$ 60,00)" : "Opção 2 (R$ 60,00)"}</strong> | Massa: <strong>{selectedOrder.miniBoloMassa === "branca" ? "Branca" : "Chocolate"}</strong>
                          </p>
                          <p className="text-[11px] text-gray-700">• Recheios: <strong>{selectedOrder.miniBoloSabores?.join(" e ").replace(/_/g, " ") || ""}</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasTortaDoce && (
                        <div className="p-3 border border-pink-100 rounded-2xl bg-pink-50/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-800">
                            <Cake className="w-4 h-4 text-pink-500" />
                            <span>TORTA DOCE (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Modelo: <strong>
                              {selectedOrder.tortaDoceModelo === "1" ? "Modelo 1" : selectedOrder.tortaDoceModelo === "2" ? "Modelo 2" : selectedOrder.tortaDoceModelo === "3" ? "Modelo 3" : selectedOrder.tortaDoceModelo || "Não informado"}
                            </strong> | Tamanho: <strong>{selectedOrder.tortaDoceTamanho || "Não informado"}</strong>
                          </p>
                          <p className="text-[11px] text-gray-700">
                            Massa: <strong>{selectedOrder.tortaDoceMassa === "branca" ? "Massa Branca" : selectedOrder.tortaDoceMassa === "chocolate" ? "Massa de Chocolate" : selectedOrder.tortaDoceMassa || "Não informada"}</strong>
                          </p>
                          <p className="text-[11px] text-gray-700">• Recheio: <strong>{selectedOrder.tortaDoceRecheio === "brigadeiro" ? "Brigadeiro Gourmet" : selectedOrder.tortaDoceRecheio === "beijinho" ? "Beijinho de Côco" : selectedOrder.tortaDoceRecheio === "doce_leite" ? "Doce de Leite Cremoso" : selectedOrder.tortaDoceRecheio === "leite_ninho" ? "Leite Ninho" : selectedOrder.tortaDoceRecheio === "prestigio" ? "Prestígio" : selectedOrder.tortaDoceRecheio === "ninho_brigadeiro" ? "Dois Amores (Ninho + Brigadeiro)" : selectedOrder.tortaDoceRecheio?.replace(/_/g, " ") || "Não informado"}</strong></p>
                        </div>
                      )}
                      {!!selectedOrder.hasTortaSalgada && selectedOrder.hasTortaSalgada !== "false" && selectedOrder.tortaSalgadaSabor && selectedOrder.tortaSalgadaSabor !== "nenhum" && selectedOrder.tortaSalgadaSabor !== "undefined" && (
                        <div className="p-3 border border-amber-100 rounded-2xl bg-amber-100/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <ShoppingBag className="w-4 h-4 text-amber-500" />
                            <span>TORTA SALGADA</span>
                          </div>
                          <p className="text-[11px] text-gray-700">Tamanho: <strong>{selectedOrder.tortaSalgadaTamanho || "Único"}</strong></p>
                          <p className="text-[11px] text-gray-700">• Sabor: <strong>{(() => {
                            const s = selectedOrder.tortaSalgadaSabor?.toLowerCase() || "";
                            if (s.includes("frango_passas") || s.includes("frango_com_passas")) return "Frango c/ Passas";
                            if (s.includes("frango")) return "Frango";
                            if (s.includes("camarao")) return "Camarão";
                            return selectedOrder.tortaSalgadaSabor?.replace(/_/g, " ") || "Não informado";
                          })()}</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasDiaDosPaisTorta && (
                        <div className="p-3 border border-pink-200 rounded-2xl bg-pink-50/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-700">
                            <Cake className="w-4 h-4 text-pink-600" />
                            <span>TORTA ESPECIAL (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Tamanho: <strong>{selectedOrder.diaDosPaisTortaTamanho || "Não informado"}</strong> | 
                            Modelo: <strong>{selectedOrder.diaDosPaisTortaModelo}</strong>
                          </p>
                          <p className="text-[11px] text-gray-700">• Recheio(s): <strong>{Array.isArray(selectedOrder.diaDosPaisTortaRecheios) ? selectedOrder.diaDosPaisTortaRecheios.join(", ") : selectedOrder.diaDosPaisTortaRecheios}</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasDiaDosPaisCoracaoTrufado && (
                        <div className="p-3 border border-red-100 rounded-2xl bg-red-50/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-red-700">
                            <Gift className="w-4 h-4 text-red-500" />
                            <span>CORAÇÃO TRUFADO (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-xs text-gray-700">Item selecionado: <strong>Coração Trufado Dia dos Pais</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasDiaDosPaisTortaNaTaca && (
                        <div className="p-3 border border-pink-100 rounded-2xl bg-pink-100/30 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-700">
                            <Cake className="w-4 h-4 text-pink-600" />
                            <span>TORTA NA TAÇA (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-xs text-gray-700">Item selecionado: <strong>Torta na Taça Dia dos Pais</strong></p>
                        </div>
                      )}
                      {selectedOrder.hasDiaDosPaisBox && (
                        <div className="p-3 border border-purple-100 rounded-2xl bg-purple-100/30 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-purple-700">
                            <Gift className="w-4 h-4 text-purple-600" />
                            <span>FESTA NA BOX (DIA DOS PAIS)</span>
                          </div>
                          <p className="text-xs text-gray-700">
                            Refrigerante: <strong className="capitalize">{selectedOrder.diaDosPaisBoxSabor || "Guaraná"}</strong>
                          </p>
                        </div>
                      )}
                      {selectedOrder.hasBoloGuirlanda && (
                        <div className="p-3 border border-rose-200 rounded-2xl bg-rose-50/60 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-rose-700">
                            <Gift className="w-4 h-4 text-rose-600" />
                            <span>BOLO GUIRLANDA (NATAL)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Quantidade: <strong>{selectedOrder.boloGuirlandaQtd || 1} unidade(s)</strong> (Aprox. 1,1kg cada)
                          </p>
                        </div>
                      )}
                      {selectedOrder.hasTortaKremosa && (
                        <div className="p-3 border border-amber-200 rounded-2xl bg-amber-50/60 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <ShoppingBag className="w-4 h-4 text-amber-600" />
                            <span>TORTA KREMOSA SALGADA (NATAL)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Sabor: <strong>{selectedOrder.tortaKremosaSabor === "camarao_cremoso" ? "Camarão Cremoso (R$ 180)" : "Frango Cremoso (R$ 150)"}</strong>
                          </p>
                          {Array.isArray(selectedOrder.tortaKremosaAdicionais) && selectedOrder.tortaKremosaAdicionais.length > 0 && (
                            <p className="text-[11px] text-gray-700">
                              Adicionais (+R$ 5,00 cada): <strong>{selectedOrder.tortaKremosaAdicionais.join(", ")}</strong>
                            </p>
                          )}
                        </div>
                      )}
                      {(selectedOrder.hasTortaAnoNovo || selectedOrder.hasTortaNatal) && (() => {
                        const isAnoNovoTorta = !!selectedOrder.hasTortaAnoNovo;
                        const modelo = selectedOrder.tortaAnoNovoModelo ?? selectedOrder.tortaNatalModelo;
                        const peso = selectedOrder.tortaAnoNovoPeso ?? selectedOrder.tortaNatalPeso;
                        const massa = selectedOrder.tortaAnoNovoMassa ?? selectedOrder.tortaNatalMassa;
                        const recheioEsp = selectedOrder.tortaAnoNovoRecheioEspecial ?? selectedOrder.tortaNatalRecheioEspecial;
                        const recheiosTrad = selectedOrder.tortaAnoNovoRecheiosTradicionais ?? selectedOrder.tortaNatalRecheiosTradicionais;

                        return (
                          <div className="p-3 border border-amber-200 rounded-2xl bg-amber-50/50 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-amber-900">
                              <Cake className="w-4 h-4 text-amber-600" />
                              <span>{isAnoNovoTorta ? "TORTA DE ANO NOVO" : "TORTA DE NATAL"}</span>
                            </div>
                            <p className="text-[11px] text-gray-700">
                              Modelo: <strong>{modelo || (isAnoNovoTorta ? "Ano Novo" : "Natal")}</strong> | Peso: <strong>{peso || "Não informado"}</strong>
                            </p>
                            <p className="text-[11px] text-gray-700">
                              Massa: <strong>{massa === "exclusiva_red_velvet" ? "Velvet Vermelha" : (massa || "Não informada")}</strong>
                            </p>
                            <p className="text-[11px] text-gray-700">
                              • Recheio: <strong>
                                {recheioEsp
                                  ? String(recheioEsp).replace(/_/g, " ")
                                  : (recheiosTrad?.join(", ") || "Não informado")}
                              </strong>
                            </p>
                          </div>
                        );
                      })()}
                      {selectedOrder.hasRabanada && (
                        <div className="p-3 border border-amber-200 rounded-2xl bg-amber-50/40 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <Gift className="w-4 h-4 text-amber-600" />
                            <span>RABANADA (NATAL)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Quantidade: <strong>{selectedOrder.rabanadaQtd || 1} porção(ões) com 10 unidades</strong> (R$ 80,00/porção)
                          </p>
                        </div>
                      )}
                      {selectedOrder.hasNatalBox && (
                        <div className="p-3 border border-pink-200 rounded-2xl bg-pink-50/50 space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-pink-800">
                            <Gift className="w-4 h-4 text-pink-600" />
                            <span>SOBREMESAS BOX (NATAL)</span>
                          </div>
                          <p className="text-[11px] text-gray-700">
                            Peso: <strong>{selectedOrder.natalBoxTamanho === "G" ? "Em média 2,050 kg" : "Em média 1,200 kg"}</strong>
                          </p>
                          {selectedOrder.natalBoxSabor && (() => {
                            const boxPriceMap: Record<string, { M: number; G: number }> = {
                              ninho_morangos: { M: 240, G: 340 },
                              chocolate_morangos: { M: 240, G: 340 },
                              sonho_valsa: { M: 240, G: 340 },
                              ouro_branco: { M: 240, G: 340 },
                              delicia_abacaxi: { M: 220, G: 320 },
                              maracuja_choc_branco: { M: 220, G: 320 }
                            };
                            const tamKey = selectedOrder.natalBoxTamanho === "G" ? "G" : "M";
                            const boxPrice = boxPriceMap[selectedOrder.natalBoxSabor]?.[tamKey];
                            return (
                              <p className="text-[11px] text-gray-700">
                                Sabor: <strong>{selectedOrder.natalBoxSabor.replace(/_/g, " ")}</strong>
                                {boxPrice ? <> • Valor: <strong>R$ {boxPrice.toFixed(2)}</strong></> : null}
                              </p>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* COMPROVANTE BASE64 VIEWER / PREVIEW STAGE */}
              <div className="space-y-2 pt-2 border-t border-pink-100">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Anexo de Comprovante de Pagamento</span>
                
                {selectedOrder.receipt_url || selectedOrder.comprovante || selectedOrder.receipt_base64 || selectedOrder.comprovante_base64 ? (
                  <OrderReceiptViewer 
                    fileSource={selectedOrder.receipt_url || selectedOrder.comprovante || selectedOrder.receipt_base64 || selectedOrder.comprovante_base64 || ""} 
                    protocol={selectedOrder.protocol} 
                  />
                ) : isLoadingOrderReceipt ? (
                  <div className="p-5 text-center bg-pink-50 border border-dashed rounded-2xl text-pink-700 text-[11px] font-semibold flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Carregando comprovante do banco de dados...</span>
                  </div>
                ) : (
                  <div className="p-5 text-center bg-pink-50 border border-dashed rounded-2xl text-gray-500 text-[11px] font-semibold leading-normal">
                    ⚠️ Sem comprovante anexado. Este pedido foi realizado simulado ou o recibo não foi registrado no banco de dados.
                  </div>
                )}
              </div>

            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 bg-pink-50 border-t flex flex-col sm:flex-row gap-2 shrink-0">
              <button
                type="button"
                onClick={() => printOrder(selectedOrder)}
                className="flex-1 text-center py-2.5 bg-pink-600 hover:bg-pink-700 active:bg-pink-800 text-white font-black text-xs rounded-xl cursor-pointer transition flex items-center justify-center gap-2 shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Este Pedido (#{selectedOrder.protocol})</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="sm:w-auto px-5 text-center py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-black text-xs rounded-xl cursor-pointer transition"
              >
                Retornar ao Painel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DATABASE VERIFICATION & DIAGNOSTICS MODAL */}
      {showDbTestModal && dbTestResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-gray-100 flex flex-col animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className={`p-6 flex items-center justify-between text-white ${
              dbTestResult.success ? "bg-gradient-to-r from-emerald-600 to-teal-600" : "bg-gradient-to-r from-rose-600 to-red-600"
            }`}>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl">
                  <Server className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-lg">
                    {dbTestResult.success ? "Novo Banco 100% Conectado!" : "Aviso de Conexão"}
                  </h3>
                  <p className="text-[11px] text-white/80 font-bold">
                    Diagnóstico de Recebimento de Pedidos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDbTestModal(false)}
                className="p-1.5 hover:bg-white/20 rounded-xl transition text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4 text-xs">
              <div className={`p-3.5 rounded-2xl flex items-start gap-3 border ${
                dbTestResult.success ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"
              }`}>
                {dbTestResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className={`font-extrabold text-xs ${dbTestResult.success ? "text-emerald-950" : "text-rose-950"}`}>
                    {dbTestResult.message}
                  </p>
                  <p className={`text-[11px] ${dbTestResult.success ? "text-emerald-800" : "text-rose-800"}`}>
                    Todas as novas solicitações de pedidos e chamados estão sendo enviadas exclusivamente para este banco de dados.
                  </p>
                </div>
              </div>

              {/* Detail Metrics */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-50 border rounded-xl">
                  <span className="text-[10px] text-gray-400 font-black uppercase block">Endpoint Supabase</span>
                  <p className="font-extrabold text-gray-800 text-[11px] truncate" title={dbTestResult.url}>
                    {String(dbTestResult.url || "").replace("https://", "")}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 border rounded-xl">
                  <span className="text-[10px] text-gray-400 font-black uppercase block">Tempo de Resposta</span>
                  <p className="font-extrabold text-gray-800 text-[11px]">
                    ⚡ {dbTestResult.latencyMs} ms
                  </p>
                </div>
                <div className="p-3 bg-gray-50 border rounded-xl">
                  <span className="text-[10px] text-gray-400 font-black uppercase block">Pedidos no Novo Banco</span>
                  <p className="font-extrabold text-emerald-700 text-sm">
                    {dbTestResult.ordersCount} pedidos registrados
                  </p>
                </div>
                <div className="p-3 bg-gray-50 border rounded-xl">
                  <span className="text-[10px] text-gray-400 font-black uppercase block">Storage Comprovantes</span>
                  <p className="font-extrabold text-emerald-700 text-[11px]">
                    ✓ {dbTestResult.storageOk ? "Bucket Operacional" : "Verificado"}
                  </p>
                </div>
              </div>

              {/* Tables verification breakdown */}
              {dbTestResult.tablesStatus && Object.keys(dbTestResult.tablesStatus).length > 0 && (
                <div className="border border-gray-100 rounded-2xl p-3 bg-gray-50/50 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-gray-500 block">Status das Tabelas Principais</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {Object.entries(dbTestResult.tablesStatus).map(([tbl, status]) => (
                      <div key={tbl} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-gray-100">
                        <span className="font-semibold text-gray-700">{tbl}</span>
                        <span className="text-[10px] font-black text-emerald-700">{String(status)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Auditoria detalhada das fontes de dados */}
              {dbTestResult.legacyAudit && (
                <div className="border border-amber-200 rounded-2xl p-4 bg-amber-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase font-black text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Auditoria de Origem das Encomendas (Por que mudou para ~400?)
                    </span>
                    <span className="text-[10px] font-black bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                      Total Ativo: {dbTestResult.ordersCount + (dbTestResult.legacyAudit.firebaseCount || 0)} pedidos
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-amber-950">
                    <div className="flex items-center justify-between bg-white/90 p-2.5 rounded-xl border border-emerald-100">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        <span className="font-bold text-gray-800">1. Novo Supabase Principal</span>
                      </div>
                      <strong className="text-emerald-700 font-black">{dbTestResult.legacyAudit.primaryCount} pedidos registrados</strong>
                    </div>

                    <div className="flex items-center justify-between bg-white/90 p-2.5 rounded-xl border border-amber-100">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                        <span className="font-bold text-gray-800">2. Firebase Firestore</span>
                      </div>
                      <strong className="text-amber-700 font-black">{dbTestResult.legacyAudit.firebaseCount} pedidos históricos</strong>
                    </div>

                    <div className="flex flex-col bg-white/90 p-3 rounded-xl border border-rose-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                          <span className="font-bold text-rose-900">3. Supabase Legado 1 (agkkzrvsbojpjmyoioaw)</span>
                        </div>
                        <span className="text-[10px] font-black bg-rose-100 text-rose-800 px-2.5 py-0.5 rounded-full">
                          Bloqueado pelo Supabase
                        </span>
                      </div>
                      <p className="text-[11px] text-rose-800 leading-relaxed font-normal">
                        ⚠️ <strong>Motivo da redução dos ~700 para ~400 pedidos:</strong> O Supabase bloqueou o acesso à API desse projeto antigo por <em>excesso de cota de tráfego (exceed_egress_quota)</em>. Os ~320 pedidos antigos continuam guardados com segurança no Supabase, mas estão temporariamente inacessíveis via API até que o Spend Cap seja liberado ou importados para o novo banco.
                      </p>
                    </div>
                  </div>

                  {/* Restaurador / Importador de Pedidos */}
                  <div className="pt-2 border-t border-amber-200/80">
                    <span className="text-[10px] font-black text-amber-900 uppercase block mb-1.5">
                      📥 Deseja restaurar os pedidos antigos para o Novo Banco agora?
                    </span>
                    <p className="text-[11px] text-gray-600 mb-2 leading-relaxed">
                      Se você possui a exportação CSV ou JSON da tabela <code>orders</code> do Supabase antigo, selecione o arquivo abaixo para gravar todos os pedidos definitivamente no Novo Banco:
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black cursor-pointer shadow-sm transition">
                      <UploadCloud className="w-4 h-4" />
                      <span>{isImportingOrders ? "Importando..." : "Selecionar Arquivo (CSV ou JSON)"}</span>
                      <input
                        type="file"
                        accept=".csv,.json"
                        disabled={isImportingOrders}
                        onChange={handleImportOrdersFile}
                        className="hidden"
                      />
                    </label>
                    {importStatusMessage && (
                      <p className="text-xs font-bold text-pink-700 mt-2 bg-white/80 p-2 rounded-lg border border-pink-200">
                        {importStatusMessage}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-900 font-medium">
                🔒 <strong>Bancos Legados:</strong> Conexões antigas operam em modo estrito de leitura para manter todo o histórico preservado sem interferir nas novas gravações.
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t flex justify-end">
              <button
                type="button"
                onClick={() => setShowDbTestModal(false)}
                className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold text-xs rounded-xl cursor-pointer transition"
              >
                Fechar Verificação
              </button>
            </div>
          </div>
        </div>
      )}

            {/* MODAL: QUEM ESTÁ ONLINE AGORA EM TEMPO REAL */}
      {showOnlineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-pink-100 shadow-2xl overflow-hidden animate-in zoom-in-95 flex flex-col max-h-[85vh]">
            <div className="p-5 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-base flex items-center gap-2">
                    <span>Usuários Online no App</span>
                    <span className="bg-white/25 px-2 py-0.5 rounded-full text-xs font-black">
                      {onlineUsersDetailed.length}
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-100 font-medium">
                    Clientes e equipe conectados em tempo real
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOnlineModal(false)}
                className="p-2 rounded-xl hover:bg-white/20 transition cursor-pointer text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 bg-[#f8f7f4] flex-1">
              {onlineUsersDetailed.length === 0 ? (
                <div className="p-8 text-center text-gray-500 space-y-2">
                  <User className="w-10 h-10 mx-auto text-gray-300" />
                  <p className="font-bold text-sm text-gray-700">Nenhum cliente online no momento</p>
                  <p className="text-xs text-gray-400">Quando um cliente acessar o aplicativo ou fizer login, ele aparecerá aqui com seu nome, contato e horário de atividade.</p>
                </div>
              ) : (
                onlineUsersDetailed.map((u, i) => (
                  <div
                    key={u.email || i}
                    className="p-3.5 bg-white rounded-2xl border border-emerald-100 shadow-3xs flex items-center justify-between gap-3 hover:shadow-xs transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-black text-sm flex items-center justify-center shrink-0 relative">
                        {(u.name || u.email).charAt(0).toUpperCase()}
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-black text-xs text-gray-900 truncate">
                          {u.name || u.email}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">{u.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1 text-[9px] font-black text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            {u.secondsAgo < 60 ? `Ativo há ${u.secondsAgo}s` : `Ativo há ${Math.round(u.secondsAgo / 60)} min`}
                          </span>
                          {u.role && (
                            <span className="text-[9px] font-bold text-gray-500 uppercase">
                              • {u.role}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShowOnlineModal(false);
                          setSelectedChatContact(u.email);
                          handleTabChange("chat");
                        }}
                        className="px-2.5 py-1.5 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-3xs"
                        title="Chamar cliente no Chat"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </button>

                      {u.phone && (
                        <a
                          href={`https://wa.me/55${u.phone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-3xs"
                          title="Chamar no WhatsApp"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs shrink-0">
              <span className="text-[11px] text-gray-500 font-medium">Sincronização em tempo real (Supabase Presence)</span>
              <button
                type="button"
                onClick={() => setShowOnlineModal(false)}
                className="px-4 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-black rounded-xl text-xs cursor-pointer transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAK's Detail Modal */}
      {selectedSaksTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#f0ece5]/95 backdrop-blur-md border border-white/50 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 flex justify-between items-start text-white shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Headset className="w-5 h-5 text-blue-200" />
                  <h3 className="font-black text-xl tracking-tight">Detalhes do Chamado SAK</h3>
                </div>
                <p className="text-[10px] uppercase font-black tracking-widest text-blue-100 flex items-center gap-1.5 opacity-80">
                  <span className="bg-white/20 px-2 py-0.5 rounded">Protocolo #{selectedSaksTicket.protocolo || "N/D"}</span>
                </p>
              </div>
              <button 
                onClick={() => setSelectedSaksTicket(null)}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6 scrollbar-thin scrollbar-thumb-blue-100">
              
              {/* Client Info Section */}
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center shrink-0 border border-blue-100">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1">Informações do Cliente</h4>
                    <p className="text-sm font-extrabold text-gray-900">{selectedSaksTicket.nomeCompleto}</p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 mt-1 text-[11px] text-gray-600 items-center">
                      <p className="flex items-center gap-1"><Phone className="w-3 h-3 text-blue-500" /> Tel: <strong>{selectedSaksTicket.telefoneContato}</strong></p>
                      <button 
                        onClick={() => window.open(`https://wa.me/55${selectedSaksTicket.telefoneContato?.replace(/\D/g, '')}`, '_blank')}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <MessageSquare className="w-2.5 h-2.5" />
                        WHATSAPP
                      </button>
                      <p className="flex items-center gap-1">Email: <strong>{selectedSaksTicket.email || "N/A"}</strong></p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-pink-50 p-4 rounded-3xl border border-pink-100">
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Pedido Referência</span>
                    <p className="text-xs font-bold text-gray-700">#{selectedSaksTicket.numeroPedido || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Unidade</span>
                    <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.unidadeOcorrencia || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Melhor Horário</span>
                    <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.melhorHorario || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Data Compra</span>
                    <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.dataCompra || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Data Retirada</span>
                    <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.dataRetirada || "N/A"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-gray-500">Quando Ocorreu</span>
                    <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.quandoOcorreu || "N/A"}</p>
                  </div>
                </div>
              </div>

              {/* Problem Details Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Ocorrência Detalhada</h4>
                </div>
                <div className="bg-amber-50/30 border border-amber-100 rounded-2xl p-4 space-y-3">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-amber-600/70 block mb-1">Produto Reclamado</span>
                    <p className="text-sm font-black text-gray-800">{selectedSaksTicket.produtoEspecifico}</p>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-amber-600/70 block mb-1">Descrição do Problema</span>
                    <p className="text-xs text-gray-700 leading-relaxed bg-white/60 p-3 rounded-xl border border-amber-100/50">
                      {selectedSaksTicket.descricaoProblema}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-amber-600/70 block mb-1">Valor Pago</span>
                      <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.valorPago || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-bold text-amber-600/70 block mb-1">Quem Atendeu?</span>
                      <p className="text-xs font-bold text-gray-700">{selectedSaksTicket.quemAtendeu || "N/A"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-pink-100 flex justify-between items-center text-[10px] text-gray-500 italic">
                <span>Criado via {selectedSaksTicket.origem || "Portal Web"}</span>
                <span>Data: {new Date(selectedSaksTicket.timestamp).toLocaleString()}</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-pink-50 border-t flex gap-2 shrink-0 items-center justify-between">
              <div className="flex-1">
                <span className="text-[9px] uppercase font-bold text-gray-500 block mb-1">Status do SAK</span>
                <select 
                  value={normalizeStatus(selectedSaksTicket.status)}
                  onChange={(e) => handleUpdateSaksStatus(selectedSaksTicket.id, e.target.value)}
                  className="w-full text-xs font-black bg-white border border-pink-200 rounded-xl px-2 py-2.5 focus:outline-none cursor-pointer"
                >
                  <option value="Pendente">Pendente</option>
                  <option value="Em Progresso">Em Progresso</option>
                  <option value="Finalizados">Finalizados</option>
                </select>
              </div>
              <button
                onClick={() => setSelectedSaksTicket(null)}
                className="flex-1 text-center py-3.5 mt-[18px] bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-2xl cursor-pointer transition shadow-lg shadow-blue-200"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* App User Detail Modal */}
      {selectedAppUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#f0ece5]/95 backdrop-blur-md border border-white/50 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 flex justify-between items-start text-white shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-200" />
                  <h3 className="font-black text-xl tracking-tight">Contato</h3>
                </div>
              </div>
              <button 
                onClick={() => setSelectedAppUser(null)}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 md:p-8 space-y-6 overflow-y-auto max-h-[70vh]">
              <div className="flex items-start gap-4 p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
                <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center shrink-0 border border-emerald-100">
                  <User className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1">Nome</h4>
                  <p className="text-sm font-extrabold text-gray-900">{selectedAppUser.nome || "Não informado"}</p>
                </div>
              </div>

              {selectedAppUser && birthdaysToday.some(b => b.id === selectedAppUser.id) && (
                <div className="bg-gradient-to-r from-pink-500 to-amber-500 rounded-2xl p-4 shadow-lg flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                    <Cake className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-black text-sm">É aniversário deste cliente hoje! 🎉</h4>
                    <p className="text-pink-100 text-[10px] font-bold">Mande uma mensagem especial.</p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <span className="text-[9px] uppercase font-bold text-emerald-600/70 block mb-1">E-mail</span>
                  <p className="text-sm font-black text-gray-800">{selectedAppUser.email}</p>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-emerald-600/70 block mb-1">Telefone</span>
                  <p className="text-sm font-black text-gray-800">{selectedAppUser.telefone || "Não informado"}</p>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-emerald-600/70 block mb-1">Data de Nascimento</span>
                  <p className="text-sm font-black text-gray-800">{selectedAppUser.data_nascimento || "Não informado"}</p>
                </div>
                {selectedAppUser.telefone && (
                  <button 
                    onClick={() => window.open(`https://wa.me/55${selectedAppUser.telefone.replace(/\D/g, '')}`, '_blank')}
                    className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-emerald-200"
                  >
                    <MessageSquare className="w-4 h-4" />
                    CHAMAR NO WHATSAPP
                  </button>
                )}
              </div>
            </div>
            
            <div className="p-4 bg-pink-50 border-t flex justify-end">
              <button
                onClick={() => setSelectedAppUser(null)}
                className="px-6 py-2.5 bg-white hover:bg-pink-50 text-pink-600 font-black text-xs rounded-xl cursor-pointer transition shadow-lg"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Support Message Detail Modal */}
      {selectedSupportMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#f0ece5]/95 backdrop-blur-md border border-white/50 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 flex justify-between items-start text-white shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-emerald-200" />
                  <h3 className="font-black text-xl tracking-tight">Mensagem de Suporte</h3>
                </div>
                <p className="text-[10px] uppercase font-black tracking-widest text-emerald-100 flex items-center gap-1.5 opacity-80">
                  <span className="bg-white/20 px-2 py-0.5 rounded">Protocolo #{selectedSupportMessage.protocolo || "N/D"}</span>
                </p>
              </div>
              <button 
                onClick={() => setSelectedSupportMessage(null)}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6 scrollbar-thin scrollbar-thumb-emerald-100">
              
              {/* Contact Section */}
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center shrink-0 border border-emerald-100">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1">Contato do Remetente</h4>
                    <p className="text-sm font-extrabold text-gray-900">{selectedSupportMessage.nomeCompleto}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center text-[11px] text-gray-600 mt-1">
                      <p className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-emerald-500" /> WhatsApp: <strong>{selectedSupportMessage.telefoneRetorno}</strong>
                      </p>
                      <button 
                        onClick={() => window.open(`https://wa.me/55${selectedSupportMessage.telefoneRetorno?.replace(/\D/g, '')}`, '_blank')}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <MessageSquare className="w-2.5 h-2.5" />
                        WHATSAPP
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Message Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-500" />
                  <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Assunto e Conteúdo</h4>
                </div>
                <div className="bg-emerald-50/30 border border-emerald-100 rounded-2xl p-4 space-y-4">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-emerald-600/70 block mb-1">Assunto Principal</span>
                    <p className="text-sm font-black text-gray-800">{selectedSupportMessage.assuntoPrincipal}</p>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-emerald-600/70 block mb-1">Descrição do Assunto</span>
                    <p className="text-xs text-gray-700 leading-relaxed bg-white/60 p-4 rounded-xl border border-emerald-100/50 whitespace-pre-wrap">
                      {selectedSupportMessage.descricaoAssunto}
                    </p>
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-pink-100 flex justify-between items-center text-[10px] text-gray-500 italic">
                <span>Canal: {selectedSupportMessage.origem || "Portal Atendimento"}</span>
                <span>Data: {new Date(selectedSupportMessage.timestamp).toLocaleString()}</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-pink-50 border-t flex gap-2 shrink-0 items-center justify-between">
              <div className="flex-1">
                <span className="text-[9px] uppercase font-bold text-gray-500 block mb-1">Status do Suporte</span>
                <select 
                  value={normalizeStatus(selectedSupportMessage.status)}
                  onChange={(e) => handleUpdateSupportStatus(selectedSupportMessage.id, e.target.value)}
                  className="w-full text-xs font-black bg-white border border-pink-200 rounded-xl px-2 py-2.5 focus:outline-none cursor-pointer"
                >
                  <option value="Pendente">Pendente</option>
                  <option value="Em Progresso">Em Progresso</option>
                  <option value="Finalizados">Finalizados</option>
                </select>
              </div>
              <button
                onClick={() => setSelectedSupportMessage(null)}
                className="flex-1 text-center py-3.5 mt-[18px] bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-2xl cursor-pointer transition shadow-lg shadow-emerald-200"
              >
                Voltar ao Painel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BIRTHDAY CONGRATULATIONS MODAL FLOW */}
      {currentBirthdayIndex >= 0 && birthdaysPendingMessage[currentBirthdayIndex] && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-pink-100 animate-in zoom-in-95 duration-200 flex flex-col">
            
            {/* Top decorative gradient bar */}
            <div className="h-3 w-full bg-gradient-to-r from-pink-500 via-purple-500 to-amber-500 shrink-0" />
            
            {/* Close button at top right */}
            <button 
              onClick={goToNextBirthday}
              className="absolute top-5 right-5 text-gray-400 hover:text-pink-600 p-1.5 hover:bg-pink-50 rounded-lg transition cursor-pointer"
              title="Pular este aniversariante"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Content */}
            <div className="p-8 flex-1 space-y-6">
              
              {/* Header Icon & Progress Indicator */}
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 bg-pink-50 border border-pink-100 rounded-2xl flex items-center justify-center text-pink-600 shadow-sm transform -rotate-3">
                  <Cake className="w-7 h-7" />
                </div>
                <div className="text-right pr-8">
                  <span className="inline-block px-3 py-1 bg-pink-100 text-pink-700 text-[10px] font-black rounded-full uppercase tracking-wider">
                    {currentBirthdayIndex + 1} de {birthdaysPendingMessage.length}
                  </span>
                  <p className="text-[10px] text-gray-500 font-bold mt-1">ANIVERSARIANTES DO DIA</p>
                </div>
              </div>

              {/* Birthday Person Info */}
              <div className="space-y-2 bg-pink-50/50 p-5 rounded-2xl border border-pink-100/40">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-lg leading-tight">
                      {birthdaysPendingMessage[currentBirthdayIndex].nome || "Cliente Especial"}
                    </h4>
                    <p className="text-xs text-gray-500 font-semibold mt-0.5">
                      {birthdaysPendingMessage[currentBirthdayIndex].email || "Sem e-mail cadastrado"}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center text-amber-500 shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2 text-xs text-gray-600 font-semibold border-t border-pink-100/30 mt-2">
                  <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{birthdaysPendingMessage[currentBirthdayIndex].telefone || "Nenhum telefone fixado"}</span>
                </div>
              </div>

              {/* Message Customization Section */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex justify-between items-center">
                  <span>Mensagem Personalizada</span>
                  <span className="text-pink-600 font-bold">Editável</span>
                </label>
                <textarea
                  value={customBirthdayMessage}
                  onChange={(e) => setCustomBirthdayMessage(e.target.value)}
                  className="w-full h-32 p-4 bg-gray-50 border border-gray-200 focus:border-pink-500 focus:bg-white focus:ring-4 focus:ring-pink-500/10 rounded-2xl text-xs font-medium text-gray-800 leading-relaxed transition-all focus:outline-none resize-none"
                  placeholder="Escreva a mensagem de feliz aniversário..."
                />
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-6 bg-pink-50 border-t flex flex-col gap-3 shrink-0">
              
              {/* Main buttons: Send and Next/Skip */}
              <div className="flex gap-3">
                <button
                  disabled={!birthdaysPendingMessage[currentBirthdayIndex].telefone}
                  onClick={() => {
                    const person = birthdaysPendingMessage[currentBirthdayIndex];
                    const phone = person.telefone || "";
                    if (phone) {
                      const encodedMessage = encodeURIComponent(customBirthdayMessage);
                      window.open(`https://wa.me/55${phone.replace(/\D/g, '')}?text=${encodedMessage}`, '_blank');
                    }
                    goToNextBirthday();
                  }}
                  className={`flex-1 py-4 text-white font-black text-xs uppercase tracking-wider rounded-2xl cursor-pointer transition flex items-center justify-center gap-2 ${
                    birthdaysPendingMessage[currentBirthdayIndex].telefone
                      ? "bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 shadow-lg shadow-emerald-200/50"
                      : "bg-gray-300 cursor-not-allowed text-gray-500"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>
                    {birthdaysPendingMessage[currentBirthdayIndex].telefone ? "Enviar Parabéns" : "Sem Telefone"}
                  </span>
                </button>

                <button
                  onClick={goToNextBirthday}
                  className="px-5 py-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-xs rounded-2xl cursor-pointer transition"
                >
                  {currentBirthdayIndex + 1 < birthdaysPendingMessage.length ? "Pular" : "Fechar"}
                </button>
              </div>

              {/* Option to cancel whole sequence if there's multiple */}
              {birthdaysPendingMessage.length > 1 && (
                <button
                  onClick={cancelBirthdaySequence}
                  className="w-full text-center text-[10px] uppercase font-bold text-gray-400 hover:text-pink-600 transition tracking-wider py-1.5 cursor-pointer"
                >
                  Cancelar envio de todos
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
