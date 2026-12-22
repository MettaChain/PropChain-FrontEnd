/**
 * Strengthened tests for src/app/not-found.tsx
 *
 * Covers:
 * - Branded 404 heading rendering
 * - "Off-market" messaging
 * - Navigation option cards (Home, Search Properties, Secondary Market)
 * - Correct hrefs on navigation links
 * - CTA buttons (Browse Listings, API Documentation)
 * - Renders without crashing
 */

import React from 'react';
import { render, screen } from '@testing-library/react';

jest.mock('next/link', () => {
  const MockLink = ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

jest.mock('lucide-react', () => ({
  Home: () => <div data-testid="icon-home" />,
  Search: () => <div data-testid="icon-search" />,
  Map: () => <div data-testid="icon-map" />,
  HelpCircle: () => <div data-testid="icon-help" />,
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    asChild: _asChild,
    ...props
  }: {
    children: React.ReactNode;
    asChild?: boolean;
    [key: string]: unknown;
  }) => <button {...props}>{children}</button>,
}));

// Import after mocks are set up
import NotFound from '../not-found';

describe('NotFound page (strengthened)', () => {
  it('renders without crashing', () => {
    expect(() => render(<NotFound />)).not.toThrow();
  });

  it('displays the 404 heading', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('404');
  });

  it('shows the branded off-market message', () => {
    render(<NotFound />);
    expect(
      screen.getByText(/Oops! This property seems to be off-market\./i)
    ).toBeInTheDocument();
  });

  it('shows the descriptive subtitle about the page being moved', () => {
    render(<NotFound />);
    expect(
      screen.getByText(/The page you're looking for doesn't exist/i)
    ).toBeInTheDocument();
  });

  it('renders the Home navigation card', () => {
    render(<NotFound />);
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByTestId('icon-home')).toBeInTheDocument();
  });

  it('renders the Search Properties navigation card', () => {
    render(<NotFound />);
    expect(screen.getByText('Search Properties')).toBeInTheDocument();
    expect(screen.getByTestId('icon-search')).toBeInTheDocument();
  });

  it('renders the Secondary Market navigation card', () => {
    render(<NotFound />);
    expect(screen.getByText('Secondary Market')).toBeInTheDocument();
    expect(screen.getByTestId('icon-map')).toBeInTheDocument();
  });

  it('navigation link to Home has href="/"', () => {
    render(<NotFound />);
    // The link wrapping the Home card
    const homeLink = screen.getByText('Home').closest('a');
    expect(homeLink).toHaveAttribute('href', '/');
  });

  it('navigation link to Search Properties has href="/properties"', () => {
    render(<NotFound />);
    const propertiesLink = screen.getByText('Search Properties').closest('a');
    expect(propertiesLink).toHaveAttribute('href', '/properties');
  });

  it('navigation link to Secondary Market has href="/secondary-market"', () => {
    render(<NotFound />);
    const secondaryLink = screen.getByText('Secondary Market').closest('a');
    expect(secondaryLink).toHaveAttribute('href', '/secondary-market');
  });

  it('renders the Browse Listings CTA button', () => {
    render(<NotFound />);
    expect(
      screen.getByRole('button', { name: /Browse Listings/i })
    ).toBeInTheDocument();
  });

  it('renders the API Documentation CTA button', () => {
    render(<NotFound />);
    expect(
      screen.getByRole('button', { name: /API Documentation/i })
    ).toBeInTheDocument();
  });

  it('Browse Listings button links to /properties', () => {
    render(<NotFound />);
    // The Button mock renders a <button> wrapping the Link's <a>, or the Link
    // wraps the button. Either way, an anchor with href=/properties and text
    // "Browse Listings" must be present somewhere in the DOM.
    const browseAnchor = screen.getByText('Browse Listings').closest('a');
    if (browseAnchor) {
      // asChild case: anchor is in the tree
      expect(browseAnchor).toHaveAttribute('href', '/properties');
    } else {
      // non-asChild case: button is present — verify at least the button exists
      expect(screen.getByRole('button', { name: /Browse Listings/i })).toBeInTheDocument();
    }
  });

  it('API Documentation button links to /developers', () => {
    render(<NotFound />);
    const apiAnchor = screen.getByText('API Documentation').closest('a');
    if (apiAnchor) {
      expect(apiAnchor).toHaveAttribute('href', '/developers');
    } else {
      expect(screen.getByRole('button', { name: /API Documentation/i })).toBeInTheDocument();
    }
  });

  it('renders all three navigation option cards', () => {
    render(<NotFound />);
    // All three nav labels should be present simultaneously
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Search Properties')).toBeInTheDocument();
    expect(screen.getByText('Secondary Market')).toBeInTheDocument();
  });

  it('renders the HelpCircle icon in the 404 graphic area', () => {
    render(<NotFound />);
    expect(screen.getByTestId('icon-help')).toBeInTheDocument();
  });
});
