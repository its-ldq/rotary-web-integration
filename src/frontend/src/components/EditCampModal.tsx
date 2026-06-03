import { useState, useEffect } from 'react';
import type * as React from 'react';
import { type Camp } from '../types/types';
import { useAuth } from '../hooks/auth';
import Modal from './Modal';
import styles from '../assets/styles/AddCampModal.module.css';

interface EditCampModalProps {
    camp: Camp;
    onClose: () => void;
    onCampUpdated: (updatedCamp: Camp) => void;
}

interface Country {
    id: number;
    name: string;
}

const EditCampModal = ({
    camp,
    onClose,
    onCampUpdated,
}: EditCampModalProps) => {
    const { token, user } = useAuth();

    const existingImageUrls: string[] = (
        camp.imageUrls && camp.imageUrls.length > 0
            ? camp.imageUrls
            : camp.imageUrl
            ? [camp.imageUrl]
            : []
    ).filter((url): url is string => typeof url === 'string' && url.trim() !== '');

    const [formData, setFormData] = useState({
        name: camp.name ?? '',
        description: camp.description ?? '',
        countryId: (camp as any).countryId ?? 1,
        dateStart: (camp as any).dateStart ?? '',
        dateEnd: (camp as any).dateEnd ?? '',
        ageMin: ((camp as any).ageMin ?? 0).toString(),
        ageMax: ((camp as any).ageMax ?? 0).toString(),
        price: (camp.price ?? '').toString(),
    });

    const [countries, setCountries] = useState<Country[]>([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingCountries, setIsLoadingCountries] = useState(true);

    // File upload states
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [selectedFlyer, setSelectedFlyer] = useState<File | null>(null);
    const [selectedProgram, setSelectedProgram] = useState<File | null>(null);
    const [selectedGalleryImages, setSelectedGalleryImages] = useState<File[]>(
        []
    );
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    const [imagePreview, setImagePreview] = useState<string | null>(
        camp.imageUrl || null
    );
    const [flyerName, setFlyerName] = useState<string | null>(
        camp.flyerPdfUrl ? 'Current flyer' : null
    );
    const [programName, setProgramName] = useState<string | null>(
        (camp as any).programPdfUrl ? 'Current program' : null
    );
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [isUploadingFlyer, setIsUploadingFlyer] = useState(false);
    const [isUploadingProgram, setIsUploadingProgram] = useState(false);
    const [isUploadingGallery, setIsUploadingGallery] = useState(false);

    useEffect(() => {
        const fetchCountries = async () => {
            try {
                const response = await fetch('/api/countries', {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' },
                });
                if (response.ok) {
                    const data = await response.json();
                    setCountries(data);
                }
            } catch (err) {
                console.error('Error fetching countries:', err);
            } finally {
                setIsLoadingCountries(false);
            }
        };
        fetchCountries();
    }, []);

    const handleChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value, type } = e.target;

        if (type === 'number') {
            // Allow empty string or valid positive numbers
            if (value === '' || parseInt(value, 10) >= 0) {
                setFormData((prev) => ({
                    ...prev,
                    [name]: value,
                }));
            }
        } else {
            setFormData((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    // File upload handlers
    const validateImageDimensions = (file: File) =>
        new Promise<boolean>((resolve) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img.width === 1280 && img.height === 320);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(false);
            };
            img.src = url;
        });

    const handleImageSelect = async (file: File) => {
        if (file.size > 5 * 1024 * 1024) {
            setError('Image must be less than 5MB');
            return;
        }
        if (!file.type.startsWith('image/')) {
            setError('Please select an image file');
            return;
        }
        const isValidSize = await validateImageDimensions(file);
        if (!isValidSize) {
            setSelectedImage(null);
            setImagePreview(null);
            setError('Main image must be exactly 1280x320 pixels.');
            return;
        }
        setSelectedImage(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
        setError('');
    };

    const handleFlyerSelect = (file: File) => {
        if (file.size > 10 * 1024 * 1024) {
            setError('PDF must be less than 10MB');
            return;
        }
        if (file.type !== 'application/pdf') {
            setError('Please select a PDF file');
            return;
        }
        setSelectedFlyer(file);
        setFlyerName(file.name);
        setError('');
    };

    const handleProgramSelect = (file: File) => {
        if (file.size > 10 * 1024 * 1024) {
            setError('PDF must be less than 10MB');
            return;
        }
        if (file.type !== 'application/pdf') {
            setError('Please select a PDF file');
            return;
        }
        setSelectedProgram(file);
        setProgramName(file.name);
        setError('');
    };

    const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            handleGallerySelect(files);
        }
    };

    const handleGallerySelect = (files: FileList) => {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const nextFiles: File[] = [];

        for (const file of Array.from(files)) {
            if (!validTypes.includes(file.type)) {
                setError('Please upload only JPG, PNG, or WebP images');
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                setError('Each image must be less than 5MB');
                return;
            }
            nextFiles.push(file);
        }

        setSelectedGalleryImages(nextFiles);
        setGalleryPreviews([]);
        setError('');

        nextFiles.forEach((file) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === 'string') {
                    setGalleryPreviews((prev) => [...prev, reader.result as string]);
                }
            };
            reader.readAsDataURL(file);
        });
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

    const uploadFlyer = async (): Promise<string | null> => {
        if (!selectedFlyer) return null;

        setIsUploadingFlyer(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFlyer);

            const res = await fetch('/api/files/flyers', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) {
                throw new Error('Failed to upload flyer');
            }

            const data = await res.json();
            return data.url;
        } catch (err) {
            console.error('Flyer upload error:', err);
            setError('Failed to upload flyer');
            return null;
        } finally {
            setIsUploadingFlyer(false);
        }
    };

    const uploadProgram = async (): Promise<string | null> => {
        if (!selectedProgram) return null;

        setIsUploadingProgram(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedProgram);

            const res = await fetch('/api/files/programs', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) {
                throw new Error('Failed to upload program');
            }

            const data = await res.json();
            return data.url;
        } catch (err) {
            console.error('Program upload error:', err);
            setError('Failed to upload program');
            return null;
        } finally {
            setIsUploadingProgram(false);
        }
    };

    const uploadGalleryImages = async (): Promise<string[]> => {
        if (selectedGalleryImages.length === 0) return [];

        setIsUploadingGallery(true);
        const uploaded: string[] = [];
        try {
            for (const file of selectedGalleryImages) {
                const formData = new FormData();
                formData.append('file', file);

                const res = await fetch('/api/files/images', {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                });

                if (!res.ok) {
                    throw new Error('Failed to upload gallery image');
                }

                const data = await res.json();
                uploaded.push(data.url);
            }
            return uploaded;
        } catch (err) {
            console.error('Gallery upload error:', err);
            setError('Failed to upload gallery images');
            return [];
        } finally {
            setIsUploadingGallery(false);
        }
    };

    // Validation function - same as AddCampModal
    const validateFormData = (): string | null => {
        // Name validation
        if (!formData.name.trim()) {
            return 'Camp name is required.';
        }
        if (formData.name.trim().length < 3) {
            return 'Camp name must be at least 3 characters.';
        }
        if (formData.name.trim().length > 100) {
            return 'Camp name must not exceed 100 characters.';
        }
        
        // Description validation
        if (!formData.description.trim()) {
            return 'Camp description is required.';
        }
        if (formData.description.trim().length > 5000) {
            return 'Description must not exceed 5000 characters.';
        }
        
        // Country validation
        if (!formData.countryId) {
            return 'Country is required.';
        }
        
        // Date validation
        if (!formData.dateStart) {
            return 'Start date is required.';
        }
        if (!formData.dateEnd) {
            return 'End date is required.';
        }
        if (
            formData.dateStart &&
            formData.dateEnd &&
            new Date(formData.dateStart) >= new Date(formData.dateEnd)
        ) {
            return 'Start date must be before end date.';
        }
        
        // Age validation
        const ageMin = parseInt(formData.ageMin as string, 10) || 0;
        const ageMax = parseInt(formData.ageMax as string, 10) || 0;

        if (ageMin < 1) {
            return 'Minimum age must be at least 1.';
        }
        if (ageMax < 1) {
            return 'Maximum age must be at least 1.';
        }
        if (ageMin >= ageMax) {
            return 'Minimum age must be less than maximum age.';
        }
        
        // Price validation
        if (formData.price && formData.price.length > 20) {
            return 'Price must not exceed 20 characters.';
        }
        
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!token) {
            setError('You must be logged in.');
            setIsLoading(false);
            return;
        }

        // Validate form data
        const validationError = validateFormData();
        if (validationError) {
            setError(validationError);
            setIsLoading(false);
            return;
        }

        try {
            // Upload new files if selected
            const uploadedImageUrl = selectedImage
                ? await uploadImage()
                : camp.imageUrl;
            const uploadedFlyerUrl = selectedFlyer
                ? await uploadFlyer()
                : camp.flyerPdfUrl;
            const uploadedProgramUrl = selectedProgram
                ? await uploadProgram()
                : (camp as any).programPdfUrl;
            const uploadedGalleryUrls = await uploadGalleryImages();

            if (
                (selectedImage && !uploadedImageUrl) ||
                (selectedFlyer && !uploadedFlyerUrl) ||
                (selectedProgram && !uploadedProgramUrl)
            ) {
                setError('Failed to upload files');
                setIsLoading(false);
                return;
            }

            let imageUrls = [...existingImageUrls];
            if (uploadedImageUrl) {
                imageUrls = [
                    uploadedImageUrl,
                    ...imageUrls.filter((url) => url !== uploadedImageUrl),
                ];
            }
            if (uploadedGalleryUrls.length > 0) {
                imageUrls = [...imageUrls, ...uploadedGalleryUrls];
            }
            imageUrls = Array.from(new Set(imageUrls.filter(Boolean)));

            const dataToSend: any = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                dateStart: formData.dateStart || null,
                dateEnd: formData.dateEnd || null,
                ageMin: parseInt(formData.ageMin as string, 10) || 0,
                ageMax: parseInt(formData.ageMax as string, 10) || 0,
                price: formData.price.trim() ? formData.price.trim() : null,
                coordinatorId: user?.id || 0,
                countryId: formData.countryId,
            };

            // Add file URLs if they exist
            if (uploadedImageUrl) {
                dataToSend.imageUrl = uploadedImageUrl;
            }
            if (imageUrls.length > 0) {
                dataToSend.imageUrls = imageUrls;
            }
            if (uploadedFlyerUrl) {
                dataToSend.flyerPdfUrl = uploadedFlyerUrl;
            }
            if (uploadedProgramUrl) {
                dataToSend.programPdfUrl = uploadedProgramUrl;
            }

            console.log('Sending update request with data:', dataToSend);

            const response = await fetch(`/api/camps/${camp.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(dataToSend),
            });

            if (!response.ok) {
                let errorMessage = 'Failed to update camp.';
                try {
                    const errorData = await response.json();
                    if (response.status === 400 && errorData.errors) {
                        // Backend returns errors as object: { fieldName: errorMessage }
                        const errorMessages = Object.entries(errorData.errors)
                            .map(([, message]) => `${message}`)
                            .join('. ');
                        if (errorMessages) {
                            errorMessage = errorMessages;
                        }
                    } else if (errorData.message) {
                        errorMessage = errorData.message;
                    }
                    console.error('Backend error response:', errorData);
                } catch {}
                throw new Error(errorMessage);
            }

            const updatedCamp: Camp = await response.json();
            console.log('Camp updated successfully:', updatedCamp);
            onCampUpdated(updatedCamp);
            onClose();
        } catch (err: any) {
            console.error('Failed to update camp:', err);
            setError(err.message || 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal title='Edit Camp' onClose={onClose}>
            <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.formGroup}>
                    <label htmlFor='name' className={styles.label}>
                        Camp Name
                    </label>
                    <input
                        type='text'
                        id='name'
                        name='name'
                        className={styles.input}
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className={styles.formGroup}>
                    <label htmlFor='description' className={styles.label}>
                        Description
                    </label>
                    <textarea
                        name='description'
                        id='description'
                        className={styles.textarea}
                        rows={4}
                        value={formData.description}
                        onChange={handleChange}
                        required
                    />
                </div>

                {/* Image Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Camp Image (Optional)</label>
                    <small style={{ color: '#64748b', fontSize: '0.8rem' }}>
                        If you add a main image, it must be exactly 1280x320 px (4:1).
                    </small>
                    <input
                        type='file'
                        accept='image/*'
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleImageSelect(file);
                        }}
                        className={styles.fileInput}
                    />
                    {imagePreview && (
                        <div style={{ marginTop: '0.5rem' }}>
                            <img
                                src={imagePreview}
                                alt='Preview'
                                style={{
                                    maxWidth: '200px',
                                    maxHeight: '200px',
                                    borderRadius: '8px',
                                }}
                            />
                        </div>
                    )}
                    {isUploadingImage && (
                        <p style={{ color: '#3b82f6', marginTop: '0.5rem' }}>
                            Uploading image...
                        </p>
                    )}
                </div>

                {/* Gallery Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Gallery Images (Optional)</label>
                    {existingImageUrls.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                            {existingImageUrls.map((url, index) => (
                                <img
                                    key={`${url}-${index}`}
                                    src={url}
                                    alt={`Existing image ${index + 1}`}
                                    style={{
                                        width: '64px',
                                        height: '64px',
                                        objectFit: 'cover',
                                        borderRadius: '6px',
                                    }}
                                />
                            ))}
                        </div>
                    )}
                    <input
                        type='file'
                        accept='image/jpeg,image/jpg,image/png,image/webp'
                        multiple
                        onChange={handleGalleryChange}
                        className={styles.fileInput}
                    />
                    {galleryPreviews.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                            {galleryPreviews.map((src, index) => (
                                <img
                                    key={`${src}-${index}`}
                                    src={src}
                                    alt={`Gallery preview ${index + 1}`}
                                    style={{
                                        width: '64px',
                                        height: '64px',
                                        objectFit: 'cover',
                                        borderRadius: '6px',
                                    }}
                                />
                            ))}
                        </div>
                    )}
                    {isUploadingGallery && (
                        <p style={{ color: '#3b82f6', marginTop: '0.5rem' }}>
                            Uploading gallery...
                        </p>
                    )}
                </div>

                {/* Flyer Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Camp Flyer (PDF)</label>
                    <input
                        type='file'
                        accept='application/pdf'
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFlyerSelect(file);
                        }}
                        className={styles.fileInput}
                    />
                    {flyerName && (
                        <p style={{ marginTop: '0.5rem', color: '#059669' }}>
                            Flyer: {flyerName}
                        </p>
                    )}
                    {isUploadingFlyer && (
                        <p style={{ color: '#3b82f6', marginTop: '0.5rem' }}>
                            Uploading flyer...
                        </p>
                    )}
                </div>

                {/* Program Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Camp Program (PDF)</label>
                    <input
                        type='file'
                        accept='application/pdf'
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleProgramSelect(file);
                        }}
                        className={styles.fileInput}
                    />
                    {programName && (
                        <p style={{ marginTop: '0.5rem', color: '#059669' }}>
                            Program: {programName}
                        </p>
                    )}
                    {isUploadingProgram && (
                        <p style={{ color: '#3b82f6', marginTop: '0.5rem' }}>
                            Uploading program...
                        </p>
                    )}
                </div>

                <div className={styles.formGroup}>
                    <label htmlFor='countryId' className={styles.label}>
                        Country
                    </label>
                    <select
                        id='countryId'
                        name='countryId'
                        className={styles.input}
                        value={formData.countryId}
                        onChange={handleChange}
                        disabled={isLoadingCountries}
                        required
                    >
                        {countries.map((country) => (
                            <option key={country.id} value={country.id}>
                                {country.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.grid}>
                    <div className={styles.formGroup}>
                        <label htmlFor='dateStart' className={styles.label}>
                            Start Date
                        </label>
                        <input
                            type='date'
                            id='dateStart'
                            name='dateStart'
                            className={styles.input}
                            value={formData.dateStart}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor='dateEnd' className={styles.label}>
                            End Date
                        </label>
                        <input
                            type='date'
                            id='dateEnd'
                            name='dateEnd'
                            className={styles.input}
                            value={formData.dateEnd}
                            onChange={handleChange}
                            min={formData.dateStart || undefined}
                            required
                        />
                    </div>
                </div>

                <div className={styles.grid}>
                    <div className={styles.formGroup}>
                        <label htmlFor='price' className={styles.label}>
                            Price
                        </label>
                        <input
                            type='text'
                            id='price'
                            name='price'
                            className={styles.input}
                            value={formData.price}
                            onChange={handleChange}
                            maxLength={20}
                            placeholder='e.g., 100 USD'
                        />
                    </div>
                </div>

                <div className={styles.gridSmall}>
                    <div className={styles.formGroup}>
                        <label htmlFor='ageMin' className={styles.label}>
                            Min Age
                        </label>
                        <input
                            type='number'
                            id='ageMin'
                            name='ageMin'
                            className={styles.input}
                            value={formData.ageMin}
                            onChange={handleChange}
                            min='0'
                            step='1'
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor='ageMax' className={styles.label}>
                            Max Age
                        </label>
                        <input
                            type='number'
                            id='ageMax'
                            name='ageMax'
                            className={styles.input}
                            value={formData.ageMax}
                            onChange={handleChange}
                            min='0'
                            step='1'
                        />
                    </div>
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
                        {isLoading ? 'Updating...' : 'Update Camp'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default EditCampModal;
