"use client";

import { useSyncExternalStore } from "react";
import { projects } from "@/lib/tpi-map";
import { audiences, platform, platformUi, sampleTree, tiles } from "@/lib/tpi-platform";

/**
 * The small store shared by the five previews of the platform section.
 * Nothing leaves the page: it is a preview, so a "funded" tree here is a
 * record in memory and nothing more.
 */

export type AudienceId = (typeof audiences)[number]["id"];
export type ProjectId = "ma" | "id";

export type LedgerRow = {
  key: string;
  id: string;
  /** How many trees the entry stands for (a visitor's order can be more than one). */
  count: number;
  event: string;
  hash: string;
  when: string;
  block: string;
  fullHash: string;
  evidence: string;
  /** True for an entry made by the visitor in this preview. */
  fresh: boolean;
};

/** The tree the certificate and the life line show. */
export type LatestTree = {
  id: string;
  project: ProjectId;
  date: string;
  /** The day it was funded, in the short form of the ledger and the life line: "24 Feb 2026". */
  day: string;
  /** Funded a moment ago: not in the ground yet. */
  pending: boolean;
  count: number;
};

export type PlatformState = {
  audience: AudienceId;
  project: ProjectId;
  qty: number;
  /** Goes up each time the calculator hands a number over, so the field can flash once. */
  qtyFlash: number;
  name: string;
  occasion: number;
  /** Trees the visitor has funded in this preview, per project. */
  fundedMa: number;
  fundedId: number;
  rows: LedgerRow[];
  latest: LatestTree;
  /** Trees the visitor has added to the sample forest. */
  forestAdded: number;
};

const sampleRows: LedgerRow[] = tiles.track.ledger.map((r) => ({ ...r, key: r.id + r.event, count: 1, fresh: false }));

const initial: PlatformState = {
  audience: "individuals",
  project: "ma",
  qty: 10,
  qtyFlash: 0,
  name: "",
  occasion: 0,
  fundedMa: 0,
  fundedId: 0,
  rows: sampleRows,
  latest: { id: sampleTree.id, project: sampleTree.project, date: sampleTree.date, day: sampleTree.life[0].date, pending: false, count: 1 },
  forestAdded: 0,
};

let state = initial;
const listeners = new Set<() => void>();

function set(patch: Partial<PlatformState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const clampQty = (n: number) => Math.min(9999, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

const pad = (n: number) => String(n).padStart(6, "0");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The id the next funded tree of a project would get. SAMPLE numbering: one after the project's funded count. */
export function nextTreeId(project: ProjectId, s: PlatformState = state) {
  const p = projects.find((x) => x.id === project);
  const base = (p?.trees ?? 0) + (project === "ma" ? s.fundedMa : s.fundedId) + 1;
  return `TPI-${project.toUpperCase()}-${pad(base)}`;
}

export type NewRecord = { id: string; hash: string; count: number; project: ProjectId };

export const store = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  setAudience(audience: AudienceId) {
    const a = audiences.find((x) => x.id === audience);
    const patch: Partial<PlatformState> = { audience };
    // Follow the audience with the quantity while the visitor has not chosen one outside the presets.
    const old = audiences.find((x) => x.id === state.audience);
    if (a && old && (old.quantities as readonly number[]).includes(state.qty)) patch.qty = a.quantities[2];
    set(patch);
  },
  setProject: (project: ProjectId) => set({ project }),
  setQty: (qty: number) => set({ qty: clampQty(qty) }),
  useNumber: (qty: number) => set({ qty: clampQty(qty), qtyFlash: state.qtyFlash + 1 }),
  setName: (name: string) => set({ name: name.slice(0, 48) }),
  setOccasion: (occasion: number) => set({ occasion }),
  /** Called from the button's handler: builds the record of a tree funded just now. */
  draft(): NewRecord {
    let hex = "";
    for (let i = 0; i < 64; i++) hex += Math.floor(Math.random() * 16).toString(16);
    return { id: nextTreeId(state.project), hash: "0x" + hex, count: state.qty, project: state.project };
  },
  /** The record arrives in the dashboard: a FUNDED tree, not a planted one. */
  commit(rec: NewRecord) {
    const now = new Date();
    const date = now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const day = `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
    const row: LedgerRow = {
      key: rec.id + rec.hash.slice(2, 8),
      id: rec.id,
      count: rec.count,
      event: platformUi.track.fundedEvent,
      hash: rec.hash.slice(0, 6) + "…" + rec.hash.slice(-4),
      when: day,
      block: platformUi.track.pendingBlock,
      fullHash: rec.hash,
      evidence: platformUi.track.fundedEvidence,
      fresh: true,
    };
    set({
      rows: [row, ...state.rows].slice(0, 7),
      latest: { id: rec.id, project: rec.project, date, day, pending: true, count: rec.count },
      fundedMa: state.fundedMa + (rec.project === "ma" ? rec.count : 0),
      fundedId: state.fundedId + (rec.project === "id" ? rec.count : 0),
    });
  },
  addToForest() {
    const left = tiles.fundraise.goal - tiles.fundraise.raised - state.forestAdded;
    if (left <= 0) return;
    set({ forestAdded: state.forestAdded + 1 });
  },
};

export function usePlatform(): PlatformState {
  return useSyncExternalStore(store.subscribe, store.get, () => initial);
}

export const money = (n: number) =>
  platform.currency + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n: number) => n.toLocaleString("en-US");
