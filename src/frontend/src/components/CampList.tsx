import { type Camp } from "../types/types";
import styles from "../assets/styles/CampListItem.module.css";
import { formatLocalDate } from "../utils/date";


interface CampListItemProps {
    camp: Camp;
    onClick: () => void;
}

const CampList = ({ camp, onClick }: CampListItemProps) => {
    const start = formatLocalDate((camp as any).dateStart ?? null);
    const end = formatLocalDate((camp as any).dateEnd ?? null);
    const formattedDate = `${start} - ${end}`;
    
    // Determine which status to display
    const hasLocalStatus = camp.localStatus && camp.districtCode;
    const displayStatus = hasLocalStatus ? camp.localStatus : (camp.globalStatus || (camp as any).status);
    
    return (
        <div className={styles.item}>
            <div className={styles.info}>
                <div className={styles.title}>
                    {camp.name}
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
                    <p className={styles.country}> Country: {camp.country}</p>
                    <p className={styles.age}>Age: {camp.ageMin}-{camp.ageMax}</p>
                </div>
                <div className={styles.majorInfo}>
                    <p className={styles.price}>
                        <span className={styles.type}>Price:</span> {camp.price ?? 'N/A'}
                    </p>
                    <p className={styles.date}>
                        <span className={styles.type}>Date:</span> {formattedDate}
                    </p>
                    {}
                    <p className={`${styles.status} ${styles[(displayStatus ?? 'unknown').toString().toLowerCase()] || ''}`}>
                        <span className={styles.type}>{hasLocalStatus ? 'Local Status:' : 'Status:'}</span> {displayStatus ?? 'N/A'}
                    </p>
                    {hasLocalStatus && camp.globalStatus !== camp.localStatus && (
                        <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                            Global: {camp.globalStatus}
                        </p>
                    )}
                </div>
            </div>
            {}
            <button className={styles.button} onClick={onClick}>
                More
            </button>
        </div>
    );
};

export default CampList;
