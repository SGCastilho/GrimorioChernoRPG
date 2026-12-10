import { unavailable } from './errors.mjs';
let provider;
// Instalado somente pelo servidor de desenvolvimento. As funções hospedadas não importam PGlite.
export function installLocalDatabase(factory) {
  provider = factory;
}
export function localDatabase() {
  if (!provider) unavailable();
  return provider();
}
