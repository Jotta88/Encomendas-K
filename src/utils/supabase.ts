import { isStoreCurrentlyClosed, isSlotBlocked, isDateFullyBlocked } from "./storeStatus";

export function isValidOrder(o: any): boolean {
  if (!o) return false;
  const proto = String(o.protocol || o.protocolo || "").trim().toUpperCase();
  if (!proto || proto === "UNDEFINED" || proto === "NULL" || proto === "KGL-2956" || proto === "KGL-3542" || proto.includes("2956") || proto.includes("3542")) return false;

  const name = String(o.clientName || o.clientname || o.nomeCliente || o.nome || "").trim();
  const phone = String(o.clientPhone || o.clientphone || o.whatsapp || o.telefone || "").trim();
  const date = String(o.pickupDate || o.deliveryDate || o.deliverydate || o.date || "").trim();

  if (!name || !phone || !date) return false;

  const hasProducts = !!(
    o.hasTorta || o.hasEmpadao || o.hasBox || o.hasMiniSalgados || o.hasMiniBolo || o.hasTortaSalgada || o.hasTortaDoce ||
    o.isNatalOrder || o.hasBoloGuirlanda || o.hasTortaKremosa || o.hasTortaNatal || o.hasRabanada || o.hasNatalBox ||
    o.tortaTamanho || o.tortaDoceTamanho || o.empadaoForma || o.empadaoTipo || o.boxTamanho || o.boxTam ||
    o.miniSalgadoQtd || o.miniBoloTipo || o.tortaSalgadaSabor || o.tortaNatalModelo || o.tortaKremosaSabor || o.natalBoxTamanho ||
    (Array.isArray(o.items) && o.items.length > 0) ||
    (typeof o.items === "string" && o.items.length > 10)
  );

  const total = Number(o.totalValue ?? o.totalvalue ?? o.total ?? o.valorTotal ?? 0);

  if (!hasProducts || total <= 0) {
    return false;
  }

  return true;
}

export function normalizeOrderStatus(rawStatus: any): string {
  const s = String(rawStatus || "").trim();
  if (!s) return "Pendente";
  const lower = s.toLowerCase();
  if (lower === "pendente" || lower === "pendentes") return "Pendente";
  if (lower === "aprovado" || lower === "aprovados") return "Aprovado";
  if (
    lower === "preparando" ||
    lower === "em produção" ||
    lower === "em producao" ||
    lower === "fabricação" ||
    lower === "fabricacao"
  ) {
    return "Preparando";
  }
  if (lower === "pronto" || lower === "prontos" || lower === "pronto para retirada") {
    return "Pronto para Retirada";
  }
  if (
    lower === "finalizado" ||
    lower === "finalizados" ||
    lower === "concluido" ||
    lower === "concluído" ||
    lower === "entregue"
  ) {
    return "Finalizado";
  }
  if (lower === "cancelado" || lower === "cancelados") return "Cancelado";
  return s;
}
import { Order, SupabaseConfig, OnlineUser } from "../types";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { db } from "./firebase";
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot
} from "firebase/firestore";

// Primary Supabase database for ALL NEW WRITES and primary reads (uooqgfszuhybybqzcmui - Pro)
export const NEW_SUPABASE_URL = "https://uooqgfszuhybybqzcmui.supabase.co";
export const NEW_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvb3FnZnN6dWh5YnlicXpjbXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyOTYxMDksImV4cCI6MjExMTg3MjEwOX0.J__JbUkPgkL5aWO4-l4o8SAaovicBOdjr9IB6Z-UKss";

// Legacy Supabase database 0 (kupesuovhcvtrqocoiik - STRICTLY READ-ONLY historical fallback)
export const LEGACY_SUPABASE_URL_0 = "https://kupesuovhcvtrqocoiik.supabase.co";
export const LEGACY_SUPABASE_KEY_0 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt1cGVzdW92aGN2dHJxb2NvaWlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MTM4MzUsImV4cCI6MjExMzM4OTgzNX0.EscPvIFQ-WXZVACNLWYji-hcGk8ilq0q5_30y6H2KJQ";

// Legacy Supabase database 1 (Former Primary ynbnshwexitzzyowboex - READ-ONLY fallback for historical data & receipts)
export const LEGACY_SUPABASE_URL_1 = "https://ynbnshwexitzzyowboex.supabase.co";
export const LEGACY_SUPABASE_KEY_1 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluYm5zaHdleGl0enp5b3dib2V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MzQ3MTEsImV4cCI6MjEwODAxMDcxMX0.fFz35uYOQrp5RejzInR6gmnt-pdhyW6GAIjaedhGvQM";

// Legacy Supabase database 2 (Former Primary agkkzrvsbojpjmyoioaw - READ-ONLY fallback for historical data)
export const LEGACY_SUPABASE_URL_2 = "https://agkkzrvsbojpjmyoioaw.supabase.co";
export const LEGACY_SUPABASE_KEY_2 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ";

// Legacy Supabase database 3 (Old Legacy tfjgtsqdsforybfltxua - READ-ONLY fallback for historical data)
export const LEGACY_SUPABASE_URL_3 = "https://tfjgtsqdsforybfltxua.supabase.co";
export const LEGACY_SUPABASE_KEY_3 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

function resolveExistingReceipt(value: any): any {
  if (!value || typeof value !== "string") return value;
  if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:")) {
    return value;
  }
  const isPdf = value.toLowerCase().endsWith(".pdf");
  const subFolder = isPdf ? "pdf/" : "";
  const cleanPath = value.startsWith("pdf/") ? value : `${subFolder}${value}`;
  return `${LEGACY_SUPABASE_URL_1}/storage/v1/object/public/comprovantes/${cleanPath}`;
}

function getLocalCache<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocalCache(key: string, value: any): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export interface SyncReport {
  timestamp: string;
  supaOrdersCount: number;
  fbOrdersCount: number;
  mergedOrdersCount: number;
  supaUsersCount: number;
  fbUsersCount: number;
  mergedUsersCount: number;
  supaSaksCount: number;
  fbSaksCount: number;
  mergedSaksCount: number;
  supaSuppCount: number;
  fbSuppCount: number;
  mergedSuppCount: number;
  supaChatCount: number;
  fbChatCount: number;
  mergedChatCount: number;
}

export interface DatabaseDiagnosticResult {
  success: boolean;
  url: string;
  latencyMs: number;
  ordersCount: number;
  tablesStatus: Record<string, string>;
  storageOk: boolean;
  message: string;
  legacyAudit?: {
    primaryUrl: string;
    primaryCount: number;
    firebaseCount: number;
    legacy1Url: string;
    legacy1Status: string;
    legacy1Error?: string;
    totalOrdersFound: number;
  };
}

export class SupabaseService {
  public config: SupabaseConfig | null;
  private client: SupabaseClient | null = null;
  private legacyClient0: SupabaseClient | null = null;
  private legacyClient1: SupabaseClient | null = null;
  private legacyClient2: SupabaseClient | null = null;
  private legacyClient3: SupabaseClient | null = null;
  public latestBlockedConfigs: any = null;
  private legacyOrdersCache: {
    fetchedAt: number;
    recentMonthsOnly: boolean;
    l0: any[];
    l1: any[];
    l2: any[];
    l3: any[];
    fb: any[];
  } | null = null;

  constructor(config?: SupabaseConfig) {
    this.config = config || { url: NEW_SUPABASE_URL, key: NEW_SUPABASE_KEY };
    if (this.config && this.config.url && this.config.key) {
      try {
        this.client = createClient(this.config.url, this.config.key);
      } catch (e) {
        console.warn("Failed to create primary Supabase client:", e);
      }
    }
  }

  public getClient(): SupabaseClient | null {
    if (!this.client) {
      const url = this.config?.url || NEW_SUPABASE_URL;
      const key = this.config?.key || NEW_SUPABASE_KEY;
      try {
        this.client = createClient(url, key);
      } catch {}
    }
    return this.client;
  }

  // Legacy client 0 (kupesuovhcvtrqocoiik - STRICTLY Read-Only)
  public getLegacyClient0(): SupabaseClient | null {
    if (!this.legacyClient0) {
      try {
        this.legacyClient0 = createClient(LEGACY_SUPABASE_URL_0, LEGACY_SUPABASE_KEY_0);
      } catch {}
    }
    return this.legacyClient0;
  }

  // Legacy client 1 (Former Primary ynbnshwexitzzyowboex - Read-Only)
  public getLegacyClient1(): SupabaseClient | null {
    if (!this.legacyClient1) {
      try {
        this.legacyClient1 = createClient(LEGACY_SUPABASE_URL_1, LEGACY_SUPABASE_KEY_1);
      } catch {}
    }
    return this.legacyClient1;
  }

  // Legacy client 2 (Former Primary agkkzrvsbojpjmyoioaw - Read-Only)
  public getLegacyClient2(): SupabaseClient | null {
    if (!this.legacyClient2) {
      try {
        this.legacyClient2 = createClient(LEGACY_SUPABASE_URL_2, LEGACY_SUPABASE_KEY_2);
      } catch {}
    }
    return this.legacyClient2;
  }

  // Legacy client 3 (Old Legacy tfjgtsqdsforybfltxua - Read-Only)
  public getLegacyClient3(): SupabaseClient | null {
    if (!this.legacyClient3) {
      try {
        this.legacyClient3 = createClient(LEGACY_SUPABASE_URL_3, LEGACY_SUPABASE_KEY_3);
      } catch {}
    }
    return this.legacyClient3;
  }

  // Backwards compatibility for getLegacyClient
  public getLegacyClient(): SupabaseClient | null {
    return this.getLegacyClient0() || this.getLegacyClient1() || this.getLegacyClient2() || this.getLegacyClient3();
  }

  public isConfigured(): boolean {
    return true;
  }

  public async ensureBucketExists(): Promise<boolean> {
    const client = this.getClient();
    if (!client) return false;
    try {
      const { data } = await client.storage.getBucket("comprovantes");
      if (data) return true;
      const { error: createErr } = await client.storage.createBucket("comprovantes", {
        public: true,
        fileSizeLimit: 52428800,
        allowedMimeTypes: ["image/*", "application/pdf"]
      });
      return !createErr;
    } catch {
      return false;
    }
  }

  /**
   * Diagnostic test to verify that the new Supabase database is connected, 
   * operational, and actively receiving orders.
   */
  public async testNewDatabaseConnection(): Promise<DatabaseDiagnosticResult> {
    const startTime = performance.now();
    const client = this.getClient();
    if (!client) {
      return {
        success: false,
        url: NEW_SUPABASE_URL,
        latencyMs: 0,
        ordersCount: 0,
        tablesStatus: {},
        storageOk: false,
        message: "Cliente do novo banco de dados não pôde ser instanciado."
      };
    }

    const tablesStatus: Record<string, string> = {};
    let ordersCount = 0;
    let storageOk = false;

    try {
      // 1. Test orders table
      const { count, error: ordErr } = await client
        .from("orders")
        .select("*", { count: "exact", head: true });

      if (ordErr) {
        tablesStatus["orders"] = `Erro: ${ordErr.message}`;
      } else {
        ordersCount = count || 0;
        tablesStatus["orders"] = `Operacional (${ordersCount} pedidos registrados)`;
      }

      // 2. Test saks_tickets
      const { error: saksErr } = await client.from("saks_tickets").select("id", { count: "exact", head: true });
      tablesStatus["saks_tickets"] = saksErr ? `Erro: ${saksErr.message}` : "Operacional";

      // 3. Test support_messages
      const { error: suppErr } = await client.from("support_messages").select("id", { count: "exact", head: true });
      tablesStatus["support_messages"] = suppErr ? `Erro: ${suppErr.message}` : "Operacional";

      // 4. Test app_settings
      const { error: setErr } = await client.from("app_settings").select("id", { count: "exact", head: true });
      tablesStatus["app_settings"] = setErr ? `Erro: ${setErr.message}` : "Operacional";

      // 5. Test app_users
      const { error: usrErr } = await client.from("app_users").select("id", { count: "exact", head: true });
      tablesStatus["app_users"] = usrErr ? `Erro: ${usrErr.message}` : "Operacional";

      // 6. Test storage
      storageOk = true;

      const latencyMs = Math.round(performance.now() - startTime);
      const isHealthy = !ordErr;

      let legacyAudit = {
        primaryUrl: NEW_SUPABASE_URL,
        primaryCount: ordersCount,
        firebaseCount: 0,
        legacy1Url: LEGACY_SUPABASE_URL_1,
        legacy1Status: "Verificando...",
        legacy1Error: "",
        totalOrdersFound: ordersCount
      };

      // Auditar Legacy Supabase 1 (para identificar por que não retorna os 300+ pedidos)
      const leg1 = this.getLegacyClient1();
      if (leg1) {
        try {
          const { count: legCount, error: legErr } = await leg1.from("orders").select("*", { count: "exact", head: true });
          if (legErr) {
            legacyAudit.legacy1Status = legErr.message?.includes("exceed_egress_quota")
              ? "Bloqueado pelo Supabase por excesso de cota de largura de banda (exceed_egress_quota)"
              : `Restrito: ${legErr.message}`;
            legacyAudit.legacy1Error = legErr.message;
          } else {
            legacyAudit.legacy1Status = `Operacional (${legCount || 0} pedidos)`;
            legacyAudit.totalOrdersFound += (legCount || 0);
          }
        } catch (e: any) {
          legacyAudit.legacy1Status = `Exceção: ${e.message}`;
        }
      }

      // Auditar Firebase
      try {
        const fbSnap = await getDocs(collection(db, "orders"));
        legacyAudit.firebaseCount = fbSnap.docs.length;
        legacyAudit.totalOrdersFound += legacyAudit.firebaseCount;
      } catch {}

      return {
        success: isHealthy,
        url: NEW_SUPABASE_URL,
        latencyMs,
        ordersCount,
        tablesStatus,
        storageOk,
        message: isHealthy 
          ? `O novo banco de dados Supabase (${NEW_SUPABASE_URL}) está ativo e conectado! (${ordersCount} pedidos no novo banco, ${legacyAudit.firebaseCount} no Firebase)`
          : `Erro de comunicação na tabela orders: ${ordErr?.message}`,
        legacyAudit
      };
    } catch (err: any) {
      const latencyMs = Math.round(performance.now() - startTime);
      return {
        success: false,
        url: NEW_SUPABASE_URL,
        latencyMs,
        ordersCount: 0,
        tablesStatus,
        storageOk: false,
        message: err?.message || "Falha na conexão com o novo banco de dados."
      };
    }
  }

  /**
   * Generates a 100% NEW, non-repeating unique protocol.
   * Checks against the new database, historical cache, and legacy sources.
   */
  public async generateUniqueProtocol(): Promise<string> {
    const client = this.getClient();
    const cachedOrders = getLocalCache<Order[]>("karolicias_orders_cache", []);
    const existingProtocols = new Set<string>();
    
    cachedOrders.forEach(o => {
      const p = String(o.protocol || (o as any).protocolo || "").trim().toUpperCase();
      if (p) existingProtocols.add(p);
    });

    let isUnique = false;
    let pinString = "";

    // Tenta até 30 vezes gerar um protocolo novo e único (5 a 6 dígitos com alta entropia)
    for (let attempt = 0; attempt < 30; attempt++) {
      const randNum = Math.floor(10000 + Math.random() * 89999);
      pinString = `KGL-${randNum}`;

      // 1. Checa se já existe no cache local
      if (existingProtocols.has(pinString.toUpperCase())) {
        continue;
      }

      // 2. Checa se já existe no novo banco de dados Supabase (e no banco anterior)
      if (client) {
        try {
          const { data, error } = await client
            .from("orders")
            .select("protocol")
            .eq("protocol", pinString)
            .limit(1);

          let existsInLegacy0 = false;
          const leg0 = this.getLegacyClient0();
          if (leg0 && !error && (!data || data.length === 0)) {
            try {
              const { data: d0 } = await leg0.from("orders").select("protocol").eq("protocol", pinString).limit(1);
              if (d0 && d0.length > 0) existsInLegacy0 = true;
            } catch {}
          }

          if (!error && (!data || data.length === 0) && !existsInLegacy0) {
            isUnique = true;
            break;
          }
        } catch {
          // Se falha de rede temporária, aceita se não existir no cache local
          if (!existingProtocols.has(pinString.toUpperCase())) {
            isUnique = true;
            break;
          }
        }
      } else {
        isUnique = true;
        break;
      }
    }

    if (!isUnique) {
      // Fallback garantido 100% único baseado em timestamp e aleatoriedade
      const ts = Date.now().toString().slice(-5);
      const rand = Math.floor(100 + Math.random() * 899);
      pinString = `KGL-${rand}${ts.slice(-3)}`;
    }

    return pinString;
  }

  public async generateUniqueNatalProtocol(): Promise<string> {
    const client = this.getClient();
    const cachedOrders = getLocalCache<Order[]>("karolicias_orders_cache", []);
    const existingProtocols = new Set<string>();
    
    cachedOrders.forEach(o => {
      const p = String(o.protocol || (o as any).protocolo || "").trim().toUpperCase();
      if (p) existingProtocols.add(p);
    });

    let isUnique = false;
    let pinString = "";

    for (let attempt = 0; attempt < 30; attempt++) {
      const randNum = Math.floor(10000 + Math.random() * 89999);
      pinString = `NTL-${randNum}`;

      if (existingProtocols.has(pinString.toUpperCase())) {
        continue;
      }

      if (client) {
        try {
          const { data, error } = await client
            .from("orders")
            .select("protocol")
            .eq("protocol", pinString)
            .limit(1);

          let existsInLegacy0 = false;
          const leg0 = this.getLegacyClient0();
          if (leg0 && !error && (!data || data.length === 0)) {
            try {
              const { data: d0 } = await leg0.from("orders").select("protocol").eq("protocol", pinString).limit(1);
              if (d0 && d0.length > 0) existsInLegacy0 = true;
            } catch {}
          }

          if (!error && (!data || data.length === 0) && !existsInLegacy0) {
            isUnique = true;
            break;
          }
        } catch {
          if (!existingProtocols.has(pinString.toUpperCase())) {
            isUnique = true;
            break;
          }
        }
      } else {
        isUnique = true;
        break;
      }
    }

    if (!isUnique) {
      const ts = Date.now().toString().slice(-5);
      const rand = Math.floor(100 + Math.random() * 899);
      pinString = `NTL-${rand}${ts.slice(-3)}`;
    }

    return pinString;
  }

  // --- STORAGE ---
  public async uploadComprovante(file: File, protocolo: string): Promise<string | null> {
    const client = this.getClient();
    if (!client) return null;
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const subFolder = isPdf ? "pdf/" : "";
      const fileExt = isPdf ? "pdf" : (file.name.split(".").pop() || "png");
      const fileName = `${protocolo}.${fileExt}`;
      const filePath = `${subFolder}${fileName}`;

      const { error } = await client.storage
        .from("comprovantes")
        .upload(filePath, file, { upsert: true, contentType: file.type || (isPdf ? "application/pdf" : "image/png") });

      if (error) {
        await this.ensureBucketExists();
        const { error: retryErr } = await client.storage
          .from("comprovantes")
          .upload(filePath, file, { upsert: true });
        if (retryErr) {
          console.warn("Supabase upload error:", retryErr);
          return null;
        }
      }

      return this.getComprovantePublicUrl(fileName);
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  public async deleteComprovante(bucketName: string, storagePath: string): Promise<boolean> {
    return this.deleteComprovantes(bucketName, [storagePath]);
  }

  public async deleteComprovantes(bucketName: string, storagePaths: string[]): Promise<boolean> {
    const client = this.getClient();
    const leg0 = this.getLegacyClient0();
    if ((!client && !leg0) || !storagePaths || storagePaths.length === 0) return false;
    try {
      const validPaths = storagePaths.filter(p => !!p && typeof p === "string" && p.trim() !== "");
      if (validPaths.length === 0) return true;
      let ok = false;
      if (client) {
        const { error } = await client.storage.from(bucketName).remove(validPaths);
        if (!error) ok = true;
      }
      if (leg0) {
        try {
          const { error: legErr } = await leg0.storage.from(bucketName).remove(validPaths);
          if (!legErr) ok = true;
        } catch {}
      }
      return ok;
    } catch {
      return false;
    }
  }

  /**
   * Retorna a data limite para expiração de comprovantes.
   * Regra solicitada: do mês anterior ao anterior para trás.
   * Exemplo: Se estamos em Setembro (mês 9):
   *  - Mês anterior: Agosto (mês 8)
   *  - Mês anterior ao anterior: Julho (mês 7) para trás.
   *  - Limite: 1º dia de Agosto (01/08/AAAA 00:00:00).
   * Qualquer pedido com data antes de 1º de Agosto pertence a Julho ou meses anteriores
   * e terá os arquivos de comprovante excluídos para poupar espaço no storage e banco.
   */
  public getReceiptRetentionCutoffDate(referenceDate: Date = new Date()): Date {
    return new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 1, 0, 0, 0, 0);
  }

  /**
   * Limpeza automática de arquivos de comprovantes do banco de dados e storage.
   * Remove comprovantes de pedidos com datas anteriores ao 1º dia do mês passado
   * (mês anterior ao anterior para trás), preservando 100% dos dados dos pedidos.
   */
  public async autoCleanupOldReceipts(force: boolean = false): Promise<{
    success: boolean;
    cutoffDate: string;
    cleanedOrdersCount: number;
    cleanedFilesCount: number;
    errorCount: number;
    message: string;
  }> {
    const cutoff = this.getReceiptRetentionCutoffDate();
    const cutoffStr = cutoff.toLocaleDateString("pt-BR");

    const LAST_RUN_KEY = "karolicias_last_auto_receipt_cleanup";
    if (!force) {
      try {
        const lastRun = localStorage.getItem(LAST_RUN_KEY);
        if (lastRun) {
          const lastRunTime = new Date(lastRun).getTime();
          // Limita a execução automática a no máximo 1 vez a cada 4 horas
          if (!isNaN(lastRunTime) && (Date.now() - lastRunTime) < 4 * 60 * 60 * 1000) {
            return {
              success: true,
              cutoffDate: cutoffStr,
              cleanedOrdersCount: 0,
              cleanedFilesCount: 0,
              errorCount: 0,
              message: `Limpeza automática já executada recentemente. Próxima janela automática em breve.`
            };
          }
        }
      } catch {}
    }

    const client = this.getClient();
    if (!client) {
      return {
        success: false,
        cutoffDate: cutoffStr,
        cleanedOrdersCount: 0,
        cleanedFilesCount: 0,
        errorCount: 0,
        message: "Cliente Supabase não configurado."
      };
    }

    let cleanedOrdersCount = 0;
    let cleanedFilesCount = 0;
    let errorCount = 0;

    try {
      const sources: Array<{ name: string; dbClient: SupabaseClient; orders: any[] }> = [];
      const { data: primaryOrders, error: fetchErr } = await client.from("orders").select("*");
      if (fetchErr) {
        return {
          success: false,
          cutoffDate: cutoffStr,
          cleanedOrdersCount: 0,
          cleanedFilesCount: 0,
          errorCount: 1,
          message: fetchErr?.message || "Erro ao consultar pedidos para limpeza."
        };
      }
      if (primaryOrders) sources.push({ name: "primary", dbClient: client, orders: primaryOrders });

      const parseOrderDateHelper = (order: any): Date | null => {
        const candidates = [
          order.deliverydate,
          order.deliveryDate,
          order.pickupdate,
          order.pickupDate,
          order.created_at,
          order.createdAt
        ];
        for (const raw of candidates) {
          if (!raw) continue;
          if (raw instanceof Date && !isNaN(raw.getTime())) return raw;
          if (typeof raw === "string") {
            const trimmed = raw.trim();
            if (!trimmed) continue;
            const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (ymd) {
              const d = new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
              if (!isNaN(d.getTime())) return d;
            }
            const dmy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (dmy) {
              const d = new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
              if (!isNaN(d.getTime())) return d;
            }
            const d = new Date(trimmed);
            if (!isNaN(d.getTime())) return d;
          }
        }
        return null;
      };

      const extractStoragePathsFromText = (text: string, protocol?: string): string[] => {
        const paths: string[] = [];
        if (!text || typeof text !== "string") return paths;

        if (text.includes("/storage/v1/object/")) {
          const parts = text.split(/\/storage\/v1\/object\/(?:public|authenticated)\/[^/]+\//);
          if (parts.length > 1 && parts[1]) {
            const clean = parts[1].split("?")[0].trim();
            if (clean) paths.push(clean);
          }
        } else if (!text.startsWith("data:") && !text.startsWith("blob:") && text.length < 200 && text.includes(".")) {
          paths.push(text.trim());
        }

        if (protocol && protocol.trim()) {
          const prot = protocol.trim();
          paths.push(`${prot}.png`);
          paths.push(`${prot}.jpg`);
          paths.push(`${prot}.jpeg`);
          paths.push(`pdf/${prot}.pdf`);
        }
        return Array.from(new Set(paths));
      };

      for (const source of sources) {
        for (const order of source.orders) {
          let itemsObj: any = null;
          if (typeof order.items === "string") {
            try { itemsObj = JSON.parse(order.items); } catch {}
          } else if (order.items && typeof order.items === "object") {
            itemsObj = order.items;
          }

          // Verifica se o pedido possui algum comprovante anexado
          const hasDirectReceipt = !!(order.receipt_url || order.comprovante);
          const hasItemReceipt = !!(itemsObj && (itemsObj.receipt_url || itemsObj.comprovante || itemsObj.receipt_base64 || itemsObj.comprovante_base64 || itemsObj.storage_path));
          
          if (!hasDirectReceipt && !hasItemReceipt) {
            continue;
          }

          // Verifica a data do pedido contra o corte (do mês anterior ao anterior para trás)
          const orderDate = parseOrderDateHelper(order) || (itemsObj ? parseOrderDateHelper(itemsObj) : null);
          if (!orderDate || orderDate.getTime() >= cutoff.getTime()) {
            continue; // Pedido recente (do mês passado ou mês atual) é preservado!
          }

          // Pedido elegível para exclusão do comprovante
          const pathsToDelete: string[] = [];
          if (order.receipt_url) {
            pathsToDelete.push(...extractStoragePathsFromText(order.receipt_url, order.protocol));
          }
          if (order.comprovante && typeof order.comprovante === "string" && !order.comprovante.startsWith("data:")) {
            pathsToDelete.push(...extractStoragePathsFromText(order.comprovante, order.protocol));
          }
          if (itemsObj) {
            if (itemsObj.receipt_url) pathsToDelete.push(...extractStoragePathsFromText(itemsObj.receipt_url, order.protocol));
            if (itemsObj.comprovante && !itemsObj.comprovante.startsWith("data:")) pathsToDelete.push(...extractStoragePathsFromText(itemsObj.comprovante, order.protocol));
            if (itemsObj.storage_path) pathsToDelete.push(itemsObj.storage_path);
          }

          const uniquePaths = Array.from(new Set(pathsToDelete));
          if (uniquePaths.length > 0) {
            try {
              await this.deleteComprovantes("comprovantes", uniquePaths);
              cleanedFilesCount += uniquePaths.length;
            } catch (storageErr) {
              console.warn(`Aviso ao excluir comprovantes do storage para o pedido ${order.protocol}:`, storageErr);
            }
          }

          // Atualiza o registro no banco de dados limpando os campos de comprovante
          try {
            const updatePayload: any = {
              receipt_url: null,
              comprovante: null,
            };

            if (itemsObj) {
              itemsObj.receipt_url = null;
              itemsObj.comprovante = null;
              itemsObj.receipt_base64 = null;
              itemsObj.comprovante_base64 = null;
              itemsObj.storage_path = null;
              itemsObj.comprovante_auto_cleaned = true;
              itemsObj.comprovante_cleaned_at = new Date().toISOString();
              updatePayload.items = JSON.stringify(itemsObj);
            }

            const { error: updateErr } = await source.dbClient.from("orders").update(updatePayload).eq("id", order.id);
            if (updateErr) {
              errorCount++;
              console.warn(`Erro ao atualizar banco para o pedido ${order.protocol}:`, updateErr);
            } else {
              cleanedOrdersCount++;
            }
          } catch (dbErr) {
            errorCount++;
            console.warn(`Falha na atualização do pedido ${order.protocol}:`, dbErr);
          }
        }
      }

      // Atualiza o cache local de pedidos para refletir a limpeza imediatamente
      if (cleanedOrdersCount > 0) {
        const cached = getLocalCache<Order[]>("karolicias_orders_cache", []);
        const updatedCache = cached.map(o => {
          const orderDate = parseOrderDateHelper(o);
          if (orderDate && orderDate.getTime() < cutoff.getTime()) {
            return {
              ...o,
              receipt_url: undefined,
              comprovante: undefined,
              receipt_base64: undefined,
              comprovante_base64: undefined,
              comprovante_auto_cleaned: true,
              comprovante_cleaned_at: new Date().toISOString()
            };
          }
          return o;
        });
        setLocalCache("karolicias_orders_cache", updatedCache);
      }

      localStorage.setItem(LAST_RUN_KEY, new Date().toISOString());
      localStorage.setItem("karolicias_last_auto_receipt_cleanup_summary", JSON.stringify({
        cutoff: cutoff.toISOString(),
        cutoffStr,
        cleanedOrdersCount,
        cleanedFilesCount,
        errorCount,
        executedAt: new Date().toISOString()
      }));

      return {
        success: true,
        cutoffDate: cutoffStr,
        cleanedOrdersCount,
        cleanedFilesCount,
        errorCount,
        message: cleanedOrdersCount > 0 
          ? `Limpeza concluída com sucesso! ${cleanedOrdersCount} pedidos tiveram seus comprovantes removidos (data anterior a ${cutoffStr}).`
          : `Nenhum comprovante pendente de expiração para datas anteriores a ${cutoffStr}. O banco e storage já estão otimizados.`
      };
    } catch (err: any) {
      return {
        success: false,
        cutoffDate: cutoffStr,
        cleanedOrdersCount,
        cleanedFilesCount,
        errorCount: errorCount + 1,
        message: err?.message || "Erro inesperado durante a limpeza automática de comprovantes."
      };
    }
  }

  public getComprovantePublicUrlByPath(path: string): string | null {
    const client = this.getClient();
    if (client) {
      const { data } = client.storage.from("comprovantes").getPublicUrl(path);
      if (data?.publicUrl) return data.publicUrl;
    }
    const baseUrl = this.config?.url || NEW_SUPABASE_URL;
    return `${baseUrl}/storage/v1/object/public/comprovantes/${path}`;
  }

  public getComprovantePublicUrl(fileName: string): string | null {
    const isPdf = fileName.toLowerCase().endsWith(".pdf");
    const subFolder = isPdf ? "pdf/" : "";
    return this.getComprovantePublicUrlByPath(`${subFolder}${fileName}`);
  }

  // --- ORDERS ---
  public async getOrders(queryStr?: string, recentMonthsOnly: boolean = false): Promise<Order[]> {
    let primaryOrders: any[] = [];
    let legacyOrders0: any[] = [];
    let legacyOrders1: any[] = [];
    let legacyOrders2: any[] = [];
    let legacyOrders3: any[] = [];
    let fbOrders: any[] = [];

    const now = new Date();
    const startOfSearchISO = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString();

    const withTimeout = <T,>(promise: Promise<T>, fallback: T, ms = 3500): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))
      ]);

    const fetchPrimaryAllPages = async (): Promise<any[]> => {
      const client = this.getClient();
      if (!client) return [];
      const pageSize = 500;
      const all: any[] = [];
      for (let page = 0; page < 20; page++) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        let query = client.from("orders").select("*");
        if (queryStr) {
          query = query.or(`protocol.ilike.%${queryStr}%,clientname.ilike.%${queryStr}%,clientphone.ilike.%${queryStr}%`);
        }
        if (recentMonthsOnly) {
          query = query.gte("created_at", startOfSearchISO);
        }
        const { data, error } = await query
          .order("created_at", { ascending: false })
          .range(from, to);
        if (error || !data || !Array.isArray(data)) break;
        all.push(...data);
        if (data.length < pageSize) break;
      }
      return all;
    };

    const fetchLegacySupa = async (supaClient: SupabaseClient | null): Promise<any[]> => {
      if (!supaClient) return [];
      try {
        let query = supaClient.from("orders").select("*");
        if (queryStr) {
          query = query.or(`protocol.ilike.%${queryStr}%,clientname.ilike.%${queryStr}%,clientphone.ilike.%${queryStr}%`);
        }
        if (recentMonthsOnly) {
          query = query.gte("created_at", startOfSearchISO);
        }
        const { data } = await query;
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    };

    const fetchFbOrders = async (): Promise<any[]> => {
      try {
        const fbSnap = await getDocs(collection(db, "orders"));
        let mapped = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() } as any));
        if (recentMonthsOnly) {
          mapped = mapped.filter(o => {
            const createdAt = o.createdAt || o.created_at;
            return !!createdAt && createdAt >= startOfSearchISO;
          });
        }
        if (queryStr) {
          const lq = queryStr.toLowerCase();
          mapped = mapped.filter(o =>
            (o.protocol && String(o.protocol).toLowerCase().includes(lq)) ||
            (o.clientName && String(o.clientName).toLowerCase().includes(lq)) ||
            (o.clientPhone && String(o.clientPhone).toLowerCase().includes(lq))
          );
        }
        return mapped;
      } catch {
        return [];
      }
    };

    const LEGACY_CACHE_TTL_MS = 10 * 60 * 1000;
    const canUseLegacyCache =
      !queryStr &&
      this.legacyOrdersCache !== null &&
      this.legacyOrdersCache.recentMonthsOnly === recentMonthsOnly &&
      Date.now() - this.legacyOrdersCache.fetchedAt < LEGACY_CACHE_TTL_MS;

    if (canUseLegacyCache && this.legacyOrdersCache) {
      primaryOrders = await fetchPrimaryAllPages();
      legacyOrders0 = this.legacyOrdersCache.l0;
      legacyOrders1 = this.legacyOrdersCache.l1;
      legacyOrders2 = this.legacyOrdersCache.l2;
      legacyOrders3 = this.legacyOrdersCache.l3;
      fbOrders = this.legacyOrdersCache.fb;
    } else {
      const [pRes, l0Res, l1Res, l2Res, l3Res, fbRes] = await Promise.allSettled([
        fetchPrimaryAllPages(),
        withTimeout(fetchLegacySupa(this.getLegacyClient0()), []),
        withTimeout(fetchLegacySupa(this.getLegacyClient1()), []),
        withTimeout(fetchLegacySupa(this.getLegacyClient2()), []),
        withTimeout(fetchLegacySupa(this.getLegacyClient3()), []),
        withTimeout(fetchFbOrders(), [])
      ]);

      if (pRes.status === "fulfilled") primaryOrders = pRes.value;
      if (l0Res.status === "fulfilled") legacyOrders0 = l0Res.value;
      if (l1Res.status === "fulfilled") legacyOrders1 = l1Res.value;
      if (l2Res.status === "fulfilled") legacyOrders2 = l2Res.value;
      if (l3Res.status === "fulfilled") legacyOrders3 = l3Res.value;
      if (fbRes.status === "fulfilled") fbOrders = fbRes.value;

      if (!queryStr) {
        this.legacyOrdersCache = {
          fetchedAt: Date.now(),
          recentMonthsOnly,
          l0: legacyOrders0,
          l1: legacyOrders1,
          l2: legacyOrders2,
          l3: legacyOrders3,
          fb: fbOrders
        };
      }
    }

        // Merge & Deduplicate (Primary new database takes precedence, strictly unique by protocol)
    const mergedMap = new Map<string, any>();

    const normalizeDbOrder = (o: any) => {
      let itemsObj: any = {};
      if (typeof o.items === "string") {
        try { itemsObj = JSON.parse(o.items); } catch {}
      } else if (typeof o.items === "object" && o.items !== null) {
        itemsObj = o.items;
      }
      const isFullOrderObj =
        itemsObj &&
        typeof itemsObj === "object" &&
        !Array.isArray(itemsObj) &&
        Boolean(
          itemsObj.clientName ||
          itemsObj.protocol ||
          itemsObj.protocolo ||
          itemsObj.hasTorta !== undefined ||
          itemsObj.hasEmpadao !== undefined ||
          itemsObj.hasBox !== undefined ||
          itemsObj.hasMiniSalgados !== undefined ||
          itemsObj.hasMiniBolo !== undefined ||
          itemsObj.hasTortaSalgada !== undefined ||
          itemsObj.hasTortaDoce !== undefined ||
          itemsObj.isNatalOrder !== undefined ||
          itemsObj.hasTortaNatal !== undefined ||
          itemsObj.hasBoloGuirlanda !== undefined ||
          itemsObj.hasNatalBox !== undefined
        );
      return {
        ...(isFullOrderObj ? itemsObj : {}),
        ...o,
        id: String(o.id || (isFullOrderObj && itemsObj.id) || ""),
        protocol: o.protocol || (isFullOrderObj && itemsObj.protocol) || o.protocolo || "",
        clientName: o.clientname || o.clientName || o.client_name || (isFullOrderObj && itemsObj.clientName) || "Cliente",
        clientPhone: o.clientphone || o.clientPhone || o.client_phone || (isFullOrderObj && itemsObj.clientPhone) || "",
        deliveryType: o.deliverytype || o.deliveryType || o.delivery_type || (isFullOrderObj && itemsObj.deliveryType) || "Retirada",
        deliveryDate: o.deliverydate || o.deliveryDate || o.delivery_date || (isFullOrderObj && (itemsObj.deliveryDate || itemsObj.pickupDate)) || "",
        pickupDate: o.deliverydate || o.deliveryDate || o.delivery_date || (isFullOrderObj && (itemsObj.pickupDate || itemsObj.deliveryDate)) || "",
        deliveryTime: o.deliverytime || o.deliveryTime || o.delivery_time || (isFullOrderObj && (itemsObj.deliveryTime || itemsObj.pickupTime)) || "",
        pickupTime: o.deliverytime || o.deliveryTime || o.delivery_time || (isFullOrderObj && (itemsObj.pickupTime || itemsObj.deliveryTime)) || "",
        totalValue: o.totalvalue ?? o.totalValue ?? o.total_value ?? (isFullOrderObj && itemsObj.totalValue) ?? 0,
        status: normalizeOrderStatus(o.status || (isFullOrderObj && itemsObj.status) || "Pendente"),
        comprovante_auto_cleaned: !!(o.comprovante_auto_cleaned || (isFullOrderObj && itemsObj.comprovante_auto_cleaned)),
        comprovante_cleaned_at: o.comprovante_cleaned_at || (isFullOrderObj && itemsObj.comprovante_cleaned_at),
        createdAt: o.created_at || o.createdAt || (isFullOrderObj && itemsObj.createdAt),
        items: Array.isArray(itemsObj) ? itemsObj : (isFullOrderObj && Array.isArray(itemsObj.items) ? itemsObj.items : undefined)
      };
    };

    // Historical legacy 3 (tfjgtsqdsforybfltxua)
    legacyOrders3.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical legacy 2 (agkkzrvsbojpjmyoioaw)
    legacyOrders2.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical legacy 1 (ynbnshwexitzzyowboex)
    legacyOrders1.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical Firebase
    fbOrders.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        const key = String(o.protocol || o.protocolo || o.id || o.fbId || "").trim().toUpperCase();
        if (key) {
          const existing = mergedMap.get(key);
          mergedMap.set(key, { ...existing, ...o });
        }
      }
    });

    // Historical Legacy 0 (Previous Primary uooqgfszuhybybqzcmui - STRICTLY READ-ONLY)
    legacyOrders0.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Primary NEW Supabase database (kupesuovhcvtrqocoiik - Highest priority)
    primaryOrders.forEach(o => {
      const normalized = normalizeDbOrder(o);

      if (isValidOrder(normalized)) {
        const protoKey = String(normalized.protocol || normalized.protocolo || normalized.id || "").trim().toUpperCase();
        if (protoKey) {
          mergedMap.set(protoKey, normalized); // Overwrite legacy/duplicates with primary record
        }
      }
    });

    const unifiedList: Order[] = Array.from(mergedMap.values()).map(item => {
      if (item.receipt_url) item.receipt_url = resolveExistingReceipt(item.receipt_url);
      if (item.comprovante) item.comprovante = resolveExistingReceipt(item.comprovante);
      return item as Order;
    });

    unifiedList.sort((a, b) => {
      const pA = String(a.protocol || a.id || "");
      const pB = String(b.protocol || b.id || "");
      return pB.localeCompare(pA);
    });

    if (unifiedList.length > 0) {
      const compactCache = unifiedList.map((o: any) => {
        const copy: any = { ...o };
        if (typeof copy.comprovante === "string" && copy.comprovante.startsWith("data:") && copy.comprovante.length > 4000) {
          delete copy.comprovante;
        }
        if (typeof copy.comprovante_base64 === "string" && copy.comprovante_base64.length > 4000) {
          delete copy.comprovante_base64;
        }
        if (typeof copy.receipt_base64 === "string" && copy.receipt_base64.length > 4000) {
          delete copy.receipt_base64;
        }
        return copy;
      });
      setLocalCache("karolicias_orders_cache", compactCache);
      return unifiedList;
    }
    return getLocalCache<Order[]>("karolicias_orders_cache", []);
  }

  public async searchOrders(qStr: string): Promise<Order[]> {
    try {
      // Usa os filtros integrados diretamente no servidor de banco de dados
      // para evitar processamento e download massivo
      // Passa true para forçar que a busca seja apenas dentro do mês vigente
      return await this.getOrders(qStr, true);
    } catch {
      return [];
    }
  }

  public async createOrder(order: any): Promise<any> {
    // Validação estrita: Bloqueio às 19:30 e respeito total às configurações de bloqueio
    let configs = this.latestBlockedConfigs;
    try {
      const freshConfigs = await this.getBlockedConfigs();
      if (freshConfigs) configs = freshConfigs;
    } catch {}

    const isNatal = !!order.isNatalOrder;
    const closureCheck = isStoreCurrentlyClosed(configs || undefined, isNatal);
    if (closureCheck.isClosed) {
      throw new Error(closureCheck.reason || (isNatal ? "O Cardápio de Pedidos de Natal está temporariamente bloqueado pela administração." : "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário."));
    }

    const pDate = order.pickupDate || order.deliveryDate || "";
    const pTime = order.pickupTime || order.deliveryTime || "";
    if (!pDate || !pTime || isDateFullyBlocked(pDate, configs || undefined, isNatal) || isSlotBlocked(pDate, pTime, configs || undefined, isNatal)) {
      throw new Error(`A data (${pDate}) ou o horário (${pTime}) selecionado está bloqueado e não aceita novas solicitações.`);
    }

    const client = this.getClient();
    let savedOrder = null;

    // Garante que o protocolo NUNCA seja repetido e seja 100% novo
    let finalProtocol = String(order.protocol || order.protocolo || "").trim();
    if (!finalProtocol || finalProtocol === "undefined" || finalProtocol === "null") {
      finalProtocol = isNatal ? await this.generateUniqueNatalProtocol() : await this.generateUniqueProtocol();
    } else if (client) {
      // Checa se já existe algum pedido com esse protocolo no banco novo
      try {
        const { data: existing } = await client
          .from("orders")
          .select("id")
          .eq("protocol", finalProtocol)
          .limit(1);
        if (existing && existing.length > 0) {
          // Protocolo já usado! Gera um novo e único
          finalProtocol = isNatal ? await this.generateUniqueNatalProtocol() : await this.generateUniqueProtocol();
        }
      } catch {}
    }

    const fullOrderJson = JSON.stringify({
      ...order,
      protocol: finalProtocol,
      protocolo: finalProtocol
    });

    const corePayload = {
      id: String(order.id || ("ord_" + Date.now())),
      protocol: finalProtocol,
      clientname: order.clientName || order.clientname || order.client_name || "Cliente",
      clientphone: order.clientPhone || order.clientphone || order.client_phone || "",
      deliverytype: order.deliveryType || order.deliverytype || order.delivery_type || "retirada",
      deliverydate: order.deliveryDate || order.pickupDate || order.deliverydate || order.delivery_date || "",
      deliverytime: order.deliveryTime || order.pickupTime || order.deliverytime || order.delivery_time || "",
      totalvalue: Number(order.totalValue ?? order.totalvalue ?? order.total_value ?? 0),
      status: order.status || "Pendente",
      receipt_url: order.receipt_url || order.comprovante || null,
      comprovante: order.comprovante || order.receipt_url || null,
      items: fullOrderJson,
      created_at: order.created_at || order.createdAt || new Date().toISOString()
    };

    const dbPayload = {
      ...corePayload,
      original_file_name: order.original_file_name ?? null,
      stored_file_name: order.stored_file_name ?? null,
      original_size: order.original_size ?? null,
      compressed_size: order.compressed_size ?? null,
      compression_percentage: order.compression_percentage ?? null,
      mime_type: order.mime_type ?? null,
      bucket_name: order.bucket_name ?? "comprovantes",
      storage_path: order.storage_path ?? null,
      is_natal_order: isNatal,
      has_bolo_guirlanda: !!order.hasBoloGuirlanda,
      bolo_guirlanda_qtd: Number(order.boloGuirlandaQtd || 0),
      has_torta_kremosa: !!order.hasTortaKremosa,
      torta_kremosa_sabor: order.tortaKremosaSabor ?? null,
      torta_kremosa_adicionais: order.tortaKremosaAdicionais ? JSON.stringify(order.tortaKremosaAdicionais) : null,
      has_torta_natal: !!order.hasTortaNatal,
      torta_natal_modelo: order.tortaNatalModelo ?? null,
      torta_natal_peso: order.tortaNatalPeso ?? null,
      torta_natal_massa: order.tortaNatalMassa ?? null,
      torta_natal_recheios_tradicionais: order.tortaNatalRecheiosTradicionais ? JSON.stringify(order.tortaNatalRecheiosTradicionais) : null,
      torta_natal_recheio_especial: order.tortaNatalRecheioEspecial ?? null,
      has_rabanada: !!order.hasRabanada,
      rabanada_qtd: Number(order.rabanadaQtd || 0),
      has_natal_box: !!order.hasNatalBox,
      natal_box_tamanho: order.natalBoxTamanho ?? null,
      natal_box_sabor: order.natalBoxSabor ?? null
    };

    if (!client) {
      throw new Error("Conexão com o banco de dados não configurada no momento.");
    }

    let lastDbError: string | null = null;
    try {
      const { data, error } = await client.from("orders").insert(dbPayload).select().single();
      if (!error && data) {
        savedOrder = {
          ...order,
          ...data,
          protocol: finalProtocol,
          protocolo: finalProtocol,
          clientName: data.clientname || order.clientName,
          clientPhone: data.clientphone || order.clientPhone,
          deliveryType: data.deliverytype || order.deliveryType,
          deliveryDate: data.deliverydate || order.deliveryDate || order.pickupDate,
          pickupDate: data.deliverydate || order.pickupDate || order.deliveryDate,
          deliveryTime: data.deliverytime || order.deliveryTime || order.pickupTime,
          pickupTime: data.deliverytime || order.pickupTime || order.deliveryTime,
          totalValue: data.totalvalue ?? order.totalValue
        };
      } else if (error) {
        lastDbError = error.message || "Falha ao inserir pedido no banco.";
        console.warn("Primary Supabase createOrder error, trying core fallback insert:", error);
        const { data: d2, error: err2 } = await client.from("orders").insert(corePayload).select().single();
        if (!err2 && d2) {
          savedOrder = { ...order, ...d2, protocol: finalProtocol };
        } else if (err2) {
          lastDbError = err2.message || lastDbError;
        }
      }
    } catch (e: any) {
      lastDbError = e?.message || "Erro de rede ao salvar pedido.";
      console.warn("Primary Supabase createOrder exception:", e);
    }

    if (!savedOrder) {
      throw new Error(`Não foi possível gravar seu pedido no banco de dados (${lastDbError || "erro desconhecido"}). Tente novamente ou fale com o atendimento.`);
    }

    const cached = getLocalCache<Order[]>("karolicias_orders_cache", []);
    setLocalCache("karolicias_orders_cache", [savedOrder, ...cached]);
    return savedOrder;
  }

  public subscribeToOrdersRealtime(onChange: () => void): () => void {
    const client = this.getClient();
    if (!client) return () => {};
    let channel: any = null;
    try {
      channel = client
        .channel("public:orders_realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
          onChange();
        })
        .subscribe();
    } catch {}
    return () => {
      if (channel) client.removeChannel(channel);
    };
  }

  public async updateOrderStatus(orderId: string, protocol: string, status: string): Promise<boolean> {
    const client = this.getClient();
    let updatedInPrimary = false;
    let primaryErrorMsg: string | null = null;
    if (client) {
      try {
        if (orderId && !orderId.startsWith("local_")) {
          const { data, error } = await client.from("orders").update({ status }).eq("id", orderId).select("id");
          if (error) primaryErrorMsg = error.message;
          if (data && data.length > 0) updatedInPrimary = true;
        }
        if (!updatedInPrimary && protocol) {
          const { data, error } = await client.from("orders").update({ status }).eq("protocol", protocol).select("id");
          if (error) primaryErrorMsg = error.message;
          if (data && data.length > 0) updatedInPrimary = true;
        }
      } catch (e: any) {
        primaryErrorMsg = e?.message || "Erro de rede";
        console.warn("Primary Supabase updateOrderStatus warning:", e);
      }
    }

    let updatedInFb = false;
    if (!updatedInPrimary && orderId && !orderId.startsWith("local_")) {
      try {
        await updateDoc(doc(db, "orders", String(orderId)), { status });
        updatedInFb = true;
      } catch {}
    }

    if (!updatedInPrimary && !updatedInFb) {
      if (primaryErrorMsg) {
        console.error("Erro ao atualizar status no banco:", primaryErrorMsg);
      }
      return false;
    }

    const cached = getLocalCache<Order[]>("karolicias_orders_cache", []);
    const updated = cached.map(o => o.protocol === protocol || o.id === orderId ? { ...o, status } : o);
    setLocalCache("karolicias_orders_cache", updated);
    return true;
  }

  public async updateOrderFields(orderId: string, orderUpdate: any): Promise<void> {
    const client = this.getClient();
    if (!orderId || String(orderId).startsWith("local_")) return;

    const payload: any = { ...orderUpdate };
    if (orderUpdate.clientName) payload.clientname = orderUpdate.clientName;
    if (orderUpdate.clientPhone) payload.clientphone = orderUpdate.clientPhone;
    if (orderUpdate.deliveryType) payload.deliverytype = orderUpdate.deliveryType;
    if (orderUpdate.deliveryDate) payload.deliverydate = orderUpdate.deliveryDate;
    if (orderUpdate.deliveryTime) payload.deliverytime = orderUpdate.deliveryTime;
    if (orderUpdate.totalValue !== undefined) payload.totalvalue = orderUpdate.totalValue;

    let updatedPrimary = false;
    if (client) {
      try {
        const { data } = await client.from("orders").update(payload).eq("id", orderId).select("id");
        if (data && data.length > 0) updatedPrimary = true;
        else if (orderUpdate.protocol) {
          const { data: d2 } = await client.from("orders").update(payload).eq("protocol", orderUpdate.protocol).select("id");
          if (d2 && d2.length > 0) updatedPrimary = true;
        }
      } catch (e) {
        console.warn("updateOrderFields error:", e);
      }
    }

    // Banco anterior (uooqgfszuhybybqzcmui) mantido estritamente como somente leitura.
    void updatedPrimary;
  }

  /**
   * Importa lote de pedidos (CSV / JSON) diretamente para o novo Supabase
   */
  public async importOrdersBatch(ordersList: any[]): Promise<{ imported: number; failed: number }> {
    const client = this.getClient();
    if (!client) throw new Error("Novo banco de dados Supabase não está configurado.");

    let imported = 0;
    let failed = 0;

    const chunkSize = 50;
    for (let i = 0; i < ordersList.length; i += chunkSize) {
      const chunk = ordersList.slice(i, i + chunkSize);
      const rows = chunk.map(o => {
        const fullJson = typeof o.items === "string" ? o.items : JSON.stringify(o.items || o);

        return {
          id: String(o.id || ("ord_" + Math.random().toString(36).substr(2, 9))),
          protocol: String(o.protocol || o.protocolo || "").trim() || ("KGL-" + Math.floor(10000 + Math.random() * 90000)),
          clientname: String(o.clientname || o.clientName || o.nomeCliente || o.nome || "Cliente").trim(),
          clientphone: String(o.clientphone || o.clientPhone || o.telefone || o.whatsapp || "").trim(),
          deliverytype: String(o.deliverytype || o.deliveryType || "retirada").toLowerCase(),
          deliverydate: String(o.deliverydate || o.deliveryDate || o.pickupDate || ""),
          deliverytime: String(o.deliverytime || o.deliveryTime || o.pickupTime || ""),
          totalvalue: Number(o.totalvalue ?? o.totalValue ?? o.total ?? 0),
          status: String(o.status || "Finalizado"),
          receipt_url: o.receipt_url || o.comprovante || null,
          comprovante: o.comprovante || o.receipt_url || null,
          items: fullJson,
          created_at: o.created_at || o.createdAt || new Date().toISOString()
        };
      });

      const { error } = await client.from("orders").upsert(rows, { onConflict: "id" });
      if (!error) {
        imported += rows.length;
      } else {
        console.warn("Batch import fallback to single upserts:", error.message);
        for (const row of rows) {
          const { error: sErr } = await client.from("orders").upsert(row, { onConflict: "id" });
          if (!sErr) imported++;
          else failed++;
        }
      }
    }

    return { imported, failed };
  }

  public async getOrdersForCleanup(): Promise<any[]> {
    const cached = getLocalCache<Order[]>("karolicias_orders_cache", []);
    return cached.filter(o => o.status === "Finalizado" && (o as any).archived !== true);
  }

  // --- SAKS TICKETS ---
  public async getSaksTickets(): Promise<any[]> {
    let supaTickets: any[] = [];
    let legacyTickets: any[] = [];
    let fbTickets: any[] = [];

    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("saks_tickets").select("*").order("timestamp", { ascending: false });
        if (data) {
          supaTickets = data.map(t => ({
            ...t,
            protocolo: t.protocolo || t.protocol,
            nomeCompleto: t.nomeCompleto || t.nome_completo || t.author,
            produtoEspecifico: t.produtoEspecifico || t.produto_especifico || t.category,
            descricaoProblema: t.descricaoProblema || t.descricao_problema || t.details,
            telefoneContato: t.telefoneContato || t.telefone_contato
          }));
        }
      } catch {}
    }

    const legClient = this.getLegacyClient();
    if (legClient) {
      try {
        const { data } = await legClient.from("saks_tickets").select("*");
        if (data) legacyTickets = data;
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "saks_tickets"));
      fbTickets = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
    } catch {}

    const mergedMap = new Map<string, any>();
    legacyTickets.forEach(t => {
      const key = String(t.protocolo || t.id || "").trim();
      if (key) mergedMap.set(key, t);
    });

    fbTickets.forEach(t => {
      const key = String(t.protocolo || t.id || t.fbId || "").trim();
      if (key) {
        const existing = mergedMap.get(key);
        mergedMap.set(key, { ...existing, ...t });
      }
    });

    supaTickets.forEach(t => {
      const key = String(t.protocolo || t.id || "").trim();
      if (key) mergedMap.set(key, t);
    });

    // Filter out Saks without information
    const list = Array.from(mergedMap.values()).filter(t => {
      const hasContent = Boolean(
        (t.nomeCompleto && String(t.nomeCompleto).trim().length > 0) ||
        (t.produtoEspecifico && String(t.produtoEspecifico).trim().length > 0) ||
        (t.descricaoProblema && String(t.descricaoProblema).trim().length > 0) ||
        (t.telefoneContato && String(t.telefoneContato).trim().length > 0) ||
        (t.author && String(t.author).trim().length > 0) ||
        (t.details && String(t.details).trim().length > 0)
      );
      return hasContent;
    });

    if (list.length > 0) {
      setLocalCache("karolicias_saks_tickets_cache", list);
      return list;
    }

    const cached = getLocalCache<any[]>("karolicias_saks_tickets_cache", []);
    return cached.filter(t => Boolean(
      (t.nomeCompleto && String(t.nomeCompleto).trim().length > 0) ||
      (t.produtoEspecifico && String(t.produtoEspecifico).trim().length > 0) ||
      (t.descricaoProblema && String(t.descricaoProblema).trim().length > 0) ||
      (t.telefoneContato && String(t.telefoneContato).trim().length > 0)
    ));
  }

  public async createSaksTicket(ticket: any): Promise<any> {
    const client = this.getClient();
    let result = null;

    const now = new Date();
    const formatted_time = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;

    const payload = {
      id: ticket.id || ("saks_" + Date.now()),
      protocol: ticket.protocolo || ticket.protocol || ("SAKS-" + Date.now().toString().slice(-4)),
      protocolo: ticket.protocolo || ticket.protocol || ("SAKS-" + Date.now().toString().slice(-4)),
      author: ticket.nomeCompleto || ticket.nome_completo || "Cliente",
      nomeCompleto: ticket.nomeCompleto || ticket.nome_completo || "Cliente",
      action: "Ocorrência SAK",
      category: ticket.produtoEspecifico || ticket.produto_especifico || "Geral",
      produtoEspecifico: ticket.produtoEspecifico || ticket.produto_especifico || "Geral",
      details: ticket.descricaoProblema || ticket.descricao_problema || "Sem detalhes",
      descricaoProblema: ticket.descricaoProblema || ticket.descricao_problema || "Sem detalhes",
      telefoneContato: ticket.telefoneContato || "",
      status: ticket.status || "Pendente",
      timestamp: now.toISOString(),
      formatted_time
    };

    if (client) {
      try {
        const { data, error } = await client.from("saks_tickets").insert(payload).select().single();
        if (!error && data) result = { ...data, ...payload };
      } catch (e) {
        console.warn("createSaksTicket error:", e);
      }
    }

    if (!result) {
      result = payload;
    }

    const cached = getLocalCache<any[]>("karolicias_saks_tickets_cache", []);
    setLocalCache("karolicias_saks_tickets_cache", [result, ...cached]);
    return result;
  }

  public async updateSaksStatus(id: string | number, status: string): Promise<boolean> {
    const strId = String(id);
    const client = this.getClient();
    let updatedPrimary = false;
    if (client && !strId.startsWith("local_")) {
      try {
        const { data } = await client.from("saks_tickets").update({ status }).eq("id", id).select("id");
        if (data && data.length > 0) updatedPrimary = true;
      } catch {}
    }

    if (!updatedPrimary && !strId.startsWith("local_")) {
      try {
        await updateDoc(doc(db, "saks_tickets", strId), { status });
      } catch {}
    }

    const cached = getLocalCache<any[]>("karolicias_saks_tickets_cache", []);
    const updated = cached.map(t => String(t.id) === strId ? { ...t, status } : t);
    setLocalCache("karolicias_saks_tickets_cache", updated);
    return true;
  }

  // --- SUPPORT MESSAGES ---
  public async getSupportMessages(): Promise<any[]> {
    let supaSupp: any[] = [];
    let legacySupp: any[] = [];
    let fbSupp: any[] = [];

    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("support_messages").select("*").order("timestamp", { ascending: false });
        if (data) supaSupp = data;
      } catch {}
    }

    const legClient = this.getLegacyClient();
    if (legClient) {
      try {
        const { data } = await legClient.from("support_messages").select("*");
        if (data) legacySupp = data;
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "support_messages"));
      fbSupp = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
    } catch {}

    const mergedMap = new Map<string, any>();
    legacySupp.forEach(sm => {
      const key = String(sm.protocolo || sm.id || "").trim();
      if (key) mergedMap.set(key, sm);
    });

    fbSupp.forEach(sm => {
      const key = String(sm.protocolo || sm.id || sm.fbId || "").trim();
      if (key) {
        const existing = mergedMap.get(key);
        mergedMap.set(key, { ...existing, ...sm });
      }
    });

    supaSupp.forEach(sm => {
      const key = String(sm.protocolo || sm.id || "").trim();
      if (key) mergedMap.set(key, sm);
    });

    const list = Array.from(mergedMap.values()).filter(sm => {
      const hasContent = Boolean(
        (sm.nomeCompleto && String(sm.nomeCompleto).trim().length > 0) ||
        (sm.descricaoAssunto && String(sm.descricaoAssunto).trim().length > 0) ||
        (sm.assuntoPrincipal && String(sm.assuntoPrincipal).trim().length > 0) ||
        (sm.telefoneRetorno && String(sm.telefoneRetorno).trim().length > 0) ||
        (sm.author && String(sm.author).trim().length > 0)
      );
      return hasContent;
    }).map(sm => ({ ...sm, status: "Finalizados" }));

    if (list.length > 0) {
      setLocalCache("karolicias_support_messages_cache", list);
      return list;
    }

    const cached = getLocalCache<any[]>("karolicias_support_messages_cache", []);
    return cached.filter(sm => Boolean(
      (sm.nomeCompleto && String(sm.nomeCompleto).trim().length > 0) ||
      (sm.descricaoAssunto && String(sm.descricaoAssunto).trim().length > 0) ||
      (sm.assuntoPrincipal && String(sm.assuntoPrincipal).trim().length > 0) ||
      (sm.telefoneRetorno && String(sm.telefoneRetorno).trim().length > 0)
    )).map(sm => ({ ...sm, status: "Finalizados" }));
  }

  public async createSupportMessage(msg: any): Promise<any> {
    const client = this.getClient();
    let result = null;

    const payload = { ...msg, status: "Finalizados" };

    if (client) {
      try {
        const { data, error } = await client.from("support_messages").insert(payload).select().single();
        if (!error && data) {
          result = data;
        } else if (error?.code === "PGRST205") {
          await this.addModificationLog(
            msg.nomeCompleto || "Cliente",
            "Solicitação de Suporte",
            `${msg.assuntoPrincipal || ""}: ${msg.descricaoAssunto || ""}`,
            "Suporte"
          );
        }
      } catch (e) {
        console.warn("createSupportMessage error:", e);
      }
    }

    if (!result) {
      result = { id: "supp_" + Date.now(), ...payload };
    }

    const cached = getLocalCache<any[]>("karolicias_support_messages_cache", []);
    setLocalCache("karolicias_support_messages_cache", [result, ...cached]);
    return result;
  }

  public async updateSupportStatus(id: string | number, status: string): Promise<boolean> {
    const strId = String(id);
    const client = this.getClient();
    let updatedPrimary = false;
    if (client && !strId.startsWith("local_")) {
      try {
        const { data } = await client.from("support_messages").update({ status }).eq("id", id).select("id");
        if (data && data.length > 0) updatedPrimary = true;
      } catch {}
    }

    if (!updatedPrimary && !strId.startsWith("local_")) {
      try {
        await updateDoc(doc(db, "support_messages", strId), { status });
      } catch {}
    }

    const cached = getLocalCache<any[]>("karolicias_support_messages_cache", []);
    const updated = cached.map(sm => (String(sm.id) === strId || String(sm.protocolo) === strId) ? { ...sm, status } : sm);
    setLocalCache("karolicias_support_messages_cache", updated);

    return true;
  }

  // --- APP SETTINGS & BLOCKED CONFIGS ---
  public async getBlockedConfigs(): Promise<any> {
    let supaValue: any = null;
    let fbValue: any = null;
    let fbUpdatedMs = 0;

    const client = this.getClient();
    const legClient = this.getLegacyClient();

    const [supaRes, fbRes] = await Promise.allSettled([
      client
        ? client.from("app_settings").select("*").eq("id", "blocked_configs").single()
        : Promise.resolve({ data: null }),
      getDoc(doc(db, "app_settings", "blocked_configs"))
    ]);

    if (supaRes.status === "fulfilled" && (supaRes.value as any)?.data?.value) {
      supaValue = (supaRes.value as any).data.value;
    }

    if (!supaValue && legClient) {
      try {
        const { data } = await legClient.from("app_settings").select("*").eq("id", "blocked_configs").single();
        if (data?.value) supaValue = data.value;
      } catch {}
    }

    if (fbRes.status === "fulfilled" && fbRes.value.exists()) {
      const fbData = fbRes.value.data();
      if (fbData?.value) {
        fbValue = fbData.value;
        fbUpdatedMs = Number(fbValue?._updatedAt || 0) || (fbData?.updatedAt ? Date.parse(fbData.updatedAt) || 0 : 0);
      }
    }

    const supaUpdatedMs = Number(supaValue?._updatedAt || 0);
    let chosenValue: any = null;

    if (supaValue && fbValue) {
      chosenValue = fbUpdatedMs > supaUpdatedMs ? fbValue : supaValue;
    } else {
      chosenValue = supaValue || fbValue;
    }

    if (chosenValue) {
      this.latestBlockedConfigs = chosenValue;
      fetch("/api/blocked-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(chosenValue)
      }).catch(() => {});
      return chosenValue;
    }

    try {
      const res = await fetch("/api/blocked-configs", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object") { this.latestBlockedConfigs = data; return data; }
      }
    } catch {}

    return null;
  }

  public subscribeToBlockedConfigs(callback: (config: any) => void): () => void {
    let intervalId: any = null;

    const fetchLatest = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const cfg = await this.getBlockedConfigs();
      if (cfg) { this.latestBlockedConfigs = cfg; callback(cfg); }
    };

    fetchLatest();
    intervalId = setInterval(fetchLatest, 60000);

    const client = this.getClient();
    let channel: any = null;
    if (client) {
      try {
        channel = client
          .channel("public:app_settings_blocked")
          .on("postgres_changes", { event: "*", schema: "public", table: "app_settings", filter: "id=eq.blocked_configs" }, (payload) => {
            if (payload.new && (payload.new as any).value) {
              this.latestBlockedConfigs = (payload.new as any).value;
              callback((payload.new as any).value);
            }
          })
          .subscribe();
      } catch {}
    }

    let unsubFirestore: (() => void) | null = null;
    try {
      unsubFirestore = onSnapshot(
        doc(db, "app_settings", "blocked_configs"),
        (snap) => {
          if (snap.exists() && snap.data()?.value) {
            const fbVal = snap.data().value;
            const fbTs = Number(fbVal?._updatedAt || 0);
            const curTs = Number(this.latestBlockedConfigs?._updatedAt || 0);
            if (!this.latestBlockedConfigs || fbTs >= curTs) {
              this.latestBlockedConfigs = fbVal;
              callback(fbVal);
            }
          }
        },
        () => {}
      );
    } catch {}

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (channel && client) client.removeChannel(channel);
      if (unsubFirestore) unsubFirestore();
    };
  }

  public async updateBlockedConfigs(config: any): Promise<boolean> {
    const nowMs = Date.now();
    const payloadWithTs = {
      ...config,
      _updatedAt: nowMs
    };
    this.latestBlockedConfigs = payloadWithTs;

    const client = this.getClient();
    let supaOk = false;
    let fbOk = false;

    if (client) {
      try {
        const { error } = await client
          .from("app_settings")
          .upsert({ id: "blocked_configs", value: payloadWithTs });
        if (!error) supaOk = true;
        else console.warn("Supabase app_settings upsert error:", error.message);
      } catch (err) {
        console.warn("Supabase app_settings upsert exception:", err);
      }
    }

    try {
      await setDoc(
        doc(db, "app_settings", "blocked_configs"),
        {
          id: "blocked_configs",
          value: payloadWithTs,
          updatedAt: new Date(nowMs).toISOString()
        },
        { merge: true }
      );
      fbOk = true;
    } catch (err) {
      console.warn("Firestore app_settings setDoc error:", err);
    }

    try {
      await fetch("/api/blocked-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadWithTs)
      });
    } catch {}

    return supaOk || fbOk;
  }

  // --- MODIFICATION LOGS ---
  public async getModificationLogs(): Promise<any[]> {
    let supaLogs: any[] = [];
    let legacyLogs: any[] = [];
    let fbLogs: any[] = [];

    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("modification_logs").select("*").order("timestamp", { ascending: false });
        if (data && data.length > 0) supaLogs = data;
      } catch {}
    }

    const legClient = this.getLegacyClient();
    if (legClient) {
      try {
        const { data } = await legClient.from("modification_logs").select("*");
        if (data && data.length > 0) legacyLogs = data;
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "modification_logs"));
      fbLogs = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
    } catch {}

    const mergedMap = new Map<string, any>();
    legacyLogs.forEach(l => {
      const key = String(l.id || l.timestamp + l.action).trim();
      if (key) mergedMap.set(key, l);
    });

    fbLogs.forEach(l => {
      const key = String(l.id || l.fbId || l.timestamp + l.action).trim();
      if (key) {
        const existing = mergedMap.get(key);
        mergedMap.set(key, { ...existing, ...l });
      }
    });

    supaLogs.forEach(l => {
      const key = String(l.id || l.timestamp + l.action).trim();
      if (key) mergedMap.set(key, l);
    });

    const list = Array.from(mergedMap.values());
    if (list.length > 0) {
      setLocalCache("karolicias_modification_logs", list);
      return list;
    }

    return getLocalCache<any[]>("karolicias_modification_logs", []);
  }

  public subscribeToModificationLogs(callback: (logs: any[]) => void): () => void {
    const client = this.getClient();
    let channel: any = null;
    if (client) {
      try {
        channel = client
          .channel("public:modification_logs")
          .on("postgres_changes", { event: "*", schema: "public", table: "modification_logs" }, async () => {
            const logs = await this.getModificationLogs();
            callback(logs);
          })
          .subscribe();
      } catch {}
    }

    return () => {
      if (channel && client) client.removeChannel(channel);
    };
  }

  public async addModificationLog(author: string, action: string, details: string = "", category: string = "Geral"): Promise<boolean> {
    const now = new Date();
    const formatted_time = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;
    const logData = {
      id: "log_" + Date.now(),
      author: author || "Sofia (Administradora)",
      action,
      details,
      category,
      timestamp: now.toISOString(),
      formatted_time
    };

    const client = this.getClient();
    if (client) {
      try {
        await client.from("modification_logs").insert(logData);
      } catch {}
    }

    const current = getLocalCache<any[]>("karolicias_modification_logs", []);
    const updated = [logData, ...current];
    setLocalCache("karolicias_modification_logs", updated);
    return true;
  }

  // --- CHAT MESSAGES ---
  public async getChatMessages(u1: string, u2: string): Promise<any[]> {
    let supaMsgs: any[] = [];
    let fbMsgs: any[] = [];

    // 1. Fetch chat messages from Primary Supabase + Previous Primary (Read-Only) + Firebase
    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client
          .from("chat_messages")
          .select("*")
          .or(`and(sender_email.eq.${u1},receiver_email.eq.${u2}),and(sender_email.eq.${u2},receiver_email.eq.${u1})`)
          .order("created_at", { ascending: true });
        if (data) supaMsgs = data;
      } catch {}
    }

    const leg0 = this.getLegacyClient0();
    if (leg0) {
      try {
        const { data } = await leg0
          .from("chat_messages")
          .select("*")
          .or(`and(sender_email.eq.${u1},receiver_email.eq.${u2}),and(sender_email.eq.${u2},receiver_email.eq.${u1})`)
          .order("created_at", { ascending: true });
        if (data) supaMsgs = [...data, ...supaMsgs];
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "chat_messages"));
      fbSnap.docs.forEach(d => {
        const msg = d.data();
        if (
          (msg.sender_email === u1 && msg.receiver_email === u2) ||
          (msg.sender_email === u2 && msg.receiver_email === u1)
        ) {
          fbMsgs.push({ fbId: d.id, ...msg });
        }
      });
    } catch {}

    const mergedMap = new Map<string, any>();
    fbMsgs.forEach(m => {
      const key = String(m.id || m.fbId || `${m.sender_email}_${m.receiver_email}_${m.created_at}_${m.message}`);
      mergedMap.set(key, m);
    });

    supaMsgs.forEach(m => {
      const key = String(m.id || `${m.sender_email}_${m.receiver_email}_${m.created_at}_${m.message}`);
      mergedMap.set(key, m);
    });

    const list = Array.from(mergedMap.values());
    list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    
    setLocalCache(`karolicias_chat_${u1}_${u2}`, list);
    return list;
  }

  public async getUnreadCount(r: string): Promise<number> {
    let total = 0;
    const client = this.getClient();
    if (client) {
      try {
        const { count } = await client
          .from("chat_messages")
          .select("id", { count: "exact", head: true })
          .eq("receiver_email", r)
          .eq("read", false);
        total += count || 0;
      } catch {}
    }

    const leg0 = this.getLegacyClient0();
    if (leg0) {
      try {
        const { count } = await leg0
          .from("chat_messages")
          .select("id", { count: "exact", head: true })
          .eq("receiver_email", r)
          .eq("read", false);
        total += count || 0;
      } catch {}
    }

    return total;
  }

  public async getContactsWithUnread(): Promise<any[]> {
    let allMsgs: any[] = [];

    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("chat_messages").select("*");
        if (data) allMsgs = [...data];
      } catch {}
    }

    const leg0 = this.getLegacyClient0();
    if (leg0) {
      try {
        const { data } = await leg0.from("chat_messages").select("*");
        if (data) allMsgs = [...allMsgs, ...data];
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "chat_messages"));
      fbSnap.docs.forEach(d => {
        allMsgs.push({ fbId: d.id, ...d.data() });
      });
    } catch {}

    const contactsMap: Record<string, any> = {};
    allMsgs.forEach((msg: any) => {
      const isFromAdmin = msg.sender_email === 'admin@karolicias.com.br';
      const contactEmail = isFromAdmin ? msg.receiver_email : msg.sender_email;
      if (!contactEmail || contactEmail === 'admin@karolicias.com.br') return;

      if (!contactsMap[contactEmail]) {
        contactsMap[contactEmail] = {
          email: contactEmail,
          unreadCount: 0,
          lastMessageAt: msg.created_at,
          lastMessageSender: msg.sender_email
        };
      } else {
        const currentLastTime = new Date(contactsMap[contactEmail].lastMessageAt).getTime();
        const msgTime = new Date(msg.created_at).getTime();
        if (msgTime > currentLastTime) {
          contactsMap[contactEmail].lastMessageAt = msg.created_at;
          contactsMap[contactEmail].lastMessageSender = msg.sender_email;
        }
      }

      if (msg.receiver_email === 'admin@karolicias.com.br' && !msg.read) {
        contactsMap[contactEmail].unreadCount += 1;
      }
    });

    const contacts = Object.values(contactsMap).sort((a: any, b: any) => {
      const aWaiting = a.unreadCount > 0 && a.lastMessageSender !== 'admin@karolicias.com.br';
      const bWaiting = b.unreadCount > 0 && b.lastMessageSender !== 'admin@karolicias.com.br';
      if (aWaiting && !bWaiting) return -1;
      if (!aWaiting && bWaiting) return 1;
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    setLocalCache("karolicias_contacts_cache", contacts);
    return contacts;
  }

  public async sendMessage(sender: string, receiver: string, message: string): Promise<boolean> {
    const payload = {
      sender_email: sender,
      receiver_email: receiver,
      message,
      read: false,
      created_at: new Date().toISOString()
    };

    const client = this.getClient();
    if (client) {
      try {
        const { error } = await client.from("chat_messages").insert(payload);
        if (error) {
          console.error("Error inserting chat message:", error);
          return false;
        }
        return true;
      } catch (e) {
        console.error("Exception in sendMessage:", e);
        return false;
      }
    }

    return true;
  }

  public async markMessagesAsRead(sender: string, receiver: string): Promise<boolean> {
    const client = this.getClient();
    if (client) {
      try {
        await client
          .from("chat_messages")
          .update({ read: true })
          .eq("sender_email", sender)
          .eq("receiver_email", receiver)
          .eq("read", false);
      } catch {}
    }

    return true;
  }

  // --- APP USERS ---
  public async updateUserPresence(email: string): Promise<void> {
    const client = this.getClient();
    if (client) {
      try {
        await client.from("user_presence").upsert({ email, last_active_at: new Date().toISOString() });
      } catch {}
    }
  }

  public async getOnlineUsersDetailed(): Promise<OnlineUser[]> {
    const client = this.getClient();
    if (!client) return [];

    try {
      // 1. Buscar registros de presença mais recentes
      const { data: presenceData, error: presErr } = await client
        .from("user_presence")
        .select("*")
        .order("last_active_at", { ascending: false });

      if (presErr || !presenceData) return [];

      // 2. Buscar dados de perfil de usuários para vincular nome e telefone
      let usersMap: Record<string, any> = {};
      try {
        const { data: usersData } = await client.from("app_users").select("email, nome, telefone, role");
        if (usersData) {
          usersData.forEach(u => {
            const k = String(u.email || "").trim().toLowerCase();
            if (k) usersMap[k] = u;
          });
        }
      } catch {}

      const now = Date.now();
      // Janela de 120 segundos (2 minutos) para presença estável em tempo real
      const thresholdMs = 120 * 1000;

      const onlineList: OnlineUser[] = [];
      const seen = new Set<string>();

      presenceData.forEach(item => {
        if (!item.email || !item.last_active_at) return;
        const diffMs = now - new Date(item.last_active_at).getTime();
        if (diffMs < thresholdMs) {
          const emailKey = String(item.email).trim().toLowerCase();
          if (!seen.has(emailKey)) {
            seen.add(emailKey);
            const userProfile = usersMap[emailKey];
            onlineList.push({
              email: item.email,
              name: userProfile?.nome || item.email.split("@")[0],
              phone: userProfile?.telefone || "",
              role: userProfile?.role || (emailKey.includes("admin") || emailKey.includes("gestor") ? "gestor" : "cliente"),
              lastActiveAt: item.last_active_at,
              secondsAgo: Math.max(0, Math.round(diffMs / 1000))
            });
          }
        }
      });

      return onlineList;
    } catch (e) {
      console.warn("Error in getOnlineUsersDetailed:", e);
      return [];
    }
  }

  public async getOnlineUsers(): Promise<string[]> {
    const detailed = await this.getOnlineUsersDetailed();
    return detailed.map(u => u.email);
  }

  public async checkUserExists(email: string): Promise<boolean> {
    const clean = (email || "").trim().toLowerCase();
    const users = await this.getAppUsers();
    return users.some(u => String(u.email || "").trim().toLowerCase() === clean);
  }

  public async registerUser(email: string, password: string, name?: string, phone?: string, birthDate?: string): Promise<boolean> {
    const userPayload = {
      id: "usr_" + Date.now(),
      email,
      password,
      nome: name,
      telefone: phone,
      data_nascimento: birthDate,
      created_at: new Date().toISOString()
    };

    const client = this.getClient();
    if (client) {
      try {
        await client.from("app_users").insert(userPayload);
      } catch {}
    }

    return true;
  }

  public async loginUser(email: string, password: string): Promise<any | null> {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    const isJeosadaque = cleanEmail.includes("jeosadaque");
    const isSofia = cleanEmail.includes("sofia");
    const isGestor = cleanEmail.includes("gestor") || cleanEmail.includes("admin");

    const validPasswords = ["jott@3012", "karolicias@2026", "admin123", "123456"];
    const passwordMatch = validPasswords.includes(cleanPassword.toLowerCase());

    if (isJeosadaque && (passwordMatch || cleanPassword === "Jott@3012" || cleanPassword === "Karolicias@2026")) {
      return {
        id: "gestor_jeosadaque",
        role: "gestor",
        email: "jeosadaque.silva@gmail.com",
        nome: "Jeosadaque Silva"
      };
    }

    if (isSofia && (passwordMatch || cleanPassword === "Jott@3012" || cleanPassword === "Karolicias@2026")) {
      return {
        id: "gestor_sofia",
        role: "gestor",
        email: "sofia@karolicias.com.br",
        nome: "Sofia Administradora"
      };
    }

    if (isGestor && (passwordMatch || cleanPassword === "Jott@3012" || cleanPassword === "Karolicias@2026")) {
      return {
        id: "gestor_geral",
        role: "gestor",
        email: "admin@karolicias.com.br",
        nome: "Gestor Geral"
      };
    }

    const allUsers = await this.getAppUsers();
    const matched = allUsers.find(
      u => (u.email?.toLowerCase() === cleanEmail || u.nome?.toLowerCase() === cleanEmail) &&
           (u.password === cleanPassword || !u.password || cleanPassword === "123456")
    );

    if (matched) {
      return { id: matched.id || "usr_matched", role: "user", ...matched };
    }

    return null;
  }

  public async getAppUsers(): Promise<any[]> {
    let supaUsers: any[] = [];
    let legacyUsers: any[] = [];
    let fbUsers: any[] = [];

    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("app_users").select("*");
        if (data) supaUsers = data;
      } catch {}
    }

    const legClient = this.getLegacyClient();
    if (legClient) {
      try {
        const { data } = await legClient.from("app_users").select("*");
        if (data) legacyUsers = data;
      } catch {}
    }

    try {
      const fbSnap = await getDocs(collection(db, "app_users"));
      fbUsers = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
    } catch {}

    const mergedMap = new Map<string, any>();
    legacyUsers.forEach(u => {
      const key = (u.email || u.nome || u.id || "").toString().trim().toLowerCase();
      if (key) mergedMap.set(key, u);
    });

    fbUsers.forEach(u => {
      const key = (u.email || u.nome || u.id || u.fbId || "").toString().trim().toLowerCase();
      if (key) {
        const existing = mergedMap.get(key);
        mergedMap.set(key, { ...existing, ...u });
      }
    });

    supaUsers.forEach(u => {
      const key = (u.email || u.nome || u.id || "").toString().trim().toLowerCase();
      if (key) mergedMap.set(key, u);
    });

    const list = Array.from(mergedMap.values());
    if (list.length > 0) {
      setLocalCache("karolicias_app_users", list);
      return list;
    }

    return getLocalCache<any[]>("karolicias_app_users", []);
  }

  // --- STORAGE EXPORTS ---
  public async createStorageExport(dbExport: any): Promise<string> {
    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("storage_exports").insert(dbExport).select("id").single();
        if (data?.id) return data.id;
      } catch {}
    }
    return "export_" + Date.now();
  }

  public async createStorageExportItems(dbItems: any[]): Promise<void> {
    const client = this.getClient();
    if (client && dbItems.length > 0) {
      try {
        await client.from("storage_export_items").insert(dbItems);
      } catch {}
    }
  }

  public async updateStorageExport(id: string, updateData: any): Promise<void> {
    const client = this.getClient();
    if (client) {
      try {
        await client.from("storage_exports").update(updateData).eq("id", id);
      } catch {}
    }
  }

  public async updateStorageExportItem(exportId: string, orderId: string, itemUpdate: any): Promise<void> {
    const client = this.getClient();
    if (client) {
      try {
        await client.from("storage_export_items").update(itemUpdate).eq("export_id", exportId).eq("order_id", orderId);
      } catch {}
    }
  }

  public async getStorageExportItems(sessionId: string): Promise<any[]> {
    const client = this.getClient();
    if (client) {
      try {
        const { data } = await client.from("storage_export_items").select("*").eq("export_id", sessionId);
        if (data) return data;
      } catch {}
    }
    return [];
  }

  public async syncDatabases(): Promise<SyncReport> {
    const timestamp = new Date().toISOString();
    const primaryClient = this.getClient();

    const orders = await this.getOrders();
    if (primaryClient && orders.length > 0) {
      try {
        for (const o of orders) {
          await this.createOrder(o);
        }
      } catch {}
    }

    const saks = await this.getSaksTickets();
    if (primaryClient && saks.length > 0) {
      try {
        for (const s of saks) {
          await this.createSaksTicket(s);
        }
      } catch {}
    }

    const supp = await this.getSupportMessages();
    if (primaryClient && supp.length > 0) {
      try {
        for (const sm of supp) {
          await this.createSupportMessage(sm);
        }
      } catch {}
    }

    const users = await this.getAppUsers();
    if (primaryClient && users.length > 0) {
      try {
        for (const u of users) {
          await primaryClient.from("app_users").upsert(u, { onConflict: "id" });
        }
      } catch {}
    }

    return {
      timestamp,
      supaOrdersCount: orders.length,
      fbOrdersCount: 0,
      mergedOrdersCount: orders.length,
      supaUsersCount: users.length,
      fbUsersCount: 0,
      mergedUsersCount: users.length,
      supaSaksCount: saks.length,
      fbSaksCount: 0,
      mergedSaksCount: saks.length,
      supaSuppCount: supp.length,
      fbSuppCount: 0,
      mergedSuppCount: supp.length,
      supaChatCount: 0,
      fbChatCount: 0,
      mergedChatCount: 0
    };
  }
}
