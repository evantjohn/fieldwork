import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
const mark=await read('brand-mark.svg'),tile=await read('mark.svg');
const strokes=svg=>[...svg.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]);
const stone=svg=>svg.match(/<ellipse [^>]+>/)?.[0];

test('the mark is drawn as clean strokes: one line, a crossbar and the stone',()=>{
 // The f is a constant-width line with round ends, not a filled outline traced from an image.
 assert.match(mark,/<g fill="none" stroke="#3d6450" stroke-width="9.4" stroke-linecap="round" stroke-linejoin="round">/);
 assert.equal(strokes(mark).length,2,'the line and the crossbar');
 assert.doesNotMatch(mark,/<path fill=/,'no traced fill path');
 assert.equal(stone(mark),'<ellipse cx="39.21" cy="51.63" rx="6.09" ry="4.41" fill="#a6bc86"/>');
});

test('the favicon tile uses the same mark on the sage tile',()=>{
 assert.deepEqual(strokes(tile),strokes(mark));
 assert.equal(stone(tile),stone(mark));
 assert.match(tile,/<rect width="64" height="64" rx="17" fill="#3d6450"\/>/);
 assert.match(tile,/stroke="#fff9e9" stroke-width="9.4" stroke-linecap="round"/);
});

test('every place that shows the mark uses these files',async()=>{
 const app=await read('app.js'),notFound=await read('404.html'),index=await read('index.html');
 assert.match(app,/<img src="\.\/brand-mark\.svg" alt="" width="42" height="42">/,'desktop header');
 assert.match(app,/<img src="\.\/brand-mark\.svg" width="32" height="32" alt="">/,'mobile header');
 assert.match(notFound,/<img src="\/brand-mark\.svg" width="32" height="32" alt="">/,'404 page');
 assert.match(index,/<link rel="icon" href="\.\/mark\.svg" type="image\/svg\+xml">/,'favicon');
});
