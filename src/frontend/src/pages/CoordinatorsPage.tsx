import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { type Coordinator } from "../types/coordinator";
import { useAuth } from "../hooks/auth";
import styles from "../assets/styles/CoordintorPage.module.css";

import CoordinatorCard from "../components/CoordinatorCard";
import CoordinatorDetailsModal from "../components/CoordinatorDetailsModal";


const CoordinatorsPage = () => {
    const { token } = useAuth();
    const [searchParams] = useSearchParams();

    const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCoordinator, setSelectedCoordinator] = useState<Coordinator | null>(null);

    

    const fetchCoordinators = async () => {
        if (!token) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch('/api/coordinators', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                if (response.status === 403) {
                    throw new Error("Access Denied (403): You must be an ADMIN or COORDINATOR to view this page.");
                }
                throw new Error(`Failed to fetch coordinators: ${response.statusText}`);
            }

            const data = await response.json();
            const coordinatorData: Coordinator[] = data.content || data;
            setCoordinators(coordinatorData);
            const idParam = searchParams.get('id');
            if (idParam) {
                const coordinator = coordinatorData.find(c => c.id === parseInt(idParam, 10));
                if (coordinator) {
                    setSelectedCoordinator(coordinator);
                }
            }

        } catch (err: any) { 
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchCoordinators(); }, [token, searchParams]);

    const filteredCoordinators = useMemo(() => {
        if (!Array.isArray(coordinators)) return []; 
        
        return coordinators.filter(coordinator =>
            (`${coordinator.firstName ?? ''} ${coordinator.lastName ?? ''}`).toLowerCase().includes(searchQuery.toLowerCase()) ||
            (coordinator.district ?? '').toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [coordinators, searchQuery]);

    const renderContent = () => {
        if (isLoading) {
            return <p>Loading coordinators...</p>;
        }
        if (error) {
            return <p className={styles.error}>Error: {error}</p>;
        }
        if (filteredCoordinators.length === 0) {
            return <p>No coordinators found.</p>;
        }
        
        return (
            <div className={styles.coordinatorListWrapper}>
                {filteredCoordinators.map((coordinator) => (
                    <CoordinatorCard
                        key={coordinator.id}
                        coordinator={coordinator}
                        onClick={() => setSelectedCoordinator(coordinator)}
                    />
                ))}
            </div>
        );
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Coordinators</h1>
            <div className={styles.searchWrapper}>
                <input
                    type="text"
                    placeholder="Search by name or district"
                    className={styles.searchInput}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
            </div>
            <section className={styles.section}>
                {renderContent()}
            </section>
            {selectedCoordinator && (
                <CoordinatorDetailsModal
                    coordinator={selectedCoordinator}
                    onClose={() => setSelectedCoordinator(null)}
                />
            )}
        </div>
    );
};

export default CoordinatorsPage;
