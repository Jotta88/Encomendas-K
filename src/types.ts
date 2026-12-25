export interface SupabaseConfig {
  url: string;
  key: string;
}

export interface Order {
  id?: string;
  protocol?: string;
  protocolo?: string;
  clientName?: string;
  nomeCliente?: string;
  clientPhone?: string;
  whatsapp?: string;
  status: string;
  pickupDate?: string;
  pickupTime?: string;
  totalValue?: number;
  entranceFee?: number;
  hasTorta?: boolean;
  tortaTamanho?: string;
  tortaMassa?: string;
  tortaRecheiosTradicionais?: string[];
  tortaRecheioEspecial?: string;
  tortaModelo?: string;
  hasMorangoAdicional?: boolean;
  morangoTamanho?: string;
  hasEmpadao?: boolean;
  empadaoForma?: string;
  empadaoRecheio?: string;
  empadaoAdicionais?: string[];
  hasBox?: boolean;
  boxTam?: string;
  boxSabor?: string;
  
  hasMiniBolo?: boolean;
  miniBoloTipo?: string;
  miniBoloMassa?: string;
  miniBoloSabores?: string[];
  
  hasTortaSalgada?: boolean;
  tortaSalgadaTamanho?: string;
  tortaSalgadaSabor?: string;

  hasTortaDoce?: boolean;
  tortaDoceModelo?: string;
  tortaDoceTamanho?: string;
  tortaDoceMassa?: string;
  tortaDoceRecheio?: string;
  tortaDoceRecheiosTradicionais?: string[];
  tortaDoceRecheioEspecial?: string;

  hasDiaDosPaisTorta?: boolean;
  diaDosPaisTortaTamanho?: string;
  diaDosPaisTortaModelo?: string;
  diaDosPaisTortaMassa?: string;
  diaDosPaisTortaRecheios?: string[];
  hasDiaDosPaisCoracaoTrufado?: boolean;
  hasDiaDosPaisTortaNaTaca?: boolean;
  hasDiaDosPaisBox?: boolean;
  diaDosPaisBoxSabor?: string;

  hasMiniSalgados?: boolean;
  miniSalgadoQtd?: string;
  miniSalgadoSabores?: string[];

  isNatalOrder?: boolean;
  isAnoNovoOrder?: boolean;
  hasBoloGuirlanda?: boolean;
  boloGuirlandaQtd?: number;
  hasTortaKremosa?: boolean;
  tortaKremosaSabor?: string;
  tortaKremosaAdicionais?: string[];
  hasTortaNatal?: boolean;
  tortaNatalModelo?: string;
  tortaNatalPeso?: string;
  tortaNatalMassa?: string;
  tortaNatalRecheiosTradicionais?: string[];
  tortaNatalRecheioEspecial?: string;
  hasTortaAnoNovo?: boolean;
  tortaAnoNovoModelo?: string;
  tortaAnoNovoPeso?: string;
  tortaAnoNovoMassa?: string;
  tortaAnoNovoRecheiosTradicionais?: string[];
  tortaAnoNovoRecheioEspecial?: string;
  hasRabanada?: boolean;
  rabanadaQtd?: number;
  hasNatalBox?: boolean;
  natalBoxTamanho?: string;
  natalBoxSabor?: string;
  receipt_base64?: string;
  receipt_url?: string;
  comprovante?: string;
  comprovante_base64?: string;
  comprovante_auto_cleaned?: boolean;
  comprovante_cleaned_at?: string;
  storage_deleted?: boolean;
  storage_deleted_at?: string;
  createdAt?: string;
  items?: any;
  [key: string]: any;
}

export interface AppUser {
  id: string;
  email: string;
  nome?: string;
  telefone?: string;
  data_nascimento?: string;
  avatar_url?: string;
}

export interface ChatMessage {
  id: string | number;
  sender_email: string;
  receiver_email: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface OnlineUser {
  email: string;
  name?: string;
  phone?: string;
  role?: string;
  avatar_url?: string;
  lastActiveAt: string;
  secondsAgo: number;
}

export interface BlockedConfigs {
  isStoreClosed?: boolean;
  closeAfter19?: boolean;
  blockEncomendaSubmit?: boolean;
  blockAnoNovoSubmit?: boolean;
  dates: string[];
  hours: string[];
  sizes: string[];
  models: string[];
  massas: string[];
  recheiosTradicionais: string[];
  recheiosEspeciais: string[];
  adicionaisTorta: string[];
  empadaoFormas: string[];
  empadaoRecheios: string[];
  empadaoAdicionais: string[];
  boxTamanhos: string[];
  boxSabores: string[];
  miniSalgadoQtds: string[];
  miniSalgadoSabores: string[];
  miniBoloTipos?: string[];
  miniBoloMassas?: string[];
  miniBoloSabores?: string[];
  tortaSalgadaSabores?: string[];
  tortaDoceModelos?: string[];
  tortaDoceTamanhos?: string[];
  natalBlocked?: boolean;
  natalHours?: string[];
  anoNovoBlocked?: boolean;
  anoNovoHours?: string[];
  boloGuirlandaBlocked?: boolean;
  tortaKremosaSabores?: string[];
  tortaKremosaAdicionais?: string[];
  tortaNatalModelos?: string[];
  tortaNatalPesos?: string[];
  tortaNatalMassas?: string[];
  tortaNatalRecheiosTradicionais?: string[];
  tortaNatalRecheiosEspeciais?: string[];
  anoNovoModelos?: string[];
  anoNovoPesos?: string[];
  anoNovoMassas?: string[];
  anoNovoRecheiosTradicionais?: string[];
  anoNovoRecheiosEspeciais?: string[];
  rabanadaBlocked?: boolean;
  natalEmpadaoFormas?: string[];
  natalEmpadaoRecheios?: string[];
  natalEmpadaoAdicionais?: string[];
  natalBoxTamanhos?: string[];
  natalBoxSabores?: string[];
}

export interface SaksRequest {
  id?: string;
  protocolo?: string;
  protocol?: string;
  author?: string;
  nomeCompleto?: string;
  nome?: string;
  action?: string;
  category?: string;
  tipo?: string;
  produtoEspecifico?: string;
  details?: string;
  descricaoProblema?: string;
  telefoneContato?: string;
  whatsapp?: string;
  status?: string;
  timestamp?: string;
  formatted_time?: string;
  createdAt?: string;
  [key: string]: any;
}

export interface SuporteRequest {
  id?: string;
  protocolo?: string;
  protocol?: string;
  author?: string;
  nomeCompleto?: string;
  nome?: string;
  assuntoPrincipal?: string;
  motivo?: string;
  descricaoAssunto?: string;
  telefoneRetorno?: string;
  whatsapp?: string;
  numeroPedido?: string;
  status?: string;
  timestamp?: string;
  created_at?: string;
  createdAt?: string;
  [key: string]: any;
}

