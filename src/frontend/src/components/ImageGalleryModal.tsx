import { useMemo, useState } from 'react';
import Modal from './Modal';
import styles from '../assets/styles/ImageGalleryModal.module.css';

interface ImageGalleryModalProps {
    images: string[];
    title?: string;
    onClose: () => void;
}

const ImageGalleryModal = ({ images, title = 'Image Gallery', onClose }: ImageGalleryModalProps) => {
    const safeImages = useMemo(
        () => images.filter((url) => typeof url === 'string' && url.trim() !== ''),
        [images]
    );
    const [index, setIndex] = useState(0);
    const current = safeImages[index] ?? '';

    const goPrev = () => {
        setIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
    };

    const goNext = () => {
        setIndex((prev) => (prev + 1) % safeImages.length);
    };

    if (safeImages.length === 0) {
        return null;
    }

    return (
        <Modal title={title} onClose={onClose}>
            <div className={styles.container}>
                <div className={styles.mainImageWrap}>
                    <img src={current} alt='Gallery' className={styles.mainImage} />
                </div>
                {safeImages.length > 1 && (
                    <div className={styles.controls}>
                        <button type='button' className={styles.navButton} onClick={goPrev}>
                            {'<'}
                        </button>
                        <span className={styles.counter}>
                            {index + 1} / {safeImages.length}
                        </span>
                        <button type='button' className={styles.navButton} onClick={goNext}>
                            {'>'}
                        </button>
                    </div>
                )}
                {safeImages.length > 1 && (
                    <div className={styles.thumbRow}>
                        {safeImages.map((url, i) => (
                            <button
                                type='button'
                                key={`${url}-${i}`}
                                className={`${styles.thumbButton} ${i === index ? styles.thumbActive : ''}`}
                                onClick={() => setIndex(i)}
                            >
                                <img src={url} alt={`Thumb ${i + 1}`} className={styles.thumb} />
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default ImageGalleryModal;
