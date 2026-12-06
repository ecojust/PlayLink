// Saved game sessions in localStorage: a small index for the title screen plus one blob per game.
import { Difficulty, Realm, Season } from '../game/config';
import type { Game, SaveData } from '../game/game';

export interface SessionMeta {
  id: string;
  difficulty: Difficulty;
  /** Missing for sessions saved before the day realm existed (= night). */
  realm?: Realm;
  /** Missing for sessions saved before seasons existed. */
  season?: Season | null;
  night: number; // the night being fought, or the one coming up
  inNight: boolean; // saved in the middle of a night
  beacon: number; // Beacon health, 0..1
  kills: number;
  won: boolean;
  attempts: number;
  /** The Beacon fell; the session can be respawned from a checkpoint. */
  fallen: boolean;
  created: number;
  updated: number;
}

/** What's stored per session: the live game plus checkpoints from recent build phases (for respawning). */
export interface SessionBlob {
  v: 2;
  game: SaveData;
  checkpoints: SaveData[];
  /** Set when the Beacon fell on this night. */
  fallenNight?: number;
}

const INDEX = 'lumen.sessions';
const DATA = 'lumen.session.';
const MAX = 12;

function readIndex(): SessionMeta[] {
  try {
    const v = JSON.parse(localStorage.getItem(INDEX) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeIndex(list: SessionMeta[]) {
  try {
    localStorage.setItem(INDEX, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

/** Most recently played first. */
export function listSessions(): SessionMeta[] {
  return readIndex().sort((a, b) => b.updated - a.updated);
}

export function newSessionId(): string {
  const sessions = listSessions();
  const used = new Set(sessions.map(s => s.id));
  for (let slot = 0; slot < MAX; slot++) {
    if (!used.has(String(slot))) return String(slot);
  }
  return sessions[sessions.length - 1].id;
}

export function captureSession(id: string, g: Game, created: number, checkpoints: SaveData[], fallenNight?: number) {
  const meta: SessionMeta = {
    id,
    difficulty: g.difficulty,
    realm: g.realm,
    season: g.season,
    night: fallenNight ?? (g.phase === 'build' && !g.over ? g.wave + 1 : g.wave),
    inNight: g.phase === 'wave' && !fallenNight,
    beacon: Math.max(0, Math.min(1, g.coreHp / g.coreMaxHp)),
    kills: g.stats.kills,
    won: g.won,
    attempts: g.stats.attempts ?? 1,
    fallen: !!fallenNight,
    created,
    updated: Date.now(),
  };
  const data: SessionBlob = { v: 2, game: g.toSave(), checkpoints, fallenNight };
  return JSON.parse(JSON.stringify({ meta, data })) as { meta: SessionMeta; data: SessionBlob };
}

export function persistSession(snapshot: { meta: SessionMeta; data: SessionBlob }): boolean {
  const { meta, data } = snapshot;
  let list = readIndex().filter(s => s.id !== meta.id);
  list.unshift(meta);
  list.sort((a, b) => b.updated - a.updated);
  const removed = list.slice(MAX);
  list = list.slice(0, MAX);
  try {
    localStorage.setItem(DATA + meta.id, JSON.stringify(data));
    localStorage.setItem(INDEX, JSON.stringify(list));
  } catch { return false; }
  // Evict old slots only after both the new data and its index are committed.
  for (const old of removed) removeData(old.id);
  return true;
}

export function saveSession(id: string, g: Game, created: number, checkpoints: SaveData[], fallenNight?: number): boolean {
  return persistSession(captureSession(id, g, created, checkpoints, fallenNight));
}

export function loadSession(id: string): SessionBlob | null {
  try {
    const raw = localStorage.getItem(DATA + id);
    const d = raw ? JSON.parse(raw) : null;
    if (d?.v === 2) return d as SessionBlob;
    if (d?.v === 1) return { v: 2, game: d as SaveData, checkpoints: [] }; // older saves
    return null;
  } catch {
    return null;
  }
}

function removeData(id: string) {
  try {
    localStorage.removeItem(DATA + id);
  } catch {
    /* ignore */
  }
}

export function deleteSession(id: string): void {
  removeData(id);
  writeIndex(readIndex().filter((s) => s.id !== id));
}
