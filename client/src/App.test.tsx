import { render, screen } from '@testing-library/react';
import App from './App';

test('renders testing automation agent', () => {
  render(<App />);
  const linkElement = screen.getByText(/testing automation agent/i);
  expect(linkElement).toBeInTheDocument();
});