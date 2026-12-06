import { describe, expect, it } from 'vitest';
import { AccessService } from '../../src/modules/access/access.service.js';
import { aMembership, fakeMembershipRepository } from '../helpers/fakes.js';

describe('AccessService', () => {
  it.each([
    ['OWNER', 'ADMIN', true],
    ['ADMIN', 'ADMIN', true],
    ['MEMBER', 'ADMIN', false],
    ['ADMIN', 'OWNER', false],
    ['MEMBER', 'MEMBER', true],
  ] as const)('%s has at least %s → %s', (role, minimum, expected) => {
    expect(AccessService.hasAtLeast(role, minimum)).toBe(expected);
  });

  it('hides workspaces from non-members with 404', async () => {
    const memberships = fakeMembershipRepository();
    memberships.find.mockResolvedValue(null);
    const access = new AccessService(memberships);

    await expect(access.requireRole('u', 'ws')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns 403 when the role is insufficient', async () => {
    const memberships = fakeMembershipRepository();
    memberships.find.mockResolvedValue(aMembership({ role: 'MEMBER' }));
    const access = new AccessService(memberships);

    await expect(access.requireRole('u', 'ws', 'ADMIN')).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('returns the role when allowed', async () => {
    const memberships = fakeMembershipRepository();
    memberships.find.mockResolvedValue(aMembership({ role: 'OWNER' }));
    const access = new AccessService(memberships);

    await expect(access.requireRole('u', 'ws', 'ADMIN')).resolves.toBe('OWNER');
  });
});
