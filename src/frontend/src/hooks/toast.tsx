import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import styles from '../assets/styles/Toast.module.css';

export type ToastVariant = 'success' | 'error' | 'info';

interface Toast {
    id: string;
    variant: ToastVariant;
    message: string;
    title?: string;
    duration: number;
}

interface ToastOptions {
    title?: string;
    duration?: number;
}

interface ToastContextValue {
    success: (message: string, options?: ToastOptions) => void;
    error: (message: string, options?: ToastOptions) => void;
    info: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const DEFAULT_DURATION = 3200;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const addToast = useCallback(
        (variant: ToastVariant, message: string, options?: ToastOptions) => {
            const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
            const duration = options?.duration ?? DEFAULT_DURATION;
            const newToast: Toast = {
                id,
                variant,
                message,
                title: options?.title,
                duration,
            };

            setToasts((prev) => [...prev, newToast]);

            if (duration > 0) {
                window.setTimeout(() => removeToast(id), duration);
            }
        },
        [removeToast]
    );

    const value = useMemo(
        () => ({
            success: (message: string, options?: ToastOptions) =>
                addToast('success', message, options),
            error: (message: string, options?: ToastOptions) =>
                addToast('error', message, options),
            info: (message: string, options?: ToastOptions) =>
                addToast('info', message, options),
        }),
        [addToast]
    );

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className={styles.container} aria-live='polite' aria-atomic='true'>
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`${styles.toast} ${styles[toast.variant]}`}
                        role={toast.variant === 'error' ? 'alert' : 'status'}
                    >
                        <div className={styles.content}>
                            {toast.title && (
                                <div className={styles.title}>{toast.title}</div>
                            )}
                            <div className={styles.message}>{toast.message}</div>
                        </div>
                        <button
                            type='button'
                            className={styles.close}
                            aria-label='Dismiss notification'
                            onClick={() => removeToast(toast.id)}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
