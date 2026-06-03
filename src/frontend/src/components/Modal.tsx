import { type ReactNode } from "react";
import styles from '../assets/styles/Modal.module.css';

interface ModalProps {
    children: ReactNode;
    onClose: () => void;
    title: string;
    canClose?: boolean;
}

const Modal = ({ children, onClose, title, canClose = true }: ModalProps) => {
    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                <div className={styles.header}>
                    <h2 className={styles.title}>{title}</h2>
                    {canClose && (
                        <button className={styles.closeButton} onClick={onClose}>
                            &times;
                        </button>
                    )}
                </div>
                <div className={styles.content}>
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
