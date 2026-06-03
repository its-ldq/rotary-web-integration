import { useState } from "react";
import type * as React from "react";
import { type Camp, type CampStatus } from "../types/types";
import { type Coordinator } from "../types/coordinator";
import { useAuth } from "../hooks/auth";
import { useToast } from '../hooks/toast';
import Modal from "./Modal";
import styles from "../assets/styles/CampDetailsModal.module.css";
import EditCampModal from "./EditCampModal";
import CoordinatorDetailsModal from "./CoordinatorDetailsModal";
import ConfirmModal from "./ConfirmModal";
import ImageGalleryModal from "./ImageGalleryModal";
import { formatLocalDate } from "../utils/date";

interface CampDetailsModalProps {
    camp: Camp;
    onClose: () => void;
    onCampUpdated?: (updatedCamp: Camp) => void;
    hideActions?: boolean; // when true, hide edit/delete buttons
}

const CampDetailsModal = ({ camp, onClose, onCampUpdated, hideActions = false }: CampDetailsModalProps) => {
    const { token, user } = useAuth();
    const toast = useToast();
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [statusLoading, setStatusLoading] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);
    const [currentCamp, setCurrentCamp] = useState(camp);
    const [newStatus, setNewStatus] = useState((currentCamp as any).globalStatus ?? (currentCamp as any).status ?? 'OPEN');
    const [selectedCoordinator, setSelectedCoordinator] = useState<Coordinator | null>(null);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    
    // Check if current user owns this camp
    const isOwner = user && currentCamp.coordinatorId === user.id;
    const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');
    const isCoordinator = user?.roles?.includes('ROLE_COORDINATOR') || user?.roles?.includes('COORDINATOR');
    const isOrganizer = user?.roles?.includes('ROLE_ORGANIZER') || user?.roles?.includes('ORGANIZER');
    const canDelete = isOwner || isAdmin;
    const canEditGlobalStatus = isAdmin || (isOrganizer && isOwner);
    const canEditLocalStatus = (isAdmin || isCoordinator) && !isOwner;
    
    const coordinatorFullName = currentCamp.coordinator 
        ? `${currentCamp.coordinator.firstName} ${currentCamp.coordinator.lastName}`
        : currentCamp.coordinatorName || 'N/A'; 

    const countryDisplay = (currentCamp as any).countryName ?? (currentCamp as any).country ?? 'N/A';
    const formattedDate = `${formatLocalDate((currentCamp as any).dateStart)} - ${formatLocalDate((currentCamp as any).dateEnd)}`;
    const ageMinDisplay = (currentCamp as any).ageMin ?? 'N/A';
    const ageMaxDisplay = (currentCamp as any).ageMax ?? 'N/A';
    const ageDisplay = `${ageMinDisplay}-${ageMaxDisplay}`;
    const statusDisplay = (currentCamp as any).globalStatus ?? (currentCamp as any).status ?? 'N/A';
    const galleryImages = (
        currentCamp.imageUrls && currentCamp.imageUrls.length > 0
            ? currentCamp.imageUrls
            : currentCamp.imageUrl
            ? [currentCamp.imageUrl]
            : []
    ).filter((url): url is string => typeof url === 'string' && url.trim() !== '');
    const hasGallery = galleryImages.length > 1;
    
    // Check if local status is present
    const hasLocalStatus = currentCamp.localStatus && currentCamp.districtCode;

    const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const status = e.target.value;
        setNewStatus(status);
        setStatusLoading(true);
        setStatusError(null);

        try {
            const response = await fetch(`/api/camps/${currentCamp.id}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ status }),
            });

            if (!response.ok) {
                throw new Error('Failed to update status');
            }

            const updatedCamp: Camp = await response.json();
            setCurrentCamp(updatedCamp);
            if (onCampUpdated) {
                onCampUpdated(updatedCamp);
            }
        } catch (err) {
            console.error("Error updating status:", err);
            setNewStatus(statusDisplay);
            setStatusError('Failed to update status.');
        } finally {
            setStatusLoading(false);
        }
    };

    const handleLocalStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const status = e.target.value;
        setStatusLoading(true);
        setStatusError(null);

        try {
            if (!currentCamp.districtId) {
                throw new Error('District ID is not available');
            }

            console.log('Updating local status:', {
                campId: currentCamp.id,
                districtId: currentCamp.districtId,
                newStatus: status
            });

            const response = await fetch(`/api/status/camp/${currentCamp.id}/district/${currentCamp.districtId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ status }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Failed to update local status:', response.status, errorText);
                throw new Error(`Status ${response.status}: ${errorText.substring(0, 100)}`);
            }

            const data = await response.json();
            const updatedCamp = {
                ...currentCamp,
                localStatus: (data?.localStatus ?? status) as CampStatus,
            };
            setCurrentCamp(updatedCamp);
            if (onCampUpdated) {
                onCampUpdated(updatedCamp);
            }
            console.log('Local status updated successfully to:', status);
        } catch (err: any) {
            console.error("Error updating local status:", err);
            setStatusError(err.message || 'Failed to update local status.');
        } finally {
            setStatusLoading(false);
        }
    };

    const handleOrganizerClick = async () => {
        if (!token || !currentCamp.coordinatorId) return;
        
        try {
            const res = await fetch(`/api/coordinators/${currentCamp.coordinatorId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to load coordinator details');
            const coordinator: Coordinator = await res.json();
            setSelectedCoordinator(coordinator);
        } catch (err) {
            console.error('Error loading coordinator:', err);
        }
    };

    const handleDelete = async (): Promise<boolean> => {
        if (!token) return false;

        setDeleteLoading(true);
        setDeleteError(null);
        try {
            const response = await fetch(`/api/camps/${currentCamp.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Failed to delete camp');
            }

            toast.success('Camp deleted');
            onClose();
            if (onCampUpdated) {
                onCampUpdated(currentCamp);
            }
            return true;
        } catch (err: any) {
            console.error("Error deleting camp:", err);
            setDeleteError(err.message || 'Failed to delete camp.');
            return false;
        } finally {
            setDeleteLoading(false);
        }
    };

    if (isEditOpen) {
        return (
            <EditCampModal
                camp={currentCamp}
                onClose={() => setIsEditOpen(false)}
                onCampUpdated={(updatedCamp: Camp) => {
                    setCurrentCamp(updatedCamp);
                    if (onCampUpdated) onCampUpdated(updatedCamp);
                    setIsEditOpen(false);
                }}
            />
        );
    }

    return (
        <>
            <Modal title={currentCamp.name} onClose={onClose}>
                <div className={styles.container}>
                {/* Camp Image */}
                    {currentCamp.imageUrl && (
                        <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                            <img 
                            src={currentCamp.imageUrl} 
                            alt={currentCamp.name}
                            style={{ 
                                maxWidth: '100%', 
                                aspectRatio: '4 / 1',
                                maxHeight: '320px',
                                width: '100%',
                                borderRadius: '8px',
                                objectFit: 'cover'
                            }}
                        />
                    </div>
                )}
                
                <div className={styles.detailsColumn}>
                    <div className={styles.details}>
                        <div className={styles.countryDetails}>
                            <p className={styles.strong}>Country</p>
                            <p className={`${styles.country} ${styles.detail}`}>{countryDisplay}</p>
                        </div>
                        <div className={styles.priceDetails}>
                            <p className={styles.strong}>Price</p>
                            <p className={`${styles.price} ${styles.detail}`}>{currentCamp.price ?? 'N/A'}</p>
                        </div>
                        <div className={styles.ageDetails}>
                            <p className={styles.strong}>Age</p>
                            <p className={`${styles.age} ${styles.detail}`}>
                                {ageDisplay}
                            </p>
                        </div>
                        <div className={styles.dateDetails}>
                            <p className={styles.strong}>Date</p>
                            <p className={`${styles.date} ${styles.detail}`}>{formattedDate}</p>
                        </div>
                    </div>

                    <div className={styles.statusDetails}> 
                        <p className={styles.strong}>Status</p>
                        {statusError && (
                            <p style={{ color: '#dc2626', fontSize: '0.85rem' }}>
                                {statusError}
                            </p>
                        )}
                        {hasLocalStatus ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <div style={{ 
                                    padding: '0.75rem 1rem', 
                                    backgroundColor: '#dbeafe', 
                                    borderRadius: '0.5rem',
                                    borderLeft: '4px solid #3b82f6'
                                }}>
                                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#1e40af', marginBottom: '0.5rem' }}>
                                        Local Status (District: {currentCamp.districtCode})
                                    </div>
                                    {canEditLocalStatus ? (
                                        <select
                                            value={currentCamp.localStatus}
                                            onChange={handleLocalStatusChange}
                                            disabled={statusLoading}
                                            className={styles.statusSelect}
                                            style={{ width: '100%', marginTop: '0.25rem' }}
                                        >
                                            <option value="OPEN">OPEN</option>
                                            <option value="CLOSED">CLOSED</option>
                                            <option value="MALE_ONLY">MALE ONLY</option>
                                            <option value="FEMALE_ONLY">FEMALE ONLY</option>
                                            <option value="CANCELLED">CANCELLED</option>
                                        </select>
                                    ) : (
                                        <div style={{ fontSize: '1rem', fontWeight: '700', color: '#1e3a8a' }}>
                                            {currentCamp.localStatus}
                                        </div>
                                    )}
                                </div>
                                <div style={{ 
                                    padding: '0.75rem 1rem', 
                                    backgroundColor: '#f1f5f9', 
                                    borderRadius: '0.5rem',
                                    borderLeft: '4px solid #64748b'
                                }}>
                                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#475569', marginBottom: '0.25rem' }}>
                                        Global Status
                                    </div>
                                    <div style={{ fontSize: '1rem', fontWeight: '700', color: '#334155' }}>
                                        {statusDisplay}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            canEditGlobalStatus ? (
                                <select
                                    value={newStatus}
                                    onChange={handleStatusChange}
                                    disabled={statusLoading}
                                    className={styles.statusSelect}
                                >
                                    <option value="OPEN">OPEN</option>
                                    <option value="CLOSED">CLOSED</option>
                                    <option value="MALE_ONLY">MALE ONLY</option>
                                    <option value="FEMALE_ONLY">FEMALE ONLY</option>
                                    <option value="CANCELLED">CANCELLED</option>
                                    <option value="ARCHIVED">ARCHIVED</option>
                                </select>
                            ) : (
                                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#334155' }}>
                                    {statusDisplay}
                                </div>
                            )
                        )}
                    </div>

                    <div className={styles.descriptionDetails}>
                        <p className={styles.strong}>Description</p>
                        <p className={styles.description}>{currentCamp.description}</p>
                    </div>

                    {(currentCamp.flyerPdfUrl || currentCamp.programPdfUrl || hasGallery) && (
                        <div className={styles.flyerDetails} style={{ marginTop: '1rem', marginBottom: '1rem' }}>
                            <p className={styles.strong}>Camp Files</p>
                            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                {currentCamp.flyerPdfUrl && (
                                    <a 
                                        href={currentCamp.flyerPdfUrl} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            padding: '0.75rem 1rem',
                                            backgroundColor: '#4299e1',
                                            color: 'white',
                                            textDecoration: 'none',
                                            borderRadius: '6px',
                                            fontSize: '0.95rem',
                                            fontWeight: '500',
                                            transition: 'background-color 0.2s'
                                        }}
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#3182ce'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#4299e1'}
                                    >
                                        View/Download Flyer
                                    </a>
                                )}
                                {currentCamp.programPdfUrl && (
                                    <a 
                                        href={currentCamp.programPdfUrl} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            padding: '0.75rem 1rem',
                                            backgroundColor: '#16a34a',
                                            color: 'white',
                                            textDecoration: 'none',
                                            borderRadius: '6px',
                                            fontSize: '0.95rem',
                                            fontWeight: '500',
                                            transition: 'background-color 0.2s'
                                        }}
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#15803d'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
                                    >
                                        View/Download Program
                                    </a>
                                )}
                                {hasGallery && (
                                    <button
                                        type='button'
                                        onClick={() => setIsGalleryOpen(true)}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            padding: '0.75rem 1rem',
                                            backgroundColor: '#0ea5e9',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            fontSize: '0.95rem',
                                            fontWeight: '500',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        View Gallery
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className={styles.organizerDetails}>
                        <p className={styles.strong}>Organizer</p>
                        <p 
                            className={`${styles.organizer} ${styles.detail}`}
                            onClick={handleOrganizerClick}
                            style={{ cursor: 'pointer', color: 'var(--color-blue-light)' }}
                        >
                            {coordinatorFullName}
                        </p>
                    </div>

                    {/* Show Edit and Delete buttons for owners/admins (can be hidden by parent) */}
                    {canDelete && !hideActions && (
                        <div className={styles.actionButtons}>
                            {(isOwner || isAdmin) && (
                                <button
                                    onClick={() => setIsEditOpen(true)}
                                    className={styles.editButton}
                                >
                                    Edit Camp
                                </button>
                            )}
                            <button
                                onClick={() => setConfirmDeleteOpen(true)}
                                className={styles.deleteButton}
                            >
                                Delete Camp
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
        
        {selectedCoordinator && (
            <CoordinatorDetailsModal
                coordinator={selectedCoordinator}
                onClose={() => setSelectedCoordinator(null)}
            />
        )}
        {confirmDeleteOpen && (
            <ConfirmModal
                title="Delete camp"
                message={`Delete "${currentCamp.name}"? This action cannot be undone.`}
                confirmLabel="Delete"
                danger
                loading={deleteLoading}
                error={deleteError}
                onCancel={() => {
                    if (!deleteLoading) {
                        setConfirmDeleteOpen(false);
                        setDeleteError(null);
                    }
                }}
                onConfirm={async () => {
                    if (deleteLoading) return;
                    const ok = await handleDelete();
                    if (ok) {
                        setConfirmDeleteOpen(false);
                    }
                }}
            />
        )}
        {isGalleryOpen && (
            <ImageGalleryModal
                images={galleryImages}
                title={`${currentCamp.name} Gallery`}
                onClose={() => setIsGalleryOpen(false)}
            />
        )}
        </>
    );
};

export default CampDetailsModal;
