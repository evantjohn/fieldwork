import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STAGES,TASKS} from '../dist/content.js';
import {TRACKS} from '../dist/tracks.js';

// The README states the size of the Python course. It changes with each chapter release.
test('the README states the curriculum’s real exercise and chapter count',async()=>{
  const readme=(await readFile(new URL('../README.md',import.meta.url),'utf8')).replace(/\s+/g,' ');
  const found=readme.match(/There are (\d+) Python exercises in (\d+) chapters/);
  assert.ok(found,'the README says how many Python exercises and chapters there are');
  assert.equal(Number(found[1]),TASKS.length,'exercises');
  assert.equal(Number(found[2]),STAGES.length,'chapters');
});

test('the course description on Home is worked out from the curriculum',()=>{
  assert.equal(TRACKS.find(t=>t.id==='python').scope,`${TASKS.length} exercises in ${STAGES.length} chapters`);
});
