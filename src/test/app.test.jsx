import { render, screen } from '@testing-library/react';
import App from '../App';

test('renders QueueLess SaaS landing page with hero, steps, and role cards', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /Zero Waiting Rooms\. Instant Turn Tracking\./i })
  ).toBeInTheDocument();
  expect(screen.getByText(/From Check-In to Counter in 3 Steps/i)).toBeInTheDocument();
  expect(screen.getByText(/One Connected System for Visitors & Teams/i)).toBeInTheDocument();
});
