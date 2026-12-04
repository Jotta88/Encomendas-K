import React, { useState } from 'react';
import { Headset, Send, CheckCircle2, AlertCircle, ArrowLeft, Copy, Check, Clock, ShieldCheck } from 'lucide-react';
import { SaksRequest } from '../types';
import { generateProtocolo } from '../utils/dateUtils';
import { addSaksRequest } from '../utils/storage';

interface SaksFormViewProps {
  onBackToMenu?: () => void;
  supabaseService?: any;
}

export const SaksFormView: React.FC<SaksFormViewProps> = ({ onBackToMenu, supabaseService }) => {
  // Form State
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');
  const [email, setEmail] = useState('');
  const [numeroPedido, setNumeroPedido] = useState('');
  const [unidadeOcorrencia, setUnidadeOcorrencia] = useState('Unidade Cohatrac');
  const [melhorHorario, setMelhorHorario] = useState('Qualquer Horário');
  const [dataCompra, setDataCompra] = useState('');
  const [dataRetirada, setDataRetirada] = useState('');
  const [quandoOcorreu, setQuandoOcorreu] = useState('');
  const [produtoEspecifico, setProdutoEspecifico] = useState('Torta Doce');
  const [valorPago, setValorPago] = useState('');
  const [quemAtendeu, setQuemAtendeu] = useState('');
  const [tipo, setTipo] = useState('Reclamação / Ocorrência');
  const [descricaoProblema, setDescricaoProblema] = useState('');

  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<any | null>(null);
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
    setTelefoneContato(val);
  };

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    if (!val) {
      setValorPago('');
      return;
    }
    const num = (parseInt(val, 10) / 100).toFixed(2);
    setValorPago(`R$ ${num.replace('.', ',')}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nomeCompleto.trim()) {
      setErrorMessage('Por favor informe o seu nome completo.');
      return;
    }
    if (!telefoneContato.trim() || telefoneContato.replace(/\D/g, '').length < 10) {
      setErrorMessage('Por favor informe um telefone/WhatsApp válido com DDD.');
      return;
    }
    if (!descricaoProblema.trim()) {
      setErrorMessage('Por favor descreva o ocorrido com o máximo de detalhes possível.');
      return;
    }

    setIsSubmitting(true);

    try {
      const proto = generateProtocolo('SAK');
      const payload: SaksRequest = {
        id: `sak_${Date.now()}`,
        protocolo: proto,
        protocol: proto,
        nomeCompleto: nomeCompleto.trim(),
        author: nomeCompleto.trim(),
        telefoneContato: telefoneContato.trim(),
        email: email.trim() || undefined,
        numeroPedido: numeroPedido.trim() || undefined,
        unidadeOcorrencia,
        melhorHorario,
        dataCompra: dataCompra || undefined,
        dataRetirada: dataRetirada || undefined,
        quandoOcorreu: quandoOcorreu.trim() || undefined,
        produtoEspecifico,
        category: produtoEspecifico,
        valorPago: valorPago.trim() || undefined,
        quemAtendeu: quemAtendeu.trim() || undefined,
        tipo,
        action: 'Ocorrência SAK',
        descricaoProblema: descricaoProblema.trim(),
        details: descricaoProblema.trim(),
        status: 'Pendente',
        origem: 'Portal Web',
        timestamp: new Date().toISOString()
      };

      // 1. Save in Supabase if service is available
      if (supabaseService && typeof supabaseService.createSaksTicket === 'function') {
        try {
          await supabaseService.createSaksTicket(payload);
        } catch (supaErr) {
          console.warn('Erro ao salvar no Supabase:', supaErr);
        }
      }

      // 2. Save in local storage
      addSaksRequest(payload);

      setSubmittedTicket(payload);
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Falha ao registrar ocorrência. Verifique sua conexão e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyProtocol = () => {
    if (!submittedTicket?.protocolo) return;
    navigator.clipboard.writeText(submittedTicket.protocolo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleReset = () => {
    setNomeCompleto('');
    setTelefoneContato('');
    setEmail('');
    setNumeroPedido('');
    setUnidadeOcorrencia('Unidade Cohatrac');
    setMelhorHorario('Qualquer Horário');
    setDataCompra('');
    setDataRetirada('');
    setQuandoOcorreu('');
    setProdutoEspecifico('Torta Doce');
    setValorPago('');
    setQuemAtendeu('');
    setTipo('Reclamação / Ocorrência');
    setDescricaoProblema('');
    setSubmittedTicket(null);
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
            <Headset className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#1a3d28]/10 text-[#1a3d28] border border-[#c8993a]/35 mb-1">
              <ShieldCheck className="w-3 h-3" />
              Ouvidoria & SAK's Oficial
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#1a3d28] tracking-tight">
              Serviço de Atendimento Karolícias (SAK's)
            </h1>
          </div>
        </div>
        <p className="text-xs text-gray-600 mt-2 leading-relaxed max-w-2xl">
          Este é o seu canal direto e oficial com a gerência e diretoria da Karolícias. Preencha o formulário abaixo para registrar ocorrências, dúvidas sobre seu pedido, elogios ou solicitações de correção com segurança e prioridade.
        </p>
      </div>

      {!submittedTicket ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-sm space-y-6 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Dados do Cliente */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider pb-2 border-b border-pink-100 flex items-center gap-2">
              <span>1. Identificação do Cliente</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Telefone / WhatsApp com DDD *
                </label>
                <input
                  type="tel"
                  required
                  value={telefoneContato}
                  onChange={handlePhoneChange}
                  placeholder="(98) 99999-9999"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  E-mail para Retorno (Opcional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@email.com"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Melhor Horário para Contato
                </label>
                <select
                  value={melhorHorario}
                  onChange={(e) => setMelhorHorario(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                >
                  <option value="Qualquer Horário">Qualquer Horário</option>
                  <option value="Manhã (08h às 12h)">Manhã (08h às 12h)</option>
                  <option value="Tarde (13h às 18h)">Tarde (13h às 18h)</option>
                  <option value="Noite (18h às 21h)">Noite (18h às 21h)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Dados do Pedido e Ocorrência */}
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider pb-2 border-b border-pink-100 flex items-center gap-2">
              <span>2. Informações do Pedido & Unidade</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Número do Pedido (se houver)
                </label>
                <input
                  type="text"
                  value={numeroPedido}
                  onChange={(e) => setNumeroPedido(e.target.value)}
                  placeholder="Ex: KGL-123456"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Unidade da Ocorrência
                </label>
                <select
                  value={unidadeOcorrencia}
                  onChange={(e) => setUnidadeOcorrencia(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                >
                  <option value="Loja Sede Cohama">1. Loja Sede Cohama (Atrás do Mateus)</option>
                  <option value="Loja Potiguar Cohama">2. Loja Potiguar Cohama</option>
                  <option value="Loja Cohatrac">3. Loja Cohatrac (Shopping Passeio)</option>
                  <option value="Potiguar Cohafuma">4. Potiguar Cohafuma</option>
                  <option value="Potiguar Olho d'Água">5. Potiguar Olho d'Água</option>
                  <option value="Potiguar Forquilha">6. Potiguar Forquilha</option>
                  <option value="Península (La Ville Mall)">7. Península (La Ville Mall)</option>
                  <option value="Geral / Delivery Online">Geral / Atendimento Geral</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Tipo de Manifestação
                </label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                >
                  <option value="Reclamação / Ocorrência">⚠️ Reclamação / Ocorrência</option>
                  <option value="Elogio">❤️ Elogio à Equipe / Produto</option>
                  <option value="Sugestão">💡 Sugestão de Melhoria</option>
                  <option value="Dúvida Geral">❓ Dúvida sobre Pedido</option>
                  <option value="Outro">💬 Outro Assunto</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Produto Específico
                </label>
                <select
                  value={produtoEspecifico}
                  onChange={(e) => setProdutoEspecifico(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                >
                  <option value="Torta Doce">Torta Doce</option>
                  <option value="Torta Salgada">Torta Salgada</option>
                  <option value="Empadão">Empadão</option>
                  <option value="Cento de Salgados">Cento de Salgados</option>
                  <option value="Box de Sobremesas">Box de Sobremesas</option>
                  <option value="Mini Bolo">Mini Bolo</option>
                  <option value="Especial Dia dos Pais">Especial Dia dos Pais</option>
                  <option value="Atendimento em Loja">Atendimento em Loja</option>
                  <option value="Outro">Outro Produto / Serviço</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Data da Compra / Pedido
                </label>
                <input
                  type="date"
                  value={dataCompra}
                  onChange={(e) => setDataCompra(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Data da Retirada / Entrega
                </label>
                <input
                  type="date"
                  value={dataRetirada}
                  onChange={(e) => setDataRetirada(e.target.value)}
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Valor Pago (R$)
                </label>
                <input
                  type="text"
                  value={valorPago}
                  onChange={handleCurrencyChange}
                  placeholder="Ex: R$ 120,00"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Quem te Atendeu? (Opcional)
                </label>
                <input
                  type="text"
                  value={quemAtendeu}
                  onChange={(e) => setQuemAtendeu(e.target.value)}
                  placeholder="Nome do colaborador"
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Quando Ocorreu?
                </label>
                <input
                  type="text"
                  value={quandoOcorreu}
                  onChange={(e) => setQuandoOcorreu(e.target.value)}
                  placeholder="Ex: No momento da retirada, etc."
                  className="w-full px-4 py-3 bg-pink-50/50 border border-pink-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Relato Detalhado */}
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-black text-gray-700 uppercase tracking-wider pb-2 border-b border-pink-100 flex items-center gap-2">
              <span>3. Relato Detalhado</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Descrição Detalhada do Ocorrido / Relato *
              </label>
              <textarea
                required
                rows={5}
                value={descricaoProblema}
                onChange={(e) => setDescricaoProblema(e.target.value)}
                placeholder="Por favor, explique com detalhes o que aconteceu para que possamos resolver o seu caso com agilidade..."
                className="w-full p-4 bg-pink-50/50 border border-pink-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all leading-relaxed"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#c8993a]/25">
            <p className="text-[11px] text-gray-500 font-medium">
              * Campos obrigatórios para abertura oficial do protocolo.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3.5 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
                  <span>Registrando Protocolo...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-[#e5c678]" />
                  <span>Enviar Chamado SAK's</span>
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
              Protocolo Gerado com Sucesso
            </span>
            <h2 className="text-2xl font-black text-gray-900">
              Chamado SAK Registrado!
            </h2>
            <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
              Recebemos seu chamado com prioridade. Nossa diretoria e gerência de atendimento entrarão em contato via WhatsApp no número informado:
            </p>
          </div>

          <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl max-w-sm mx-auto flex items-center justify-between gap-3">
            <div className="text-left">
              <span className="text-[9px] uppercase font-bold text-emerald-800 block">Número de Protocolo</span>
              <span className="font-mono text-base font-black text-emerald-900 tracking-wider">
                {submittedTicket.protocolo}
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

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 max-w-md mx-auto text-left text-xs text-amber-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Tempo Estimado de Retorno</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-700">
              Atendimentos de ocorrências são analisados e respondidos em até 24 horas úteis. Guarde o número de protocolo acima para eventuais consultas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <button
              type="button"
              onClick={handleReset}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition cursor-pointer"
            >
              Registrar Novo Chamado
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

export default SaksFormView;
