import React, { useState, useEffect } from "react";
import { type Camp, type CampCreateDto } from "../types/types";
import { useAuth } from "../hooks/auth";
import Modal from "./Modal";
import styles from "../assets/styles/AddCampModal.module.css";

interface AddCampModalProps {
    onClose: () => void;
    onCampAdded: (newCamp: Camp) => void;
}

interface Country {
    id: number;
    name: string;
}

const initialState = {
    name: '',
    description: '',
    countryId: 1,  
    dateStart: '',
    dateEnd: '',
    ageMin: '' as string | number,
    ageMax: '' as string | number,
    price: '',
    status: 'OPEN',
    imageUrl: '',
    flyerPdfUrl: '',
    programPdfUrl: '',
};

const AddCampModal = ({ onClose, onCampAdded }: AddCampModalProps) => {
    const { token, user } = useAuth();

    const [formData, setFormData] = useState(initialState);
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
    const [imagePreview, setImagePreview] = useState<string>('');
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [isUploadingFlyer, setIsUploadingFlyer] = useState(false);
    const [isUploadingProgram, setIsUploadingProgram] = useState(false);
    const [isUploadingGallery, setIsUploadingGallery] = useState(false);

    useEffect(() => {
        const fetchCountries = async () => {
            try {
                const response = await fetch('/api/countries', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    const data = await response.json();
                    setCountries(data);
                } else {
                    console.warn("Failed to fetch countries");
                }
            } catch (err) {
                console.error("Error fetching countries:", err);
            } finally {
                setIsLoadingCountries(false);
            }
        };

        fetchCountries();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (type === 'number') {
            // Allow empty string or valid positive numbers
            if (value === '' || (parseInt(value, 10) >= 0)) {
                setFormData(prev => ({
                    ...prev,
                    [name]: value,
                }));
            }
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value,
            }));
        }
    };
    
    // Image upload handlers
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
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload only JPG, PNG, or WebP images');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5MB');
            return;
        }
        const isValidSize = await validateImageDimensions(file);
        if (!isValidSize) {
            setSelectedImage(null);
            setImagePreview('');
            setError('Main image must be exactly 1280x320 pixels.');
            return;
        }
        setSelectedImage(file);
        setError('');
        
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            void handleImageSelect(file);
        }
    };

    const handleImageDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
            void handleImageSelect(file);
        }
    };

    const handleImageDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    // Flyer upload handlers
    const handleFlyerSelect = (file: File) => {
        const validTypes = ['application/pdf'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload only PDF files for flyers');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setError('PDF size must be less than 10MB');
            return;
        }
        setSelectedFlyer(file);
        setError('');
    };

    const handleFlyerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFlyerSelect(file);
        }
    };

    const handleFlyerDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFlyerSelect(file);
        }
    };

    const handleFlyerDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    // Gallery upload handlers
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

    const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            setGalleryPreviews([]);
            handleGallerySelect(files);
        }
    };

    const handleGalleryDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            setGalleryPreviews([]);
            handleGallerySelect(files);
        }
    };

    const handleGalleryDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    // Program upload handlers
    const handleProgramSelect = (file: File) => {
        const validTypes = ['application/pdf'];
        if (!validTypes.includes(file.type)) {
            setError('Please upload only PDF files for programs');
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setError('PDF size must be less than 10MB');
            return;
        }
        setSelectedProgram(file);
        setError('');
    };

    const handleProgramChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleProgramSelect(file);
        }
    };

    const handleProgramDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
            handleProgramSelect(file);
        }
    };

    const handleProgramDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    // Upload functions
    const uploadImageFile = async (file: File): Promise<string | null> => {
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/files/images', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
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
        }
    };

    const uploadImage = async (): Promise<string | null> => {
        if (!selectedImage) return null;
        setIsUploadingImage(true);
        try {
            return await uploadImageFile(selectedImage);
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
                    'Authorization': `Bearer ${token}`,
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
                    'Authorization': `Bearer ${token}`,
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
                const url = await uploadImageFile(file);
                if (!url) {
                    throw new Error('Failed to upload gallery image');
                }
                uploaded.push(url);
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
    
    const validateFormData = (data: typeof initialState): string | null => {
        // Name validation
        if (!data.name.trim()) {
            return "Camp name is required.";
        }
        if (data.name.trim().length < 3) {
            return "Camp name must be at least 3 characters.";
        }
        if (data.name.trim().length > 100) {
            return "Camp name must not exceed 100 characters.";
        }
        
        // Description validation
        if (!data.description.trim()) {
            return "Camp description is required.";
        }
        if (data.description.trim().length > 5000) {
            return "Description must not exceed 5000 characters.";
        }
        
        // Country validation
        if (!data.countryId) {
            return "Country is required.";
        }
        
        // Date validation
        if (!data.dateStart) {
            return "Start date is required.";
        }
        if (!data.dateEnd) {
            return "End date is required.";
        }
        if (data.dateStart && data.dateEnd && new Date(data.dateStart) >= new Date(data.dateEnd)) {
            return "Start date must be before end date.";
        }
        
        // Age validation
        const ageMin = parseInt(data.ageMin as string, 10) || 0;
        const ageMax = parseInt(data.ageMax as string, 10) || 0;
        
        if (ageMin < 1) {
            return "Minimum age must be at least 1.";
        }
        if (ageMax < 1) {
            return "Maximum age must be at least 1.";
        }
        if (ageMin >= ageMax) {
            return "Minimum age must be less than maximum age.";
        }
        
        // Price validation
        if (data.price && data.price.length > 20) {
            return "Price must not exceed 20 characters.";
        }
        
        return null; 
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!token || !user) {
            setError("You must be logged in to create a camp.");
            setIsLoading(false);
            return;
        }

        const coordinatorId = user.id; 
        if (!coordinatorId) {
            setError("User ID is missing. Cannot submit camp.");
            setIsLoading(false);
            return;
        }
        
        const validationError = validateFormData(formData);
        if (validationError) {
            setError(validationError);
            setIsLoading(false);
            return;
        }
        
        try {
            // Upload files first
            let imageUrl = formData.imageUrl;
            let flyerPdfUrl = formData.flyerPdfUrl;
            let programPdfUrl = formData.programPdfUrl;
            let imageUrls: string[] = [];
            
            if (selectedImage) {
                const uploadedImageUrl = await uploadImage();
                if (uploadedImageUrl) {
                    imageUrl = uploadedImageUrl;
                } else {
                    throw new Error('Failed to upload camp image');
                }
            }
            
            if (selectedFlyer) {
                const uploadedFlyerUrl = await uploadFlyer();
                if (uploadedFlyerUrl) {
                    flyerPdfUrl = uploadedFlyerUrl;
                } else {
                    throw new Error('Failed to upload camp flyer');
                }
            }

            if (selectedProgram) {
                const uploadedProgramUrl = await uploadProgram();
                if (uploadedProgramUrl) {
                    programPdfUrl = uploadedProgramUrl;
                } else {
                    throw new Error('Failed to upload camp program');
                }
            }

            const uploadedGalleryUrls = await uploadGalleryImages();
            if (imageUrl) {
                imageUrls.push(imageUrl);
            }
            if (uploadedGalleryUrls.length > 0) {
                imageUrls = [...imageUrls, ...uploadedGalleryUrls];
            }
            imageUrls = Array.from(new Set(imageUrls));
        
            const dataToSend: CampCreateDto = {
                name: formData.name,
                description: formData.description,
                dateStart: formData.dateStart || null,
                dateEnd: formData.dateEnd || null,
                ageMin: parseInt(formData.ageMin as string, 10) || 0,
                ageMax: parseInt(formData.ageMax as string, 10) || 0,
                price: formData.price.trim() ? formData.price.trim() : null,
                coordinatorId: coordinatorId,
                countryId: formData.countryId,
                imageUrl,
                imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
                flyerPdfUrl,
                programPdfUrl,
                status: formData.status as 'OPEN' | 'CLOSED' | 'MALE_ONLY' | 'FEMALE_ONLY' | 'CANCELLED' | 'ARCHIVED',
            };

            const response = await fetch('/api/camps', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(dataToSend),
            });

            if (!response.ok) {
                let errorMessage = 'Failed to create camp. Please check your inputs.';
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
                } catch {
                }
                throw new Error(errorMessage);
            }

            const newCamp: Camp = await response.json();
            
            onCampAdded(newCamp);
            onClose();
            setFormData(initialState);

        } catch (err: any) {
            console.error("Failed to create camp:", err);
            setError(err.message || "An unknown error occurred during camp creation."); 
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Modal title="Create New Camp" onClose={onClose}>
            <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.formGroup}>
                    <label htmlFor="name" className={styles.label}>Camp Name</label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        className={styles.input}
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className={styles.formGroup}>
                    <label htmlFor="description" className={styles.label}>Description</label>
                    <textarea
                        name="description"
                        id="description"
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
                    <div
                        onDrop={handleImageDrop}
                        onDragOver={handleImageDragOver}
                        onClick={() => document.getElementById('campImageInput')?.click()}
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '8px',
                            padding: '2rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                            transition: 'all 0.2s'
                        }}
                    >
                        {imagePreview ? (
                            <div>
                                <img src={imagePreview} alt="Preview" style={{ maxWidth: '200px', maxHeight: '200px', borderRadius: '8px' }} />
                                <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#4a5568' }}>
                                    {selectedImage?.name}
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#4a5568', marginBottom: '0.5rem' }}>
                                    Drag & drop an image or click to browse
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    JPG, PNG, WebP (max 5MB)
                                </p>
                            </div>
                        )}
                        <input
                            id="campImageInput"
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            onChange={handleImageChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {isUploadingImage && <p style={{ color: '#4299e1', fontSize: '0.875rem', marginTop: '0.5rem' }}>Uploading image...</p>}
                </div>

                {/* Gallery Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Gallery Images (Optional)</label>
                    <div
                        onDrop={handleGalleryDrop}
                        onDragOver={handleGalleryDragOver}
                        onClick={() => document.getElementById('campGalleryInput')?.click()}
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                            transition: 'all 0.2s'
                        }}
                    >
                        {selectedGalleryImages.length > 0 ? (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#2d3748' }}>
                                    {selectedGalleryImages.length} image(s) selected
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    JPG, PNG, WebP (max 5MB each)
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#4a5568', marginBottom: '0.5rem' }}>
                                    Drag & drop multiple images or click to browse
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    JPG, PNG, WebP (max 5MB each)
                                </p>
                            </div>
                        )}
                        <input
                            id="campGalleryInput"
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            multiple
                            onChange={handleGalleryChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {galleryPreviews.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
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
                    {isUploadingGallery && <p style={{ color: '#4299e1', fontSize: '0.875rem', marginTop: '0.5rem' }}>Uploading gallery...</p>}
                </div>

                {/* Flyer Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Camp Flyer PDF (Optional)</label>
                    <div
                        onDrop={handleFlyerDrop}
                        onDragOver={handleFlyerDragOver}
                        onClick={() => document.getElementById('campFlyerInput')?.click()}
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                            transition: 'all 0.2s'
                        }}
                    >
                        {selectedFlyer ? (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#2d3748' }}>
                                    PDF: {selectedFlyer.name}
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    {(selectedFlyer.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#4a5568', marginBottom: '0.5rem' }}>
                                    Drag & drop a PDF or click to browse
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    PDF only (max 10MB)
                                </p>
                            </div>
                        )}
                        <input
                            id="campFlyerInput"
                            type="file"
                            accept="application/pdf"
                            onChange={handleFlyerChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {isUploadingFlyer && <p style={{ color: '#4299e1', fontSize: '0.875rem', marginTop: '0.5rem' }}>Uploading flyer...</p>}
                </div>

                {/* Program Upload */}
                <div className={styles.formGroup}>
                    <label className={styles.label}>Camp Program PDF (Optional)</label>
                    <div
                        onDrop={handleProgramDrop}
                        onDragOver={handleProgramDragOver}
                        onClick={() => document.getElementById('campProgramInput')?.click()}
                        style={{
                            border: '2px dashed #cbd5e0',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            backgroundColor: '#f7fafc',
                            transition: 'all 0.2s'
                        }}
                    >
                        {selectedProgram ? (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#2d3748' }}>
                                    PDF: {selectedProgram.name}
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    {(selectedProgram.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                            </div>
                        ) : (
                            <div>
                                <p style={{ fontSize: '1rem', color: '#4a5568', marginBottom: '0.5rem' }}>
                                    Drag & drop a PDF or click to browse
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#718096' }}>
                                    PDF only (max 10MB)
                                </p>
                            </div>
                        )}
                        <input
                            id="campProgramInput"
                            type="file"
                            accept="application/pdf"
                            onChange={handleProgramChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                    {isUploadingProgram && <p style={{ color: '#4299e1', fontSize: '0.875rem', marginTop: '0.5rem' }}>Uploading program...</p>}
                </div>

                <div className={styles.formGroup}>
                    <label htmlFor="countryId" className={styles.label}>Country</label>
                    <select
                        id="countryId"
                        name="countryId"
                        className={styles.input}
                        value={formData.countryId}
                        onChange={handleChange}
                        disabled={isLoadingCountries}
                        required
                    >
                        {isLoadingCountries ? (
                            <option value="">Loading countries...</option>
                        ) : countries.length > 0 ? (
                            countries.map(country => (
                                <option key={country.id} value={country.id}>
                                    {country.name}
                                </option>
                            ))
                        ) : (
                            <option value="">No countries available</option>
                        )}
                    </select>
                </div>

                <div className={styles.grid}>
                    <div className={styles.formGroup}>
                        <label htmlFor="dateStart" className={styles.label}>Start Date</label>
                        <input
                            type="date"
                            id="dateStart"
                            name="dateStart"
                            className={styles.input}
                            value={formData.dateStart}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="dateEnd" className={styles.label}>End Date</label>
                        <input
                            type="date"
                            id="dateEnd"
                            name="dateEnd"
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
                        <label htmlFor="price" className={styles.label}>Price</label>
                        <input
                            type="text"
                            id="price"
                            name="price"
                            className={styles.input}
                            value={formData.price}
                            onChange={handleChange}
                            maxLength={20}
                            placeholder="e.g., 100 USD"
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="status" className={styles.label}>Status</label>
                        <select
                            id="status"
                            name="status"
                            className={styles.input}
                            value={formData.status}
                            onChange={handleChange}
                        >
                            <option value="OPEN">Open</option>
                            <option value="CLOSED">Closed</option>
                            <option value="MALE_ONLY">Male Only</option>
                            <option value="FEMALE_ONLY">Female Only</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>
                    </div>
                </div>
                <div className={styles.gridSmall}>
                    <div className={styles.formGroup}>
                        <label htmlFor="ageMin" className={styles.label}>Min Age</label>
                        <input
                            type="number"
                            id="ageMin"
                            name="ageMin"
                            className={styles.input}
                            value={formData.ageMin}
                            onChange={handleChange}
                            min="0"
                            step="1"
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="ageMax" className={styles.label}>Max Age</label>
                        <input
                            type="number"
                            id="ageMax"
                            name="ageMax"
                            className={styles.input}
                            value={formData.ageMax}
                            onChange={handleChange}
                            min="0"
                            step="1"
                        />
                    </div>
                </div>

                {error && <p className={styles.error}>{error}</p>}

                <div className={styles.buttonGroup}>
                    <button type="button" className={styles.buttonSecondary} onClick={onClose} disabled={isLoading}>
                        Cancel
                    </button>
                    <button type="submit" className={styles.buttonPrimary} disabled={isLoading}>
                        {isLoading ? 'Creating...' : 'Create Camp'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AddCampModal;
