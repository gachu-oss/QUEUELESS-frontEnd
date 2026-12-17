import { startTransition } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getGoogleClientId, shouldUseMocks } from './services/api';
import Navbar from './components/Navbar';
import ConnectionBanner from './components/ConnectionBanner';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Organisations from './pages/Organisations';
import OrganisationServices from './pages/OrganisationServices';
import CustomerDashboard from './pages/CustomerDashboard';
import MyTickets from './pages/MyTickets';
import TicketStatus from './pages/TicketStatus';
import StaffDashboard from './pages/StaffDashboard';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';

function LegacyTicketRedirect() {
  const { ticketId } = useParams();
  return <Navigate to={`/customer/tickets/${ticketId}`} replace />;
}

function AppContent() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    navigate('/', { replace: true });
    startTransition(() => {
      logout();
    });
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} onLogout={handleLogout} />
      <ConnectionBanner />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/organisations" element={<Organisations />} />
          <Route path="/organisations/:id" element={<OrganisationServices />} />

          {/* Customer routes */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/my-tickets"
            element={
              <ProtectedRoute>
                <MyTickets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/tickets/:id"
            element={
              <ProtectedRoute>
                <TicketStatus />
              </ProtectedRoute>
            }
          />
          <Route path="/tickets/:ticketId" element={<LegacyTicketRedirect />} />

          {/* Staff routes */}
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/queues/:serviceId"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard initialTab="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/services"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard initialTab="services" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/counters"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard initialTab="counters" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard initialTab="staff" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard initialTab="analytics" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const googleClientId = getGoogleClientId();
  const enableGoogleProvider = Boolean(googleClientId) || shouldUseMocks();

  const content = (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );

  if (!enableGoogleProvider) {
    return content;
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId || 'mock-client-id'}>
      {content}
    </GoogleOAuthProvider>
  );
}
