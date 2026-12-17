import { createContext, useContext, useCallback, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  add: (toast: Omit<Toast, 'id'>) => void;
  remove: (id: string) => void;
}

const ToastContext = createContext<ToastState | null>(null);

const TYPE_CONFIG: Record<ToastType, { icon: React.FC<any>; bg: string; text: string; border: string }> = {
  success: { icon: CheckCircle, bg: '#16A36A', text: '#16A36A', border: '#16A36A' },
  error: { icon: AlertCircle, bg: '#E05252', text: '#E05252', border: '#E05252' },
  info: { icon: Info, bg: '#635BFF', text: '#635BFF', border: '#635BFF' },
  warning: { icon: Info, bg: '#E9A23B', text: '#B45309', border: '#E9A23B' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const add = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), toast.duration ?? 4000);
  }, []);

  const remove = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  return (
    <ToastContext.Provider value={{ toasts, add, remove }}>
      {children}
      <div className="toast">
        {toasts.map((t) => {
          const Cfg = TYPE_CONFIG[t.type];
          return (
            <div
              key={t.id}
              className="toast-item animate-[fadeIn_0.3s_ease-out,slideIn_0.3s_ease-out]"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${Cfg.bg}/10 flex-shrink-0`}>
                <Cfg.icon className={`w-5 h-5 text-${Cfg.text}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#171A2B]">{t.title}</div>
                {t.message && <div className="text-[12px] text-[#73798C] mt-0.5">{t.message}</div>}
              </div>
              <button
                onClick={() => remove(t.id)}
                className="rounded p-1.5 text-[#73798C] hover:bg-[#F0F1F8] hover:text-[#171A2B] focus:outline-none"
              >
                <span className="sr-only">Dismiss</span>
                <span className="opacity-0 hover:opacity-100">✕</span>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
