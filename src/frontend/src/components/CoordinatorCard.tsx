
import { type Coordinator } from "../types/coordinator";
import styles from "../assets/styles/CoordinatorCard.module.css";

interface CoordinatorCardProps {
    coordinator: Coordinator;
    onClick: () => void;
}

const CoordinatorCard = ({ coordinator, onClick}: CoordinatorCardProps) => {
    const fullName = `${coordinator.firstName ?? ''} ${coordinator.lastName ?? ''}`.trim();
    const firstInitial = coordinator.firstName?.substring(0, 1) ?? '';
    const lastInitial = coordinator.lastName?.substring(0, 1) ?? '';
    const initials = (firstInitial + lastInitial) || 'N/A';
    const safePhone = coordinator.phone ?? 'N/A';
    
    // Handle district - could be string, object, or missing
    let safeDistrict = 'No district';
    if (coordinator.district) {
        if (typeof coordinator.district === 'string') {
            safeDistrict = coordinator.district;
        } else if (typeof coordinator.district === 'object' && (coordinator.district as any).code) {
            safeDistrict = (coordinator.district as any).code;
        }
    }
    
    const safeEmail = coordinator.email ?? 'N/A';

    const placeholderImg = `https://placehold.co/100x100/aaabab/ffffff?text=${initials}`;

    return (
        <div className={styles.card} onClick={onClick}>
            <div className={styles.imageWrapper}>
                <img
                    src={coordinator.profilePictureUrl || placeholderImg} 
                    alt={fullName || 'Coordinator'}
                    className={styles.image}
                />
            </div>
            <div className={styles.wrapper}>
                <div className={styles.mainInfo}>
                    <h3 className={styles.name}>{fullName}</h3>
                    <p className={styles.district}>
                        {safeDistrict}
                    </p>
                </div>
                <div className={styles.contactDetails}>
                    <div className={styles.infoWrapper}>
                        <span className={styles.infoTitle}>Tel: </span>
                        <span className={styles.phone}>
                            {safePhone}
                        </span>
                    </div>
                    <div className={styles.infoWrapper}>
                        <span className={styles.infoTitle}>Email: </span>
                        <span className={styles.email}>
                            {safeEmail}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CoordinatorCard;
