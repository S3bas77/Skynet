import { describe, expect, it } from '@jest/globals';
import { ROLE_VALUES } from '../../src/constants/roles';
import { STATUS_VALUES } from '../../src/constants/status';

describe('Shared role and status constants', () => {
  it('contains the expected role values', () => {
    expect(ROLE_VALUES).toEqual(['admin', 'teacher', 'student']);
  });

  it('contains the expected status values', () => {
    expect(STATUS_VALUES).toEqual(['active', 'blocked', 'deactivated', 'pending_deletion']);
  });
});
