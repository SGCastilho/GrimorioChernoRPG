import { fail } from '../admin/errors.mjs';

// Nunca repassar erros do SDK, detalhes SQL, URLs ou configuração aos clientes.
export function unavailable() {
  fail(503, 'WIKI_UNAVAILABLE', 'A Wiki está indisponível no momento.');
}

export function invalidQuery() {
  fail(400, 'INVALID_QUERY', 'Os parâmetros da consulta são inválidos.');
}
