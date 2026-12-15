import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const steps = [
  {
    number: '01',
    title: 'Pick an Organisation',
    description: 'Browse clinics, banks, and service centers, then pick the exact service queue you need.',
  },
  {
    number: '02',
    title: 'Claim a Digital Ticket',
    description: 'Join in one tap to get your ticket code, live queue position, and estimated wait time.',
  },
  {
    number: '03',
    title: 'Walk Up When Called',
    description: 'Watch your status shift from Waiting to Called and head straight to your counter.',
  },
];

const roles = [
  {
    tag: 'Customers',
    title: 'Wait on Your Own Terms',
    description: 'Join queues from anywhere, track how many people are ahead, and cancel anytime.',
    accent: 'border-t-brand-amber',
  },
  {
    tag: 'Counter Staff',
    title: 'One-Click Queue Flow',
    description: 'Call the next visitor instantly and move tickets through Serving, Completed, or Skipped.',
    accent: 'border-t-brand-mint',
  },
  {
    tag: 'Administrators',
    title: 'Full Organisation Control',
    description: 'Create services with custom prefixes, configure active counters, and monitor daily metrics.',
    accent: 'border-t-brand-amber',
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col bg-brand-green text-white overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-24 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
            Zero Waiting Rooms.{' '}
            <span className="text-brand-amber">Instant Turn Tracking.</span>
          </h1>

          <p className="text-white/80 text-base sm:text-lg mt-5 leading-relaxed max-w-2xl mx-auto">
            QueueLess turns crowded physical lines into live digital tickets. Visitors check in
            remotely, staff serve faster, and admins see every counter in real time.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3.5">
            <Link
              to="/organisations"
              className="inline-flex items-center justify-center gap-2 bg-brand-amber text-brand-charcoal px-7 py-3.5 rounded-xl font-bold text-sm hover:opacity-90 transition shadow-lg shadow-black/15"
            >
              <span>Browse Organisations</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>

            {!user && (
              <Link
                to="/login"
                className="inline-flex items-center justify-center bg-white/10 border border-white/25 text-white px-7 py-3.5 rounded-xl font-semibold text-sm hover:bg-white/20 transition backdrop-blur-sm"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Connected 3-Step Workflow */}
      <section className="border-t border-white/10 max-w-6xl mx-auto w-full py-16 md:py-20 px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
              How It Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              From Check-In to Counter in 3 Steps
            </h2>
          </div>
          <p className="text-sm text-white/70 max-w-md">
            No paper slips, no guesswork—every step updates automatically in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div
              key={step.number}
              className="group bg-white/5 border border-white/15 rounded-2xl p-6 hover:border-brand-amber/60 hover:bg-white/10 transition"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-amber/20 text-brand-amber font-extrabold text-sm flex items-center justify-center group-hover:bg-brand-amber group-hover:text-brand-charcoal transition">
                {step.number}
              </div>
              <h3 className="text-lg font-bold text-white mt-5">{step.title}</h3>
              <p className="text-sm text-white/75 mt-2 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Role Showcase */}
      <section className="bg-black/15 border-y border-white/10 py-16 md:py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
              Built for Every Role
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              One Connected System for Visitors & Teams
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {roles.map((role) => (
              <div
                key={role.tag}
                className={`bg-white/5 border border-white/15 border-t-4 ${role.accent} rounded-2xl p-6 hover:bg-white/10 transition`}
              >
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-charcoal bg-brand-mint px-2.5 py-1 rounded-md">
                  {role.tag}
                </span>
                <h3 className="text-lg font-bold text-white mt-4">{role.title}</h3>
                <p className="text-sm text-white/75 mt-2 leading-relaxed">{role.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA Banner */}
      <section className="max-w-6xl mx-auto w-full py-14 px-4">
        <div className="bg-white/10 border border-white/20 rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Ready to leave long queues behind?
            </h2>
            <p className="text-sm sm:text-base text-white/80 mt-2 max-w-xl">
              Explore live organisations now or sign in to test the customer, staff, and admin
              dashboards.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/organisations"
              className="bg-brand-amber text-brand-charcoal px-6 py-3 rounded-xl font-bold text-sm text-center hover:opacity-90 transition"
            >
              Browse Organisations
            </Link>
            {!user && (
              <Link
                to="/register"
                className="bg-white/15 border border-white/25 text-white px-6 py-3 rounded-xl font-semibold text-sm text-center hover:bg-white/25 transition"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
