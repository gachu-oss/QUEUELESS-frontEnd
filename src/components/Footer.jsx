import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

const PLATFORM_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Browse Organisations', to: '/organisations' },
  { label: 'Sign In', to: '/login' },
  { label: 'Create Account', to: '/register' },
];

const ROLE_HIGHLIGHTS = [
  'Remote Digital Ticket Booking & Live ETA',
  'Real-Time Staff Counter Queue Management',
  'Admin Service, Counter & Flow Analytics',
];

export default function Footer() {
  return (
    <footer className="bg-brand-charcoal text-white border-t border-white/10 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo-mark.png"
                alt="QueueLess logo"
                className="w-9 h-9 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
              />
              <span className="text-lg font-extrabold tracking-tight">
                QueueLess
              </span>
            </div>
            <p className="text-sm text-white/75 mt-3 max-w-md leading-relaxed">
              Smart digital queue management built for clinics, banks, and public
              service centers—helping visitors wait anywhere and staff serve faster.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-xs font-medium text-brand-mint">
              <span className="w-2 h-2 rounded-full bg-brand-amber" />
              Mobile, Tablet &amp; Desktop Responsive
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-amber mb-3">
              Navigation
            </h2>
            <ul className="space-y-2 text-sm">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-white/80 hover:text-white transition inline-block py-0.5"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-amber mb-3">
              Platform
            </h2>
            <ul className="space-y-2 text-sm text-white/75">
              {ROLE_HIGHLIGHTS.map((item) => (
                <li key={item} className="leading-snug">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <p>&copy; {CURRENT_YEAR} QueueLess. All rights reserved.</p>
          <p>Designed for multi-counter service efficiency.</p>
        </div>
      </div>
    </footer>
  );
}
