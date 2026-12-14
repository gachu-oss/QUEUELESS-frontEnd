import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-brand-green text-white px-4 py-3 shadow">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-tight">
          QueueLess
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden text-white border border-white/40 px-2 py-1 rounded text-sm"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <div className="hidden md:flex items-center gap-5 text-sm">
          <Link to="/organisations" className="hover:text-brand-amber">
            Organisations
          </Link>
          {user?.role === 'STAFF' && (
            <Link to="/staff/dashboard" className="hover:text-brand-amber">
              Staff Queue
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin/dashboard" className="hover:text-brand-amber">
              Admin
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="bg-brand-amber text-brand-charcoal px-3 py-1 rounded font-medium cursor-pointer"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="bg-brand-amber text-brand-charcoal px-3 py-1 rounded font-medium"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden mt-3 flex flex-col gap-3 border-t border-white/20 pt-3 text-sm">
          <Link to="/organisations" onClick={() => setMenuOpen(false)}>
            Organisations
          </Link>
          {user?.role === 'STAFF' && (
            <Link to="/staff/dashboard" onClick={() => setMenuOpen(false)}>
              Staff Queue
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/admin/dashboard" onClick={() => setMenuOpen(false)}>
              Admin
            </Link>
          )}
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="text-left text-brand-amber font-medium"
            >
              Logout
            </button>
          ) : (
            <Link to="/login" onClick={() => setMenuOpen(false)} className="text-brand-amber">
              Sign In
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
