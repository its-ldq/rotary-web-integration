import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';
import { useAuth } from '../hooks/auth';
import { type Country } from '../types/country';

interface Props {
    country?: Country | null; // null/undefined = add mode, Country = edit mode
    onClose: () => void;
    onSaved: () => void;
}

const CountryModal = ({ country, onClose, onSaved }: Props) => {
    const { token } = useAuth();
    const [name, setName] = useState('');
    const [pdfVisible, setPdfVisible] = useState(true);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const isEditMode = !!country;

    useEffect(() => {
        if (country) {
            setName(country.name || '');
            setPdfVisible(country.pdfVisible ?? true);
        }
    }, [country]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;

        if (!name.trim()) {
            setError('Country name is required');
            return;
        }

        if (name.trim().length < 2) {
            setError('Country name must be at least 2 characters');
            return;
        }

        if (name.trim().length > 100) {
            setError('Country name must not exceed 100 characters');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const url = isEditMode
                ? `/api/countries/${country.id}`
                : '/api/countries';
            const method = isEditMode ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name: name.trim(), pdfVisible }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(
                    data.message ||
                        `Failed to ${isEditMode ? 'update' : 'create'} country`
                );
            }

            onSaved();
        } catch (err: any) {
            setError(err.message || 'An error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal
            title={isEditMode ? 'Edit Country' : 'Add Country'}
            onClose={onClose}
        >
            <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Country Name *</label>
                    <input
                        className={styles.input}
                        type='text'
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder='e.g. Portugal'
                        required
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.checkboxLabel}>
                        <input
                            type='checkbox'
                            checked={pdfVisible}
                            onChange={(e) => setPdfVisible(e.target.checked)}
                        />
                        <span style={{ marginLeft: '0.5rem' }}>
                            Show PDF flyers for this country
                        </span>
                    </label>
                </div>

                {error && <p className={styles.error}>{error}</p>}

                <div className={styles.buttonGroup}>
                    <button
                        type='button'
                        className={styles.buttonSecondary}
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancel
                    </button>
                    <button
                        type='submit'
                        className={styles.buttonPrimary}
                        disabled={isLoading}
                    >
                        {isLoading
                            ? 'Saving...'
                            : isEditMode
                            ? 'Save'
                            : 'Create'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default CountryModal;
