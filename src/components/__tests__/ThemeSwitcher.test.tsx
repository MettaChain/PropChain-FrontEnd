import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { ThemeProvider } from '@/components/ThemeProvider';
import { GlobalThemeToggle } from '@/components/GlobalThemeToggle';

// Use the Node server renderer because the browser build needs Web globals
// (MessageChannel, TextEncoder) that jsdom does not expose.
const { renderToString } = require('react-dom/server.node') as typeof import('react-dom/server');

jest.mock('next-themes', () => ({
  useTheme: jest.fn(),
  ThemeProvider: jest.fn(({ children }: { children: React.ReactNode }) => (
    <div data-testid="next-themes-provider">{children}</div>
  )),
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    variant,
    size,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => (
    <button type="button" data-variant={variant} data-size={size} {...props}>
      {children}
    </button>
  ),
}));

const { useTheme, ThemeProvider: NextThemesProvider } = jest.requireMock(
  'next-themes'
) as {
  useTheme: jest.Mock;
  ThemeProvider: jest.Mock;
};

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders a stable placeholder on the server so hydration cannot mismatch', () => {
    useTheme.mockReturnValue({ resolvedTheme: 'dark', setTheme: jest.fn() });

    const markup = renderToString(<ThemeSwitcher />);

    expect(markup).toContain('shrink-0');
    expect(markup).toContain('h-8 w-20');
    expect(markup).not.toContain('theme-switcher');
    expect(markup).not.toContain('Light');
    expect(markup).not.toContain('Dark');
  });

  it('renders an icon placeholder shape for the icon size on the server', () => {
    useTheme.mockReturnValue({ resolvedTheme: 'light', setTheme: jest.fn() });

    const markup = renderToString(<ThemeSwitcher size="icon" />);

    expect(markup).toContain('h-11 w-11');
    expect(markup).not.toContain('theme-switcher');
  });

  it('shows light mode affordance and switches to dark theme', () => {
    const setTheme = jest.fn();
    useTheme.mockReturnValue({ resolvedTheme: 'light', setTheme });

    render(<ThemeSwitcher />);

    const button = screen.getByTestId('theme-switcher');
    expect(button).toHaveAttribute('aria-label', 'Switch to dark mode');
    expect(button).toHaveAttribute('title', 'Switch to dark mode');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveTextContent('Dark');

    fireEvent.click(button);
    expect(setTheme).toHaveBeenCalledWith('dark');
    expect(setTheme).toHaveBeenCalledTimes(1);
  });

  it('shows dark mode affordance and switches to light theme', () => {
    const setTheme = jest.fn();
    useTheme.mockReturnValue({ resolvedTheme: 'dark', setTheme });

    render(<ThemeSwitcher />);

    const button = screen.getByTestId('theme-switcher');
    expect(button).toHaveAttribute('aria-label', 'Switch to light mode');
    expect(button).toHaveAttribute('title', 'Switch to light mode');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveTextContent('Light');

    fireEvent.click(button);
    expect(setTheme).toHaveBeenCalledWith('light');
    expect(setTheme).toHaveBeenCalledTimes(1);
  });

  it('treats an unresolved theme as light mode', () => {
    const setTheme = jest.fn();
    useTheme.mockReturnValue({ resolvedTheme: undefined, setTheme });

    render(<ThemeSwitcher />);

    const button = screen.getByTestId('theme-switcher');
    expect(button).toHaveTextContent('Dark');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(setTheme).toHaveBeenCalledWith('dark');
  });

  it('hides the text label and forwards props for icon size', () => {
    useTheme.mockReturnValue({ resolvedTheme: 'dark', setTheme: jest.fn() });

    render(<ThemeSwitcher size="icon" className="custom-class" />);

    const button = screen.getByTestId('theme-switcher');
    expect(button).toHaveAttribute('data-size', 'icon');
    expect(button).toHaveClass('custom-class');
    expect(button).not.toHaveTextContent('Light');
    expect(button).toHaveAttribute('aria-label', 'Switch to light mode');
  });
});

describe('ThemeProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('configures persisted theme state with hydration-safe attributes', () => {
    render(
      <ThemeProvider>
        <span>child content</span>
      </ThemeProvider>
    );

    expect(NextThemesProvider).toHaveBeenCalledTimes(1);
    const props = NextThemesProvider.mock.calls[0][0];
    expect(props).toMatchObject({
      attribute: 'class',
      defaultTheme: 'system',
      enableSystem: true,
      storageKey: 'theme',
      disableTransitionOnChange: true,
    });
    expect(screen.getByText('child content')).toBeInTheDocument();
  });
});

describe('GlobalThemeToggle', () => {
  it('renders an icon-only theme switcher inside the floating wrapper', () => {
    useTheme.mockReturnValue({ resolvedTheme: 'light', setTheme: jest.fn() });

    const { container } = render(<GlobalThemeToggle />);

    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass('fixed');
    const button = screen.getByTestId('theme-switcher');
    expect(button).toHaveAttribute('data-size', 'icon');
    expect(button).toHaveClass('rounded-full');
    expect(button).not.toHaveTextContent('Dark');
  });
});
