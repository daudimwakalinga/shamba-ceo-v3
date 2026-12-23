#!/usr/bin/env node
/**
 * Permanent WhatsApp Media & Feedback Vault Sync for Mr. Lukamaja (255767215373)
 * Reads DASHBOARD_PIN silently from kba-whatsapp-ai/.env (never prints secrets).
 * Pulls all downloaded videos, photos, documents, and voice notes from Render /api/uploads/
 * into local permanent storage AND mirrors them into the Downloads Submission Pack.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_API = 'https://kba-whatsapp-ai.onrender.com';
const LUKA_PHONE = '255767215373';
const BIZ_SELF_PHONE = '255763071007';

const ASSETS_ROOT = path.join(__dirname, '_lukamaja_whatsapp_assets');
const VIDEOS_DIR = path.join(ASSETS_ROOT, 'videos');
const PHOTOS_DIR = path.join(ASSETS_ROOT, 'photos');
const VOICE_DIR = path.join(ASSETS_ROOT, 'voice_notes');
const DOCS_DIR = path.join(ASSETS_ROOT, 'documents');
const DL_VAULT = 'C:\\Users\\NETPOA\\Downloads\\Jenga_Wealth_Submission_Pack_Dec2026\\09_Lukamaja_Feedback_&_Raw_Ad_Assets';
const LOG_MD = path.join(DL_VAULT, 'LUKAMAJA_FEEDBACK_&_MEDIA_LOG.md');

for (const d of [VIDEOS_DIR, PHOTOS_DIR, VOICE_DIR, DOCS_DIR, DL_VAULT]) {
  fs.mkdirSync(d, { recursive: true });
}

function readDashboardPin() {
  const envPath = 'C:\\Users\\NETPOA\\.gemini\\antigravity\\scratch\\kba-whatsapp-ai\\.env';
  if (!fs.existsSync(envPath)) return '';
  const m = fs.readFileSync(envPath, 'utf8').match(/^DASHBOARD_PIN=(.*)$/m);
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
}

function folderForExt(ext) {
  const e = String(ext || '').toLowerCase();
  if (['.mp4', '.mov', '.3gp', '.mkv'].includes(e)) return VIDEOS_DIR;
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(e)) return PHOTOS_DIR;
  if (['.ogg', '.opus', '.mp3', '.m4a', '.aac', '.wav', '.webm'].includes(e)) return VOICE_DIR;
  return DOCS_DIR;
}

const pin = readDashboardPin();
const headers = pin ? { 'x-kba-pin': pin } : {};

async function fetchMsgs(phone) {
  const r = await fetch(`${BASE_API}/api/customers/${phone}/messages`, { headers, cache: 'no-store' });
  if (!r.ok) return [];
  const d = await r.json();
  return Array.isArray(d.messages) ? d.messages : [];
}

const lukaMsgs = await fetchMsgs(LUKA_PHONE);
const selfMsgs = await fetchMsgs(BIZ_SELF_PHONE);
const cloudRes = await fetch(`${BASE_API}/api/shamba-ceo-review/entries`, { cache: 'no-store' });
const cloudData = cloudRes.ok ? await cloudRes.json() : { entries: [] };
const cloudEntries = Array.isArray(cloudData.entries) ? cloudData.entries : [];

const downloadedFiles = [];
const allWaWithMedia = [
  ...lukaMsgs.map((m) => ({ ...m, _source: 'Lukamaja Chat' })),
  ...selfMsgs.filter((m) => m.created_at >= '2026-12-23T00:00:00').map((m) => ({ ...m, _source: 'Daudi Self-Chat (Today)' })),
];

for (const m of allWaWithMedia) {
  if (!m.media_path) continue;
  const fname = path.basename(String(m.media_path));
  const ext = path.extname(fname).toLowerCase();
  const targetDir = folderForExt(ext);
  const localPath = path.join(targetDir, fname);
  const mirrorPath = path.join(DL_VAULT, fname);
  if (!fs.existsSync(localPath)) {
    const r = await fetch(`${BASE_API}/api/uploads/${encodeURIComponent(fname)}`, { headers });
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(localPath, buf);
      fs.writeFileSync(mirrorPath, buf);
    } else {
      continue;
    }
  } else if (!fs.existsSync(mirrorPath)) {
    fs.copyFileSync(localPath, mirrorPath);
  }
  downloadedFiles.push({ fname, localPath, mirrorPath, source: m._source, msgType: m.msg_type, created_at: m.created_at, caption: m.body });
}

const md = [
  '# Lukamaja Feedback & Raw Ad Media Vault',
  '',
  `- **Updated:** ${new Date().toISOString()}`,
  `- **Permanent Vault:** \`${ASSETS_ROOT}\``,
  `- **Downloads Mirror:** \`${DL_VAULT}\``,
  `- **WhatsApp Media Files Saved:** ${downloadedFiles.length}`,
  `- **Cloud Notepad Entries:** ${cloudEntries.length}`,
  '',
  '## 1. Cloud Notepad Entries (Live from Shamba CEO V3 Portal)',
  '',
];

if (cloudEntries.length === 0) {
  md.push('_No cloud notepad entries yet._');
} else {
  for (const e of cloudEntries) {
    md.push(`### Entry #${e.id} [${e.status.toUpperCase()}] — ${e.section_label || e.section_id} (${e.created_at})`);
    if (e.text_body) md.push(`- **Written Note:** ${e.text_body}`);
    if (e.audio_filename) md.push(`- **Audio/Media File:** \`${e.audio_filename}\` (${Number(e.audio_duration_sec || 0).toFixed(1)}s)`);
    if (e.transcript) md.push(`- **Transcript:** ${e.transcript}`);
    if (e.resolution_note) md.push(`- **Resolution:** ${e.resolution_note}`);
    md.push('');
  }
}

md.push('## 2. Recent WhatsApp Conversation Messages (Lukamaja — `255767215373`)', '');
for (const m of lukaMsgs.filter((x) => x.id >= 2184)) {
  const mediaTag = m.media_path ? ` [MEDIA: \`${path.basename(m.media_path)}\`]` : '';
  md.push(`- **#${m.id}** \`${m.created_at}\` (${m.direction}/${m.msg_type})${mediaTag}: ${String(m.body || '').replace(/\n/g, ' ')}`);
}

md.push('', '## 3. Downloaded WhatsApp Videos / Photos / Voice Notes', '');
if (downloadedFiles.length === 0) {
  md.push('_No downloadable WhatsApp media stored on Render yet. For the 2 earlier videos sent at 15:04 EAT before auto-download was enabled, forward them once to your KBA WhatsApp or upload them inside the V3 Cloud Notepad (`Pakia Sauti / Video / Picha`) and re-run this script._');
} else {
  for (const f of downloadedFiles) {
    md.push(`- \`${f.fname}\` (${f.source}, ${f.msgType}, ${f.created_at}) — ${f.caption || ''}`);
  }
}

fs.writeFileSync(LOG_MD, md.join('\n'), 'utf8');
console.log(`WHATSAPP MEDIA SYNC OK: ${downloadedFiles.length} media files, ${cloudEntries.length} cloud entries -> ${LOG_MD}`);
