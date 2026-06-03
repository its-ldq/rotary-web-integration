import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/auth';
import Modal from './Modal';
import { type District } from '../types/district';
import styles from '../assets/styles/AddCampModal.module.css';

interface Country {
    id: number;
    name: string;
}

interface EditDistrictModalProps {
    district: District;
    onClose: () => void;
    onSaved: () => void;
}

const EditDistrictModal: React.FC<EditDistrictModalProps> = ({
    district,
    onClose,
    onSaved,
}) => {
    const { token } = useAuth();
    const [code, setCode] = useState(district.code);
    const [countryId, setCountryId] = useState<number>(district.countryId);
    const [countries, setCountries] = useState<Country[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchCountries = async () => {
            if (!token) return;
            try {
                const res = await fetch('/api/countries', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) throw new Error('Failed to load countries');
                const data = await res.json();
                setCountries(data);
            } catch (err: any) {
                setError(err.message || 'Failed to load countries');
            }
        };
        fetchCountries();
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!code.trim()) {
            setError('District code is required');
            setLoading(false);
            return;
        }

        // Validate 4-digit format
        if (!/^[0-9]{4}$/.test(code.trim())) {
            setError('District code must be exactly 4 digits');
            setLoading(false);
            return;
        }

        if (!countryId) {
            setError('Country is required');
            setLoading(false);
            return;
        }

        try {
            const res = await fetch(`/api/districts/${district.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    code: code.trim(),
                    countryId,
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || 'Failed to update district');
            }

            onSaved();
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to update district');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal onClose={onClose} title='Edit District'>
            <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor='code'>
                        District Code
                    </label>
                    <input
                        className={styles.input}
                        type='text'
                        id='code'
                        value={code}
                        onChange={(e) =>
                            setCode(
                                e.target.value.replace(/\D/g, '').slice(0, 4)
                            )
                        }
                        placeholder='e.g. 1900'
                        maxLength={4}
                        disabled={loading}
                    />
                    <small style={{ color: '#64748b', fontSize: '0.8rem' }}>
                        Must be exactly 4 digits
                    </small>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor='country'>
                        Country
                    </label>
                    <select
                        className={styles.input}
                        id='country'
                        value={countryId}
                        onChange={(e) => setCountryId(Number(e.target.value))}
                        disabled={loading}
                    >
                        <option value=''>Select country</option>
                        {countries.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                {district.accessCode && (
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Access Code</label>
                        <div
                            className={styles.input}
                            style={{
                                background: '#f0fdf4',
                                color: '#166534',
                                fontFamily: 'monospace',
                                padding: '8px',
                                borderRadius: '4px',
                            }}
                        >
                            {district.accessCode}
                        </div>
                    </div>
                )}

                {error && <div className={styles.error}>{error}</div>}

                <div className={styles.buttonGroup}>
                    <button
                        type='button'
                        onClick={onClose}
                        className={styles.buttonSecondary}
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        type='submit'
                        className={styles.buttonPrimary}
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default EditDistrictModal;
