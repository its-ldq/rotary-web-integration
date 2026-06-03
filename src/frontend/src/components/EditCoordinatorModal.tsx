import { useEffect, useState } from 'react';
import type * as React from 'react';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';
import { type Coordinator } from '../types/coordinator';
import { useAuth } from '../hooks/auth';

interface District {
    id: number;
    code: string;
    country?: { name: string };
}

interface Props {
    coordinator: Coordinator;
    onClose: () => void;
    onSaved: () => void;
}

const EditCoordinatorModal = ({ coordinator, onClose, onSaved }: Props) => {
    const { token } = useAuth();
    const [firstName, setFirstName] = useState(coordinator.firstName || '');
    const [lastName, setLastName] = useState(coordinator.lastName || '');
    const [phone, setPhone] = useState(coordinator.phone || '');
    const profilePictureUrl = coordinator.profilePictureUrl || '';
    const [description, setDescription] = useState(
        coordinator.description || ''
    );
    const [districtId, setDistrictId] = useState<number | string>('');
    const [districts, setDistricts] = useState<District[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loadingDistricts, setLoadingDistricts] = useState(false);

    // Image upload states
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>(
        coordinator.profilePictureUrl || ''
    );
    const [isUploadingImage, setIsUploadingImage] = useState(false);

    useEffect(() => {
        const fetchDistricts = async () => {
            if (!token) return;
            setLoadingDistricts(true);
            try {
                const res = await fetch('/api/districts', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) throw new Error('Failed to load districts');
                const data = await res.json();
                setDistricts(data);
                // If coordinator has a district, set it
                if (coordinator.district) {
                    const found = data.find(
                        (d: District) => d.code === coordinator.district
                    );
                    if (found) setDistrictId(found.id);
                }
            } catch (err: any) {
                console.error('Failed to load districts:', err);
            } finally {
                setLoadingDistricts(false);
            }
        };
        fetchDistricts();
    }, [token, coordinator.district]);

    // Image upload handlers
    const handleImageSelect = (file: File) => {
        const validTypes = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/webp',
        ];
        if (!validTypes.includes(file.type)) {
            setError('Please upload only JPG, PNG, or WebP images');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5MB');
            return;
        }
        setSelectedImage(file);
        setError(null);

        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleImageSelect(file);
        }
    };

    const handleImageDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
            handleImageSelect(file);
        }
    };

    const handleImageDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const uploadImage = async (): Promise<string | null> => {
        if (!selectedImage) return null;

        setIsUploadingImage(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedImage);

            const res = await fetch('/api/files/images', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) {
                throw new Error('Failed to upload image');
            }

            const data = await res.json();
            return data.url;
        } catch (err) {
            console.error('Image upload error:', err);
            setError('Failed to upload image');
            return null;
        } finally {
            setIsUploadingImage(false);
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
        setError(null);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsSubmitting(true);
        try {
            // Upload image first if a new one was selected
            let finalProfilePictureUrl = profilePictureUrl;
            if (selectedImage) {
                const uploadedUrl = await uploadImage();
                if (uploadedUrl) {
                    finalProfilePictureUrl = uploadedUrl;
                } else {
                    throw new Error('Failed to upload profile picture');
                }
            }

            const body = {
                firstName,
                lastName,
                phone,
                profilePictureUrl: finalProfilePictureUrl,
                description,
            };
            const res = await fetch(`/api/coordinators/${coordinator.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: token ? `Bearer ${token}` : '',
                },
                body: JSON.stringify(body),
            });

            if (!res.ok) {
                const resp = await res.json().catch(() => ({}));
                throw new Error(
                    resp.message ||
                        res.statusText ||
                        'Failed to update coordinator'
                );
            }

            // If district changed, update it
            if (districtId) {
                const districtRes = await fetch(
                    `/api/coordinators/${coordinator.id}/district/${districtId}`,
                    {
                        method: 'PATCH',
                        headers: {
                            Authorization: token ? `Bearer ${token}` : '',
                        },
                    }
                );

                if (!districtRes.ok) {
                    const resp = await districtRes.json().catch(() => ({}));
                    throw new Error(
                        resp.message || 'Failed to assign district'
                    );
                }
            }

            onSaved();
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to update coordinator');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal title='Edit Coordinator' onClose={onClose}>
            <form className={styles.form} onSubmit={handleSubmit}>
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
                    <label className={styles.label}>District</label>
                    <select
                        className={styles.input}
                        value={districtId}
                        onChange={(e) =>
                            setDistrictId(
                                e.target.value ? Number(e.target.value) : ''
                            )
                        }
                        disabled={loadingDistricts}
                    >
                        <option value=''>Select district</option>
                        {districts.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.code} ({d.country?.name || 'Unknown'})
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Profile Picture</label>
                    <div
                        onDrop={handleImageDrop}
                        onDragOver={handleImageDragOver}
                        onClick={() =>
                            document
                                .getElementById('coordinatorImageInput')
                                ?.click()
                        }
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '8px',
                            padding: '2rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                            transition: 'all 0.2s',
                        }}
                    >
                        {imagePreview ? (
                            <div>
                                <img
                                    src={imagePreview}
                                    alt='Preview'
                                    style={{
                                        maxWidth: '150px',
                                        maxHeight: '150px',
                                        borderRadius: '50%',
                                        objectFit: 'cover',
                                    }}
                                />
                                <p
                                    style={{
                                        marginTop: '0.5rem',
                                        fontSize: '0.875rem',
                                        color: '#4a5568',
                                    }}
                                >
                                    {selectedImage?.name ||
                                        'Current profile picture'}
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p
                                    style={{
                                        fontSize: '1rem',
                                        color: '#4a5568',
                                        marginBottom: '0.5rem',
                                    }}
                                >
                                    Drag & drop an image or click to browse
                                </p>
                                <p
                                    style={{
                                        fontSize: '0.75rem',
                                        color: '#718096',
                                    }}
                                >
                                    JPG, PNG, WebP (max 5MB)
                                </p>
                            </div>
                        )}
                        <input
                            id='coordinatorImageInput'
                            type='file'
                            accept='image/jpeg,image/jpg,image/png,image/webp'
                            onChange={handleImageChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {isUploadingImage && (
                        <p
                            style={{
                                color: '#4299e1',
                                fontSize: '0.875rem',
                                marginTop: '0.5rem',
                            }}
                        >
                            Uploading image...
                        </p>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Description</label>
                    <textarea
                        className={styles.textarea}
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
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
                        {isSubmitting ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default EditCoordinatorModal;
