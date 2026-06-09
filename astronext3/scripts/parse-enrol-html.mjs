import fs from 'node:fs';

const lines = fs.readFileSync('Astrologer Enrolment Standalone.html', 'utf8').split('\n');
const html = JSON.parse(lines[207]);
fs.writeFileSync('_tmp_enrol.html', html);

const texts = [...html.matchAll(/>([^<]{4,100})</g)]
  .map((m) => m[1].trim())
  .filter((t) => t && !/^\d+$/.test(t));
const uniq = [...new Set(texts)];
console.log('TOTAL TEXT SNIPPETS', uniq.length);
uniq.forEach((t) => console.log(t));

console.log('\n--- INPUTS ---');
[...html.matchAll(/<(input|textarea|select|button)[^>]*>/gi)].forEach((m) => console.log(m[0]));

console.log('\n--- STYLE VARS ---');
[...html.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)].slice(0, 30).forEach((m) => console.log(m[1], '=', m[2].trim()));
