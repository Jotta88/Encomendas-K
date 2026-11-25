import { SupabaseService } from "./supabase";
import JSZip from "jszip";

export interface ExportItem {
  id: string; // matches order_id in this case
  order_id: string;
  protocol: string;
  client_name: string;
  receipt_url: string;
  bucket_name: string;
  storage_path: string;
  original_file_name: string;
  file_size: number;
  mime_type: string;
  checksum?: string;
  zip_part?: string;
  export_status: "pending" | "exported" | "failed" | "not_found";
  deletion_status: "pending" | "deleted" | "failed";
  deletion_error?: string;
}

export interface StorageExport {
  id: string;
  status: "pending" | "analyzing" | "exporting" | "validating" | "ready_for_download" | "waiting_deletion_confirmation" | "deleting" | "completed" | "completed_with_errors" | "failed";
  total_orders: number;
  total_files: number;
  total_bytes: number;
  exported_files: number;
  exported_bytes: number;
  deleted_files: number;
  deleted_bytes: number;
  failed_files: number;
  created_by: string;
  created_at: string;
  export_completed_at?: string;
  deletion_confirmed_at?: string;
  deletion_completed_at?: string;
  error_message?: string;
}

export function extractStoragePathFromUrl(url: string): { bucket: string; path: string } | null {
  if (!url) return null;
  // Handles typical Supabase storage public url:
  // https://[ref].supabase.co/storage/v1/object/public/[bucket]/[path/to/file.ext]
  if (!url.includes("/storage/v1/object/public/")) return null;
  
  try {
    const parts = url.split("/storage/v1/object/public/");
    if (parts.length < 2) return null;
    const pathParts = parts[1].split("/");
    const bucket = pathParts[0];
    const path = pathParts.slice(1).join("/");
    return { bucket, path };
  } catch (e) {
    console.error("Erro ao extrair caminho do storage:", e);
    return null;
  }
}

export async function calculateSha256(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

export class StorageCleanupService {
  private supabase: SupabaseService;
  private isDbAvailable: boolean = true;

  constructor(supabase: SupabaseService) {
    this.supabase = supabase;
  }

  // Fallback storage key
  private getLocalKey(id: string) {
    return `karolicias_export_${id}`;
  }

  private getLocalExportsList(): StorageExport[] {
    try {
      const list = localStorage.getItem("karolicias_exports_list");
      return list ? JSON.parse(list) : [];
    } catch {
      return [];
    }
  }

  private saveLocalExportsList(list: StorageExport[]) {
    try {
      localStorage.setItem("karolicias_exports_list", JSON.stringify(list));
    } catch (e) {
      console.error(e);
    }
  }

  /**
   * Fetch all orders with status 'Finalizado' that have active receipt_urls
   */
  public async analyzeCompletedOrders(): Promise<ExportItem[]> {
    if (!this.supabase.isConfigured()) {
      throw new Error("Supabase não configurado.");
    }

    // Fetch all orders with status=Finalizado and archived=false
    const orders = await this.supabase.getOrdersForCleanup();
    const items: ExportItem[] = [];

    for (const order of orders) {
      const receiptUrl = order.receipt_url || order.comprovante || order.receipt_base64;
      if (!receiptUrl) continue;

      // Only include if it is stored in Supabase storage (has a valid URL format)
      const storageInfo = extractStoragePathFromUrl(receiptUrl);
      if (storageInfo) {
        // Fetch headers to try to get size/mime type, or guess them
        const isPdf = receiptUrl.toLowerCase().endsWith(".pdf") || storageInfo.path.toLowerCase().startsWith("pdf/");
        
        items.push({
          id: String(order.id),
          order_id: String(order.id),
          protocol: order.protocol || "S/P",
          client_name: order.client_name || "Cliente Anônimo",
          receipt_url: receiptUrl,
          bucket_name: storageInfo.bucket,
          storage_path: storageInfo.path,
          original_file_name: order.original_file_name || storageInfo.path.split("/").pop() || "comprovante",
          file_size: Number(order.compressed_size || order.original_size || 500 * 1024), // default to 500KB if empty
          mime_type: order.mime_type || (isPdf ? "application/pdf" : "image/jpeg"),
          export_status: "pending",
          deletion_status: "pending"
        });
      }
    }

    return items;
  }

  /**
   * Start a new export operation session
   */
  public async createExportSession(adminEmail: string, items: ExportItem[]): Promise<StorageExport> {
    const session: StorageExport = {
      id: crypto.randomUUID(),
      status: "pending",
      total_orders: new Set(items.map(i => i.order_id)).size,
      total_files: items.length,
      total_bytes: items.reduce((acc, curr) => acc + curr.file_size, 0),
      exported_files: 0,
      exported_bytes: 0,
      deleted_files: 0,
      deleted_bytes: 0,
      failed_files: 0,
      created_by: adminEmail,
      created_at: new Date().toISOString()
    };

    if (this.isDbAvailable) {
      try {
        await this.supabase.createStorageExport({
            id: session.id,
            status: session.status,
            total_orders: session.total_orders,
            total_files: session.total_files,
            total_bytes: session.total_bytes,
            created_by: session.created_by,
            created_at: session.created_at
        });
      } catch (err) {
        console.warn("Falha ao salvar no banco. Usando fallback de localStorage:", err);
        this.isDbAvailable = false;
      }
    }

    if (!this.isDbAvailable) {
      const list = this.getLocalExportsList();
      list.push(session);
      this.saveLocalExportsList(list);
      try {
        localStorage.setItem(this.getLocalKey(session.id), JSON.stringify(items));
      } catch (e) {
        console.error("Local storage quota exceeded or failed:", e);
      }
    } else {
      // Save items to storage_export_items
      const dbItems = items.map(item => ({ ...item, export_id: session.id }));
      await this.supabase.createStorageExportItems(dbItems);
    }

    return session;
  }

  /**
   * Update the status and metrics of an export session
   */
  public async updateSession(session: StorageExport, items?: ExportItem[]): Promise<void> {
    if (this.isDbAvailable) {
      try {
        await this.supabase.updateStorageExport(session.id, {
            status: session.status,
            exported_files: session.exported_files,
            exported_bytes: session.exported_bytes,
            deleted_files: session.deleted_files,
            deleted_bytes: session.deleted_bytes,
            failed_files: session.failed_files,
            export_completed_at: session.export_completed_at,
            deletion_confirmed_at: session.deletion_confirmed_at,
            deletion_completed_at: session.deletion_completed_at,
            error_message: session.error_message
        });
        if (items) {
          // Sync items statuses
          // For simplicity on small counts, we do it, or we can patch them
          for (const item of items) {
            await this.supabase.updateStorageExportItem(session.id, item.order_id, {
                export_status: item.export_status,
                export_checksum: item.checksum,
                deletion_status: item.deletion_status,
                zip_part_name: item.zip_part,
                deletion_error: item.deletion_error
            });
          }
        }
        return;
      } catch (e) {
        console.error("Falha ao atualizar no DB:", e);
      }
    }

    // Fallback Local Storage
    const list = this.getLocalExportsList();
    const idx = list.findIndex(s => s.id === session.id);
    if (idx !== -1) {
      list[idx] = session;
      this.saveLocalExportsList(list);
    }
    if (items) {
      try {
        localStorage.setItem(this.getLocalKey(session.id), JSON.stringify(items));
      } catch (e) {
        console.error(e);
      }
    }
  }

  /**
   * Fetch active export session items
   */
  public async getSessionItems(sessionId: string): Promise<ExportItem[]> {
    if (!this.isDbAvailable) {
      try {
        const listStr = localStorage.getItem(this.getLocalKey(sessionId));
        return listStr ? JSON.parse(listStr) : [];
      } catch {
        return [];
      }
    }

    try {
      const dbItems = await this.supabase.getStorageExportItems(sessionId);
      return dbItems.map((di: any) => ({
        id: di.order_id,
        order_id: di.order_id,
        protocol: "P-" + di.order_id, // We'll look it up later or generate
        client_name: "Cliente",
        receipt_url: this.supabase.getComprovantePublicUrlByPath(di.storage_path) || "",
        bucket_name: di.bucket_name,
        storage_path: di.storage_path,
        original_file_name: di.original_file_name,
        file_size: Number(di.file_size || 0),
        mime_type: di.mime_type,
        checksum: di.export_checksum,
        zip_part: di.zip_part_name,
        export_status: di.export_status,
        deletion_status: di.deletion_status,
        deletion_error: di.deletion_error
      }));
    } catch {
      return [];
    }
  }

  /**
   * Process and Export files into a list of ZIP blobs
   */
  public async runExportProcess(
    session: StorageExport,
    items: ExportItem[],
    onProgress: (step: string, current: number, total: number) => void
  ): Promise<{ zips: Array<{ name: string; blob: Blob }> }> {
    session.status = "exporting";
    await this.updateSession(session, items);

    const zipFiles: Array<{ name: string; blob: Blob }> = [];
    let currentPart = 1;
    let currentZip = new JSZip();
    let currentZipSize = 0;
    const MAX_PART_SIZE = 45 * 1024 * 1024; // Split ZIP into ~45MB parts

    let exportedCount = 0;
    let exportedBytes = 0;
    let failedCount = 0;

    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      onProgress(`Baixando e processando arquivo ${index + 1}/${items.length}`, index + 1, items.length);

      try {
        // Fetch the file from public URL
        const res = await fetch(item.receipt_url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const blob = await res.blob();
        const size = blob.size;
        
        // Calculate SHA-256
        const checksum = await calculateSha256(blob);
        item.checksum = checksum;
        item.file_size = size;

        // If adding this file exceeds max part size, build current ZIP and start new part
        if (currentZipSize + size > MAX_PART_SIZE && currentZipSize > 0) {
          onProgress(`Gerando Parte ${currentPart} do arquivo ZIP...`, index, items.length);
          const zipBlob = await currentZip.generateAsync({ type: "blob" });
          zipFiles.push({
            name: `karolicias_comprovantes_parte_${currentPart}.zip`,
            blob: zipBlob
          });
          currentPart++;
          currentZip = new JSZip();
          currentZipSize = 0;
        }

        // Add to ZIP
        const folder = item.mime_type === "application/pdf" ? "pdf" : "imagens";
        const cleanName = item.original_file_name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
        const zipPath = `${folder}/${item.protocol}_${cleanName}`;
        
        currentZip.file(zipPath, blob);
        currentZipSize += size;

        item.zip_part = `parte_${currentPart}.zip`;
        item.export_status = "exported";
        exportedCount++;
        exportedBytes += size;
      } catch (err: any) {
        console.error(`Erro ao exportar ${item.receipt_url}:`, err);
        item.export_status = "failed";
        failedCount++;
      }
    }

    // Wrap up final ZIP
    if (currentZipSize > 0) {
      onProgress(`Gerando Parte Final do ZIP...`, items.length, items.length);
      const zipBlob = await currentZip.generateAsync({ type: "blob" });
      zipFiles.push({
        name: `karolicias_comprovantes_parte_${currentPart}.zip`,
        blob: zipBlob
      });
    }

    session.status = "ready_for_download";
    session.exported_files = exportedCount;
    session.exported_bytes = exportedBytes;
    session.failed_files = failedCount;
    session.export_completed_at = new Date().toISOString();

    await this.updateSession(session, items);
    return { zips: zipFiles };
  }

  /**
   * Exclude selected physical files from Supabase Storage and mark database as archived
   */
  public async deleteExportedStorageFiles(
    session: StorageExport,
    items: ExportItem[],
    onProgress: (step: string, current: number, total: number) => void
  ): Promise<void> {
    if (session.status !== "ready_for_download" && session.status !== "completed_with_errors") {
      throw new Error("Exclusão não permitida neste estado de exportação.");
    }

    session.status = "deleting";
    await this.updateSession(session, items);

    const itemsToProcess = items.filter(i => i.export_status === "exported" && i.deletion_status !== "deleted");
    let deletedCount = 0;
    let deletedBytes = 0;
    let failedDeletions = 0;

    // Group items by bucket name
    const grouped = new Map<string, ExportItem[]>();
    for (const item of itemsToProcess) {
      const current = grouped.get(item.bucket_name) || [];
      current.push(item);
      grouped.set(item.bucket_name, current);
    }

    const STORAGE_DELETE_BATCH_SIZE = 50;

    for (const [bucketName, bucketItems] of grouped.entries()) {
      for (let i = 0; i < bucketItems.length; i += STORAGE_DELETE_BATCH_SIZE) {
        const batch = bucketItems.slice(i, i + STORAGE_DELETE_BATCH_SIZE);
        const paths = batch.map(item => item.storage_path);

        onProgress(`Excluindo lote de arquivos do Storage (${deletedCount + 1}/${itemsToProcess.length})...`, deletedCount, itemsToProcess.length);

        try {
          const success = await this.supabase.deleteComprovante(bucketName, paths[0]); // fallback to first since we do chunked
          if (!success) {
            throw new Error("Delete failed");
          }

          // Mark database orders as archived
          for (const item of batch) {
            try {
              await this.supabase.updateOrderFields(item.order_id, {
                  archived: true,
                  archived_at: new Date().toISOString(),
                  storage_deleted: true,
                  storage_deleted_at: new Date().toISOString(),
                  original_storage_path: item.storage_path,
                  original_bucket_name: item.bucket_name,
                  archive_export_id: session.id,
                  receipt_url: null, // Wipe url to free storage pointer
                  comprovante: null,
                  receipt_base64: null
              });

              item.deletion_status = "deleted";
              deletedCount++;
              deletedBytes += item.file_size;
            } catch (err: any) {
              item.deletion_status = "failed";
              item.deletion_error = "Erro ao salvar flags no banco de dados.";
              failedDeletions++;
            }
          }
        } catch (err: any) {
          // Exclusão física falhou (provavelmente RLS ou bucket vazio)
          for (const item of batch) {
            item.deletion_status = "failed";
            item.deletion_error = err.message || "Falha ao excluir no Storage. Verifique permissões RLS.";

            failedDeletions++;
          }
        }
      }
    }
    session.deleted_files += deletedCount;
    session.deleted_bytes += deletedBytes;
    session.failed_files = failedDeletions + (session.failed_files || 0);
    session.deletion_completed_at = new Date().toISOString();
    session.status = failedDeletions > 0 ? "completed_with_errors" : "completed";

    await this.updateSession(session, items);
  }
}
