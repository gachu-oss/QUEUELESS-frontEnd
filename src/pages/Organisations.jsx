import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrganisations } from '../services/queueService';
import Card from '../components/Card';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

export default function Organisations() {
  const [organisations, setOrganisations] = useState([]);
  const [search, setSearch] = useState('');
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
          setError(err.response?.data?.detail || 'Failed to load organisations.');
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

  const trimmedSearch = search.trim();
  const filteredOrgs = organisations.filter((org) => {
    const query = trimmedSearch.toLowerCase();
    return (
      org.name.toLowerCase().includes(query) ||
      (org.location && org.location.toLowerCase().includes(query))
    );
  });

  if (loading) return <Loading />;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Customer Portal
          </p>
          <h1 className="text-3xl font-extrabold text-brand-green mt-1">Organisations</h1>
          <p className="text-sm text-gray-600 mt-1">
            Select a clinic, bank, or service center to view active queues.
          </p>
        </div>

        <input
          type="text"
          aria-label="Search organisations"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or location..."
          className="w-full md:w-72 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-green"
        />
      </div>

      <ErrorBanner message={error} />

      {!error && filteredOrgs.length === 0 ? (
        <Card className="text-center py-10">
          <p className="text-gray-600 text-sm">
            {trimmedSearch
              ? `No organisations match "${trimmedSearch}".`
              : 'No organisations are available yet.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrgs.map((org) => (
            <Card key={org.id} className="flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-bold text-brand-green">{org.name}</h2>
                  <span className="text-xs font-semibold bg-brand-mint text-brand-green px-2.5 py-0.5 rounded-full shrink-0">
                    Open
                  </span>
                </div>

                {org.location && (
                  <p className="text-xs text-gray-500 mt-1">{org.location}</p>
                )}

                {org.description && (
                  <p className="text-sm text-gray-600 mt-3 leading-relaxed">{org.description}</p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100">
                <Link
                  to={`/organisations/${org.id}`}
                  className="block w-full text-center bg-brand-green text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition"
                >
                  View Services
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
