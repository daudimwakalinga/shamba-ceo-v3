#!/usr/bin/env node
/**
 * 1-Command Cloud Feedback Pull & Resolve CLI for Antigravity
 * Usage:
 *   node sync_lukamaja_feedback.mjs
 *   node sync_lukamaja_feedback.mjs --resolve <id> --note "Updated Video 01 headline"
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_BASE = 'https://kba-whatsapp-ai.onrender.com/api/shamba-ceo-review';
const INBOX_DIR = path.join(__dirname, '_lukamaja_cloud_inbox');
const AUDIO_DIR = path.join(INBOX_DIR, 'audio');
const WA_VIDEOS_DIR = path.join(__dirname, '_lukamaja_whatsapp_assets', 'videos');
const DL_CLOUD_MIRROR = 'C:\\Users\\NETPOA\\Downloads\\Jenga_Wealth_Submission_Pack_Dec2026\\09_Lukamaja_Feedback_&_Raw_Ad_Assets\\cloud_media';
const REPORT_PATH = path.join(INBOX_DIR, 'LUKAMAJA_LIVE_FEEDBACK.md');

for (const d of [AUDIO_DIR, WA_VIDEOS_DIR, DL_CLOUD_MIRROR]) {
  fs.mkdirSync(d, { recursive: true });
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--resolve' && argv[i + 1]) {
      out.resolveId = Number(argv[++i]);
    } else if (argv[i] === '--note' && argv[i + 1]) {
      out.note = String(argv[++i]);
    }
  }
  return out;
}

async function resolveEntry(id, note) {
  const res = await fetch(`${API_BASE}/entries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'applied', resolution_note: note || 'Imefanyiwa kazi' }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`Failed to resolve #${id}: ${JSON.stringify(data)}`);
  }
  console.log(`RESOLVED #${id} -> status="${data.entry.status}" note="${data.entry.resolution_note}"`);
}

async function syncAll() {
  const res = await fetch(`${API_BASE}/entries`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching entries from ${API_BASE}/entries`);
  const data = await res.json();
  if (!data.ok || !Array.isArray(data.entries)) {
    throw new Error(`Unexpected response: ${JSON.stringify(data)}`);
  }

  const entries = data.entries;
  let downloaded = 0;
  for (const e of entries) {
    if (e.audio_filename && e.audio_url) {
      const safeName = path.basename(e.audio_filename);
      const localPath = path.join(AUDIO_DIR, safeName);
      if (!fs.existsSync(localPath)) {
        const ar = await fetch(e.audio_url);
        if (ar.ok) {
          const buf = Buffer.from(await ar.arrayBuffer());
          fs.writeFileSync(localPath, buf);
          downloaded++;
        }
      }
      if (fs.existsSync(localPath)) {
        const mirrorPath = path.join(DL_CLOUD_MIRROR, safeName);
        if (!fs.existsSync(mirrorPath)) {
          fs.copyFileSync(localPath, mirrorPath);
        }
        if (path.extname(safeName).toLowerCase() === '.mp4') {
          const waVidPath = path.join(WA_VIDEOS_DIR, safeName);
          if (!fs.existsSync(waVidPath)) {
            fs.copyFileSync(localPath, waVidPath);
          }
        }
      }
      e._local_audio = localPath;
    }
  }

  const lines = [
    '# Shamba CEO Masterclass — Live Co-Founder Cloud Feedback',
    '',
    `- **Synced At:** ${new Date().toISOString()}`,
    `- **Total Entries:** ${entries.length} (Open: ${entries.filter((x) => x.status !== 'applied').length} | Applied: ${entries.filter((x) => x.status === 'applied').length})`,
    `- **New Audio Files Downloaded:** ${downloaded}`,
    '',
  ];

  if (entries.length === 0) {
    lines.push('_No cloud feedback entries yet. Waiting for Mr. Lukamaja to record voice or write notes._');
  } else {
    const groups = new Map();
    for (const e of entries) {
      const key = `${e.page_id} :: ${e.section_label || e.section_id}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }

    for (const [groupTitle, items] of groups.entries()) {
      lines.push(`## ${groupTitle}`);
      lines.push('');
      for (const e of items) {
        const st = e.status === 'applied' ? 'APPLIED' : 'OPEN';
        lines.push(`### Entry #${e.id} [${st}] — ${e.author || 'Lukamaja'} (${e.created_at})`);
        if (e.text_body) {
          lines.push(`- **Written Note:** ${e.text_body}`);
        }
        if (e._local_audio) {
          const fileUrl = 'file:///' + e._local_audio.replace(/\\/g, '/');
          lines.push(`- **Voice Audio (${Number(e.audio_duration_sec || 0).toFixed(1)}s):** [${path.basename(e._local_audio)}](${fileUrl})`);
        }
        if (e.transcript) {
          lines.push(`- **AI Transcript:** ${e.transcript}`);
        }
        if (e.resolution_note) {
          lines.push(`- **Resolution Note:** ${e.resolution_note}`);
        }
        lines.push('');
      }
    }
  }

  fs.writeFileSync(REPORT_PATH, lines.join('\n'), 'utf8');
  console.log(`SYNC OK: ${entries.length} entries (${downloaded} new audio) -> ${REPORT_PATH}`);
}

const args = parseArgs(process.argv.slice(2));
if (args.resolveId) {
  await resolveEntry(args.resolveId, args.note || '');
}
await syncAll();
