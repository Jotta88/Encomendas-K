import React, { useEffect, useState } from "react";
import { X, MessageSquare, ShoppingBag, Headset, AlertCircle, ChevronRight, User } from "lucide-react";

export interface MessengerAlertData {
  type: "pedido" | "sak" | "suporte" | "chat";
  title: string;
  description: string;
  protocol?: string;
  client?: string;
  senderName?: string;
  senderEmail?: string;
  senderAvatar?: string;
  messageText?: string;
  subTab?: "orders" | "saks" | "suporte" | "chat";
}

interface MessengerToastProps {
  alert: MessengerAlertData;
  onOpen: (alert: MessengerAlertData) => void;
  onClose: () => void;
  duration?: number; // ms, default 12000
}

export default function MessengerToast({
  alert,
  onOpen,
  onClose,
  duration = 12000
}: MessengerToastProps) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (elapsed >= duration) {
        clearInterval(interval);
        onClose();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [duration, onClose]);

  const isChat = alert.type === "chat";
  const displayName = alert.senderName || alert.client || alert.title || "Contato";
  const messagePreview = alert.messageText || alert.description;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[99999] max-w-[360px] w-[calc(100vw-2rem)] select-none pointer-events-auto animate-in slide-in-from-bottom-6 fade-in duration-300"
    >
      {/* Outer Karolícias Theme Shell */}
      <div
        onClick={() => onOpen(alert)}
        className="group relative cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-b from-[#fcf7f5] via-white to-[#f8eff2] border-2 border-[#c8993a]/70 shadow-2xl hover:border-[#c8993a] transition-all duration-200"
        style={{
          boxShadow: "0 12px 32px -6px rgba(26, 61, 40, 0.28), 0 0 0 1px rgba(255,255,255,0.85) inset"
        }}
      >
        <div className="h-1 w-full natal-stripes-bar" />

        {/* Karolícias Header Bar */}
        <div className="px-3.5 pt-2.5 pb-2 natal-pine-bg flex items-center justify-between text-white shadow-xs border-b border-[#c8993a]/35">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-5 h-5 shrink-0 flex items-center justify-center rounded-full bg-white/15 border border-[#c8993a]/50 text-[#e5c678]">
              {isChat ? (
                <MessageSquare className="w-3 h-3" />
              ) : alert.type === "pedido" ? (
                <ShoppingBag className="w-3 h-3" />
              ) : alert.type === "sak" ? (
                <Headset className="w-3 h-3" />
              ) : (
                <AlertCircle className="w-3 h-3" />
              )}
            </div>
            <span className="text-[11px] font-extrabold tracking-wide text-[#e5c678] truncate drop-shadow-xs">
              {isChat ? displayName : "Karolícias Notificação"}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-5 h-5 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white transition-colors cursor-pointer shrink-0 ml-2"
            title="Fechar"
            aria-label="Fechar notificação"
          >
            <X className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>

        {/* Toast Body: Avatar + "diz:" + Message */}
        <div className="p-3.5 flex items-start gap-3">
          {/* Avatar / Icon Circle */}
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-white border-2 border-[#c8993a] shadow-md flex items-center justify-center p-0.5">
              {isChat ? (
                alert.senderAvatar ? (
                  <img
                    src={alert.senderAvatar}
                    alt={displayName}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : alert.senderEmail === "admin@karolicias.com.br" ? (
                  <img
                    src="/assets/natal-theme/web/17-guirlanda.webp"
                    alt="Karolícias"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full bg-[#fdeef3] flex items-center justify-center text-[#1a3d28] font-bold text-sm rounded-full">
                    {displayName.charAt(0).toUpperCase() || <User className="w-6 h-6" />}
                  </div>
                )
              ) : alert.type === "pedido" ? (
                <div className="w-full h-full bg-[#fdeef3] flex items-center justify-center text-[#e84878] rounded-full">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              ) : alert.type === "sak" ? (
                <div className="w-full h-full bg-amber-100 flex items-center justify-center text-amber-700 rounded-full">
                  <Headset className="w-6 h-6" />
                </div>
              ) : (
                <div className="w-full h-full bg-emerald-100 flex items-center justify-center text-[#1a3d28] rounded-full">
                  <AlertCircle className="w-6 h-6" />
                </div>
              )}
            </div>

            {/* Glowing Green Online Indicator Badge */}
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white shadow-xs animate-pulse"
              title="Online"
            />
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xs font-black text-[#1a3d28] truncate max-w-[190px]">
                {displayName}
              </span>
              <span className="text-[11px] font-semibold text-gray-500">
                {isChat ? "diz:" : "notifica:"}
              </span>
            </div>

            {/* Message Bubble Preview */}
            <div className="mt-1 bg-white/95 border border-[#c8993a]/30 rounded-xl px-2.5 py-1.5 shadow-3xs">
              <p className="text-xs text-gray-800 font-medium line-clamp-3 leading-relaxed break-words whitespace-pre-wrap">
                &ldquo;{messagePreview}&rdquo;
              </p>
            </div>

            {alert.protocol && (
              <span className="inline-block mt-1 text-[10px] font-black text-[#1a3d28] uppercase tracking-wider">
                Protocolo #{alert.protocol}
              </span>
            )}
          </div>
        </div>

        {/* Action Button Footer */}
        <div className="px-3.5 pb-2.5 pt-0 flex items-center justify-between gap-2">
          <span className="text-[10px] text-gray-500 font-medium italic">
            Clique para abrir a conversa
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(alert);
            }}
            className="inline-flex items-center gap-1 px-3 py-1 bg-[#1a3d28] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/60 text-[11px] font-black rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <span>{isChat ? "Responder" : "Ver no App"}</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>

        {/* Remaining Time Progress Bar */}
        <div className="h-1 w-full bg-[#f8eff2] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#c8993a] via-[#e84878] to-[#1a3d28] transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
