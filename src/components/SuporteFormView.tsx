import React, { useState } from 'react';
import { MessageSquare, Send, CheckCircle2, AlertCircle, ArrowLeft, Copy, Check, Phone, ExternalLink } from 'lucide-react';
import { SuporteRequest } from '../types';
import { generateProtocolo } from '../utils/dateUtils';
import { addSuporteRequest } from '../utils/storage';

interface SuporteFormViewProps {
  onBackToMenu?: () => void;
  supabaseService?: any;
}

export const SuporteFormView: React.FC<SuporteFormViewProps> = ({ onBackToMenu, supabaseService }) => {
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [telefoneRetorno, setTelefoneRetorno] = useState('');
  const [assuntoPrincipal, setAssuntoPrincipal] = useState('Dúvidas sobre Encomendas');
  const [numeroPedido, setNumeroPedido] = useState('');
  const [descricaoAssunto, setDescricaoAssunto] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length > 11) val = val.slice(0, 11);
    if (val.length > 6) {
      val = `(${val.slice(0, 2)}) ${val.slice(2, 7)}-${val.slice(7)}`;
    } else if (val.length > 2) {
      val = `(${val.slice(0, 2)}) ${val.slice(2)}`;
    } else if (val.length > 0) {
      val = `(${val}`;
    }
    setTelefoneRetorno(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nomeCompleto.trim()) {
      setErrorMessage('Por favor informe seu nome.');
      return;
    }
    if (!telefoneRetorno.trim() || telefoneRetorno.replace(/\D/g, '').length < 10) {
      setErrorMessage('Por favor informe um WhatsApp válido com DDD para retorno.');
      return;
    }
    if (!descricaoAssunto.trim()) {
      setErrorMessage('Por favor descreva o motivo do seu contato.');
      return;
    }

    setIsSubmitting(true);

    try {
      const proto = generateProtocolo('SUP');
      const payload: SuporteRequest = {
        id: `sup_${Date.now()}`,
        protocolo: proto,
        protocol: proto,
        nomeCompleto: nomeCompleto.trim(),
        author: nomeCompleto.trim(),
        telefoneRetorno: telefoneRetorno.trim(),
        whatsapp: telefoneRetorno.trim(),
        assuntoPrincipal,
        motivo: assuntoPrincipal,
        numeroPedido: numeroPedido.trim() || undefined,
        descricaoAssunto: descricaoAssunto.trim(),
        status: 'Pendente',
        origem: 'Portal Atendimento',
        timestamp: new Date().toISOString()
      };

      // 1. Save in Supabase
      if (supabaseService && typeof supabaseService.createSupportMessage === 'function') {
        try {
          await supabaseService.createSupportMessage(payload);
        } catch (supaErr) {
          console.warn('Erro ao salvar suporte no Supabase:', supaErr);
        }
      }

      // 2. Save in local storage
      addSuporteRequest(payload);

      setSubmittedMessage(payload);
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Falha ao enviar mensagem de suporte. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyProtocol = () => {
    if (!submittedMessage?.protocolo) return;
    navigator.clipboard.writeText(submittedMessage.protocolo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleReset = () => {
    setNomeCompleto('');
    setTelefoneRetorno('');
    setAssuntoPrincipal('Dúvidas sobre Encomendas');
    setNumeroPedido('');
    setDescricaoAssunto('');
    setSubmittedMessage(null);
    setErrorMessage('');
  };

  return (
    <div className="py-6 px-4 sm:px-6 max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* Back button */}
      {onBackToMenu && (
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-pink-600 transition-colors p-2 rounded-xl hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Menu Principal</span>
        </button>
      )}

      {/* Hero header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/40 shadow-sm relative overflow-hidden card-brand">
        <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
        <div className="flex items-center gap-3 mb-2 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-[#1a3d28] border border-[#c8993a]/50 flex items-center justify-center text-[#e5c678] shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#1a3d28]/10 text-[#1a3d28] border border-[#c8993a]/35 mb-1">
              Atendimento ao Cliente
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#1a3d28] tracking-tight">
              Falar com Atendente Karolícias
            </h1>
          </div>
        </div>
        <p className="text-xs text-gray-600 mt-2 leading-relaxed max-w-2xl">
          Tire dúvidas sobre seu pedido, ajuste o horário de retirada, informe sobre pagamentos ou converse com a nossa equipe especializada.
        </p>
      </div>

      {!submittedMessage ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-sm space-y-6 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Seu Nome Completo *
              </label>
              <input
                type="text"
                required
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                placeholder="Como prefere ser chamado(a)?"
                className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                WhatsApp com DDD para Retorno *
              </label>
              <input
                type="tel"
                required
                value={telefoneRetorno}
                onChange={handlePhoneChange}
                placeholder="(98) 99999-9999"
                className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Assunto Principal *
              </label>
              <select
                value={assuntoPrincipal}
                onChange={(e) => setAssuntoPrincipal(e.target.value)}
                className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
              >
                <option value="Dúvidas sobre Encomendas">🎂 Dúvidas sobre Encomendas e Cardápio</option>
                <option value="Ajuste de Horário de Retirada">🕒 Ajustar / Alterar Horário de Retirada</option>
                <option value="Confirmação de Pagamento PIX">💰 Informações / Confirmação de PIX</option>
                <option value="Dúvidas sobre Ingredientes">🍓 Dúvidas sobre Recheios / Alergias</option>
                <option value="Cancelamento de Pedido">❌ Solicitação de Cancelamento</option>
                <option value="Outro Assunto">💬 Outro Assunto Geral</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Número do Pedido (se já possuir)
              </label>
              <input
                type="text"
                value={numeroPedido}
                onChange={(e) => setNumeroPedido(e.target.value)}
                placeholder="Ex: KGL-123456"
                className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Descrição do Assunto / Dúvida *
            </label>
            <textarea
              required
              rows={5}
              value={descricaoAssunto}
              onChange={(e) => setDescricaoAssunto(e.target.value)}
              placeholder="Explique o que você precisa para que nosso atendente possa te ajudar com rapidez..."
              className="w-full p-4 bg-pink-50/50 border border-pink-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all leading-relaxed"
            />
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#c8993a]/25">
            <p className="text-[11px] text-gray-500 font-medium">
              * Nosso time atende diariamente das 08h às 19h30 via WhatsApp.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
                  <span>Enviando Mensagem...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-[#e5c678]" />
                  <span>Enviar Solicitação de Suporte</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* SUCCESS CONFIRMATION VIEW */
        <div className="bg-white rounded-3xl p-8 border border-emerald-200 shadow-md text-center space-y-6 animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-100">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
              Solicitação Enviada
            </span>
            <h2 className="text-2xl font-black text-gray-900">
              Chamado de Suporte Aberto!
            </h2>
            <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
              Recebemos sua mensagem com sucesso. Um de nossos atendentes entrará em contato pelo WhatsApp informado: <strong>{submittedMessage.telefoneRetorno}</strong>
            </p>
          </div>

          <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl max-w-sm mx-auto flex items-center justify-between gap-3">
            <div className="text-left">
              <span className="text-[9px] uppercase font-bold text-emerald-800 block">Número do Protocolo</span>
              <span className="font-mono text-base font-black text-emerald-900 tracking-wider">
                {submittedMessage.protocolo}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyProtocol}
              className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-700 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition cursor-pointer shadow-xs"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>

          {/* Quick WhatsApp Action */}
          <div className="pt-2">
            <a
              href={`https://wa.me/5598984241630?text=${encodeURIComponent(
                `Olá equipe Karolícias! Acabei de abrir um chamado de suporte com o protocolo ${submittedMessage.protocolo}. Meu nome é ${submittedMessage.nomeCompleto}. Assunto: ${submittedMessage.assuntoPrincipal}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-200 transition-all cursor-pointer hover:scale-102"
            >
              <Phone className="w-4 h-4" />
              <span>Abrir Conversa Direta no WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleReset}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition cursor-pointer"
            >
              Nova Solicitação
            </button>

            {onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white font-bold text-xs shadow transition cursor-pointer"
              >
                Voltar ao Menu Principal
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuporteFormView;
