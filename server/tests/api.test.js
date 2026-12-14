const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
require('dotenv').config();

const app = require('../src/app');
const { pool } = require('../src/config/database');

let server;
let baseUrl;
let adminToken;

async function apiFetch(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, options);
  const text = await res.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

function authJsonHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };
}

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('GET /api/health returns application status and database connectivity', async () => {
  const res = await apiFetch('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.database, 'connected');
  assert.equal(res.body.password, undefined);
});

test('SEO & SECURITY: /sitemap.xml, /robots.txt, and Helmet security headers respond cleanly', async () => {
  const rootUrl = baseUrl.replace(/\/api$/, '');
  const sitemapRes = await fetch(`${rootUrl}/sitemap.xml`);
  const sitemapXml = await sitemapRes.text();
  assert.equal(sitemapRes.status, 200);
  assert.ok(sitemapRes.headers.get('content-type')?.includes('application/xml'));
  assert.ok(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  assert.ok(sitemapXml.includes('https://rawiswar.com/superstars/stone-cold-steve-austin'));
  assert.ok(sitemapXml.includes('https://rawiswar.com/rivalries/the-rock-vs-stone-cold-steve-austin'));
  assert.ok(sitemapXml.includes('https://rawiswar.com/superstars/ric-flair'));
  assert.ok(sitemapXml.includes('https://rawiswar.com/superstars/kurt-angle'));

  const robotsRes = await fetch(`${rootUrl}/robots.txt`);
  const robotsTxt = await robotsRes.text();
  assert.equal(robotsRes.status, 200);
  assert.ok(robotsTxt.includes('Disallow: /admin'));
  assert.ok(robotsTxt.includes('Sitemap: https://rawiswar.com/sitemap.xml'));
  assert.equal(robotsRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(robotsRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(robotsRes.headers.get('x-powered-by'), null);
});

test('SUPERSTARS public endpoints return complete verified PostgreSQL roster & cartoon portraits', async () => {
  const defaultPage = await apiFetch('/superstars?page=1&limit=12');
  assert.equal(defaultPage.status, 200);
  assert.ok(defaultPage.body.counts);
  assert.ok(defaultPage.body.counts.male >= 52);
  assert.ok(defaultPage.body.counts.female >= 9);
  assert.ok(defaultPage.body.data.some((s) => s.gender === 'Male'), 'Default page should include Male superstars');
  assert.ok(defaultPage.body.data.some((s) => s.gender === 'Female'), 'Default page should mix in Female superstars');

  const list = await apiFetch('/superstars?page=1&limit=100');
  assert.equal(list.status, 200);
  assert.ok(list.body.data.length >= 61);
  assert.ok(list.body.pagination.total >= 61);
  assert.equal(list.body.data.some((s) => s.verification_status !== 'verified'), false);
  assert.equal(list.body.data.some((s) => !s.image_url), false);

  const femaleList = await apiFetch('/superstars?gender=Female&limit=20');
  assert.equal(femaleList.status, 200);
  assert.ok(femaleList.body.data.length >= 9);
  assert.equal(femaleList.body.data.some((s) => s.gender !== 'Female'), false);
  assert.equal(
    femaleList.body.data.some((s) => !s.image_url.startsWith('/images/wrestlers/female/')),
    false
  );

  const maleList = await apiFetch('/superstars?gender=Male&limit=60');
  assert.equal(maleList.status, 200);
  assert.ok(maleList.body.data.length >= 52);
  assert.equal(maleList.body.data.some((s) => s.gender !== 'Male'), false);
  assert.equal(
    maleList.body.data.some((s) => !s.image_url.startsWith('/images/wrestlers/male/')),
    false
  );

  const featured = await apiFetch('/superstars/featured');
  assert.equal(featured.status, 200);
  assert.equal(featured.body.data.length, 8);

  const detail = await apiFetch('/superstars/stone-cold-steve-austin');
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.name, 'Stone Cold Steve Austin');
  assert.ok(detail.body.data.source_references);
  assert.equal(detail.body.data.image_url, '/images/wrestlers/male/stone-cold-steve-austin.jpg');

  for (const slug of [
    'ric-flair',
    'kurt-angle',
    'chris-jericho',
    'edge',
    'elena-valkyrie-vasquez',
    'john-cena',
    'roman-reigns',
    'charlotte-flair',
    'rhea-ripley',
  ]) {
    const profileRes = await apiFetch(`/superstars/${slug}`);
    assert.equal(profileRes.status, 200, `Expected 200 for ${slug}`);
    assert.ok(profileRes.body.data.early_career, `Missing early_career for ${slug}`);
    assert.ok(profileRes.body.data.pro_debut, `Missing pro_debut for ${slug}`);
    assert.ok(profileRes.body.data.career_highlights, `Missing career_highlights for ${slug}`);
    assert.ok(profileRes.body.data.source_references, `Missing source_references for ${slug}`);
    assert.ok(profileRes.body.data.image_url, `Missing image_url for ${slug}`);
    assert.ok(['Male', 'Female'].includes(profileRes.body.data.gender), `Missing gender for ${slug}`);
  }

  const rivs = await apiFetch('/superstars/stone-cold-steve-austin/rivalries');
  assert.equal(rivs.status, 200);
  assert.ok(rivs.body.data.length >= 2);

  const matches = await apiFetch('/superstars/stone-cold-steve-austin/matches');
  assert.equal(matches.status, 200);
  assert.ok(matches.body.data.length >= 5);

  const champs = await apiFetch('/superstars/stone-cold-steve-austin/championships');
  assert.equal(champs.status, 200);
  assert.ok(champs.body.data.length >= 1);
});

test('RIVALRIES public endpoints return valid records, timeline, and matches', async () => {
  const list = await apiFetch('/rivalries?page=1&limit=20');
  assert.equal(list.status, 200);
  assert.ok(list.body.data.length >= 8);

  const requiredSlugs = [
    'the-rock-vs-stone-cold-steve-austin',
    'the-undertaker-vs-kane',
    'shawn-michaels-vs-bret-hart',
    'triple-h-vs-the-rock',
    'stone-cold-steve-austin-vs-bret-hart',
    'the-undertaker-vs-shawn-michaels',
    'triple-h-vs-shawn-michaels',
    'the-rock-vs-triple-h',
  ];
  for (const slug of requiredSlugs) {
    assert.equal(list.body.data.some((r) => r.slug === slug), true, `Missing rivalry ${slug}`);
  }

  const featured = await apiFetch('/rivalries/featured');
  assert.equal(featured.status, 200);
  assert.equal(featured.body.data.length, 4);

  const detail = await apiFetch('/rivalries/the-rock-vs-stone-cold-steve-austin');
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.participants.length, 2);

  const timeline = await apiFetch('/rivalries/the-rock-vs-stone-cold-steve-austin/timeline');
  assert.equal(timeline.status, 200);
  assert.equal(timeline.body.data.length, 4);

  const matches = await apiFetch('/rivalries/the-rock-vs-stone-cold-steve-austin/matches');
  assert.equal(matches.status, 200);
  assert.equal(matches.body.data.length, 5);
});

test('EVENTS and CHAMPIONSHIPS and SEARCH public endpoints work cleanly', async () => {
  const events = await apiFetch('/events?page=1&limit=5');
  assert.equal(events.status, 200);
  assert.ok(events.body.data.length >= 5);

  const eventDet = await apiFetch('/events/wrestlemania-x-seven-2001');
  assert.equal(eventDet.status, 200);
  assert.ok(eventDet.body.data.matches.length >= 1);

  const eventMatches = await apiFetch('/events/wrestlemania-x-seven-2001/matches');
  assert.equal(eventMatches.status, 200);
  assert.ok(eventMatches.body.data.length >= 1);

  const champs = await apiFetch('/championships');
  assert.equal(champs.status, 200);
  assert.ok(champs.body.data.length >= 4);

  const champDet = await apiFetch('/championships/world-heavyweight-war-championship');
  assert.equal(champDet.status, 200);

  const reigns = await apiFetch('/championships/world-heavyweight-war-championship/reigns');
  assert.equal(reigns.status, 200);
  assert.ok(reigns.body.data.length >= 10);

  const search = await apiFetch('/search?q=austin');
  assert.equal(search.status, 200);
  assert.ok(search.body.data.totalResults >= 1);

  const searchRivalries = await apiFetch('/search?q=undertaker&type=rivalries');
  assert.equal(searchRivalries.status, 200);
  assert.ok(searchRivalries.body.data.rivalries.length >= 1);
  assert.equal(searchRivalries.body.data.superstars.length, 0);
});

test('HOME, ERAS, ABOUT, STORIES, FILTERS & ERROR HANDLING endpoints work cleanly', async () => {
  const home = await apiFetch('/home');
  assert.equal(home.status, 200);
  assert.equal(home.body.data.featuredSuperstars.length, 8);
  assert.ok(home.body.data.featuredRivalries.length >= 4);
  assert.ok(home.body.data.stats.superstars_count >= 18);

  const eras = await apiFetch('/eras');
  assert.equal(eras.status, 200);
  assert.ok(eras.body.data.length >= 4);

  const about = await apiFetch('/about');
  assert.equal(about.status, 200);
  assert.ok(about.body.data.stats.superstars_count >= 18);

  const stories = await apiFetch('/stories');
  assert.equal(stories.status, 200);
  assert.equal(stories.body.data.some((s) => s.status === 'draft'), false);

  // Filters & pagination across listing APIs
  const filteredSup = await apiFetch('/superstars?search=Rock&era=attitude-warfare&achievements=world-champion');
  assert.equal(filteredSup.status, 200);
  assert.equal(filteredSup.body.data.some((s) => s.slug === 'the-rock'), true);

  const filteredRiv = await apiFetch('/rivalries?search=Bret&status=Classic');
  assert.equal(filteredRiv.status, 200);
  assert.ok(filteredRiv.body.data.length >= 2);

  const filteredEv = await apiFetch('/events?year=2001&event_type=Pay-Per-View');
  assert.equal(filteredEv.status, 200);
  assert.equal(filteredEv.body.data.some((e) => e.slug === 'wrestlemania-x-seven-2001'), true);

  const filteredCh = await apiFetch('/championships?status=Retired');
  assert.equal(filteredCh.status, 200);
  assert.ok(filteredCh.body.data.length >= 2);

  // Validation & Error Handling
  const testAdminEmail = process.env.TEST_ADMIN_EMAIL;
  const testAdminPassword = process.env.TEST_ADMIN_PASSWORD;
  assert.ok(testAdminEmail && testAdminPassword, 'TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be set in server/.env');

  const badLogin = await apiFetch('/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testAdminEmail, password: 'WrongInvalidPassword!' }),
  });
  assert.equal(badLogin.status, 401);

  const missingSlug = await apiFetch('/rivalries/non-existent-rivalry-slug');
  assert.equal(missingSlug.status, 404);

  const unknownEndpoint = await apiFetch('/non-existent-endpoint');
  assert.equal(unknownEndpoint.status, 404);
  assert.equal(unknownEndpoint.body.success, false);
});

test('DATABASE INTEGRITY: tables, foreign keys, indexes, duplicates, and orphan checks pass', async () => {
  const tablesRes = await pool.query(`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
  `);
  assert.ok(tablesRes.rows.length >= 17);

  const fkRes = await pool.query(`
    SELECT COUNT(*)::int AS cnt FROM information_schema.table_constraints
    WHERE constraint_type = 'FOREIGN KEY' AND table_schema = 'public'
  `);
  assert.ok(fkRes.rows[0].cnt >= 17);

  const idxRes = await pool.query(`
    SELECT COUNT(*)::int AS cnt FROM pg_indexes WHERE schemaname = 'public'
  `);
  assert.ok(idxRes.rows[0].cnt >= 70);

  for (const table of ['eras', 'superstars', 'rivalries', 'events', 'championships', 'stories']) {
    const dupRes = await pool.query(
      `SELECT slug FROM "${table}" GROUP BY slug HAVING COUNT(*) > 1`
    );
    assert.equal(dupRes.rows.length, 0, `Duplicate slugs found in ${table}`);
  }

  const orphanRes = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM rivalry_participants rp LEFT JOIN rivalries r ON r.id = rp.rivalry_id LEFT JOIN superstars s ON s.id = rp.superstar_id WHERE r.id IS NULL OR s.id IS NULL) AS rp,
      (SELECT COUNT(*)::int FROM match_participants mp LEFT JOIN matches m ON m.id = mp.match_id LEFT JOIN superstars s ON s.id = mp.superstar_id WHERE m.id IS NULL OR s.id IS NULL) AS mp,
      (SELECT COUNT(*)::int FROM matches m LEFT JOIN events e ON e.id = m.event_id WHERE e.id IS NULL) AS m_ev,
      (SELECT COUNT(*)::int FROM championship_reigns cr LEFT JOIN championships c ON c.id = cr.championship_id LEFT JOIN superstars s ON s.id = cr.superstar_id WHERE c.id IS NULL OR s.id IS NULL) AS cr
  `);
  assert.deepEqual(orphanRes.rows[0], { rp: 0, mp: 0, m_ev: 0, cr: 0 });
});

test('ADMIN auth guards, login, protected CRUD across all 9 entities, and logout token revocation', async () => {
  // Unauthenticated guard check
  const unauth = await apiFetch('/admin/me');
  assert.equal(unauth.status, 401);

  const unauthPost = await apiFetch('/superstars', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Blocked', bio: 'Should not pass', finisher: 'None' }),
  });
  assert.equal(unauthPost.status, 401);

  // Admin Login
  const testAdminEmail = process.env.TEST_ADMIN_EMAIL;
  const testAdminPassword = process.env.TEST_ADMIN_PASSWORD;
  const loginRes = await apiFetch('/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testAdminEmail, password: testAdminPassword }),
  });
  assert.equal(loginRes.status, 200);
  adminToken = loginRes.body.data.token;
  assert.ok(adminToken);

  const meRes = await apiFetch('/admin/me', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.data.email, testAdminEmail);

  const statsRes = await apiFetch('/admin/stats', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(statsRes.status, 200);
  assert.equal(typeof statsRes.body.data.superstars, 'number');
  assert.ok(statsRes.body.data.male_superstars >= 52);
  assert.ok(statsRes.body.data.female_superstars >= 9);
  assert.equal(typeof statsRes.body.data.media, 'number');
  assert.equal(typeof statsRes.body.data.stories, 'number');

  // 1. Superstars CRUD + Validation
  const badSup = await apiFetch('/superstars', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({ name: 'X' }),
  });
  assert.equal(badSup.status, 400);

  const supCreate = await apiFetch('/superstars', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      name: 'API Test Gladiator',
      full_name: 'Test Gladiator Full',
      bio: 'Created by automated test suite to verify CRUD lifecycle.',
      finisher: 'Test Spear',
      alignment: 'Face',
      status: 'Active',
      banner_image_url: '/uploads/test-cover.jpg',
      debut_date: '2018-04-01',
      last_match_date: '2025-02-15',
      featured: true,
      source_references: 'Test Ledger Vol 1',
      verification_status: 'verified',
      is_published: true,
    }),
  });
  assert.equal(supCreate.status, 201);
  assert.equal(supCreate.body.data.banner_image_url, '/uploads/test-cover.jpg');
  assert.ok(String(supCreate.body.data.debut_date).startsWith('2018-04-01'));
  assert.ok(String(supCreate.body.data.last_match_date).startsWith('2025-02-15'));
  assert.equal(supCreate.body.data.featured, true);
  assert.equal(supCreate.body.data.source_references, 'Test Ledger Vol 1');
  assert.equal(supCreate.body.data.verification_status, 'verified');
  assert.equal(supCreate.body.data.is_published, true);
  const supId = supCreate.body.data.id;

  // Preserve source_references/verification_status when editing unrelated field, then test pending_verification
  const supUpd = await apiFetch(`/superstars/${supId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ moniker: 'The Verified One' }),
  });
  assert.equal(supUpd.status, 200);
  assert.equal(supUpd.body.data.moniker, 'The Verified One');
  assert.equal(supUpd.body.data.source_references, 'Test Ledger Vol 1');

  const supPending = await apiFetch(`/superstars/${supId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ verification_status: 'pending_verification', is_published: true }),
  });
  assert.equal(supPending.status, 200);
  assert.equal(supPending.body.data.verification_status, 'pending_verification');
  assert.equal(supPending.body.data.is_published, false);

  const supBadStatus = await apiFetch(`/superstars/${supId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ verification_status: 'invalid_flag' }),
  });
  assert.equal(supBadStatus.status, 400);

  // 2. Rivalries + 3. Rivalry Timeline CRUD
  const rivCreate = await apiFetch('/rivalries', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      title: 'Test Rivalry Clash',
      start_year: 2025,
      status: 'Ongoing',
      summary: 'Automated rivalry test entry verifying transactional creation.',
      participants: [{ superstar_id: supId, side: 'A', role_label: 'Challenger' }],
      source_references: 'Rivalry Reference Note',
      verification_status: 'verified',
      is_published: true,
    }),
  });
  assert.equal(rivCreate.status, 201);
  assert.equal(rivCreate.body.data.source_references, 'Rivalry Reference Note');
  const rivId = rivCreate.body.data.id;

  const rivUpd = await apiFetch(`/rivalries/${rivId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ intensity_rating: 10, is_published: false }),
  });
  assert.equal(rivUpd.status, 200);
  assert.equal(rivUpd.body.data.is_published, false);
  assert.equal(rivUpd.body.data.source_references, 'Rivalry Reference Note');

  const tlCreate = await apiFetch(`/rivalries/${rivId}/timeline`, {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      moment_date: '2025-05-01',
      title: 'Opening Confrontation',
      description: 'First verbal standoff in the center of the ring.',
      significance_order: 1,
    }),
  });
  assert.equal(tlCreate.status, 201);
  const tlId = tlCreate.body.data.id;

  const tlUpd = await apiFetch(`/rivalry-timeline/${tlId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ title: 'Updated Confrontation' }),
  });
  assert.equal(tlUpd.status, 200);
  assert.equal(tlUpd.body.data.title, 'Updated Confrontation');

  const tlDel = await apiFetch(`/rivalry-timeline/${tlId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tlDel.status, 200);

  // 4. Events + 5. Matches CRUD
  const evCreate = await apiFetch('/events', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      name: 'API Test Arena Special',
      event_date: '2025-07-04',
      venue: 'Test Arena',
      city: 'Chicago, IL',
      attendance: 15000,
      summary: 'Automated event created for backend REST API testing.',
      source_references: 'Event Program Archive',
      verification_status: 'verified',
      is_published: true,
    }),
  });
  assert.equal(evCreate.status, 201);
  assert.equal(evCreate.body.data.source_references, 'Event Program Archive');
  const evId = evCreate.body.data.id;

  const evUpd = await apiFetch(`/events/${evId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ attendance: 16200 }),
  });
  assert.equal(evUpd.status, 200);
  assert.equal(evUpd.body.data.source_references, 'Event Program Archive');
  assert.equal(evUpd.body.data.is_published, true);

  const matchCreate = await apiFetch('/matches', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      event_id: evId,
      rivalry_id: rivId,
      match_type: 'Steel Cage',
      stipulation: 'Test Cage Rules',
      duration_minutes: 20,
      rating: 4.5,
      winner_id: supId,
      participant_ids: [supId],
      match_date: '2025-07-04',
      summary: 'Test cage match completed cleanly.',
      source_references: 'Ringside Ledger 2025',
      verification_status: 'verified',
      is_published: true,
    }),
  });
  assert.equal(matchCreate.status, 201);
  assert.ok(String(matchCreate.body.data.match_date).startsWith('2025-07-04'));
  assert.equal(matchCreate.body.data.source_references, 'Ringside Ledger 2025');
  const matchId = matchCreate.body.data.id;

  const matchUpd = await apiFetch(`/matches/${matchId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ rating: 4.8 }),
  });
  assert.equal(matchUpd.status, 200);
  assert.equal(matchUpd.body.data.source_references, 'Ringside Ledger 2025');

  const matchDel = await apiFetch(`/matches/${matchId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(matchDel.status, 200);

  // 6. Championships + 7. Reigns CRUD
  const chCreate = await apiFetch('/championships', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      name: 'API Test Heritage Title',
      established_year: 2025,
      description: 'Automated test championship for backend CRUD verification.',
      belt_tier: 'secondary',
      source_references: 'Championship Lineage Chronicle',
      verification_status: 'verified',
      is_published: true,
    }),
  });
  assert.equal(chCreate.status, 201);
  assert.equal(chCreate.body.data.source_references, 'Championship Lineage Chronicle');
  const chId = chCreate.body.data.id;

  const chUpd = await apiFetch(`/championships/${chId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ prestige_score: 95 }),
  });
  assert.equal(chUpd.status, 200);
  assert.equal(chUpd.body.data.source_references, 'Championship Lineage Chronicle');

  const reignCreate = await apiFetch(`/championships/${chId}/reigns`, {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      superstar_id: supId,
      reign_number: 1,
      won_date: '2025-07-04',
      won_at_event_name: 'API Test Arena Special',
      is_current: true,
    }),
  });
  assert.equal(reignCreate.status, 201);
  const reignId = reignCreate.body.data.id;

  const reignUpd = await apiFetch(`/reigns/${reignId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ days_held: 45 }),
  });
  assert.equal(reignUpd.status, 200);

  const reignDel = await apiFetch(`/reigns/${reignId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(reignDel.status, 200);

  // 8. Blog Articles (Stories) CRUD + Draft / Published + Source References
  const storyCreate = await apiFetch('/articles', {
    method: 'POST',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      title: 'Automated Editorial Test Article',
      category: 'Rivalry Feature',
      excerpt: 'Short excerpt for automated test article verification.',
      content: '<p>Full editorial content created and verified during automated testing.</p>',
      status: 'draft',
      source_references: 'Archive Match Ledger 2025\nOfficial Ringside Chronicle Vol. 4',
    }),
  });
  assert.equal(storyCreate.status, 201);
  assert.equal(storyCreate.body.data.status, 'draft');
  assert.ok(storyCreate.body.data.source_references.includes('Archive Match Ledger'));
  const storyId = storyCreate.body.data.id;
  const storySlug = storyCreate.body.data.slug;

  const publicStoriesWhileDraft = await apiFetch('/stories?limit=50');
  assert.equal(publicStoriesWhileDraft.status, 200);
  assert.equal(publicStoriesWhileDraft.body.data.some((item) => item.id === storyId), false);

  const adminStoriesWithDrafts = await apiFetch('/stories?limit=50&include_drafts=true', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminStoriesWithDrafts.status, 200);
  assert.equal(adminStoriesWithDrafts.body.data.some((item) => item.id === storyId), true);

  const storyUpd = await apiFetch(`/articles/${storyId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({ read_time_minutes: 9, status: 'published' }),
  });
  assert.equal(storyUpd.status, 200);
  assert.equal(storyUpd.body.data.status, 'published');

  const publishedSlugRes = await apiFetch(`/stories/${storySlug}`);
  assert.equal(publishedSlugRes.status, 200);
  assert.equal(publishedSlugRes.body.data.status, 'published');

  const storyDel = await apiFetch(`/articles/${storyId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(storyDel.status, 200);

  // 9. Media Records Upload Validation + CRUD
  // 9a. Reject invalid forged PNG payload
  const badForm = new FormData();
  badForm.append('title', 'Invalid Fake PNG');
  badForm.append('file', new Blob(['not a valid png!'], { type: 'image/png' }), 'bad.png');
  const badMedia = await apiFetch('/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: badForm,
  });
  assert.equal(badMedia.status, 400);

  // 9b. Accept valid 1x1 PNG upload
  const validPngBytes = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const goodForm = new FormData();
  goodForm.append('title', 'Test Valid Arena PNG');
  goodForm.append('alt_text', '1x1 test PNG');
  goodForm.append('file', new Blob([validPngBytes], { type: 'image/png' }), 'arena-test.png');

  const mediaCreate = await apiFetch('/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: goodForm,
  });
  assert.equal(mediaCreate.status, 201);
  const mediaId = mediaCreate.body.data.id;
  assert.ok(mediaCreate.body.data.public_url.startsWith('/uploads/'));

  const mediaUpd = await apiFetch(`/media/${mediaId}`, {
    method: 'PUT',
    headers: authJsonHeaders(),
    body: JSON.stringify({
      title: 'Updated Arena PNG',
      is_licensed: true,
      license_notes: 'Original editorial asset for test verification',
    }),
  });
  assert.equal(mediaUpd.status, 200);
  assert.equal(mediaUpd.body.data.is_licensed, true);
  assert.equal(mediaUpd.body.data.license_notes, 'Original editorial asset for test verification');

  const mediaDel = await apiFetch(`/media/${mediaId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(mediaDel.status, 200);

  // 10. Public Contact Submission + Admin Inbox Lifecycle
  const contactPost = await apiFetch('/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'E2E Archive Verifier',
      email: 'verifier@rawiswar.com',
      subject: 'Automated Contact E2E Verification',
      category: 'General Inquiry',
      message: 'Testing end-to-end PostgreSQL contact submission and admin triage.',
    }),
  });
  assert.equal(contactPost.status, 201);
  const contactId = contactPost.body.data.id;

  const inboxGet = await apiFetch('/contact', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(inboxGet.status, 200);
  assert.equal(inboxGet.body.data.some((m) => m.id === contactId), true);

  const inboxPatch = await apiFetch(`/contact/${contactId}`, {
    method: 'PATCH',
    headers: authJsonHeaders(),
    body: JSON.stringify({ status: 'read' }),
  });
  assert.equal(inboxPatch.status, 200);

  const inboxDel = await apiFetch(`/contact/${contactId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(inboxDel.status, 200);

  // Clean up test parent entities
  assert.equal(
    (await apiFetch(`/championships/${chId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status,
    200
  );
  assert.equal(
    (await apiFetch(`/events/${evId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status,
    200
  );
  assert.equal(
    (await apiFetch(`/rivalries/${rivId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status,
    200
  );
  assert.equal(
    (await apiFetch(`/superstars/${supId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status,
    200
  );

  // Admin Logout + Token Revocation Check
  const logoutRes = await apiFetch('/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(logoutRes.status, 200);

  const afterLogoutMe = await apiFetch('/admin/me', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(afterLogoutMe.status, 401);
});
