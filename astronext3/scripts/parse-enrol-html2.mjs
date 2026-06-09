import fs from 'node:fs';

const html = fs.readFileSync('_tmp_enrol.html', 'utf8');
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
if (styleMatch) {
  fs.writeFileSync('_tmp_enrol.css', styleMatch[1]);
  console.log('CSS length', styleMatch[1].length);
}

const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/);
if (bodyMatch) {
  fs.writeFileSync('_tmp_enrol-body.html', bodyMatch[1]);
  console.log('Body length', bodyMatch[1].length);
}

const sectionMatches = [...bodyMatch[1].matchAll(/<section[^>]*id=\"([^\"]+)\"/g)];
console.log('Sections:', sectionMatches.map((m) => m[1]));

const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
console.log('Scripts count', scripts.length);
scripts.forEach((s, i) => console.log('script', i, 'len', s[1].length, s[1].slice(0, 100)));

console.log('\n--- anchors ---');
[...html.matchAll(/href=\"#([^\"]+)\"/g)].forEach((m) => console.log(m[1]));
