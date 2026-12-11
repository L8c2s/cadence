import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { AppView } from '../types';

interface TourStep {
  id: string;
  view: AppView;
  selectors: string[];
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'create-group',
    view: 'groups',
    selectors: ['[data-tour="new-group-btn"]'],
    title: 'Crie um grupo',
    description:
      'Comece organizando seus itens em grupos com nomes claros, como “Manhã”, “Trabalho” ou “Mercado”. Clique em “Novo grupo” sempre que quiser criar uma nova lista.',
  },
  {
    id: 'color-group',
    view: 'groups',
    selectors: ['[data-tour="group-color-picker"]'],
    title: 'Escolha a cor do grupo',
    description:
      'Cada grupo pode receber uma cor diferente. Os grupos da barra lateral são ordenados automaticamente seguindo a sequência dessas cores.',
  },
  {
    id: 'add-item',
    view: 'groups',
    selectors: ['[data-tour="add-item-in-group"]'],
    title: 'Adicione itens ao grupo',
    description:
      'Digite o nome da tarefa aqui para adicioná-la ao grupo selecionado. Se quiser, clique em “+ Nota” para incluir um detalhe extra.',
  },
  {
    id: 'toggle-visibility',
    view: 'groups',
    selectors: ['[data-tour="item-visibility-toggle"]'],
    title: 'Oculte ou mostre na lista principal',
    description:
      'Aqui todos os itens mantêm o mesmo tamanho para facilitar a configuração. Use este botão para alternar se o item fica Visível ou Oculto na Fila Principal.',
  },
  {
    id: 'main-list',
    view: 'queue',
    selectors: ['[data-tour="top-queue-item"]'],
    title: 'A Fila Principal unificada',
    description:
      'Na Fila Principal aparecem juntos apenas os itens que você deixou visíveis nos grupos. O item no topo fica maior para destacar o que fazer agora.',
  },
  {
    id: 'reorder-items',
    view: 'queue',
    selectors: ['[data-tour="drag-handle-sample"]', '[data-tour="top-queue-item"]'],
    title: 'Reordene quando quiser',
    description:
      'Precisa mudar a prioridade? Arraste qualquer item pelo ícone de pontinhos (ou pelo próprio card) para colocá-lo em outra posição na fila.',
  },
  {
    id: 'complete-item',
    view: 'queue',
    selectors: ['[data-tour="complete-checkbox-sample"]', '[data-tour="top-queue-item"]'],
    title: 'Conclua e avance automaticamente',
    description:
      'Clique no item do topo para marcá-lo como concluído. A lista avança sozinha e o próximo item assume o destaque maior no topo!',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface OnboardingTourProps {
  isOpen: boolean;
  currentView: AppView;
  onNavigateView: (view: AppView) => void;
  onFinish: () => void;
  onSkip: () => void;
}

export function OnboardingTour({
  isOpen,
  currentView,
  onNavigateView,
  onFinish,
  onSkip,
}: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: 356,
    height: 230,
  });
  const cardRef = useRef<HTMLDivElement | null>(null);

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Reset to first step whenever tour opens
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  // Ensure the correct view for the current step is active
  useEffect(() => {
    if (!isOpen || !step) return;
    if (currentView !== step.view) {
      onNavigateView(step.view);
    }
  }, [isOpen, step, currentView, onNavigateView]);

  const measureTarget = useCallback(() => {
    if (!isOpen || !step) {
      setTargetRect(null);
      return;
    }

    let foundEl: Element | null = null;
    for (const selector of step.selectors) {
      const candidate = document.querySelector(selector);
      if (candidate) {
        const r = candidate.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          foundEl = candidate;
          break;
        }
      }
    }

    if (!foundEl) {
      setTargetRect(null);
      return;
    }

    const rect = foundEl.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }, [isOpen, step]);

  // Scroll target into view when step or view changes, then measure
  useEffect(() => {
    if (!isOpen || !step) return;

    const timer = window.setTimeout(() => {
      let foundEl: Element | null = null;
      for (const selector of step.selectors) {
        const candidate = document.querySelector(selector);
        if (candidate) {
          foundEl = candidate;
          break;
        }
      }
      if (foundEl) {
        foundEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      measureTarget();
      window.setTimeout(measureTarget, 220);
    }, 80);

    return () => window.clearTimeout(timer);
  }, [isOpen, step, currentView, measureTarget]);

  // Keep spotlight aligned during scroll / resize
  useEffect(() => {
    if (!isOpen) return;
    const handleUpdate = () => measureTarget();
    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);
    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
    };
  }, [isOpen, measureTarget]);

  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height }
      );
    }
  }, [isOpen, stepIndex, targetRect]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      } else if (e.key === 'ArrowRight') {
        if (isLast) {
          onFinish();
        } else {
          setStepIndex((i) => Math.min(i + 1, TOUR_STEPS.length - 1));
        }
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        setStepIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFirst, isLast, onFinish, onSkip]);

  if (!isOpen || !step) return null;

  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 768;
  const isMobile = viewportW < 640;
  const margin = isMobile ? 12 : 16;
  const gap = 14;
  const spotlightPad = 6;

  let cardStyle: { top: number; left: number; width?: number; right?: number } | null = null;

  if (targetRect) {
    const spotTop = targetRect.top - spotlightPad;
    const spotBottom = targetRect.top + targetRect.height + spotlightPad;
    const spaceBelow = viewportH - spotBottom - margin;
    const spaceAbove = spotTop - margin;

    const placeBelow = spaceBelow >= cardSize.height + gap || spaceBelow >= spaceAbove;

    let top = placeBelow
      ? spotBottom + gap
      : spotTop - cardSize.height - gap;

    top = Math.max(margin, Math.min(top, viewportH - cardSize.height - margin));

    if (isMobile) {
      cardStyle = {
        top,
        left: margin,
        right: margin,
      };
    } else {
      const width = Math.min(360, viewportW - margin * 2);
      const preferredLeft = targetRect.left;
      const left = Math.max(margin, Math.min(preferredLeft, viewportW - width - margin));
      cardStyle = {
        top,
        left,
        width,
      };
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-step-title"
    >
      {/* Dimmed backdrop when target isn't in view or as click blocker */}
      {targetRect ? (
        <>
          <div className="fixed inset-0 bg-transparent" aria-hidden="true" />
          <div
            className="pointer-events-none fixed rounded-xl ring-2 ring-blue-500 transition-all duration-200"
            style={{
              top: targetRect.top - spotlightPad,
              left: targetRect.left - spotlightPad,
              width: targetRect.width + spotlightPad * 2,
              height: targetRect.height + spotlightPad * 2,
              boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.56)',
            }}
            aria-hidden="true"
          />
        </>
      ) : (
        <div className="fixed inset-0 bg-slate-900/55" aria-hidden="true" />
      )}

      {/* Explanation Popup Card */}
      <div
        ref={cardRef}
        style={
          cardStyle
            ? {
                position: 'fixed',
                top: cardStyle.top,
                left: cardStyle.left,
                right: cardStyle.right,
                width: cardStyle.width,
              }
            : {
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: isMobile ? `calc(100vw - ${margin * 2}px)` : 360,
              }
        }
        className="z-10 rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        {/* Top Row: Step Counter + Skip */}
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs font-medium text-blue-700 tabular-nums">
            Passo {stepIndex + 1} de {TOUR_STEPS.length}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSkip}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Pular
            </button>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Fechar tutorial"
              className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Title & Explanation */}
        <h2 id="tour-step-title" className="mt-2 font-display text-base font-bold text-slate-900">
          {step.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.description}</p>

        {/* Bottom Navigation: Back & Next / Finish */}
        <div className="mt-5 flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.max(i - 1, 0))}
            disabled={isFirst}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Concluir</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(i + 1, TOUR_STEPS.length - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span>Próximo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
