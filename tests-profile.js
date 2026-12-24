const Pr = require('./profile.js');
const assert = require('assert');
let P = Pr.load('');
assert.equal(P.rating, 47.5);
const now = Date.now();
// too few turns: no rating change, mistakes still recorded
let r = Pr.applyReview(P, { mistakes:[{said:'yo vaya a la playa', correct:'yo fui a la playa', type:'tense'}], good:['ok'] }, 2, now, 20);
assert.equal(r.up, false); assert.equal(P.rating, 47.5); assert.equal(P.concepts.tense.count, 1);
assert.deepEqual(Object.keys(P.words), ['fui']);
// strong session: perf 7, 12 turns => +1 evidence => one step
r = Pr.applyReview(P, { mistakes:[], dimensions:{grammar:5,vocabulary:5,fluency:5,complexity:5}, reason:'Preterite used correctly' }, 12, now, 140);
assert.equal(r.up, true); assert.equal(P.rating, 47.6); assert.equal(P.log[0].rating, 47.6);
// at-level session: no progress
const pAt = Pr.performance({ mistakes:new Array(8).fill({}) , dimensions:{} }, 12, 84); assert.ok(Math.abs(pAt-4)<0.15, 'at level '+pAt);
// weak session floors evidence, never lowers rating
for (let i=0;i<5;i++) Pr.applyReview(P, { mistakes:new Array(6).fill({said:'x',correct:'y'}) }, 12, now, 40);
assert.equal(P.rating, 47.6); assert.equal(P.evidence, -1.5);
// big session can give two steps; float safe
P.evidence = 0; P.rating = 47.6; r = Pr.applyReview(P, { mistakes:[], dimensions:{grammar:10,vocabulary:10,fluency:10,complexity:10} }, 12, now, 240); assert.equal(P.rating, 47.8, 'got '+P.rating);
// unknown type, lookups, ranking, weak, streak
Pr.applyReview(P, { mistakes:[{said:'a',correct:'bueno',type:'weird'}] }, 1, now); assert.ok(P.concepts.other);
Pr.noteLookup(P,'Playa',now); Pr.noteLookup(P,'playa',now); Pr.noteLookup(P,'playa',now);
assert.equal(Pr.topWords(P)[0].word, 'playa');
Pr.noteDay(P, now); assert.equal(Pr.streak(P, now), 1);
assert.ok(Pr.weak(P).concepts.includes('Verb tense'));
console.log('profile tests ok', P.rating);
