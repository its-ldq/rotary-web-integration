import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "../assets/styles/WelcomePage.module.css";
import { type Camp } from "../types/types";
import { type District } from "../types/district";
import PublicCampCard from "../components/PublicCampCard";
import logo from "../assets/images/rotary-logo.svg";
import { formatLocalDate, getLocalYear } from "../utils/date";

type TabType = "camps" | "archive";

const WelcomePage = () => {
  const navigate = useNavigate();
  const { accessCode } = useParams<{ accessCode?: string }>();
  const [activeTab, setActiveTab] = useState<TabType>("camps");
  const [query, setQuery] = useState("");
  const [camps, setCamps] = useState<Camp[]>([]);
  const [archivedCamps, setArchivedCamps] = useState<Camp[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [district, setDistrict] = useState<District | null>(null);
  
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(0);
  const [sortByYear, setSortByYear] = useState<{[year: string]: "name" | "country" | "price" | "dateStart" | "ageMin"}>({}); 
  const [sortOrderYear, setSortOrderYear] = useState<{[year: string]: "asc" | "desc"}>({});
  const [selectedYear, setSelectedYear] = useState<string | null>(null);

  // Fetch district by access code from URL
  useEffect(() => {
    if (!accessCode) {
      setDistrict(null);
      return;
    }
    
    const fetchDistrict = async () => {
      try {
        const res = await fetch(`/api/districts/by-code/${accessCode}`);
        if (!res.ok) {
          console.error('District not found for access code:', accessCode);
          setDistrict(null);
          return;
        }
        const data = await res.json();
        console.log('Fetched district by access code:', data);
        setDistrict(data);
      } catch (err: any) {
        console.error("Failed to load district:", err);
        setDistrict(null);
      }
    };
    fetchDistrict();
  }, [accessCode]);

  useEffect(() => {
    if (activeTab !== "camps") return;
    const fetchOpenCamps = async () => {
      setIsLoading(true);
      setError(null);
      try {
        let url = `/api/camps/open-public?size=1000`;
        
        // If access code is in URL, fetch camps with local status for that district
        if (accessCode) {
          url = `/api/camps?code=${encodeURIComponent(accessCode)}&size=1000`;
          console.log('Fetching camps with access code:', accessCode);
        } else {
          console.log('Fetching camps without district filter (global view)');
        }
        
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to load camps");
        const data = await res.json();
        const list = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
        console.log('Fetched camps:', list.length, 'camps');
        setCamps(list as Camp[]);
      } catch (err: any) {
        setError(err?.message || "Unable to load camps");
        setCamps([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchOpenCamps();
  }, [activeTab, accessCode]);

  useEffect(() => {
    if (activeTab !== "archive") return;
    const fetchArchivedCamps = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/camps/archive-public?size=1000`);
        if (!res.ok) throw new Error("Failed to load archived camps");
        const data = await res.json();
        const list = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
        setArchivedCamps(list as Camp[]);
      } catch (err: any) {
        setError(err?.message || "Unable to load archived camps");
        setArchivedCamps([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchArchivedCamps();
  }, [activeTab]);

  const filteredCamps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return camps.filter((c) => {
      const name = (c?.name ?? "").toString().toLowerCase();
      const country = ((c as any)?.countryName ?? (c as any)?.country ?? "").toString().toLowerCase();
      const description = (c?.description ?? "").toString().toLowerCase();
      if (!q) return true;
      return name.includes(q) || country.includes(q) || description.includes(q);
    });
  }, [camps, query]);

  const paginatedCamps = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredCamps.slice(start, start + pageSize);
  }, [filteredCamps, currentPage, pageSize]);

  const totalCampsPages = Math.ceil(filteredCamps.length / pageSize);

  const filteredArchived = useMemo(() => {
    if (!Array.isArray(archivedCamps)) return [];
    return archivedCamps
      .filter((camp) =>
        (camp.name ?? "").toLowerCase().includes(query.toLowerCase()) ||
        ((camp.countryName ?? camp.country) ?? "").toLowerCase().includes(query.toLowerCase()) ||
        (camp.description ?? "").toLowerCase().includes(query.toLowerCase())
      );
  }, [archivedCamps, query]);

  const archivedByYear = useMemo(() => {
    const grouped: { [year: string]: Camp[] } = {};
    filteredArchived.forEach((camp) => {
      const year = getLocalYear(camp.dateStart);
      if (!grouped[year]) grouped[year] = [];
      grouped[year].push(camp);
    });
    
    // Sort camps within each year group using year-specific sort settings
    Object.keys(grouped).forEach((year) => {
      const sortBy = sortByYear[year] || "dateStart";
      const sortOrder = sortOrderYear[year] || "desc";
      
      grouped[year].sort((a, b) => {
        let aVal: any = a[sortBy];
        let bVal: any = b[sortBy];
        if (sortBy === "name") {
          aVal = (a.name ?? "").toLowerCase();
          bVal = (b.name ?? "").toLowerCase();
        } else if (sortBy === "country") {
          aVal = (a.countryName ?? a.country ?? "").toLowerCase();
          bVal = (b.countryName ?? b.country ?? "").toLowerCase();
        } else if (sortBy === "ageMin") {
          aVal = (a as any).ageMin ?? 0;
          bVal = (b as any).ageMin ?? 0;
        } else if (sortBy === "price") {
          aVal = (a.price ?? "").toString().toLowerCase();
          bVal = (b.price ?? "").toString().toLowerCase();
        }
        if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
        if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
        return 0;
      });
    });
    
    const years = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    
    // Auto-select first year if none selected
    if (years.length > 0 && !selectedYear) {
      setSelectedYear(years[0]);
    }
    
    return years.map((year) => ({ year, camps: grouped[year] }));
  }, [filteredArchived, sortByYear, sortOrderYear, selectedYear]);

  // Get camps for selected year with pagination
  const selectedYearCamps = useMemo(() => {
    if (!selectedYear) return [];
    const yearGroup = archivedByYear.find(g => g.year === selectedYear);
    return yearGroup ? yearGroup.camps : [];
  }, [archivedByYear, selectedYear]);

  const paginatedSelectedYearCamps = useMemo(() => {
    const start = currentPage * pageSize;
    return selectedYearCamps.slice(start, start + pageSize);
  }, [selectedYearCamps, currentPage, pageSize]);

  const totalPages = Math.ceil(selectedYearCamps.length / pageSize);

  const handleSort = (year: string, field: "name" | "country" | "price" | "dateStart" | "ageMin") => {
    const currentSortBy = sortByYear[year] || "dateStart";
    const currentSortOrder = sortOrderYear[year] || "desc";
    
    if (currentSortBy === field) {
      setSortOrderYear(prev => ({...prev, [year]: currentSortOrder === "asc" ? "desc" : "asc"}));
    } else {
      setSortByYear(prev => ({...prev, [year]: field}));
      setSortOrderYear(prev => ({...prev, [year]: "asc"}));
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.topHeader}>
        <div className={styles.logoContainer} onClick={() => navigate('/public-camps')}>
          <img src={logo} alt="Rotary Club" className={styles.logoImage} />
          <p className={styles.logoText}>
            Rotary <span className={styles.logoHighlight}>Youth Exchange</span>
          </p>
        </div>
      </div>
      
      <header className={styles.header}>
        <h1 className={styles.title}>Camps</h1>
      </header>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "camps" ? styles.tabActive : ""}`}
          onClick={() => { 
            setActiveTab("camps"); 
            setCurrentPage(0); 
            setQuery("");
          }}
        >
          Camps
        </button>
        <button
          className={`${styles.tab} ${activeTab === "archive" ? styles.tabActive : ""}`}
          onClick={() => { 
            setActiveTab("archive"); 
            setCurrentPage(0); 
            setQuery("");
          }}
        >
          Archive
        </button>
      </div>

      {activeTab === "camps" && (
        <>
          {district && (
            <div className={styles.districtInfo}>
              <div className={styles.districtText}>
                <span className={styles.districtBadge}>
                  Viewing local statuses for:{' '}
                  {district.districtName?.trim()
                    ? district.districtName
                    : `District ${district.code}`}
                  {district.country?.name ? ` - ${district.country.name}` : ''}
                </span>
                {district.districtDescription?.trim() && (
                  <p className={styles.districtDescription}>
                    {district.districtDescription}
                  </p>
                )}
              </div>
            </div>
          )}
          
          <div className={styles.topBar}>
            <div className={styles.topControls}>
              <input
                type="text"
                placeholder="Search by name, country, description"
                className={styles.searchInput}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCurrentPage(0);
                }}
                disabled={isLoading}
              />
              <label className={styles.showLabel}>
                Show
                <select
                  className={styles.pageSize}
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(parseInt(e.target.value, 10));
                    setCurrentPage(0);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                items
              </label>
            </div>
          </div>
          
          {isLoading && <p className={styles.info}>Loading camps...</p>}
          {error && <p className={styles.error}>Error: {error}</p>}

          {!isLoading && !error && (
            <>
              <div className={styles.list}>
                {paginatedCamps.length > 0 ? (
                  paginatedCamps.map((camp) => <PublicCampCard key={camp.id} camp={camp} />)
                ) : (
                  <p className={styles.info}>No open camps found.</p>
                )}
              </div>

              {totalCampsPages > 1 && (
                <div className={styles.pagination}>
                  <span className={styles.paginationInfo}>
                    Showing {currentPage * pageSize + 1} to {Math.min((currentPage + 1) * pageSize, filteredCamps.length)} of {filteredCamps.length} entries
                  </span>
                  <div className={styles.paginationButtons}>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage(0)}
                      disabled={currentPage === 0}
                    >
                      {'<<'}
                    </button>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                    >
                      {'<'}
                    </button>
                    <span className={styles.pageNumber}>{currentPage + 1}</span>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage((p) => Math.min(totalCampsPages - 1, p + 1))}
                      disabled={currentPage >= totalCampsPages - 1}
                    >
                      {'>'}
                    </button>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage(totalCampsPages - 1)}
                      disabled={currentPage >= totalCampsPages - 1}
                    >
                      {'>>'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {activeTab === "archive" && (
        <>
          <div className={styles.topBar}>
            <div className={styles.topControls}>
              <input
                type="text"
                placeholder="Search..."
                className={styles.searchInput}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <label className={styles.showLabel}>
                Show
                <select
                  className={styles.pageSize}
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(parseInt(e.target.value, 10));
                    setCurrentPage(0);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                items
              </label>
            </div>
          </div>

          {isLoading && <div className={styles.info}>Loading archived camps...</div>}
          {error && <div className={styles.error}>{error}</div>}
          {!isLoading && !error && filteredArchived.length === 0 && (
            <div className={styles.info}>No archived camps found.</div>
          )}

          {!isLoading && !error && archivedByYear.length > 0 && (
            <>
              <div className={styles.yearSelector}>
                <label className={styles.yearLabel}>Select Year:</label>
                <select 
                  className={styles.yearDropdown}
                  value={selectedYear || ""}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setCurrentPage(0);
                  }}
                >
                  {archivedByYear.map(({ year }) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              
              {selectedYear && selectedYearCamps.length > 0 && (
                <div className={styles.yearSection}>
                  <h2 className={styles.yearTitle}>Camps in {selectedYear}</h2>
                  <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                      <thead className={styles.thead}>
                        <tr>
                          <th className={styles.thNum}>#</th>
                          <th className={styles.thName} onClick={() => handleSort(selectedYear, "name")}>
                            Name <span className={styles.sortIcon}>{(sortByYear[selectedYear] || "dateStart") === "name" && ((sortOrderYear[selectedYear] || "desc") === "asc" ? "^" : "v")}</span>
                          </th>
                          <th className={styles.thCountry} onClick={() => handleSort(selectedYear, "country")}>
                            Country <span className={styles.sortIcon}>{(sortByYear[selectedYear] || "dateStart") === "country" && ((sortOrderYear[selectedYear] || "desc") === "asc" ? "^" : "v")}</span>
                          </th>
                          <th className={styles.thAge} onClick={() => handleSort(selectedYear, "ageMin")}>
                            Age <span className={styles.sortIcon}>{(sortByYear[selectedYear] || "dateStart") === "ageMin" && ((sortOrderYear[selectedYear] || "desc") === "asc" ? "^" : "v")}</span>
                          </th>
                          <th className={styles.thPrice} onClick={() => handleSort(selectedYear, "price")}>
                            Price <span className={styles.sortIcon}>{(sortByYear[selectedYear] || "dateStart") === "price" && ((sortOrderYear[selectedYear] || "desc") === "asc" ? "^" : "v")}</span>
                          </th>
                          <th className={styles.thDate} onClick={() => handleSort(selectedYear, "dateStart")}>
                            Dates <span className={styles.sortIcon}>{(sortByYear[selectedYear] || "dateStart") === "dateStart" && ((sortOrderYear[selectedYear] || "desc") === "asc" ? "^" : "v")}</span>
                          </th>
                          <th className={styles.thDesc}>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedSelectedYearCamps.map((camp, index) => (
                          <tr key={camp.id} className={styles.rowNonClickable}>
                            <td className={styles.tdNum}>{currentPage * pageSize + index + 1}</td>
                            <td className={styles.tdName}>{camp.name}</td>
                            <td className={styles.tdCountry}>{camp.countryName ?? camp.country}</td>
                            <td className={styles.tdAge}>
                              {(camp as any).ageMin}-{(camp as any).ageMax}
                            </td>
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
                </div>
              )}

              {totalPages > 1 && (
                <div className={styles.pagination}>
                  <span className={styles.paginationInfo}>
                    Showing {currentPage * pageSize + 1} to {Math.min((currentPage + 1) * pageSize, selectedYearCamps.length)} of {selectedYearCamps.length} entries
                  </span>
                  <div className={styles.paginationButtons}>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage(0)}
                      disabled={currentPage === 0}
                    >
                      {'<<'}
                    </button>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                    >
                      {'<'}
                    </button>
                    <span className={styles.pageNumber}>{currentPage + 1}</span>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={currentPage >= totalPages - 1}
                    >
                      {'>'}
                    </button>
                    <button
                      className={styles.pageButton}
                      onClick={() => setCurrentPage(totalPages - 1)}
                      disabled={currentPage >= totalPages - 1}
                    >
                      {'>>'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default WelcomePage;
