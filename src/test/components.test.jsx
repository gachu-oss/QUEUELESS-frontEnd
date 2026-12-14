import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Button from '../components/Button';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';
import Navbar from '../components/Navbar';

test('Button renders label and handles click', () => {
  const handleClick = vi.fn();
  render(<Button onClick={handleClick}>Join Queue</Button>);
  fireEvent.click(screen.getByText('Join Queue'));
  expect(handleClick).toHaveBeenCalledTimes(1);
});

test('Card, Badge, Loading, and ErrorBanner render and handle empty states', () => {
  const { rerender } = render(
    <div>
      <Card>Inside Card</Card>
      <Badge status="CALLED" />
      <Badge status="UNKNOWN" />
      <Loading />
      <ErrorBanner message="Something went wrong" />
    </div>
  );

  expect(screen.getByText('Inside Card')).toBeInTheDocument();
  expect(screen.getByText('CALLED')).toBeInTheDocument();
  expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');

  rerender(<ErrorBanner message="" />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('Navbar adapts to logged-out, staff, admin, and mobile menu states', () => {
  const onLogout = vi.fn();
  const { rerender } = render(
    <MemoryRouter>
      <Navbar user={null} onLogout={onLogout} />
    </MemoryRouter>
  );
  expect(screen.getByText('Sign In')).toBeInTheDocument();

  // Open mobile menu
  fireEvent.click(screen.getByText('Menu'));
  expect(screen.getByText('Close')).toBeInTheDocument();

  // Switch to STAFF user
  rerender(
    <MemoryRouter>
      <Navbar user={{ name: 'Brian', role: 'STAFF' }} onLogout={onLogout} />
    </MemoryRouter>
  );
  expect(screen.getAllByText('Staff Queue').length).toBeGreaterThan(0);

  // Switch to ADMIN user and click Logout
  rerender(
    <MemoryRouter>
      <Navbar user={{ name: 'Grace', role: 'ADMIN' }} onLogout={onLogout} />
    </MemoryRouter>
  );
  expect(screen.getAllByText('Admin').length).toBeGreaterThan(0);
  fireEvent.click(screen.getAllByText('Logout')[0]);
  expect(onLogout).toHaveBeenCalledTimes(1);
});
