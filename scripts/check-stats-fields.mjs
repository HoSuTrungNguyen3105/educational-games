import assert from 'node:assert'; import fs from 'node:fs';
const svc=fs.readFileSync('server/src/services/statsService.js','utf8');
const route=fs.readFileSync('server/src/routes/stats.js','utf8');
const lib=fs.readFileSync('src/pages/teacher/GameLibraryManagement.jsx','utf8');
const api=fs.readFileSync('src/services/api.js','utf8');
assert.match(svc,/STATS_SCOPES/); assert.match(svc,/pickStatsFields/);
assert.match(route,/req\.query\.fields/); assert.match(route,/req\.query\.scope/);
assert.match(lib,/scope: 'library'/); assert.match(api,/o\.fields/);
// unit: extract picker logic via dynamic import would need DB; test shape by regex scope excludes definitions
const scope=svc.slice(svc.indexOf('library:'),svc.indexOf('};',svc.indexOf('library:')));
assert(!scope.includes('definitions')&&!scope.includes('sources'),'scope must not include definitions/sources');
console.log('check-stats-fields OK');
