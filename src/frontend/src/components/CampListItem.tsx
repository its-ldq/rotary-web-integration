import { type Camp } from "../types/types";
import styles from "../assets/styles/CampListItem.module.css";
import { formatLocalDate } from "../utils/date";

interface CampListItemProps {
    camp: Camp;
    onClick: () => void;
    showOrganizerInfo?: boolean;
}

const CampListItem = ({ camp, onClick, showOrganizerInfo = false }: CampListItemProps) => {
    const dateStartRaw = (camp as any).dateStart;
    const dateEndRaw = (camp as any).dateEnd;
    const dateStart = formatLocalDate(dateStartRaw);
    const dateEnd = formatLocalDate(dateEndRaw);
    const formattedDate = `${dateStart} - ${dateEnd}`;

    const ageMin = (camp as any).ageMin;
    const ageMax = (camp as any).ageMax;
    const ageDisplay = (ageMin != null || ageMax != null) ? `${ageMin ?? 'N/A'}-${ageMax ?? 'N/A'}` : 'N/A';

    // Determine which status to display - prefer localStatus for district-specific views
    const hasLocalStatus = camp.localStatus && camp.districtCode;
    const statusValue = hasLocalStatus 
        ? camp.localStatus 
        : ((camp as any).globalStatus ?? (camp as any).status ?? 'N/A');
    const statusClass = String(statusValue).toLowerCase();

    const countryDisplay = (camp as any).countryName ?? (camp as any).country ?? 'N/A';
    const price = (camp as any).price ?? 'N/A';
    const organizerName = camp.coordinatorName ?? 'N/A';
    const organizerEmail = camp.coordinatorEmail ?? 'N/A';
    const organizerDistrict =
        camp.coordinatorDistrictName ??
        camp.coordinatorDistrictCode ??
        'N/A';

    return (
        <div className={styles.item} onClick={onClick}>
            <div className={styles.info}>
                <div className={styles.title}>
                    {camp.name ?? 'Untitled Camp'}
                    {hasLocalStatus && (
                        <span style={{ 
                            marginLeft: '0.75rem',
                            fontSize: '0.75rem',
                            backgroundColor: '#dbeafe',
                            color: '#1e40af',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '0.375rem',
                            fontWeight: '600'
                        }}>
                            District: {camp.districtCode}
                        </span>
                    )}
                </div>
                <div className={styles.secondaryInfo}>
                    <p className={styles.country}> Country: {countryDisplay}</p>
                    <p className={styles.age}>Age: {ageDisplay}</p>
                </div>
                <div className={styles.majorInfo}>
                    <p className={styles.price}>
                        <span className={styles.type}>Price:</span> {price}
                    </p>
                    <p className={styles.date}>
                        <span className={styles.type}>Date:</span> {formattedDate}
                    </p>
                    <p className={`${styles.status} ${styles[statusClass] || ''}`}>
                        <span className={styles.type}>{hasLocalStatus ? 'Local Status:' : 'Status:'}</span> {statusValue}
                    </p>
                    {hasLocalStatus && camp.globalStatus !== camp.localStatus && (
                        <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                            Global: {camp.globalStatus}
                        </p>
                    )}
                </div>
                {showOrganizerInfo && (
                    <div className={styles.organizerInfo}>
                        <p className={styles.organizerField}>
                            <span className={styles.type}>Organizer:</span> {organizerName}
                        </p>
                        <p className={styles.organizerField}>
                            <span className={styles.type}>Email:</span> {organizerEmail}
                        </p>
                        <p className={styles.organizerField}>
                            <span className={styles.type}>Country:</span> {countryDisplay}
                        </p>
                        <p className={styles.organizerField}>
                            <span className={styles.type}>District:</span> {organizerDistrict}
                        </p>
                    </div>
                )}
            </div>
            <button className={styles.button} onClick={e => { e.stopPropagation(); onClick(); }}>
                More
            </button>
        </div>
    );
};

export default CampListItem;
