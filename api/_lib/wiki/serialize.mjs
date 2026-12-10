import { unavailable } from './errors.mjs';

export function publicWorld({ slug, name, description, status }) {
  if (status !== 'published') unavailable();
  return worldFields(slug, name, description);
}

function worldFields(slug, name, description) {
  if (![slug, name, description].every(value => typeof value === 'string')) unavailable();
  return { slug, name, description };
}

export function adminWorld({ id, slug, name, description, status, updated_at }) {
  return { ...worldFields(slug, name, description), id, status, updatedAt: updated_at };
}
