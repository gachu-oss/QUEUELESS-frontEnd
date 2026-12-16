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
import { mockUsers } from '../mocks/mockData';
import Card from '../components/Card';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'services', label: 'Services' },
  { id: 'counters', label: 'Counters' },
  { id: 'staff', label: 'Staff' },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const orgId = user?.organisation_id || 1;

  const [activeTab, setActiveTab] = useState('overview');
  const [organisation, setOrganisation] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);

  // New Service form state
  const [serviceName, setServiceName] = useState('');
  const [servicePrefix, setServicePrefix] = useState('');
  const [avgMinutes, setAvgMinutes] = useState('10');

  // New Counter form state
  const [counterName, setCounterName] = useState('');
  const [counterServiceId, setCounterServiceId] = useState('');

  // New Staff form state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState('STAFF');
  const [staffCounterId, setStaffCounterId] = useState('');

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

        const initialStaff = Object.values(mockUsers)
          .filter((u) => u.organisation_id === Number(orgId))
          .map((u, idx) => ({
            ...u,
            name: u.full_name,
            counter_id: orgCounters[idx]?.id || null,
          }));
        setStaffMembers(initialStaff);

        if (orgServices.length > 0) {
          setCounterServiceId(String(orgServices[0].id));
        }
        if (orgCounters.length > 0) {
          setStaffCounterId(String(orgCounters[0].id));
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

      setServices([...services, created]);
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
      if (!staffCounterId) {
        setStaffCounterId(String(created.id));
      }

      setCounterName('');
      setNotice(`Counter "${created.name}" created.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create counter.');
    } finally {
      setSubmittingCounter(false);
    }
  }

  function handleAddStaff(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    const newMember = {
      id: Date.now(),
      name: staffName.trim(),
      email: staffEmail.trim(),
      role: staffRole,
      organisation_id: Number(orgId),
      counter_id: staffCounterId ? Number(staffCounterId) : null,
    };

    setStaffMembers([...staffMembers, newMember]);
    setStaffName('');
    setStaffEmail('');
    setStaffRole('STAFF');
    setNotice(`Staff member "${newMember.name}" added.`);
  }

  if (loading) return <Loading />;

  function getServiceName(serviceId) {
    const match = services.find((s) => s.id === Number(serviceId));
    return match ? match.name : `Service #${serviceId}`;
  }

  function getCounterName(counterId) {
    if (!counterId) return 'Unassigned';
    const match = counters.find((c) => c.id === Number(counterId));
    return match ? match.name : `Counter #${counterId}`;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header Banner */}
      <div className="bg-brand-green text-white rounded-2xl p-6 sm:p-8 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Organisation Admin
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {organisation ? organisation.name : 'Admin Dashboard'}
          </h1>
          <p className="text-sm text-white/80 mt-1">
            Signed in as {user?.full_name || 'Organisation Admin'}
          </p>
        </div>

        <Link
          to="/staff/dashboard"
          className="inline-block bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition text-center"
        >
          Open Staff Queue Desk
        </Link>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin dashboard sections"
        className="flex flex-wrap gap-2 bg-white border border-gray-200 rounded-xl p-1.5 mb-6 shadow-sm"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.id);
                setNotice('');
                setError('');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                isActive
                  ? 'bg-brand-green text-white shadow-xs'
                  : 'text-gray-600 hover:bg-brand-mint hover:text-brand-green'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} />

      {notice && (
        <div className="mb-6 bg-brand-mint border border-brand-green/20 text-brand-green rounded-xl px-4 py-3 text-sm font-medium">
          {notice}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {analytics && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Configured Services
                </p>
                <p className="text-3xl font-extrabold text-brand-green mt-2">
                  {services.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Queue categories available to visitors
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('services')}
                className="mt-4 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
              >
                Manage Services →
              </button>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Service Counters
                </p>
                <p className="text-3xl font-extrabold text-brand-green mt-2">
                  {counters.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Active desks handling queues
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('counters')}
                className="mt-4 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
              >
                Manage Counters →
              </button>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Staff & Admins
                </p>
                <p className="text-3xl font-extrabold text-brand-green mt-2">
                  {staffMembers.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Team members assigned to this branch
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('staff')}
                className="mt-4 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
              >
                Manage Staff →
              </button>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: SERVICES */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
            <h2 className="text-lg font-bold text-brand-green mb-4">
              Active Services ({services.length})
            </h2>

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
      )}

      {/* TAB 3: COUNTERS */}
      {activeTab === 'counters' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
            <h2 className="text-lg font-bold text-brand-green mb-4">
              Service Counters ({counters.length})
            </h2>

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
      )}

      {/* TAB 4: STAFF */}
      {activeTab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <h2 className="text-lg font-bold text-brand-green mb-1">Add Staff Member</h2>
            <p className="text-xs text-gray-500 mb-4">
              Assign counter staff or branch administrators.
            </p>

            <form onSubmit={handleAddStaff} className="space-y-4">
              <div>
                <label
                  htmlFor="staffName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="staffName"
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. David Kamau"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                />
              </div>

              <div>
                <label
                  htmlFor="staffEmail"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Email Address
                </label>
                <input
                  id="staffEmail"
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="e.g. david@queueless.test"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="staffRole"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Role
                  </label>
                  <select
                    id="staffRole"
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-brand-green"
                  >
                    <option value="STAFF">Counter Staff</option>
                    <option value="ADMIN">Organisation Admin</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="staffCounter"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Assigned Counter
                  </label>
                  <select
                    id="staffCounter"
                    value={staffCounterId}
                    onChange={(e) => setStaffCounterId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-brand-green"
                  >
                    <option value="">Unassigned</option>
                    {counters.map((counter) => (
                      <option key={counter.id} value={counter.id}>
                        {counter.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button type="submit" variant="primary" className="w-full">
                Add Staff Member
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-brand-green mb-4">
              Organisation Staff ({staffMembers.length})
            </h2>

            {staffMembers.length === 0 ? (
              <p className="text-sm text-gray-500">No staff members assigned yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {staffMembers.map((member) => (
                  <div
                    key={member.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-brand-charcoal text-sm">{member.name}</p>
                      <p className="text-xs text-gray-500">
                        {member.email} · {getCounterName(member.counter_id)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        member.role === 'ADMIN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-brand-mint text-brand-green'
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
