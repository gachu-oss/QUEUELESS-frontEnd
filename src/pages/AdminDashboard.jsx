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

const FIELD_CLASS =
  'w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-brand-charcoal placeholder:text-gray-400 focus:outline-none focus:border-brand-green';
const LABEL_CLASS = 'block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5';
const OPTION_CLASS = 'bg-white text-brand-charcoal';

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
          setError(
            err.userMessage || err.response?.data?.detail || 'Failed to load admin dashboard.'
          );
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
      setError(err.userMessage || err.response?.data?.detail || 'Failed to refresh analytics.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not create organisation.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not create service.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not update service.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not update counter.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not create counter.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not add staff member.');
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
      setError(err.userMessage || err.response?.data?.detail || 'Could not remove staff member.');
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-60px)] bg-white text-brand-green flex flex-col items-center justify-center gap-3 p-8">
        <img
          src="/logo-mark.png"
          alt="QueueLess"
          className="w-10 h-10 object-contain animate-pulse"
        />
        <span className="text-sm font-medium">Loading admin dashboard...</span>
      </div>
    );
  }

  function getServiceName(serviceId) {
    if (!serviceId) return 'Any service';
    const match = services.find((s) => String(s.id) === String(serviceId));
    return match ? match.name : `Service #${serviceId}`;
  }

  function getCounterName(counterId) {
    if (!counterId) return 'Unassigned';
    const match = counters.find((c) => String(c.id) === String(counterId));
    return match ? match.name : `Counter #${counterId}`;
  }

  const totalToday = analytics?.total_tickets_today ?? 0;
  const waitingCount = analytics?.waiting_count ?? 0;
  const calledCount = analytics?.called_count ?? 0;
  const servingCount = analytics?.serving_count ?? 0;
  const completedCount = analytics?.completed_count ?? 0;
  const skippedCount = analytics?.skipped_count ?? 0;
  const cancelledCount = analytics?.cancelled_count ?? 0;
  const avgWaitMinutes = analytics?.avg_wait_minutes;
  const isOrgAdmin = (role) => role === 'ORG_ADMIN' || role === 'ADMIN';
  const completionRate =
    totalToday > 0 ? Math.round((completedCount / totalToday) * 100) : 0;
  const skipRate =
    totalToday > 0 ? Math.round((skippedCount / totalToday) * 100) : 0;
  const activeServicesCount = services.filter((s) => s.is_active !== false).length;

  const tabCounts = {
    services: services.length,
    counters: counters.length,
    staff: staffMembers.length,
  };

  const kpiCells = [
    { label: 'Tickets Today', value: totalToday, tone: 'text-brand-charcoal' },
    { label: 'Waiting', value: waitingCount, tone: 'text-amber-600' },
    { label: 'Serving', value: servingCount, tone: 'text-brand-charcoal' },
    { label: 'Completed', value: completedCount, tone: 'text-brand-green' },
    { label: 'Skipped', value: skippedCount, tone: 'text-gray-500' },
    {
      label: 'Avg. Wait',
      value: avgWaitMinutes != null ? `${avgWaitMinutes}m` : '—',
      tone: 'text-brand-charcoal',
    },
  ];

  const breakdownRows = [
    { label: 'Completed', count: completedCount, bar: 'bg-brand-green' },
    { label: 'Waiting', count: waitingCount, bar: 'bg-brand-amber' },
    { label: 'Called', count: calledCount, bar: 'bg-sky-600' },
    { label: 'Serving', count: servingCount, bar: 'bg-brand-charcoal' },
    { label: 'Skipped', count: skippedCount, bar: 'bg-gray-400' },
    { label: 'Cancelled', count: cancelledCount, bar: 'bg-red-400' },
  ];

  return (
    <div className="min-h-[calc(100vh-60px)] bg-white text-brand-charcoal">
      {/* Brand-Green Header Band + Integrated Tabs */}
      <section className="bg-brand-green text-white border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 pt-9 sm:pt-11">
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
                Organisation Admin
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1.5">
                {organisation ? organisation.name : 'Admin Dashboard'}
              </h1>
              <p className="text-sm text-white/75 mt-1.5">
                Signed in as {user?.full_name || 'Organisation Admin'}
                {organisation?.location ? ` · ${organisation.location}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowOrgForm((prev) => !prev)}
                className="bg-white/10 border border-white/20 text-white font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-white/15 transition cursor-pointer whitespace-nowrap"
              >
                {showOrgForm ? 'Close Org Form' : 'New Organisation'}
              </button>
              <Link
                to="/staff/dashboard"
                className="bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition whitespace-nowrap"
              >
                Open Staff Queue Desk
              </Link>
            </div>
          </header>

          <nav
            role="tablist"
            aria-label="Admin dashboard sections"
            className="flex flex-wrap items-center gap-1 sm:gap-2 border-t border-white/10"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const count = tabCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-label={tab.label}
                  aria-selected={isActive}
                  onClick={() => selectTab(tab.id)}
                  className={`inline-flex items-center gap-2 min-h-11 px-3.5 sm:px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-brand-amber text-white'
                      : 'border-transparent text-white/65 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {count !== undefined && (
                    <span
                      aria-hidden="true"
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-brand-amber/20 text-brand-amber'
                          : 'bg-white/10 text-white/70'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 pt-8 pb-16">
        {error && (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm"
          >
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-6 bg-brand-mint/60 border border-brand-green/20 text-brand-green rounded-xl px-4 py-3 text-sm font-medium">
            {notice}
          </div>
        )}

        {/* Create Organisation Panel */}
        {showOrgForm && (
          <section className="mb-8 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-brand-green">Create Organisation</h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Register a branch or service center so you can configure its services and counters.
            </p>

            <form
              onSubmit={handleCreateOrganisation}
              className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label htmlFor="orgName" className={LABEL_CLASS}>
                  Organisation Name
                </label>
                <input
                  id="orgName"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Kilimani Medical Clinic"
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="orgLocation" className={LABEL_CLASS}>
                  Location
                </label>
                <input
                  id="orgLocation"
                  type="text"
                  value={orgLocation}
                  onChange={(e) => setOrgLocation(e.target.value)}
                  placeholder="e.g. Kilimani, Nairobi"
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="orgDescription" className={LABEL_CLASS}>
                  Description
                </label>
                <input
                  id="orgDescription"
                  type="text"
                  value={orgDescription}
                  onChange={(e) => setOrgDescription(e.target.value)}
                  placeholder="Brief overview of services"
                  className={FIELD_CLASS}
                />
              </div>
              <div className="md:col-span-3 pt-1">
                <button
                  type="submit"
                  disabled={submittingOrg}
                  className="bg-brand-green text-white font-semibold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {submittingOrg ? 'Creating...' : 'Create Organisation'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {analytics && (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500">
                      Today&apos;s Activity
                    </h2>
                    <span className="text-xs font-semibold text-amber-600">
                      {completionRate}% completed
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <button
                      type="button"
                      onClick={refreshAnalytics}
                      disabled={!orgId}
                      className="text-gray-500 hover:text-brand-green font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => selectTab('analytics')}
                      className="text-brand-green hover:underline font-semibold cursor-pointer"
                    >
                      View Analytics →
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-gray-200/90 border border-gray-200/90 rounded-2xl overflow-hidden">
                  {kpiCells.map((cell) => (
                    <div key={cell.label} className="bg-white px-5 py-5">
                      <p className="text-xs font-medium text-gray-500">{cell.label}</p>
                      <p className={`text-3xl font-extrabold tabular-nums mt-2 ${cell.tone}`}>
                        {cell.value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Configured Services */}
              <section className="lg:col-span-7 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-200/80">
                  <div>
                    <h2 className="text-base font-bold text-brand-green">Configured Services</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {activeServicesCount} active of {services.length} queue{' '}
                      {services.length === 1 ? 'category' : 'categories'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab('services')}
                    className="inline-flex items-center min-h-10 text-xs sm:text-sm font-semibold text-brand-green hover:underline cursor-pointer shrink-0"
                  >
                    Manage Services →
                  </button>
                </div>

                {services.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">
                    No services configured yet.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-200/70">
                    {services.slice(0, 5).map((svc) => {
                      const isActive = svc.is_active !== false;
                      const linkedCounters = counters
                        .filter((c) => String(c.service_id) === String(svc.id))
                        .map((c) => c.name);
                      return (
                        <div
                          key={svc.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="w-10 h-10 rounded-xl bg-brand-mint text-brand-green font-extrabold text-xs flex items-center justify-center shrink-0">
                              {svc.prefix}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-brand-charcoal truncate">
                                {svc.name}
                                {!isActive && (
                                  <span className="ml-2 text-[11px] font-semibold text-gray-500 bg-gray-200/70 px-2 py-0.5 rounded">
                                    Inactive
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {linkedCounters.length > 0
                                  ? linkedCounters.join(', ')
                                  : 'No counter assigned'}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-gray-600 tabular-nums shrink-0">
                            ~{svc.avg_service_minutes} mins / visitor
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Right Column: Counters & Staff */}
              <div className="lg:col-span-5 space-y-6">
                <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-200/80">
                    <h2 className="text-base font-bold text-brand-green">Service Counters</h2>
                    <button
                      type="button"
                      onClick={() => selectTab('counters')}
                      className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline cursor-pointer shrink-0"
                    >
                      Manage Counters →
                    </button>
                  </div>

                  {counters.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">
                      No counters configured yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-gray-200/70">
                      {counters.slice(0, 4).map((counter) => (
                        <li
                          key={counter.id}
                          className="py-3 flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="font-semibold text-brand-charcoal truncate">
                            {counter.name}
                          </span>
                          <span className="text-xs text-gray-500 truncate">
                            {getServiceName(counter.service_id)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-200/80">
                    <h2 className="text-base font-bold text-brand-green">Staff &amp; Admins</h2>
                    <button
                      type="button"
                      onClick={() => selectTab('staff')}
                      className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline cursor-pointer shrink-0"
                    >
                      Manage Staff →
                    </button>
                  </div>

                  {staffMembers.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">
                      No staff members assigned yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-gray-200/70">
                      {staffMembers.slice(0, 4).map((member) => (
                        <li
                          key={member.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-brand-charcoal truncate">
                              {member.full_name || member.name}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {getCounterName(member.counter_id)}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold tracking-wider shrink-0 ${
                              isOrgAdmin(member.role) ? 'text-amber-700' : 'text-gray-500'
                            }`}
                          >
                            {member.role}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SERVICES */}
        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-brand-green">Add New Service</h2>
              <p className="text-xs text-gray-500 mt-1 mb-5">
                Create a queue category visitors can join.
              </p>

              <form onSubmit={handleCreateService} className="space-y-4">
                <div>
                  <label htmlFor="serviceName" className={LABEL_CLASS}>
                    Service Name
                  </label>
                  <input
                    id="serviceName"
                    type="text"
                    required
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="e.g. Lab & Diagnostics"
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="servicePrefix" className={LABEL_CLASS}>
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
                      className={`${FIELD_CLASS} uppercase`}
                    />
                  </div>
                  <div>
                    <label htmlFor="avgMinutes" className={LABEL_CLASS}>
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
                      className={FIELD_CLASS}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingService || !orgId}
                  className="w-full bg-brand-green text-white font-semibold text-sm py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {submittingService ? 'Creating...' : 'Add Service'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-200/80">
                <h2 className="text-lg font-bold text-brand-green">
                  Active Services ({activeServicesCount})
                </h2>
                <span className="text-xs text-gray-500">{services.length} total</span>
              </div>

              {services.length === 0 ? (
                <p className="text-sm text-gray-500 py-8 text-center">
                  No services configured yet.
                </p>
              ) : (
                <div className="divide-y divide-gray-200/70">
                  {services.map((service) => {
                    const isActive = service.is_active !== false;
                    return (
                      <div
                        key={service.id}
                        className="py-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-10 h-10 rounded-xl bg-brand-mint text-brand-green font-extrabold text-xs flex items-center justify-center shrink-0">
                            {service.prefix}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-brand-charcoal text-sm truncate">
                              {service.name}
                              {!isActive && (
                                <span className="ml-2 text-xs font-semibold text-gray-500 bg-gray-200/70 px-2 py-0.5 rounded">
                                  Inactive
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">
                              ~{service.avg_service_minutes} mins per visitor
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleServiceActive(service)}
                          className="inline-flex items-center min-h-10 px-2 whitespace-nowrap text-xs font-semibold text-gray-600 hover:text-brand-green underline cursor-pointer shrink-0"
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: COUNTERS */}
        {activeTab === 'counters' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-brand-green">Add Service Counter</h2>
              <p className="text-xs text-gray-500 mt-1 mb-5">
                Assign a physical desk or window to handle a service queue.
              </p>

              <form onSubmit={handleCreateCounter} className="space-y-4">
                <div>
                  <label htmlFor="counterName" className={LABEL_CLASS}>
                    Counter Name
                  </label>
                  <input
                    id="counterName"
                    type="text"
                    required
                    value={counterName}
                    onChange={(e) => setCounterName(e.target.value)}
                    placeholder="e.g. Counter 3"
                    className={FIELD_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="counterService" className={LABEL_CLASS}>
                    Assigned Service
                  </label>
                  <select
                    id="counterService"
                    value={counterServiceId}
                    onChange={(e) => setCounterServiceId(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    {services.map((service) => (
                      <option key={service.id} value={service.id} className={OPTION_CLASS}>
                        {service.name} ({service.prefix})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingCounter || services.length === 0 || !orgId}
                  className="w-full bg-brand-green text-white font-semibold text-sm py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {submittingCounter ? 'Creating...' : 'Add Counter'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-brand-green pb-4 border-b border-gray-200/80">
                Service Counters ({counters.length})
              </h2>

              {counters.length === 0 ? (
                <p className="text-sm text-gray-500 py-8 text-center">
                  No counters configured yet.
                </p>
              ) : (
                <div className="divide-y divide-gray-200/70">
                  {counters.map((counter) => {
                    const isActive = isCounterActive(counter);
                    return (
                      <div
                        key={counter.id}
                        className="py-4 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-brand-charcoal text-sm">{counter.name}</p>
                          <p className="text-xs text-gray-500">
                            {getServiceName(counter.service_id)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-xs font-semibold ${
                              isActive ? 'text-brand-green' : 'text-gray-400'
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
            </section>
          </div>
        )}

        {/* TAB 4: STAFF */}
        {activeTab === 'staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-brand-green">Add Staff Member</h2>
              <p className="text-xs text-gray-500 mt-1 mb-5">
                Assign counter staff or branch administrators. The person must already have a
                registered QueueLess account — they are looked up by email using their account
                name.
              </p>

              <form onSubmit={handleAddStaff} className="space-y-4">
                <div>
                  <label htmlFor="staffName" className={LABEL_CLASS}>
                    Full Name <span className="font-normal normal-case text-gray-400">(optional)</span>
                  </label>
                  <input
                    id="staffName"
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Optional — uses registered account name"
                    className={FIELD_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="staffEmail" className={LABEL_CLASS}>
                    Email Address
                  </label>
                  <input
                    id="staffEmail"
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="e.g. david@queueless.test"
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="staffRole" className={LABEL_CLASS}>
                      Role
                    </label>
                    <select
                      id="staffRole"
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value)}
                      className={FIELD_CLASS}
                    >
                      <option value="STAFF" className={OPTION_CLASS}>
                        Counter Staff
                      </option>
                      <option value="ADMIN" className={OPTION_CLASS}>
                        Organisation Admin
                      </option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="staffCounter" className={LABEL_CLASS}>
                      Assigned Counter
                    </label>
                    <select
                      id="staffCounter"
                      value={staffCounterId}
                      onChange={(e) => setStaffCounterId(e.target.value)}
                      className={FIELD_CLASS}
                    >
                      <option value="" className={OPTION_CLASS}>
                        Unassigned
                      </option>
                      {counters.filter(isCounterActive).map((counter) => (
                        <option key={counter.id} value={counter.id} className={OPTION_CLASS}>
                          {counter.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingStaff || !orgId}
                  className="w-full bg-brand-green text-white font-semibold text-sm py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {submittingStaff ? 'Adding...' : 'Add Staff Member'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-brand-green pb-4 border-b border-gray-200/80">
                Organisation Staff ({staffMembers.length})
              </h2>

              {staffMembers.length === 0 ? (
                <p className="text-sm text-gray-500 py-8 text-center">
                  No staff members assigned yet.
                </p>
              ) : (
                <div className="divide-y divide-gray-200/70">
                  {staffMembers.map((member) => (
                    <div
                      key={member.id}
                      className="py-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-brand-charcoal text-sm truncate">
                          {member.full_name || member.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {member.email} · {getCounterName(member.counter_id)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span
                          className={`text-[11px] font-bold tracking-wider ${
                            isOrgAdmin(member.role) ? 'text-amber-700' : 'text-gray-500'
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
            </section>
          </div>
        )}

        {/* TAB 5: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-brand-green">Queue Analytics</h2>
                <p className="text-xs text-gray-500">
                  Live organisation-scoped activity (auto-refreshes every 15s).
                </p>
              </div>
              <button
                type="button"
                onClick={refreshAnalytics}
                disabled={!orgId}
                className="bg-white border border-gray-300 text-brand-charcoal font-semibold text-xs px-4 py-2 rounded-xl hover:bg-gray-50 transition cursor-pointer disabled:opacity-40 self-start sm:self-auto"
              >
                Refresh Analytics
              </button>
            </div>

            {!analytics ? (
              <div className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl text-center py-10">
                <p className="text-sm text-gray-500">No analytics data available yet.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Completion Rate
                    </p>
                    <p className="text-4xl font-extrabold text-brand-green tabular-nums mt-2">
                      {completionRate}%
                    </p>
                    <div className="w-full h-1.5 bg-gray-200/80 rounded-full overflow-hidden mt-4">
                      <div
                        className="h-full bg-brand-green rounded-full"
                        style={{ width: `${completionRate}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2.5">
                      {completedCount} of {totalToday} tickets completed today
                    </p>
                  </section>

                  <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Skip Rate
                    </p>
                    <p className="text-4xl font-extrabold text-amber-600 tabular-nums mt-2">
                      {skipRate}%
                    </p>
                    <div className="w-full h-1.5 bg-gray-200/80 rounded-full overflow-hidden mt-4">
                      <div
                        className="h-full bg-brand-amber rounded-full"
                        style={{ width: `${skipRate}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2.5">
                      {skippedCount} skipped · {cancelledCount} cancelled
                    </p>
                  </section>

                  <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Average Wait Time
                    </p>
                    <p className="text-4xl font-extrabold text-brand-charcoal tabular-nums mt-2">
                      {avgWaitMinutes != null ? `${avgWaitMinutes} mins` : '—'}
                    </p>
                    <p className="text-xs text-gray-500 mt-8">
                      {waitingCount} currently waiting · {servingCount} serving
                    </p>
                  </section>
                </div>

                <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-5">
                    Status Breakdown ({totalToday} total)
                  </h3>
                  <div className="space-y-3.5">
                    {breakdownRows.map((row) => {
                      const pct =
                        totalToday > 0 ? Math.round((row.count / totalToday) * 100) : 0;
                      return (
                        <div key={row.label} className="flex items-center gap-3 text-xs">
                          <span className="w-20 font-semibold text-brand-charcoal">
                            {row.label}
                          </span>
                          <div className="flex-1 h-2 bg-gray-200/80 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-16 text-right font-bold text-gray-600 tabular-nums">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
