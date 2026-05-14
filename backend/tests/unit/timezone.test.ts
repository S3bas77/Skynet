/// <reference types="jest" />
import { formatLocal, toLocal, toUTC, getCurrentTime, toLaPazTime, formatTimestamp } from '../../src/utils/timezone';

const DATE_ISO_UTC = '2025-12-31T23:00:00Z';
const DATE_TIMESTAMP = Date.UTC(2025, 11, 31, 23, 0, 0);
const DATE_OBJECT = new Date(DATE_TIMESTAMP);

describe('timezone utils', () => {
  it('should convert a known date to ISO UTC', () => {
    expect(toUTC(DATE_ISO_UTC)).toBe('2025-12-31T23:00:00.000Z');
  });

  it('should convert UTC to America/La_Paz deterministically', () => {
    expect(toLocal(DATE_ISO_UTC)).toBe('2025-12-31 19:00:00');
  });

  it('should format local date with a consistent pattern', () => {
    expect(formatLocal(DATE_ISO_UTC, 'dd/MM/yyyy HH:mm')).toBe('31/12/2025 19:00');
  });

  it('wrapper functions should behave like originals', () => {
    expect(toLaPazTime(DATE_ISO_UTC)).toBe(toLocal(DATE_ISO_UTC));
    expect(formatTimestamp(DATE_ISO_UTC, 'dd/MM/yyyy HH:mm')).toBe(formatLocal(DATE_ISO_UTC, 'dd/MM/yyyy HH:mm'));
    const nowStr = getCurrentTime();
    expect(typeof nowStr).toBe('string');
    expect(nowStr.length).toBeGreaterThan(0);
  });

  it('should accept a Date object as input', () => {
    expect(toLocal(DATE_OBJECT)).toBe('2025-12-31 19:00:00');
  });

  it('should accept a numeric timestamp as input', () => {
    expect(formatLocal(DATE_TIMESTAMP, 'yyyy-MM-dd HH:mm:ss')).toBe('2025-12-31 19:00:00');
  });
});
