import { render, screen } from '@testing-library/react';
import App from '../App';

test('renders QueueLess heading', () => {
  render(<App />);
  expect(screen.getByText(/QueueLess/i)).toBeInTheDocument();
});