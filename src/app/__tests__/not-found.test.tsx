import React from 'react';
import { render, screen } from '@testing-library/react';

// Mock next/link as a simple anchor component
jest.mock('next/link', () => {
  const MockLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Home: () => <div data-testid="icon-home" />,
  Search: () => <div data-testid="icon-search" />,
  Map: () => <div data-testid="icon-map" />,
  HelpCircle: () => <div data-testid="icon-help-circle" />,
}));

// Mock Button component
jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    asChild,
    ...props
  }: React.PropsWithChildren<{ asChild?: boolean; [key: string]: unknown }>) => {
    if (asChild && React.isValidElement(children)) {
      return children;
    }
    return <button {...props}>{children}</button>;
  },
}));

import NotFound from '../not-found';

describe('NotFound page (404)', () => {
  beforeEach(() => {
    render(<NotFound />);
  });

  it('renders the 404 heading', () => {
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('renders the branded off-market message', () => {
    expect(
      screen.getByText("Oops! This property seems to be off-market."),
    ).toBeInTheDocument();
  });

  it('renders the Home navigation card with correct link', () => {
    const homeLinks = screen.getAllByRole('link').filter(
      (link) => link.getAttribute('href') === '/',
    );
    expect(homeLinks.length).toBeGreaterThan(0);
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  it('renders the Search Properties navigation card', () => {
    expect(screen.getByText('Search Properties')).toBeInTheDocument();
  });

  it('renders the Secondary Market navigation card with correct link', () => {
    const secondaryLinks = screen.getAllByRole('link').filter(
      (link) => link.getAttribute('href') === '/secondary-market',
    );
    expect(secondaryLinks.length).toBeGreaterThan(0);
    expect(screen.getByText('Secondary Market')).toBeInTheDocument();
  });

  it('renders the Browse Listings CTA button linking to /properties', () => {
    expect(screen.getByText('Browse Listings')).toBeInTheDocument();
    const browseLink = screen.getAllByRole('link').find(
      (link) => link.getAttribute('href') === '/properties',
    );
    expect(browseLink).toBeDefined();
  });

  it('renders the API Documentation CTA button linking to /developers', () => {
    expect(screen.getByText('API Documentation')).toBeInTheDocument();
    const apiLink = screen.getAllByRole('link').find(
      (link) => link.getAttribute('href') === '/developers',
    );
    expect(apiLink).toBeDefined();
  });

  it('renders navigation icons', () => {
    expect(screen.getByTestId('icon-home')).toBeInTheDocument();
    expect(screen.getByTestId('icon-search')).toBeInTheDocument();
    expect(screen.getByTestId('icon-map')).toBeInTheDocument();
    expect(screen.getByTestId('icon-help-circle')).toBeInTheDocument();
  });
});
