import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { BackupModal } from './components/BackupModal';
import { GroupsConfigView } from './components/GroupsConfigView';
import { MainQueueView } from './components/MainQueueView';
import { OnboardingTour } from './components/OnboardingTour';
import { QuickAddModal } from './components/QuickAddModal';
import {
  buildUnifiedQueueItems,
  DEFAULT_SNAPSHOT,
  normalizeSnapshotQueueOrder,
  sortGroupsByColor,
  sortItemsByGroupColorOrder,
} from './data/presets';
import { AppDataSnapshot, AppView, GroupColorKey, ItemGroup, ListItem } from './types';

const STORAGE_KEY = 'cadence.lists.v1';
const TUTORIAL_SEEN_KEY = 'cadence.tutorial.v1.seen';

function loadTutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialSnapshot(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SNAPSHOT;
    const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
    if (Array.isArray(parsed.groups) && Array.isArray(parsed.items)) {
      return normalizeSnapshotQueueOrder({
        version: 1,
        groups: parsed.groups,
        items: parsed.items,
      });
    }
  } catch {
    // Fall back to default starter snapshot if storage is unavailable or malformed
  }
  return DEFAULT_SNAPSHOT;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<AppDataSnapshot>(() => loadInitialSnapshot());
  const [activeView, setActiveView] = useState<AppView>('queue');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    () => sortGroupsByColor(loadInitialSnapshot().groups)[0]?.id ?? null
  );
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(() => !loadTutorialSeen());

  const handleCloseTour = () => {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, 'true');
    } catch {
      // Ignore storage errors in private mode
    }
    setIsTourOpen(false);
    setActiveView('queue');
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota errors in restricted private browsing modes
    }
  }, [snapshot]);

  const sortedGroups = useMemo(() => sortGroupsByColor(snapshot.groups), [snapshot.groups]);

  const unifiedVisibleItems = useMemo(
    () => buildUnifiedQueueItems(snapshot.groups, snapshot.items),
    [snapshot.groups, snapshot.items]
  );

  const hiddenItemsCount = useMemo(
    () => snapshot.items.filter((item) => !item.visible).length,
    [snapshot.items]
  );

  const handleToggleComplete = (itemId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      ),
    }));
  };

  const handleResetCompleted = () => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.completed ? { ...item, completed: false } : item
      ),
    }));
  };

  const handleReorderQueueItem = (
    draggedId: string,
    targetId: string,
    position: 'before' | 'after'
  ) => {
    if (draggedId === targetId) return;

    setSnapshot((prev) => {
      const groupSet = new Set(prev.groups.map((g) => g.id));
      const activeVisible = prev.items
        .filter((item) => item.visible && !item.completed && groupSet.has(item.groupId))
        .sort((a, b) => a.queueOrder - b.queueOrder);

      const draggedIndex = activeVisible.findIndex((item) => item.id === draggedId);
      const targetIndex = activeVisible.findIndex((item) => item.id === targetId);
      if (draggedIndex === -1 || targetIndex === -1) return prev;

      const sortedSlots = activeVisible.map((item) => item.queueOrder).sort((a, b) => a - b);

      const reordered = [...activeVisible];
      const [draggedItem] = reordered.splice(draggedIndex, 1);

      const updatedTargetIndex = reordered.findIndex((item) => item.id === targetId);
      const insertAt = position === 'before' ? updatedTargetIndex : updatedTargetIndex + 1;
      reordered.splice(insertAt, 0, draggedItem);

      const newOrderMap = new Map<string, number>();
      reordered.forEach((item, index) => {
        newOrderMap.set(item.id, sortedSlots[index]);
      });

      return {
        ...prev,
        items: prev.items.map((item) =>
          newOrderMap.has(item.id)
            ? { ...item, queueOrder: newOrderMap.get(item.id)! }
            : item
        ),
      };
    });
  };

  const handleSortQueueByGroupColor = () => {
    setSnapshot((prev) => ({
      ...prev,
      items: sortItemsByGroupColorOrder(prev.groups, prev.items),
    }));
  };

  const handleCreateGroup = (name: string, color: GroupColorKey) => {
    const newGroup: ItemGroup = {
      id: createId('grp'),
      name,
      color,
      createdAt: Date.now(),
    };
    setSnapshot((prev) => ({
      ...prev,
      groups: [...prev.groups, newGroup],
    }));
    setSelectedGroupId(newGroup.id);
  };

  const handleUpdateGroup = (
    groupId: string,
    updates: { name?: string; color?: GroupColorKey }
  ) => {
    setSnapshot((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, ...updates } : g)),
    }));
  };

  const handleDeleteGroup = (groupId: string) => {
    setSnapshot((prev) => {
      const remainingGroups = prev.groups.filter((g) => g.id !== groupId);
      const nextSelected = sortGroupsByColor(remainingGroups)[0]?.id ?? null;
      if (selectedGroupId === groupId) {
        setSelectedGroupId(nextSelected);
      }
      return {
        ...prev,
        groups: remainingGroups,
        items: prev.items.filter((item) => item.groupId !== groupId),
      };
    });
  };

  const handleCreateItem = (
    groupId: string,
    title: string,
    note?: string,
    visible: boolean = true
  ) => {
    setSnapshot((prev) => {
      const existingGroupItems = prev.items.filter((i) => i.groupId === groupId);
      const maxOrder = existingGroupItems.reduce((max, i) => Math.max(max, i.order), 0);
      const maxQueueOrder = prev.items.reduce((max, i) => Math.max(max, i.queueOrder), 0);
      const newItem: ListItem = {
        id: createId('itm'),
        groupId,
        title,
        note,
        visible,
        completed: false,
        order: maxOrder + 1,
        queueOrder: maxQueueOrder + 1,
        createdAt: Date.now(),
      };
      return {
        ...prev,
        items: [...prev.items, newItem],
      };
    });
  };

  const handleCreateGroupAndAddItem = (
    groupName: string,
    color: GroupColorKey,
    itemTitle: string,
    note: string | undefined,
    visible: boolean
  ) => {
    setSnapshot((prev) => {
      const maxQueueOrder = prev.items.reduce((max, i) => Math.max(max, i.queueOrder), 0);
      const newGroup: ItemGroup = {
        id: createId('grp'),
        name: groupName,
        color,
        createdAt: Date.now(),
      };
      const newItem: ListItem = {
        id: createId('itm'),
        groupId: newGroup.id,
        title: itemTitle,
        note,
        visible,
        completed: false,
        order: 1,
        queueOrder: maxQueueOrder + 1,
        createdAt: Date.now(),
      };
      setSelectedGroupId(newGroup.id);
      return {
        ...prev,
        groups: [...prev.groups, newGroup],
        items: [...prev.items, newItem],
      };
    });
  };

  const handleUpdateItem = (
    itemId: string,
    updates: { title?: string; note?: string }
  ) => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, ...updates } : item
      ),
    }));
  };

  const handleToggleItemVisibility = (itemId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, visible: !item.visible } : item
      ),
    }));
  };

  const handleSetGroupItemsVisibility = (groupId: string, visible: boolean) => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.groupId === groupId ? { ...item, visible } : item
      ),
    }));
  };

  const handleMoveItem = (groupId: string, itemId: string, direction: 'up' | 'down') => {
    setSnapshot((prev) => {
      const groupItems = prev.items
        .filter((i) => i.groupId === groupId)
        .sort((a, b) => a.order - b.order);
      const index = groupItems.findIndex((i) => i.id === itemId);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= groupItems.length) return prev;

      const reordered = [...groupItems];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      const orderMap = new Map<string, number>();
      reordered.forEach((item, idx) => orderMap.set(item.id, idx + 1));

      return {
        ...prev,
        items: prev.items.map((item) =>
          orderMap.has(item.id) ? { ...item, order: orderMap.get(item.id)! } : item
        ),
      };
    });
  };

  const handleDeleteItem = (itemId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId),
    }));
  };

  const handleOpenGroupConfig = (groupId?: string) => {
    if (groupId) {
      setSelectedGroupId(groupId);
    } else if (!selectedGroupId && sortedGroups[0]) {
      setSelectedGroupId(sortedGroups[0].id);
    }
    setActiveView('groups');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-slate-900">
      {/* Clean Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-8 sm:px-6 sm:py-3.5 lg:px-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#queue"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('queue');
            }}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            Cadence
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="flex items-center gap-3 text-xs font-medium sm:gap-6 sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveView('queue')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-t ${
                activeView === 'queue'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <span className="sm:hidden">Fila</span>
              <span className="hidden sm:inline">Fila Principal</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenGroupConfig()}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-t ${
                activeView === 'groups'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Grupos
            </button>
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="border-b-2 border-transparent py-1 text-slate-500 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-t"
            >
              Backup
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              aria-label="Adicionar item"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="sm:hidden">Item</span>
              <span className="hidden sm:inline">Adicionar item</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'queue' ? (
          <MainQueueView
            unifiedVisibleItems={unifiedVisibleItems}
            totalItemsCount={snapshot.items.length}
            hiddenItemsCount={hiddenItemsCount}
            onToggleComplete={handleToggleComplete}
            onReorderQueueItem={handleReorderQueueItem}
            onSortQueueByGroupColor={handleSortQueueByGroupColor}
            onResetCompleted={handleResetCompleted}
            onOpenGroupConfig={handleOpenGroupConfig}
          />
        ) : (
          <GroupsConfigView
            sortedGroups={sortedGroups}
            items={snapshot.items}
            selectedGroupId={selectedGroupId}
            onSelectGroup={setSelectedGroupId}
            onCreateGroup={handleCreateGroup}
            onUpdateGroup={handleUpdateGroup}
            onDeleteGroup={handleDeleteGroup}
            onCreateItem={(groupId, title, note) => handleCreateItem(groupId, title, note, true)}
            onUpdateItem={handleUpdateItem}
            onToggleItemVisibility={handleToggleItemVisibility}
            onSetGroupItemsVisibility={handleSetGroupItemsVisibility}
            onMoveItem={handleMoveItem}
            onDeleteItem={handleDeleteItem}
            onGoToQueue={() => setActiveView('queue')}
          />
        )}
      </main>

      <QuickAddModal
        isOpen={isQuickAddOpen}
        sortedGroups={sortedGroups}
        defaultGroupId={selectedGroupId}
        onClose={() => setIsQuickAddOpen(false)}
        onAddItem={handleCreateItem}
        onCreateGroupAndAddItem={handleCreateGroupAndAddItem}
      />

      <BackupModal
        isOpen={isBackupOpen}
        snapshot={snapshot}
        onClose={() => setIsBackupOpen(false)}
        onImportSnapshot={(imported) => {
          const normalized = normalizeSnapshotQueueOrder(imported);
          setSnapshot(normalized);
          setSelectedGroupId(sortGroupsByColor(normalized.groups)[0]?.id ?? null);
        }}
        onRestoreDemo={() => {
          setSnapshot(DEFAULT_SNAPSHOT);
          setSelectedGroupId(sortGroupsByColor(DEFAULT_SNAPSHOT.groups)[0]?.id ?? null);
        }}
        onClearAll={() => {
          setSnapshot({ version: 1, groups: [], items: [] });
          setSelectedGroupId(null);
        }}
        onReplayTour={() => setIsTourOpen(true)}
      />

      <OnboardingTour
        isOpen={isTourOpen}
        currentView={activeView}
        onNavigateView={(view) => {
          if (view === 'groups' && !selectedGroupId && sortedGroups[0]) {
            setSelectedGroupId(sortedGroups[0].id);
          }
          setActiveView(view);
        }}
        onFinish={handleCloseTour}
        onSkip={handleCloseTour}
      />
    </div>
  );
}
