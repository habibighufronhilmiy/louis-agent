const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';

const routes = ['/', '/meetings/new', '/tasks', '/approvals', '/audit', '/people'];
let failed = 0;

for (const route of routes) {
  try {
    const res = await fetch(`${base}${route}`);
    const ok = res.status === 200;
    console.log(`${ok ? 'ok  ' : 'GAGAL'} ${res.status} ${route}`);
    if (!ok) failed += 1;
  } catch (error) {
    failed += 1;
    console.log(`GAGAL fetch ${route}: ${error instanceof Error ? error.message : error}`);
  }
}

if (failed > 0) {
  console.error(`${failed} route bermasalah`);
  process.exit(1);
}
console.log('Smoke lulus');
