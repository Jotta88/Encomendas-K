import React from 'react';
import { FileText, ShieldAlert, Clock, CreditCard, Sparkles, CheckCircle, RefreshCw } from 'lucide-react';

export const PoliticasView: React.FC = () => {
  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/50 mb-3">
          <FileText className="w-3.5 h-3.5" />
          Transparência & Qualidade
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1a3d28]">
          Políticas de Encomendas Karolícias
        </h1>
        <p className="mt-2 text-sm text-[#665348] leading-relaxed">
          Para garantir a máxima qualidade, frescor dos ingredientes e pontualidade na sua celebração, seguimos regras claras.
        </p>
      </div>

      <div className="space-y-6">
        {/* Antecedência */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-xs flex items-start gap-4 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          <div className="w-12 h-12 rounded-2xl bg-[#fdeef3] text-[#e84878] flex items-center justify-center flex-shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-[#1a3d28]">
              1. Prazos & Antecedência Mínima
            </h3>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • Nossos produtos são artesanais e frescos. As encomendas devem ser feitas com no mínimo <strong>24h de antecedência</strong>.
            </p>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • <strong>Horário de recebimento:</strong> de segunda á sexta, recebemos as encomendas para o dia seguinte de 10h às 18h. No sábado, para realizar a encomenda para o domingo, recebemos das 10h às 12h.
            </p>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • Em datas sazonais (Natal, Páscoa, Dia das Mães, Dia dos Pais), as vagas são limitadas e podem esgotar com dias de antecedência.
            </p>
          </div>
        </div>

        {/* Pagamento e Sinal */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-xs flex items-start gap-4 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#1a3d28] flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-[#1a3d28]">
              2. Confirmação de Pedido & Sinal de 50%
            </h3>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • A produção só é iniciada após a comprovação do pagamento do sinal mínimo de <strong>50%</strong> (via PIX) ou pagamento integral antecipado.
            </p>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • O restante do valor (50%) pode ser pago via PIX, Cartão de Crédito ou Débito no momento da retirada no balcão.
            </p>
          </div>
        </div>

        {/* Retirada e Transporte */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-xs flex items-start gap-4 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          <div className="w-12 h-12 rounded-2xl bg-[#FFFBEB] text-[#c8993a] flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-[#1a3d28]">
              3. Horário de Retirada & Transporte Seguro
            </h3>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • Respeite o horário agendado de retirada para que seu produto esteja refrigerado e pronto no momento ideal. Oferecemos tolerância de até 60 minutos.
            </p>
            <p className="text-sm text-[#5C4D44] leading-relaxed">
              • Transporte o bolo sempre no assoalho do carro (com ar condicionado ligado) ou no colo nivelado. <strong>Nunca transporte tortas em assentos inclinados ou porta-malas solto.</strong>
            </p>
          </div>
        </div>

        {/* Cancelamentos e Alterações */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#c8993a]/35 shadow-xs flex items-start gap-4 relative overflow-hidden card-brand">
          <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
          <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#c42038] flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-[#1a3d28]">
              4. Cancelamentos e Alterações
            </h3>
            <div className="space-y-2.5 text-sm text-[#5C4D44] leading-relaxed">
              <p className="font-extrabold text-gray-900 flex items-center gap-1.5">
                <span>⚠️</span>
                <span>Para que tudo saia perfeito, gostaria de reforçar nossa política de agendamento:</span>
              </p>
              <p className="italic font-medium">
                Como começamos a preparar tudo com antecedência, o valor de 50% da entrada não é reembolsável.
              </p>
              <p className="italic font-medium">
                Se surgir algum imprevisto, você pode remarcar seu pedido sem problemas, desde que nos avise com pelo menos 48 horas de antecedência, mas no caso de desistência não há reembolso.
              </p>
              <p className="italic font-bold text-[#1a3d28]">
                Fazemos somente uma alteração na comanda dentro do prazo de até 24h de antecedência.
              </p>
              <p className="italic font-extrabold text-[#e84878] pt-1">
                Mal podemos esperar para preparar seu pedido com todo carinho! 💖
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoliticasView;



