import { describe, it, expect } from 'vitest';

/**
 * BPMS Starter Kit Example Unit Test
 */

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

describe('Utility cn() helper', () => {
  it('combines truthy classnames correctly', () => {
    const result = cn('bg-blue-500', false && 'hidden', 'p-4');
    expect(result).toBe('bg-blue-500 p-4');
  });
});
