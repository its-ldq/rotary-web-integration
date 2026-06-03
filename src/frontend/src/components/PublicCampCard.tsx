import { useState } from "react";
import { type Camp } from "../types/types";
import styles from "../assets/styles/PublicCampCard.module.css";
import ImageGalleryModal from "./ImageGalleryModal";
import { formatLocalDate } from "../utils/date";

const PublicCampCard = ({ camp }: { camp: Camp }) => {
  const [isImageExpanded, setIsImageExpanded] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  
  const start = formatLocalDate((camp as any).dateStart ?? null);
  const end = formatLocalDate((camp as any).dateEnd ?? null);
  const country = (camp as any).countryName ?? (camp as any).country ?? "N/A";
  const ageMin = (camp as any).ageMin ?? "N/A";
  const ageMax = (camp as any).ageMax ?? "N/A";
  const galleryImages = (
    camp.imageUrls && camp.imageUrls.length > 0
      ? camp.imageUrls
      : camp.imageUrl
      ? [camp.imageUrl]
      : []
  ).filter((url): url is string => typeof url === 'string' && url.trim() !== '');
  const hasGallery = galleryImages.length > 1;
  const primaryImage = galleryImages[0];

  // Determine which status to display
  const hasLocalStatus = camp.localStatus && camp.districtCode;
  const displayStatus = hasLocalStatus ? camp.localStatus : camp.globalStatus;
  const statusLabel = displayStatus === 'MALE_ONLY' ? 'MALE ONLY' : 
                      displayStatus === 'FEMALE_ONLY' ? 'FEMALE ONLY' : 
                      displayStatus || 'OPEN';
  
  // Status colors based on status type
  const getStatusColor = (status: string | undefined) => {
    switch(status) {
      case 'OPEN':
        return { bg: '#dcfce7', color: '#166534', border: '#22c55e' }; // Green
      case 'MALE_ONLY':
        return { bg: '#dbeafe', color: '#1e40af', border: '#3b82f6' }; // Blue
      case 'FEMALE_ONLY':
        return { bg: '#fce7f3', color: '#9f1239', border: '#ec4899' }; // Pink
      case 'CLOSED':
        return { bg: '#fee2e2', color: '#991b1b', border: '#ef4444' }; // Red
      case 'CANCELLED':
        return { bg: '#f3f4f6', color: '#374151', border: '#6b7280' }; // Gray
      case 'ARCHIVED':
        return { bg: '#fef3c7', color: '#92400e', border: '#f59e0b' }; // Amber
      default:
        return { bg: '#dcfce7', color: '#166534', border: '#22c55e' }; // Green default
    }
  };
  
  const statusColors = getStatusColor(displayStatus);

  return (
    <div className={styles.card}>
      {primaryImage && (
        <>
          <div style={{ position: 'relative' }}>
            <img 
              src={primaryImage} 
              alt={camp.name}
              style={{ 
                width: 'calc(100% + 2rem)',
                maxHeight: isImageExpanded ? 'none' : '320px', 
                objectFit: isImageExpanded ? 'contain' : 'cover',
                aspectRatio: isImageExpanded ? undefined : '4 / 1',
                borderRadius: '1rem 1rem 0 0',
                display: 'block',
                marginLeft: '-1rem',
                marginRight: '-1rem',
                marginTop: '-1rem',
                marginBottom: '1rem',
                backgroundColor: '#f3f4f6',
                cursor: 'pointer',
                transition: 'max-height 0.3s ease'
              }}
              onClick={() => setIsImageExpanded(!isImageExpanded)}
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsImageExpanded(!isImageExpanded);
              }}
              style={{
                position: 'absolute',
                top: '0.5rem',
                right: '0.5rem',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                border: '1px solid #e5e7eb',
                borderRadius: '0.375rem',
                padding: '0.375rem 0.5rem',
                cursor: 'pointer',
                fontSize: '1.25rem',
                lineHeight: '1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 1)';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
              aria-label={isImageExpanded ? 'Collapse image' : 'Expand image'}
            >
              {isImageExpanded ? '^' : 'v'}
            </button>
          </div>
        </>
      )}
      <div className={styles.headerRow}>
        <h3 className={styles.name}>{camp.name}</h3>
        <div className={styles.statusContainer}>
          {hasLocalStatus && (
            <span className={styles.statusBadge} style={{ 
              backgroundColor: '#e0f2fe', 
              color: '#0369a1',
              fontSize: '0.75rem',
              padding: '0.25rem 0.5rem',
              borderRadius: '0.375rem',
              fontWeight: '600',
              marginRight: '0.5rem'
            }}>
              District: {camp.districtCode}
            </span>
          )}
          <span className={styles.status} style={{
            backgroundColor: statusColors.bg,
            color: statusColors.color,
            border: `2px solid ${statusColors.border}`,
            padding: '0.5rem 1rem',
            borderRadius: '0.5rem',
            fontWeight: '600',
            fontSize: '0.875rem'
          }}>
            {statusLabel}
          </span>
        </div>
      </div>
      <div className={styles.details}>
        <p className={styles.detail}><span className={styles.label}>Country:</span> {country}</p>
        <p className={styles.detail}><span className={styles.label}>Age:</span> {ageMin}-{ageMax}</p>
        <p className={styles.detail}><span className={styles.label}>Price:</span> {camp.price ?? 'N/A'}</p>
        <p className={styles.detail}><span className={styles.label}>Date:</span> {start} - {end}</p>
      </div>
      {camp.description && (
        <p className={styles.description}>{camp.description}</p>
      )}
      {(camp.flyerPdfUrl || camp.programPdfUrl || hasGallery) && (
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {camp.flyerPdfUrl && (
            <a 
              href={camp.flyerPdfUrl} 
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
              View Camp Flyer
            </a>
          )}
          {camp.programPdfUrl && (
            <a 
              href={camp.programPdfUrl} 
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
              View Camp Program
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
      )}
      {isGalleryOpen && (
        <ImageGalleryModal
          images={galleryImages}
          title={`${camp.name} Gallery`}
          onClose={() => setIsGalleryOpen(false)}
        />
      )}
    </div>
  );
};

export default PublicCampCard;

