import { useState } from "react";
import { type Coordinator } from "../types/coordinator";
import { type Camp } from "../types/types";
import Modal from "./Modal";
import styles from "../assets/styles/CoordinatorDetailsModal.module.css";
import { useAuth } from "../hooks/auth";
import { useToast } from '../hooks/toast';
import EditCoordinatorModal from "./EditCoordinatorModal";
import CampDetailsModal from "./CampDetailsModal";
import ConfirmModal from "./ConfirmModal";

interface CoordinatorDetailsModalProps {
    coordinator: Coordinator;
    onClose: () => void;
    onActionComplete?: () => void; // called after edit/delete
}

const CoordinatorDetailsModal = ({ coordinator, onClose, onActionComplete }: CoordinatorDetailsModalProps) => {
    const { token, user } = useAuth();
    const toast = useToast();
    const [showEdit, setShowEdit] = useState(false);
    const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);
    const [loadingCampId, setLoadingCampId] = useState<number | null>(null);
    const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState(false);
    const [campError, setCampError] = useState<string | null>(null);
    const [confirmModal, setConfirmModal] = useState<{
        title: string;
        message: string;
        confirmLabel?: string;
        danger?: boolean;
        onConfirm: () => Promise<void>;
    } | null>(null);
    const [confirmLoading, setConfirmLoading] = useState(false);
    const [confirmError, setConfirmError] = useState<string | null>(null);
    
    const fullName = `${coordinator.firstName ?? ''} ${coordinator.lastName ?? ''}`.trim();
    const nameParts = fullName.split(" ");
    const initial1 = nameParts[0]?.substring(0, 1) ?? '';
    const initial2 = nameParts.length > 1 ? (nameParts[nameParts.length - 1]?.substring(0, 1) ?? '') : '';
    const placeholderText = (initial1 + initial2) || 'R'; // Fallback text

    const placeholderImg = `https://placehold.co/400x400/aaabab/ffffff?text=${placeholderText}`;

    // Handle district - could be string, object, or missing
    let districtDisplay = 'No district';
    if (coordinator.district) {
        if (typeof coordinator.district === 'string') {
            districtDisplay = coordinator.district;
        } else if (typeof coordinator.district === 'object' && (coordinator.district as any).code) {
            districtDisplay = (coordinator.district as any).code;
        }
    }

    const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');

    const handleResetPassword = async () => {
        if (!token) return;
        const res = await fetch(`/api/coordinators/${coordinator.id}/reset-password`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.message || 'Failed to reset password');
        }
        const data = await res.json();
        if (!data.generatedPassword) {
            throw new Error('Missing generated password in response');
        }
        setGeneratedPassword(data.generatedPassword);
        toast.success('Temporary password generated');
    };

    const handleDelete = async () => {
        if (!token) return;
        const res = await fetch(`/api/coordinators/${coordinator.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to delete coordinator');
        toast.success('User deleted');
        onClose();
        onActionComplete && onActionComplete();
    };

    const openCampDetails = async (campId: number) => {
        if (!token) return;
        try {
            setLoadingCampId(campId);
            const res = await fetch(`/api/camps/${campId}/details`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to load camp details');
            const camp: Camp = await res.json();
            setSelectedCamp(camp);
        } catch (err) {
            setCampError((err as any)?.message || 'Unable to open camp details');
        } finally {
            setLoadingCampId(null);
        }
    };

    return (
        <Modal title="Coordinator Details" onClose={onClose}>
            <div className={styles.container}>

                {isAdmin && (
                    <div className={styles.actionBar}>
                        <button onClick={() => setShowEdit(true)} className={styles.adminButton}>Edit</button>
                        <button
                            onClick={() => {
                                setConfirmError(null);
                                setConfirmModal({
                                    title: 'Reset password',
                                    message: `Reset password for ${fullName || coordinator.email}? A temporary password will be generated.`,
                                    confirmLabel: 'Reset',
                                    onConfirm: async () => {
                                        await handleResetPassword();
                                        setConfirmModal(null);
                                    },
                                });
                            }}
                            className={styles.adminButton}
                        >
                            Reset Password
                        </button>
                        <button
                            onClick={() => {
                                setConfirmError(null);
                                setConfirmModal({
                                    title: 'Delete user',
                                    message: `Delete ${fullName || coordinator.email}? This action cannot be undone.`,
                                    confirmLabel: 'Delete',
                                    danger: true,
                                    onConfirm: async () => {
                                        await handleDelete();
                                        setConfirmModal(null);
                                    },
                                });
                            }}
                            className={styles.deleteButton}
                        >
                            Delete
                        </button>
                    </div>
                )}

                <div className={styles.info}>
                    <div className={styles.imageColumn}>
                        <img
                            src={coordinator.profilePictureUrl || placeholderImg}
                            alt={fullName} 
                            className={styles.image}
                        />
                    </div>
                    <div className={styles.details}>
                        {/* FIX 3: Display the constructed fullName */}
                        <h2 className={styles.name}>{fullName}</h2>
                        
                        <p className={styles.district}>
                            {districtDisplay}
                        </p>
                        <h3 className={styles.contact}>Contact</h3>
                        <div className={styles.contactDetails}>
                            <span className={styles.detail}>Email: </span>
                            <span className={styles.email}>{coordinator.email}</span>
                        </div>
                        <div className={styles.contactDetails}>
                            <span className={styles.detail}>Phone: </span>
                            <span className={styles.phone}>{coordinator.phone}</span>
                        </div>

                        {coordinator.description && (
                            <>
                                <h3 className={styles.about}>About</h3>
                                <p className={styles.description}>{coordinator.description}</p>
                            </>
                        )}
                    </div>
                </div>

                <div className={styles.camps}>
                    <h3 className={styles.title}>Managed Camps</h3>
                    {campError && (
                        <p style={{ color: '#dc2626', fontSize: '0.85rem' }}>
                            {campError}
                        </p>
                    )}
                    <ul className={styles.campList}>
                        {coordinator.camps && coordinator.camps.length > 0 ? (
                            coordinator.camps.map(camp => (
                                <li
                                    key={camp.id}
                                    className={styles.campItem}
                                    onClick={() => openCampDetails(camp.id)}
                                >
                                    <span className={styles.campName}>{camp.name}</span>
                                    <span className={styles.campYear}>({camp.year})</span>
                                    {loadingCampId === camp.id && <span className={styles.loadingDot}>...</span>}
                                </li>
                            ))
                        ): (
                            <li className={styles.campItemDisabled}>No camps managed.</li>
                        )}
                    </ul>
                </div>
                {generatedPassword && (
                    <div style={{ marginTop: '1rem' }}>
                        <h3 className={styles.title}>Temporary Password</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{
                                padding: '0.5rem 0.75rem',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '0.5rem',
                                fontWeight: 600
                            }}>
                                {generatedPassword}
                            </div>
                            <button
                                className={styles.adminButton}
                                onClick={async () => {
                                    await navigator.clipboard.writeText(generatedPassword);
                                    setCopySuccess(true);
                                    setTimeout(() => setCopySuccess(false), 2000);
                                    toast.success('Password copied to clipboard');
                                }}
                            >
                                {copySuccess ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.5rem' }}>
                            User will be required to change this password on next login.
                        </p>
                    </div>
                )}
                {showEdit && (
                    <EditCoordinatorModal
                        coordinator={coordinator}
                        onClose={() => setShowEdit(false)}
                        onSaved={() => { setShowEdit(false); onActionComplete && onActionComplete(); onClose(); }}
                    />
                )}
                {selectedCamp && (
                    <CampDetailsModal
                        camp={selectedCamp}
                        onClose={() => setSelectedCamp(null)}
                        onCampUpdated={(updated) => setSelectedCamp(updated)}
                    />
                )}
                {confirmModal && (
                    <ConfirmModal
                        title={confirmModal.title}
                        message={confirmModal.message}
                        confirmLabel={confirmModal.confirmLabel}
                        danger={confirmModal.danger}
                        loading={confirmLoading}
                        error={confirmError}
                        onCancel={() => {
                            if (!confirmLoading) {
                                setConfirmModal(null);
                                setConfirmError(null);
                            }
                        }}
                        onConfirm={async () => {
                            if (confirmLoading) return;
                            setConfirmLoading(true);
                            setConfirmError(null);
                            try {
                                await confirmModal.onConfirm();
                            } catch (err: any) {
                                setConfirmError(
                                    err?.message ||
                                        'Action failed. Please try again.'
                                );
                            } finally {
                                setConfirmLoading(false);
                            }
                        }}
                    />
                )}
            </div>
        </Modal>
    );
};

export default CoordinatorDetailsModal;
