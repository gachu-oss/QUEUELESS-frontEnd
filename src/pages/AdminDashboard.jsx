import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getOrganisations,
  createOrganisation,
  getAnalytics,
  getServices,
  createService,
  updateService,
  getCounters,
  createCounter,
  updateCounter,
  isCounterActive,
  getStaffMembers,
  addStaffMember,
  removeStaffMember,
} from '../services/queueService';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

const TABS = [
  { id: 'overview', label: 'Overview', path: '/admin/dashboard' },
  { id: 'services', label: 'Services', path: '/admin/services' },
  { id: 'counters', label: 'Counters', path: '/admin/counters' },
  { id: 'staff', label: 'Staff', path: '/admin/staff' },
  { id: 'analytics', label: 'Analytics', path: '/admin/analytics' },
];

const PATH_TO_TAB = Object.fromEntries(TABS.map((t) => [t.path, t.id]));
const TAB_TO_PATH = Object.fromEntries(TABS.map((t) => [t.id, t.path]));
const POLL_INTERVAL_MS = 15000;

export default function AdminDashboard({ initialTab = 'overview' }) {
  const { user, updateUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [createdOrgId, setCreatedOrgId] = useState(null);
  const orgId = createdOrgId ?? user?.organisation_id ?? null;

  const isAdminRoute = Boolean(PATH_TO_TAB[location.pathname]);
  const [localTab, setLocalTab] = useState(initialTab);
  const activeTab = isAdminRoute ? PATH_TO_TAB[location.pathname] : localTab;

  const [organisation, setOrganisation] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);

  // Create Organisation form state
  const [showOrgForm, setShowOrgForm] = useState(!orgId);
  const [orgName, setOrgName] = useState('');
  const [orgLocation, setOrgLocation] = useState('');
  const [orgDescription, setOrgDescription] = useState('');
  const [submittingOrg, setSubmittingOrg] = useState(false);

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

  const [loading, setLoading] = useState(Boolean(orgId));
  const [submittingService, setSubmittingService] = useState(false);
  const [submittingCounter, setSubmittingCounter] = useState(false);
  const [submittingStaff, setSubmittingStaff] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function selectTab(tabId) {
    setNotice('');
    setError('');
    setLocalTab(tabId);
    if (isAdminRoute && TAB_TO_PATH[tabId]) {
      navigate(TAB_TO_PATH[tabId]);
    }
  }

  useEffect(() => {
    if (!orgId) return undefined;

    let active = true;
    async function loadAdminData() {
      try {
        const [allOrgs, orgAnalytics, orgServices, orgCounters, orgStaff] =
          await Promise.all([
            getOrganisations(),
            getAnalytics(orgId),
            getServices(orgId),
            getCounters(orgId),
            getStaffMembers(orgId),
          ]);

        if (!active) return;
        const matchedOrg = allOrgs.find((item) => String(item.id) === String(orgId));
        setOrganisation(matchedOrg || null);
        setAnalytics(orgAnalytics);
        setServices(orgServices);
        setCounters(orgCounters);
        setStaffMembers(orgStaff);

        if (orgServices.length > 0) {
          setCounterServiceId(String(orgServices[0].id));
        }
        const firstActiveCounter = orgCounters.find(isCounterActive);
        if (firstActiveCounter) {
          setStaffCounterId(String(firstActiveCounter.id));
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.detail || 'Failed to load admin dashboard.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAdminData();
    return () => {
      active = false;
    };
  }, [orgId]);

  const refreshAnalytics = useCallback(async () => {
    if (!orgId) return;
    try {
      const orgAnalytics = await getAnalytics(orgId);
      setAnalytics(orgAnalytics);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to refresh analytics.');
    }
  }, [orgId]);

  useEffect(() => {
    if (!orgId || loading) return undefined;
    if (activeTab !== 'overview' && activeTab !== 'analytics') return undefined;

    let active = true;
    const poll = async () => {
      try {
        const orgAnalytics = await getAnalytics(orgId);
        if (active) setAnalytics(orgAnalytics);
      } catch {
        // Ignore transient poll errors; manual refresh surfaces errors
      }
    };

    const intervalId = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        poll();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [orgId, loading, activeTab]);

  async function handleCreateOrganisation(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingOrg(true);

    try {
      const created = await createOrganisation({
        name: orgName.trim(),
        location: orgLocation.trim(),
        description: orgDescription.trim(),
      });
      setOrganisation(created);
      setCreatedOrgId(created.id);
      if (user && updateUser) {
        updateUser({ ...user, organisation_id: created.id });
      }
      setOrgName('');
      setOrgLocation('');
      setOrgDescription('');
      setShowOrgForm(false);
      setNotice(`Organisation "${created.name}" created.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create organisation.');
    } finally {
      setSubmittingOrg(false);
    }
  }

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

  async function handleToggleServiceActive(service) {
    setError('');
    setNotice('');
    const nextActive = service.is_active === false;

    try {
      const updated = await updateService(orgId, service.id, {
        is_active: nextActive,
      });
      setServices(
        services.map((item) =>
          item.id === service.id
            ? { ...item, ...(updated || { is_active: nextActive }) }
            : item
        )
      );
      setNotice(
        `Service "${service.name}" ${nextActive ? 'activated' : 'deactivated'}.`
      );
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update service.');
    }
  }

  async function handleToggleCounterActive(counter) {
    setError('');
    setNotice('');
    const nextActive = !isCounterActive(counter);

    try {
      const updated = await updateCounter(orgId, counter.id, {
        is_active: nextActive,
      });
      setCounters(
        counters.map((item) =>
          String(item.id) === String(counter.id)
            ? { ...item, ...(updated || { is_active: nextActive }) }
            : item
        )
      );
      // Staff can't be assigned to a turned-off counter
      if (!nextActive && String(staffCounterId) === String(counter.id)) {
        setStaffCounterId('');
      }
      setNotice(
        `Counter "${counter.name}" turned ${nextActive ? 'on' : 'off'}.`
      );
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update counter.');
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
        service_id: counterServiceId || null,
      });

      setCounters([...counters, created]);
      if (!staffCounterId && isCounterActive(created)) {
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

  async function handleAddStaff(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmittingStaff(true);

    try {
      const created = await addStaffMember(orgId, {
        full_name: staffName.trim(),
        name: staffName.trim(),
        email: staffEmail.trim(),
        role: staffRole,
        counter_id: staffCounterId || null,
      });

      setStaffMembers([...staffMembers, created]);
      setStaffName('');
      setStaffEmail('');
      setStaffRole('STAFF');
      setNotice(`Staff member "${created.full_name || created.name}" added.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not add staff member.');
    } finally {
      setSubmittingStaff(false);
    }
  }

  async function handleRemoveStaff(member) {
    setError('');
    setNotice('');
    try {
      await removeStaffMember(orgId, member.id);
      setStaffMembers(staffMembers.filter((m) => m.id !== member.id));
      setNotice(`Staff member "${member.full_name || member.name}" removed.`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not remove staff member.');
    }
  }

  if (loading) return <Loading />;

  function getServiceName(serviceId) {
    const match = services.find((s) => String(s.id) === String(serviceId));
    return match ? match.name : `Service #${serviceId}`;
  }

  function getCounterName(counterId) {
    if (!counterId) return 'Unassigned';
    const match = counters.find((c) => String(c.id) === String(counterId));
    return match ? match.name : `Counter #${counterId}`;
  }

  const totalToday = analytics?.total_tickets_today ?? 0;
  const completedCount = analytics?.completed_count ?? 0;
  const skippedCount = analytics?.skipped_count ?? 0;
  const cancelledCount = analytics?.cancelled_count ?? 0;
  const completionRate =
    totalToday > 0 ? Math.round((completedCount / totalToday) * 100) : 0;
  const skipRate =
    totalToday > 0 ? Math.round((skippedCount / totalToday) * 100) : 0;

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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowOrgForm((prev) => !prev)}
            className="inline-block bg-white/15 border border-white/25 text-white font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-white/25 transition cursor-pointer"
          >
            {showOrgForm ? 'Close Org Form' : 'New Organisation'}
          </button>
          <Link
            to="/staff/dashboard"
            className="inline-block bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition text-center"
          >
            Open Staff Queue Desk
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      {notice && (
        <div className="mb-6 bg-brand-mint border border-brand-green/20 text-brand-green rounded-xl px-4 py-3 text-sm font-medium">
          {notice}
        </div>
      )}

      {showOrgForm && (
        <Card className="mb-6 border-2 border-brand-green/20">
          <h2 className="text-lg font-bold text-brand-green mb-1">
            Create Organisation
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Register a branch or service center so you can configure its services and counters.
          </p>

          <form
            onSubmit={handleCreateOrganisation}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
          >
            <Input
              id="orgName"
              label="Organisation Name"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Kilimani Medical Clinic"
            />
            <Input
              id="orgLocation"
              label="Location"
              value={orgLocation}
              onChange={(e) => setOrgLocation(e.target.value)}
              placeholder="e.g. Kilimani, Nairobi"
            />
            <Input
              id="orgDescription"
              label="Description"
              value={orgDescription}
              onChange={(e) => setOrgDescription(e.target.value)}
              placeholder="Brief overview of services"
            />
            <div className="md:col-span-3">
              <Button type="submit" disabled={submittingOrg}>
                {submittingOrg ? 'Creating...' : 'Create Organisation'}
              </Button>
            </div>
          </form>
        </Card>
      )}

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
              onClick={() => selectTab(tab.id)}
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
                onClick={() => selectTab('services')}
                className="mt-2 inline-flex items-center min-h-10 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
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
                onClick={() => selectTab('counters')}
                className="mt-2 inline-flex items-center min-h-10 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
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
                onClick={() => selectTab('staff')}
                className="mt-2 inline-flex items-center min-h-10 text-left text-sm font-semibold text-brand-green hover:underline cursor-pointer"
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
              <Input
                id="serviceName"
                label="Service Name"
                required
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="e.g. Lab & Diagnostics"
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="servicePrefix"
                  label="Ticket Prefix"
                  required
                  maxLength={4}
                  value={servicePrefix}
                  onChange={(e) => setServicePrefix(e.target.value)}
                  placeholder="e.g. LB"
                  inputClassName="uppercase"
                />

                <Input
                  id="avgMinutes"
                  label="Avg. Service Time (mins)"
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={avgMinutes}
                  onChange={(e) => setAvgMinutes(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={submittingService || !orgId}
              >
                {submittingService ? 'Creating...' : 'Add Service'}
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-brand-green mb-4">
              Active Services ({services.filter((s) => s.is_active !== false).length})
            </h2>

            {services.length === 0 ? (
              <p className="text-sm text-gray-500">No services configured yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {services.map((service) => {
                  const isActive = service.is_active !== false;
                  return (
                    <div
                      key={service.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-brand-charcoal text-sm">
                          {service.name}
                          {!isActive && (
                            <span className="ml-2 text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                              Inactive
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          ~{service.avg_service_minutes} mins per visitor
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold bg-brand-mint text-brand-green px-2.5 py-1 rounded-md">
                          {service.prefix}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleServiceActive(service)}
                          className="inline-flex items-center min-h-10 px-2 whitespace-nowrap text-xs font-semibold text-gray-600 hover:text-brand-green underline cursor-pointer"
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  );
                })}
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
              <Input
                id="counterName"
                label="Counter Name"
                required
                value={counterName}
                onChange={(e) => setCounterName(e.target.value)}
                placeholder="e.g. Counter 3"
              />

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
                disabled={submittingCounter || services.length === 0 || !orgId}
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
                {counters.map((counter) => {
                  const isActive = isCounterActive(counter);
                  return (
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
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {isActive ? 'Active' : 'Off'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleCounterActive(counter)}
                          aria-label={`${isActive ? 'Turn off' : 'Turn on'} ${counter.name}`}
                          className="inline-flex items-center min-h-10 px-2 whitespace-nowrap text-xs font-semibold text-gray-600 hover:text-brand-green underline cursor-pointer"
                        >
                          {isActive ? 'Turn off' : 'Turn on'}
                        </button>
                      </div>
                    </div>
                  );
                })}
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
              <Input
                id="staffName"
                label="Full Name"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. David Kamau"
              />

              <Input
                id="staffEmail"
                label="Email Address"
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="e.g. david@queueless.test"
              />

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
                    {counters.filter(isCounterActive).map((counter) => (
                      <option key={counter.id} value={counter.id}>
                        {counter.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={submittingStaff || !orgId}
              >
                {submittingStaff ? 'Adding...' : 'Add Staff Member'}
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
                      <p className="font-bold text-brand-charcoal text-sm">
                        {member.full_name || member.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {member.email} · {getCounterName(member.counter_id)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          member.role === 'ADMIN'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-brand-mint text-brand-green'
                        }`}
                      >
                        {member.role}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(member)}
                        className="inline-flex items-center min-h-10 px-2 whitespace-nowrap text-xs font-semibold text-gray-500 hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 5: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-brand-green">Queue Analytics</h2>
              <p className="text-xs text-gray-500">
                Live organisation-scoped activity (auto-refreshes every 15s).
              </p>
            </div>
            <Button variant="secondary" onClick={refreshAnalytics} disabled={!orgId}>
              Refresh Analytics
            </Button>
          </div>

          {!analytics ? (
            <Card className="text-center py-10">
              <p className="text-sm text-gray-500">No analytics data available yet.</p>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Completion Rate
                  </p>
                  <p className="text-3xl font-extrabold text-emerald-700 mt-2">
                    {completionRate}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {completedCount} of {totalToday} tickets completed today
                  </p>
                </Card>

                <Card>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Skip Rate
                  </p>
                  <p className="text-3xl font-extrabold text-brand-amber mt-2">
                    {skipRate}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {skippedCount} skipped · {cancelledCount} cancelled
                  </p>
                </Card>

                <Card>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Average Wait Time
                  </p>
                  <p className="text-3xl font-extrabold text-brand-green mt-2">
                    {analytics.avg_wait_minutes} mins
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {analytics.waiting_count} currently waiting · {analytics.serving_count} serving
                  </p>
                </Card>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
