import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approvePhoto, thumbnailPath } from '../productPhoto.ts';

const hash = 'a'.repeat(64);
const ready = {mediaId: 'approved', principal: hash, miniatura: hash};
const pending = {awaitingPublication: true};
const wait = async () => {};

test('normaliza miniaturas aprovadas sem carregar endereços externos', () => {
  const path = '/assets/catalog/' + hash + '.webp';
  for (const value of [hash, hash + '.webp', path, 'https://floriculturacarvalho.com.br' + path]) {
    assert.equal(thumbnailPath(value), path);
  }
  for (const value of [undefined, '../' + hash, 'https://example.org' + path, path + '?x']) {
    assert.equal(thumbnailPath(value), undefined);
  }
});

test('vincula o identificador confirmado após a espera', async () => {
  const responses = [pending, ready];
  const media = await approvePhoto(async () => responses.shift(), wait);
  assert.equal(media.id, ready.mediaId);
  assert.equal(media.miniatura, hash);
});

test('limita tentativas pendentes', async () => {
  let count = 0;
  await assert.rejects(approvePhoto(async () => { count++; return pending; }, wait), /ainda não abriu/);
  assert.equal(count, 3);
});

test('interrompe em erro ou falta de aprovação', async () => {
  for (const result of [{}, {...ready, localOnly:true}]) {
    await assert.rejects(approvePhoto(async () => result, wait), /não foi aprovada/);
  }
  await assert.rejects(approvePhoto(async () => { throw new Error('falha'); }, wait), /falha/);
});
