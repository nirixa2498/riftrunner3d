/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { GameMode } from '../types/game';
import { getLevelConfig } from './levels';

export type GhostStateFlag = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=run, 1=jump, 2=slide, 3=dash, 4=grind, 5=glide, 6=wallrun

export interface GhostSample {
  tMs: number;
  x: number;
  y: number;
  z: number;
  flag: GhostStateFlag;
}

export interface GhostRunRecord {
  id: string;
  ownerId: string;
  displayName: string;
  mode: GameMode;
  levelId: number;
  heroId: string;
  heroColorHex: number;
  score: number;
  distance: number;
  durationMs: number;
  samplesCompact: string;
  isPaceBot?: boolean;
  createdAtMs: number;
}

const LOCAL_GHOSTS_KEY = 'rift_runner_3d_ghosts_v1';
const MAX_LOCAL_GHOSTS = 12;
const MAX_SERIALIZED_SAMPLES = 160;
const SAMPLE_INTERVAL_MS = 160;

function sanitizeGhostId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96) || 'ghost_run';
}

function getBucketKey(mode: GameMode, levelId: number): string {
  if (mode === 'endless') return 'endless_0';
  if (mode === 'boss_rush') return 'boss_rush_999';
  return `adventure_${Math.max(1, levelId)}`;
}

/**
 * Serializes samples into a compact `;`-delimited string: "t,x,y,z,f;..."
 * Keeps Firestore documents well under 5 KiB even for long runs.
 */
export function encodeGhostSamples(samples: GhostSample[]): string {
  if (samples.length === 0) return '';
  let source = samples;
  if (samples.length > MAX_SERIALIZED_SAMPLES) {
    const downsampled: GhostSample[] = [];
    for (let i = 0; i < MAX_SERIALIZED_SAMPLES; i++) {
      const idx = Math.min(
        samples.length - 1,
        Math.round((i / (MAX_SERIALIZED_SAMPLES - 1)) * (samples.length - 1))
      );
      downsampled.push(samples[idx]);
    }
    source = downsampled;
  }
  return source
    .map(
      (s) =>
        `${Math.round(s.tMs)},${s.x.toFixed(1)},${s.y.toFixed(1)},${s.z.toFixed(1)},${s.flag}`
    )
    .join(';');
}

export function decodeGhostSamples(compact: string): GhostSample[] {
  if (!compact || typeof compact !== 'string') return [];
  const parts = compact.split(';');
  const out: GhostSample[] = [];
  for (let i = 0; i < parts.length; i++) {
    const tokens = parts[i].split(',');
    if (tokens.length < 4) continue;
    const tMs = Number(tokens[0]);
    const x = Number(tokens[1]);
    const y = Number(tokens[2]);
    const z = Number(tokens[3]);
    const flag = (Number(tokens[4]) || 0) as GhostStateFlag;
    if (
      Number.isFinite(tMs) &&
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      Number.isFinite(z)
    ) {
      out.push({ tMs, x, y, z, flag });
    }
  }
  return out;
}

export class GhostRecorder {
  private samples: GhostSample[] = [];
  private lastSampleMs = -999;

  public reset() {
    this.samples = [];
    this.lastSampleMs = -999;
  }

  public record(
    elapsedMs: number,
    x: number,
    y: number,
    z: number,
    flag: GhostStateFlag
  ) {
    if (this.samples.length === 0 || elapsedMs - this.lastSampleMs >= SAMPLE_INTERVAL_MS) {
      this.lastSampleMs = elapsedMs;
      this.samples.push({ tMs: elapsedMs, x, y, z, flag });
      // Hard cap raw buffer in memory to prevent unbounded growth in marathon Endless runs
      if (this.samples.length > 640) {
        const next: GhostSample[] = [];
        for (let i = 0; i < this.samples.length; i += 2) {
          next.push(this.samples[i]);
        }
        this.samples = next;
      }
    }
  }

  public getSampleCount(): number {
    return this.samples.length;
  }

  public buildCompact(): string {
    return encodeGhostSamples(this.samples);
  }
}

export function sampleGhostAtTime(
  samples: GhostSample[],
  elapsedMs: number,
  out: { x: number; y: number; z: number; flag: GhostStateFlag }
): boolean {
  if (samples.length === 0) return false;
  if (elapsedMs <= samples[0].tMs) {
    out.x = samples[0].x;
    out.y = samples[0].y;
    out.z = samples[0].z;
    out.flag = samples[0].flag;
    return true;
  }
  const last = samples[samples.length - 1];
  if (elapsedMs >= last.tMs) {
    out.x = last.x;
    out.y = last.y;
    out.z = last.z;
    out.flag = last.flag;
    return true;
  }

  // Binary search for bracketing frames
  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].tMs <= elapsedMs) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = Math.max(1, b.tMs - a.tMs);
  const alpha = Math.max(0, Math.min(1, (elapsedMs - a.tMs) / span));
  out.x = a.x + (b.x - a.x) * alpha;
  out.y = a.y + (b.y - a.y) * alpha;
  out.z = a.z + (b.z - a.z) * alpha;
  out.flag = a.flag;
  return true;
}

/**
 * Synthesizes a competitive Rival Pace Ghost when no cloud/local player ghost exists yet,
 * so players immediately experience head-to-head holographic ghost racing from Run #1.
 */
export function buildRivalPaceGhost(mode: GameMode, levelId: number): GhostRunRecord {
  const cfg = getLevelConfig(levelId);
  const targetLen =
    mode === 'endless' ? 1400 : mode === 'boss_rush' ? 900 : Math.min(2200, Math.max(320, cfg.trackLength));
  const avgSpeed = mode === 'boss_rush' ? 23.5 : mode === 'endless' ? 25.5 : 21.5 + Math.min(7, levelId * 0.45);
  const durationMs = Math.round((targetLen / avgSpeed) * 1000);
  const lanes = [-2.4, 0, 2.4];
  const names = ['AETHER_VEX', 'NOVA_STRIDE', 'KAIRO_PRIME', 'SOLAR_DRIFT', 'NYX_PULSE'];
  const colors = [0x38bdf8, 0xe879f9, 0xfacc15, 0x34d399, 0xfb7185];
  const seed = Math.abs(levelId * 17 + (mode === 'endless' ? 5 : mode === 'boss_rush' ? 11 : 1));
  const samples: GhostSample[] = [];
  const count = 90;

  let laneIdx = 1;
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const tMs = Math.round(frac * durationMs);
    const z = frac * targetLen;
    if (i > 0 && i % 9 === 0) {
      laneIdx = (seed + i) % lanes.length;
    }
    const x = lanes[laneIdx];
    const isHop = i % 12 === 4 || i % 12 === 5;
    const y = isHop ? Math.sin(((i % 12) - 3.5) * 0.9) * 1.45 + 0.35 : 0.12;
    const flag: GhostStateFlag = isHop ? 1 : i % 15 === 8 ? 3 : 0;
    samples.push({ tMs, x, y: Math.max(0.1, y), z, flag });
  }

  return {
    id: `pace_${getBucketKey(mode, levelId)}`,
    ownerId: 'pace_rival',
    displayName: names[seed % names.length],
    mode,
    levelId: mode === 'endless' ? 0 : mode === 'boss_rush' ? 999 : levelId,
    heroId: 'vanguard',
    heroColorHex: colors[seed % colors.length],
    score: Math.round(targetLen * 1.85),
    distance: targetLen,
    durationMs,
    samplesCompact: encodeGhostSamples(samples),
    isPaceBot: true,
    createdAtMs: Date.now(),
  };
}

function loadLocalGhosts(): GhostRunRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_GHOSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLocalGhosts(list: GhostRunRecord[]) {
  try {
    localStorage.setItem(LOCAL_GHOSTS_KEY, JSON.stringify(list.slice(0, MAX_LOCAL_GHOSTS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalGhostRun(record: GhostRunRecord) {
  const bucket = getBucketKey(record.mode, record.levelId);
  const existing = loadLocalGhosts();
  const prevBest = existing.find((g) => getBucketKey(g.mode, g.levelId) === bucket);
  if (prevBest && prevBest.score >= record.score && prevBest.distance >= record.distance) {
    return;
  }
  const filtered = existing.filter((g) => getBucketKey(g.mode, g.levelId) !== bucket);
  persistLocalGhosts([record, ...filtered]);
}

export function getBestLocalGhostFor(mode: GameMode, levelId: number): GhostRunRecord | null {
  const bucket = getBucketKey(mode, levelId);
  const all = loadLocalGhosts();
  return all.find((g) => getBucketKey(g.mode, g.levelId) === bucket) || null;
}

/**
 * Fetches the top cloud ghost for a mode/level from Firestore `/ghostRuns`,
 * falling back cleanly to the best local ghost or synthesized Rival Pace Ghost.
 */
export async function fetchTopGhostForRun(
  mode: GameMode,
  levelId: number
): Promise<GhostRunRecord> {
  const normalizedLevel = mode === 'endless' ? 0 : mode === 'boss_rush' ? 999 : Math.max(1, levelId);
  const localBest = getBestLocalGhostFor(mode, normalizedLevel);

  if (auth.currentUser) {
    try {
      const q = query(
        collection(db, 'ghostRuns'),
        where('mode', '==', mode),
        where('levelId', '==', normalizedLevel),
        orderBy('score', 'desc'),
        limit(3)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docs = snap.docs.map((d) => {
          const data = d.data();
          const created =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            displayName: String(data.displayName || 'RIVAL'),
            mode: (data.mode as GameMode) || mode,
            levelId: Number(data.levelId) || normalizedLevel,
            heroId: String(data.heroId || 'vanguard'),
            heroColorHex: Number(data.heroColorHex) || 0x38bdf8,
            score: Number(data.score) || 0,
            distance: Number(data.distance) || 0,
            durationMs: Number(data.durationMs) || 1000,
            samplesCompact: String(data.samplesCompact || ''),
            createdAtMs: created,
          } satisfies GhostRunRecord;
        });

        // Prefer a different runner's ghost for real multiplayer competition if available
        const opponent = docs.find((g) => g.ownerId !== auth.currentUser?.uid) || docs[0];
        if (opponent && opponent.samplesCompact.length > 0) {
          if (!localBest || opponent.score >= localBest.score) {
            return opponent;
          }
        }
      }
    } catch {
      // Silently fall back to local/pace ghost when offline or rules/index pending
    }
  }

  return localBest || buildRivalPaceGhost(mode, normalizedLevel);
}

/**
 * Publishes a player's ghost run to Firestore `/ghostRuns` (only when authenticated with verified email).
 * Uses a deterministic per-user/mode/level document ID so storage stays compact and never spams documents.
 */
export async function uploadGhostRunToCloud(record: GhostRunRecord): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  if (record.samplesCompact.length < 16 || record.samplesCompact.length > 6000) return;
  if (record.distance < 80 || record.score < 50) return;

  const normalizedLevel =
    record.mode === 'endless' ? 0 : record.mode === 'boss_rush' ? 999 : Math.max(1, record.levelId);
  const docId = sanitizeGhostId(`${user.uid}_${getBucketKey(record.mode, normalizedLevel)}`);

  try {
    await setDoc(doc(db, 'ghostRuns', docId), {
      ownerId: user.uid,
      displayName: (record.displayName || user.displayName || 'RIFT RUNNER').slice(0, 28),
      mode: record.mode,
      levelId: normalizedLevel,
      heroId: sanitizeGhostId(record.heroId || 'vanguard').slice(0, 48),
      heroColorHex: Math.max(0, Math.min(0xffffff, Math.round(record.heroColorHex || 0x38bdf8))),
      score: Math.max(0, Math.min(100000000, Math.round(record.score))),
      distance: Math.max(0, Math.min(10000000, Math.round(record.distance))),
      durationMs: Math.max(500, Math.min(3600000, Math.round(record.durationMs))),
      samplesCompact: record.samplesCompact.slice(0, 6000),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking best-effort multiplayer ghost upload
  }
}
