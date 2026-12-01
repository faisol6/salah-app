// Compares the Thai translation version bundled in the app with the latest one on QuranEnc.
// Used by .github/workflows/quran-update-check.yml; also runnable by hand: node scripts/check-quran-update.mjs
// Set QURAN_LOCAL_VERSION to pretend the app has another version (for testing the reminder).
import { appendFileSync, readFileSync } from 'node:fs';

const meta = JSON.parse(readFileSync(new URL('../src/content/quran-meta.json', import.meta.url), 'utf8'));
const local = process.env.QURAN_LOCAL_VERSION || meta.version;

const res = await fetch('https://quranenc.com/api/v1/translations/list/th', { headers: { 'User-Agent': 'salah-app-update-check' } });
if (!res.ok) throw new Error(`QuranEnc API: ${res.status}`);
const latest = (await res.json()).translations.find((t) => t.key === meta.key);
if (!latest) throw new Error(`${meta.key} is no longer listed on QuranEnc — check https://quranenc.com manually`);

const outdated = latest.version !== local;
const updated = new Date(latest.last_update * 1000).toISOString().slice(0, 10);
console.log(`${meta.key}: app v${local}, QuranEnc v${latest.version} (${updated}) → ${outdated ? 'UPDATE NEEDED' : 'up to date'}`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `outdated=${outdated}\nlocal=${local}\nlatest=${latest.version}\nupdated=${updated}\nkey=${meta.key}\n`,
  );
}
