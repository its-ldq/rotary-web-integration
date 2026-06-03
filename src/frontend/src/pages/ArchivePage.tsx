import { useState, useEffect, useMemo } from "react";
import { type Camp } from "../types/types";
import { useAuth } from "../hooks/auth";
import styles from "../assets/styles/ArchivePage.module.css";

import CampDetailsModal from "../components/CampDetailsModal";
import { formatLocalDate, getLocalYear } from "../utils/date";


const ArchivePage = () => {
    const { token, user } = useAuth();
    const isAdmin = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ADMIN');
    const isOrganizer = user?.roles?.includes('ROLE_ORGANIZER') || user?.roles?.includes('ORGANIZER');
    const canViewArchive = isAdmin || isOrganizer;

    const [pastCamps, setPastCamps] = useState<Camp[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [pageSize, setPageSize] = useState(25);
    const [sortBy, setSortBy] = useState<'name' | 'country' | 'price' | 'dateStart' | 'ageMin'>('dateStart');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [selectedYear, setSelectedYear] = useState<string | null>(null);

    const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);

    useEffect(() => {
        const fetchPastCamps = async () => {
            if (!token || !canViewArchive) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);

            try {
                const response = await fetch('/api/camps/archive', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch past camps: ${response.statusText}`);
                }

                const data = await response.json();
                const pastCampsData: Camp[] = data.content || data;
                setPastCamps(pastCampsData);

            } catch (err: any) { 
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPastCamps();
    }, [token, canViewArchive]);

    const filteredCamps = useMemo(() => {
        if (!Array.isArray(pastCamps)) return []; 

        return pastCamps.filter(camp =>
            (camp.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            ((camp.countryName ?? camp.country) ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (camp.description ?? '').toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [pastCamps, searchQuery]);

    const campsByYear = useMemo(() => {
        const grouped: { [year: string]: Camp[] } = {};
        filteredCamps.forEach((camp) => {
            const year = getLocalYear(camp.dateStart);
            if (!grouped[year]) grouped[year] = [];
            grouped[year].push(camp);
        });

        // Sort camps within each year
        Object.keys(grouped).forEach((year) => {
            grouped[year].sort((a, b) => {
                let aVal: any = a[sortBy];
                let bVal: any = b[sortBy];
                if (sortBy === 'name') {
                    aVal = (a.name ?? '').toLowerCase();
                    bVal = (b.name ?? '').toLowerCase();
                } else if (sortBy === 'country') {
                    aVal = (a.countryName ?? a.country ?? '').toLowerCase();
                    bVal = (b.countryName ?? b.country ?? '').toLowerCase();
                } else if (sortBy === 'ageMin') {
                    aVal = (a as any).ageMin ?? 0;
                    bVal = (b as any).ageMin ?? 0;
                } else if (sortBy === 'price') {
                    aVal = (a.price ?? '').toString().toLowerCase();
                    bVal = (b.price ?? '').toString().toLowerCase();
                }
                if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
                if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        });

        const years = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

        // Auto-select first year if none selected
        if (years.length > 0 && !selectedYear) {
            setSelectedYear(years[0]);
        }

        return years.map((year) => ({ year, camps: grouped[year] }));
    }, [filteredCamps, sortBy, sortOrder, selectedYear]);

    const displayedCamps = useMemo(() => {
        if (!selectedYear) return [];
        const yearGroup = campsByYear.find(g => g.year === selectedYear);
        return yearGroup ? yearGroup.camps.slice(0, pageSize) : [];
    }, [campsByYear, selectedYear, pageSize]);

    const handleSort = (field: 'name' | 'country' | 'price' | 'dateStart' | 'ageMin') => {
        if (sortBy === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(field);
            setSortOrder('asc');
        }
    };

    if (!canViewArchive) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Archived Camps</h1>
                <div className={styles.info}>Access denied.</div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.topBar}>
                <h1 className={styles.title}>Archived Camps</h1>
                <div className={styles.topControls}>
                    <input
                        type="text"
                        placeholder="Search..."
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                    <label className={styles.showLabel}>
                        Show
                        <select className={styles.pageSize} value={pageSize} onChange={e => setPageSize(parseInt(e.target.value, 10))}>
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        items
                    </label>
                </div>
            </div>

            <section className={styles.tableSection}>
                {isLoading && <div className={styles.info}>Loading archived camps...</div>}
                {error && <div className={styles.error}>{error}</div>}
                {!isLoading && !error && filteredCamps.length === 0 && (
                    <div className={styles.info}>No archived camps found.</div>
                )}

                {!isLoading && !error && campsByYear.length > 0 && (
                    <>
                        <div className={styles.yearSelector}>
                            <label className={styles.yearLabel}>Select Year:</label>
                            <select 
                                className={styles.yearDropdown}
                                value={selectedYear || ""}
                                onChange={(e) => setSelectedYear(e.target.value)}
                            >
                                {campsByYear.map(({ year }) => (
                                    <option key={year} value={year}>
                                        {year}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {displayedCamps.length > 0 && (
                            <>
                                <h2 className={styles.yearTitle}>Camps in {selectedYear}</h2>
                                <div className={styles.tableWrapper}>
                                    <table className={styles.table}>
                                    <thead className={styles.thead}>
                                        <tr>
                                            <th className={styles.thNum}>#</th>
                                            <th className={styles.thName} onClick={() => handleSort('name')}>
                                                Name <span className={styles.sortIcon}>{sortBy === 'name' && (sortOrder === 'asc' ? '^' : 'v')}</span>
                                            </th>
                                            <th className={styles.thCountry} onClick={() => handleSort('country')}>
                                                Country <span className={styles.sortIcon}>{sortBy === 'country' && (sortOrder === 'asc' ? '^' : 'v')}</span>
                                            </th>
                                            <th className={styles.thAge} onClick={() => handleSort('ageMin')}>
                                                Age <span className={styles.sortIcon}>{sortBy === 'ageMin' && (sortOrder === 'asc' ? '^' : 'v')}</span>
                                            </th>
                                            <th className={styles.thPrice} onClick={() => handleSort('price')}>
                                                Price <span className={styles.sortIcon}>{sortBy === 'price' && (sortOrder === 'asc' ? '^' : 'v')}</span>
                                            </th>
                                            <th className={styles.thDate} onClick={() => handleSort('dateStart')}>
                                                Dates <span className={styles.sortIcon}>{sortBy === 'dateStart' && (sortOrder === 'asc' ? '^' : 'v')}</span>
                                            </th>
                                            <th className={styles.thDesc}>Description</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {displayedCamps.map((camp, index) => (
                                            <tr key={camp.id} className={styles.row} onClick={() => setSelectedCamp(camp)}>
                                                <td className={styles.tdNum}>{index + 1}</td>
                                                <td className={styles.tdName}>{camp.name}</td>
                                                <td className={styles.tdCountry}>{camp.countryName ?? camp.country}</td>
                                                <td className={styles.tdAge}>{(camp as any).ageMin}-{(camp as any).ageMax}</td>
                                                <td className={styles.tdPrice}>{camp.price ?? 'N/A'}</td>
                                                <td className={styles.tdDate}>
                                                    {formatLocalDate(camp.dateStart)} - {formatLocalDate(camp.dateEnd)}
                                                </td>
                                                <td className={styles.tdDesc}>{camp.description}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            </>
                        )}
                    </>
                )}
            </section>

            {selectedCamp && (
                <CampDetailsModal
                    camp={selectedCamp}
                    onClose={() => setSelectedCamp(null)}
                    hideActions
                />
            )}
        </div>
    );
};

export default ArchivePage;
