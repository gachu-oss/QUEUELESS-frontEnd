import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getOrganisations,
  getAnalytics,
  getServices,
  createService,
  getCounters,
  createCounter,
} from '../services/queueService';
import Card from '../components/Card';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

export default function AdminDashboard() {
  const { user } = useAuth();
  const orgId = user?.organisation_id || 1;

  const [organisation, setOrganisation] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);

  // New Service form state
  const [serviceName, setServiceName] = useState('');
  const [servicePrefix, setServicePrefix] = useState('');
  const [avgMinutes, setAvgMinutes] = useState('10');

  // New Counter form state
  const [counterName, setCounterName] = useState('');
  const [counterServiceId, setCounterServiceId] = useState('');

  const [loading, setLoading] = useState(true);
  const [submittingService, setSubmittingService] = useState(false);
  const [submittingCounter, setSubmittingCounter] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    async function loadAdminData() {
      try {
        const [allOrgs, orgAnalytics, orgServices, orgCounters] = await Promise.all([
          getOrganisations(),
          getAnalytics(orgId),
          getServices(orgId),
          getCounters(orgId),
        ]);

        const matchedOrg = allOrgs.find((item) => item.id === Number(orgId));
        setOrganisation(matchedOrg || null);
        setAnalytics(orgAnalytics);
        setServices(orgServices);
        setCounters(orgCounters);

        if (orgServices.length > 0) {
          setCounterServiceId(String(orgServices[0].id));
        }
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load admin dashboard.');
      } finally {
        setLoading(false);
      }
    }

    loadAdminData();
  }, [orgId]);

  async function handleCreateService(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingService(true);

    try {
      const created = await createService(orgId, {
        name: serviceName.trim(),
        prefix: servicePrefix.trim().toUpperCase(),
        avg_service_minutes: Number(avgMinutes) || 10,
      });

      const updatedServices = [...services, created];
      setServices(updatedServices);
      if (!counterServiceId) {
        setCounterServiceId(String(created.id));
      }

      setServiceName('');
      setServicePrefix('');
      setAvgMinutes('10');
      setNotice(`Service "${created.name}" (${created.prefix}) created.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create service.');
    } finally {
      setSubmittingService(false);
    }
  }

  async function handleCreateCounter(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingCounter(true);

    try {
      const created = await createCounter(orgId, {
        name: counterName.trim(),
        service_id: Number(counterServiceId),
      });

      setCounters([...counters, created]);
      setCounterName('');
      setNotice(`Counter "${created.name}" created.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create counter.');
    } finally {
      setSubmittingCounter(false);
    }
  }

  if (loading) return <Loading />;

  function getServiceName(serviceId) {
    const match = services.find((s) => s.id === Number(serviceId));
    return match ? match.name : `Service #${serviceId}`;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header Banner */}
      <div className="bg-brand-green text-white rounded-2xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Organisation Admin
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {organisation ? organisation.name : 'Admin Dashboard'}
          </h1>
          <p className="text-sm text-white/80 mt-1">
            Signed in as {user?.name || 'Organisation Admin'}
          </p>
        </div>

        <Link
          to="/staff/dashboard"
          className="inline-block bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition text-center"
        >
          Open Staff Queue Desk
        </Link>
      </div>

      <ErrorBanner message={error} />

      {notice && (
        <div className="mb-6 bg-brand-mint border border-brand-green/20 text-brand-green rounded-xl px-4 py-3 text-sm font-medium">
          {notice}
        </div>
      )}

      {/* Analytics KPI Grid */}
      {analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Card className="text-center">
            <p className="text-xs text-gray-500">Tickets Today</p>
            <p className="text-2xl font-extrabold text-brand-green mt-1">
              {analytics.total_tickets_today}
            </p>
          </Card>
          <Card className="text-center">
            <p className="text-xs text-gray-500">Waiting</p>
            <p className="text-2xl font-extrabold text-brand-amber mt-1">
              {analytics.waiting_count}
            </p>
          </Card>
          <Card className="text-center">
            <p className="text-xs text-gray-500">Serving</p>
            <p className="text-2xl font-extrabold text-brand-green mt-1">
              {analytics.serving_count}
            </p>
          </Card>
          <Card className="text-center">
            <p className="text-xs text-gray-500">Completed</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              {analytics.completed_count}
            </p>
          </Card>
          <Card className="text-center">
            <p className="text-xs text-gray-500">Skipped</p>
            <p className="text-2xl font-extrabold text-gray-600 mt-1">
              {analytics.skipped_count}
            </p>
          </Card>
          <Card className="text-center">
            <p className="text-xs text-gray-500">Avg. Wait</p>
            <p className="text-2xl font-extrabold text-brand-green mt-1">
              {analytics.avg_wait_minutes}m
            </p>
          </Card>
        </div>
      )}

      {/* Services & Counters Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Services Column */}
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-bold text-brand-green mb-1">Add New Service</h2>
            <p className="text-xs text-gray-500 mb-4">
              Create a queue category visitors can join.
            </p>

            <form onSubmit={handleCreateService} className="space-y-4">
              <div>
                <label
                  htmlFor="serviceName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Service Name
                </label>
                <input
                  id="serviceName"
                  type="text"
                  required
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="e.g. Lab & Diagnostics"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="servicePrefix"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Ticket Prefix
                  </label>
                  <input
                    id="servicePrefix"
                    type="text"
                    required
                    maxLength={4}
                    value={servicePrefix}
                    onChange={(e) => setServicePrefix(e.target.value)}
                    placeholder="e.g. LB"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-brand-green"
                  />
                </div>

                <div>
                  <label
                    htmlFor="avgMinutes"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Avg. Service Time (mins)
                  </label>
                  <input
                    id="avgMinutes"
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={avgMinutes}
                    onChange={(e) => setAvgMinutes(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={submittingService}
              >
                {submittingService ? 'Creating...' : 'Add Service'}
              </Button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-brand-green">
                Active Services ({services.length})
              </h2>
            </div>

            {services.length === 0 ? (
              <p className="text-sm text-gray-500">No services configured yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {services.map((service) => (
                  <div
                    key={service.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-brand-charcoal text-sm">{service.name}</p>
                      <p className="text-xs text-gray-500">
                        ~{service.avg_service_minutes} mins per visitor
                      </p>
                    </div>
                    <span className="text-xs font-bold bg-brand-mint text-brand-green px-2.5 py-1 rounded-md">
                      {service.prefix}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Counters Column */}
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-bold text-brand-green mb-1">Add Service Counter</h2>
            <p className="text-xs text-gray-500 mb-4">
              Assign a physical desk or window to handle a service queue.
            </p>

            <form onSubmit={handleCreateCounter} className="space-y-4">
              <div>
                <label
                  htmlFor="counterName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Counter Name
                </label>
                <input
                  id="counterName"
                  type="text"
                  required
                  value={counterName}
                  onChange={(e) => setCounterName(e.target.value)}
                  placeholder="e.g. Counter 3"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                />
              </div>

              <div>
                <label
                  htmlFor="counterService"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Assigned Service
                </label>
                <select
                  id="counterService"
                  value={counterServiceId}
                  onChange={(e) => setCounterServiceId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-brand-green"
                >
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} ({service.prefix})
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={submittingCounter || services.length === 0}
              >
                {submittingCounter ? 'Creating...' : 'Add Counter'}
              </Button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-brand-green">
                Service Counters ({counters.length})
              </h2>
            </div>

            {counters.length === 0 ? (
              <p className="text-sm text-gray-500">No counters configured yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {counters.map((counter) => (
                  <div
                    key={counter.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-brand-charcoal text-sm">{counter.name}</p>
                      <p className="text-xs text-gray-500">
                        {getServiceName(counter.service_id)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
