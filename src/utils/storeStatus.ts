import { BlockedConfigs } from '../types';

export const ALL_CLOCK_HOURS = Array.from(
  { length: 24 },
  (_, i) => `${String(i).padStart(2, '0')}:00`
);

export const OPERATIONAL_TIME_SLOTS = [
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00'
];

/**
 * Retorna o horário oficial de Brasília (São Luís / UTC-3) com precisão
 */
export function getBrasiliaTime(): {
  hour: number;
  minutes: number;
  seconds: number;
  dateStr: string;
  timeFormatted: string;
  isPast19h: boolean;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const parts = formatter.formatToParts(now);
  const partMap: Record<string, string> = {};
  parts.forEach((p) => {
    partMap[p.type] = p.value;
  });

  const rawHour = parseInt(partMap.hour, 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minutes = parseInt(partMap.minute, 10);
  const seconds = parseInt(partMap.second, 10);
  const dateStr = `${partMap.year}-${partMap.month}-${partMap.day}`;
  const timeFormatted = `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  // Horário após as 19:30:00 (de 19:30 em diante)
  const isPastClosing = hour > 19 || (hour === 19 && minutes >= 30);

  return {
    hour,
    minutes,
    seconds,
    dateStr,
    timeFormatted,
    isPast19h: isPastClosing
  };
}

/**
 * Retorna true se já passou das 19:30 no horário oficial de Brasília
 */
export function isPast1930Brasilia(): boolean {
  const { hour, minutes } = getBrasiliaTime();
  return hour > 19 || (hour === 19 && minutes >= 30);
}

/**
 * Retorna a data de amanhã (YYYY-MM-DD) no horário oficial de Brasília
 */
export function getTomorrowBrasiliaDate(): string {
  const { dateStr } = getBrasiliaTime();
  const [y, m, d] = dateStr.split('-').map(Number);
  const amanha = new Date(y, m - 1, d);
  amanha.setDate(amanha.getDate() + 1);
  return `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(amanha.getDate()).padStart(2, '0')}`;
}

/**
 * Verifica se a loja está efetivamente fechada para novas solicitações/encomendas
 * @param blockedConfigs Configurações de bloqueio ativas
 * @param isAnoNovo Se true, valida apenas os bloqueios próprios de Ano Novo (anoNovoBlocked / anoNovoHours), ignorando bloqueios de horários de encomendas
 */
export function isStoreCurrentlyClosed(
  blockedConfigs?: BlockedConfigs,
  isAnoNovo?: boolean
): {
  isClosed: boolean;
  reason: string;
} {
  // Pedidos de Ano Novo possuem seus próprios bloqueios exclusivos
  if (isAnoNovo) {
    if (blockedConfigs?.anoNovoBlocked) {
      return {
        isClosed: true,
        reason: 'O Cardápio de Pedidos de Ano Novo está temporariamente bloqueado pela administração.'
      };
    }

    const { hour, dateStr } = getBrasiliaTime();
    const currentHourSlot = `${String(hour).padStart(2, '0')}:00`;

    // Bloqueio por horário do relógio para pedidos de Ano Novo
    if (blockedConfigs?.anoNovoHours && blockedConfigs.anoNovoHours.length > 0) {
      const isAllClockBlocked = ALL_CLOCK_HOURS.every((slot) => blockedConfigs.anoNovoHours?.includes(slot));
      const isAllOperationalBlocked = OPERATIONAL_TIME_SLOTS.every((slot) => blockedConfigs.anoNovoHours?.includes(slot));

      if (isAllClockBlocked || isAllOperationalBlocked) {
        return {
          isClosed: true,
          reason: 'Todos os horários para pedidos de Ano Novo estão bloqueados pela administração no momento.'
        };
      }

      if (isSlotBlocked(dateStr, currentHourSlot, blockedConfigs, true)) {
        return {
          isClosed: true,
          reason: `Os pedidos de Ano Novo estão bloqueados neste horário (${currentHourSlot}). Tente novamente em um horário liberado.`
        };
      }
    }

    return {
      isClosed: false,
      reason: ''
    };
  }

  // 1. Bloqueio manual direto pelo painel de administração (aplica-se a encomendas comuns)
  if (blockedConfigs?.isStoreClosed) {
    return {
      isClosed: true,
      reason: 'A loja está fechada temporariamente para novas encomendas pela administração.'
    };
  }

  const { hour, dateStr } = getBrasiliaTime();
  const currentHourSlot = `${String(hour).padStart(2, '0')}:00`;

  // 2. Bloqueio por horário do relógio (00:00 às 23:00): bloqueia encomendas comuns durante qualquer hora bloqueada
  if (blockedConfigs?.hours && blockedConfigs.hours.length > 0) {
    const isAllClockBlocked = ALL_CLOCK_HOURS.every((slot) => blockedConfigs.hours.includes(slot));
    const isAllOperationalBlocked = OPERATIONAL_TIME_SLOTS.every((slot) => blockedConfigs.hours.includes(slot));

    if (isAllClockBlocked || isAllOperationalBlocked) {
      return {
        isClosed: true,
        reason: 'Todos os horários para novas encomendas estão bloqueados pela administração no momento.'
      };
    }

    if (isSlotBlocked(dateStr, currentHourSlot, blockedConfigs)) {
      return {
        isClosed: true,
        reason: `Os pedidos de encomendas estão bloqueados neste horário (${currentHourSlot}). Tente novamente em um horário liberado.`
      };
    }
  }

  return {
    isClosed: false,
    reason: ''
  };
}

/**
 * Verifica se um horário específico para uma data está bloqueado
 * @param isAnoNovo Se true, verifica os bloqueios de anoNovoHours; se false, verifica hours de encomendas comuns
 */
export function isSlotBlocked(
  dateStr: string,
  slot: string,
  blockedConfigs?: BlockedConfigs,
  isAnoNovo?: boolean
): boolean {
  if (!slot) return true;
  if (!blockedConfigs) return false;

  const targetHours = isAnoNovo ? blockedConfigs.anoNovoHours : blockedConfigs.hours;
  if (!targetHours || targetHours.length === 0) return false;

  const dateSpecificSlot = `${dateStr}|${slot}`;
  const isGenerallyBlocked = targetHours.includes(slot);
  const isDateSpecificBlocked = targetHours.includes(dateSpecificSlot);

  return !!(isGenerallyBlocked || isDateSpecificBlocked);
}

/**
 * Retorna a lista de horários de retirada disponíveis para uma determinada data
 */
export function getAvailableHoursForDate(
  dateStr: string,
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): string[] {
  if (!dateStr) return [];

  const { dateStr: hojeStr } = getBrasiliaTime();
  if (dateStr <= hojeStr) {
    return [];
  }

  // Regra das 19h30: a partir das 19h30, o dia seguinte não aceita mais pedidos
  const enforce1930 = blockedConfigs?.closeAfter19 !== false;
  if (enforce1930 && isPast1930Brasilia()) {
    const amanhaStr = getTomorrowBrasiliaDate();
    if (dateStr <= amanhaStr) {
      return [];
    }
  }

  // Se a data inteira estiver na lista de bloqueio de datas
  if (blockedConfigs?.dates?.includes(dateStr)) {
    return [];
  }

  const list: string[] = [];
  for (const slot of OPERATIONAL_TIME_SLOTS) {
    if (!isSlotBlocked(dateStr, slot, blockedConfigs, isNatal)) {
      list.push(slot);
    }
  }

  return list;
}

/**
 * Verifica se uma data está completamente bloqueada (ou na lista de datas, mesmo dia, dia posterior após 19:30, ou com todos os horários bloqueados)
 */
export function isDateFullyBlocked(
  dateStr: string,
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): boolean {
  if (!dateStr) return false;
  const { dateStr: hojeStr } = getBrasiliaTime();

  // 1. Mesmo dia e datas passadas são sempre bloqueadas (não há preparo no mesmo dia)
  if (dateStr <= hojeStr) return true;

  // 2. Regra das 19h30: a partir das 19h30, pedidos para o dia seguinte (amanhã) são bloqueados
  const enforce1930 = blockedConfigs?.closeAfter19 !== false;
  if (enforce1930 && isPast1930Brasilia()) {
    const amanhaStr = getTomorrowBrasiliaDate();
    if (dateStr <= amanhaStr) return true;
  }

  // 3. Bloqueio administrativo de datas
  if (blockedConfigs?.dates?.includes(dateStr)) return true;

  // 4. Sem horários disponíveis
  const availableHours = getAvailableHoursForDate(dateStr, blockedConfigs, isNatal);
  return availableHours.length === 0;
}

/**
 * Encontra a próxima data válida e disponível para encomenda, ignorando datas bloqueadas.
 * A partir das 19:30, a busca se inicia automaticamente a partir de 2 dias à frente (dia posterior ao dia seguinte).
 */
export function getNextAvailableRetrievalDate(
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): string {
  const { dateStr } = getBrasiliaTime();
  const [y, m, d] = dateStr.split('-').map(Number);
  const data = new Date(y, m - 1, d);

  // A partir das 19h30, não é mais possível fazer pedidos para amanhã (+1 dia).
  // A próxima data permitida parte de depois de amanhã (+2 dias).
  const enforce1930 = blockedConfigs?.closeAfter19 !== false;
  const daysAhead = (enforce1930 && isPast1930Brasilia()) ? 2 : 1;
  data.setDate(data.getDate() + daysAhead);

  let attempts = 0;
  while (attempts < 60) {
    const curDateStr = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
    if (!isDateFullyBlocked(curDateStr, blockedConfigs, isNatal)) {
      return curDateStr;
    }
    data.setDate(data.getDate() + 1);
    attempts++;
  }

  // Fallback
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}
