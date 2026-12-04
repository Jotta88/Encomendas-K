import React from 'react';
import { MapPin, Phone, MessageCircle, Star } from 'lucide-react';

export interface StoreUnit {
  id: string;
  name: string;
  address: string;
  complement: string;
  phone: string;
  whatsapp: string;
  isMatriz?: boolean;
}

export const UnidadesView: React.FC = () => {
  const units: StoreUnit[] = [
    {
      id: 'loja-sede-cohama',
      name: '1. Loja Sede Cohama',
      address: 'Na rua do curso evolução, atrás do Mateus supermercados da Cohama',
      complement: 'Loja Sede Matriz • Ponto oficial de retirada de encomendas de tortas e doces',
      phone: '(98) 99111-4048',
      whatsapp: '5598991114048',
      isMatriz: true,
    },
    {
      id: 'loja-potiguar-cohama',
      name: '2. Loja Potiguar Cohama',
      address: 'Home Center Potiguar - Av. Daniel de La Touche, Cohama, São Luís - MA',
      complement: 'Cafeteria e vitrine de sobremesas no box, fatias e salgados',
      phone: '(98) 99994-8219',
      whatsapp: '5598999948219',
    },
    {
      id: 'loja-cohatrac',
      name: '3. Loja Cohatrac',
      address: 'Praça de alimentação do Shopping Passeio - Cohatrac IV, São Luís - MA',
      complement: 'Quiosque na praça de alimentação • Fatias gourmets, mini bolos e cafés',
      phone: '(98) 99204-1311',
      whatsapp: '5598992041311',
    },
    {
      id: 'potiguar-cohafuma',
      name: '4. Potiguar Cohafuma',
      address: 'Home Center Potiguar - Av. Jerônimo de Albuquerque, Cohafuma, São Luís - MA',
      complement: 'Cafeteria e delícias a pronta entrega para seu lanche ou sobremesa',
      phone: '(98) 99994-8138',
      whatsapp: '5598999948138',
    },
    {
      id: 'potiguar-olho-dagua',
      name: "5. Potiguar Olho d'Água",
      address: "Home Center Potiguar - Av. dos Holandeses, Olho d'Água, São Luís - MA",
      complement: "Atendimento express com doces no box, fatias frescas e cafés gelados",
      phone: '(98) 9994-8222',
      whatsapp: '559899948222',
    },
    {
      id: 'potiguar-forquilha',
      name: '6. Potiguar Forquilha',
      address: 'Home Center Potiguar - Rodovia MA-201, Forquilha, São Luís - MA',
      complement: 'Ponto express na loja Potiguar com cardápio recheado',
      phone: '(98) 99994-8182',
      whatsapp: '5598999948182',
    },
    {
      id: 'peninsula-la-ville-mall',
      name: '7. Península (La Ville Mall)',
      address: "La Ville Mall - Península da Ponta d'Areia, São Luís - MA",
      complement: 'Área gastronômica da Península • Sobremesas no Box, cafés artesanais e fatias',
      phone: '(98) 98432-6295',
      whatsapp: '5598984326295',
    }
  ];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/50 mb-3 shadow-3xs">
          <MapPin className="w-3.5 h-3.5 text-[#e5c678]" />
          Nossas 7 Lojas & Pontos de Atendimento em São Luís - MA
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#1a3d28] tracking-tight">
          Visite a Karolícias
        </h1>
        <p className="mt-2 text-sm text-gray-600 leading-relaxed">
          Venha desfrutar de nossos produtos na unidade mais próxima de você
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {units.map((unit) => (
          <div
            key={unit.id}
            className={`bg-white rounded-3xl border transition-all duration-300 overflow-hidden flex flex-col justify-between relative card-brand ${
              unit.isMatriz ? 'border-[#1a3d28] shadow-md ring-2 ring-[#c8993a]/40' : 'border-[#c8993a]/35 shadow-sm hover:shadow-xl'
            }`}
          >
            <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
            <div className="p-6 pt-7 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-black text-[#1a3d28] leading-snug">
                    {unit.name}
                  </h3>
                  {unit.isMatriz && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#1a3d28] text-[#e5c678] border border-[#c8993a]/50 shadow-xs shrink-0">
                      <Star className="w-3 h-3 fill-[#e5c678]" />
                      Sede
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-gray-800 mt-2 flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-[#e84878] shrink-0 mt-0.5" />
                  <span>{unit.address}</span>
                </p>
                <p className="text-[11px] text-gray-500 pl-5 mt-1 leading-relaxed">{unit.complement}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#fcf7f5] border border-[#c8993a]/25 flex items-center justify-between text-xs">
                <span className="font-bold text-gray-600 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#1a3d28]" />
                  Contato
                </span>
                <span className="font-extrabold text-[#1a3d28]">{unit.phone}</span>
              </div>
            </div>

            <div className="p-4 bg-[#fcf7f5]/80 border-t border-[#c8993a]/20 flex items-center gap-2">
              <a
                href={`https://wa.me/${unit.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#e5c678]" />
                <span>Chamar no WhatsApp ({unit.phone})</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UnidadesView;
