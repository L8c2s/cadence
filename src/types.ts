export type GroupColorKey =
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'teal'
  | 'sky'
  | 'cobalt'
  | 'violet'
  | 'slate';

export interface GroupColorMeta {
  key: GroupColorKey;
  label: string;
  hex: string;
  softBg: string;
  ringClass: string;
  textClass: string;
  sortOrder: number;
}

export interface ItemGroup {
  id: string;
  name: string;
  color: GroupColorKey;
  createdAt: number;
}

export interface ListItem {
  id: string;
  groupId: string;
  title: string;
  note?: string;
  visible: boolean;
  completed: boolean;
  order: number;
  queueOrder: number;
  createdAt: number;
}

export type AppView = 'queue' | 'groups';

export interface AppDataSnapshot {
  version: 1;
  groups: ItemGroup[];
  items: ListItem[];
}
