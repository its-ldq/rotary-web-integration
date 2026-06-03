import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';
import { useAuth } from '../hooks/auth';
import { useToast } from '../hooks/toast';
import { type District } from '../types/district';

interface Props {
    onClose: () => void;
    onCreated: () => void;
}

const AddCoordinatorModal = ({ onClose, onCreated }: Props) => {
    const { token } = useAuth();
    const toast = useToast();
    const [email, setEmail] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [districtId, setDistrictId] = useState<number | null>(null);
    const [role, setRole] = useState<'ROLE_COORDINATOR' | 'ROLE_ORGANIZER'>('ROLE_COORDINATOR');
    const [districts, setDistricts] = useState<District[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingDistricts, setIsLoadingDistricts] = useState(true);
    const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState(false);

    useEffect(() => {
        const fetchDistricts = async () => {
            try {
                const res = await fetch('/api/districts', {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                if (res.ok) {
                    const data = await res.json();
                    setDistricts(data);
                }
            } catch (err) {
                console.error('Failed to load districts:', err);
            } finally {
                setIsLoadingDistricts(false);
            }
        };
        fetchDistricts();
    }, [token]);

    const validate = (): string | null => {
        if (!email.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return 'Invalid email format';
        if (!firstName.trim()) return 'First name is required';
        if (firstName.trim().length < 2)
            return 'First name must be at least 2 characters';
        if (!lastName.trim()) return 'Last name is required';
        if (lastName.trim().length < 2)
            return 'Last name must be at least 2 characters';
        if (!districtId) return 'District is required';
        if (!role) return 'Role is required';
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    email,
                    firstName,
                    lastName,
                    districtId,
                    role,
                }),
            });

            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                let errorMessage = 'Failed to create coordinator';
                if (body.errors) {
                    // Backend returns errors as object: { fieldName: errorMessage }
                    const errorMessages = Object.entries(body.errors)
                        .map(([, message]) => `${message}`)
                        .join('. ');
                    if (errorMessages) {
                        errorMessage = errorMessages;
                    }
                } else if (body.message) {
                    errorMessage = body.message;
                } else if (res.statusText) {
                    errorMessage = res.statusText;
                }
                throw new Error(errorMessage);
            }

            const data = await res.json().catch(() => ({}));
            if (!data.generatedPassword) {
                throw new Error('Missing generated password in response');
            }
            setGeneratedPassword(data.generatedPassword);
        } catch (err: any) {
            setError(err.message || 'Failed to create coordinator');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal title='Add User' onClose={onClose}>
            {generatedPassword ? (
                <div className={styles.form}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Generated password</label>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '0.5rem',
                                padding: '0.75rem',
                                fontSize: '0.95rem',
                                fontWeight: 600,
                            }}
                        >
                            <span style={{ flex: 1 }}>{generatedPassword}</span>
                            <button
                                type='button'
                                className={styles.buttonSecondary}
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
                            User will be required to change this password on first login.
                        </p>
                    </div>
                    <div className={styles.buttonGroup}>
                        <button
                            type='button'
                            className={styles.buttonPrimary}
                            onClick={() => {
                                onCreated();
                                onClose();
                            }}
                        >
                            Done
                        </button>
                    </div>
                </div>
            ) : (
                <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Email</label>
                    <input
                        className={styles.input}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        type='email'
                    />
                </div>
                <div className={styles.grid}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>First name</label>
                        <input
                            className={styles.input}
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Last name</label>
                        <input
                            className={styles.input}
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>District</label>
                    <select
                        className={styles.input}
                        value={districtId || ''}
                        onChange={(e) =>
                            setDistrictId(
                                e.target.value
                                    ? parseInt(e.target.value, 10)
                                    : null
                            )
                        }
                        disabled={isLoadingDistricts}
                        required
                    >
                        <option value=''>-- Select a district --</option>
                        {districts.map((district) => (
                            <option key={district.id} value={district.id}>
                                {district.code}{' '}
                                {district.country
                                    ? `(${district.country.name})`
                                    : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Role</label>
                    <select
                        className={styles.input}
                        value={role}
                        onChange={(e) =>
                            setRole(e.target.value as 'ROLE_COORDINATOR' | 'ROLE_ORGANIZER')
                        }
                        required
                    >
                        <option value='ROLE_COORDINATOR'>Coordinator</option>
                        <option value='ROLE_ORGANIZER'>Organizer</option>
                    </select>
                </div>

                {error && <div className={styles.error}>{error}</div>}

                <div className={styles.buttonGroup}>
                    <button
                        type='button'
                        onClick={onClose}
                        className={styles.buttonSecondary}
                    >
                        Cancel
                    </button>
                    <button
                        type='submit'
                        className={styles.buttonPrimary}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'Creating...' : 'Create'}
                    </button>
                </div>
            </form>
            )}
        </Modal>
    );
};

export default AddCoordinatorModal;
