import { FormEvent, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { GROUP_COLORS, ORDERED_COLOR_KEYS } from '../data/presets';
import { GroupColorKey, ItemGroup, ListItem } from '../types';

interface GroupsConfigViewProps {
  sortedGroups: ItemGroup[];
  items: ListItem[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (name: string, color: GroupColorKey) => void;
  onUpdateGroup: (groupId: string, updates: { name?: string; color?: GroupColorKey }) => void;
  onDeleteGroup: (groupId: string) => void;
  onCreateItem: (groupId: string, title: string, note?: string) => void;
  onUpdateItem: (itemId: string, updates: { title?: string; note?: string }) => void;
  onToggleItemVisibility: (itemId: string) => void;
  onSetGroupItemsVisibility: (groupId: string, visible: boolean) => void;
  onMoveItem: (groupId: string, itemId: string, direction: 'up' | 'down') => void;
  onDeleteItem: (itemId: string) => void;
  onGoToQueue: () => void;
}

export function GroupsConfigView({
  sortedGroups,
  items,
  selectedGroupId,
  onSelectGroup,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onCreateItem,
  onUpdateItem,
  onToggleItemVisibility,
  onSetGroupItemsVisibility,
  onMoveItem,
  onDeleteItem,
  onGoToQueue,
}: GroupsConfigViewProps) {
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState<GroupColorKey>('cobalt');

  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemNote, setNewItemNote] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGroupName, setEditGroupName] = useState('');

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemTitle, setEditItemTitle] = useState('');
  const [editItemNote, setEditItemNote] = useState('');

  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  const activeGroup =
    sortedGroups.find((g) => g.id === selectedGroupId) ?? sortedGroups[0] ?? null;

  const groupItems = activeGroup
    ? items
        .filter((item) => item.groupId === activeGroup.id)
        .sort((a, b) => a.order - b.order)
    : [];

  const visibleCount = groupItems.filter((item) => item.visible).length;

  const handleCreateGroupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    onCreateGroup(trimmed, newGroupColor);
    setNewGroupName('');
    setIsCreatingGroup(false);
  };

  const handleCreateItemSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = newItemTitle.trim();
    if (!trimmed) return;
    onCreateItem(activeGroup.id, trimmed, newItemNote.trim() || undefined);
    setNewItemTitle('');
    setNewItemNote('');
    setShowNoteInput(false);
  };

  const startEditingGroup = (group: ItemGroup) => {
    setEditingGroupId(group.id);
    setEditGroupName(group.name);
  };

  const saveGroupName = (groupId: string) => {
    const trimmed = editGroupName.trim();
    if (trimmed) {
      onUpdateGroup(groupId, { name: trimmed });
    }
    setEditingGroupId(null);
  };

  const startEditingItem = (item: ListItem) => {
    setEditingItemId(item.id);
    setEditItemTitle(item.title);
    setEditItemNote(item.note ?? '');
  };

  const saveItemEdit = (itemId: string) => {
    const trimmed = editItemTitle.trim();
    if (trimmed) {
      onUpdateItem(itemId, {
        title: trimmed,
        note: editItemNote.trim() || undefined,
      });
    }
    setEditingItemId(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Intro & Action Bar */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Grupos e Visibilidade
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Os grupos são ordenados automaticamente por cor. Escolha quais itens aparecem na fila unificada.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToQueue}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
        >
          <span>Ver Fila Unificada</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        {/* Left Rail: Color-Sorted Groups List */}
        <aside className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
            <span className="font-display text-sm font-semibold text-slate-900">
              Grupos por Cor
            </span>
            <button
              type="button"
              data-tour="new-group-btn"
              onClick={() => setIsCreatingGroup((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo grupo</span>
            </button>
          </div>

          {/* Inline Create Group Form */}
          {isCreatingGroup && (
            <form
              onSubmit={handleCreateGroupSubmit}
              className="border-b border-slate-200 bg-slate-50/80 p-4 space-y-3"
            >
              <div>
                <label htmlFor="new-group-name" className="block text-xs font-medium text-slate-700">
                  Nome do grupo
                </label>
                <input
                  id="new-group-name"
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Ex.: Preparo da Semana"
                  autoFocus
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">
                  Cor de ordenação ({GROUP_COLORS[newGroupColor].label})
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ORDERED_COLOR_KEYS.map((colorKey) => {
                    const meta = GROUP_COLORS[colorKey];
                    const selected = newGroupColor === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setNewGroupColor(colorKey)}
                        aria-label={`Selecionar ${meta.label}`}
                        title={meta.label}
                        className={`h-6 w-6 rounded-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          selected ? 'ring-2 ring-slate-900 ring-offset-2 scale-105' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: meta.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingGroup(false);
                    setNewGroupName('');
                  }}
                  className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!newGroupName.trim()}
                  className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40"
                >
                  Criar
                </button>
              </div>
            </form>
          )}

          {sortedGroups.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Nenhum grupo ainda. Clique em “Novo grupo” para começar.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {sortedGroups.map((group) => {
                const isSelected = activeGroup?.id === group.id;
                const gItems = items.filter((i) => i.groupId === group.id);
                const gVisible = gItems.filter((i) => i.visible).length;
                const colorMeta = GROUP_COLORS[group.color];

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      onSelectGroup(group.id);
                      setConfirmDeleteGroupId(null);
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-[3px]"
                        style={{ backgroundColor: colorMeta.hex }}
                        aria-hidden="true"
                      />
                      <span
                        className={`truncate text-sm ${
                          isSelected ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                        }`}
                      >
                        {group.name}
                      </span>
                    </div>

                    <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                      {gVisible}/{gItems.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Panel: Selected Group Configuration (Uniform Item Sizes) */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {!activeGroup ? (
            <div className="px-6 py-16 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Selecione ou crie um grupo
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Cada grupo reúne itens que você pode deixar visíveis ou ocultos na fila principal.
              </p>
            </div>
          ) : (
            <div>
              {/* Group Header & Color Picker */}
              <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="h-4 w-4 shrink-0 rounded-[4px]"
                      style={{ backgroundColor: GROUP_COLORS[activeGroup.color].hex }}
                      aria-hidden="true"
                    />

                    {editingGroupId === activeGroup.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveGroupName(activeGroup.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2"
                      >
                        <input
                          type="text"
                          value={editGroupName}
                          onChange={(e) => setEditGroupName(e.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 py-1 text-base font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Salvar nome do grupo"
                          className="shrink-0 rounded-md bg-slate-900 p-1.5 text-white hover:bg-slate-800"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingGroupId(null)}
                          aria-label="Cancelar edição"
                          className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex min-w-0 items-center gap-2">
                        <h2 className="font-display truncate text-lg font-bold text-slate-900 sm:text-xl">
                          {activeGroup.name}
                        </h2>
                        <button
                          type="button"
                          onClick={() => startEditingGroup(activeGroup)}
                          aria-label="Renomear grupo"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500 tabular-nums mr-1">
                      {visibleCount} de {groupItems.length}{' '}
                      {groupItems.length === 1 ? 'visível' : 'visíveis'}
                    </span>

                    {groupItems.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSetGroupItemsVisibility(activeGroup.id, true)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
                        >
                          Mostrar todos
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetGroupItemsVisibility(activeGroup.id, false)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
                        >
                          Ocultar todos
                        </button>
                      </>
                    )}

                    {confirmDeleteGroupId === activeGroup.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteGroup(activeGroup.id);
                            setConfirmDeleteGroupId(null);
                          }}
                          className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroupId(null)}
                          className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (groupItems.length === 0) {
                            onDeleteGroup(activeGroup.id);
                          } else {
                            setConfirmDeleteGroupId(activeGroup.id);
                          }
                        }}
                        aria-label={`Excluir ${activeGroup.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Color Switcher Bar (Re-sorts group by color) */}
                <div
                  data-tour="group-color-picker"
                  className="mt-3.5 flex flex-wrap items-center gap-2.5"
                >
                  <span className="text-xs font-medium text-slate-500">Cor do grupo:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ORDERED_COLOR_KEYS.map((colorKey) => {
                      const meta = GROUP_COLORS[colorKey];
                      const isCurrent = activeGroup.color === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => onUpdateGroup(activeGroup.id, { color: colorKey })}
                          aria-label={`Mudar cor para ${meta.label}`}
                          title={`${meta.label} (ordem #${meta.sortOrder})`}
                          className={`h-5 w-5 rounded-[4px] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            isCurrent
                              ? 'ring-2 ring-slate-900 ring-offset-2 scale-110'
                              : 'opacity-75 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: meta.hex }}
                        />
                      );
                    })}
                  </div>
                  <span className="text-xs text-slate-400">
                    {GROUP_COLORS[activeGroup.color].label}
                  </span>
                </div>
              </div>

              {/* Add Item Input */}
              <form
                data-tour="add-item-in-group"
                onSubmit={handleCreateItemSubmit}
                className="border-b border-slate-200 bg-slate-50/50 px-4 py-3.5 sm:px-6"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder={`Adicionar item em ${activeGroup.name}...`}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNoteInput((prev) => !prev)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
                    >
                      {showNoteInput ? 'Ocultar nota' : '+ Nota'}
                    </button>
                    <button
                      type="submit"
                      disabled={!newItemTitle.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {showNoteInput && (
                  <input
                    type="text"
                    value={newItemNote}
                    onChange={(e) => setNewItemNote(e.target.value)}
                    placeholder="Nota opcional exibida quando o item chegar ao topo da fila..."
                    className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                )}
              </form>

              {/* Uniform Item Rows (Every Item Same Size for Configuration) */}
              {groupItems.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-slate-500">
                  Nenhum item em <span className="font-medium text-slate-700">{activeGroup.name}</span> ainda. Adicione o primeiro item acima.
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80">
                  {groupItems.map((item, idx) => {
                    const isEditing = editingItemId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col gap-2 px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 ${
                          item.visible ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50/60 hover:bg-slate-100/60'
                        }`}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveItemEdit(item.id);
                            }}
                            className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center"
                          >
                            <input
                              type="text"
                              value={editItemTitle}
                              onChange={(e) => setEditItemTitle(e.target.value)}
                              autoFocus
                              className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editItemNote}
                              onChange={(e) => setEditItemNote(e.target.value)}
                              placeholder="Nota opcional"
                              className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="submit"
                                className="rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                              >
                                Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200"
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            {/* Left: Visibility Toggle + Uniform Item Text */}
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <button
                                type="button"
                                role="switch"
                                data-tour={idx === 0 ? 'item-visibility-toggle' : undefined}
                                aria-checked={item.visible}
                                onClick={() => onToggleItemVisibility(item.id)}
                                aria-label={
                                  item.visible
                                    ? `Ocultar "${item.title}" da fila principal`
                                    : `Mostrar "${item.title}" na fila principal`
                                }
                                className={`inline-flex h-8 w-20 shrink-0 items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:w-24 ${
                                  item.visible
                                    ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                                }`}
                              >
                                {item.visible ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Visível</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    <span>Oculto</span>
                                  </>
                                )}
                              </button>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`truncate text-[15px] font-medium ${
                                    item.visible ? 'text-slate-900' : 'text-slate-500'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {item.note && (
                                  <p className="truncate text-xs text-slate-400">
                                    {item.note}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Right: Uniform Order & Edit Controls */}
                            <div className="flex shrink-0 items-center justify-end gap-1 sm:justify-normal">
                              {item.completed && (
                                <span className="mr-2 text-xs text-emerald-700 font-medium">
                                  Concluído
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onMoveItem(activeGroup.id, item.id, 'up')}
                                disabled={idx === 0}
                                aria-label="Mover item para cima"
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveItem(activeGroup.id, item.id, 'down')}
                                disabled={idx === groupItems.length - 1}
                                aria-label="Mover item para baixo"
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditingItem(item)}
                                aria-label={`Editar "${item.title}"`}
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item.id)}
                                aria-label={`Excluir "${item.title}"`}
                                className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
