import React from 'react';
import { render, screen } from '@testing-library/react';
import { GasPriceBanner } from '@/components/GasPriceBanner';
import { useGasPrice } from '@/hooks/useGasPrice';
import { useGasPriceStore } from '@/store/gasPriceStore';

jest.mock('@/hooks/useGasPrice', () => ({
  useGasPrice: jest.fn(),
}));

jest.mock('@/store/gasPriceStore', () => ({
  useGasPriceStore: jest.fn(),
}));

const mockUseGasPrice = useGasPrice as jest.MockedFunction<typeof useGasPrice>;
const mockUseGasPriceStore = useGasPriceStore as unknown as jest.Mock;

describe('GasPriceBanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing when gas price is unavailable', () => {
    mockUseGasPriceStore.mockReturnValue({
      gasPrice: null,
      gasPriceThreshold: 20,
    });

    const { container } = render(<GasPriceBanner />);

    expect(container).toBeEmptyDOMElement();
    expect(mockUseGasPrice).toHaveBeenCalled();
  });

  it('renders nothing when gas price is at or below the threshold', () => {
    mockUseGasPriceStore.mockReturnValue({
      gasPrice: 20,
      gasPriceThreshold: 20,
    });

    const { container } = render(<GasPriceBanner />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a warning when gas price exceeds the threshold', () => {
    mockUseGasPriceStore.mockReturnValue({
      gasPrice: 42,
      gasPriceThreshold: 20,
    });

    render(<GasPriceBanner />);

    expect(
      screen.getByText(
        /High gas price warning: The current gas price is 42 Gwei, which is above your threshold of 20 Gwei\./i
      )
    ).toBeInTheDocument();
  });

  it('includes the current gas price and threshold in the message', () => {
    mockUseGasPriceStore.mockReturnValue({
      gasPrice: 99,
      gasPriceThreshold: 50,
    });

    render(<GasPriceBanner />);

    const banner = screen.getByText(/High gas price warning/i);
    expect(banner).toHaveTextContent('99 Gwei');
    expect(banner).toHaveTextContent('50 Gwei');
  });

  it('invokes the gas price hook to keep data fresh', () => {
    mockUseGasPriceStore.mockReturnValue({
      gasPrice: null,
      gasPriceThreshold: 20,
    });

    render(<GasPriceBanner />);

    expect(mockUseGasPrice).toHaveBeenCalled();
  });
});
