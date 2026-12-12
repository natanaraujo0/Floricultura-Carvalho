import { STORE_INFO } from '../src/data/publicConfig';

export interface Product {
  id: string; name: string; category: string; cents: number; description: string; date?: string;
  available: boolean; featured: boolean; best: boolean; promotion?: number; hash?: string;
}
export interface Category { id: string; name: string }
export interface Settings { name: string; email: string; phone: string; address: string; hours: string }
export interface Photo { hash: string; thumb: Blob; main: Blob }
export const categories: Category[] = ['Buquês', 'Cestas', 'Chocolates', 'Pelúcias', 'Presentes'].map((name, i) => ({id: String(i), name}));
categories.push({id: 'buques-especiais', name: 'Buquês especiais'}, {id: 'botoes', name: 'Botões de flores'});
const names = ['Buquê Amanhecer', 'Cesta Jardim da Manhã', 'Caixa de Chocolates Aurora', 'Pelúcia Amora', 'Caixa Presente Serenata',
  'Buquê Rosa do Campo', 'Cesta Raio de Sol', 'Bombons Jardim', 'Pelúcia Nuvem', 'Presente Encanto',
  'Buquê Pétalas de Mel', 'Cesta Primavera', 'Chocolate Cacau Dourado', 'Pelúcia Lua', 'Presente Floral'];
export const products: Product[] = names.map((name, i) => ({
  id: String(i + 1), name, category: String(i % 5), cents: 5990 + i * 1200, description: 'Produto simulado para testar o painel.',
  date: i < 12 ? `2026-12-${String(i + 1).padStart(2, '0')}` : undefined,
  available: i % 6 !== 5, featured: i % 4 === 0, best: i % 5 === 0, promotion: i % 7 === 0 ? 4990 + i * 1200 : undefined,
}));
export const settings: Settings = {name: STORE_INFO.name, email: '', phone: '', address: STORE_INFO.address, hours: STORE_INFO.hours};
export const clean = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
export const money = (value: number) => new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'}).format(value / 100);
export const kib = (value: number) => (value / 1024).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' KiB';
export function usage(bytes: number) {
  return [1000, 1000 ** 2, 1000 ** 3].map((divisor, index) =>
    (bytes / divisor).toLocaleString('pt-BR', {maximumSignificantDigits: 7}) + ' ' + ['KB', 'MB', 'GB'][index]
  ).join(' · ');
}
export function saved<T>(key: string, defaults: T): T {
  try { return JSON.parse(localStorage.getItem('fc-admin-v1-' + key) ?? 'null') ?? defaults; }
  catch { return defaults; }
}
export function persist<T>(key: string, value: T) { localStorage.setItem('fc-admin-v1-' + key, JSON.stringify(value)); }
let database: Promise<IDBDatabase> | undefined;
function db() {
  return database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('fc-admin-local-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos', {keyPath: 'hash'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
  });
}
async function access<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>) {
  const connection = await db();
  return new Promise<T>((resolve, reject) => {
    const tx = connection.transaction('photos', mode);
    const request = fn(tx.objectStore('photos'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error ?? request.error);
  });
}
export const getPhoto = (hash: string) => access<Photo | undefined>('readonly', store => store.get(hash));
export const putPhoto = (photo: Photo) => access('readwrite', store => store.put(photo));
export function listPhotos() { return access<Photo[]>('readonly', store => store.getAll()); }
export async function hashPhoto(image: Blob) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await image.arrayBuffer())), n => n.toString(16).padStart(2, '0')).join('');
}
