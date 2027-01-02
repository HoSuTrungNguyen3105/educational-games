import fs from 'node:fs';
import { buildApiCatalog } from '../server/src/services/apiCatalogService.js';

const read = (p) => fs.readFileSync(p, 'utf8');
const page = read('src/pages/teacher/DevApiExplorerPage.jsx');
const app = read('server/src/app.js');
const route = read('server/src/routes/devApi.js');
const access = read('src/lib/adminAccess.js');
const menu = read('src/lib/sidebarMenu.js');
const api = read('src/services/api.js');
const css = read('src/styles/admin.css');
const catalog = buildApiCatalog();

const checks = [
  ['catalog >=612 route (611 cũ + /api/dev/routes)', catalog.total >= 612],
  ['catalog có /api/dev/routes', catalog.routes.some((r) => r.method === 'GET' && r.path === '/api/dev/routes')],
  ['catalog có payload mẫu POST /api/assignments', Object.keys(catalog.routes.find((r) => r.method === 'POST' && r.path === '/api/assignments')?.bodySample || {}).length >= 5],
  ['backend mount /api/dev', app.includes('app.use("/api/dev", devApiRouter)')],
  ['backend chỉ admin', route.includes('requireRoles("admin")')],
  ['frontend admin-only', access.includes('"admin-dev-api"') && access.split('ADMIN_ONLY_PAGES')[1].includes('"admin-dev-api"')],
  ['sidebar có mục Dev badge Update', menu.includes("'dev-api', 'Dev · API Explorer'") && menu.includes('update:2027-01-02-dev-api-redesign')],
  ['header thống kê 4 màu', page.includes('aria-label="Thống kê API"') && ['total','groups','get','write'].every((t) => page.includes(`data-tone="${t}"`)) && css.includes('li[data-tone="write"]')],
  ['chip lọc method có màu + đếm', page.includes('aria-label="Lọc theo method"') && page.includes('methodCounts[m]') && css.includes('button[data-method="DELETE"][aria-pressed="true"]')],
  ['catalog chia section theo nhóm 8 màu', page.includes('visibleGroups') && page.includes('data-tone={groupTone.get(name) ?? 0}') && css.includes('article[data-tone="7"]')],
  ['panel request 3 bước Endpoint/Payload/Response', ['Endpoint','Payload','Response'].every((t) => page.includes(`aria-label="${t}"`)) && css.includes('article[aria-label="Response"]')],
  ['PUT/PATCH màu riêng biệt', css.includes('--m-put:#b26a00') && css.includes('--m-patch:#8250df')],
  ['gửi bằng phiên hiện tại, không hiện token', api.includes('apiRawRequest') && api.includes('credentials: "include"') && !page.includes('sessionToken') && !page.includes('Authorization')],
  ['request ghi/xoá phải confirm', page.includes('ConfirmModal') && page.includes('selected.method === "GET"')],
  ['hiện status + thời gian response', page.includes('result.status') && page.includes('result.ms')],
];
const bad = checks.filter(([, ok]) => !ok);
if (bad.length) { console.error('FAIL', bad.map(([n]) => n).join(', ')); process.exit(1); }
console.log('check-dev-api-explorer OK', checks.length, 'routes', catalog.total, 'groups', catalog.groups.length);
