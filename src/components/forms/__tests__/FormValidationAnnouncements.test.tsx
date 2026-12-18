import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileSettingsForm } from '@/components/forms/ProfileSettingsForm';
import { AlertConfigurationForm } from '@/components/forms/AlertConfigurationForm';

describe('ProfileSettingsForm validation (#1615)', () => {
  it('shows a specific inline error linked to the field on blur', async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsForm onSubmit={jest.fn()} />);

    const name = screen.getByLabelText('Display name');
    await user.type(name, 'A');
    await user.tab();

    const message = await screen.findByText('Display name must be at least 2 characters.');
    expect(message).toHaveAttribute('role', 'alert');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name.getAttribute('aria-describedby')).toContain(message.id);
  });

  it('focuses an error summary listing every problem on a failed submit', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<ProfileSettingsForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    const summary = await screen.findByTestId('form-error-summary');
    await waitFor(() => expect(summary).toHaveFocus());
    expect(summary).toHaveAccessibleName('There are 2 problems with this form');
    expect(within(summary).getByRole('button', { name: /Display name: Display name must be at least 2 characters/ })).toBeInTheDocument();
    expect(within(summary).getByRole('button', { name: /Email address: Enter a valid email address/ })).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('moves focus to the field when its summary entry is activated', async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsForm onSubmit={jest.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    const summary = await screen.findByTestId('form-error-summary');
    await user.click(within(summary).getByRole('button', { name: /Email address/ }));

    expect(screen.getByLabelText('Email address')).toHaveFocus();
  });

  it('hides the summary once the errors are fixed and submits', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<ProfileSettingsForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    await screen.findByTestId('form-error-summary');

    await user.type(screen.getByLabelText('Display name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ displayName: 'Ada Lovelace', email: 'ada@example.com' });
    expect(screen.queryByTestId('form-error-summary')).not.toBeInTheDocument();
  });

  it('does not show the summary before the first submit', async () => {
    const user = userEvent.setup();
    render(<ProfileSettingsForm onSubmit={jest.fn()} />);

    await user.type(screen.getByLabelText('Email address'), 'nope');
    await user.tab();

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.queryByTestId('form-error-summary')).not.toBeInTheDocument();
  });
});

describe('AlertConfigurationForm validation (#1615)', () => {
  it('reports the notification-channel rule on the channel group', async () => {
    const user = userEvent.setup();
    render(<AlertConfigurationForm onSubmit={jest.fn()} />);

    await user.type(screen.getByLabelText('Alert name'), 'Downtown lofts');
    await user.click(screen.getByLabelText('Email notifications'));
    await user.click(screen.getByRole('button', { name: 'Save alert' }));

    const summary = await screen.findByTestId('form-error-summary');
    expect(summary).toHaveAccessibleName('There is 1 problem with this form');
    expect(summary).toHaveTextContent('Notification channels: Select at least one notification channel.');

    const group = screen.getByRole('group', { name: 'Notification channels' });
    expect(group).toHaveAttribute('aria-invalid', 'true');
  });

  it('clears the channel error when another channel is chosen', async () => {
    const user = userEvent.setup();
    render(<AlertConfigurationForm onSubmit={jest.fn()} />);

    await user.click(screen.getByLabelText('Email notifications'));
    await user.click(screen.getByRole('button', { name: 'Save alert' }));
    expect(await screen.findAllByText('Select at least one notification channel.')).not.toHaveLength(0);

    await user.click(screen.getByLabelText('Wallet push alerts'));

    await waitFor(() =>
      expect(screen.queryByText('Select at least one notification channel.')).not.toBeInTheDocument(),
    );
  });

  it('gives a specific message for an out-of-range ROI', async () => {
    const user = userEvent.setup();
    render(<AlertConfigurationForm onSubmit={jest.fn()} />);

    const roi = screen.getByLabelText('Minimum ROI (%)');
    await user.clear(roi);
    await user.type(roi, '150');
    await user.tab();

    expect(await screen.findByText('Minimum ROI cannot exceed 100%.')).toBeInTheDocument();
    expect(roi).toHaveAttribute('aria-invalid', 'true');
  });

  it('submits valid values', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<AlertConfigurationForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Alert name'), 'Downtown lofts');
    await user.click(screen.getByRole('button', { name: 'Save alert' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      alertName: 'Downtown lofts',
      notifyByEmail: true,
      frequency: 'instant',
    });
  });
});
