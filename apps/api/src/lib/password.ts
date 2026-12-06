import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, SALT_ROUNDS);

export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/**
 * A valid hash of a random string. Comparing against it when a user does not exist
 * keeps login timing constant, so response time does not reveal which emails are registered.
 */
export const DUMMY_PASSWORD_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5kG6sQK0r1g2Z8m0Gm7Yq0zjJ3X0e1a';
