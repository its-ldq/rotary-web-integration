import { Outlet } from "react-router-dom";
import Header from "./Header";
import Navbar from "./Navbar";
import styles from "../assets/styles/MainLayout.module.css";
import { useAuth } from "../hooks/auth";
import ChangePasswordModal from "./ChangePasswordModal";

const MainLayout = () => {
    const { user } = useAuth();
    const mustChangePassword = user?.mustChangePassword;

    return (
        <div className={styles.layout}>
            <Header />
            {!mustChangePassword && <Navbar />}
            <main className={styles.content}>
                {!mustChangePassword && <Outlet />}
            </main>
            {mustChangePassword && (
                <ChangePasswordModal onClose={() => {}} force />
            )}
        </div>
    );
};

export default MainLayout;
