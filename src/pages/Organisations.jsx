import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrganisations } from '../services/queueService';
import Card from '../components/Card';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('') || 'Q';
}

export default function Organisations() {
  const [organisations, setOrganisations] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadOrganisations() {
      try {
        const data = await getOrganisations();
        if (active) setOrganisations(data);
      } catch (err) {
        if (active) {
          setError(
            err.userMessage || err.response?.data?.detail || 'Failed to load organisations.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrganisations();
    return () => {
      active = false;
    };
  }, []);

  const locations = useMemo(() => {
    const unique = new Set(
      organisations.map((org) => org.location?.trim()).filter(Boolean)
    );
    return Array.from(unique);
  }, [organisations]);

  const trimmedSearch = search.trim();
  const filteredOrgs = organisations.filter((org) => {
    const matchesLocation =
      selectedLocation === 'ALL' || org.location?.trim() === selectedLocation;
    if (!matchesLocation) return false;
    if (!trimmedSearch) return true;

    const query = trimmedSearch.toLowerCase();
    return (
      org.name.toLowerCase().includes(query) ||
      (org.location && org.location.toLowerCase().includes(query)) ||
      (org.description && org.description.toLowerCase().includes(query))
    );
  });

  const hasActiveFilters = Boolean(trimmedSearch) || selectedLocation !== 'ALL';

  function resetFilters() {
    setSearch('');
    setSelectedLocation('ALL');
  }

  if (loading) return <Loading message="Loading organisations..." />;

  return (
    <div className="min-h-[calc(100vh-60px)] bg-brand-mint/30">
      {/* Brand Header Band */}
      <section className="bg-brand-green text-white border-t border-white/10">
        <div className="max-w-5xl mx-auto px-4 py-10 sm:py-12">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
            Customer Portal
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1.5">
            Organisations
          </h1>
          <p className="text-sm sm:text-base text-white/80 mt-2 max-w-2xl">
            Select a clinic, bank, or service center to browse available services and join an
            active queue remotely.
          </p>

          {/* Search & Location Filters */}
          <div className="mt-6 flex flex-col gap-3">
            <div className="relative max-w-xl">
              <svg
                aria-hidden="true"
                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
              <input
                type="text"
                aria-label="Search organisations"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or location..."
                className="w-full bg-white text-brand-charcoal placeholder:text-gray-400 rounded-xl pl-10 pr-10 py-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-amber"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            {locations.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedLocation('ALL')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    selectedLocation === 'ALL'
                      ? 'bg-brand-amber text-brand-charcoal'
                      : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  All Locations
                </button>
                {locations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setSelectedLocation(loc)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      selectedLocation === loc
                        ? 'bg-brand-amber text-brand-charcoal'
                        : 'bg-white/10 text-white/85 hover:bg-white/20'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Directory Content */}
      <section className="max-w-5xl mx-auto px-4 py-8 sm:py-10">
        <ErrorBanner message={error} />

        {!error && organisations.length > 0 && (
          <div className="flex items-center justify-between gap-3 mb-5 text-xs sm:text-sm text-gray-600">
            <p>
              Showing{' '}
              <span className="font-bold text-brand-charcoal">{filteredOrgs.length}</span> of{' '}
              <span className="font-bold text-brand-charcoal">{organisations.length}</span>{' '}
              {organisations.length === 1 ? 'organisation' : 'organisations'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-brand-green hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!error && filteredOrgs.length === 0 ? (
          <Card className="text-center py-12 px-6 space-y-3">
            <p className="text-gray-700 font-medium text-sm">
              {trimmedSearch
                ? `No organisations match "${trimmedSearch}".`
                : selectedLocation !== 'ALL'
                  ? `No organisations found in ${selectedLocation}.`
                  : 'No organisations are available yet.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-block text-xs font-semibold bg-brand-mint text-brand-green px-4 py-2 rounded-lg hover:opacity-90 transition cursor-pointer"
              >
                Show all organisations
              </button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredOrgs.map((org) => (
              <Card
                key={org.id}
                className="flex flex-col justify-between p-6 rounded-2xl border-gray-200/80 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-brand-mint text-brand-green font-extrabold text-sm flex items-center justify-center shrink-0">
                        {getInitials(org.name)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold text-brand-green leading-snug">
                          {org.name}
                        </h2>
                        {org.location && (
                          <p className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                            <svg
                              aria-hidden="true"
                              className="w-3.5 h-3.5 text-gray-400 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z"
                              />
                              <circle cx="12" cy="11" r="2.2" />
                            </svg>
                            <span>{org.location}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {org.description && (
                    <p className="text-sm text-gray-600 mt-4 leading-relaxed">
                      {org.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">Digital queue enabled</span>
                  <Link
                    to={`/organisations/${org.id}`}
                    className="inline-flex items-center gap-1.5 bg-brand-green text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition shrink-0"
                  >
                    <span>View Services</span>
                    <svg
                      aria-hidden="true"
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
