import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Toast, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from './toast';

type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'destructive';
};

type ToastContextValue = {
  toasts: ToastMessage[];
  push: (message: Omit<ToastMessage, 'id'>) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastManager = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const push = useCallback((message: Omit<ToastMessage, 'id'>) => {
    setToasts(current => [...current, { id: crypto.randomUUID(), ...message }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts(current => current.filter(toast => toast.id !== id));
  }, []);

  const value = useMemo(() => ({ toasts, push, dismiss }), [toasts, push, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      <ToastProvider>
        {children}
        <ToastViewport />
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            variant={toast.variant}
            open
            onOpenChange={open => {
              if (!open) dismiss(toast.id);
            }}
          >
            <div className="space-y-1">
              <ToastTitle>{toast.title}</ToastTitle>
              {toast.description ? <ToastDescription>{toast.description}</ToastDescription> : null}
            </div>
          </Toast>
        ))}
      </ToastProvider>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastManager');
  return ctx;
};
