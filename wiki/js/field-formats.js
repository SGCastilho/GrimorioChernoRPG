export const formats = {
  short: 'Texto curto',
  long: 'Texto longo',
  integer: 'Número inteiro',
  decimal: 'Número decimal',
  date: 'Data',
  boolean: 'Booleano',
  single: 'Seleção única',
  multi: 'Seleção múltipla',
  reference: 'Referência a entidade'
};
export const icons = ['✦', '♙', '☀', '⌖', '⚑', '♞', '◇', '☄', '✧', '❖', '▤', '➳'];
export const uuidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export function validValue(field, value) {
  if (value === null) return true;
  switch (field.format) {
    case 'short':
    case 'long':
      return typeof value === 'string' && value.length <= (field.format === 'short' ? 500 : 8000);
    case 'integer':
      return Number.isSafeInteger(value);
    case 'decimal':
      return Number.isFinite(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'single':
      return field.options.includes(value);
    case 'multi':
      return (
        Array.isArray(value) &&
        value.every((item) => field.options.includes(item)) &&
        new Set(value).size === value.length
      );
    case 'reference':
      return typeof value === 'string' && uuidPattern.test(value);
    case 'date': {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(value + 'T00:00:00Z');
      return (
        !Number.isNaN(date.valueOf()) &&
        date.toISOString().slice(0, 10) === value &&
        !value.startsWith('0000')
      );
    }
    default:
      return false;
  }
}
