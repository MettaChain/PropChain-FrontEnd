import React from 'react';
import { render, screen } from '@testing-library/react';
import VerificationBadge from '@/components/property/VerificationBadge';

describe('VerificationBadge', () => {
  it('shows a verified label when verified', () => {
    render(<VerificationBadge verified />);

    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('includes the verification date when provided', () => {
    const verifiedAt = '2024-03-15T12:00:00.000Z';
    render(<VerificationBadge verified verifiedAt={verifiedAt} />);

    expect(
      screen.getByText(`Verified • ${new Date(verifiedAt).toLocaleDateString()}`),
    ).toBeInTheDocument();
  });

  it('shows a pending state when not verified', () => {
    render(<VerificationBadge verified={false} />);

    expect(screen.getByText('Pending Verification')).toBeInTheDocument();
    expect(screen.queryByText('Verified')).not.toBeInTheDocument();
  });
});
