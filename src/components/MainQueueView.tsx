import {
  DragEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  GripVertical,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { GROUP_COLORS } from '../data/presets';
import { ItemGroup, ListItem } from '../types';

interface DropTargetState {
  id: string;
  position: 'before' | 'after';
}

interface MainQueueViewProps {
  unifiedVisibleItems: Array<{ item: ListItem; group: ItemGroup }>;
  totalItemsCount: number;
  hiddenItemsCount: number;
  onToggleComplete: (itemId: string) => void;
  onReorderQueueItem: (
    draggedId: string,
    targetId: string,
    position: 'before' | 'after'
  ) => void;
  onSortQueueByGroupColor: () => void;
  onResetCompleted: () => void;
  onOpenGroupConfig: (groupId?: string) => void;
}

export function MainQueueView({
  unifiedVisibleItems,
  totalItemsCount,
  hiddenItemsCount,
  onToggleComplete,
  onReorderQueueItem,
  onSortQueueByGroupColor,
  onResetCompleted,
  onOpenGroupConfig,
}: MainQueueViewProps) {
  const [showCompleted, setShowCompleted] = useState(true);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState | null>(null);

  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const touchDropRef = useRef<DropTargetState | null>(null);

  const activeEntries = unifiedVisibleItems.filter((entry) => !entry.item.completed);
  const completedEntries = unifiedVisibleItems.filter((entry) => entry.item.completed);

  const topEntry = activeEntries[0] ?? null;
  const upcomingEntries = activeEntries.slice(1);

  const prevTopIdRef = useRef<string | null>(topEntry?.item.id ?? null);

  useEffect(() => {
    const currentTopId = topEntry?.item.id ?? null;
    if (
      prevTopIdRef.current &&
      currentTopId &&
      prevTopIdRef.current !== currentTopId &&
      !draggedId
    ) {
      if (listScrollRef.current) {
        listScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevTopIdRef.current = currentTopId;
  }, [topEntry?.item.id, draggedId]);

  const handleCompleteClick = (itemId: string) => {
    if (completingId || draggedId) return;
    setCompletingId(itemId);
    window.setTimeout(() => {
      onToggleComplete(itemId);
      setCompletingId(null);
    }, 180);
  };

  const handleDragStart = (e: DragEvent<HTMLElement>, itemId: string) => {
    setDraggedId(itemId);
    setDropTarget(null);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', itemId);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const position: 'before' | 'after' =
      e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';

    if (dropTarget?.id !== targetId || dropTarget?.position !== position) {
      setDropTarget({ id: targetId, position });
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId ?? e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      const rect = e.currentTarget.getBoundingClientRect();
      const position: 'before' | 'after' =
        e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      onReorderQueueItem(sourceId, targetId, position);
    }
    setDraggedId(null);
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTarget(null);
  };

  const handleTouchHandlePointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    itemId: string
  ) => {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    e.preventDefault();
    setDraggedId(itemId);
    touchDropRef.current = null;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const el = document
        .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
        ?.closest<HTMLElement>('[data-queue-item-id]');
      if (!el) return;
      const targetId = el.dataset.queueItemId;
      if (!targetId || targetId === itemId) return;

      const rect = el.getBoundingClientRect();
      const position: 'before' | 'after' =
        moveEvent.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      const nextTarget: DropTargetState = { id: targetId, position };
      touchDropRef.current = nextTarget;
      setDropTarget(nextTarget);
    };

    const finishTouchDrag = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishTouchDrag);
      window.removeEventListener('pointercancel', finishTouchDrag);

      const finalTarget = touchDropRef.current;
      if (finalTarget && finalTarget.id !== itemId) {
        onReorderQueueItem(itemId, finalTarget.id, finalTarget.position);
      }
      touchDropRef.current = null;
      setDraggedId(null);
      setDropTarget(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', finishTouchDrag);
    window.addEventListener('pointercancel', finishTouchDrag);
  };

  const handleHandleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    itemId: string,
    indexInActive: number
  ) => {
    if (e.key === 'ArrowUp' && indexInActive > 0) {
      e.preventDefault();
      const prevItem = activeEntries[indexInActive - 1];
      onReorderQueueItem(itemId, prevItem.item.id, 'before');
    } else if (e.key === 'ArrowDown' && indexInActive < activeEntries.length - 1) {
      e.preventDefault();
      const nextItem = activeEntries[indexInActive + 1];
      onReorderQueueItem(itemId, nextItem.item.id, 'after');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Page Header & Unboxed Queue Summary */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Fila Unificada
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500 tabular-nums">
            <span>
              {activeEntries.length} {activeEntries.length === 1 ? 'restante' : 'restantes'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {completedEntries.length} {completedEntries.length === 1 ? 'concluído' : 'concluídos'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {hiddenItemsCount}{' '}
              {hiddenItemsCount === 1 ? 'oculto nos grupos' : 'ocultos nos grupos'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeEntries.length > 1 && (
            <button
              type="button"
              onClick={onSortQueueByGroupColor}
              title="Restaurar a ordem da fila pela cor dos grupos"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
            >
              <ArrowDownUp className="h-4 w-4 text-slate-500" />
              <span>Ordenar por cor</span>
            </button>
          )}
          {completedEntries.length > 0 && (
            <button
              type="button"
              onClick={onResetCompleted}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-slate-500" />
              <span>Desmarcar concluídos</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenGroupConfig()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtrar nos Grupos</span>
          </button>
        </div>
      </div>

      {/* Empty States */}
      {totalItemsCount === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Nenhum item criado ainda
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Crie grupos ordenados por cor, adicione seus itens e selecione quais deles devem aparecer nesta fila unificada.
          </p>
          <button
            type="button"
            onClick={() => onOpenGroupConfig()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <span>Abrir Grupos</span>
          </button>
        </div>
      ) : unifiedVisibleItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Todos os itens estão ocultos no momento
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Você tem {totalItemsCount} {totalItemsCount === 1 ? 'item salvo' : 'itens salvos'} nos seus grupos, mas nenhum está marcado como visível agora.
          </p>
          <button
            type="button"
            onClick={() => onOpenGroupConfig()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <span>Selecionar itens nos Grupos</span>
          </button>
        </div>
      ) : (
        <div ref={listScrollRef} className="space-y-6">
          {/* Active Queue Section */}
          <div ref={topAnchorRef} className="scroll-mt-6">
            {topEntry ? (
              <div className="space-y-3">
                {/* Top-Most Focal Item (Intentionally Larger Only in Main Queue) */}
                <div className="relative">
                  {dropTarget?.id === topEntry.item.id && dropTarget.position === 'before' && (
                    <div
                      className="pointer-events-none absolute -top-1.5 inset-x-2 z-10 h-0.5 rounded-full bg-blue-600"
                      aria-hidden="true"
                    />
                  )}

                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={topEntry.item.id}
                      layout={!draggedId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{
                        opacity:
                          draggedId === topEntry.item.id
                            ? 0.45
                            : completingId === topEntry.item.id
                              ? 0.35
                              : 1,
                        scale: completingId === topEntry.item.id ? 0.985 : 1,
                        y: 0,
                      }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      draggable={activeEntries.length > 1}
                      data-queue-item-id={topEntry.item.id}
                      data-tour="top-queue-item"
                      onDragStart={(e) =>
                        handleDragStart(e as unknown as DragEvent<HTMLElement>, topEntry.item.id)
                      }
                      onDragOver={(e) =>
                        handleDragOver(e as unknown as DragEvent<HTMLElement>, topEntry.item.id)
                      }
                      onDrop={(e) =>
                        handleDrop(e as unknown as DragEvent<HTMLElement>, topEntry.item.id)
                      }
                      onDragEnd={handleDragEnd}
                      className={`group relative rounded-xl border bg-white p-4 shadow-sm transition-colors sm:p-7 ${
                        dropTarget?.id === topEntry.item.id
                          ? 'border-blue-500 ring-2 ring-blue-600/15'
                          : 'border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <div className="mb-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
                          {activeEntries.length > 1 && (
                            <button
                              type="button"
                              data-tour="drag-handle-sample"
                              onPointerDown={(e) =>
                                handleTouchHandlePointerDown(e, topEntry.item.id)
                              }
                              onKeyDown={(e) => handleHandleKeyDown(e, topEntry.item.id, 0)}
                              aria-label={`Reordenar "${topEntry.item.title}" (arraste ou use as setas Cima/Baixo)`}
                              title="Arraste para reordenar"
                              className="touch-none -ml-1 rounded p-1 text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                            >
                              <GripVertical className="h-4 w-4" />
                            </button>
                          )}
                          <span
                            className="h-3 w-3 shrink-0 rounded-[3px]"
                            style={{ backgroundColor: GROUP_COLORS[topEntry.group.color].hex }}
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => onOpenGroupConfig(topEntry.group.id)}
                            className="inline-flex items-center gap-1 hover:text-slate-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                          >
                            <span>{topEntry.group.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                          </button>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-blue-700 font-semibold">Próximo</span>
                        </div>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          1 / {activeEntries.length}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCompleteClick(topEntry.item.id)}
                        aria-label={`Marcar "${topEntry.item.title}" como concluído`}
                        className="flex w-full items-start gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
                      >
                        <span
                          data-tour="complete-checkbox-sample"
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                            completingId === topEntry.item.id
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-300 bg-white text-transparent group-hover:border-blue-600'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <span
                            className={`font-display block text-xl font-semibold leading-snug tracking-tight sm:text-2xl ${
                              completingId === topEntry.item.id
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {topEntry.item.title}
                          </span>
                          {topEntry.item.note && (
                            <span className="mt-1.5 block text-sm leading-relaxed text-slate-500">
                              {topEntry.item.note}
                            </span>
                          )}
                        </div>
                      </button>
                    </motion.div>
                  </AnimatePresence>

                  {dropTarget?.id === topEntry.item.id && dropTarget.position === 'after' && (
                    <div
                      className="pointer-events-none absolute -bottom-1.5 inset-x-2 z-10 h-0.5 rounded-full bg-blue-600"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Remaining Active Queue Items (Standard Compact Size, Draggable) */}
                {upcomingEntries.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200/80">
                    <AnimatePresence initial={false}>
                      {upcomingEntries.map(({ item, group }, index) => {
                        const isCompleting = completingId === item.id;
                        const isDragged = draggedId === item.id;
                        const isDropBefore =
                          dropTarget?.id === item.id && dropTarget.position === 'before';
                        const isDropAfter =
                          dropTarget?.id === item.id && dropTarget.position === 'after';
                        const colorMeta = GROUP_COLORS[group.color];
                        const activeIndex = index + 1;

                        return (
                          <motion.div
                            key={item.id}
                            layout={!draggedId}
                            initial={{ opacity: 0 }}
                            animate={{
                              opacity: isDragged ? 0.4 : isCompleting ? 0.4 : 1,
                            }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            draggable
                            data-queue-item-id={item.id}
                            onDragStart={(e) =>
                              handleDragStart(e as unknown as DragEvent<HTMLElement>, item.id)
                            }
                            onDragOver={(e) =>
                              handleDragOver(e as unknown as DragEvent<HTMLElement>, item.id)
                            }
                            onDrop={(e) =>
                              handleDrop(e as unknown as DragEvent<HTMLElement>, item.id)
                            }
                            onDragEnd={handleDragEnd}
                            className={`relative flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                              isDragged ? 'bg-slate-50' : 'hover:bg-slate-50/80'
                            }`}
                          >
                            {isDropBefore && (
                              <div
                                className="pointer-events-none absolute top-0 inset-x-0 z-10 h-0.5 bg-blue-600"
                                aria-hidden="true"
                              />
                            )}
                            {isDropAfter && (
                              <div
                                className="pointer-events-none absolute bottom-0 inset-x-0 z-10 h-0.5 bg-blue-600"
                                aria-hidden="true"
                              />
                            )}

                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <button
                                type="button"
                                onPointerDown={(e) => handleTouchHandlePointerDown(e, item.id)}
                                onKeyDown={(e) => handleHandleKeyDown(e, item.id, activeIndex)}
                                aria-label={`Reordenar "${item.title}" (arraste ou use as setas Cima/Baixo)`}
                                title="Arraste para reordenar"
                                className="touch-none -ml-1 shrink-0 rounded p-1 text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                              >
                                <GripVertical className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCompleteClick(item.id)}
                                aria-label={`Marcar "${item.title}" como concluído`}
                                className="flex min-w-0 flex-1 items-center gap-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded py-0.5"
                              >
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                    isCompleting
                                      ? 'border-blue-700 bg-blue-700 text-white'
                                      : 'border-slate-300 bg-white text-transparent hover:border-blue-600'
                                  }`}
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                </span>

                                <span
                                  className={`truncate text-[15px] font-medium ${
                                    isCompleting
                                      ? 'text-slate-400 line-through'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {item.title}
                                </span>
                              </button>
                            </div>

                            <div className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
                              <button
                                type="button"
                                onClick={() => onOpenGroupConfig(group.id)}
                                className="hidden sm:inline-flex items-center gap-1.5 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
                                title={`Configurar ${group.name}`}
                              >
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                  style={{ backgroundColor: colorMeta.hex }}
                                  aria-hidden="true"
                                />
                                <span className="max-w-[140px] truncate">{group.name}</span>
                              </button>
                              <span
                                className="sm:hidden h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                style={{ backgroundColor: colorMeta.hex }}
                                title={group.name}
                              />
                              <span className="font-mono text-slate-400 tabular-nums w-6 text-right">
                                {activeIndex + 1}
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            ) : (
              /* All Visible Items Completed State */
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="h-5 w-5 stroke-[2.5]" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Fila concluída
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                  {completedEntries.length === 1
                    ? 'O único item visível foi marcado como concluído. Desmarque os concluídos para recomeçar ou ative mais itens nos Grupos.'
                    : `Todos os ${completedEntries.length} itens visíveis foram concluídos. Desmarque os concluídos para recomeçar ou ative mais itens nos Grupos.`}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onResetCompleted}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Desmarcar concluídos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGroupConfig()}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>Configurar Grupos</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Completed Items Section */}
          {completedEntries.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowCompleted((prev) => !prev)}
                className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
              >
                {showCompleted ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                <span className="tabular-nums">Concluídos ({completedEntries.length})</span>
              </button>

              {showCompleted && (
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/70 divide-y divide-slate-200/70">
                  {completedEntries.map(({ item, group }) => {
                    const colorMeta = GROUP_COLORS[group.color];
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleComplete(item.id)}
                          aria-label={`Restaurar "${item.title}" para a fila ativa`}
                          className="flex min-w-0 flex-1 items-center gap-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded py-0.5"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 bg-slate-100 text-slate-600">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                          <span className="truncate text-sm text-slate-400 line-through">
                            {item.title}
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                          <span
                            className="h-2 w-2 rounded-[2px] opacity-65"
                            style={{ backgroundColor: colorMeta.hex }}
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline max-w-[120px] truncate">
                            {group.name}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
