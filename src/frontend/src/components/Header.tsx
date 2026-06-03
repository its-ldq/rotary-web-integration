import { useState, useRef, useEffect } from "react";
import { useAuth } from "../hooks/auth";
import { useNavigate } from "react-router-dom";
import styles from "../assets/styles/Header.module.css";
import logo from "../assets/images/rotary-logo.svg";
import EditProfileModal from "./EditProfileModal";
import ChangePasswordModal from "./ChangePasswordModal";

const Header = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // New: dropdown + modal states
    const [menuOpen, setMenuOpen] = useState(false);
    const [showEditProfile, setShowEditProfile] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const onDocClick = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('click', onDocClick);
        return () => document.removeEventListener('click', onDocClick);
    }, []);

    const handleLogout = () => {
        logout();
        // Append timestamp to force a fresh navigation/mount of the LoginPage component
        navigate('/login?logout=' + Date.now(), { replace: true });
    };

    return (
        <header className={styles.header}>
            <div className={styles.container}>
                <div 
                    className={styles.logo}
                    onClick={() => navigate('/public-camps')}
                    style={{ cursor: 'pointer' }}
                >
                    <img src={logo} alt="Rotary Club" className={styles.image} />
                    <p className={styles.text}>
                        Rotary <span>Youth Exchange</span>
                    </p>
                </div>

                <div className={styles.userContainer} ref={menuRef}>
                    <button
                        className={styles.menuButton}
                        onClick={() => setMenuOpen(open => !open)}
                        aria-expanded={menuOpen}
                    >
                        {user?.profilePictureUrl && (
                            <img 
                                src={user.profilePictureUrl} 
                                alt="Profile" 
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    marginRight: '8px'
                                }}
                            />
                        )}
                        <span className={styles.welcomeText}>Welcome, {user?.name || user?.email || 'User'}</span>
                        <span className={styles.caret}>v</span>
                    </button>

                    {menuOpen && (
                        <ul className={styles.menuList} role="menu">
                            <li className={styles.menuItem} role="menuitem" onClick={() => { setShowEditProfile(true); setMenuOpen(false); }}>
                                Edit profile
                            </li>
                            <li className={styles.menuItem} role="menuitem" onClick={() => { setShowChangePassword(true); setMenuOpen(false); }}>
                                Change password
                            </li>
                            <li className={styles.menuItem} role="menuitem" onClick={handleLogout}>
                                Logout
                            </li>
                        </ul>
                    )}
                </div>
            </div>

            {showEditProfile && (
                <EditProfileModal onClose={() => setShowEditProfile(false)} />
            )}

            {showChangePassword && (
                <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
            )}
        </header>
    );
};

export default Header;
