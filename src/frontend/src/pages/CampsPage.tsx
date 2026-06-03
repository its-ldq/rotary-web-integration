import { useState, useEffect, useMemo } from 'react';
import { type Camp } from '../types/types';
import { useAuth } from '../hooks/auth';
import { useToast } from '../hooks/toast';
import styles from '../assets/styles/CampsPage.module.css';

import CampListItem from '../components/CampListItem';
import CampDetailsModal from '../components/CampDetailsModal';
import AddCampModal from '../components/AddCampModal';

const CampsPage = () => {
    const { token, user } = useAuth();
    const toast = useToast();

    const isAdmin =
        user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');
    const isCoordinator =
        user?.roles?.includes('ROLE_COORDINATOR') ||
        user?.roles?.includes('COORDINATOR');
    const isOrganizer =
        user?.roles?.includes('ROLE_ORGANIZER') ||
        user?.roles?.includes('ORGANIZER');

    const canViewMyCamps = isOrganizer || isAdmin;
    const canViewOtherCamps = isCoordinator || isAdmin;
    const canCreateCamp = isOrganizer || isAdmin;

    const [myCamps, setMyCamps] = useState<Camp[]>([]);
    const [otherCamps, setOtherCamps] = useState<Camp[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // District link sharing state
    const [districtLink, setDistrictLink] = useState<string | null>(null);
    const [districtName, setDistrictName] = useState<string>('');
    const [districtNameInput, setDistrictNameInput] = useState<string>('');
    const [districtNameError, setDistrictNameError] = useState<string | null>(
        null
    );
    const [districtNameSaving, setDistrictNameSaving] = useState(false);
    const [districtDescription, setDistrictDescription] = useState<string>('');
    const [districtDescriptionInput, setDistrictDescriptionInput] =
        useState<string>('');
    const [districtDescriptionError, setDistrictDescriptionError] = useState<
        string | null
    >(null);
    const [districtDescriptionSaving, setDistrictDescriptionSaving] =
        useState(false);
    const [linkCopied, setLinkCopied] = useState(false);

    // Pagination state
    const [myCampsPage, setMyCampsPage] = useState(0);
    const [myCampsTotalPages, setMyCampsTotalPages] = useState(0);
    const [otherCampsPage, setOtherCampsPage] = useState(0);
    const [otherCampsTotalPages, setOtherCampsTotalPages] = useState(0);

    const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [searchQueryMyCamps, setSearchQueryMyCamps] = useState('');
    const [searchQueryOtherCamps, setSearchQueryOtherCamps] = useState('');

    const fetchCamps = async (
        myCampsPageNum: number = 0,
        otherCampsPageNum: number = 0
    ) => {
        if (!token) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);

        const myCampsUrl = `/api/camps/my-camps?page=${myCampsPageNum}&size=10`;
        const otherCampsUrl = isAdmin
            ? `/api/camps/all?page=${otherCampsPageNum}&size=10`
            : `/api/camps/district?page=${otherCampsPageNum}&size=10`;

        try {
            const myCampsResponse = canViewMyCamps
                ? await fetch(myCampsUrl, {
                      method: 'GET',
                      headers: {
                          Authorization: `Bearer ${token}`,
                          'Content-Type': 'application/json',
                      },
                  })
                : null;

            const otherCampsResponse = canViewOtherCamps
                ? await fetch(otherCampsUrl, {
                      method: 'GET',
                      headers: {
                          Authorization: `Bearer ${token}`,
                          'Content-Type': 'application/json',
                      },
                  })
                : null;

            if (myCampsResponse && !myCampsResponse.ok && myCampsResponse.status !== 404) {
                throw new Error(
                    `Failed to fetch my camps. Status: ${myCampsResponse.status}.`
                );
            }

            if (otherCampsResponse && !otherCampsResponse.ok && otherCampsResponse.status !== 404) {
                throw new Error(
                    `Failed to fetch ${isAdmin ? 'all' : 'district'} camps. Status: ${otherCampsResponse.status}.`
                );
            }

            const myCampsData = myCampsResponse ? await myCampsResponse.json() : {};
            const otherCampsData = otherCampsResponse ? await otherCampsResponse.json() : {};

            const resolvedMyCamps =
                myCampsResponse && myCampsResponse.ok && myCampsData.content
                    ? myCampsData.content
                    : [];
            const resolvedOtherCamps =
                otherCampsResponse && otherCampsResponse.ok && otherCampsData.content
                    ? otherCampsData.content
                    : [];

            setMyCamps(resolvedMyCamps);
            setOtherCamps(resolvedOtherCamps);

            if (myCampsData.totalPages !== undefined) {
                setMyCampsTotalPages(myCampsData.totalPages);
                setMyCampsPage(myCampsData.number || 0);
            } else if (!canViewMyCamps) {
                setMyCampsTotalPages(0);
                setMyCampsPage(0);
            }

            if (otherCampsData.totalPages !== undefined) {
                setOtherCampsTotalPages(otherCampsData.totalPages);
                setOtherCampsPage(otherCampsData.number || 0);
            } else if (!canViewOtherCamps) {
                setOtherCampsTotalPages(0);
                setOtherCampsPage(0);
            }
        } catch (err: any) {
            // If error is not a 404 (which we treat as an empty list), show it
            if (err.message && !err.message.includes('404')) {
                setError(err.message);
            } else {
                console.warn(
                    'Camps loading completed with warnings (e.g., 404 for district):',
                    err
                );
            }
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCamps(myCampsPage, otherCampsPage);
    }, [token, isAdmin, isCoordinator, isOrganizer]);

    // Fetch district access code for sharing (coordinator only)
    useEffect(() => {
        if (!token || !isCoordinator) return;
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/districts/my-access-code', {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return; // No district assigned
                const data = await res.json();
                if (!mounted) return;
                const fullLink = `${window.location.origin}/public-camps/${data.accessCode}`;
                setDistrictLink(fullLink);
                const resolvedName =
                    data.districtName ?? `District ${data.districtCode}`;
                setDistrictName(resolvedName);
                setDistrictNameInput(resolvedName);
                const resolvedDescription = data.districtDescription ?? '';
                setDistrictDescription(resolvedDescription);
                setDistrictDescriptionInput(resolvedDescription);
            } catch {
                /* ignore - coordinator may not have a district */
            }
        })();
        return () => {
            mounted = false;
        };
    }, [token, isCoordinator]);

    const handleSaveDistrictName = async () => {
        if (!token) return;
        const trimmed = districtNameInput.trim();
        if (!trimmed) {
            setDistrictNameError('District name is required.');
            return;
        }
        if (trimmed.length > 100) {
            setDistrictNameError('District name must be 100 characters or less.');
            return;
        }
        setDistrictNameSaving(true);
        setDistrictNameError(null);
        try {
            const res = await fetch('/api/districts/my-name', {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ districtName: trimmed }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.message || 'Failed to update district name');
            }
            const updated = await res.json();
            const nextName = updated?.districtName ?? trimmed;
            setDistrictName(nextName);
            setDistrictNameInput(nextName);
            toast.success('District name updated');
        } catch (err: any) {
            const message =
                err?.message || 'Failed to update district name.';
            setDistrictNameError(message);
            toast.error(message);
        } finally {
            setDistrictNameSaving(false);
        }
    };

    const handleSaveDistrictDescription = async () => {
        if (!token) return;
        const trimmed = districtDescriptionInput.trim();
        if (!trimmed) {
            setDistrictDescriptionError('Description is required.');
            return;
        }
        if (trimmed.length > 500) {
            setDistrictDescriptionError(
                'Description must be 500 characters or less.'
            );
            return;
        }
        setDistrictDescriptionSaving(true);
        setDistrictDescriptionError(null);
        try {
            const res = await fetch('/api/districts/my-description', {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ districtDescription: trimmed }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(
                    body.message || 'Failed to update district description'
                );
            }
            const updated = await res.json();
            const nextDescription =
                updated?.districtDescription ?? trimmed;
            setDistrictDescription(nextDescription);
            setDistrictDescriptionInput(nextDescription);
            toast.success('District description updated');
        } catch (err: any) {
            const message =
                err?.message || 'Failed to update district description.';
            setDistrictDescriptionError(message);
            toast.error(message);
        } finally {
            setDistrictDescriptionSaving(false);
        }
    };

    const handleCampAdded = async () => {
        await fetchCamps(0, otherCampsPage);
        setMyCampsPage(0);
    };

    const filteredMyCamps = useMemo(() => {
        if (!Array.isArray(myCamps)) return [];

        const q = searchQueryMyCamps.trim().toLowerCase();
        if (!q) return myCamps;

        return myCamps.filter((camp) => {
            const name = (camp?.name ?? '').toString().toLowerCase();
            const country = ((camp as any)?.countryName ?? (camp as any)?.country ?? '').toString().toLowerCase();
            const description = (camp?.description ?? '')
                .toString()
                .toLowerCase();
            return (
                name.includes(q) ||
                country.includes(q) ||
                description.includes(q)
            );
        });
    }, [myCamps, searchQueryMyCamps]);

    const filteredOtherCamps = useMemo(() => {
        if (!Array.isArray(otherCamps)) return [];

        // Filter out camps created by current user to prevent duplicates
        const currentUserId = user?.id;
        let campsToShow = otherCamps;
        if (currentUserId) {
            campsToShow = otherCamps.filter(
                (camp) => camp.coordinatorId !== currentUserId
            );
        }

        const q = searchQueryOtherCamps.trim().toLowerCase();
        if (!q) return campsToShow;

        return campsToShow.filter((camp) => {
            const name = (camp?.name ?? '').toString().toLowerCase();
            const country = ((camp as any)?.countryName ?? (camp as any)?.country ?? '').toString().toLowerCase();
            const description = (camp?.description ?? '')
                .toString()
                .toLowerCase();
            return (
                name.includes(q) ||
                country.includes(q) ||
                description.includes(q)
            );
        });
    }, [otherCamps, searchQueryOtherCamps, user]);

    const renderContent = () => {
        if (isLoading) {
            return <p>Loading camps...</p>;
        }

        if (error) {
            return <p className={styles.error}>Error: {error}</p>;
        }

        return (
            <>
                {canViewMyCamps && (
                    <section className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}>
                                My Camps (Global Status)
                            </h2>
                            <input
                                type='text'
                                placeholder='Search by name, country, description'
                                className={styles.searchInput}
                                value={searchQueryMyCamps}
                                onChange={(e) =>
                                    setSearchQueryMyCamps(e.target.value)
                                }
                            />
                            {canCreateCamp && (
                                <button
                                    className={styles.addButton}
                                    onClick={() => setIsAddModalOpen(true)}
                                >
                                    + Add Camp
                                </button>
                            )}
                        </div>
                        <div className={styles.campListWrapper}>
                            {filteredMyCamps.length > 0 ? (
                                filteredMyCamps.map((camp) => (
                                    <CampListItem
                                        key={camp.id}
                                        camp={camp}
                                        onClick={() => setSelectedCamp(camp)}
                                    />
                                ))
                            ) : (
                                <p>
                                    You haven't added any camps yet, or none match
                                    your search.
                                </p>
                            )}
                        </div>
                        {filteredMyCamps.length > 0 && myCampsTotalPages > 1 && (
                            <div className={styles.pagination}>
                                <button
                                    onClick={() => {
                                        const newPage = myCampsPage - 1;
                                        setMyCampsPage(newPage);
                                        fetchCamps(newPage, otherCampsPage);
                                    }}
                                    disabled={myCampsPage === 0}
                                    className={styles.paginationButton}
                                >
                                    Previous
                                </button>
                                <span className={styles.paginationInfo}>
                                    Page {myCampsPage + 1} of {myCampsTotalPages}
                                </span>
                                <button
                                    onClick={() => {
                                        const newPage = myCampsPage + 1;
                                        setMyCampsPage(newPage);
                                        fetchCamps(newPage, otherCampsPage);
                                    }}
                                    disabled={myCampsPage >= myCampsTotalPages - 1}
                                    className={styles.paginationButton}
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </section>
                )}

                {canViewOtherCamps && (
                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>
                            {isAdmin ? 'All Camps (Global Status)' : 'Other Camps (Local Status)'}
                        </h2>
                        <input
                            type='text'
                            placeholder='Search by name, country, description'
                            className={styles.searchInput}
                            value={searchQueryOtherCamps}
                            onChange={(e) =>
                                setSearchQueryOtherCamps(e.target.value)
                            }
                        />
                    </div>
                    <div className={styles.campListWrapper}>
                        {filteredOtherCamps.length > 0 ? (
                                filteredOtherCamps.map((camp) => (
                                    <CampListItem
                                        key={camp.id}
                                        camp={camp}
                                        onClick={() => setSelectedCamp(camp)}
                                        showOrganizerInfo={isCoordinator && !isAdmin}
                                    />
                                ))
                            ) : (
                            <p>
                                {isAdmin
                                    ? 'No camps available at the moment, or none match your search.'
                                    : 'No other camps available at the moment, or none match your search.'}
                            </p>
                        )}
                    </div>
                    {filteredOtherCamps.length > 0 &&
                        otherCampsTotalPages > 1 && (
                            <div className={styles.pagination}>
                                <button
                                    onClick={() => {
                                        const newPage = otherCampsPage - 1;
                                        setOtherCampsPage(newPage);
                                        fetchCamps(myCampsPage, newPage);
                                    }}
                                    disabled={otherCampsPage === 0}
                                    className={styles.paginationButton}
                                >
                                    Previous
                                </button>
                                <span className={styles.paginationInfo}>
                                    Page {otherCampsPage + 1} of{' '}
                                    {otherCampsTotalPages}
                                </span>
                                <button
                                    onClick={() => {
                                        const newPage = otherCampsPage + 1;
                                        setOtherCampsPage(newPage);
                                        fetchCamps(myCampsPage, newPage);
                                    }}
                                    disabled={
                                        otherCampsPage >=
                                        otherCampsTotalPages - 1
                                    }
                                    className={styles.paginationButton}
                                >
                                    Next
                                </button>
                            </div>
                        )}
                </section>
                )}
            </>
        );
    };

    const canSaveDistrictName =
        districtNameInput.trim().length > 0 &&
        districtNameInput.trim() !== districtName;
    const canSaveDistrictDescription =
        districtDescriptionInput.trim().length > 0 &&
        districtDescriptionInput.trim() !== districtDescription;

    return (
        <div className={styles.container}>
            {/* Share District Link Section */}
            {districtLink && (
                <div
                    style={{
                        marginBottom: '1.5rem',
                        padding: '1rem 1.25rem',
                        backgroundColor: '#f0fdf4',
                        borderRadius: '0.75rem',
                        border: '1px solid #86efac',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '1rem',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                        }}
                    >
                        <span style={{ fontSize: '1.25rem' }}>Link</span>
                        <div>
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: '0.95rem',
                                    fontWeight: 600,
                                    color: '#166534',
                                }}
                            >
                                Share with Students
                            </p>
                            <p
                                style={{
                                    margin: '0.25rem 0 0 0',
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                }}
                            >
                                Let students browse camps in{' '}
                                <strong>{districtName}</strong>
                            </p>
                        </div>
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            backgroundColor: 'white',
                            padding: '0.5rem',
                            borderRadius: '0.5rem',
                            border: '1px solid #d1d5db',
                            flex: '1',
                            minWidth: '280px',
                            maxWidth: '500px',
                        }}
                    >
                        <input
                            type='text'
                            readOnly
                            value={districtLink}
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
                            onClick={async () => {
                                await navigator.clipboard.writeText(
                                    districtLink
                                );
                                setLinkCopied(true);
                                setTimeout(() => setLinkCopied(false), 2000);
                            }}
                            style={{
                                padding: '0.5rem 1rem',
                                backgroundColor: linkCopied
                                    ? '#22c55e'
                                    : '#16a34a',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.375rem',
                                cursor: 'pointer',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                minWidth: '90px',
                                transition: 'background-color 0.2s',
                            }}
                        >
                            {linkCopied ? 'Copied!' : 'Copy Link'}
                        </button>
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem',
                            minWidth: '280px',
                            flex: '1',
                        }}
                    >
                        <label
                            style={{
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                color: '#0d3b66',
                            }}
                        >
                            District name (visible to students)
                        </label>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                            }}
                        >
                            <input
                                type='text'
                                value={districtNameInput}
                                onChange={(e) => {
                                    setDistrictNameInput(e.target.value);
                                    if (districtNameError) {
                                        setDistrictNameError(null);
                                    }
                                }}
                                maxLength={100}
                                disabled={districtNameSaving}
                                placeholder='e.g. Rotary District 1820'
                                style={{
                                    flex: 1,
                                    border: '1px solid #d1d5db',
                                    borderRadius: '0.5rem',
                                    padding: '0.5rem 0.75rem',
                                    fontSize: '0.9rem',
                                    color: '#111827',
                                }}
                            />
                            <button
                                type='button'
                                onClick={handleSaveDistrictName}
                                disabled={!canSaveDistrictName || districtNameSaving}
                                style={{
                                    padding: '0.5rem 1rem',
                                    backgroundColor: canSaveDistrictName
                                        ? '#0ea5e9'
                                        : '#cbd5f5',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    cursor: canSaveDistrictName
                                        ? 'pointer'
                                        : 'not-allowed',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    minWidth: '90px',
                                }}
                            >
                                {districtNameSaving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                        {districtNameError && (
                            <p
                                style={{
                                    margin: 0,
                                    color: '#b91c1c',
                                    fontSize: '0.85rem',
                                }}
                            >
                                {districtNameError}
                            </p>
                        )}
                        <label
                            style={{
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                color: '#0d3b66',
                            }}
                        >
                            District message for students
                        </label>
                        <textarea
                            value={districtDescriptionInput}
                            onChange={(e) => {
                                setDistrictDescriptionInput(e.target.value);
                                if (districtDescriptionError) {
                                    setDistrictDescriptionError(null);
                                }
                            }}
                            maxLength={500}
                            disabled={districtDescriptionSaving}
                            placeholder='Short description visible on the public camps page'
                            rows={3}
                            style={{
                                width: '100%',
                                border: '1px solid #d1d5db',
                                borderRadius: '0.5rem',
                                padding: '0.6rem 0.75rem',
                                fontSize: '0.9rem',
                                color: '#111827',
                                resize: 'vertical',
                                backgroundColor: districtDescriptionSaving
                                    ? '#f8fafc'
                                    : 'white',
                            }}
                        />
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.75rem',
                            }}
                        >
                            <small style={{ color: '#64748b' }}>
                                {districtDescriptionInput.trim().length}/500
                            </small>
                            <button
                                type='button'
                                onClick={handleSaveDistrictDescription}
                                disabled={
                                    !canSaveDistrictDescription ||
                                    districtDescriptionSaving
                                }
                                style={{
                                    padding: '0.5rem 1rem',
                                    backgroundColor: canSaveDistrictDescription
                                        ? '#0ea5e9'
                                        : '#cbd5f5',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    cursor: canSaveDistrictDescription
                                        ? 'pointer'
                                        : 'not-allowed',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    minWidth: '90px',
                                }}
                            >
                                {districtDescriptionSaving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                        {districtDescriptionError && (
                            <p
                                style={{
                                    margin: 0,
                                    color: '#b91c1c',
                                    fontSize: '0.85rem',
                                }}
                            >
                                {districtDescriptionError}
                            </p>
                        )}
                    </div>
                </div>
            )}

            <header className={styles.header}>
                <h1 className={styles.title}>Current Camps</h1>
            </header>

            {renderContent()}

            {selectedCamp && (
                <CampDetailsModal
                    camp={selectedCamp}
                    onClose={() => setSelectedCamp(null)}
                    onCampUpdated={async (updatedCamp) => {
                        await fetchCamps();
                        setSelectedCamp(updatedCamp);
                    }}
                />
            )}

            {isAddModalOpen && canCreateCamp && (
                <AddCampModal
                    onClose={() => setIsAddModalOpen(false)}
                    onCampAdded={handleCampAdded}
                />
            )}
        </div>
    );
};

export default CampsPage;
