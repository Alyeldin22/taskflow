import { randomBytes } from 'node:crypto';

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/** Slug with a short random suffix, used when the plain slug is already taken. */
export function uniqueSlug(input: string): string {
  const base = slugify(input) || 'workspace';
  return `${base}-${randomBytes(3).toString('hex')}`;
}
