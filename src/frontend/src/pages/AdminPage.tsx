import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/auth';
import styles from '../assets/styles/AdminPage.module.css';
import AddCoordinatorModal from '../components/AddCoordinatorModal';
import EditCoordinatorModal from '../components/EditCoordinatorModal';
import AddDistrictModal from '../components/AddDistrictModal';
import EditDistrictModal from '../components/EditDistrictModal';
import CountryModal from '../components/CountryModal';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../hooks/toast';
import { type Coordinator } from '../types/coordinator';
import { type District } from '../types/district';
import { type Country } from '../types/country';

const AdminPage = () => {
    const { token, user } = useAuth();
    const toast = useToast();
    const [activeTab, setActiveTab] = useState<
        'coordinators' | 'districts' | 'countries'
    >('coordinators');
    const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
    const [districts, setDistricts] = useState<District[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showAddCoordinator, setShowAddCoordinator] = useState(false);
    const [showAddDistrict, setShowAddDistrict] = useState(false);
    const [showAddCountry, setShowAddCountry] = useState(false);
    const [editCoordinator, setEditCoordinator] = useState<Coordinator | null>(
        null
    );
    const [editDistrict, setEditDistrict] = useState<District | null>(null);
    const [editCountry, setEditCountry] = useState<Country | null>(null);
    const [copiedDistrictId, setCopiedDistrictId] = useState<number | null>(
        null
    );
    const [confirmModal, setConfirmModal] = useState<{
        title: string;
        message: string;
        confirmLabel?: string;
        danger?: boolean;
        onConfirm: () => Promise<void>;
    } | null>(null);
    const [confirmLoading, setConfirmLoading] = useState(false);
    const [confirmError, setConfirmError] = useState<string | null>(null);
    const [showRegenerateModal, setShowRegenerateModal] = useState(false);
    const [regenDistrict, setRegenDistrict] = useState<District | null>(null);
    const [regenLoading, setRegenLoading] = useState(false);
    const [regenError, setRegenError] = useState<string | null>(null);
    const [regenAccessCode, setRegenAccessCode] = useState<string | null>(null);
    const [regenCopied, setRegenCopied] = useState(false);

    const isAdmin =
        user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');

    useEffect(() => {
        if (!isAdmin) return;
        if (activeTab === 'coordinators') {
            fetchCoordinators();
        } else if (activeTab === 'districts') {
            fetchDistricts();
        } else if (activeTab === 'countries') {
            fetchCountries();
        }
    }, [token, user, activeTab]);

    const fetchCoordinators = async () => {
        if (!token) return;
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/coordinators', {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to load coordinators');
            const data = await res.json();
            setCoordinators(data.content || data);
        } catch (err: any) {
            setError(err.message || 'Unknown error');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchDistricts = async () => {
        if (!token) return;
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/districts', {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to load districts');
            const data = await res.json();
            setDistricts(data);
        } catch (err: any) {
            setError(err.message || 'Unknown error');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchCountries = async () => {
        if (!token) return;
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/countries', {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to load countries');
            const data = await res.json();
            setCountries(data);
        } catch (err: any) {
            setError(err.message || 'Unknown error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteCountry = async (id: number) => {
        if (!token) return;
        try {
            const res = await fetch(`/api/countries/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || 'Delete failed');
            }
            toast.success('Country deleted');
            fetchCountries();
        } catch (err: any) {
            throw err;
        }
    };

    const handleDeleteCoordinator = async (id: number) => {
        if (!token) return;
        try {
            const res = await fetch(`/api/coordinators/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Delete failed');
            toast.success('User deleted');
            fetchCoordinators();
        } catch (err: any) {
            throw err;
        }
    };

    const handleDeleteDistrict = async (id: number) => {
        if (!token) return;
        try {
            const res = await fetch(`/api/districts/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Delete failed');
            toast.success('District deleted');
            fetchDistricts();
        } catch (err: any) {
            throw err;
        }
    };

    const handleCopyAccessCode = async (districtId: number) => {
        if (!token) return;
        try {
            const res = await fetch(
                `/api/districts/${districtId}/access-code`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (!res.ok) throw new Error('Failed to fetch access code');
            const data = await res.json();
            const fullLink = `${window.location.origin}/public-camps/${data.accessCode}`;
            await navigator.clipboard.writeText(fullLink);
            setCopiedDistrictId(districtId);
            setTimeout(() => setCopiedDistrictId(null), 2000);
            toast.success('Access link copied to clipboard');
        } catch (err: any) {
            toast.error(err.message || 'Failed to copy link');
        }
    };

    const openConfirmModal = (config: {
        title: string;
        message: string;
        confirmLabel?: string;
        danger?: boolean;
        onConfirm: () => Promise<void>;
    }) => {
        setConfirmError(null);
        setConfirmModal(config);
    };

    const handleRegenerateAccessCode = async (
        districtId: number,
        districtCode: string
    ) => {
        const target = districts.find((d) => d.id === districtId) || {
            id: districtId,
            code: districtCode,
        };
        setRegenDistrict(target as District);
        setRegenError(null);
        setRegenAccessCode(null);
        setRegenCopied(false);
        setShowRegenerateModal(true);
    };

    if (!isAdmin)
        return (
            <div className={styles.container}>
                <h2>Access denied</h2>
            </div>
        );

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1>Admin Panel</h1>
                <div className={styles.tabs}>
                    <button
                        className={`${styles.tab} ${
                            activeTab === 'coordinators' ? styles.active : ''
                        }`}
                        onClick={() => setActiveTab('coordinators')}
                    >
                        Users
                    </button>
                    <button
                        className={`${styles.tab} ${
                            activeTab === 'districts' ? styles.active : ''
                        }`}
                        onClick={() => setActiveTab('districts')}
                    >
                        Districts
                    </button>
                    <button
                        className={`${styles.tab} ${
                            activeTab === 'countries' ? styles.active : ''
                        }`}
                        onClick={() => setActiveTab('countries')}
                    >
                        Countries
                    </button>
                </div>
                <div>
                    <button
                        className={styles.primary}
                        onClick={() => {
                            if (activeTab === 'coordinators')
                                setShowAddCoordinator(true);
                            else if (activeTab === 'districts')
                                setShowAddDistrict(true);
                            else if (activeTab === 'countries')
                                setShowAddCountry(true);
                        }}
                    >
                        Add{' '}
                        {activeTab === 'coordinators'
                            ? 'User'
                            : activeTab === 'districts'
                            ? 'District'
                            : 'Country'}
                    </button>
                    <button
                        className={styles.ghost}
                        onClick={() => {
                            if (activeTab === 'coordinators')
                                fetchCoordinators();
                            else if (activeTab === 'districts')
                                fetchDistricts();
                            else if (activeTab === 'countries')
                                fetchCountries();
                        }}
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {isLoading && <p>Loading...</p>}
            {error && <p className={styles.error}>{error}</p>}

            {activeTab === 'coordinators' && (
                <div className={styles.grid}>
                    {coordinators.map((c) => (
                            <div key={c.id} className={styles.card}>
                            <div className={styles.cardBody}>
                                <div className={styles.title}>
                                    {c.firstName} {c.lastName}
                                </div>
                                <div className={styles.meta}>{c.email}</div>
                                <div className={styles.meta}>
                                    {c.roles?.includes('ROLE_ADMIN')
                                        ? 'Admin'
                                        : c.roles?.includes('ROLE_COORDINATOR')
                                        ? 'Coordinator'
                                        : c.roles?.includes('ROLE_ORGANIZER')
                                        ? 'Organizer'
                                        : 'User'}
                                </div>
                                <div className={styles.meta}>
                                    {c.district || 'No district'}
                                </div>
                            </div>
                            <div className={styles.cardActions}>
                                <button
                                    className={styles.edit}
                                    onClick={() => setEditCoordinator(c)}
                                >
                                    Edit
                                </button>
                                <button
                                    className={styles.delete}
                                    onClick={() =>
                                        openConfirmModal({
                                            title: 'Delete user',
                                            message:
                                                'Delete this user? This action cannot be undone.',
                                            confirmLabel: 'Delete',
                                            danger: true,
                                            onConfirm: async () => {
                                                await handleDeleteCoordinator(
                                                    c.id
                                                );
                                                setConfirmModal(null);
                                            },
                                        })
                                    }
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'districts' && (
                <div className={styles.grid}>
                    {districts.map((d) => (
                        <div key={d.id} className={styles.card}>
                            <div className={styles.cardBody}>
                                <div className={styles.title}>
                                    District {d.code}
                                </div>
                                <div className={styles.meta}>
                                    {d.country?.name || 'Unknown country'}
                                </div>
                            </div>
                            <div className={styles.cardActions}>
                                <button
                                    className={styles.ghost}
                                    onClick={() => handleCopyAccessCode(d.id)}
                                    style={{ minWidth: '90px' }}
                                >
                                    {copiedDistrictId === d.id
                                        ? 'Copied!'
                                        : 'Copy Link'}
                                </button>
                                <button
                                    className={styles.ghost}
                                    onClick={() =>
                                        handleRegenerateAccessCode(d.id, d.code)
                                    }
                                    title='Generate new access code (invalidates old link)'
                                >
                                    Regenerate
                                </button>
                                <button
                                    className={styles.edit}
                                    onClick={() => setEditDistrict(d)}
                                >
                                    Edit
                                </button>
                                <button
                                    className={styles.delete}
                                    onClick={() =>
                                        openConfirmModal({
                                            title: 'Delete district',
                                            message:
                                                'Delete this district? This will fail if users are assigned to it.',
                                            confirmLabel: 'Delete',
                                            danger: true,
                                            onConfirm: async () => {
                                                await handleDeleteDistrict(
                                                    d.id
                                                );
                                                setConfirmModal(null);
                                            },
                                        })
                                    }
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'countries' && (
                <div className={styles.grid}>
                    {countries.map((c) => (
                        <div key={c.id} className={styles.card}>
                            <div className={styles.cardBody}>
                                <div className={styles.title}>{c.name}</div>
                                <div className={styles.meta}>
                                    {c.pdfVisible
                                        ? 'PDF visible'
                                        : 'PDF hidden'}
                                </div>
                            </div>
                            <div className={styles.cardActions}>
                                <button
                                    className={styles.edit}
                                    onClick={() => setEditCountry(c)}
                                >
                                    Edit
                                </button>
                                <button
                                    className={styles.delete}
                                    onClick={() =>
                                        openConfirmModal({
                                            title: 'Delete country',
                                            message:
                                                'Delete this country? This will fail if districts are assigned to it.',
                                            confirmLabel: 'Delete',
                                            danger: true,
                                            onConfirm: async () => {
                                                await handleDeleteCountry(
                                                    c.id
                                                );
                                                setConfirmModal(null);
                                            },
                                        })
                                    }
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showAddCoordinator && (
                <AddCoordinatorModal
                    onClose={() => {
                        setShowAddCoordinator(false);
                        fetchCoordinators();
                    }}
                    onCreated={() => {
                        setShowAddCoordinator(false);
                        fetchCoordinators();
                    }}
                />
            )}

            {editCoordinator && (
                <EditCoordinatorModal
                    coordinator={editCoordinator}
                    onClose={() => setEditCoordinator(null)}
                    onSaved={() => {
                        setEditCoordinator(null);
                        fetchCoordinators();
                    }}
                />
            )}

            {showAddDistrict && (
                <AddDistrictModal
                    onClose={() => {
                        setShowAddDistrict(false);
                        fetchDistricts();
                    }}
                    onCreated={() => {
                        setShowAddDistrict(false);
                        fetchDistricts();
                    }}
                />
            )}

            {editDistrict && (
                <EditDistrictModal
                    district={editDistrict}
                    onClose={() => setEditDistrict(null)}
                    onSaved={() => {
                        setEditDistrict(null);
                        fetchDistricts();
                    }}
                />
            )}

            {(showAddCountry || editCountry) && (
                <CountryModal
                    country={editCountry}
                    onClose={() => {
                        setShowAddCountry(false);
                        setEditCountry(null);
                    }}
                    onSaved={() => {
                        setShowAddCountry(false);
                        setEditCountry(null);
                        fetchCountries();
                    }}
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
                                err?.message || 'Action failed. Please try again.'
                            );
                        } finally {
                            setConfirmLoading(false);
                        }
                    }}
                />
            )}

            {showRegenerateModal && regenDistrict && (
                <Modal
                    title={`Regenerate Access Code`}
                    onClose={() => {
                        if (!regenLoading) setShowRegenerateModal(false);
                    }}
                >
                    <div>
                        {!regenAccessCode ? (
                            <>
                                <p style={{ marginBottom: '1rem' }}>
                                    Regenerate access code for District{' '}
                                    <strong>{regenDistrict.code}</strong>? The
                                    old link will stop working immediately.
                                </p>
                                {regenError && (
                                    <p className={styles.error}>
                                        {regenError}
                                    </p>
                                )}
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        type='button'
                                        className={styles.ghost}
                                        onClick={() =>
                                            setShowRegenerateModal(false)
                                        }
                                        disabled={regenLoading}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type='button'
                                        className={styles.primary}
                                        disabled={regenLoading}
                                        onClick={async () => {
                                            if (!token) return;
                                            setRegenLoading(true);
                                            setRegenError(null);
                                            try {
                                                const res = await fetch(
                                                    `/api/districts/${regenDistrict.id}/regenerate-access-code`,
                                                    {
                                                        method: 'POST',
                                                        headers: {
                                                            Authorization: `Bearer ${token}`,
                                                        },
                                                    }
                                                );
                                                if (!res.ok) {
                                                    const body =
                                                        await res
                                                            .json()
                                                            .catch(() => ({}));
                                                    throw new Error(
                                                        body.message ||
                                                            'Failed to regenerate access code'
                                                    );
                                                }
                                                const data = await res.json();
                                                setRegenAccessCode(
                                                    data.accessCode
                                                );
                                                toast.success(
                                                    'Access code regenerated'
                                                );
                                            } catch (err: any) {
                                                setRegenError(
                                                    err.message ||
                                                        'Failed to regenerate access code'
                                                );
                                            } finally {
                                                setRegenLoading(false);
                                            }
                                        }}
                                    >
                                        {regenLoading
                                            ? 'Regenerating...'
                                            : 'Regenerate'}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <p style={{ marginBottom: '0.75rem' }}>
                                    New access link for District{' '}
                                    <strong>{regenDistrict.code}</strong>
                                </p>
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        backgroundColor: 'white',
                                        padding: '0.5rem',
                                        borderRadius: '0.5rem',
                                        border: '1px solid #d1d5db',
                                    }}
                                >
                                    <input
                                        type='text'
                                        readOnly
                                        value={`${window.location.origin}/public-camps/${regenAccessCode}`}
                                        style={{
                                            flex: 1,
                                            border: 'none',
                                            outline: 'none',
                                            fontSize: '0.85rem',
                                            color: '#374151',
                                            backgroundColor: 'transparent',
                                        }}
                                    />
                                    <button
                                        type='button'
                                        className={styles.buttonSecondary}
                                        onClick={async () => {
                                            await navigator.clipboard.writeText(
                                                `${window.location.origin}/public-camps/${regenAccessCode}`
                                            );
                                            setRegenCopied(true);
                                            setTimeout(
                                                () => setRegenCopied(false),
                                                2000
                                            );
                                            toast.success(
                                                'Access link copied to clipboard'
                                            );
                                        }}
                                    >
                                        {regenCopied ? 'Copied!' : 'Copy'}
                                    </button>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                                    <button
                                        type='button'
                                        className={styles.primary}
                                        onClick={() =>
                                            setShowRegenerateModal(false)
                                        }
                                    >
                                        Done
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default AdminPage;
