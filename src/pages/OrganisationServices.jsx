import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getOrganisations,
  getServices,
  getServiceQueue,
  joinQueue,
} from '../services/queueService';
import Card from '../components/Card';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

export default function OrganisationServices() {
  const { orgId } = useParams();
  const navigate = useNavigate();

  const [organisation, setOrganisation] = useState(null);
  const [services, setServices] = useState([]);
  const [waitingCounts, setWaitingCounts] = useState({});
  const [joiningId, setJoiningId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDetails() {
      try {
        const [allOrgs, orgServices] = await Promise.all([
          getOrganisations(),
          getServices(orgId),
        ]);

        const matchedOrg = allOrgs.find((item) => item.id === Number(orgId));
        setOrganisation(matchedOrg || null);
        setServices(orgServices);

        const counts = {};
        await Promise.all(
          orgServices.map(async (service) => {
            const queue = await getServiceQueue(service.id);
            counts[service.id] = queue.filter((t) => t.status === 'WAITING').length;
          })
        );
        setWaitingCounts(counts);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load services.');
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [orgId]);

  async function handleJoinQueue(serviceId) {
    setError('');
    setJoiningId(serviceId);
    try {
      const ticket = await joinQueue(serviceId);
      navigate(`/tickets/${ticket.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not join queue. Please try again.');
      setJoiningId(null);
    }
  }

  if (loading) return <Loading />;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Link
        to="/organisations"
        className="inline-block text-xs font-semibold text-brand-green hover:underline mb-4"
      >
        ← Back to Organisations
      </Link>

      <div className="bg-brand-green text-white rounded-2xl p-6 sm:p-8 mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
          Available Services
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
          {organisation ? organisation.name : `Organisation #${orgId}`}
        </h1>
        {organisation?.location && (
          <p className="text-sm text-white/80 mt-1">{organisation.location}</p>
        )}
      </div>

      <ErrorBanner message={error} />

      {services.length === 0 ? (
        <Card className="text-center py-10">
          <p className="text-sm text-gray-600">No active services available right now.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((service) => {
            const waiting = waitingCounts[service.id] ?? 0;
            const estWait = (waiting + 1) * service.avg_service_minutes;

            return (
              <Card key={service.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-brand-green bg-brand-mint px-2.5 py-0.5 rounded-md">
                        Prefix: {service.prefix}
                      </span>
                      <h2 className="text-lg font-bold text-brand-charcoal mt-2">
                        {service.name}
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full shrink-0">
                      {waiting} waiting
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 bg-brand-mint/40 rounded-xl p-3 text-xs">
                    <div>
                      <p className="text-gray-500">Avg. Service Time</p>
                      <p className="font-bold text-brand-green mt-0.5">
                        ~{service.avg_service_minutes} mins
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Est. Wait if Joined</p>
                      <p className="font-bold text-brand-green mt-0.5">~{estWait} mins</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={joiningId === service.id}
                    onClick={() => handleJoinQueue(service.id)}
                  >
                    {joiningId === service.id ? 'Joining...' : 'Join Queue'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
