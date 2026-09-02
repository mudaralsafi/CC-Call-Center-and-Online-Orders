// LIVE-ONLY NETWORK VERIFIER. Never include this in the Staging/local test command.
// It is retained for provenance only and must not be run during offline handoff review.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const baseUrl = process.argv[2] || 'https://YOUR_LIVE_NETLIFY_SITE.example';
const expectedRelease = process.argv[3] || '10.71.0';
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

async function fetchBytes(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return { response, bytes: Buffer.from(await response.arrayBuffer()) };
}

(async () => {
  const { response: indexResponse, bytes: remoteIndex } = await fetchBytes(`${baseUrl}/?verify=${Date.now()}`);
  const localIndex = fs.readFileSync(path.join(__dirname, 'index.html'));
  const html = remoteIndex.toString('utf8');

  if (!html.includes(`LIVE v${expectedRelease}`)) throw new Error('Live release title does not match.');
  if (!html.includes(`data-admin-ui-version="${expectedRelease}"`)) throw new Error('Live UI version does not match.');
  if (hash(remoteIndex) !== hash(localIndex)) throw new Error('Live index.html differs from the release candidate.');

  const requiredHeaders = {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'same-origin'
  };
  for (const [name, value] of Object.entries(requiredHeaders)) {
    if (indexResponse.headers.get(name) !== value) throw new Error(`Missing or invalid ${name} header.`);
  }
  if (!indexResponse.headers.get('content-security-policy')) throw new Error('Missing content-security-policy header.');
  if (!/no-store/i.test(indexResponse.headers.get('cache-control') || '')) throw new Error('index.html must not be cached.');

  const references = [...html.matchAll(/(?:src|href)="([^"?#]+)(?:\?[^"#]*)?"/g)]
    .map(match => match[1])
    .filter(value => !/^(?:https?:|data:|#)/i.test(value))
    .filter(value => fs.existsSync(path.join(__dirname, value)));
  const assets = [...new Set(references)];

  for (const asset of assets) {
    const local = fs.readFileSync(path.join(__dirname, asset));
    const { response, bytes } = await fetchBytes(`${baseUrl}/${asset}?verify=${Date.now()}`);
    if (hash(bytes) !== hash(local)) throw new Error(`Live asset differs: ${asset}`);
    if (/\.(?:js|css)$/i.test(asset) && !/immutable/i.test(response.headers.get('cache-control') || '')) {
      throw new Error(`Versioned asset is not immutable: ${asset}`);
    }
  }

  console.log(`PASS live v${expectedRelease}: index, ${assets.length} referenced assets, and security/cache headers verified.`);
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
