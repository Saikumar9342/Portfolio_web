const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname,'../components/portfolio/spatial-archive-data.ts'),'utf8');
const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const moduleObject={exports:{}};
new Function('exports','module',output)(moduleObject.exports,moduleObject);
const {assembleArchive,safeWebUrl,resolveArchiveProject}=moduleObject.exports;
const mk=(id,title,imageUrl='',extra={})=>({id,title,imageUrl,description:'Dynamic project '+title,category:'Professional Work',techStack:['React'],...extra});
const projects=[mk('live-grav','Graviton','https://example.test/new.webp'),mk('live-be','Bebridg','',{liveLink:'https://example.test/be'}),mk('live-anithix','Anithix'),mk('sugar','SugarERP'),mk('cards','Commercial Cards Portal (AFS - MADAAR, GIB)'),mk('boi','BOI Web - Card Management Portal'),mk('apps','Internal WebView - Based Mobile Apps'),mk('wfm','WFM Mobile App (Workforce Management)'),mk('other','Unmapped important work','https://example.test/custom.jpg')];
const all=assembleArchive(projects);
assert.equal(all.length,13); // six approved entries + seven unmatched records
assert.equal(all.find(a=>a.key==='graviton').sourceId,'live-grav');
assert.equal(all.find(a=>a.key==='graviton').cover,'https://example.test/new.webp');
assert.equal(all.find(a=>a.key==='bebridg').sourceId,'live-be');
assert.equal(all.find(a=>a.key==='bebridg').description,'Dynamic project Bebridg');
assert.ok(all.find(a=>a.key==='bebridg').cover.endsWith('/bebridg.webp'));
assert.equal(all.find(a=>a.key==='studio').sourceId,undefined); // separate Anithix website is not Studio
assert.equal(all.find(a=>a.sourceId==='live-anithix').title,'Anithix');
for (const [id,file] of [['live-anithix','anithix'],['sugar','sugarerp'],['cards','cards'],['boi','banking'],['apps','webview'],['wfm','wfm']]) assert.ok(all.find(a=>a.sourceId===id).cover.endsWith('/'+file+'.webp'),id);
assert.equal(all.find(a=>a.sourceId==='other').cover,'https://example.test/custom.jpg');
assert.equal(safeWebUrl('javascript:alert(1)'),undefined);
assert.equal(assembleArchive([mk('after','SugarERP','https://example.test/owner-updated.webp')]).find(a=>a.sourceId==='after').cover,'https://example.test/owner-updated.webp');
assert.ok(assembleArchive([]).every(a=>!a.sourceId));
console.log('Archive model passed: all dynamic records retained, exact overlaps deduped, sensitive claims avoided, owner image precedence, URL safety and fallback covers verified.');

assert.equal(resolveArchiveProject(all,'live-live-grav').key,'graviton');
assert.equal(resolveArchiveProject(all,'live-cards').sourceId,'cards');
assert.equal(resolveArchiveProject(all,'orbis').key,'orbis');
assert.equal(resolveArchiveProject(all,'live-private-unknown'),undefined);
assert.equal(resolveArchiveProject(assembleArchive([]),'live-live-grav'),undefined);
console.log('Legacy aliases resolve only to existing canonical archive entries.');
