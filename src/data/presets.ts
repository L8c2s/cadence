import { AppDataSnapshot, GroupColorKey, GroupColorMeta, ItemGroup, ListItem } from '../types';

export const GROUP_COLORS: Record<GroupColorKey, GroupColorMeta> = {
  rose: {
    key: 'rose',
    label: 'Carmesim',
    hex: '#E11D48',
    softBg: 'bg-rose-50',
    ringClass: 'ring-rose-500/30',
    textClass: 'text-rose-700',
    sortOrder: 1,
  },
  amber: {
    key: 'amber',
    label: 'Âmbar',
    hex: '#D97706',
    softBg: 'bg-amber-50',
    ringClass: 'ring-amber-500/30',
    textClass: 'text-amber-700',
    sortOrder: 2,
  },
  emerald: {
    key: 'emerald',
    label: 'Esmeralda',
    hex: '#059669',
    softBg: 'bg-emerald-50',
    ringClass: 'ring-emerald-500/30',
    textClass: 'text-emerald-700',
    sortOrder: 3,
  },
  teal: {
    key: 'teal',
    label: 'Turquesa',
    hex: '#0D9488',
    softBg: 'bg-teal-50',
    ringClass: 'ring-teal-500/30',
    textClass: 'text-teal-700',
    sortOrder: 4,
  },
  sky: {
    key: 'sky',
    label: 'Azul-celeste',
    hex: '#0284C7',
    softBg: 'bg-sky-50',
    ringClass: 'ring-sky-500/30',
    textClass: 'text-sky-700',
    sortOrder: 5,
  },
  cobalt: {
    key: 'cobalt',
    label: 'Cobalto',
    hex: '#1D4ED8',
    softBg: 'bg-blue-50',
    ringClass: 'ring-blue-600/30',
    textClass: 'text-blue-700',
    sortOrder: 6,
  },
  violet: {
    key: 'violet',
    label: 'Violeta',
    hex: '#7C3AED',
    softBg: 'bg-violet-50',
    ringClass: 'ring-violet-500/30',
    textClass: 'text-violet-700',
    sortOrder: 7,
  },
  slate: {
    key: 'slate',
    label: 'Grafite',
    hex: '#475569',
    softBg: 'bg-slate-100',
    ringClass: 'ring-slate-500/30',
    textClass: 'text-slate-700',
    sortOrder: 8,
  },
};

export const ORDERED_COLOR_KEYS: GroupColorKey[] = Object.values(GROUP_COLORS)
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((c) => c.key);

export function sortGroupsByColor(groups: ItemGroup[]): ItemGroup[] {
  return [...groups].sort((a, b) => {
    const colorDiff = GROUP_COLORS[a.color].sortOrder - GROUP_COLORS[b.color].sortOrder;
    if (colorDiff !== 0) return colorDiff;
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export function normalizeSnapshotQueueOrder(snapshot: AppDataSnapshot): AppDataSnapshot {
  const needsInit = snapshot.items.some((item) => typeof item.queueOrder !== 'number');
  if (!needsInit) return snapshot;

  const sortedGroups = sortGroupsByColor(snapshot.groups);
  const rankMap = new Map<string, number>();
  let rank = 1;

  for (const group of sortedGroups) {
    const groupItems = snapshot.items
      .filter((item) => item.groupId === group.id)
      .sort((a, b) => a.order - b.order);
    for (const item of groupItems) {
      rankMap.set(item.id, rank++);
    }
  }

  for (const item of snapshot.items) {
    if (!rankMap.has(item.id)) {
      rankMap.set(item.id, rank++);
    }
  }

  return {
    ...snapshot,
    items: snapshot.items.map((item) => ({
      ...item,
      queueOrder: typeof item.queueOrder === 'number' ? item.queueOrder : rankMap.get(item.id)!,
    })),
  };
}

export function sortItemsByGroupColorOrder(
  groups: ItemGroup[],
  items: ListItem[]
): ListItem[] {
  const sortedGroups = sortGroupsByColor(groups);
  const rankMap = new Map<string, number>();
  let rank = 1;

  for (const group of sortedGroups) {
    const groupItems = items
      .filter((item) => item.groupId === group.id)
      .sort((a, b) => a.order - b.order);
    for (const item of groupItems) {
      rankMap.set(item.id, rank++);
    }
  }

  for (const item of items) {
    if (!rankMap.has(item.id)) {
      rankMap.set(item.id, rank++);
    }
  }

  return items.map((item) => ({
    ...item,
    queueOrder: rankMap.get(item.id)!,
  }));
}

export function buildUnifiedQueueItems(
  groups: ItemGroup[],
  items: ListItem[]
): Array<{ item: ListItem; group: ItemGroup }> {
  const groupMap = new Map(groups.map((g) => [g.id, g]));

  return items
    .filter((item) => item.visible && groupMap.has(item.groupId))
    .sort((a, b) => a.queueOrder - b.queueOrder)
    .map((item) => ({
      item,
      group: groupMap.get(item.groupId)!,
    }));
}

const now = Date.now();

export const DEFAULT_SNAPSHOT: AppDataSnapshot = {
  version: 1,
  groups: [
    {
      id: 'grp-morning',
      name: 'Início da Manhã',
      color: 'amber',
      createdAt: now - 50000,
    },
    {
      id: 'grp-deepwork',
      name: 'Foco Profundo',
      color: 'cobalt',
      createdAt: now - 40000,
    },
    {
      id: 'grp-home',
      name: 'Casa e Rua',
      color: 'emerald',
      createdAt: now - 30000,
    },
    {
      id: 'grp-review',
      name: 'Fechamento do Dia',
      color: 'violet',
      createdAt: now - 20000,
    },
  ],
  items: [
    {
      id: 'itm-1',
      groupId: 'grp-morning',
      title: 'Revisar a lista de prioridades de hoje',
      note: 'Ajuste quais itens opcionais ficam visíveis na aba Grupos',
      visible: true,
      completed: false,
      order: 1,
      queueOrder: 1,
      createdAt: now - 10000,
    },
    {
      id: 'itm-2',
      groupId: 'grp-morning',
      title: 'Responder mensagens e e-mails urgentes',
      note: 'Resolva o essencial e deixe leituras longas para depois',
      visible: true,
      completed: false,
      order: 2,
      queueOrder: 2,
      createdAt: now - 9000,
    },
    {
      id: 'itm-3',
      groupId: 'grp-morning',
      title: 'Encher a garrafa de água e alongar',
      visible: false,
      completed: false,
      order: 3,
      queueOrder: 3,
      createdAt: now - 8000,
    },
    {
      id: 'itm-4',
      groupId: 'grp-home',
      title: 'Retirar encomenda na portaria ou armário',
      note: 'Levar código de retirada antes das 18h',
      visible: true,
      completed: false,
      order: 1,
      queueOrder: 4,
      createdAt: now - 7000,
    },
    {
      id: 'itm-5',
      groupId: 'grp-home',
      title: 'Comprar café em grãos e leite',
      visible: false,
      completed: false,
      order: 2,
      queueOrder: 5,
      createdAt: now - 6000,
    },
    {
      id: 'itm-6',
      groupId: 'grp-deepwork',
      title: 'Escrever rascunho das notas do projeto',
      note: 'Mantenha o foco no item maior no topo até concluir',
      visible: true,
      completed: false,
      order: 1,
      queueOrder: 6,
      createdAt: now - 5000,
    },
    {
      id: 'itm-7',
      groupId: 'grp-deepwork',
      title: 'Revisar espaçamento e contraste da interface',
      visible: true,
      completed: false,
      order: 2,
      queueOrder: 7,
      createdAt: now - 4000,
    },
    {
      id: 'itm-8',
      groupId: 'grp-review',
      title: 'Anotar os três principais objetivos de amanhã',
      visible: true,
      completed: false,
      order: 1,
      queueOrder: 8,
      createdAt: now - 3000,
    },
    {
      id: 'itm-9',
      groupId: 'grp-review',
      title: 'Arquivar anotações já finalizadas',
      visible: false,
      completed: false,
      order: 2,
      queueOrder: 9,
      createdAt: now - 2000,
    },
  ],
};
