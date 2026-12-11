import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GROUP_COLORS, ORDERED_COLOR_KEYS } from '../data/presets';
import { GroupColorKey, ItemGroup } from '../types';

interface QuickAddModalProps {
  isOpen: boolean;
  sortedGroups: ItemGroup[];
  defaultGroupId: string | null;
  onClose: () => void;
  onAddItem: (groupId: string, title: string, note: string | undefined, visible: boolean) => void;
  onCreateGroupAndAddItem: (
    groupName: string,
    color: GroupColorKey,
    itemTitle: string,
    note: string | undefined,
    visible: boolean
  ) => void;
}

export function QuickAddModal({
  isOpen,
  sortedGroups,
  defaultGroupId,
  onClose,
  onAddItem,
  onCreateGroupAndAddItem,
}: QuickAddModalProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [visible, setVisible] = useState(true);
  const [groupId, setGroupId] = useState<string>(defaultGroupId ?? sortedGroups[0]?.id ?? '__new__');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState<GroupColorKey>('cobalt');

  useEffect(() => {
    if (isOpen) {
      setGroupId(
        sortedGroups.length > 0
          ? defaultGroupId && sortedGroups.some((g) => g.id === defaultGroupId)
            ? defaultGroupId
            : sortedGroups[0].id
          : '__new__'
      );
      setTitle('');
      setNote('');
      setVisible(true);
      setNewGroupName('');
    }
  }, [isOpen, defaultGroupId, sortedGroups]);

  if (!isOpen) return null;

  const creatingNewGroup = groupId === '__new__' || sortedGroups.length === 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    if (creatingNewGroup) {
      const trimmedGroup = newGroupName.trim();
      if (!trimmedGroup) return;
      onCreateGroupAndAddItem(
        trimmedGroup,
        newGroupColor,
        trimmedTitle,
        note.trim() || undefined,
        visible
      );
    } else {
      onAddItem(groupId, trimmedTitle, note.trim() || undefined, visible);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="quick-add-title" className="font-display text-lg font-bold text-slate-900">
              Adicionar Item
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Adicione um item a um grupo ordenado por cor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="quick-item-title" className="block text-xs font-medium text-slate-700">
              Título do item
            </label>
            <input
              id="quick-item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="O que precisa ser feito?"
              autoFocus
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="quick-item-note" className="block text-xs font-medium text-slate-700">
              Nota (opcional)
            </label>
            <input
              id="quick-item-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contexto curto exibido quando chegar ao topo da fila"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="quick-item-group" className="block text-xs font-medium text-slate-700">
              Grupo
            </label>
            <select
              id="quick-item-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {sortedGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({GROUP_COLORS[g.color].label})
                </option>
              ))}
              <option value="__new__">+ Criar novo grupo...</option>
            </select>
          </div>

          {creatingNewGroup && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <label
                  htmlFor="quick-new-group-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nome do novo grupo
                </label>
                <input
                  id="quick-new-group-name"
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Ex.: Tarefas da Tarde"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">
                  Cor ({GROUP_COLORS[newGroupColor].label})
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ORDERED_COLOR_KEYS.map((colorKey) => (
                    <button
                      key={colorKey}
                      type="button"
                      onClick={() => setNewGroupColor(colorKey)}
                      aria-label={`Escolher ${GROUP_COLORS[colorKey].label}`}
                      className={`h-6 w-6 rounded-md transition-transform ${
                        newGroupColor === colorKey
                          ? 'ring-2 ring-slate-900 ring-offset-2 scale-105'
                          : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: GROUP_COLORS[colorKey].hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm text-slate-700 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>Incluir na fila principal imediatamente</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!title.trim() || (creatingNewGroup && !newGroupName.trim())}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-40"
            >
              Adicionar Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
