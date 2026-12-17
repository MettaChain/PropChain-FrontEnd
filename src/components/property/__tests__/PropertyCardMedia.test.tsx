import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  PROPERTY_CARD_IMAGE_SIZES,
  PropertyCardMedia,
} from '@/components/property/PropertyCardMedia';

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({
    fill,
    priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => (
    <img {...props} data-fill={fill ? 'true' : 'false'} data-priority={priority ? 'true' : 'false'} />
  ),
}));

describe('PropertyCardMedia', () => {
  it('reserves its box and fills it with the image', () => {
    render(<PropertyCardMedia src="/house.jpg" alt="Sunset Villa" className="h-56 w-full" />);

    const box = screen.getByTestId('property-card-media');
    expect(box).toHaveClass('relative', 'overflow-hidden', 'h-56', 'w-full');

    const img = screen.getByRole('img', { name: 'Sunset Villa' });
    expect(img).toHaveAttribute('src', '/house.jpg');
    expect(img).toHaveAttribute('data-fill', 'true');
    expect(img).toHaveAttribute('sizes', PROPERTY_CARD_IMAGE_SIZES);
  });

  it('shows a skeleton until the image loads', () => {
    render(<PropertyCardMedia src="/house.jpg" alt="Sunset Villa" className="h-56" />);
    const box = screen.getByTestId('property-card-media');

    expect(box).toHaveAttribute('data-status', 'loading');
    expect(box.querySelector('.animate-pulse')).not.toBeNull();

    fireEvent.load(screen.getByRole('img', { name: 'Sunset Villa' }));

    expect(box).toHaveAttribute('data-status', 'loaded');
    expect(box.querySelector('.animate-pulse')).toBeNull();
  });

  it.each([undefined, null, '', '   '])('renders a same-size placeholder for src=%p', (src) => {
    render(<PropertyCardMedia src={src} alt="Sunset Villa" className="h-56 w-full" />);

    const box = screen.getByTestId('property-card-media');
    expect(box).toHaveClass('h-56', 'w-full');
    expect(box).toHaveAttribute('data-status', 'placeholder');
    // The placeholder keeps the accessible name of the image.
    expect(screen.getByRole('img', { name: 'Sunset Villa' }).tagName).toBe('DIV');
  });

  it('swaps a broken image for the placeholder', () => {
    render(<PropertyCardMedia src="/broken.jpg" alt="Sunset Villa" className="h-56" />);

    fireEvent.error(screen.getByRole('img', { name: 'Sunset Villa' }));

    expect(screen.getByTestId('property-card-media')).toHaveAttribute('data-status', 'placeholder');
    expect(screen.getByRole('img', { name: 'Sunset Villa' }).tagName).toBe('DIV');
  });

  it('starts loading again when the URL changes', () => {
    const { rerender } = render(<PropertyCardMedia src="/a.jpg" alt="Villa" className="h-56" />);
    fireEvent.error(screen.getByRole('img', { name: 'Villa' }));
    expect(screen.getByTestId('property-card-media')).toHaveAttribute('data-status', 'placeholder');

    rerender(<PropertyCardMedia src="/b.jpg" alt="Villa" className="h-56" />);
    expect(screen.getByTestId('property-card-media')).toHaveAttribute('data-status', 'loading');
    expect(screen.getByRole('img', { name: 'Villa' })).toHaveAttribute('src', '/b.jpg');
  });

  it('supports an aspect ratio instead of a fixed height', () => {
    render(<PropertyCardMedia src="/house.jpg" alt="Villa" aspectRatio="4 / 3" />);
    // jsdom's CSSOM doesn't know `aspect-ratio`, so toHaveStyle can't see it;
    // read the value React assigned instead.
    const box = screen.getByTestId('property-card-media');
    expect((box.style as unknown as Record<string, string>).aspectRatio).toBe('4 / 3');
  });

  it('renders overlays on top of the image', () => {
    render(
      <PropertyCardMedia src="/house.jpg" alt="Villa" className="h-56">
        <span>Featured</span>
      </PropertyCardMedia>,
    );
    expect(screen.getByTestId('property-card-media')).toHaveTextContent('Featured');
  });
});
