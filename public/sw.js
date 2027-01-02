'use strict';
const CACHE_NAME = 'chemlab-pro-shell-v199';
const SHELL = ['/', '/innovation.js', '/additives.js', '/develop.js', '/eu-additives.json', '/ingredient-catalog.js', '/column-line.js', '/evaluation.js', '/aroma.js', '/ingredient-notes.js', '/grades.js', '/colour-lab.js', '/designer.js', '/evidence.js', '/mentor.js', '/guide.js', '/hybrid.js', '/factory.js', '/solver.js', '/dossier.js', '/own-data.js', '/own-panel.js', '/samples.js', '/studio.js', '/dossier-panel.js', '/mentor-panel.js', '/factory-panel.js', '/desk.js', '/kilavuz.html', '/adviser.js', '/radar.js', '/openai-work.js', '/stage-coach.js', '/stage-memory.js', '/studio-jobs.js', '/lot-reference.js', '/pilot-review.js', '/plant-profile.js', '/process-curve.js', '/batch-review.js', '/batch-panel.js', '/response-study.js', '/study-panel.js', '/factory-lab.js', '/feasibility.js', '/pilot-lab.js', '/colour-advisor.js', '/pilot.js', '/archive-health.js', '/archive-local.js', '/archive-roles.js', '/archive-workbook.js', '/archive-vault.js', '/draft.js', '/company-panel.js', '/claim-trace.js', '/expert-panel.js', '/material-form.js', '/material-panel.js', '/sector-brief.js', '/rd-engine.js', '/deliberation-panel.js', '/workspace.css', '/app.css', '/provider-gate.js', '/workspace.js', '/research-desk.js', '/market-review.js', '/batch-cost.js', '/engineering.js', '/drying.js', '/spray-history.js', '/measurement-review.js', '/experiment-backup.js', '/brief.js', '/formulation.js', '/role-profile.js', '/assay.js', '/qc-dose.js', '/projects.js', '/project-sync.js', '/project-panel.js', '/offers.js', '/food-lab.js', '/production.js', '/extraction-balance.js', '/manifest.webmanifest', '/icon.svg', '/icon-180.png', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('chemlab-pro-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Only serve the installed public shell offline. No arbitrary paths or query strings.
  if (url.search || !SHELL.includes(url.pathname)) return;
  event.respondWith(fetch(request).then(async response => {
    if (response.ok) return response;
    return (await caches.match(url.pathname)) || response;
  }).catch(() => caches.match(url.pathname)));
});
