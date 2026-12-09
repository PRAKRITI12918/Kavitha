// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useOutletContext } from 'react-router';
import StudioLayout from './StudioLayout.jsx';
import Header from './Header.jsx';

const originalMatchMedia = window.matchMedia;

function installViewportMatchMedia(initialDesktop) {
  let matchesDesktop = initialDesktop;
  const listeners = new Set();

  window.matchMedia = vi.fn().mockImplementation((query) => ({
    get matches() {
      return query === '(min-width: 1024px)' ? matchesDesktop : false;
    },
    media: query,
    addEventListener: (_type, cb) => listeners.add(cb),
    removeEventListener: (_type, cb) => listeners.delete(cb),
  }));

  return {
    setDesktop(nextDesktop) {
      matchesDesktop = nextDesktop;
      listeners.forEach((cb) => cb({ matches: nextDesktop }));
    },
  };
}

function DummyPage({ title = 'Page' }) {
  const { openMobileNav } = useOutletContext();
  return (
    <div>
      <Header title={title} onMenuClick={openMobileNav} />
      <main className="p-4">
        <button type="button">Page Action Button</button>
      </main>
    </div>
  );
}

function renderLayout(initialEntries = ['/']) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <StudioLayout />,
        children: [
          { index: true, element: <DummyPage title="Writing Desk" /> },
          { path: 'blogs', element: <DummyPage title="Library" /> },
          { path: 'blogs/new', element: <DummyPage title="New Blog" /> },
          { path: 'thoughts', element: <DummyPage title="Thought Collection" /> },
          { path: 'settings', element: <DummyPage title="Settings" /> },
        ],
      },
    ],
    { initialEntries }
  );
  return render(<RouterProvider router={router} />);
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
  vi.restoreAllMocks();
});

describe('Mobile Sidebar drawer accessibility & focus management', () => {
  it('marks the closed mobile drawer inert/inaccessible and sets aria-expanded/aria-controls on trigger', async () => {
    installViewportMatchMedia(false);
    const user = userEvent.setup();
    renderLayout();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    const aside = document.getElementById('studio-primary-sidebar');

    expect(aside).toBeInTheDocument();
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveAttribute('aria-controls', 'studio-primary-sidebar');
    expect(aside).toHaveAttribute('inert');
    expect(aside).toHaveAttribute('aria-hidden', 'true');

    // Keyboard Tab goes directly to Page Action Button, skipping closed mobile drawer links
    menuButton.focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Page Action Button' })).toHaveFocus();
  });

  it('moves focus into mobile drawer on open, traps Tab, closes on Escape, and restores focus to trigger', async () => {
    installViewportMatchMedia(false);
    const user = userEvent.setup();
    renderLayout();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    const pageActionBtn = screen.getByRole('button', { name: 'Page Action Button' });
    menuButton.focus();
    await user.click(menuButton);

    const aside = document.getElementById('studio-primary-sidebar');
    const closeButton = screen.getByRole('button', { name: 'Close navigation menu' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(aside).not.toHaveAttribute('inert');
    expect(aside).not.toHaveAttribute('aria-hidden');
    expect(closeButton).toHaveFocus();

    // Shift+Tab from Close moves to brand Home link (first focusable item in drawer)
    await user.tab({ shift: true });
    expect(
      screen.getByRole('link', { name: 'Kavitha Personal Writing Studio Home' })
    ).toHaveFocus();

    // Shift+Tab from first item wraps to last link (Settings) inside drawer, never reaching Page Action Button
    await user.tab({ shift: true });
    expect(screen.getByRole('link', { name: /^Settings$/i })).toHaveFocus();
    expect(pageActionBtn).not.toHaveFocus();

    // Tab forward from Settings wraps back to first item inside drawer
    await user.tab();
    expect(
      screen.getByRole('link', { name: 'Kavitha Personal Writing Studio Home' })
    ).toHaveFocus();

    // Escape closes the drawer, marks it inert again, and returns focus to menu trigger
    await user.keyboard('{Escape}');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(aside).toHaveAttribute('inert');
    expect(aside).toHaveAttribute('aria-hidden', 'true');
    expect(menuButton).toHaveFocus();
  });

  it('closes drawer and restores focus when Close navigation menu button is clicked', async () => {
    installViewportMatchMedia(false);
    const user = userEvent.setup();
    renderLayout();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(menuButton);

    const closeButton = screen.getByRole('button', { name: 'Close navigation menu' });
    expect(closeButton).toHaveFocus();

    await user.click(closeButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveFocus();
  });

  it('navigates cleanly and closes drawer when clicking a drawer link on mobile', async () => {
    installViewportMatchMedia(false);
    const user = userEvent.setup();
    renderLayout();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(menuButton);

    await user.click(screen.getByRole('link', { name: /Writing Library/i }));

    expect(await screen.findByRole('heading', { name: 'Library' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('keeps sidebar accessible on desktop (>= 1024px) and reacts to viewport changes', () => {
    const viewport = installViewportMatchMedia(true);
    renderLayout();

    const aside = document.getElementById('studio-primary-sidebar');
    expect(aside).not.toHaveAttribute('inert');
    expect(aside).not.toHaveAttribute('aria-hidden');
    expect(screen.getByRole('link', { name: /^Settings$/i })).toBeVisible();

    act(() => {
      viewport.setDesktop(false);
    });
    expect(aside).toHaveAttribute('inert');
    expect(aside).toHaveAttribute('aria-hidden', 'true');

    act(() => {
      viewport.setDesktop(true);
    });
    expect(aside).not.toHaveAttribute('inert');
    expect(aside).not.toHaveAttribute('aria-hidden');
  });
});
