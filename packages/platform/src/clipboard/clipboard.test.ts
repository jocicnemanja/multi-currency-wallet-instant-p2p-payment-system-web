import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyTextToClipboard } from './clipboard';

function createMockDocument(execCommand?: (command: string) => boolean) {
  const textarea = {
    value: '',
    style: { position: '', opacity: '' },
    setAttribute: vi.fn(),
    select: vi.fn(),
  };
  const body = {
    appendChild: vi.fn(),
    removeChild: vi.fn(),
  };
  const documentMock = {
    createElement: vi.fn(() => textarea),
    body,
    execCommand,
  };
  return { textarea, body, documentMock };
}

describe('copyTextToClipboard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('writes text using navigator.clipboard when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    await expect(copyTextToClipboard('https://example.test/transactions?currency=EUR')).resolves.toBe(
      true,
    );
    expect(writeText).toHaveBeenCalledWith('https://example.test/transactions?currency=EUR');
  });

  it('returns false gracefully when clipboard fails and document is unavailable', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('document', undefined);

    await expect(copyTextToClipboard('https://example.test')).resolves.toBe(false);
  });

  it('falls back to a hidden textarea and execCommand when navigator.clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    const execCommand = vi.fn(() => true);
    const { textarea, body, documentMock } = createMockDocument(execCommand);

    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('document', documentMock);

    await expect(copyTextToClipboard('https://example.test/report')).resolves.toBe(true);
    expect(documentMock.createElement).toHaveBeenCalledWith('textarea');
    expect(textarea.value).toBe('https://example.test/report');
    expect(textarea.setAttribute).toHaveBeenCalledWith('readonly', '');
    expect(textarea.style.position).toBe('fixed');
    expect(textarea.style.opacity).toBe('0');
    expect(body.appendChild).toHaveBeenCalledWith(textarea);
    expect(textarea.select).toHaveBeenCalledTimes(1);
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(body.removeChild).toHaveBeenCalledWith(textarea);
  });

  it('returns false and cleans up when execCommand is unavailable', async () => {
    const { textarea, body, documentMock } = createMockDocument(undefined);

    vi.stubGlobal('navigator', {});
    vi.stubGlobal('document', documentMock);

    await expect(copyTextToClipboard('https://example.test/report')).resolves.toBe(false);
    expect(body.appendChild).toHaveBeenCalledWith(textarea);
    expect(body.removeChild).toHaveBeenCalledWith(textarea);
  });
});
