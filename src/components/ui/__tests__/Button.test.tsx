import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, buttonVariants } from '../Button';

describe('Button (#1564)', () => {
  it('renders a default button', () => {
    render(<Button>Submit</Button>);

    const button = screen.getByRole('button', { name: 'Submit' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('data-variant', 'default');
    expect(button).toHaveAttribute('data-size', 'default');
  });

  it('renders all variants without crashing', () => {
    for (const variant of [
      'default',
      'destructive',
      'outline',
      'secondary',
      'ghost',
      'link',
    ] as const) {
      render(<Button variant={variant}>{variant}</Button>);
      expect(screen.getByRole('button', { name: variant })).toBeInTheDocument();
    }
  });

  it('renders all sizes without crashing', () => {
    for (const size of ['default', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg'] as const) {
      render(<Button size={size}>{size}</Button>);
      expect(screen.getByRole('button', { name: size })).toBeInTheDocument();
    }
  });

  it('applies a custom className', () => {
    render(<Button className="custom-class">Custom</Button>);
    expect(screen.getByRole('button', { name: 'Custom' })).toHaveClass(
      'custom-class',
    );
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByRole('button', { name: 'Click me' }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is passed', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled();
  });

  it('renders as an anchor when asChild is used with a link', () => {
    render(
      <Button asChild>
        <a href="/properties">Properties</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Properties' });
    expect(link).toHaveAttribute('data-slot', 'button');
    expect(link).toHaveAttribute('href', '/properties');
  });

  it('buttonVariants produces deterministic class names', () => {
    expect(buttonVariants({ variant: 'destructive' })).toContain(
      'bg-destructive',
    );
    expect(buttonVariants({ size: 'lg' })).toContain('h-10');
  });
});
