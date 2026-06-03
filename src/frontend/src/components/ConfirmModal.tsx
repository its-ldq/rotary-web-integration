import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';

interface ConfirmModalProps {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
    loading?: boolean;
    danger?: boolean;
    error?: string | null;
}

const ConfirmModal = ({
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    onConfirm,
    onCancel,
    loading = false,
    danger = false,
    error,
}: ConfirmModalProps) => {
    return (
        <Modal title={title} onClose={onCancel} canClose={!loading}>
            <div className={styles.form}>
                <p style={{ color: '#374151' }}>{message}</p>
                {error && <p className={styles.error}>{error}</p>}
                <div className={styles.buttonGroup}>
                    <button
                        type='button'
                        className={styles.buttonSecondary}
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type='button'
                        className={
                            danger
                                ? `${styles.buttonPrimary} ${styles.buttonDanger}`
                                : styles.buttonPrimary
                        }
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? 'Working...' : confirmLabel}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default ConfirmModal;
