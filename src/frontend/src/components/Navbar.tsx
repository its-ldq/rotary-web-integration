import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/auth";
import styles from "../assets/styles/Navbar.module.css";

const Navbar = () => {
    const getNavLinkClass = ({ isActive }: { isActive: boolean }) => {
        return isActive ? `${styles.navLink} ${styles.active}` : styles.navLink;
    };

    const { user } = useAuth();
    const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');
    const isOrganizer = user?.roles?.includes('ROLE_ORGANIZER') || user?.roles?.includes('ORGANIZER');
    const canViewArchive = isOrganizer || isAdmin;

    return (
        <nav className={styles.nav}>
            <div className={styles.container}>
                <NavLink to="/camps" className={getNavLinkClass}>
                    Camps
                </NavLink>
                {canViewArchive && (
                    <NavLink to="/archive" className={getNavLinkClass}>
                        Archive
                    </NavLink>
                )}
                <NavLink to="/coordinators" className={getNavLinkClass}>
                    Coordinators
                </NavLink>
                {isAdmin && (
                    <NavLink to="/admin" className={getNavLinkClass}>
                        Admin
                    </NavLink>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
