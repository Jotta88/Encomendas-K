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

  // Horário noturno bloqueado: das 19:30:00 até as 07:59:59 da manhã seguinte
  const isPastClosing = hour > 19 || (hour === 19 && minutes >= 30) || hour < 8;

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
 * Verifica se a loja está efetivamente fechada para novas solicitações/encomendas
 * @param blockedConfigs Configurações de bloqueio ativas
 * @param isNatal Se true, valida apenas os bloqueios próprios de Natal (natalBlocked), ignorando bloqueios de horários de encomendas
 */
export function isStoreCurrentlyClosed(
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): {
  isClosed: boolean;
  reason: string;
} {
  // Pedidos de Natal possuem seus próprios bloqueios exclusivos
  if (isNatal) {
    if (blockedConfigs?.natalBlocked) {
      return {
        isClosed: true,
        reason: 'O Cardápio de Pedidos de Natal está temporariamente bloqueado pela administração.'
      };
    }

    const { hour, dateStr } = getBrasiliaTime();
    const currentHourSlot = `${String(hour).padStart(2, '0')}:00`;

    // Bloqueio por horário do relógio para pedidos de Natal
    if (blockedConfigs?.natalHours && blockedConfigs.natalHours.length > 0) {
      const isAllClockBlocked = ALL_CLOCK_HOURS.every((slot) => blockedConfigs.natalHours?.includes(slot));
      const isAllOperationalBlocked = OPERATIONAL_TIME_SLOTS.every((slot) => blockedConfigs.natalHours?.includes(slot));

      if (isAllClockBlocked || isAllOperationalBlocked) {
        return {
          isClosed: true,
          reason: 'Todos os horários para pedidos de Natal estão bloqueados pela administração no momento.'
        };
      }

      if (isSlotBlocked(dateStr, currentHourSlot, blockedConfigs, true)) {
        return {
          isClosed: true,
          reason: `Os pedidos de Natal estão bloqueados neste horário (${currentHourSlot}). Tente novamente em um horário liberado.`
        };
      }
    }

    // Bloqueio automático após as 19:30 (solicitações de pedidos de Natal permitidas apenas até as 19:30)
    const { isPast19h, timeFormatted } = getBrasiliaTime();
    if (isPast19h || blockedConfigs?.closeAfter19) {
      if (isPast19h) {
        return {
          isClosed: true,
          reason: `Nosso horário de recebimento de pedidos de Natal encerra às 19:30 (horário atual: ${timeFormatted}). Não estamos aceitando novas solicitações neste horário. O sistema reabrirá às 08h.`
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

  const { hour, dateStr, isPast19h, timeFormatted } = getBrasiliaTime();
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

  // 3. Bloqueio automático após as 19:30 (solicitações de encomendas permitidas apenas até as 19:30)
  if (isPast19h || blockedConfigs?.closeAfter19) {
    if (isPast19h) {
      return {
        isClosed: true,
        reason: `Nosso horário de recebimento de encomendas encerra às 19:30 (horário atual: ${timeFormatted}). Não estamos aceitando novas solicitações neste horário. O sistema reabrirá às 08h.`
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
 * @param isNatal Se true, verifica os bloqueios de natalHours; se false, verifica hours de encomendas comuns
 */
export function isSlotBlocked(
  dateStr: string,
  slot: string,
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): boolean {
  if (!slot) return true;
  if (!blockedConfigs) return false;

  const targetHours = isNatal ? blockedConfigs.natalHours : blockedConfigs.hours;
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
 * Verifica se uma data está completamente bloqueada (ou na lista de datas, ou com todos os horários bloqueados)
 */
export function isDateFullyBlocked(
  dateStr: string,
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): boolean {
  if (!dateStr) return false;
  const { dateStr: hojeStr } = getBrasiliaTime();
  if (isNatal && dateStr <= hojeStr) return true;
  if (blockedConfigs?.dates?.includes(dateStr)) return true;

  const availableHours = getAvailableHoursForDate(dateStr, blockedConfigs, isNatal);
  return availableHours.length === 0;
}

/**
 * Encontra a próxima data válida e disponível para encomenda, ignorando datas bloqueadas
 */
export function getNextAvailableRetrievalDate(
  blockedConfigs?: BlockedConfigs,
  isNatal?: boolean
): string {
  const { dateStr } = getBrasiliaTime();
  const [y, m, d] = dateStr.split('-').map(Number);
  const data = new Date(y, m - 1, d);
  data.setDate(data.getDate() + 1); // Começa por amanhã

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
