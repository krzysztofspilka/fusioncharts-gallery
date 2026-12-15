export interface MapWiki {
  title: string;
  summary: string;
  fact: string;
}

type Shard = () => Promise<{ default: Record<string, MapWiki> }>;

const SHARDS: Record<string, Shard> = {
  a: () => import("@/lib/map-wiki/a.json"),
  b: () => import("@/lib/map-wiki/b.json"),
  c: () => import("@/lib/map-wiki/c.json"),
  d: () => import("@/lib/map-wiki/d.json"),
  e: () => import("@/lib/map-wiki/e.json"),
  f: () => import("@/lib/map-wiki/f.json"),
  g: () => import("@/lib/map-wiki/g.json"),
  h: () => import("@/lib/map-wiki/h.json"),
  i: () => import("@/lib/map-wiki/i.json"),
  j: () => import("@/lib/map-wiki/j.json"),
  k: () => import("@/lib/map-wiki/k.json"),
  l: () => import("@/lib/map-wiki/l.json"),
  m: () => import("@/lib/map-wiki/m.json"),
  n: () => import("@/lib/map-wiki/n.json"),
  o: () => import("@/lib/map-wiki/o.json"),
  p: () => import("@/lib/map-wiki/p.json"),
  q: () => import("@/lib/map-wiki/q.json"),
  r: () => import("@/lib/map-wiki/r.json"),
  s: () => import("@/lib/map-wiki/s.json"),
  t: () => import("@/lib/map-wiki/t.json"),
  u: () => import("@/lib/map-wiki/u.json"),
  v: () => import("@/lib/map-wiki/v.json"),
  w: () => import("@/lib/map-wiki/w.json"),
  x: () => import("@/lib/map-wiki/x.json"),
  y: () => import("@/lib/map-wiki/y.json"),
  z: () => import("@/lib/map-wiki/z.json"),
};

export async function loadMapWiki(alias: string): Promise<MapWiki | null> {
  const load = SHARDS[alias.charAt(0)];
  if (!load) return null;
  const shard = (await load()).default;
  return shard[alias] ?? null;
}
