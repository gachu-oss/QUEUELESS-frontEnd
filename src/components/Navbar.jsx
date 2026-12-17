import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isStaffOrAdmin = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const displayName = user?.full_name || user?.name || user?.email;

  function handleMobileLogout() {
    setMenuOpen(false);
    onLogout();
  }

  return (
    <nav className="bg-brand-green text-white px-4 py-2 md:py-3 shadow">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center gap-2.5 min-h-11 text-xl font-bold tracking-tight">
          <img
            src="/logo-mark.png"
            alt="QueueLess logo"
            className="w-9 h-9 object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
          />
          <span>QueueLess</span>
        </Link>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden inline-flex items-center justify-center min-h-11 min-w-11 px-3 text-white border border-white/40 rounded text-sm cursor-pointer"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <div className="hidden md:flex items-center gap-3.5 lg:gap-5 text-sm min-w-0">
          <Link to="/organisations" className="hover:text-brand-amber whitespace-nowrap">
            Organisations
          </Link>
          {user?.role === 'CUSTOMER' && (
            <Link to="/customer/dashboard" className="hover:text-brand-amber whitespace-nowrap">
              Dashboard
            </Link>
          )}
          {user && (
            <Link to="/customer/my-tickets" className="hover:text-brand-amber whitespace-nowrap">
              My Tickets
            </Link>
          )}
          {isStaffOrAdmin && (
            <Link to="/staff/dashboard" className="hover:text-brand-amber whitespace-nowrap">
              Staff Queue
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin/dashboard" className="hover:text-brand-amber whitespace-nowrap">
              Admin
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-3 pl-2 lg:pl-3 border-l border-white/20 shrink-0">
              {displayName && (
                <span className="hidden lg:inline text-xs text-white/80 whitespace-nowrap">
                  {displayName} ({user.role})
                </span>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="bg-brand-amber text-brand-charcoal px-3 py-1 rounded font-medium cursor-pointer whitespace-nowrap"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="bg-brand-amber text-brand-charcoal px-3 py-1 rounded font-medium whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden mt-2 flex flex-col border-t border-white/20 pt-2 text-sm">
          {user && displayName && (
            <span className="py-1 text-xs text-white/75">
              Signed in as {displayName} ({user.role})
            </span>
          )}
          <Link to="/organisations" onClick={() => setMenuOpen(false)} className="flex items-center min-h-11">
            Organisations
          </Link>
          {user?.role === 'CUSTOMER' && (
            <Link to="/customer/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center min-h-11">
              Dashboard
            </Link>
          )}
          {user && (
            <Link to="/customer/my-tickets" onClick={() => setMenuOpen(false)} className="flex items-center min-h-11">
              My Tickets
            </Link>
          )}
          {isStaffOrAdmin && (
            <Link to="/staff/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center min-h-11">
              Staff Queue
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center min-h-11">
              Admin
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={handleMobileLogout}
              className="flex items-center min-h-11 text-left text-brand-amber font-medium cursor-pointer"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="flex items-center min-h-11 text-brand-amber font-medium"
            >
              Sign In
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
