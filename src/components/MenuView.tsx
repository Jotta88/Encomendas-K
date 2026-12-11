import { isStoreCurrentlyClosed } from "../utils/storeStatus";
import React from "react";
import { 
  BookOpen, 
  ShoppingBag, 
  Search, 
  Headset, 
  MessageSquare, 
  MapPin, 
  Calendar,
  Sparkles,
  ChevronRight,
  AlertCircle,
  X,
  TreePine
} from "lucide-react";
import { Order } from "../types";
import OrderCard from "./OrderCard";

interface MenuViewProps {
  onNavigate: (tab: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSearching: boolean;
  searchResults: Order[] | null;
  setSearchResults: (results: Order[] | null) => void;
  searchHasRun: boolean;
  setSearchHasRun: (val: boolean) => void;
  feedbackError: string;
  setFeedbackError: (err: string) => void;
  handleSearch: () => void;
  blockedConfigs?: any;
  loggedUserEmail?: string | null;
}

export default function MenuView({ 
  onNavigate,
  searchQuery,
  setSearchQuery,
  isSearching,
  searchResults,
  setSearchResults,
  searchHasRun,
  setSearchHasRun,
  feedbackError,
  setFeedbackError,
  handleSearch,
  blockedConfigs,
  loggedUserEmail
}: MenuViewProps): React.JSX.Element {
  const serviceItems = [
    // Cardápio temporariamente invisível para clientes conforme solicitação
    {
      id: "encomenda",
      title: "Tortas, Empadões e Box",
      description: "Faça sua encomenda personalizada de bolo ou salgado.",
      icon: ShoppingBag,
      iconBg: "bg-pink-100 text-pink-800",
    },
    {
      id: "natal",
      title: "Pedidos de Natal",
      description: "Cardápio especial de Natal: Bolo Guirlanda, Torta Kremosa, Tortas de Natal, Rabanadas e Empadões.",
      icon: TreePine,
      iconBg: "bg-emerald-600 text-white shadow-md",
      isNatalCard: true
    },
    {
      id: "rastreamento",
      title: "Acompanhar meu Pedido",
      description: "Digite o número do seu protocolo ou seu nome para saber o andamento exato da produção na confeitaria.",
      icon: Search,
      iconBg: "bg-emerald-100 text-emerald-800",
    },
    {
      id: "saks",
      title: "SAK's (Atendimento e Ouvidoria)",
      description: "Canal direto oficial e seguro para relatar problemas ou solicitar ajustes cadastrais do seu pedido.",
      icon: Headset,
      iconBg: "bg-sky-100 text-sky-800",
    },
    {
      id: "atendente",
      title: "Falar com atendente",
      description: "Dúvidas gerais? Converse diretamente com um atendente real do nosso time Karolover.",
      icon: MessageSquare,
      iconBg: "bg-indigo-100 text-indigo-800",
    },
    {
      id: "unidades",
      title: "Nossas unidades",
      description: "Veja os contatos e endereços das nossas 7 lojas físicas: Cohama, Cohatrac, Península e Potiguar.",
      icon: MapPin,
      iconBg: "bg-rose-100 text-rose-800",
    },
    {
      id: "politicas",
      title: "Horários e Políticas",
      description: "Dados para PIX de sinal, políticas de cancelamento e antecedência de fabricação.",
      icon: Calendar,
      iconBg: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Intro hero banner */}
      <div className="natal-pine-bg border-2 border-[#c8993a]/70 rounded-3xl p-6 text-center space-y-3 relative overflow-hidden shadow-lg card-brand">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a3d28]/70 via-[#1a3d28]/55 to-[#122b1c]/85 pointer-events-none" />
        <img
          src="/assets/natal-theme/web/15-arvore-decorada.webp"
          alt="Árvore de Natal Karolícias"
          referrerPolicy="no-referrer"
          className="hidden sm:block absolute left-4 bottom-0 h-32 w-auto object-contain opacity-95 pointer-events-none select-none drop-shadow-md"
        />
        <img
          src="/assets/natal-theme/web/14-enfeite-k.webp"
          alt="Enfeite K Karolícias"
          referrerPolicy="no-referrer"
          className="hidden sm:block absolute right-5 top-2 h-24 w-auto object-contain opacity-95 pointer-events-none select-none drop-shadow-md animate-natal-sway"
        />
        
        <div className="relative z-10 flex flex-col items-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border border-[#c8993a]/60 px-3.5 py-1 rounded-full text-[#fce7ee] text-xs font-bold shadow-3xs">
            <img
              src="/assets/natal-theme/web/02-estrela.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="w-3.5 h-3.5 object-contain"
            />
            <span>Atendimento Karolícias</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-tight drop-shadow-xs">
            Como podemos adoçar sua vida hoje?
          </h3>
          <p className="text-xs text-[#fde2ea] max-w-md mx-auto leading-relaxed font-medium">
            Bem vindo a Karolicias. Escolha uma das opções abaixo
          </p>
        </div>
      </div>

      {/* INTERACTIVE TRACKING SYSTEM CARD (Integrated in Home View) */}
      <section className="bg-white rounded-3xl p-6 shadow-md border border-[#c8993a]/35 relative overflow-hidden card-brand animate-in fade-in duration-300" id="home-tracking-sec">
        <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0 opacity-85" />
        <div className="flex items-center space-x-3 mb-5 pt-1">
          <div className="w-10 h-10 bg-[#1a3d28]/10 border border-[#c8993a]/40 rounded-full flex items-center justify-center text-[#1a3d28] shrink-0">
            <Search className="w-5 h-5 text-[#1a3d28]" />
          </div>
          <div>
            <h3 className="font-extrabold text-[#1a3d28] text-base leading-none">Acompanhar meu Pedido</h3>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1.5">Consulte pelo seu nome de cadastro ou pelo protocolo KGL-</p>
          </div>
        </div>

        {/* Search query box */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="w-4.5 h-4.5 text-[#1a3d28]/60" />
          </div>
          <input 
            type="text" 
            id="tracking-input-field"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Ex: Nome ou KGL-121..." 
            className="block w-full pl-11 pr-12 py-3.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-[#1a3d28]/10 focus:border-[#1a3d28] focus:bg-white text-sm transition-all font-semibold"
          />
          {searchQuery && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <button 
                onClick={() => {
                  setSearchQuery("");
                  setSearchResults(null);
                  setSearchHasRun(false);
                  setFeedbackError("");
                }} 
                className="text-gray-500 hover:text-gray-700 focus:outline-none p-1.5 hover:bg-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {feedbackError && (
          <div className="mt-3 text-xs font-bold p-3 rounded-xl flex items-center gap-1.5 bg-rose-50 text-rose-600 border border-rose-100">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{feedbackError}</span>
          </div>
        )}

        {/* Confirm triggers */}
        <div className="flex justify-end mt-4">
          <button 
            onClick={handleSearch}
            disabled={isSearching}
            className="px-6 py-3 bg-[#1a3d28] hover:bg-[#122b1c] border border-[#c8993a]/60 text-white rounded-xl text-xs font-black shadow-md hover:shadow-lg transition-all flex items-center space-x-2 cursor-pointer"
          >
            {isSearching ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
                <span>Buscando...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4 text-[#e5c678]" />
                <span>Buscar Status</span>
              </>
            )}
          </button>
        </div>

        {/* RESULTS VIEWPORT */}
        {searchHasRun && (
          <div className={`mt-8 pt-6 border-t animate-in fade-in duration-300 border-[#c8993a]/25`}>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                {searchResults === null || searchResults.length === 0 
                  ? "Consulta Finalizada" 
                  : `${searchResults.length} pedido(s) localizado(s)`
                }
              </h4>
              {searchResults && searchResults.length > 0 && (
                <span className="text-[10px] bg-[#1a3d28]/10 text-[#1a3d28] font-bold px-2 py-0.5 rounded border border-[#c8993a]/40">
                  Acompanhamento Ativo
                </span>
              )}
            </div>

            {searchResults === null || searchResults.length === 0 ? (
              <div className="p-8 text-center bg-[#fcf7f5] border border-dashed border-[#c8993a]/45 rounded-3xl space-y-2">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto text-gray-500">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-gray-700 font-bold">Nenhum pedido localizado para "{searchQuery}"</p>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    Verifique se digitou o nome corretamente ou coloque o código KGL completo que recebeu.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {searchResults.map((order, idx) => (
                  <OrderCard key={order.id ? `${order.id}-${idx}` : `${order.protocolo || (order as any).protocol || idx}-${idx}`} order={order} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Grid of services */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2" id="services-parent-grid">
        {serviceItems.map((item) => {
          const Icon = item.icon;
          const isEncomenda = item.id === "encomenda";
          const isNatal = item.id === "natal";
          const isEncomendaClosed = isEncomenda && isStoreCurrentlyClosed(blockedConfigs).isClosed;
          const isNatalClosed = isNatal && isStoreCurrentlyClosed(blockedConfigs, true).isClosed;
          const isNatalBlocked = isNatal && !!blockedConfigs?.natalBlocked;
          const isStoreClosedItem = isEncomendaClosed || isNatalClosed || isNatalBlocked;
          
          return (
            <button
              key={item.id}
              disabled={isStoreClosedItem}
              onClick={() => {
                if (isStoreClosedItem) return;
                
                if (item.id === "rastreamento") {
                  const el = document.getElementById("tracking-input-field");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    el.focus();
                  }
                } else {
                  onNavigate(item.id);
                }
              }}
              className={`text-left w-full p-4 rounded-2xl transition-all duration-300 group flex items-start sm:items-center gap-4 relative overflow-hidden ${
                (item as any).isNatalCard
                  ? "natal-pine-bg border-2 border-[#c8993a] hover:border-[#e5c678] shadow-md card-brand text-white"
                  : "bg-white border border-[#c8993a]/30 hover:border-[#c8993a] hover:shadow-md card-brand"
              } ${
                isStoreClosedItem ? "opacity-60 cursor-not-allowed grayscale" : "cursor-pointer"
              }`}
              id={`service-nav-${item.id}`}
            >
              {(item as any).isNatalCard && (
                <div className="absolute inset-0 bg-[#1a3d28]/70 pointer-events-none" />
              )}

              {(item as any).isNatalCard ? (
                <div className={`w-13 h-13 p-1 rounded-xl shrink-0 transition-transform duration-300 shadow-sm bg-white/95 border border-[#c8993a] relative z-10 flex items-center justify-center ${!isStoreClosedItem && "group-hover:scale-110"}`}>
                  <img
                    src="/assets/natal-theme/web/17-guirlanda.webp"
                    alt="Pedidos de Natal"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className={`p-3.5 rounded-xl shrink-0 transition-transform duration-300 shadow-sm ${item.iconBg} ${!isStoreClosedItem && "group-hover:scale-110"}`}>
                  <Icon className="w-5.5 h-5.5" />
                </div>
              )}
              
              <div className="flex-1 space-y-1 relative z-10">
                <h4 className={`font-extrabold text-sm sm:text-base transition-colors flex items-center gap-1.5 ${
                  (item as any).isNatalCard
                    ? "text-white group-hover:text-[#e5c678]"
                    : isStoreClosedItem
                    ? "text-gray-600"
                    : "text-gray-800 group-hover:text-[#1a3d28]"
                }`}>
                  {item.title}
                  {(item as any).isNatalCard && (
                    <span className="bg-[#e84878] text-white text-[9px] uppercase px-2 py-0.5 rounded-full font-black ml-1.5 shadow-2xs border border-[#e5c678]/60">
                      Natal
                    </span>
                  )}
                  {isStoreClosedItem && (
                    <span className="bg-rose-100 text-rose-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-black ml-1">
                      {isNatalBlocked ? "Bloqueado" : "Fechada"}
                    </span>
                  )}
                </h4>
                <p className={`text-xs leading-relaxed max-w-lg ${
                  (item as any).isNatalCard ? "text-[#fde2ea]" : "text-gray-600"
                }`}>
                  {isNatal && isNatalBlocked
                    ? "O Cardápio de Natal está temporariamente bloqueado pela administração."
                    : isNatal && isNatalClosed
                    ? (isStoreCurrentlyClosed(blockedConfigs, true).reason || "O Cardápio de Natal está temporariamente indisponível neste horário.")
                    : isEncomendaClosed
                    ? "As encomendas estão temporariamente indisponíveis neste horário."
                    : item.description}
                </p>
              </div>

              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 self-center transition-all duration-300 shadow-3xs relative z-10 ${
                (item as any).isNatalCard
                  ? "bg-white/15 border border-[#c8993a]/60 text-[#e5c678] group-hover:bg-[#e84878] group-hover:text-white"
                  : isStoreClosedItem 
                  ? "bg-white text-gray-500" 
                  : "bg-[#fdeef3] group-hover:bg-[#1a3d28] group-hover:text-[#e5c678] text-[#e84878]"
              }`}>
                <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${!isStoreClosedItem && "group-hover:translate-x-0.5"}`} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
