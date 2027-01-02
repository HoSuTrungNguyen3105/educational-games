import fs from 'node:fs';
import { buildApiCatalog } from '../server/src/services/apiCatalogService.js';

const read = (p) => fs.readFileSync(p, 'utf8');
const page = read('src/pages/teacher/DevApiExplorerPage.jsx');
const app = read('server/src/app.js');
const route = read('server/src/routes/devApi.js');
const access = read('src/lib/adminAccess.js');
const menu = read('src/lib/sidebarMenu.js');
const api = read('src/services/api.js');
const catalog = buildApiCatalog();

const checks = [
  ['catalog >=612 route (611 cũ + /api/dev/routes)', catalog.total >= 612],
  ['catalog có /api/dev/routes', catalog.routes.some((r) => r.method === 'GET' && r.path === '/api/dev/routes')],
  ['catalog có payload mẫu POST /api/assignments', Object.keys(catalog.routes.find((r) => r.method === 'POST' && r.path === '/api/assignments')?.bodySample || {}).length >= 5],
  ['backend mount /api/dev', app.includes('app.use("/api/dev", devApiRouter)')],
  ['backend chỉ admin', route.includes('requireRoles("admin")')],
  ['frontend admin-only', access.includes('"admin-dev-api"') && access.split('ADMIN_ONLY_PAGES')[1].includes('"admin-dev-api"')],
  ['sidebar có mục Dev badge New', menu.includes("'dev-api', 'Dev · API Explorer'") && menu.includes('new:2027-01-02-dev-api-explorer')],
  ['gửi bằng phiên hiện tại, không hiện token', api.includes('apiRawRequest') && api.includes('credentials: "include"') && !page.includes('sessionToken') && !page.includes('Authorization')],
  ['request ghi/xoá phải confirm', page.includes('ConfirmModal') && page.includes('selected.method === "GET"')],
  ['hiện status + thời gian response', page.includes('result.status') && page.includes('result.ms')],
];
const bad = checks.filter(([, ok]) => !ok);
if (bad.length) { console.error('FAIL', bad.map(([n]) => n).join(', ')); process.exit(1); }
console.log('check-dev-api-explorer OK', checks.length, 'routes', catalog.total, 'groups', catalog.groups.length);
