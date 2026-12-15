import { WorkOrderStatus, WorkOrderPriority, WorkOrderType, EquipmentStatus } from '../types';

export function formatCurrency(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return '-';
  try {
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateString;
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateTimeString: string | undefined | null): string {
  if (!dateTimeString) return '-';
  try {
    if (dateTimeString.includes('T')) {
      const [datePart, timePart] = dateTimeString.split('T');
      const [y, m, d] = datePart.split('-');
      const time = timePart.substring(0, 5);
      return `${d}/${m}/${y} ${time}`;
    }
    return dateTimeString;
  } catch {
    return dateTimeString;
  }
}

export function getStatusColor(status: WorkOrderStatus | EquipmentStatus | string): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (status) {
    case 'Aberta':
      return {
        bg: 'bg-sky-500/10',
        text: 'text-sky-400',
        border: 'border-sky-500/30',
        dot: 'bg-sky-400',
      };
    case 'Aguardando':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-400',
        border: 'border-amber-500/30',
        dot: 'bg-amber-400',
      };
    case 'Planejada':
      return {
        bg: 'bg-indigo-500/10',
        text: 'text-indigo-400',
        border: 'border-indigo-500/30',
        dot: 'bg-indigo-400',
      };
    case 'Em execução':
      return {
        bg: 'bg-amber-500/15 animate-pulse',
        text: 'text-amber-300',
        border: 'border-amber-500/50',
        dot: 'bg-amber-400',
      };
    case 'Pausada':
      return {
        bg: 'bg-orange-500/10',
        text: 'text-orange-400',
        border: 'border-orange-500/30',
        dot: 'bg-orange-400',
      };
    case 'Concluída':
    case 'Operacional':
    case 'Ativo':
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-400',
        border: 'border-emerald-500/30',
        dot: 'bg-emerald-400',
      };
    case 'Cancelada':
    case 'Parado':
    case 'Inativo':
    case 'Crítico':
      return {
        bg: 'bg-rose-500/10',
        text: 'text-rose-400',
        border: 'border-rose-500/30',
        dot: 'bg-rose-400',
      };
    case 'Em Manutenção':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-400',
        border: 'border-amber-500/30',
        dot: 'bg-amber-400',
      };
    default:
      return {
        bg: 'bg-slate-800',
        text: 'text-slate-300',
        border: 'border-slate-700',
        dot: 'bg-slate-400',
      };
  }
}

export function getPriorityColor(priority: WorkOrderPriority): {
  bg: string;
  text: string;
  border: string;
} {
  switch (priority) {
    case 'Crítica':
      return { bg: 'bg-rose-500/15', text: 'text-rose-400 font-semibold', border: 'border-rose-500/40' };
    case 'Alta':
      return { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/40' };
    case 'Normal':
      return { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/30' };
    case 'Baixa':
      return { bg: 'bg-slate-800/80', text: 'text-slate-400', border: 'border-slate-700' };
    default:
      return { bg: 'bg-slate-800', text: 'text-slate-300', border: 'border-slate-700' };
  }
}

export function getTypeBadge(type: WorkOrderType): {
  label: string;
  bg: string;
  text: string;
} {
  switch (type) {
    case 'Corretiva':
      return { label: 'Corretiva', bg: 'bg-rose-950/60', text: 'text-rose-300' };
    case 'Preventiva':
      return { label: 'Preventiva', bg: 'bg-emerald-950/60', text: 'text-emerald-300' };
    case 'Preditiva':
      return { label: 'Preditiva', bg: 'bg-purple-950/60', text: 'text-purple-300' };
    case 'Inspeção':
      return { label: 'Inspeção', bg: 'bg-cyan-950/60', text: 'text-cyan-300' };
    case 'Melhoria':
      return { label: 'Melhoria', bg: 'bg-blue-950/60', text: 'text-blue-300' };
    case 'Emergencial':
      return { label: 'Emergencial', bg: 'bg-red-950/80', text: 'text-red-400 font-bold' };
    default:
      return { label: type, bg: 'bg-slate-900', text: 'text-slate-300' };
  }
}

export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Ordena ordens de serviço por data decrescente (as mais novas e recentes sempre em cima).
 * Considera: data ('YYYY-MM-DD'), horário ('HH:mm'), data de criação ('createdAt') e número da OS.
 */
export function sortWorkOrdersByDateDesc<T extends { date?: string; time?: string; createdAt?: string; orderNumber?: string }>(orders: T[]): T[] {
  return [...orders].sort((a, b) => {
    // 1. Comparar data da OS (ex: '2026-09-04' vs '2026-08-31')
    const dateA = a.date || (a.createdAt ? a.createdAt.split('T')[0] : '');
    const dateB = b.date || (b.createdAt ? b.createdAt.split('T')[0] : '');
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA); // Decrescente (mais recente primeiro)
    }

    // 2. Se a data for igual, comparar horário (ex: '17:59' vs '09:59')
    const timeA = a.time || '00:00';
    const timeB = b.time || '00:00';
    if (timeA !== timeB) {
      return timeB.localeCompare(timeA); // Decrescente
    }

    // 3. Se persistir empate, comparar timestamp completo de criação
    const createdA = a.createdAt || '';
    const createdB = b.createdAt || '';
    if (createdA !== createdB) {
      return createdB.localeCompare(createdA); // Decrescente
    }

    // 4. Desempate final pelo número da OS (ex: 'OS-2026-0102' vs 'OS-2026-0101')
    const numA = a.orderNumber || '';
    const numB = b.orderNumber || '';
    return numB.localeCompare(numA);
  });
}

/**
 * Gera o próximo número sequencial de OS sem colidir com ordens já existentes no ano atual.
 */
export function generateNextOrderNumber(existingOrders: Array<{ orderNumber?: string }>): string {
  const currentYear = new Date().getFullYear();
  const prefix = `OS-${currentYear}-`;
  let maxSeq = 102; // Garante sequência acima dos registros iniciais de demonstração

  existingOrders.forEach((wo) => {
    const num = wo.orderNumber || '';
    if (num.startsWith(prefix)) {
      const suffix = num.slice(prefix.length);
      const parsed = parseInt(suffix, 10);
      if (!isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  });

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}
