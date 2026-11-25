import { isStoreCurrentlyClosed } from "../utils/storeStatus";
import { BlockedConfigs } from "../types";
import React, { useState } from 'react';
import { 
  Sparkles, 
  Check, 
  Plus, 
  ShoppingBag, 
  Eye, 
  X, 
  ArrowRight,
  Heart,
  Star,
  Info
} from 'lucide-react';

interface CardapioViewProps {
  onSelectProduct?: (productType: string) => void;
  onNavigate?: (tab: string) => void;
  blockedConfigs?: BlockedConfigs;
}

interface ProductItem {
  id: string;
  type: string;
  category: 'tortas_doces' | 'tortas_salgadas' | 'empadoes' | 'salgados' | 'boxes' | 'mini_bolos';
  name: string;
  image: string;
  fallbackImage: string;
  desc: string;
  priceTag: string;
  badge?: string;
  highlights: string[];
  details: {
    tamanhos: string;
    massas?: string;
    recheios: string;
    antecedencia: string;
  };
}

export const CardapioView: React.FC<CardapioViewProps> = ({ 
  onSelectProduct = () => {}, 
  onNavigate,
  blockedConfigs
}) => {
  const [closedModalMessage, setClosedModalMessage] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [modalProduct, setModalProduct] = useState<ProductItem | null>(null);

  const categories = [
    { id: 'todos', label: 'Todas as Delícias' },
    { id: 'tortas_doces', label: 'Tortas Doces' },
    { id: 'tortas_salgadas', label: 'Tortas Salgadas' },
    { id: 'empadoes', label: 'Empadões Artesanais' },
    { id: 'salgados', label: 'Mini Salgados' },
    { id: 'boxes', label: 'Sobremesas no Box' },
    { id: 'mini_bolos', label: 'Mini Bolos' },
  ];

  const products: ProductItem[] = [
    // 1. TORTAS DOCES
    {
      id: 'td-1',
      type: 'torta_doce',
      category: 'tortas_doces',
      name: 'Torta Doce Clássica - Modelo 1',
      image: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      fallbackImage: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      badge: 'Mais Pedida',
      desc: 'Massa artesanal super fofinha, recheio generoso com brigadeiro gourmet ou ninho, acabamento refinado com bico e morangos frescos selecionados.',
      priceTag: 'A partir de R$ 130,00',
      highlights: [
        'Tamanho P (15cm / ~1,5kg): Até 10 pessoas — R$ 130,00',
        'Tamanho M (20cm / ~2,2kg): Até 18 pessoas — R$ 220,00',
        'Tamanho G (25cm / ~3,8kg): Até 35 pessoas — R$ 280,00',
        'Morangos Adicionais: P (+R$ 10), M (+R$ 15), G (+R$ 20)',
        'Opções de Massa: Baunilha amanteigada ou Chocolate 50% Cacau',
        'Recheios Tradicionais: Brigadeiro tradicional, Ninho cremoso, Beijinho de coco, Doce de Leite'
      ],
      details: {
        tamanhos: 'P (~1,5kg / até 10 pessoas - R$ 130) | M (~2,2kg / até 18 pessoas - R$ 220) | G (~3,8kg / até 35 pessoas - R$ 280)',
        massas: 'Massa Branca (Baunilha) ou Massa Chocolate (Cacau 50%)',
        recheios: 'Até 2 opções de recheios tradicionais inclusos',
        antecedencia: 'Mínimo de 24 horas de antecedência'
      }
    },
    {
      id: 'td-2',
      type: 'torta_doce',
      category: 'tortas_doces',
      name: 'Torta Ninho & Morangos - Modelo 2',
      image: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      fallbackImage: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      badge: 'Favorita',
      desc: 'Combinação perfeita e irresistível de brigadeiro de Leite Ninho cremoso com pedaços de morangos frescos no recheio e topo.',
      priceTag: 'A partir de R$ 130,00',
      highlights: [
        'Tamanho P: R$ 130,00 | Tamanho M: R$ 220,00 | Tamanho G: R$ 280,00',
        'Leite Ninho genuíno com morangos frescos',
        'Brigadeiros enrolados à mão para decoração e morangos frescos',
        'Morangos Adicionais: P (+R$ 10), M (+R$ 15), G (+R$ 20)'
      ],
      details: {
        tamanhos: 'P (~1,5kg - R$ 130) | M (~2,2kg - R$ 220) | G (~3,8kg - R$ 280)',
        massas: 'Massa Branca ou Chocolate',
        recheios: 'Leite Ninho + Morangos frescos',
        antecedencia: 'Mínimo de 24 horas'
      }
    },
    {
      id: 'td-3',
      type: 'torta_doce',
      category: 'tortas_doces',
      name: 'Torta Red Velvet & Recheios Especiais Premium',
      image: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      fallbackImage: 'https://i.ibb.co/KpLbyJML/modelo-de-torta.png',
      badge: 'Premium',
      desc: 'Para quem busca exclusividade: Red Velvet com massa aveludada vermelha e recheio duplo de cream cheese, ou Ninho com Geleia Artesanal de Frutas Vermelhas.',
      priceTag: 'A partir de R$ 130,00',
      highlights: [
        'Tamanho P: R$ 130,00 | Tamanho M: R$ 220,00 | Tamanho G: R$ 280,00',
        'Opção Red Velvet legítima com recheio duplo oficial de cream cheese',
        'Opção Ninho com Geleia caseira de Frutas Vermelhas selecionadas',
        'Exige 48h de antecedência mínima de preparo'
      ],
      details: {
        tamanhos: 'P (~1,5kg - R$ 130) | M (~2,2kg - R$ 220) | G (~3,8kg - R$ 280)',
        massas: 'Massa Red Velvet Especial ou Massa Tradicional',
        recheios: 'Red Velvet Cream Cheese ou Ninho com Frutas Vermelhas',
        antecedencia: '⏰ Mínimo de 48 horas de antecedência'
      }
    },

    // 2. TORTAS SALGADAS
    {
      id: 'ts-1',
      type: 'torta_salgada',
      category: 'tortas_salgadas',
      name: 'Torta Salgada de Frango Cremoso',
      image: 'https://i.ibb.co/cKW8z3hj/torta-salgada.jpg',
      fallbackImage: 'https://i.ibb.co/cKW8z3hj/torta-salgada.jpg',
      badge: 'Tradicional',
      desc: 'Deliciosa torta de pão de forma intercalada com recheio farto de frango desfiado temperado com ervas, milho, cenoura ralada, requeijão Catupiry e cobertura crocante de batata palha.',
      priceTag: 'R$ 140,00 (ou R$ 145,00 c/ passas)',
      highlights: [
        'Aprox. 1.300kg — Serve aproximadamente 8 pessoas fartamente',
        'Frango Tradicional: R$ 140,00',
        'Frango com Passas: R$ 145,00',
        'Super úmida, bem recheada e finalizada com requeijão cremoso e batata palha'
      ],
      details: {
        tamanhos: 'Tamanho Único (~1,300kg - serve ~8 pessoas)',
        recheios: 'Frango com Requeijão Cremoso (opção com ou sem passas)',
        antecedencia: 'Mínimo de 24 horas'
      }
    },
    {
      id: 'ts-2',
      type: 'torta_salgada',
      category: 'tortas_salgadas',
      name: 'Torta Salgada Nobre de Camarão',
      image: 'https://i.ibb.co/cKW8z3hj/torta-salgada.jpg',
      fallbackImage: 'https://i.ibb.co/cKW8z3hj/torta-salgada.jpg',
      badge: 'Gourmet',
      desc: 'Camadas de pão de forma fofinho recheadas com camarões frescos selecionados, refogados no azeite com temperos da horta, molho cremoso especial, cenoura, milho e batata palha fininha.',
      priceTag: 'R$ 200,00',
      highlights: [
        'Aprox. 998g — Serve aproximadamente 8 pessoas',
        'Camarões selecionados de primeira linha',
        'Recheio extremamente aveludado com requeijão legítimo',
        'Ideal para ocasiões especiais e celebrações sofisticadas'
      ],
      details: {
        tamanhos: 'Tamanho Único (~998g - serve ~8 pessoas)',
        recheios: 'Camarão Especial Cremoso com Requeijão',
        antecedencia: 'Mínimo de 24 horas'
      }
    },

    // 3. EMPADÕES ARTESANAIS
    {
      id: 'emp-1',
      type: 'empadao',
      category: 'empadoes',
      name: 'Empadão Artesanal de Frango Supremo',
      image: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      fallbackImage: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      badge: 'Campeão de Vendas',
      desc: 'Massa podre artesanal que derrete na boca feita com manteiga de verdade. Recheio generoso de frango supremo temperado com Catupiry.',
      priceTag: 'Retangular R$ 90,00 | Redondo R$ 150,00',
      highlights: [
        'Forma Retangular (serve 4 pessoas): R$ 90,00',
        'Forma Redonda Festas (serve 10 pessoas): R$ 150,00',
        'Adicionais extras: Requeijão Cremoso, Geleia de Pimenta, Cream Cheese, Azeitonas (+R$ 5 Retangular / +R$ 15 Redondo)',
        'Massa douradinha, crocante e recheio úmido que não fica seco'
      ],
      details: {
        tamanhos: 'Retangular (4 pessoas - R$ 90) ou Redondo Festas (10 pessoas - R$ 150)',
        recheios: 'Frango Supremo com Catupiry legítimo',
        antecedencia: 'Mínimo de 24 horas'
      }
    },
    {
      id: 'emp-2',
      type: 'empadao',
      category: 'empadoes',
      name: 'Empadão Artesanal de Carne de Sol',
      image: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      fallbackImage: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      badge: 'Sabor Regional',
      desc: 'Carne de sol artesanal desfiada, refogada na manteiga de garrafa com cebola douradinha e coberta com Catupiry cremoso na autêntica massa podre Karolícias.',
      priceTag: 'Retangular R$ 120,00 | Redondo R$ 180,00',
      highlights: [
        'Forma Retangular (serve 4 pessoas): R$ 120,00',
        'Forma Redonda Festas (serve 10 pessoas): R$ 180,00',
        'Adicionais opcionais: Requeijão Cremoso, Geleia de Pimenta, Cream Cheese (+R$ 5 / +R$ 15)',
        'Sabor marcante e recheio farto de carne de sol legítima'
      ],
      details: {
        tamanhos: 'Retangular (4 pessoas - R$ 120) ou Redondo Festas (10 pessoas - R$ 180)',
        recheios: 'Carne de Sol Refogada com Catupiry',
        antecedencia: 'Mínimo de 24 horas'
      }
    },
    {
      id: 'emp-3',
      type: 'empadao',
      category: 'empadoes',
      name: 'Empadão Artesanal de Camarão Fresco',
      image: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      fallbackImage: 'https://i.ibb.co/4nnJP87M/b457b859-201f-444d-a6fc-44d19bb23e8d.jpg',
      badge: 'Especial',
      desc: 'Camarões frescos refogados com ervas e azeite, envolvidos em molho cremoso suave com Catupiry legítimo na nossa tradicional massa amanteigada.',
      priceTag: 'Retangular R$ 140,00 | Redondo R$ 180,00',
      highlights: [
        'Forma Retangular (serve 4 pessoas): R$ 140,00',
        'Forma Redonda Festas (serve 10 pessoas): R$ 180,00',
        'Adicionais: Requeijão Cremoso, Geleia de Pimenta, Cream Cheese (+R$ 5 / +R$ 15)',
        'Camarão de primeira qualidade bem encorpado'
      ],
      details: {
        tamanhos: 'Retangular (4 pessoas - R$ 140) ou Redondo Festas (10 pessoas - R$ 180)',
        recheios: 'Camarão Fresco com Catupiry',
        antecedencia: 'Mínimo de 24 horas'
      }
    },

    // 4. MINI SALGADOS
    {
      id: 'salg-1',
      type: 'mini_salgados',
      category: 'salgados',
      name: 'Cento de Mini Salgados Fritos para Festa (18g)',
      image: 'https://i.ibb.co/Fbk51C34/mini-salgados.jpg',
      fallbackImage: 'https://i.ibb.co/Fbk51C34/mini-salgados.jpg',
      badge: 'Festa Perfeita',
      desc: 'Mini salgados artesanais de festa tamanho padronizado de 18g cada, fritos com casquinha crocante e sequinha. Diversos sabores para agradar todos os convidados.',
      priceTag: '50 un: R$ 85,00 | 100 un: R$ 149,90',
      highlights: [
        'Meio Cento (50 unidades): R$ 85,00 — escolha até 2 sabores',
        'Cento Completo (100 unidades): R$ 149,90 — escolha até 4 sabores',
        'Tamanho perfeito de coquetel/festa com 18g cada',
        'Sabores: Coxinha de Frango, Risole de Carne de Sol, Quibe, Risole de Pizza e Bolinha de Queijo'
      ],
      details: {
        tamanhos: 'Meio Cento (50 unidades - R$ 85,00) ou Cento (100 unidades - R$ 149,90)',
        recheios: 'Coxinha de Frango (18g), Risole Carne de Sol (18g), Quibe (18g), Risole de Pizza (18g), Bolinha de Queijo (18g)',
        antecedencia: 'Mínimo de 24 horas'
      }
    },

    // 5. SOBREMESAS NO BOX
    {
      id: 'box-1',
      type: 'box_doces',
      category: 'boxes',
      name: 'Sobremesa no Box Karolícias',
      image: 'https://i.ibb.co/zhNTfyf2/sobremesa-no-box-tamanhos.jpg',
      fallbackImage: 'https://i.ibb.co/zhNTfyf2/sobremesa-no-box-tamanhos.jpg',
      badge: 'Sucesso Absoluto',
      desc: 'Nossa famosa e aclamada sobremesa em camadas servida na caixa transparente presenteável. Camadas fartas de bolo úmido, cremes artesanais de Ninho, brigadeiro belga, morangos e doces finos.',
      priceTag: 'P: a partir de R$ 90 | M: R$ 140 | G: R$ 190',
      highlights: [
        'Box Pequeno (950ml - até 3 pessoas): R$ 90 a R$ 100',
        'Box Médio (1,45L - até 8 pessoas): R$ 140 a R$ 150',
        'Box Grande (2,2L - até 15 pessoas): R$ 190 a R$ 200',
        'Sabores Tradicionais: Ninho c/ Morango, Chocolate c/ Morango, Ouro Branco, Sonho de Valsa, Limão Suave, Abacaxi, Surpresa de Uva',
        'Sabores Especiais Plus: Ninho c/ Frutas Vermelhas (48h), Ferrero Rocher'
      ],
      details: {
        tamanhos: 'Pequeno (950ml / até 3 pessoas) | Médio (1,45L / até 8 pessoas) | Grande (2,2L / até 15 pessoas)',
        recheios: 'Ninho c/ Morango, Ferrero Rocher, Frutas Vermelhas, Ouro Branco, Sonho de Valsa, Maracujá c/ Chocolate',
        antecedencia: 'Mínimo de 24 horas (48h para Ninho com Frutas Vermelhas)'
      }
    },

    // 6. MINI BOLOS
    {
      id: 'mb-1',
      type: 'mini_bolo',
      category: 'mini_bolos',
      name: 'Mini Bolo Artesanal Karolícias (Opção 1 & 2)',
      image: 'https://i.ibb.co/VpNQTbkW/mini-bolo-1.jpg',
      fallbackImage: 'https://i.ibb.co/JN0chFY/mini-bolo-2.jpg',
      badge: 'Individual Fofo',
      desc: 'Mini bolo artesanal em tamanho único individual de aprox. 450g. Massa fofinha, recheio duplo generoso e decorações temáticas com mensagens de afeto.',
      priceTag: 'R$ 60,00 (Tamanho Único ~450g)',
      highlights: [
        'Tamanho único de aprox. 450g — R$ 60,00',
        'Modelos disponíveis: Opção 1 e Opção 2 com decorações especiais',
        'Massa branca de baunilha ou chocolate cacau 50%',
        'Recheios: Brigadeiro Tradicional, Ninho Cremoso ou Doce de Leite',
        'Acompanha embalagem transparente com laço especial'
      ],
      details: {
        tamanhos: 'Tamanho único individual (~450g - R$ 60,00)',
        massas: 'Massa Branca (Baunilha) ou Massa Chocolate (Cacau 50%)',
        recheios: 'Brigadeiro Tradicional, Ninho Cremoso, Doce de Leite',
        antecedencia: 'Mínimo de 24 horas'
      }
    }
  ];

  const filteredProducts = selectedCategory === 'todos'
    ? products
    : products.filter(p => p.category === selectedCategory);

  const handleOrderClick = (productType: string) => {
    const closure = isStoreCurrentlyClosed(blockedConfigs);
    if (closure.isClosed) {
      setClosedModalMessage(closure.reason || "Nosso horário de recebimento de encomendas encerra às 19:30. O sistema está fechado para novos pedidos neste horário.");
      return;
    }
    onSelectProduct(productType);
    if (onNavigate) {
      onNavigate('encomenda');
    }
  };

  return (
    <div className="py-6 px-4 sm:px-6 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-300">
      
      {/* Hero Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm text-center relative overflow-hidden card-brand">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-pink-50 text-pink-700 border border-pink-100 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Cardápio Oficial Karolícias
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">
          Feito à mão, com carinho e ingredientes de primeira qualidade
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Conheça nosso cardápio completo de tortas doces, empadões amanteigados, salgados crocantes e sobremesas que encantam os olhos e o paladar.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`whitespace-nowrap px-4 py-2.5 rounded-full text-xs font-black transition-all cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-pink-600 text-white shadow-md shadow-pink-200 scale-105'
                : 'bg-white text-gray-700 border border-pink-100 hover:border-pink-300 hover:bg-pink-50/50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((prod) => (
          <div
            key={prod.id}
            className="bg-white rounded-3xl border border-pink-100/70 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group card-brand"
          >
            {/* Product Image Header */}
            <div className="relative aspect-4/3 w-full bg-pink-50 overflow-hidden cursor-pointer" onClick={() => setModalProduct(prod)}>
              <img
                src={prod.image}
                alt={prod.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== prod.fallbackImage) {
                    target.src = prod.fallbackImage;
                  }
                }}
                className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-white text-xs font-bold flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  <span>Ver Detalhes do Produto</span>
                </span>
              </div>
              {prod.badge && (
                <span className="absolute top-3 right-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-pink-600 text-white shadow-sm">
                  {prod.badge}
                </span>
              )}
            </div>

            {/* Product Body */}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <h3 
                  onClick={() => setModalProduct(prod)}
                  className="font-black text-base text-gray-900 group-hover:text-pink-600 transition-colors cursor-pointer"
                >
                  {prod.name}
                </h3>
                <p className="text-xs text-gray-600 mt-1.5 leading-relaxed line-clamp-3">
                  {prod.desc}
                </p>

                {/* Highlights */}
                <div className="mt-4 space-y-1.5">
                  {prod.highlights.slice(0, 2).map((h, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] font-semibold text-gray-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-100">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                      <span className="line-clamp-1">{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price & Action */}
              <div className="pt-3 border-t border-pink-100/60 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-600 block">Preço</span>
                  <span className="text-xs font-black text-pink-600">
                    {prod.priceTag}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModalProduct(prod)}
                    className="p-2.5 rounded-xl border border-pink-200 text-gray-700 hover:text-pink-600 hover:bg-pink-50 transition cursor-pointer"
                    title="Ver ficha completa"
                  >
                    <Info className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOrderClick(prod.type)}
                    className="px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-black text-xs shadow-md shadow-pink-200 flex items-center gap-1.5 transition-all hover:scale-102 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Encomendar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Orders Banner */}
      <div className="bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg">
        <div className="space-y-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-1 bg-white/20 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">
            <Heart className="w-3 h-3 text-white fill-white" />
            <span>Sob Medida</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            Deseja uma encomenda personalizada?
          </h2>
          <p className="text-xs text-pink-100 max-w-xl">
            Fazemos bolos de aniversário, topos personalizados, docinhos finos e kits corporativos. Monte seu pedido agora mesmo na aba de encomendas!
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleOrderClick('torta_doce')}
          className="whitespace-nowrap px-6 py-3.5 bg-white text-pink-600 hover:bg-pink-50 font-black rounded-2xl text-xs shadow-md transition-all hover:scale-105 cursor-pointer shrink-0"
        >
          Ir para Formulário de Encomenda
        </button>
      </div>

      {/* PRODUCT DETAILS MODAL */}
      {modalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200 max-h-[90vh]">
            
            {/* Modal Image */}
            <div className="relative aspect-16/9 w-full bg-pink-50">
              <img
                src={modalProduct.image}
                alt={modalProduct.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== modalProduct.fallbackImage) {
                    target.src = modalProduct.fallbackImage;
                  }
                }}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setModalProduct(null)}
                className="absolute top-3 right-3 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {modalProduct.badge && (
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-pink-600 text-white shadow">
                  {modalProduct.badge}
                </span>
              )}
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div>
                <h3 className="font-black text-xl text-gray-900">
                  {modalProduct.name}
                </h3>
                <span className="text-sm font-black text-pink-600 mt-1 block">
                  {modalProduct.priceTag}
                </span>
                <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                  {modalProduct.desc}
                </p>
              </div>

              {/* Specifications */}
              <div className="bg-pink-50/60 border border-pink-100 rounded-2xl p-4 space-y-2.5">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-wider">
                  Especificações & Informações
                </h4>
                <div className="text-xs text-gray-700 space-y-1.5">
                  <p><strong>Tamanhos / Porções:</strong> {modalProduct.details.tamanhos}</p>
                  {modalProduct.details.massas && (
                    <p><strong>Massas Disponíveis:</strong> {modalProduct.details.massas}</p>
                  )}
                  <p><strong>Opções de Recheio:</strong> {modalProduct.details.recheios}</p>
                  <p><strong>Prazo de Produção:</strong> {modalProduct.details.antecedencia}</p>
                </div>
              </div>

              {/* All Highlights */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-wider">
                  Destaques deste Produto
                </h4>
                <div className="space-y-1.5">
                  {modalProduct.highlights.map((h, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs font-semibold text-gray-700">
                      <div className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-100">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setModalProduct(null)}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100 transition cursor-pointer"
              >
                Fechar
              </button>

              <button
                type="button"
                onClick={() => {
                  const type = modalProduct.type;
                  setModalProduct(null);
                  handleOrderClick(type);
                }}
                className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-black shadow-md flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Montar Encomenda deste Produto</span>
              </button>
            </div>
          </div>
        </div>
      )}
          {/* Modal de Aviso de Fechamento após 19h */}
      {closedModalMessage && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-pink-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mx-auto border border-rose-100 shadow-sm">
              <span className="text-2xl">🔒</span>
            </div>
            <h4 className="mt-4 text-base font-black text-gray-900 leading-tight">Encomendas Fechadas</h4>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              {closedModalMessage}
            </p>
            <button
              onClick={() => setClosedModalMessage("")}
              className="mt-5 w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-black shadow-md transition duration-150 cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CardapioView;
