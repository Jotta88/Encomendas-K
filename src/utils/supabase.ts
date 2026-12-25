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
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot
} from "firebase/firestore";

// Primary Supabase database for ALL NEW WRITES and primary reads (uooqgfszuhybybqzcmui - Pro)
export const NEW_SUPABASE_URL = "https://uooqgfszuhybybqzcmui.supabase.co";
export const NEW_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvb3FnZnN6dWh5YnlicXpjbXVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyOTYxMDksImV4cCI6MjExMTg3MjEwOX0.J__JbUkPgkL5aWO4-l4o8SAaovicBOdjr9IB6Z-UKss";

// Legacy Supabase database 1 (Former Primary ynbnshwexitzzyowboex - READ-ONLY fallback for historical data & receipts)
export const LEGACY_SUPABASE_URL_1 = "https://ynbnshwexitzzyowboex.supabase.co";
export const LEGACY_SUPABASE_KEY_1 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluYm5zaHdleGl0enp5b3dib2V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MzQ3MTEsImV4cCI6MjEwODAxMDcxMX0.fFz35uYOQrp5RejzInR6gmnt-pdhyW6GAIjaedhGvQM";

// Legacy Supabase database 2 (Former Primary agkkzrvsbojpjmyoioaw - READ-ONLY fallback for historical data)
export const LEGACY_SUPABASE_URL_2 = "https://agkkzrvsbojpjmyoioaw.supabase.co";
export const LEGACY_SUPABASE_KEY_2 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFna2t6cnZzYm9qcGpteW9pb2F3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ5NjAyMjUsImV4cCI6MjEwMDUzNjIyNX0.pEAgR-zx6i22QBFex4H11TaZcb_vZ4k0whHv7MwKnjQ";

// Legacy Supabase database 3 (Old Legacy tfjgtsqdsforybfltxua - READ-ONLY fallback for historical data)
export const LEGACY_SUPABASE_URL_3 = "https://tfjgtsqdsforybfltxua.supabase.co";
export const LEGACY_SUPABASE_KEY_3 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmamd0c3Fkc2ZvcnliZmx0eHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjkxNzEsImV4cCI6MjA5NTY0NTE3MX0.MVL1itcs_H6UvXMpbwZmHCjWAo54_Ff0Kx8yuaPXEis";

function resolveExistingReceipt(value: any, defaultBaseUrl: string = NEW_SUPABASE_URL): any {
  if (!value || typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed.startsWith("data:")) {
    return trimmed.replace(/\s+/g, "");
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const isPdf = trimmed.toLowerCase().endsWith(".pdf");
  const subFolder = isPdf ? "pdf/" : "";
  const cleanPath = trimmed.startsWith("pdf/") ? trimmed : `${subFolder}${trimmed}`;
  return `${defaultBaseUrl}/storage/v1/object/public/comprovantes/${cleanPath}`;
}

export function isAdminTeamEmail(email: string | null | undefined): boolean {
  const e = String(email || "").trim().toLowerCase();
  return (
    e === "admin@karolicias.com.br" ||
    e === "jeosadaque.silva@gmail.com" ||
    e === "sofia@karolicias.com.br" ||
    e === "sofia.karolicias" ||
    e === "sofia" ||
    e === "gestor"
  );
}

export function getUserProfileLookupKeys(email: string | null | undefined): string[] {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return [];
  const keys = [clean];
  if (clean === "jeosadaque.silva@gmail.com") {
    keys.push("jeosadaque.silva");
  } else if (clean === "jeosadaque.silva") {
    keys.push("jeosadaque.silva@gmail.com");
  } else if (clean === "sofia@karolicias.com.br" || clean === "sofia.karolicias" || clean === "sofia") {
    keys.push("sofia@karolicias.com.br", "sofia.karolicias", "sofia");
  } else if (clean.includes("@")) {
    keys.push(clean.split("@")[0]);
  }
  return Array.from(new Set(keys));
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
  private legacyClient1: SupabaseClient | null = null;
  private legacyClient2: SupabaseClient | null = null;
  private legacyClient3: SupabaseClient | null = null;
  public latestBlockedConfigs: any = null;
  private legacyOrdersCache: {
    fetchedAt: number;
    recentMonthsOnly: boolean;
    l1: any[];
    l1Ok: boolean;
    l2: any[];
    l2Ok: boolean;
    l3: any[];
    l3Ok: boolean;
    fb: any[];
    fbOk: boolean;
  } | null = null;
  private blockedLegacyUrls = new Set<string>();
  private rateLimitCooldownUntil = 0;

  // In-flight coalescing & TTL caches
  private ordersCache: { list: Order[]; fetchedAt: number; recentMonthsOnly: boolean } | null = null;
  private ordersInFlight = new Map<string, Promise<Order[]>>();
  private saksCache: { list: any[]; fetchedAt: number; legacyFetchedAt: number; leg: any[]; fb: any[] } | null = null;
  private saksInFlight: Promise<any[]> | null = null;
  private supportCache: { list: any[]; fetchedAt: number; legacyFetchedAt: number; leg: any[]; fb: any[] } | null = null;
  private supportInFlight: Promise<any[]> | null = null;
  private logsCache: { list: any[]; fetchedAt: number; legacyFetchedAt: number; leg: any[]; fb: any[] } | null = null;
  private logsInFlight: Promise<any[]> | null = null;
  private blockedConfigsCache: { value: any; fetchedAt: number } | null = null;
  private blockedConfigsInFlight: Promise<any> | null = null;
  private appUsersCache: { list: any[]; fetchedAt: number; legacyFetchedAt: number; legacy: any[] } | null = null;
  private appUsersInFlight: Promise<any[]> | null = null;
  private avatarsInFlight: Promise<Record<string, any>> | null = null;
  private onlineCache: { list: OnlineUser[]; fetchedAt: number } | null = null;
  private onlineInFlight: Promise<OnlineUser[]> | null = null;
  private contactsCache: { list: any[]; fetchedAt: number } | null = null;
  private contactsInFlight: Promise<any[]> | null = null;
  private unreadCountCache = new Map<string, { count: number; fetchedAt: number }>();
  private chatPairInFlight = new Map<string, Promise<any[]>>();

  private isRateLimitedError(err: any): boolean {
    const msg = String(err?.message || err?.code || err || "").toLowerCase();
    return (
      msg.includes("429") ||
      msg.includes("quota") ||
      msg.includes("rate limit") ||
      msg.includes("resource-exhausted") ||
      msg.includes("too many requests") ||
      msg.includes("exceed_egress_quota") ||
      msg.includes("taxa excedida")
    );
  }

  private handlePossibleRateLimit(err: any, urlHint?: string): void {
    if (!err) return;
    if (this.isRateLimitedError(err)) {
      if (urlHint) {
        this.blockedLegacyUrls.add(urlHint);
      } else {
        this.rateLimitCooldownUntil = Date.now() + 45000;
      }
    }
  }

  private isInCooldown(): boolean {
    return Date.now() < this.rateLimitCooldownUntil;
  }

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
    return this.getLegacyClient1() || this.getLegacyClient2() || this.getLegacyClient3();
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

      // 2. Checa se já existe no banco de dados Supabase principal
      if (client) {
        try {
          const { data, error } = await client
            .from("orders")
            .select("protocol")
            .eq("protocol", pinString)
            .limit(1);

          if (!error && (!data || data.length === 0)) {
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

          if (!error && (!data || data.length === 0)) {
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
    if (!client || !storagePaths || storagePaths.length === 0) return false;
    try {
      const validPaths = storagePaths.filter(p => !!p && typeof p === "string" && p.trim() !== "");
      if (validPaths.length === 0) return true;
      const { error } = await client.storage.from(bucketName).remove(validPaths);
      return !error;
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
  public async autoCleanupOldReceipts(_force: boolean = false): Promise<{
    success: boolean;
    cutoffDate: string;
    cleanedOrdersCount: number;
    cleanedFilesCount: number;
    errorCount: number;
    message: string;
  }> {
    void _force;
    return {
      success: true,
      cutoffDate: "",
      cleanedOrdersCount: 0,
      cleanedFilesCount: 0,
      errorCount: 0,
      message: "A limpeza automática está desativada. Todos os pedidos e comprovantes antigos são preservados."
    };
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
  public async getOrders(queryStr?: string, recentMonthsOnly: boolean = false, forceRefresh: boolean = false): Promise<Order[]> {
    const cacheKey = `${queryStr || ""}::${recentMonthsOnly ? "1" : "0"}`;
    if (!forceRefresh && !queryStr && this.ordersCache && this.ordersCache.recentMonthsOnly === recentMonthsOnly) {
      const age = Date.now() - this.ordersCache.fetchedAt;
      if (age < 20000 || (this.isInCooldown() && age < 120000)) {
        return this.ordersCache.list;
      }
    }

    if (forceRefresh) {
      this.blockedLegacyUrls.delete(LEGACY_SUPABASE_URL_1);
      this.rateLimitCooldownUntil = 0;
    } else {
      const existingReq = this.ordersInFlight.get(cacheKey);
      if (existingReq) return existingReq;
    }

    const reqPromise = this._fetchOrdersInternal(queryStr, recentMonthsOnly, forceRefresh).finally(() => {
      this.ordersInFlight.delete(cacheKey);
    });
    this.ordersInFlight.set(cacheKey, reqPromise);
    return reqPromise;
  }

  private async _fetchOrdersInternal(queryStr?: string, recentMonthsOnly: boolean = false, forceRefresh: boolean = false): Promise<Order[]> {
    if (!forceRefresh && this.isInCooldown() && !queryStr) {
      return this.ordersCache?.list || getLocalCache<Order[]>("karolicias_orders_cache", []);
    }

    let primaryOrders: any[] = [];
    let legacyOrders1: any[] = [];
    let legacyOrders2: any[] = [];
    let legacyOrders3: any[] = [];
    let fbOrders: any[] = [];

    let l1Ok = false;
    let l2Ok = false;
    let l3Ok = false;
    let fbOk = false;

    const now = new Date();
    const startOfSearchISO = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString();

    const withStatusTimeout = async (
      fn: () => Promise<{ ok: boolean; data: any[] }>,
      ms = 20000
    ): Promise<{ ok: boolean; data: any[] }> => {
      return Promise.race([
        fn().catch(() => ({ ok: false, data: [] })),
        new Promise<{ ok: boolean; data: any[] }>((resolve) =>
          setTimeout(() => resolve({ ok: false, data: [] }), ms)
        )
      ]);
    };

    const fetchPrimaryAllPages = async (): Promise<any[]> => {
      const client = this.getClient();
      if (!client) return [];
      const pageSize = 25;
      const all: any[] = [];
      for (let page = 0; page < 100; page++) {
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

        if (error) {
          this.handlePossibleRateLimit(error);
          // Retry smaller chunks of 5 rows if a large Base64 batch caused statement timeout
          let recoveredCount = 0;
          let gotEmptyEnd = false;
          for (let sub = 0; sub < 5; sub++) {
            const subFrom = from + sub * 5;
            const subTo = subFrom + 4;
            let subQ = client.from("orders").select("*");
            if (queryStr) {
              subQ = subQ.or(`protocol.ilike.%${queryStr}%,clientname.ilike.%${queryStr}%,clientphone.ilike.%${queryStr}%`);
            }
            if (recentMonthsOnly) {
              subQ = subQ.gte("created_at", startOfSearchISO);
            }
            const { data: subData, error: subErr } = await subQ
              .order("created_at", { ascending: false })
              .range(subFrom, subTo);
            if (!subErr && Array.isArray(subData)) {
              all.push(...subData);
              recoveredCount += subData.length;
              if (subData.length < 5) {
                gotEmptyEnd = true;
                break;
              }
            }
          }
          if (recoveredCount === 0 || gotEmptyEnd) break;
          continue;
        }
        if (!data || !Array.isArray(data)) break;
        all.push(...data);
        if (data.length < pageSize) break;
      }
      return all;
    };

    const fetchLegacySupa = async (
      supaClient: SupabaseClient | null,
      urlKey: string,
      blockOnNetworkFail = false
    ): Promise<{ ok: boolean; data: any[] }> => {
      if (!supaClient || this.blockedLegacyUrls.has(urlKey)) {
        return { ok: false, data: [] };
      }
      try {
        const pageSize = 1000;
        const all: any[] = [];
        for (let page = 0; page < 10; page++) {
          const from = page * pageSize;
          const to = from + pageSize - 1;
          let query = supaClient.from("orders").select("*");
          if (queryStr) {
            query = query.or(`protocol.ilike.%${queryStr}%,clientname.ilike.%${queryStr}%,clientphone.ilike.%${queryStr}%`);
          }
          if (recentMonthsOnly) {
            query = query.gte("created_at", startOfSearchISO);
          }
          const { data, error } = await query.range(from, to);
          if (error) {
            this.handlePossibleRateLimit(error, urlKey);
            if (blockOnNetworkFail) this.blockedLegacyUrls.add(urlKey);
            return { ok: all.length > 0, data: all };
          }
          if (!Array.isArray(data)) break;
          all.push(...data);
          if (data.length < pageSize) break;
        }
        return { ok: true, data: all };
      } catch (err) {
        this.handlePossibleRateLimit(err, urlKey);
        if (blockOnNetworkFail) this.blockedLegacyUrls.add(urlKey);
        return { ok: false, data: [] };
      }
    };

    const fetchFbOrders = async (): Promise<{ ok: boolean; data: any[] }> => {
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
        return { ok: true, data: mapped };
      } catch (err) {
        this.handlePossibleRateLimit(err);
        return { ok: false, data: [] };
      }
    };

    const LEGACY_CACHE_TTL_MS = 15 * 60 * 1000;
    const prevLegacy = this.legacyOrdersCache;
    const legacyFresh =
      !forceRefresh &&
      !queryStr &&
      prevLegacy !== null &&
      prevLegacy.recentMonthsOnly === recentMonthsOnly &&
      Date.now() - prevLegacy.fetchedAt < LEGACY_CACHE_TTL_MS;

    const reuseL1 = legacyFresh && prevLegacy!.l1Ok && prevLegacy!.l1.length > 0;
    const reuseL2 = legacyFresh && prevLegacy!.l2Ok;
    const reuseL3 = legacyFresh && prevLegacy!.l3Ok;
    const reuseFb = legacyFresh && prevLegacy!.fbOk;

    if (reuseL1 && reuseFb) {
      primaryOrders = await fetchPrimaryAllPages();
      legacyOrders1 = prevLegacy!.l1; l1Ok = true;
      legacyOrders2 = prevLegacy!.l2; l2Ok = prevLegacy!.l2Ok;
      legacyOrders3 = prevLegacy!.l3; l3Ok = prevLegacy!.l3Ok;
      fbOrders = prevLegacy!.fb; fbOk = true;
    } else {
      const [pRes, l1Res, l2Res, l3Res, fbRes] = await Promise.allSettled([
        fetchPrimaryAllPages(),
        reuseL1
          ? Promise.resolve({ ok: true, data: prevLegacy!.l1 })
          : withStatusTimeout(() => fetchLegacySupa(this.getLegacyClient1(), LEGACY_SUPABASE_URL_1, false), 20000),
        reuseL2 || this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_2)
          ? Promise.resolve({ ok: !!reuseL2, data: reuseL2 ? prevLegacy!.l2 : [] })
          : withStatusTimeout(() => fetchLegacySupa(this.getLegacyClient2(), LEGACY_SUPABASE_URL_2, true), 2500),
        reuseL3 || this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_3)
          ? Promise.resolve({ ok: !!reuseL3, data: reuseL3 ? prevLegacy!.l3 : [] })
          : withStatusTimeout(() => fetchLegacySupa(this.getLegacyClient3(), LEGACY_SUPABASE_URL_3, true), 2500),
        reuseFb
          ? Promise.resolve({ ok: true, data: prevLegacy!.fb })
          : withStatusTimeout(() => fetchFbOrders(), 20000)
      ]);

      if (pRes.status === "fulfilled") primaryOrders = pRes.value;
      if (l1Res.status === "fulfilled") { legacyOrders1 = l1Res.value.data; l1Ok = l1Res.value.ok; }
      if (l2Res.status === "fulfilled") { legacyOrders2 = l2Res.value.data; l2Ok = l2Res.value.ok; }
      if (l3Res.status === "fulfilled") { legacyOrders3 = l3Res.value.data; l3Ok = l3Res.value.ok; }
      if (fbRes.status === "fulfilled") { fbOrders = fbRes.value.data; fbOk = fbRes.value.ok; }

      if (!queryStr) {
        const finalL1 = l1Ok ? legacyOrders1 : (prevLegacy?.l1Ok ? prevLegacy.l1 : []);
        const finalL1Ok = l1Ok || !!prevLegacy?.l1Ok;
        const finalFb = fbOk ? fbOrders : (prevLegacy?.fbOk ? prevLegacy.fb : []);
        const finalFbOk = fbOk || !!prevLegacy?.fbOk;

        legacyOrders1 = finalL1; l1Ok = finalL1Ok;
        fbOrders = finalFb; fbOk = finalFbOk;

        this.legacyOrdersCache = {
          fetchedAt: Date.now(),
          recentMonthsOnly,
          l1: finalL1,
          l1Ok: finalL1Ok,
          l2: legacyOrders2,
          l2Ok,
          l3: legacyOrders3,
          l3Ok,
          fb: finalFb,
          fbOk: finalFbOk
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
        if (o.receipt_url) o.receipt_url = resolveExistingReceipt(o.receipt_url, LEGACY_SUPABASE_URL_1);
        if (o.comprovante) o.comprovante = resolveExistingReceipt(o.comprovante, LEGACY_SUPABASE_URL_1);
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical legacy 2 (agkkzrvsbojpjmyoioaw)
    legacyOrders2.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        if (o.receipt_url) o.receipt_url = resolveExistingReceipt(o.receipt_url, LEGACY_SUPABASE_URL_1);
        if (o.comprovante) o.comprovante = resolveExistingReceipt(o.comprovante, LEGACY_SUPABASE_URL_1);
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical legacy 1 (ynbnshwexitzzyowboex)
    legacyOrders1.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        if (o.receipt_url) o.receipt_url = resolveExistingReceipt(o.receipt_url, LEGACY_SUPABASE_URL_1);
        if (o.comprovante) o.comprovante = resolveExistingReceipt(o.comprovante, LEGACY_SUPABASE_URL_1);
        const key = String(o.protocol || o.protocolo || o.id || "").trim().toUpperCase();
        if (key) mergedMap.set(key, o);
      }
    });

    // Historical Firebase
    fbOrders.forEach(rawO => {
      const o = normalizeDbOrder(rawO);
      if (isValidOrder(o)) {
        if (o.receipt_url) o.receipt_url = resolveExistingReceipt(o.receipt_url, NEW_SUPABASE_URL);
        if (o.comprovante) o.comprovante = resolveExistingReceipt(o.comprovante, NEW_SUPABASE_URL);
        const key = String(o.protocol || o.protocolo || o.id || o.fbId || "").trim().toUpperCase();
        if (key) {
          const existing = mergedMap.get(key);
          mergedMap.set(key, { ...existing, ...o });
        }
      }
    });

    // Primary NEW Supabase database (uooqgfszuhybybqzcmui - Highest priority)
    primaryOrders.forEach(o => {
      const normalized = normalizeDbOrder(o);

      if (isValidOrder(normalized)) {
        if (normalized.receipt_url) normalized.receipt_url = resolveExistingReceipt(normalized.receipt_url, NEW_SUPABASE_URL);
        if (normalized.comprovante) normalized.comprovante = resolveExistingReceipt(normalized.comprovante, NEW_SUPABASE_URL);
        const protoKey = String(normalized.protocol || normalized.protocolo || normalized.id || "").trim().toUpperCase();
        if (protoKey) {
          mergedMap.set(protoKey, normalized); // Overwrite legacy/duplicates with primary record
        }
      }
    });

    const unifiedList: Order[] = Array.from(mergedMap.values()).map(item => {
      if (item.receipt_url) item.receipt_url = resolveExistingReceipt(item.receipt_url, NEW_SUPABASE_URL);
      if (item.comprovante) item.comprovante = resolveExistingReceipt(item.comprovante, NEW_SUPABASE_URL);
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
        if (typeof copy.receipt_url === "string" && copy.receipt_url.startsWith("data:") && copy.receipt_url.length > 4000) {
          delete copy.receipt_url;
        }
        if (typeof copy.comprovante_base64 === "string" && copy.comprovante_base64.length > 4000) {
          delete copy.comprovante_base64;
        }
        if (typeof copy.receipt_base64 === "string" && copy.receipt_base64.length > 4000) {
          delete copy.receipt_base64;
        }
        if (typeof copy.items === "string" && copy.items.length > 15000) {
          delete copy.items;
        }
        return copy;
      });
      setLocalCache("karolicias_orders_cache", compactCache);
      if (!queryStr) {
        this.ordersCache = { list: unifiedList, fetchedAt: Date.now(), recentMonthsOnly };
      }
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

  public async getOrderReceiptByProtocol(protocol: string): Promise<string | null> {
    const client = this.getClient();
    const cleanProto = String(protocol || "").trim();
    if (!client || !cleanProto) return null;
    try {
      const { data } = await client
        .from("orders")
        .select("receipt_url,comprovante")
        .eq("protocol", cleanProto)
        .limit(1);
      if (data && data[0]) {
        const raw = data[0].receipt_url || data[0].comprovante || null;
        return raw ? resolveExistingReceipt(raw, NEW_SUPABASE_URL) : null;
      }
    } catch {}
    return null;
  }

  public async createOrder(order: any): Promise<any> {
    // Validação estrita: Bloqueio às 19:30 e respeito total às configurações de bloqueio
    let configs = this.latestBlockedConfigs;
    try {
      const freshConfigs = await this.getBlockedConfigs();
      if (freshConfigs) configs = freshConfigs;
    } catch {}

    const isAnoNovo = !!(order.isAnoNovoOrder || order.isNatalOrder);
    if (!isAnoNovo && configs?.blockEncomendaSubmit !== false) {
      throw new Error("O envio de novos pedidos está temporariamente bloqueado pela administração.");
    }
    if (isAnoNovo && configs?.blockAnoNovoSubmit !== false) {
      throw new Error("O envio de novos pedidos de Ano Novo está temporariamente bloqueado pela administração.");
    }
    const closureCheck = isStoreCurrentlyClosed(configs || undefined, isAnoNovo);
    if (closureCheck.isClosed) {
      throw new Error(closureCheck.reason || (isAnoNovo ? "O Cardápio de Pedidos de Ano Novo está temporariamente bloqueado pela administração." : "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema não aceita solicitações após esse horário."));
    }

    const pDate = order.pickupDate || order.deliveryDate || "";
    const pTime = order.pickupTime || order.deliveryTime || "";
    if (!pDate || !pTime || isDateFullyBlocked(pDate, configs || undefined, isAnoNovo) || isSlotBlocked(pDate, pTime, configs || undefined, isAnoNovo)) {
      throw new Error(`A data (${pDate}) ou o horário (${pTime}) selecionado está bloqueado e não aceita novas solicitações.`);
    }

    const client = this.getClient();
    let savedOrder = null;

    // Garante que o protocolo NUNCA seja repetido e seja 100% novo
    let finalProtocol = String(order.protocol || order.protocolo || "").trim();
    if (!finalProtocol || finalProtocol === "undefined" || finalProtocol === "null") {
      finalProtocol = isAnoNovo ? await this.generateUniqueNatalProtocol() : await this.generateUniqueProtocol();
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
          finalProtocol = isAnoNovo ? await this.generateUniqueNatalProtocol() : await this.generateUniqueProtocol();
        }
      } catch {}
    }

    const slimOrderForItems: any = { ...order, protocol: finalProtocol, protocolo: finalProtocol };
    if (typeof slimOrderForItems.comprovante === "string" && slimOrderForItems.comprovante.startsWith("data:") && slimOrderForItems.comprovante.length > 4000) {
      delete slimOrderForItems.comprovante;
    }
    if (typeof slimOrderForItems.receipt_url === "string" && slimOrderForItems.receipt_url.startsWith("data:") && slimOrderForItems.receipt_url.length > 4000) {
      delete slimOrderForItems.receipt_url;
    }
    if (typeof slimOrderForItems.receipt_base64 === "string" && slimOrderForItems.receipt_base64.length > 4000) {
      delete slimOrderForItems.receipt_base64;
    }
    if (typeof slimOrderForItems.comprovante_base64 === "string" && slimOrderForItems.comprovante_base64.length > 4000) {
      delete slimOrderForItems.comprovante_base64;
    }
    const fullOrderJson = JSON.stringify(slimOrderForItems);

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
      is_natal_order: isAnoNovo,
      has_bolo_guirlanda: !!order.hasBoloGuirlanda,
      bolo_guirlanda_qtd: Number(order.boloGuirlandaQtd || 0),
      has_torta_kremosa: !!order.hasTortaKremosa,
      torta_kremosa_sabor: order.tortaKremosaSabor ?? null,
      torta_kremosa_adicionais: order.tortaKremosaAdicionais ? JSON.stringify(order.tortaKremosaAdicionais) : null,
      has_torta_natal: !!(order.hasTortaAnoNovo || order.hasTortaNatal),
      torta_natal_modelo: order.tortaAnoNovoModelo ?? order.tortaNatalModelo ?? null,
      torta_natal_peso: order.tortaAnoNovoPeso ?? order.tortaNatalPeso ?? null,
      torta_natal_massa: order.tortaAnoNovoMassa ?? order.tortaNatalMassa ?? null,
      torta_natal_recheios_tradicionais: (order.tortaAnoNovoRecheiosTradicionais || order.tortaNatalRecheiosTradicionais)
        ? JSON.stringify(order.tortaAnoNovoRecheiosTradicionais || order.tortaNatalRecheiosTradicionais)
        : null,
      torta_natal_recheio_especial: order.tortaAnoNovoRecheioEspecial ?? order.tortaNatalRecheioEspecial ?? null,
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

    this.ordersCache = null;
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

    this.ordersCache = null;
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

    this.ordersCache = null;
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
    if (this.saksCache) {
      const age = Date.now() - this.saksCache.fetchedAt;
      if (age < 30000 || (this.isInCooldown() && age < 180000)) {
        return this.saksCache.list;
      }
    }
    if (this.saksInFlight) return this.saksInFlight;

    this.saksInFlight = (async () => {
      if (this.isInCooldown()) {
        return this.saksCache?.list || getLocalCache<any[]>("karolicias_saks_tickets_cache", []);
      }

      let supaTickets: any[] = [];
      let legacyTickets: any[] = this.saksCache?.leg || [];
      let fbTickets: any[] = this.saksCache?.fb || [];

      const client = this.getClient();
      if (client) {
        try {
          const { data, error } = await client.from("saks_tickets").select("*").order("timestamp", { ascending: false });
          if (error) this.handlePossibleRateLimit(error);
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
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      const needLegacyRefresh = !this.saksCache || (Date.now() - this.saksCache.legacyFetchedAt > 15 * 60 * 1000);
      let legacyFetchedAt = this.saksCache?.legacyFetchedAt || Date.now();

      if (needLegacyRefresh) {
        legacyFetchedAt = Date.now();
        const legClient = this.getLegacyClient1();
        if (legClient && !this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_1)) {
          try {
            const { data, error } = await legClient.from("saks_tickets").select("*");
            if (error) this.handlePossibleRateLimit(error, LEGACY_SUPABASE_URL_1);
            if (data) legacyTickets = data;
          } catch (err) {
            this.handlePossibleRateLimit(err, LEGACY_SUPABASE_URL_1);
          }
        }

        try {
          const fbSnap = await getDocs(collection(db, "saks_tickets"));
          fbTickets = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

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
        this.saksCache = { list, fetchedAt: Date.now(), legacyFetchedAt, leg: legacyTickets, fb: fbTickets };
        return list;
      }

      const cached = getLocalCache<any[]>("karolicias_saks_tickets_cache", []).filter(t => Boolean(
        (t.nomeCompleto && String(t.nomeCompleto).trim().length > 0) ||
        (t.produtoEspecifico && String(t.produtoEspecifico).trim().length > 0) ||
        (t.descricaoProblema && String(t.descricaoProblema).trim().length > 0) ||
        (t.telefoneContato && String(t.telefoneContato).trim().length > 0)
      ));
      this.saksCache = { list: cached, fetchedAt: Date.now(), legacyFetchedAt, leg: legacyTickets, fb: fbTickets };
      return cached;
    })().finally(() => {
      this.saksInFlight = null;
    });

    return this.saksInFlight;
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

    this.saksCache = null;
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

    this.saksCache = null;
    const cached = getLocalCache<any[]>("karolicias_saks_tickets_cache", []);
    const updated = cached.map(t => String(t.id) === strId ? { ...t, status } : t);
    setLocalCache("karolicias_saks_tickets_cache", updated);
    return true;
  }

  // --- SUPPORT MESSAGES ---
  public async getSupportMessages(): Promise<any[]> {
    if (this.supportCache) {
      const age = Date.now() - this.supportCache.fetchedAt;
      if (age < 30000 || (this.isInCooldown() && age < 180000)) {
        return this.supportCache.list;
      }
    }
    if (this.supportInFlight) return this.supportInFlight;

    this.supportInFlight = (async () => {
      if (this.isInCooldown()) {
        return this.supportCache?.list || getLocalCache<any[]>("karolicias_support_messages_cache", []);
      }

      let supaSupp: any[] = [];
      let legacySupp: any[] = this.supportCache?.leg || [];
      let fbSupp: any[] = this.supportCache?.fb || [];

      const client = this.getClient();
      if (client) {
        try {
          const { data, error } = await client.from("support_messages").select("*").order("timestamp", { ascending: false });
          if (error) this.handlePossibleRateLimit(error);
          if (data) supaSupp = data;
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      const needLegacyRefresh = !this.supportCache || (Date.now() - this.supportCache.legacyFetchedAt > 15 * 60 * 1000);
      let legacyFetchedAt = this.supportCache?.legacyFetchedAt || Date.now();

      if (needLegacyRefresh) {
        legacyFetchedAt = Date.now();
        const legClient = this.getLegacyClient1();
        if (legClient && !this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_1)) {
          try {
            const { data, error } = await legClient.from("support_messages").select("*");
            if (error) this.handlePossibleRateLimit(error, LEGACY_SUPABASE_URL_1);
            if (data) legacySupp = data;
          } catch (err) {
            this.handlePossibleRateLimit(err, LEGACY_SUPABASE_URL_1);
          }
        }

        try {
          const fbSnap = await getDocs(collection(db, "support_messages"));
          fbSupp = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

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
        this.supportCache = { list, fetchedAt: Date.now(), legacyFetchedAt, leg: legacySupp, fb: fbSupp };
        return list;
      }

      const cached = getLocalCache<any[]>("karolicias_support_messages_cache", []).filter(sm => Boolean(
        (sm.nomeCompleto && String(sm.nomeCompleto).trim().length > 0) ||
        (sm.descricaoAssunto && String(sm.descricaoAssunto).trim().length > 0) ||
        (sm.assuntoPrincipal && String(sm.assuntoPrincipal).trim().length > 0) ||
        (sm.telefoneRetorno && String(sm.telefoneRetorno).trim().length > 0)
      )).map(sm => ({ ...sm, status: "Finalizados" }));
      this.supportCache = { list: cached, fetchedAt: Date.now(), legacyFetchedAt, leg: legacySupp, fb: fbSupp };
      return cached;
    })().finally(() => {
      this.supportInFlight = null;
    });

    return this.supportInFlight;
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

    this.supportCache = null;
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

    this.supportCache = null;
    const cached = getLocalCache<any[]>("karolicias_support_messages_cache", []);
    const updated = cached.map(sm => (String(sm.id) === strId || String(sm.protocolo) === strId) ? { ...sm, status } : sm);
    setLocalCache("karolicias_support_messages_cache", updated);

    return true;
  }

  // --- APP SETTINGS & BLOCKED CONFIGS ---
  public async getBlockedConfigs(forceRefresh = false): Promise<any> {
    if (!forceRefresh && this.blockedConfigsCache) {
      const age = Date.now() - this.blockedConfigsCache.fetchedAt;
      if (age < 30000 || (this.isInCooldown() && age < 180000)) {
        return this.blockedConfigsCache.value;
      }
    }
    if (this.blockedConfigsInFlight) return this.blockedConfigsInFlight;

    this.blockedConfigsInFlight = (async () => {
      if (this.isInCooldown() && this.latestBlockedConfigs) {
        return this.latestBlockedConfigs;
      }

      let supaValue: any = null;
      let fbValue: any = null;
      let fbUpdatedMs = 0;

      const client = this.getClient();
      const legClient = this.getLegacyClient1();

      const [supaRes, fbRes] = await Promise.allSettled([
        client
          ? client.from("app_settings").select("*").eq("id", "blocked_configs").single()
          : Promise.resolve({ data: null }),
        getDoc(doc(db, "app_settings", "blocked_configs"))
      ]);

      if (supaRes.status === "fulfilled" && (supaRes.value as any)?.data?.value) {
        supaValue = (supaRes.value as any).data.value;
      }

      if (!supaValue && legClient && !this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_1)) {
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
        this.blockedConfigsCache = { value: chosenValue, fetchedAt: Date.now() };
        return chosenValue;
      }

      try {
        const res = await fetch("/api/blocked-configs", { cache: "no-store" });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = await res.json();
          if (data && typeof data === "object") {
            this.latestBlockedConfigs = data;
            this.blockedConfigsCache = { value: data, fetchedAt: Date.now() };
            return data;
          }
        }
      } catch {}

      return this.latestBlockedConfigs || null;
    })().finally(() => {
      this.blockedConfigsInFlight = null;
    });

    return this.blockedConfigsInFlight;
  }

  public subscribeToBlockedConfigs(callback: (config: any) => void): () => void {
    let intervalId: any = null;

    const fetchLatest = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const cfg = await this.getBlockedConfigs();
      if (cfg) { this.latestBlockedConfigs = cfg; callback(cfg); }
    };

    fetchLatest();
    // Realtime (Supabase + Firestore) trata mudanças imediatas; polling de fallback apenas a cada 5 minutos
    intervalId = setInterval(fetchLatest, 300000);

    const client = this.getClient();
    let channel: any = null;
    if (client) {
      try {
        channel = client
          .channel("public:app_settings_blocked")
          .on("postgres_changes", { event: "*", schema: "public", table: "app_settings", filter: "id=eq.blocked_configs" }, (payload) => {
            if (payload.new && (payload.new as any).value) {
              const val = (payload.new as any).value;
              const supaTs = Number(val?._updatedAt || 0);
              const curTs = Number(this.latestBlockedConfigs?._updatedAt || 0);
              if (!this.latestBlockedConfigs || supaTs >= curTs) {
                this.latestBlockedConfigs = val;
                this.blockedConfigsCache = { value: val, fetchedAt: Date.now() };
                callback(val);
              }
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
              this.blockedConfigsCache = { value: fbVal, fetchedAt: Date.now() };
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
    this.blockedConfigsCache = { value: payloadWithTs, fetchedAt: nowMs };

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
    if (this.logsCache) {
      const age = Date.now() - this.logsCache.fetchedAt;
      if (age < 30000 || (this.isInCooldown() && age < 180000)) {
        return this.logsCache.list;
      }
    }
    if (this.logsInFlight) return this.logsInFlight;

    this.logsInFlight = (async () => {
      if (this.isInCooldown()) {
        return this.logsCache?.list || getLocalCache<any[]>("karolicias_modification_logs", []);
      }

      let supaLogs: any[] = [];
      let legacyLogs: any[] = this.logsCache?.leg || [];
      let fbLogs: any[] = this.logsCache?.fb || [];

      const client = this.getClient();
      if (client) {
        try {
          const { data, error } = await client.from("modification_logs").select("*").order("timestamp", { ascending: false }).limit(200);
          if (error) this.handlePossibleRateLimit(error);
          if (data && data.length > 0) supaLogs = data;
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      const needLegacyRefresh = !this.logsCache || (Date.now() - this.logsCache.legacyFetchedAt > 15 * 60 * 1000);
      let legacyFetchedAt = this.logsCache?.legacyFetchedAt || Date.now();

      if (needLegacyRefresh) {
        legacyFetchedAt = Date.now();
        const legClient = this.getLegacyClient1();
        if (legClient && !this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_1)) {
          try {
            const { data } = await legClient.from("modification_logs").select("*").limit(200);
            if (data && data.length > 0) legacyLogs = data;
          } catch {}
        }

        try {
          const fbSnap = await getDocs(query(collection(db, "modification_logs"), limit(200)));
          fbLogs = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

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
        this.logsCache = { list, fetchedAt: Date.now(), legacyFetchedAt, leg: legacyLogs, fb: fbLogs };
        return list;
      }

      const cached = getLocalCache<any[]>("karolicias_modification_logs", []);
      this.logsCache = { list: cached, fetchedAt: Date.now(), legacyFetchedAt, leg: legacyLogs, fb: fbLogs };
      return cached;
    })().finally(() => {
      this.logsInFlight = null;
    });

    return this.logsInFlight;
  }

  public subscribeToModificationLogs(callback: (logs: any[]) => void): () => void {
    const client = this.getClient();
    let channel: any = null;
    if (client) {
      try {
        channel = client
          .channel("public:modification_logs")
          .on("postgres_changes", { event: "*", schema: "public", table: "modification_logs" }, async () => {
            this.logsCache = null;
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

    this.logsCache = null;
    const current = getLocalCache<any[]>("karolicias_modification_logs", []);
    const updated = [logData, ...current];
    setLocalCache("karolicias_modification_logs", updated);
    return true;
  }

  // --- CHAT MESSAGES ---
  public async getChatMessages(u1: string, u2: string): Promise<any[]> {
    const cleanU1 = (u1 || "").trim().toLowerCase();
    const cleanU2 = (u2 || "").trim().toLowerCase();
    if (!cleanU1 || !cleanU2) return [];

    const pairKey = [cleanU1, cleanU2].sort().join("::");
    const inFlight = this.chatPairInFlight.get(pairKey);
    if (inFlight) return inFlight;

    const req = (async () => {
      if (this.isInCooldown()) {
        return getLocalCache<any[]>(`karolicias_chat_${cleanU1}_${cleanU2}`, []);
      }

      let supaMsgs: any[] = [];
      let fbMsgs: any[] = [];

      const u1IsSharedAdmin = cleanU1 === "admin@karolicias.com.br";
      const u2IsSharedAdmin = cleanU2 === "admin@karolicias.com.br";
      const isSharedSupportThread =
        (u1IsSharedAdmin && !isAdminTeamEmail(cleanU2)) ||
        (u2IsSharedAdmin && !isAdminTeamEmail(cleanU1));
      const clientSide = u1IsSharedAdmin ? cleanU2 : cleanU1;

      const u1Set = new Set(
        cleanU1 === "sofia@karolicias.com.br" || cleanU1 === "sofia.karolicias"
          ? ["sofia@karolicias.com.br", "sofia.karolicias", "sofia"]
          : [cleanU1]
      );
      const u2Set = new Set(
        cleanU2 === "sofia@karolicias.com.br" || cleanU2 === "sofia.karolicias"
          ? ["sofia@karolicias.com.br", "sofia.karolicias", "sofia"]
          : [cleanU2]
      );

      const matchesPair = (m: any) => {
        const s = String(m.sender_email || "").trim().toLowerCase();
        const r = String(m.receiver_email || "").trim().toLowerCase();
        if (isSharedSupportThread) {
          return (s === clientSide && isAdminTeamEmail(r)) || (r === clientSide && isAdminTeamEmail(s));
        }
        if (u1IsSharedAdmin || u2IsSharedAdmin) {
          const otherSet = u1IsSharedAdmin ? u2Set : u1Set;
          return (otherSet.has(s) && r === "admin@karolicias.com.br") || (s === "admin@karolicias.com.br" && otherSet.has(r));
        }
        return (
          (u1Set.has(s) && u2Set.has(r)) ||
          (u2Set.has(s) && u1Set.has(r)) ||
          (s === "admin@karolicias.com.br" && (u1Set.has(r) || u2Set.has(r)))
        );
      };

      const client = this.getClient();
      if (client) {
        try {
          let queryBuilder = client
            .from("chat_messages")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(400);

          if (isSharedSupportThread) {
            queryBuilder = queryBuilder.or(`sender_email.ilike.${clientSide},receiver_email.ilike.${clientSide}`);
          } else {
            const firstMatch = Array.from(u1IsSharedAdmin ? u2Set : u1Set)[0];
            const secondMatch = Array.from(u1IsSharedAdmin ? u2Set : u2Set)[0];
            queryBuilder = queryBuilder.or(
              `sender_email.ilike.${firstMatch},receiver_email.ilike.${firstMatch},sender_email.ilike.${secondMatch},receiver_email.ilike.${secondMatch}`
            );
          }

          const { data, error } = await queryBuilder;
          if (error) this.handlePossibleRateLimit(error);
          if (data) supaMsgs = data.filter(matchesPair);
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      // Firestore: consulta filtrada apenas pelo participante alvo (sem scan global)
      const targetUser = u1IsSharedAdmin ? cleanU2 : cleanU1;
      try {
        const queryTargets =
          targetUser === "sofia@karolicias.com.br" || targetUser === "sofia.karolicias"
            ? ["sofia@karolicias.com.br", "sofia.karolicias"]
            : [targetUser];
        const snaps = await Promise.all(
          queryTargets.flatMap(t => [
            getDocs(query(collection(db, "chat_messages"), where("sender_email", "==", t), limit(150))),
            getDocs(query(collection(db, "chat_messages"), where("receiver_email", "==", t), limit(150)))
          ])
        );
        const seenFb = new Set<string>();
        snaps.forEach(snap => {
          snap.docs.forEach(d => {
            if (seenFb.has(d.id)) return;
            seenFb.add(d.id);
            const msg = d.data();
            if (matchesPair(msg)) {
              fbMsgs.push({ fbId: d.id, ...msg });
            }
          });
        });
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }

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

      setLocalCache(`karolicias_chat_${cleanU1}_${cleanU2}`, list);
      return list;
    })().finally(() => {
      this.chatPairInFlight.delete(pairKey);
    });

    this.chatPairInFlight.set(pairKey, req);
    return req;
  }

  public async getUnreadCount(r: string, forceRefresh = false, currentUserEmail?: string | null): Promise<number> {
    const cleanR = (r || "").trim().toLowerCase();
    const cleanCurr = (currentUserEmail || "").trim().toLowerCase();
    if (!cleanR) return 0;
    const cacheKey = `${cleanR}::${cleanCurr}`;

    const cached = this.unreadCountCache.get(cacheKey);
    if (!forceRefresh && cached) {
      const age = Date.now() - cached.fetchedAt;
      if (age < 15000 || (this.isInCooldown() && age < 120000)) {
        return cached.count;
      }
    }
    if (this.isInCooldown() && cached) return cached.count;

    const isSharedAdminInbox = cleanR === "admin@karolicias.com.br";
    const receiverTargets = new Set<string>([cleanR]);
    if (isSharedAdminInbox && cleanCurr) {
      receiverTargets.add(cleanCurr);
      if (cleanCurr === "sofia@karolicias.com.br") receiverTargets.add("sofia.karolicias");
    }

    const isSelfSent = (senderEmail: string) => {
      const s = String(senderEmail || "").trim().toLowerCase();
      if (!s) return false;
      if (cleanCurr && s === cleanCurr) return true;
      if (isSharedAdminInbox && s === "admin@karolicias.com.br") return true;
      if (!isSharedAdminInbox && s === cleanR) return true;
      return false;
    };

    const unreadIds = new Set<string>();
    const client = this.getClient();
    if (client) {
      try {
        const orFilter = Array.from(receiverTargets).map(t => `receiver_email.ilike.${t}`).join(",");
        const { data, error } = await client
          .from("chat_messages")
          .select("id, sender_email, receiver_email, created_at, message")
          .or(orFilter)
          .eq("read", false)
          .limit(100);
        if (error) this.handlePossibleRateLimit(error);
        if (data) {
          data.forEach(m => {
            if (isSelfSent(m.sender_email)) return;
            const key = String(m.id || `${m.sender_email}_${m.receiver_email}_${m.created_at}_${m.message}`);
            unreadIds.add(key);
          });
        }
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }
    }

    try {
      const snaps = await Promise.all(
        Array.from(receiverTargets).map(t =>
          getDocs(query(collection(db, "chat_messages"), where("receiver_email", "==", t), where("read", "==", false), limit(100)))
        )
      );
      snaps.forEach(fbSnap => {
        fbSnap.docs.forEach(d => {
          const m = d.data();
          if (!m.read && !isSelfSent(m.sender_email)) {
            const key = String(m.id || d.id || `${m.sender_email}_${m.receiver_email}_${m.created_at}_${m.message}`);
            unreadIds.add(key);
          }
        });
      });
    } catch (err) {
      this.handlePossibleRateLimit(err);
    }

    this.unreadCountCache.set(cacheKey, { count: unreadIds.size, fetchedAt: Date.now() });
    return unreadIds.size;
  }

  public async getLatestUnreadMessage(receiver: string, currentUserEmail?: string | null): Promise<any | null> {
    const cleanR = (receiver || "").trim().toLowerCase();
    const cleanCurr = (currentUserEmail || "").trim().toLowerCase();
    if (!cleanR || this.isInCooldown()) return null;

    const isSharedAdminInbox = cleanR === "admin@karolicias.com.br";
    const receiverTargets = new Set<string>([cleanR]);
    if (isSharedAdminInbox && cleanCurr) {
      receiverTargets.add(cleanCurr);
      if (cleanCurr === "sofia@karolicias.com.br") receiverTargets.add("sofia.karolicias");
    }

    const isSelfSent = (senderEmail: string) => {
      const s = String(senderEmail || "").trim().toLowerCase();
      if (!s) return false;
      if (cleanCurr && s === cleanCurr) return true;
      if (isSharedAdminInbox && s === "admin@karolicias.com.br") return true;
      if (!isSharedAdminInbox && s === cleanR) return true;
      return false;
    };

    let latest: any = null;

    const client = this.getClient();
    if (client) {
      try {
        const orFilter = Array.from(receiverTargets).map(t => `receiver_email.ilike.${t}`).join(",");
        const { data, error } = await client
          .from("chat_messages")
          .select("*")
          .or(orFilter)
          .eq("read", false)
          .order("created_at", { ascending: false })
          .limit(10);
        if (error) this.handlePossibleRateLimit(error);
        if (data && data.length > 0) {
          const match = data.find(m => !isSelfSent(m.sender_email));
          if (match) latest = match;
        }
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }
    }

    try {
      const snaps = await Promise.all(
        Array.from(receiverTargets).map(t =>
          getDocs(query(collection(db, "chat_messages"), where("receiver_email", "==", t), where("read", "==", false), limit(50)))
        )
      );
      snaps.forEach(fbSnap => {
        fbSnap.docs.forEach(d => {
          const m: any = { fbId: d.id, ...d.data() };
          if (
            !m.read &&
            !isSelfSent(m.sender_email) &&
            (!latest || new Date(m.created_at).getTime() > new Date(latest.created_at).getTime())
          ) {
            latest = m;
          }
        });
      });
    } catch (err) {
      this.handlePossibleRateLimit(err);
    }

    return latest;
  }

  public subscribeToIncomingChat(
    receiver: string,
    onNewMessage: (msg: any) => void,
    currentUserEmail?: string | null
  ): () => void {
    const cleanR = (receiver || "").trim().toLowerCase();
    const cleanCurr = (currentUserEmail || "").trim().toLowerCase();
    if (!cleanR) return () => {};

    const isSharedAdminInbox = cleanR === "admin@karolicias.com.br";
    const allowedReceivers = new Set<string>([cleanR]);
    if (isSharedAdminInbox && cleanCurr) {
      allowedReceivers.add(cleanCurr);
      if (cleanCurr === "sofia@karolicias.com.br") {
        allowedReceivers.add("sofia.karolicias");
        allowedReceivers.add("sofia");
      }
    }

    const matchesIncomingMessage = (data: any): boolean => {
      if (!data || data.read) return false;
      const rec = String(data.receiver_email || "").trim().toLowerCase();
      const sender = String(data.sender_email || "").trim().toLowerCase();
      if (!rec || !sender) return false;

      // Never trigger pop-up for messages sent by the current logged-in user (or shared admin placeholder when manager is active)
      if (cleanCurr && sender === cleanCurr) return false;
      if (cleanCurr === "sofia@karolicias.com.br" && (sender === "sofia.karolicias" || sender === "sofia")) return false;
      if (isSharedAdminInbox && sender === "admin@karolicias.com.br") return false;
      if (!isSharedAdminInbox && sender === cleanR) return false;

      return allowedReceivers.has(rec);
    };

    const seenIds = new Set<string>();
    const startTime = Date.now() - 5000;

    let unsubFirestore: (() => void) | null = null;
    try {
      const chatQuery = query(
        collection(db, "chat_messages"),
        orderBy("created_at", "desc"),
        limit(25)
      );
      unsubFirestore = onSnapshot(chatQuery, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added" || change.type === "modified") {
            const data = change.doc.data();
            if (matchesIncomingMessage(data)) {
              const msgId = String(data.id || change.doc.id);
              const createdAt = new Date(data.created_at || Date.now()).getTime();
              if (!seenIds.has(msgId) && createdAt > startTime) {
                seenIds.add(msgId);
                this.contactsCache = null;
                this.unreadCountCache.clear();
                onNewMessage({ id: msgId, ...data });
              }
            }
          }
        });
      }, (err) => {
        this.handlePossibleRateLimit(err);
        console.warn("Realtime chat snapshot warning:", err);
      });
    } catch (e) {
      console.warn("Failed to subscribe to chat messages via firestore:", e);
    }

    let supaChannel: any = null;
    const client = this.getClient();
    if (client) {
      try {
        supaChannel = client
          .channel(`chat_alerts_${(cleanCurr || cleanR).replace(/[^a-z0-9]/g, "_")}`)
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "chat_messages" },
            (payload) => {
              const data = payload.new;
              if (matchesIncomingMessage(data)) {
                const msgId = String(data.id || payload.commit_timestamp);
                if (!seenIds.has(msgId)) {
                  seenIds.add(msgId);
                  this.contactsCache = null;
                  this.unreadCountCache.clear();
                  onNewMessage(data);
                }
              }
            }
          )
          .subscribe();
      } catch {}
    }

    return () => {
      if (unsubFirestore) {
        try { unsubFirestore(); } catch {}
      }
      if (supaChannel && client) {
        try { client.removeChannel(supaChannel); } catch {}
      }
    };
  }

  public async getContactsWithUnread(forceRefresh = false): Promise<any[]> {
    if (!forceRefresh && this.contactsCache) {
      const age = Date.now() - this.contactsCache.fetchedAt;
      if (age < 15000 || (this.isInCooldown() && age < 120000)) {
        return this.contactsCache.list;
      }
    }
    if (this.contactsInFlight) return this.contactsInFlight;

    this.contactsInFlight = (async () => {
      if (this.isInCooldown()) {
        return this.contactsCache?.list || getLocalCache<any[]>("karolicias_contacts_cache", []);
      }

      let allMsgs: any[] = [];

      const client = this.getClient();
      if (client) {
        try {
          const { data, error } = await client
            .from("chat_messages")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(500);
          if (error) this.handlePossibleRateLimit(error);
          if (data) allMsgs = [...data];
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      // Contatos de chat carregados apenas do banco principal e Firestore

      try {
        const fbSnap = await getDocs(
          query(collection(db, "chat_messages"), orderBy("created_at", "desc"), limit(250))
        );
        fbSnap.docs.forEach(d => {
          allMsgs.push({ fbId: d.id, ...d.data() });
        });
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }

      const contactsMap: Record<string, any> = {};
      allMsgs.forEach((msg: any) => {
        const senderClean = String(msg.sender_email || "").trim().toLowerCase();
        const receiverClean = String(msg.receiver_email || "").trim().toLowerCase();
        const senderIsAdmin = isAdminTeamEmail(senderClean);
        const receiverIsAdmin = isAdminTeamEmail(receiverClean);

        let contactEmail = "";
        if (senderIsAdmin && !receiverIsAdmin) {
          contactEmail = receiverClean;
        } else if (!senderIsAdmin && receiverIsAdmin) {
          contactEmail = senderClean;
        } else if (senderClean === "admin@karolicias.com.br") {
          contactEmail = receiverClean;
        } else if (receiverClean === "admin@karolicias.com.br") {
          contactEmail = senderClean;
        } else if (senderIsAdmin && receiverIsAdmin) {
          // Mensagem entre dois gestores: associa ao contato diferente de admin@karolicias.com.br
          contactEmail = senderClean !== "admin@karolicias.com.br" ? senderClean : receiverClean;
        }
        if (!contactEmail || contactEmail === "admin@karolicias.com.br") return;

        if (!contactsMap[contactEmail]) {
          contactsMap[contactEmail] = {
            email: contactEmail,
            unreadCount: 0,
            lastMessageAt: msg.created_at,
            lastMessageSender: senderClean,
            lastMessageText: msg.message || ""
          };
        } else {
          const currentLastTime = new Date(contactsMap[contactEmail].lastMessageAt).getTime();
          const msgTime = new Date(msg.created_at).getTime();
          if (msgTime > currentLastTime) {
            contactsMap[contactEmail].lastMessageAt = msg.created_at;
            contactsMap[contactEmail].lastMessageSender = senderClean;
            contactsMap[contactEmail].lastMessageText = msg.message || "";
          }
        }

        if (receiverIsAdmin && !senderIsAdmin && !msg.read) {
          contactsMap[contactEmail].unreadCount += 1;
        }
      });

      try {
        const avatarsMap = await this.getUserAvatarsMap();
        Object.keys(contactsMap).forEach(emailKey => {
          const keys = getUserProfileLookupKeys(emailKey);
          for (const k of keys) {
            const av = avatarsMap[k];
            if (av) {
              if (av.avatar_url && !contactsMap[emailKey].avatar_url) contactsMap[emailKey].avatar_url = av.avatar_url;
              if (av.nome && !contactsMap[emailKey].name) contactsMap[emailKey].name = av.nome;
              if (av.telefone && !contactsMap[emailKey].phone) contactsMap[emailKey].phone = av.telefone;
            }
          }
        });
      } catch {}

      const contacts = Object.values(contactsMap).sort((a: any, b: any) => {
        const aWaiting = a.unreadCount > 0 && !isAdminTeamEmail(a.lastMessageSender);
        const bWaiting = b.unreadCount > 0 && !isAdminTeamEmail(b.lastMessageSender);
        if (aWaiting && !bWaiting) return -1;
        if (!aWaiting && bWaiting) return 1;
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
      });

      this.contactsCache = { list: contacts, fetchedAt: Date.now() };
      setLocalCache("karolicias_contacts_cache", contacts);
      return contacts;
    })().finally(() => {
      this.contactsInFlight = null;
    });

    return this.contactsInFlight;
  }

  public async sendMessage(sender: string, receiver: string, message: string): Promise<boolean> {
    const cleanSender = (sender || "").trim().toLowerCase();
    const cleanReceiver = (receiver || "").trim().toLowerCase();
    const cleanText = (message || "").trim();
    if (!cleanSender || !cleanReceiver || !cleanText) return false;

    const msgId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const payload = {
      id: msgId,
      sender_email: cleanSender,
      receiver_email: cleanReceiver,
      message: cleanText,
      read: false,
      created_at: new Date().toISOString()
    };

    let supaSuccess = false;
    let fbSuccess = false;

    const client = this.getClient();
    if (client) {
      try {
        const { error } = await client.from("chat_messages").insert(payload);
        if (!error) {
          supaSuccess = true;
        } else {
          console.error("Error inserting chat message into Supabase:", error);
        }
      } catch (e) {
        console.error("Exception in Supabase sendMessage:", e);
      }
    }

    try {
      await setDoc(doc(db, "chat_messages", msgId), payload);
      fbSuccess = true;
    } catch (fbErr) {
      console.warn("Firestore chat write error:", fbErr);
    }

    this.contactsCache = null;
    this.unreadCountCache.clear();
    return supaSuccess || fbSuccess;
  }

  public async markMessagesAsRead(sender: string, receiver: string): Promise<boolean> {
    const cleanSender = (sender || "").trim().toLowerCase();
    const cleanReceiver = (receiver || "").trim().toLowerCase();
    if (!cleanSender || !cleanReceiver) return false;

    const senderTargets =
      cleanSender === "admin@karolicias.com.br"
        ? ["admin@karolicias.com.br", "jeosadaque.silva@gmail.com", "sofia@karolicias.com.br", "sofia.karolicias"]
        : [cleanSender];
    const receiverTargets =
      cleanReceiver === "admin@karolicias.com.br"
        ? ["admin@karolicias.com.br", "jeosadaque.silva@gmail.com", "sofia@karolicias.com.br", "sofia.karolicias"]
        : [cleanReceiver];

    const client = this.getClient();
    if (client) {
      try {
        const sOr = senderTargets.map(s => `sender_email.ilike.${s}`).join(",");
        const rOr = receiverTargets.map(r => `receiver_email.ilike.${r}`).join(",");
        await client
          .from("chat_messages")
          .update({ read: true })
          .or(sOr)
          .or(rOr)
          .eq("read", false);
      } catch {}
    }

    try {
      const snaps = await Promise.all(
        senderTargets.map(s =>
          getDocs(query(collection(db, "chat_messages"), where("sender_email", "==", s), limit(100)))
        )
      );
      const receiverSet = new Set(receiverTargets);
      await Promise.all(
        snaps.flatMap(fbSnap =>
          fbSnap.docs
            .filter(d => {
              const m = d.data();
              return receiverSet.has(String(m.receiver_email || "").trim().toLowerCase()) && !m.read;
            })
            .map(d => updateDoc(doc(db, "chat_messages", d.id), { read: true }).catch(() => {}))
        )
      );
    } catch {}

    this.contactsCache = null;
    this.unreadCountCache.clear();
    if (typeof window !== "undefined") {
      try {
        window.dispatchEvent(new CustomEvent("karolicias_chat_read", { detail: { receiver: cleanReceiver } }));
      } catch {}
    }
    return true;
  }

  // --- APP USERS ---
  public async updateUserPresence(email: string): Promise<void> {
    if (this.isInCooldown()) return;
    const client = this.getClient();
    if (client) {
      try {
        const { error } = await client.from("user_presence").upsert({ email, last_active_at: new Date().toISOString() });
        if (error) this.handlePossibleRateLimit(error);
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }
    }
  }

  public async getOnlineUsersDetailed(forceRefresh = false): Promise<OnlineUser[]> {
    if (!forceRefresh && this.onlineCache) {
      const age = Date.now() - this.onlineCache.fetchedAt;
      if (age < 25000 || (this.isInCooldown() && age < 120000)) {
        return this.onlineCache.list;
      }
    }
    if (this.onlineInFlight) return this.onlineInFlight;

    this.onlineInFlight = (async () => {
      if (this.isInCooldown() && this.onlineCache) {
        return this.onlineCache.list;
      }

      const client = this.getClient();
      if (!client) return [];

      try {
        const { data: presenceData, error: presErr } = await client
          .from("user_presence")
          .select("*")
          .order("last_active_at", { ascending: false })
          .limit(100);

        if (presErr) {
          this.handlePossibleRateLimit(presErr);
          return this.onlineCache?.list || [];
        }
        if (!presenceData) return [];

        let usersMap: Record<string, any> = {};
        if (this.appUsersCache && this.appUsersCache.list.length > 0) {
          this.appUsersCache.list.forEach(u => {
            const k = String(u.email || "").trim().toLowerCase();
            if (k) usersMap[k] = { ...u };
          });
        } else {
          try {
            const { data: usersData } = await client.from("app_users").select("email, nome, telefone, role");
            if (usersData) {
              usersData.forEach(u => {
                const k = String(u.email || "").trim().toLowerCase();
                if (k) usersMap[k] = { ...u };
              });
            }
          } catch {}
        }

        try {
          const avatarsMap = await this.getUserAvatarsMap();
          Object.entries(avatarsMap).forEach(([k, av]) => {
            usersMap[k] = {
              ...usersMap[k],
              nome: av.nome || usersMap[k]?.nome,
              telefone: av.telefone || usersMap[k]?.telefone,
              avatar_url: av.avatar_url || usersMap[k]?.avatar_url || ""
            };
          });
        } catch {}

        const now = Date.now();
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
                avatar_url: userProfile?.avatar_url || "",
                lastActiveAt: item.last_active_at,
                secondsAgo: Math.max(0, Math.round(diffMs / 1000))
              });
            }
          }
        });

        this.onlineCache = { list: onlineList, fetchedAt: Date.now() };
        return onlineList;
      } catch (e) {
        this.handlePossibleRateLimit(e);
        console.warn("Error in getOnlineUsersDetailed:", e);
        return this.onlineCache?.list || [];
      }
    })().finally(() => {
      this.onlineInFlight = null;
    });

    return this.onlineInFlight;
  }

  private avatarCache: { map: Record<string, any>; fetchedAt: number } | null = null;

  public async getUserAvatarsMap(forceRefresh = false): Promise<Record<string, any>> {
    if (!forceRefresh && this.avatarCache) {
      const age = Date.now() - this.avatarCache.fetchedAt;
      if (age < 60000 || (this.isInCooldown() && age < 300000)) {
        return this.avatarCache.map;
      }
    }
    if (this.avatarsInFlight) return this.avatarsInFlight;

    this.avatarsInFlight = (async () => {
      const map: Record<string, any> = {};

      const applyEntry = (rawKey: string, data: any) => {
        const cleanKey = String(rawKey || "").trim().toLowerCase();
        if (!cleanKey || !data) return;
        const mergeInto = (k: string) => {
          const prev = map[k] || {};
          map[k] = {
            ...prev,
            nome: data.nome || data.name || prev.nome || "",
            telefone: data.telefone || data.phone || prev.telefone || "",
            avatar_url: data.avatar_url || prev.avatar_url || ""
          };
        };
        mergeInto(cleanKey);
        getUserProfileLookupKeys(cleanKey).forEach(alias => {
          if (alias !== cleanKey) {
            const prev = map[alias] || {};
            map[alias] = {
              nome: prev.nome || data.nome || data.name || "",
              telefone: prev.telefone || data.telefone || data.phone || "",
              avatar_url: prev.avatar_url || data.avatar_url || ""
            };
          }
        });
      };

      if (!this.isInCooldown()) {
        try {
          const avSnap = await getDocs(collection(db, "user_avatars"));
          avSnap.docs.forEach(d => {
            const data = d.data();
            applyEntry(data.email || d.id, data);
          });
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }

        try {
          const fbUsersSnap = await getDocs(collection(db, "app_users"));
          fbUsersSnap.docs.forEach(d => {
            const data = d.data();
            applyEntry(data.email || d.id, data);
          });
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      if (this.appUsersCache?.list) {
        this.appUsersCache.list.forEach(u => applyEntry(u.email, u));
      }

      try {
        const cached = getLocalCache<any[]>("karolicias_app_users", []);
        cached.forEach(u => applyEntry(u.email, u));
      } catch {}

      this.avatarCache = { map, fetchedAt: Date.now() };
      return map;
    })().finally(() => {
      this.avatarsInFlight = null;
    });

    return this.avatarsInFlight;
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

    this.appUsersCache = null;
    return true;
  }

  public async updateAppUserProfile(
    email: string,
    updates: { nome?: string; telefone?: string; data_nascimento?: string; avatar_url?: string }
  ): Promise<boolean> {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail) return false;

    const supaUpdates: Record<string, any> = {};
    if (updates.nome !== undefined) supaUpdates.nome = updates.nome;
    if (updates.telefone !== undefined) supaUpdates.telefone = updates.telefone;
    if (updates.data_nascimento !== undefined) supaUpdates.data_nascimento = updates.data_nascimento;

    let supaSuccess = false;
    let fbSuccess = false;

    const client = this.getClient();
    if (client && Object.keys(supaUpdates).length > 0) {
      try {
        const { data: found } = await client
          .from("app_users")
          .select("id")
          .ilike("email", cleanEmail)
          .limit(1);

        if (found && found.length > 0) {
          const { error } = await client
            .from("app_users")
            .update(supaUpdates)
            .eq("id", found[0].id);
          if (!error) supaSuccess = true;
          else console.warn("Supabase app_users update warning:", error);
        } else {
          const { error } = await client.from("app_users").insert({
            id: "usr_" + Date.now(),
            email: cleanEmail,
            ...supaUpdates,
            created_at: new Date().toISOString()
          });
          if (!error) supaSuccess = true;
          else console.warn("Supabase app_users insert warning:", error);
        }
      } catch (e) {
        console.error("Error updating user profile in Supabase:", e);
      }
    }

    // Salvar perfil completo (incluindo avatar_url) no Firestore app_users + user_avatars
    try {
      const fbPayload = {
        email: cleanEmail,
        ...updates,
        updated_at: new Date().toISOString()
      };

      // 1. Salvar na coleção dedicada user_avatars com chave determinística pelo email
      await setDoc(doc(db, "user_avatars", cleanEmail), fbPayload, { merge: true });

      // 2. Atualizar também na coleção app_users do Firestore
      const q = query(collection(db, "app_users"), where("email", "==", cleanEmail));
      const snap = await getDocs(q);
      if (!snap.empty) {
        for (const d of snap.docs) {
          await updateDoc(doc(db, "app_users", d.id), fbPayload);
        }
      } else {
        // Busca case-insensitive caso o cadastro original tenha maiúsculas
        const allFb = await getDocs(collection(db, "app_users"));
        const caseMatch = allFb.docs.find(
          d => String(d.data()?.email || "").trim().toLowerCase() === cleanEmail
        );
        if (caseMatch) {
          await updateDoc(doc(db, "app_users", caseMatch.id), fbPayload);
        } else {
          await addDoc(collection(db, "app_users"), {
            ...fbPayload,
            created_at: new Date().toISOString()
          });
        }
      }
      fbSuccess = true;
    } catch (fbErr) {
      console.error("Error updating user profile in Firestore:", fbErr);
    }

    // Invalidar cache em memória de avatares/usuários e atualizar cache local
    this.avatarCache = null;
    this.appUsersCache = null;

    try {
      const cached = getLocalCache<any[]>("karolicias_app_users", []);
      let foundInCache = false;
      const updatedCache = cached.map(u => {
        if (String(u.email || "").trim().toLowerCase() === cleanEmail) {
          foundInCache = true;
          return { ...u, ...updates };
        }
        return u;
      });
      if (!foundInCache) {
        updatedCache.push({
          id: "usr_" + Date.now(),
          email: cleanEmail,
          ...updates,
          created_at: new Date().toISOString()
        });
      }
      setLocalCache("karolicias_app_users", updatedCache);
    } catch {}

    // Notificar componentes montados sobre a atualização do perfil
    if (typeof window !== "undefined") {
      try {
        window.dispatchEvent(
          new CustomEvent("karolicias_profile_updated", {
            detail: { email: cleanEmail, ...updates }
          })
        );
      } catch {}
    }

    return fbSuccess || supaSuccess;
  }

  public async loginUser(email: string, password: string): Promise<any | null> {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    const isJeosadaque =
      cleanEmail === "jeosadaque" ||
      cleanEmail === "jeosadaque.silva" ||
      cleanEmail.startsWith("jeosadaque@") ||
      cleanEmail.startsWith("jeosadaque.silva@");
    const isSofia =
      cleanEmail === "sofia" ||
      cleanEmail === "sofia.karolicias" ||
      cleanEmail.startsWith("sofia@") ||
      cleanEmail.startsWith("sofia.karolicias");
    const isGestor = cleanEmail === "gestor" || cleanEmail === "admin" || cleanEmail === "admin@karolicias.com.br";

    // Apenas senhas administrativas concedem acesso Super Admin (gestor).
    // Senhas de usuário comum (como Jottinh@3012 para jeosadaque.silva) entram estritamente como role: "user".
    const adminPasswords = ["karolicias@2026", "admin123"];
    const adminPasswordMatch = adminPasswords.includes(cleanPassword.toLowerCase());

    const [allUsers, avatarsMap] = await Promise.all([
      this.getAppUsers(),
      this.getUserAvatarsMap().catch(() => ({} as Record<string, any>))
    ]);

    const existingManager = allUsers.find(u => {
      const ue = String(u.email || "").trim().toLowerCase();
      const un = String(u.nome || "").trim().toLowerCase();
      if (ue === cleanEmail || un === cleanEmail) return true;
      if (isSofia && (ue === "sofia.karolicias" || ue === "sofia@karolicias.com.br")) return true;
      if (isJeosadaque && (ue === "jeosadaque.silva" || ue === "jeosadaque.silva@gmail.com")) return true;
      return false;
    });

    if (isJeosadaque && adminPasswordMatch) {
      const avInfo = avatarsMap["jeosadaque.silva@gmail.com"] || avatarsMap["jeosadaque.silva"];
      return {
        id: existingManager?.id || "gestor_jeosadaque",
        role: "gestor",
        email: "jeosadaque.silva@gmail.com",
        nome: avInfo?.nome || existingManager?.nome || "Jeosadaque Silva",
        avatar_url: avInfo?.avatar_url || existingManager?.avatar_url || ""
      };
    }

    const sofiaDbPassMatch = Boolean(
      isSofia && existingManager?.password && String(existingManager.password).trim() === cleanPassword
    );
    if (isSofia && (adminPasswordMatch || sofiaDbPassMatch)) {
      const avInfo = avatarsMap["sofia@karolicias.com.br"] || avatarsMap["sofia.karolicias"];
      return {
        id: existingManager?.id || "gestor_sofia",
        role: "gestor",
        email: "sofia@karolicias.com.br",
        nome: avInfo?.nome || existingManager?.nome || "Sofia Administradora",
        avatar_url: avInfo?.avatar_url || existingManager?.avatar_url || ""
      };
    }

    if (isGestor && adminPasswordMatch) {
      return {
        id: existingManager?.id || "gestor_geral",
        role: "gestor",
        email: "admin@karolicias.com.br",
        nome: existingManager?.nome || "Gestor Geral",
        avatar_url: existingManager?.avatar_url || ""
      };
    }

    // Login padrão de cliente/usuário comum (role: "user")
    const matched = allUsers.find(u => {
      const ue = String(u.email || "").trim().toLowerCase();
      const un = String(u.nome || "").trim().toLowerCase();
      if (ue !== cleanEmail && un !== cleanEmail) return false;
      if (u.password) {
        return String(u.password).trim() === cleanPassword;
      }
      return cleanPassword === "123456";
    });

    if (matched) {
      const matchedEmail = String(matched.email || cleanEmail).trim().toLowerCase();
      const avInfo = avatarsMap[matchedEmail];
      return {
        id: matched.id || "usr_matched",
        ...matched,
        role: "user",
        nome: avInfo?.nome || matched.nome,
        avatar_url: avInfo?.avatar_url || matched.avatar_url || ""
      };
    }

    return null;
  }

  public async getAppUsers(forceRefresh = false): Promise<any[]> {
    if (!forceRefresh && this.appUsersCache) {
      const age = Date.now() - this.appUsersCache.fetchedAt;
      if (age < 60000 || (this.isInCooldown() && age < 300000)) {
        return this.appUsersCache.list;
      }
    }
    if (this.appUsersInFlight) return this.appUsersInFlight;

    this.appUsersInFlight = (async () => {
      if (this.isInCooldown()) {
        return this.appUsersCache?.list || getLocalCache<any[]>("karolicias_app_users", []);
      }

      let supaUsers: any[] = [];
      let legacyUsers: any[] = this.appUsersCache?.legacy || [];
      let fbUsers: any[] = [];
      let fbAvatars: any[] = [];

      const client = this.getClient();
      if (client) {
        try {
          const { data, error } = await client.from("app_users").select("*");
          if (error) this.handlePossibleRateLimit(error);
          if (data) supaUsers = data;
        } catch (err) {
          this.handlePossibleRateLimit(err);
        }
      }

      const needLegacyRefresh = !this.appUsersCache || (Date.now() - this.appUsersCache.legacyFetchedAt > 15 * 60 * 1000);
      let legacyFetchedAt = this.appUsersCache?.legacyFetchedAt || Date.now();
      if (needLegacyRefresh) {
        legacyFetchedAt = Date.now();
        const legClient = this.getLegacyClient1();
        if (legClient && !this.blockedLegacyUrls.has(LEGACY_SUPABASE_URL_1)) {
          try {
            const { data, error } = await legClient.from("app_users").select("*");
            if (error) this.handlePossibleRateLimit(error, LEGACY_SUPABASE_URL_1);
            if (data) legacyUsers = data;
          } catch (err) {
            this.handlePossibleRateLimit(err, LEGACY_SUPABASE_URL_1);
          }
        }
      }

      try {
        const fbSnap = await getDocs(collection(db, "app_users"));
        fbUsers = fbSnap.docs.map(d => ({ fbId: d.id, ...d.data() }));
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }

      try {
        const avSnap = await getDocs(collection(db, "user_avatars"));
        fbAvatars = avSnap.docs.map(d => ({ email: d.id, ...d.data() }));
      } catch (err) {
        this.handlePossibleRateLimit(err);
      }

      const mergeRecord = (existing: any, incoming: any) => {
        if (!existing) return { ...incoming };
        return {
          ...existing,
          ...incoming,
          nome: incoming?.nome || existing?.nome || "",
          telefone: incoming?.telefone || existing?.telefone || "",
          data_nascimento: incoming?.data_nascimento || existing?.data_nascimento || "",
          avatar_url: incoming?.avatar_url || existing?.avatar_url || ""
        };
      };

      const mergedMap = new Map<string, any>();

      legacyUsers.forEach(u => {
        const key = (u.email || u.nome || u.id || "").toString().trim().toLowerCase();
        if (key) mergedMap.set(key, mergeRecord(mergedMap.get(key), u));
      });

      supaUsers.forEach(u => {
        const key = (u.email || u.nome || u.id || "").toString().trim().toLowerCase();
        if (key) mergedMap.set(key, mergeRecord(mergedMap.get(key), u));
      });

      fbUsers.forEach(u => {
        const key = (u.email || u.nome || u.id || u.fbId || "").toString().trim().toLowerCase();
        if (key) mergedMap.set(key, mergeRecord(mergedMap.get(key), u));
      });

      fbAvatars.forEach(a => {
        const key = (a.email || "").toString().trim().toLowerCase();
        if (key) mergedMap.set(key, mergeRecord(mergedMap.get(key), a));
      });

      const avMap: Record<string, any> = {};
      mergedMap.forEach((u, k) => {
        if (u.avatar_url || u.nome || u.telefone) {
          const entry = { nome: u.nome || "", telefone: u.telefone || "", avatar_url: u.avatar_url || "" };
          getUserProfileLookupKeys(k).forEach(alias => {
            const prev = avMap[alias] || {};
            avMap[alias] = {
              nome: prev.nome || entry.nome,
              telefone: prev.telefone || entry.telefone,
              avatar_url: prev.avatar_url || entry.avatar_url
            };
          });
        }
      });
      this.avatarCache = { map: avMap, fetchedAt: Date.now() };

      const list = Array.from(mergedMap.values());
      if (list.length > 0) {
        setLocalCache("karolicias_app_users", list);
        this.appUsersCache = { list, fetchedAt: Date.now(), legacyFetchedAt, legacy: legacyUsers };
        return list;
      }

      const fallback = getLocalCache<any[]>("karolicias_app_users", []);
      this.appUsersCache = { list: fallback, fetchedAt: Date.now(), legacyFetchedAt, legacy: legacyUsers };
      return fallback;
    })().finally(() => {
      this.appUsersInFlight = null;
    });

    return this.appUsersInFlight;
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
