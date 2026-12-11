import { ChangeEvent, useRef, useState } from 'react';
import { Download, HelpCircle, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { AppDataSnapshot } from '../types';

interface BackupModalProps {
  isOpen: boolean;
  snapshot: AppDataSnapshot;
  onClose: () => void;
  onImportSnapshot: (snapshot: AppDataSnapshot) => void;
  onRestoreDemo: () => void;
  onClearAll: () => void;
  onReplayTour: () => void;
}

export function BackupModal({
  isOpen,
  snapshot,
  onClose,
  onImportSnapshot,
  onRestoreDemo,
  onClearAll,
  onReplayTour,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-listas-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Arquivo de backup baixado.' });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<AppDataSnapshot>;
      if (!Array.isArray(parsed.groups) || !Array.isArray(parsed.items)) {
        throw new Error('Formato de arquivo inválido');
      }
      onImportSnapshot({
        version: 1,
        groups: parsed.groups,
        items: parsed.items,
      });
      setStatusMessage({
        type: 'success',
        text: `${parsed.groups.length} grupos e ${parsed.items.length} itens importados.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Não foi possível ler esse arquivo. Escolha um backup JSON válido do Cadence.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="backup-modal-title" className="font-display text-lg font-bold text-slate-900">
              Dados e Backup
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Seus grupos e itens são salvos automaticamente neste navegador.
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

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayTour();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <HelpCircle className="h-4 w-4 text-blue-700" />
            <span>Rever tutorial de uso</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <span className="flex items-center gap-2.5">
              <Download className="h-4 w-4 text-slate-500" />
              <span>Exportar backup JSON</span>
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {snapshot.groups.length}G · {snapshot.items.length}I
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            <span>Importar backup JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onRestoreDemo();
              setStatusMessage({ type: 'success', text: 'Listas de exemplo restauradas.' });
            }}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4 text-slate-500" />
            <span>Restaurar listas de exemplo</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
              <span className="text-sm font-medium text-rose-800">Apagar todos os grupos e itens?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    setStatusMessage({ type: 'success', text: 'Todas as listas foram apagadas.' });
                  }}
                  className="rounded-md bg-rose-600 px-3 py-1 text-xs font-medium text-white hover:bg-rose-700"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-white"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50/70"
            >
              <Trash2 className="h-4 w-4" />
              <span>Apagar todos os dados</span>
            </button>
          )}
        </div>

        {statusMessage && (
          <p
            className={`mt-4 text-xs font-medium ${
              statusMessage.type === 'error' ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>
    </div>
  );
}
