import { functionalMock } from './mock-functional.mjs';
// Dados fictícios e determinísticos. Não há seed na migration.
const demo = [
  ['arquipelago', 'Arquipélago de Vidro', 'Ilhas de cristal surgem quando a maré baixa.', 'published'],
  ['bosque', 'Bosque do Poente', 'Sob as copas antigas, o crepúsculo dura o ano inteiro.', 'published'],
  ['coroa', 'Coroa das Nuvens', 'Cidades suspensas se ligam por pontes de névoa.', 'published'],
  ['arquivo', 'Arquivo', '', 'archived'],
  ['bastidores', 'Bastidores', '', 'private'],
  ['esboco', 'Esboço', '', 'draft']
].map(([slug, name, description, status], index) => ({
  id: '00000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
  slug, name, description: 'Mundo fictício de demonstração. ' + description, status,
  updated_at: '2026-01-01T00:00:00Z'
}));

export function mockRepository(worlds = demo) {
  function windowed(records, { offset, limit }) {
    return records.slice().sort((a, b) => a.slug.localeCompare(b.slug, 'en'))
      .slice(offset, offset + limit + 1);
  }
  return {
    ...functionalMock(worlds),
    listPublicWorlds(window) {
      return windowed(worlds.filter(row => row.status === 'published'), window);
    },
    listAdminWorlds(window) {
      return windowed(worlds, window);
    },
    check() {
      return { connected: false };
    }
  };
}
