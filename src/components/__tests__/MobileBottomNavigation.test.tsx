import { render, screen } from '@testing-library/react';
import { MobileBottomNavigation } from '@/components/MobileBottomNavigation';

jest.mock('next/navigation', () => ({
  usePathname: () => '/properties',
}));

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => true,
}));

describe('MobileBottomNavigation', () => {
  it('provides touch-sized links and marks the active page', () => {
    render(<MobileBottomNavigation />);

    const propertiesLink = screen.getByRole('link', { name: 'Properties' });
    expect(propertiesLink).toHaveClass('min-h-11', 'touch-manipulation');
    expect(propertiesLink).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('navigation', { name: 'Primary mobile navigation' }),
    ).toBeInTheDocument();
  });
});
