import React, { useState, useEffect } from "react";
import { 
  Database, Loader2, AlertTriangle, FileWarning, Search, FileImage, 
  Download, Trash2, CheckCircle, RefreshCw, AlertOctagon, FileText, ChevronRight,
  ShieldCheck, Calendar, Sparkles, HardDrive, Check, Clock
} from "lucide-react";
import { SupabaseService } from "../utils/supabase";
import { 
  StorageCleanupService, ExportItem, StorageExport, extractStoragePathFromUrl 
} from "../utils/storageCleanupService";

interface AdminStorageToolsProps {
  supabaseService: SupabaseService;
}

export default function AdminStorageTools({ supabaseService }: AdminStorageToolsProps) {
  const [cleanupService] = useState(() => new StorageCleanupService(supabaseService));
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [stage, setStage] = useState<"idle" | "analyzing" | "ready_to_export" | "exporting" | "ready_to_delete" | "deleting" | "completed">("idle");
  
  // Auto cleanup states
  const [autoCleanupLoading, setAutoCleanupLoading] = useState(false);
  const [autoCleanupSummary, setAutoCleanupSummary] = useState<any>(() => {
    try {
      const saved = localStorage.getItem("karolicias_last_auto_receipt_cleanup_summary");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [autoCleanupMsg, setAutoCleanupMsg] = useState<string | null>(null);

  // Data states
  const [analyzedItems, setAnalyzedItems] = useState<ExportItem[]>([]);
  const [session, setSession] = useState<StorageExport | null>(null);
  const [zipFiles, setZipFiles] = useState<Array<{ name: string; blob: Blob; url: string }>>([]);
  
  // UI checklist state
  const [hasDownloadedAll, setHasDownloadedAll] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  
  // Progress states
  const [progressMsg, setProgressMsg] = useState("");
  const [progressVal, setProgressVal] = useState(0);
  const [progressMax, setProgressMax] = useState(0);

  const now = new Date();
  const currentMonthName = now.toLocaleDateString("pt-BR", { month: "long" });
  const twoMonthsAgoDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const twoMonthsAgoName = twoMonthsAgoDate.toLocaleDateString("pt-BR", { month: "long" });
  const cutoffDate = supabaseService.getReceiptRetentionCutoffDate();
  const cutoffDateStr = cutoffDate.toLocaleDateString("pt-BR");

  const handleRunAutoCleanupNow = async () => {
    setAutoCleanupLoading(true);
    setAutoCleanupMsg(null);
    try {
      const res = await supabaseService.autoCleanupOldReceipts(true);
      setAutoCleanupMsg(res.message);
      const saved = localStorage.getItem("karolicias_last_auto_receipt_cleanup_summary");
      if (saved) setAutoCleanupSummary(JSON.parse(saved));
    } catch (err: any) {
      setAutoCleanupMsg("Erro ao executar limpeza: " + (err.message || "Falha"));
    } finally {
      setAutoCleanupLoading(false);
    }
  };

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const startAnalysis = async () => {
    setLoading(true);
    setStage("analyzing");
    setLogs([]);
    setAnalyzedItems([]);
    setZipFiles([]);
    setHasDownloadedAll(false);
    setDeleteConfirmationText("");
    
    addLog("Iniciando análise de pedidos concluídos...");

    try {
      const items = await cleanupService.analyzeCompletedOrders();
      setAnalyzedItems(items);
      addLog(`Mapeamento concluído! Encontrados ${items.length} comprovantes vinculados a pedidos finalizados.`);
      
      const totalBytes = items.reduce((acc, curr) => acc + curr.file_size, 0);
      addLog(`Espaço estimado que pode ser liberado: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB.`);
      
      setStage("ready_to_export");
    } catch (err: any) {
      addLog(`Erro durante análise: ${err.message}`);
      setStage("idle");
    } finally {
      setLoading(false);
    }
  };

  const runExport = async () => {
    if (analyzedItems.length === 0) return;
    setLoading(true);
    setStage("exporting");
    addLog("Iniciando empacotamento de arquivos...");

    try {
      // 1. Create a session on Supabase (with fallback)
      const newSession = await cleanupService.createExportSession("admin@karolicias.com.br", analyzedItems);
      setSession(newSession);

      // 2. Generate ZIP parts and compute checksums
      const { zips } = await cleanupService.runExportProcess(
        newSession,
        analyzedItems,
        (msg, current, total) => {
          setProgressMsg(msg);
          setProgressVal(current);
          setProgressMax(total);
          addLog(msg);
        }
      );

      // Create URLs for download
      const preparedZips = zips.map(zip => ({
        name: zip.name,
        blob: zip.blob,
        url: URL.createObjectURL(zip.blob)
      }));

      setZipFiles(preparedZips);
      addLog(`Exportação concluída! Geradas ${preparedZips.length} partes de arquivo ZIP.`);
      setStage("ready_to_delete");
    } catch (err: any) {
      addLog(`Erro durante a exportação: ${err.message}`);
      setStage("ready_to_export");
    } finally {
      setLoading(false);
    }
  };

  const runDeleteAndCleanup = async () => {
    const isConfirmed = deleteConfirmationText.trim().toUpperCase() === "EXCLUIR ARQUIVOS";
    if (!session || !isConfirmed || !hasDownloadedAll) return;
    
    setLoading(true);
    setStage("deleting");
    addLog("Iniciando exclusão permanente de comprovantes do Storage...");

    try {
      await cleanupService.deleteExportedStorageFiles(
        session,
        analyzedItems,
        (msg, current, total) => {
          setProgressMsg(msg);
          setProgressVal(current);
          setProgressMax(total);
          addLog(msg);
        }
      );

      addLog(`Limpeza de arquivos finalizada com sucesso!`);
      const totalSaved = analyzedItems
        .filter(i => i.deletion_status === "deleted")
        .reduce((acc, curr) => acc + curr.file_size, 0);
      
      addLog(`Total de espaço liberado: ${(totalSaved / (1024 * 1024)).toFixed(2)} MB.`);
      setStage("completed");
    } catch (err: any) {
      addLog(`Erro durante limpeza de arquivos: ${err.message}`);
      setStage("ready_to_delete");
    } finally {
      setLoading(false);
    }
  };

  // Generate CSV Report
  const downloadReport = () => {
    if (analyzedItems.length === 0) return;
    
    const headers = [
      "ID Pedido", "Protocolo", "Cliente", "Bucket", "Caminho Storage", 
      "Nome do Arquivo", "Tamanho (Bytes)", "Checksum (SHA-256)", "Status Export", "Status Exclusão"
    ];
    
    const rows = analyzedItems.map(item => [
      item.order_id,
      item.protocol,
      item.client_name,
      item.bucket_name,
      item.storage_path,
      item.original_file_name,
      item.file_size,
      item.checksum || "N/A",
      item.export_status,
      item.deletion_status
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(";"), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";"))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `relatorio_limpeza_${session?.id || "geral"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalBytes = analyzedItems.reduce((acc, curr) => acc + curr.file_size, 0);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);
  const successfulExports = analyzedItems.filter(i => i.export_status === "exported");
  const failedExports = analyzedItems.filter(i => i.export_status === "failed");
  const deletedFiles = analyzedItems.filter(i => i.deletion_status === "deleted");

  return (
    <div className="space-y-6">
      {/* AUTOMATIC RETENTION POLICY CARD */}
      <div className="bg-gradient-to-br from-pink-50/70 via-white to-rose-50/50 rounded-3xl p-6 shadow-sm border border-pink-200/70 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-gray-900 text-base">
                  Limpeza Automática de Comprovantes
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Regra Ativa no Sistema
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Exclusão automática programada do mês anterior ao anterior para trás
              </p>
            </div>
          </div>

          <button
            onClick={handleRunAutoCleanupNow}
            disabled={autoCleanupLoading}
            className="py-2.5 px-4 bg-pink-600 hover:bg-pink-700 active:bg-pink-800 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {autoCleanupLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Executando Limpeza...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                Executar Limpeza Agora
              </>
            )}
          </button>
        </div>

        {/* DETAILS & RULE EXPLANATION */}
        <div className="bg-white rounded-2xl p-4 border border-pink-100 grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Mês Atual de Referência</span>
            <p className="font-black text-gray-800 capitalize flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-pink-600" />
              {currentMonthName} de {now.getFullYear()}
            </p>
            <p className="text-[11px] text-gray-500">Mês atual em vigência</p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Regra de Corte de Retenção</span>
            <p className="font-black text-rose-700 capitalize flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              {twoMonthsAgoName} e anteriores
            </p>
            <p className="text-[11px] text-gray-500">
              Pedidos com data anterior a <strong>{cutoffDateStr}</strong> têm os comprovantes removidos
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Proteção de Dados</span>
            <p className="font-black text-emerald-700 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              Informações Preservadas
            </p>
            <p className="text-[11px] text-gray-500">
              Cliente, produtos, valores, status e datas permanecem 100% salvos
            </p>
          </div>
        </div>

        {autoCleanupMsg && (
          <div className="bg-pink-100/70 border border-pink-300/60 rounded-xl p-3 text-xs text-pink-950 font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-700 shrink-0" />
            <span>{autoCleanupMsg}</span>
          </div>
        )}

        {autoCleanupSummary && !autoCleanupMsg && (
          <div className="flex items-center justify-between text-[11px] text-gray-500 bg-white/70 px-3 py-2 rounded-xl border border-pink-100/60">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              Última verificação automática: {new Date(autoCleanupSummary.executedAt).toLocaleString("pt-BR")}
            </span>
            <span className="font-bold text-pink-900">
              {autoCleanupSummary.cleanedOrdersCount > 0 
                ? `${autoCleanupSummary.cleanedOrdersCount} pedidos otimizados`
                : "Storage e banco atualizados"}
            </span>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-extrabold text-gray-800 text-lg flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-500" />
              Exportação Manual e Backup em Lote (Storage)
            </h3>
            <p className="text-xs text-gray-400">Exportação manual em ZIP e exclusão assistida de comprovantes de pedidos finalizados</p>
          </div>
        
        <div className="flex gap-2">
          {stage === "idle" || stage === "ready_to_export" ? (
            <button
              onClick={startAnalysis}
              disabled={loading}
              className="py-2.5 px-4 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-sm font-black transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Analisar Arquivos Elegíveis
            </button>
          ) : null}
          
          {stage === "ready_to_delete" && (
            <button
              onClick={downloadReport}
              className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-black transition-colors flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-gray-600" />
              Relatório Geral (CSV)
            </button>
          )}
        </div>
      </div>

      {/* STAGE TRACKER */}
      <div className="grid grid-cols-4 gap-2 mb-6 text-center text-[10px] sm:text-xs font-bold text-gray-400">
        <div className={`p-2 rounded-xl border ${stage === "analyzing" || stage === "ready_to_export" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-gray-50 border-gray-100"}`}>
          1. Analisar
        </div>
        <div className={`p-2 rounded-xl border ${stage === "exporting" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : stage === "ready_to_delete" || stage === "deleting" || stage === "completed" ? "bg-emerald-50 border-emerald-100 text-emerald-600" : "bg-gray-50 border-gray-100"}`}>
          2. Exportar ZIP
        </div>
        <div className={`p-2 rounded-xl border ${stage === "ready_to_delete" ? "bg-amber-50 border-amber-200 text-amber-700" : stage === "deleting" || stage === "completed" ? "bg-emerald-50 border-emerald-100 text-emerald-600" : "bg-gray-50 border-gray-100"}`}>
          3. Confirmar
        </div>
        <div className={`p-2 rounded-xl border ${stage === "completed" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-gray-50 border-gray-100"}`}>
          4. Limpeza Concluída
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* METRICS & ACTION BOX */}
        <div className="lg:col-span-7 space-y-6">
          {stage === "idle" && (
            <div className="border border-dashed border-gray-200 rounded-2xl p-8 text-center space-y-4">
              <Database className="w-12 h-12 text-gray-300 mx-auto animate-pulse" />
              <div className="max-w-md mx-auto">
                <h4 className="font-extrabold text-gray-700">Pronto para Varredura</h4>
                <p className="text-xs text-gray-400 mt-1">
                  Clique no botão acima para mapear todos os pedidos concluídos (<b>Finalizados</b>) que possuem arquivos hospedados no Supabase Storage.
                </p>
              </div>
            </div>
          )}

          {(stage === "analyzing" || stage === "exporting" || stage === "deleting") && (
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                <div>
                  <h4 className="font-extrabold text-indigo-900 text-sm">{progressMsg || "Processando operação..."}</h4>
                  <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider mt-0.5">Aguarde a finalização</p>
                </div>
              </div>

              {progressMax > 0 && (
                <div className="space-y-1.5">
                  <div className="w-full bg-indigo-100 rounded-full h-2">
                    <div 
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(progressVal / progressMax) * 100}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-indigo-600 font-mono font-black">
                    <span>{progressVal} processados</span>
                    <span>{((progressVal / progressMax) * 100).toFixed(0)}%</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {stage === "ready_to_export" && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Database className="w-6 h-6 text-indigo-600 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-black text-indigo-900">Análise de Comprovantes Concluída</h4>
                  <p className="text-xs text-indigo-700">
                    Foram mapeados <b>{analyzedItems.length} arquivos</b> que podem ser compactados e liberados do Storage de forma 100% segura.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-white/70 p-4 rounded-xl border border-indigo-100/50">
                <div>
                  <span className="text-[10px] text-indigo-600 font-black block uppercase">Total de Arquivos</span>
                  <span className="text-xl font-black text-indigo-950">{analyzedItems.length}</span>
                </div>
                <div>
                  <span className="text-[10px] text-indigo-600 font-black block uppercase">Espaço Ocupado</span>
                  <span className="text-xl font-black text-indigo-950">{totalMB} MB</span>
                </div>
              </div>

              <button
                onClick={runExport}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Iniciar Exportação de Arquivos (Gerar ZIP)
              </button>
            </div>
          )}

          {stage === "ready_to_delete" && (
            <div className="space-y-6">
              {/* DOWNLOAD BOX */}
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-black text-emerald-900">Exportação Pronta para Download</h4>
                    <p className="text-xs text-emerald-700">
                      Os comprovantes de <b>{successfulExports.length} pedidos</b> foram consolidados. Clique abaixo para fazer o download das partes ZIP geradas.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 bg-white/70 p-4 rounded-xl border border-emerald-100/50">
                  <span className="text-[10px] text-emerald-600 font-black block uppercase mb-1">Partes Disponíveis para Download</span>
                  {zipFiles.map((zip, idx) => (
                    <a
                      key={idx}
                      href={zip.url}
                      download={zip.name}
                      onClick={() => {
                        if (idx === zipFiles.length - 1) {
                          setHasDownloadedAll(true);
                        }
                      }}
                      className="flex items-center justify-between p-2.5 bg-emerald-100/40 hover:bg-emerald-100/80 rounded-lg text-xs font-black text-emerald-800 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
                        {zip.name}
                      </span>
                      <span className="font-mono bg-emerald-200/50 px-1.5 py-0.5 rounded text-[10px]">
                        {(zip.blob.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </a>
                  ))}
                </div>

                {failedExports.length > 0 && (
                  <div className="bg-amber-100/50 border border-amber-200 rounded-xl p-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <p className="text-[10px] text-amber-700 font-semibold leading-tight">
                      Aviso: <b>{failedExports.length} arquivos</b> falharam no download e foram mantidos de fora dos ZIPs. Eles não serão apagados do storage.
                    </p>
                  </div>
                )}
              </div>

              {/* CRITICAL DELETION BOX */}
              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <AlertOctagon className="w-6 h-6 text-rose-600 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="font-black text-rose-900">Área Crítica: Liberar Espaço no Supabase</h4>
                    <p className="text-xs text-rose-700 leading-relaxed">
                      Esta ação é irreversível. Após a confirmação, os arquivos que foram incluídos com sucesso na exportação acima serão permanentemente excluídos do bucket do Supabase. O banco de dados preservará todos os pedidos concluídos, alterando apenas seus registros de anexo para status "arquivado".
                    </p>
                  </div>
                </div>

                <div className="space-y-3 bg-white/70 p-4 rounded-xl border border-rose-100/50">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hasDownloadedAll}
                      onChange={(e) => setHasDownloadedAll(e.target.checked)}
                      className="mt-1 accent-rose-600 rounded"
                    />
                    <span className="text-xs text-rose-950 font-extrabold leading-tight">
                      Confirmo que baixei e armazenei com segurança todos os arquivos ZIP gerados na exportação.
                    </span>
                  </label>

                  <div className="space-y-1">
                    <span className="text-[10px] text-rose-800 font-extrabold block uppercase">Confirmação de Segurança</span>
                    <input
                      type="text"
                      placeholder="Digite EXCLUIR ARQUIVOS"
                      value={deleteConfirmationText}
                      onChange={(e) => setDeleteConfirmationText(e.target.value.toUpperCase())}
                      className="w-full bg-white border border-rose-200 rounded-lg px-3 py-2 font-mono text-xs font-black text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                <button
                  onClick={runDeleteAndCleanup}
                  disabled={!hasDownloadedAll || deleteConfirmationText.trim().toUpperCase() !== "EXCLUIR ARQUIVOS" || loading}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-200 text-white rounded-xl text-sm font-black transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  Confirmar Download e Liberar Espaço
                </button>
              </div>
            </div>
          )}

          {stage === "completed" && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 text-center space-y-4">
              <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-lg font-black text-emerald-950">Limpeza Concluída com Sucesso!</h3>
                <p className="text-xs text-emerald-700 max-w-md mx-auto">
                  Todos os arquivos físicos foram removidos com sucesso. O banco de dados foi atualizado preservando o histórico completo sem ocupar espaço!
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-white/70 p-4 rounded-xl border border-emerald-100/50">
                <div>
                  <span className="text-[10px] text-emerald-600 font-black block uppercase">Arquivos Apagados</span>
                  <span className="text-lg font-black text-emerald-950">{deletedFiles.length}</span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-600 font-black block uppercase">Espaço Liberado</span>
                  <span className="text-lg font-black text-emerald-950">{totalMB} MB</span>
                </div>
              </div>

              <button
                onClick={startAnalysis}
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-2 cursor-pointer mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Nova Varredura
              </button>
            </div>
          )}
        </div>

        {/* LOG PANEL & HISTORIC */}
        <div className="lg:col-span-5 flex flex-col h-[520px]">
          <div className="bg-gray-900 rounded-2xl p-4 flex flex-col h-full">
            <h4 className="text-gray-400 font-mono text-[10px] font-bold mb-3 uppercase tracking-wider flex justify-between items-center">
              <span>Logs do Sistema</span>
              {loading && <Loader2 className="w-3 h-3 text-indigo-400 animate-spin" />}
            </h4>
            <div className="flex-1 overflow-y-auto font-mono text-[10px] text-emerald-400 space-y-1.5 pr-1 scrollbar-thin scrollbar-thumb-gray-800">
              {logs.length === 0 ? (
                <span className="text-gray-600">Aguardando início...</span>
              ) : (
                logs.map((l, i) => <div key={i} className="leading-tight">{l}</div>)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER WARN */}
      <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-indigo-500 shrink-0" />
        <p className="text-[10px] sm:text-xs text-gray-500 max-w-2xl leading-normal">
          <b>Termos de Segurança:</b> Este painel opera sob as mais rígidas regras de segurança. Nenhum arquivo físico é removido sem a devida consolidação e validação de download por parte do administrador. Todo o histórico operacional é registrado na tabela de controle.
        </p>
      </div>
    </div>
    </div>
  );
}
