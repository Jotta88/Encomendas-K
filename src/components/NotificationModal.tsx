import React, { useEffect } from 'react';
import { Sparkles, X, ShoppingBag, MessageSquareText, LifeBuoy, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatDateBR } from '../utils/dateUtils';

export interface NotificationItem {
  id: string;
  type: 'order' | 'sak' | 'suporte';
  title: string;
  subtitle: string;
  details?: string;
  protocolo?: string;
  value?: number;
}

interface NotificationModalProps {
  notification: NotificationItem | null;
  onClose: () => void;
  onViewDetails?: () => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  notification,
  onClose,
  onViewDetails,
}) => {
  // ESC key and auto-dismiss after 10 seconds
  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      onClose();
    }, 10000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [notification, onClose]);

  if (!notification) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-[#FCE7F0] space-y-5 transform transition-all animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center text-2xl shadow-sm">
              {notification.type === 'order' ? '🎂' : notification.type === 'sak' ? '💬' : '🛎️'}
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#E11D48] text-white">
                NOVO EVENTO EM TEMPO REAL
              </span>
              <h3 className="text-xl font-black text-gray-900 mt-0.5">
                {notification.title}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Details */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EBE4DC] space-y-2 text-xs text-[#5C4D44]">
          <p className="font-bold text-[#2C2420] text-sm">{notification.subtitle}</p>
          {notification.protocolo && (
            <p className="font-mono font-bold text-[#E11D48]">
              Protocolo: {notification.protocolo}
            </p>
          )}
          {notification.value !== undefined && (
            <p className="font-black text-sm text-[#059669]">
              Valor: {formatCurrency(notification.value)}
            </p>
          )}
          {notification.details && (
            <p className="text-[#786458] italic border-t border-[#F0EAE1] pt-1.5 mt-1.5">
              "{notification.details}"
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-[#F4EFEA] hover:bg-[#EDE5DD] text-[#5C4D44] font-bold text-xs transition-colors cursor-pointer"
          >
            Dispensar Alerta
          </button>

          {onViewDetails && (
            <button
              onClick={() => {
                onClose();
                onViewDetails();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE185D] text-white font-bold text-xs shadow-md shadow-[#E11D48]/20 transition-all cursor-pointer"
            >
              Ver no Painel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
