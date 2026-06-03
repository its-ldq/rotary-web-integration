import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/auth';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';

interface Country {
    id: number;
    name: string;
}

interface AddDistrictModalProps {
    onClose: () => void;
    onCreated: () => void;
}

const AddDistrictModal: React.FC<AddDistrictModalProps> = ({
    onClose,
    onCreated,
}) => {
    const { token } = useAuth();
    const [code, setCode] = useState('');
    const [countryId, setCountryId] = useState<number | ''>('');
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
            const res = await fetch('/api/districts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    code: code.trim(),
                    countryId: Number(countryId),
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || 'Failed to create district');
            }

            onCreated();
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to create district');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal onClose={onClose} title='Add District'>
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
                        className={styles.select}
                        id='country'
                        value={countryId}
                        onChange={(e) =>
                            setCountryId(
                                e.target.value ? Number(e.target.value) : ''
                            )
                        }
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

                {error && <div className={styles.error}>{error}</div>}

                <div className={styles.buttonGroup}>
                    <button
                        type='button'
                        className={styles.buttonSecondary}
                        onClick={onClose}
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        type='submit'
                        className={styles.buttonPrimary}
                        disabled={loading}
                    >
                        {loading ? 'Creating...' : 'Create District'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AddDistrictModal;
