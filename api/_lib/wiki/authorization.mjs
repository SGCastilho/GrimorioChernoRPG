import { authenticate, verifyCsrf } from '../admin/auth.mjs';
import { assertSameOrigin } from '../admin/http.mjs';

export function requireWikiAdmin(request) {
  const protectedMethod = !['GET', 'HEAD'].includes(request.method);
  if (protectedMethod || request.headers.has('origin')) assertSameOrigin(request);
  const session = authenticate(request);
  if (protectedMethod) verifyCsrf(request, session);
  return session;
}
