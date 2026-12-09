// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { Component } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, Link } from 'react-router';
import LazyRoute from './LazyRoute.jsx';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

class ParentErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return <div data-testid="parent-error">{this.state.error.message}</div>;
    }
    return this.props.children;
  }
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LazyRoute', () => {
  it('shows LoadingState while chunk import is pending, then renders the loaded page', async () => {
    const pending = deferred();
    const load = vi.fn().mockReturnValue(pending.promise);

    render(
      <MemoryRouter initialEntries={['/lazy']}>
        <Routes>
          <Route path="/lazy" element={<LazyRoute load={load} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');

    pending.resolve({
      default: function LoadedPage() {
        return <div>Loaded content</div>;
      },
    });

    expect(await screen.findByText('Loaded content')).toBeInTheDocument();
  });

  it('retries once in place on first Try again, and calls reload if the second attempt also fails', async () => {
    const reload = vi.fn();
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockRejectedValueOnce(new Error('Still offline'));

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/lazy']}>
        <Routes>
          <Route path="/lazy" element={<LazyRoute load={load} reload={reload} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load page');
    expect(load).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();

    // First Try again re-imports in place with a fresh lazy instance.
    await user.click(screen.getByRole('button', { name: /Try again/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load page');
    expect(load).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();

    // Second failure triggers reload() on next Try again without calling load() again.
    await user.click(screen.getByRole('button', { name: /Try again/i }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
  });

  it('recovers on first Try again when re-import succeeds', async () => {
    const reload = vi.fn();
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Transient failure'))
      .mockResolvedValueOnce({
        default: function RecoveredPage() {
          return <div>Recovered page</div>;
        },
      });

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/lazy']}>
        <Routes>
          <Route path="/lazy" element={<LazyRoute load={load} reload={reload} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load page');

    await user.click(screen.getByRole('button', { name: /Try again/i }));
    expect(await screen.findByText('Recovered page')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it('rethrows non-chunk render errors unchanged instead of showing chunk-load ErrorState', async () => {
    const load = vi.fn().mockResolvedValue({
      default: function BrokenPage() {
        throw new Error('Unexpected render crash');
      },
    });

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/broken']}>
        <ParentErrorBoundary>
          <Routes>
            <Route path="/broken" element={<LazyRoute load={load} />} />
          </Routes>
        </ParentErrorBoundary>
      </MemoryRouter>
    );

    expect(await screen.findByTestId('parent-error')).toHaveTextContent('Unexpected render crash');
    expect(screen.queryByText('Could not load page')).not.toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });

  it('clears chunk-load error when navigating to another route', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('Chunk missing'));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/lazy']}>
        <Link to="/other">Go other</Link>
        <Routes>
          <Route path="/lazy" element={<LazyRoute load={load} />} />
          <Route path="/other" element={<div>Other route</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load page');
    await user.click(screen.getByRole('link', { name: 'Go other' }));
    expect(await screen.findByText('Other route')).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });
});
