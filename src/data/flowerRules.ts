import type { CategoryId, RoseColorOption } from '../types';

export const ROSE_TIERS = [
  { count: 3, label: '3 rosas', price: 100 },
  { count: 4, label: '4 rosas', price: 130 },
  { count: 6, label: '6 rosas', price: 180 },
  { count: 8, label: '8 rosas', price: 200 },
  { count: 10, label: '10 rosas', price: 250 },
];

const red = { id: 'vermelha', swatchStyle: '#A52F3C' };
const pink = { id: 'rosa', swatchStyle: '#D88DA0' };
const white = { id: 'branca', swatchStyle: '#FFF9EF' };
const mixed = { id: 'variadas', label: 'Cores variadas', swatchStyle: 'conic-gradient(#A52F3C, #D88DA0, #FFF9EF, #A52F3C)' };
const basic = [{ ...red, label: 'Vermelha' }, { ...pink, label: 'Rosa' }, { ...white, label: 'Branca' }];
const special = [{ ...white, label: 'Branca' }, { ...pink, label: 'Rosa' }, { ...red, label: 'Vermelha' }, mixed];
const standard = [{ ...white, label: 'Brancas' }, { ...pink, label: 'Rosas' }, { ...red, label: 'Vermelhas' }, mixed];

export function flowerColors(category: CategoryId, text: string): RoseColorOption[] | undefined {
  if (category === 'buques') return standard;
  if (category === 'buques-especiais') return special;
  if (category !== 'botoes') return undefined;
  const hasSeveralRoses = /\b(?:duas|dois|três|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte)\s+rosas\b/i.test(text)
    || Array.from(text.matchAll(/\b(\d+)\s+rosas\b/gi)).some(([, count]) => Number(count) >= 2);
  return hasSeveralRoses ? [...basic, mixed] : basic;
}
