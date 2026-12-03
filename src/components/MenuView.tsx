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
  const isNatalAuthorized = (email: string | null): boolean => {
    if (!email) return false;
    const clean = email.trim().toLowerCase();
    return clean.includes("sofia") || clean.includes("jeosadaque");
  };

  const serviceItems = [
    // Cardápio temporariamente invisível para clientes conforme solicitação
    {
      id: "encomenda",
      title: "Tortas, Empadões e Box",
      description: "Faça sua encomenda personalizada de bolo ou salgado.",
      icon: ShoppingBag,
      iconBg: "bg-pink-100 text-pink-800",
    },
    ...(isNatalAuthorized(loggedUserEmail) ? [{
      id: "natal",
      title: "Pedidos de Natal",
      description: "Cardápio especial de Natal: Bolo Guirlanda, Torta Kremosa, Tortas de Natal, Rabanadas e Empadões.",
      icon: TreePine,
      iconBg: "bg-emerald-600 text-white shadow-md",
      isNatalCard: true
    }] : []),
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
      <div className="bg-white border border-pink-100/30 rounded-3xl p-6 text-center space-y-3 relative overflow-hidden shadow-md card-brand">
        <div className="absolute right-0 top-0 w-24 h-24 bg-pink-50 rounded-full blur-xl pointer-events-none"></div>
        <div className="absolute left-6 bottom-0 w-16 h-16 bg-amber-50 rounded-full blur-lg pointer-events-none"></div>
        
        <div className="inline-flex items-center gap-1 bg-pink-50 border border-pink-100 px-3 py-1 rounded-full text-pink-700 text-xs font-bold shadow-3xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Atendimento Karolícias</span>
        </div>
        <h3 className="text-xl font-extrabold text-gray-800 leading-tight">Como podemos adoçar sua vida hoje?</h3>
        <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
          Bem vindo a Karolicias. Escolha uma das opções abaixo
        </p>
      </div>

      {/* INTERACTIVE TRACKING SYSTEM CARD (Integrated in Home View) */}
      <section className="bg-white rounded-3xl p-6 shadow-md border border-pink-100/30 relative overflow-hidden card-brand animate-in fade-in duration-300" id="home-tracking-sec">
        <div className="flex items-center space-x-3 mb-5">
          <div className="w-10 h-10 bg-pink-50 border border-pink-100 rounded-full flex items-center justify-center text-pink-600 shrink-0">
            <Search className="w-5.5 h-5.5 text-pink-500" />
          </div>
          <div>
            <h3 className="font-extrabold text-[#3a3a3a] text-base leading-none">Acompanhar meu Pedido</h3>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1.5">Consulte pelo seu nome de cadastro ou pelo protocolo KGL-</p>
          </div>
        </div>

        {/* Search query box */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="w-4.5 h-4.5 text-gray-500" />
          </div>
          <input 
            type="text" 
            id="tracking-input-field"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Ex: Nome ou KGL-121..." 
            className="block w-full pl-11 pr-12 py-3.5 bg-pink-50/80 border border-pink-200 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 focus:bg-white text-sm transition-all font-semibold"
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
            className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md hover:shadow-lg transition-all flex items-center space-x-2 cursor-pointer"
          >
            {isSearching ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
                <span>Buscando...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Buscar Status</span>
              </>
            )}
          </button>
        </div>

        {/* RESULTS VIEWPORT */}
        {searchHasRun && (
          <div className={`mt-8 pt-6 border-t animate-in fade-in duration-300 border-pink-100`}>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                {searchResults === null || searchResults.length === 0 
                  ? "Consulta Finalizada" 
                  : `${searchResults.length} pedido(s) localizado(s)`
                }
              </h4>
              {searchResults && searchResults.length > 0 && (
                <span className="text-[10px] bg-pink-50 text-pink-700 font-bold px-2 py-0.5 rounded border border-pink-100">
                  Acompanhamento Ativo
                </span>
              )}
            </div>

            {searchResults === null || searchResults.length === 0 ? (
              <div className="p-8 text-center bg-pink-50 border border-dashed border-pink-200 rounded-3xl space-y-2">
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
          const isNatalBlockedItem = isNatal && !!blockedConfigs?.natalBlocked;
          const isEncomendaClosed = isEncomenda && isStoreCurrentlyClosed(blockedConfigs).isClosed;
          const isStoreClosedItem = isEncomendaClosed || isNatalBlockedItem;
          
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
                  ? "bg-gradient-to-r from-emerald-50/90 via-white to-rose-50/70 border-2 border-emerald-400/80 hover:border-emerald-600 shadow-md ring-1 ring-emerald-200 card-brand"
                  : "bg-white border border-pink-100/50 hover:border-amber-400 hover:shadow-md card-brand"
              } ${
                isStoreClosedItem ? "opacity-60 cursor-not-allowed grayscale" : "cursor-pointer"
              }`}
              id={`service-nav-${item.id}`}
            >
              <div className={`p-3.5 rounded-xl shrink-0 transition-transform duration-300 shadow-sm ${item.iconBg} ${!isStoreClosedItem && "group-hover:scale-110"}`}>
                <Icon className="w-5.5 h-5.5" />
              </div>
              
              <div className="flex-1 space-y-1">
                <h4 className={`font-extrabold text-sm sm:text-base transition-colors flex items-center gap-1.5 ${
                  isStoreClosedItem ? "text-gray-600" : "text-gray-800 group-hover:text-emerald-700"
                }`}>
                  {item.title}
                  {(item as any).isNatalCard && (
                    <span className="bg-emerald-600 text-white text-[9px] uppercase px-2 py-0.5 rounded-full font-black ml-1.5 shadow-2xs animate-pulse">
                      Natal 🎄
                    </span>
                  )}
                  {isStoreClosedItem && (
                    <span className="bg-rose-100 text-rose-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-black ml-1">
                      {isNatalBlockedItem ? "Bloqueado" : "Fechada"}
                    </span>
                  )}
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed max-w-lg">
                  {isNatalBlockedItem
                    ? "O Cardápio de Natal está temporariamente bloqueado pela administração."
                    : isStoreClosedItem
                    ? "As encomendas estão temporariamente indisponíveis."
                    : item.description}
                </p>
              </div>

              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 self-center transition-all duration-300 shadow-3xs ${
                isStoreClosedItem 
                  ? "bg-white text-gray-500" 
                  : "bg-pink-50 group-hover:bg-amber-400 group-hover text-pink-600"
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
