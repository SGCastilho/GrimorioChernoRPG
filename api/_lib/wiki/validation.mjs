import { invalidQuery } from './errors.mjs';

export function queryParams(request, allowed) {
  const params = new URL(request.url).searchParams;
  const seen = new Set();
  for (const name of params.keys()) {
    if (!allowed.includes(name) || seen.has(name)) invalidQuery();
    seen.add(name);
  }
  return params;
}

function positive(value, max) {
  if (!/^[1-9]\d{0,4}$/.test(value) || Number(value) > max) invalidQuery();
  return Number(value);
}

export function pagination(params) {
  const page = positive(params.get('page') ?? '1', 10000);
  const limit = positive(params.get('limit') ?? '20', 50);
  return { page, limit, offset: (page - 1) * limit };
}
