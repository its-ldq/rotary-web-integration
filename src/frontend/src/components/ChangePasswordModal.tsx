import { useState } from 'react';
import type * as React from 'react';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';
import { useAuth } from '../hooks/auth';

interface Props {
    onClose: () => void;
    force?: boolean;
}

const ChangePasswordModal = ({ onClose, force = false }: Props) => {
    const { token, refreshUser } = useAuth();
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // API base: use Vite env if provided, fallback to relative /api
    const apiBase = (import.meta as any).env?.VITE_API_BASE || '/api';

    const validate = () => {
        if (!oldPassword) return 'Current password is required';
        if (!newPassword) return 'New password is required';
        if (newPassword.length < 8)
            return 'New password must be at least 8 characters';
        if (!/[A-Z]/.test(newPassword))
            return 'New password must contain at least one uppercase letter';
        if (!/[a-z]/.test(newPassword))
            return 'New password must contain at least one lowercase letter';
        if (!/[0-9]/.test(newPassword))
            return 'New password must contain at least one number';
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(newPassword))
            return 'New password must contain at least one special character (!@#$%^&* etc.)';
        if (newPassword !== confirmPassword)
            return 'New password and confirmation do not match';
        if (oldPassword === newPassword)
            return 'New password must be different from current password';
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const v = validate();
        if (v) {
            setError(v);
            return;
        }
        setIsLoading(true);
        try {
            const res = await fetch(`${apiBase}/coordinators/me/password`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                credentials: 'include',
                body: JSON.stringify({ oldPassword, newPassword }),
            });

            if (!res.ok) {
                let msg = `Server returned ${res.status}`;
                try {
                    const data = await res.json();
                    if (data && data.message) msg = data.message;
                    else if (typeof data === 'string' && data.length)
                        msg = data;
                } catch {
                    const txt = await res.text().catch(() => '');
                    if (txt) msg = txt;
                }
                throw new Error(msg);
            }

            if (refreshUser) {
                await refreshUser();
            }
            onClose();
        } catch (err: any) {
            setError(
                err?.message || 'Unknown error occurred while changing password'
            );
        } finally {
            setIsLoading(false);
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
    };

    return (
        <Modal title='Change password' onClose={onClose} canClose={!force}>
            <form onSubmit={handleSubmit} className={styles.form}>
                {force && (
                    <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                        You must change your password before continuing.
                    </p>
                )}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Current password</label>
                    <input
                        type='password'
                        className={styles.input}
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        required
                    />
                </div>
                <div className={styles.formGroup}>
                    <label className={styles.label}>New password</label>
                    <input
                        type='password'
                        className={styles.input}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                    />
                </div>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Confirm new password</label>
                    <input
                        type='password'
                        className={styles.input}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />
                </div>

                {error && <p className={styles.error}>{error}</p>}

                <div className={styles.buttonGroup}>
                    {!force && (
                        <button
                            type='button'
                            className={styles.buttonSecondary}
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type='submit'
                        className={styles.buttonPrimary}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Changing...' : 'Change password'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default ChangePasswordModal;
