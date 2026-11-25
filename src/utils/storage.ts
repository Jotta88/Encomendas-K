import { Order, SaksRequest, SuporteRequest, BlockedConfigs } from '../types';

const ORDERS_KEY = 'karolicias_orders';
const SAKS_KEY = 'karolicias_saks';
const SUPORTE_KEY = 'karolicias_suporte';
const BLOCKED_KEY = 'karolicias_blocked_configs';
const DRAFT_ENCOMENDA_KEY = 'karolicias_draft_encomenda';

export const INITIAL_BLOCKED_CONFIGS: BlockedConfigs = {
  dates: [],
  hours: [],
  isStoreClosed: false,
  closeAfter19: false,
  models: [],
  massas: [],
  sizes: [],
  recheiosTradicionais: [],
  recheiosEspeciais: [],
  adicionaisTorta: [],
  tortaSalgadaSabores: [],
  empadaoRecheios: [],
  empadaoFormas: [],
  empadaoAdicionais: ['Azeitonas / Uvas Passas'],
  miniSalgadoSabores: [],
  miniSalgadoQtds: [],
  boxSabores: ['limao', 'ferrero_rocher', 'maracuja_choc_preto', 'surpresa_uva'],
  boxTamanhos: ['P'],
  miniBoloTipos: [],
  miniBoloMassas: [],
  miniBoloSabores: [],
};

// Seed initial demo orders if completely empty
const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: 'ord-101',
    protocolo: 'KRL-849201',
    createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    nomeCliente: 'Mariana Souza',
    whatsapp: '(98) 98845-3281',
    email: 'mariana@exemplo.com',
    unidadeRetirada: 'Unidade Cohatrac (Shopping Passeio)',
    dataRetirada: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    horarioRetirada: '15:00',
    itens: [
      {
        id: 'item-1',
        tipo: 'torta_doce',
        nome: 'Torta Doce Especial Aro 20',
        modelo: 'Modelo 2 - Ninho com Morangos',
        massa: 'Chocolate (Cacau 50%)',
        recheio: 'Ninho',
        recheiosSelecionados: ['Ninho'],
        tamanho: 'Aro 20 (20 a 25 fatias)',
        adicionais: ['Topo de Bolo Personalizado'],
        observacoes: 'Escrever "Parabéns Lucas"',
        quantidade: 1,
        precoUnitario: 185.0,
        precoTotal: 185.0,
        personalizacaoTexto: 'Parabéns Lucas 10 anos',
      },
      {
        id: 'item-2',
        tipo: 'mini_salgados',
        nome: 'Cento de Mini Salgados Fritos',
        tamanho: '100 unidades (Cento)',
        recheiosSelecionados: ['Coxinha de Frango', 'Bolinha de Queijo', 'Kibe com Requeijão'],
        quantidade: 1,
        precoUnitario: 120.0,
        precoTotal: 120.0,
      }
    ],
    valorTotal: 305.0,
    formaPagamento: 'PIX_SINAL_50',
    valorSinal: 152.5,
    status: 'Confirmado',
    observacoesGerais: 'Cliente virá de carro retirar.',
  },
  {
    id: 'ord-102',
    protocolo: 'KRL-912830',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    nomeCliente: 'Carlos Alberto Lima',
    whatsapp: '(98) 99111-4048',
    unidadeRetirada: 'Unidade Cohatrac (Shopping Passeio)',
    dataRetirada: new Date(Date.now() + 86400000 * 1).toISOString().split('T')[0],
    horarioRetirada: '17:00',
    itens: [
      {
        id: 'item-3',
        tipo: 'empadao',
        nome: 'Empadão Família Frango com Catupiry',
        tamanho: 'Forma Grande (Aprox 2.5kg)',
        recheio: 'Frango Desfiado com Catupiry Original',
        adicionais: ['Azeitonas / Uvas Passas'],
        quantidade: 1,
        precoUnitario: 140.0,
        precoTotal: 140.0,
      }
    ],
    valorTotal: 140.0,
    formaPagamento: 'CARTAO_RETIRADA',
    status: 'Em Produção',
  }
];

export function getOrders(): Order[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(INITIAL_DEMO_ORDERS));
      return INITIAL_DEMO_ORDERS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DEMO_ORDERS;
  }
}

export function saveOrders(orders: Order[]): void {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    // Trigger custom window event for instant cross-component updates
    window.dispatchEvent(new CustomEvent('karolicias_orders_updated', { detail: orders }));
  } catch (err) {
    console.error('Failed to save orders:', err);
  }
}

export function addOrder(order: Order): void {
  const current = getOrders();
  const updated = [order, ...current];
  saveOrders(updated);
}

export function updateOrderStatus(orderId: string, status: Order['status']): void {
  const current = getOrders();
  const updated = current.map(o => o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o);
  saveOrders(updated);
}

// SAKS (Ouvidoria)
export function getSaksRequests(): SaksRequest[] {
  try {
    const raw = localStorage.getItem(SAKS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveSaksRequests(saks: SaksRequest[]): void {
  try {
    localStorage.setItem(SAKS_KEY, JSON.stringify(saks));
    window.dispatchEvent(new CustomEvent('karolicias_saks_updated', { detail: saks }));
  } catch (err) {
    console.error('Failed to save saks:', err);
  }
}

export function addSaksRequest(saks: SaksRequest): void {
  const current = getSaksRequests();
  saveSaksRequests([saks, ...current]);
}

// Suporte
export function getSuporteRequests(): SuporteRequest[] {
  try {
    const raw = localStorage.getItem(SUPORTE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveSuporteRequests(reqs: SuporteRequest[]): void {
  try {
    localStorage.setItem(SUPORTE_KEY, JSON.stringify(reqs));
    window.dispatchEvent(new CustomEvent('karolicias_suporte_updated', { detail: reqs }));
  } catch (err) {
    console.error('Failed to save suporte:', err);
  }
}

export function addSuporteRequest(req: SuporteRequest): void {
  const current = getSuporteRequests();
  saveSuporteRequests([req, ...current]);
}

// Blocked configs
export function getBlockedConfigs(): BlockedConfigs {
  try {
    const raw = localStorage.getItem(BLOCKED_KEY);
    if (!raw) return INITIAL_BLOCKED_CONFIGS;
    return { ...INITIAL_BLOCKED_CONFIGS, ...JSON.parse(raw) };
  } catch {
    return INITIAL_BLOCKED_CONFIGS;
  }
}

export function saveBlockedConfigs(configs: BlockedConfigs): void {
  try {
    localStorage.setItem(BLOCKED_KEY, JSON.stringify(configs));
    window.dispatchEvent(new CustomEvent('karolicias_blocked_updated', { detail: configs }));
  } catch (err) {
    console.error('Failed to save blocked configs:', err);
  }
}

// DRAFT ENCOMENDA: Keep customer's in-progress order so it is NEVER lost during file attachment or page reload!
export function getDraftEncomenda(): any | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_ENCOMENDA_KEY) || localStorage.getItem(DRAFT_ENCOMENDA_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveDraftEncomenda(draft: any): void {
  try {
    const str = JSON.stringify(draft);
    sessionStorage.setItem(DRAFT_ENCOMENDA_KEY, str);
    localStorage.setItem(DRAFT_ENCOMENDA_KEY, str);
  } catch {
    // Ignore quota issues
  }
}

export function clearDraftEncomenda(): void {
  try {
    sessionStorage.removeItem(DRAFT_ENCOMENDA_KEY);
    localStorage.removeItem(DRAFT_ENCOMENDA_KEY);
  } catch {
    // Ignore
  }
}
