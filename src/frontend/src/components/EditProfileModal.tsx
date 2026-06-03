import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';
import { useAuth } from '../hooks/auth';
import ConfirmModal from './ConfirmModal';

interface Props {
    onClose: () => void;
}

const EditProfileModal = ({ onClose }: Props) => {
    const { token, refreshUser, logout } = useAuth();
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [phone, setPhone] = useState('');
    const [profilePictureUrl, setProfilePictureUrl] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string>('');

    useEffect(() => {
        if (!token) return;
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/auth/me', {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                setFirstName(data.firstName ?? '');
                setLastName(data.lastName ?? '');
                setPhone(data.phone ?? '');
                setProfilePictureUrl(data.profilePictureUrl ?? '');
                setPreviewUrl(data.profilePictureUrl ?? '');
                setDescription(data.description ?? '');
            } catch {
                /* ignore preload errors */
            }
        })();
        return () => {
            mounted = false;
        };
    }, [token]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFileSelect(file);
        }
    };

    const handleFileSelect = (file: File) => {
        // Validate file type
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload only JPG or PNG images');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            setError('File size must be less than 5MB');
            return;
        }

        setSelectedFile(file);
        setError('');

        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFileSelect(file);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const uploadImage = async (): Promise<string | null> => {
        if (!selectedFile) return null;

        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);

            const res = await fetch('/api/files/images', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) {
                const errorText = await res.text();
                console.error('Upload failed:', errorText);
                throw new Error('Failed to upload image');
            }

            const data = await res.json();
            console.log('Upload response:', data);
            return data.url; // Note: it's 'url' not 'fileUrl'
        } catch (err) {
            console.error('Upload error:', err);
            setError('Failed to upload image');
            return null;
        } finally {
            setIsUploading(false);
        }
    };

    // GDPR Data Export - Right to data portability (Article 20)
    const handleExportData = async () => {
        if (!token) return;
        setIsExporting(true);
        setError('');

        try {
            const res = await fetch('/api/coordinators/me/export', {
                method: 'GET',
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                throw new Error('Failed to export data');
            }

            const data = await res.json();

            // Download as JSON file
            const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: 'application/json',
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `my-data-export-${
                new Date().toISOString().split('T')[0]
            }.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (err: any) {
            setError(err.message || 'Failed to export data');
        } finally {
            setIsExporting(false);
        }
    };

    // GDPR Account Deletion - Right to erasure (Article 17)
    const handleDeleteAccount = async () => {
        if (!token) return;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            const res = await fetch('/api/coordinators/me', {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message || 'Failed to delete account');
            }

            // Account deleted successfully - log out the user
            await logout();
            onClose();
            setDeleteStep(0);
        } catch (err: any) {
            setDeleteError(err.message || 'Failed to delete account');
        } finally {
            setIsDeleting(false);
        }
    };

    const validate = (): string | null => {
        if (!firstName.trim()) return 'First name is required';
        if (firstName.trim().length < 2)
            return 'First name must be at least 2 characters';
        if (firstName.trim().length > 50)
            return 'First name must not exceed 50 characters';
        if (!lastName.trim()) return 'Last name is required';
        if (lastName.trim().length < 2)
            return 'Last name must be at least 2 characters';
        if (lastName.trim().length > 50)
            return 'Last name must not exceed 50 characters';
        if (phone && !/^$|^\+?[0-9]{7,15}$/.test(phone)) {
            return 'Phone must contain only + and digits (e.g., +48123456789)';
        }
        if (description && description.length > 2000) {
            return 'Description must not exceed 2000 characters';
        }
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsLoading(true);
        try {
            // Upload image first if a new file was selected
            let finalProfilePictureUrl = profilePictureUrl;
            if (selectedFile) {
                const uploadedUrl = await uploadImage();
                if (uploadedUrl) {
                    finalProfilePictureUrl = uploadedUrl;
                    console.log('Image uploaded successfully:', uploadedUrl);
                } else {
                    throw new Error('Failed to upload profile picture');
                }
            }

            const updateData = {
                firstName,
                lastName,
                phone,
                profilePictureUrl: finalProfilePictureUrl,
                description,
            };

            console.log('Updating profile with:', updateData);

            const res = await fetch('/api/coordinators/me', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(updateData),
            });

            if (!res.ok) {
                let msg = 'Failed to update profile';
                try {
                    const d = await res.json();
                    if (d?.message) msg = d.message;
                } catch {}
                throw new Error(msg);
            }

            const updatedData = await res.json();
            console.log('Profile updated successfully:', updatedData);

            // Refresh user data in auth context
            if (refreshUser) {
                await refreshUser();
            }

            // Close modal
            onClose();
        } catch (err: any) {
            console.error('Error updating profile:', err);
            setError(err.message || 'Unknown error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal title='Edit profile' onClose={onClose}>
            <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.grid}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>First name</label>
                        <input
                            className={styles.input}
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Last name</label>
                        <input
                            className={styles.input}
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                        />
                    </div>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Phone</label>
                    <input
                        className={styles.input}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder='+48123456789'
                        type='tel'
                    />
                    <small style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                        Only + and digits allowed (e.g., +1234567890)
                    </small>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Profile Picture</label>
                    <div
                        className={styles.fileDropZone}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '0.5rem',
                            padding: '2rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                        }}
                        onClick={() =>
                            document
                                .getElementById('profilePictureInput')
                                ?.click()
                        }
                    >
                        {previewUrl ? (
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '1rem',
                                }}
                            >
                                <img
                                    src={previewUrl}
                                    alt='Profile preview'
                                    style={{
                                        maxWidth: '200px',
                                        maxHeight: '200px',
                                        borderRadius: '0.5rem',
                                        objectFit: 'cover',
                                    }}
                                />
                                <p
                                    style={{
                                        color: '#4a5568',
                                        fontSize: '0.875rem',
                                    }}
                                >
                                    {selectedFile
                                        ? 'Click or drag to change photo'
                                        : 'Click or drag to update photo'}
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p
                                    style={{
                                        marginBottom: '0.5rem',
                                        color: '#4a5568',
                                    }}
                                >
                                    Click or drag and drop to upload
                                </p>
                                <p
                                    style={{
                                        fontSize: '0.875rem',
                                        color: '#718096',
                                    }}
                                >
                                    PNG or JPG (max 5MB)
                                </p>
                            </div>
                        )}
                        <input
                            id='profilePictureInput'
                            type='file'
                            accept='image/png,image/jpeg,image/jpg'
                            onChange={handleFileChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {isUploading && (
                        <p
                            style={{
                                color: '#4299e1',
                                fontSize: '0.875rem',
                                marginTop: '0.5rem',
                            }}
                        >
                            Uploading...
                        </p>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>About / description</label>
                    <textarea
                        className={styles.textarea}
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                {error && <p className={styles.error}>{error}</p>}

                {/* GDPR Data Export Section */}
                <div
                    style={{
                        marginTop: '1.5rem',
                        padding: '1rem',
                        backgroundColor: '#f0f9ff',
                        borderRadius: '0.5rem',
                        border: '1px solid #bae6fd',
                    }}
                >
                    <h4
                        style={{
                            margin: '0 0 0.5rem 0',
                            fontSize: '0.95rem',
                            color: '#0369a1',
                        }}
                    >
                        Your Data (GDPR)
                    </h4>
                    <p
                        style={{
                            margin: '0 0 0.75rem 0',
                            fontSize: '0.85rem',
                            color: '#64748b',
                        }}
                    >
                        Download a copy of all your personal data stored in our
                        system.
                    </p>
                    <button
                        type='button'
                        onClick={handleExportData}
                        disabled={isExporting}
                        style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: '#0ea5e9',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.375rem',
                            cursor: isExporting ? 'not-allowed' : 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            opacity: isExporting ? 0.7 : 1,
                        }}
                    >
                        {isExporting ? 'Exporting...' : 'Export My Data'}
                    </button>
                </div>

                {/* GDPR - Right to Erasure (Article 17) */}
                <div
                    style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        backgroundColor: '#fef2f2',
                        borderRadius: '0.5rem',
                        border: '1px solid #fecaca',
                    }}
                >
                    <h4
                        style={{
                            margin: '0 0 0.5rem 0',
                            fontSize: '0.95rem',
                            color: '#dc2626',
                        }}
                    >
                        Danger Zone
                    </h4>
                    <p
                        style={{
                            margin: '0 0 0.75rem 0',
                            fontSize: '0.85rem',
                            color: '#64748b',
                        }}
                    >
                        Permanently delete your account and all associated data. This action cannot be undone.
                    </p>
                    <button
                        type='button'
                        onClick={() => {
                            setDeleteError(null);
                            setDeleteStep(1);
                        }}
                        disabled={isDeleting}
                        className={`${styles.buttonPrimary} ${styles.buttonDanger}`}
                    >
                        {isDeleting ? 'Deleting...' : 'Delete My Account'}
                    </button>
                </div>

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
                        {isLoading ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </form>
            {deleteStep > 0 && (
                <ConfirmModal
                    title={
                        deleteStep === 1
                            ? 'Delete account'
                            : 'Final confirmation'
                    }
                    message={
                        deleteStep === 1
                            ? 'Are you sure you want to delete your account? This action is permanent and cannot be undone.'
                            : 'FINAL WARNING: All your data, camps, and profile information will be permanently deleted.'
                    }
                    confirmLabel={
                        deleteStep === 1 ? 'Continue' : 'Delete permanently'
                    }
                    danger
                    loading={isDeleting}
                    error={deleteError ?? undefined}
                    onCancel={() => {
                        if (!isDeleting) {
                            setDeleteStep(0);
                            setDeleteError(null);
                        }
                    }}
                    onConfirm={async () => {
                        if (isDeleting) return;
                        if (deleteStep === 1) {
                            setDeleteStep(2);
                            return;
                        }
                        await handleDeleteAccount();
                    }}
                />
            )}
        </Modal>
    );
};

export default EditProfileModal;
