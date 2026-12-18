/**
 * Reference data for the security operations centre of Quillon Dynamics, a fictional manufacturer
 * with 25,000 endpoints. Every host, account, analyst and rule name here is made up.
 */

import { rng } from "@/lib/data";
import { TACTICS, TECHNIQUES } from "@/components/dashboards/SecurityOps.attack";

export const COMPANY = "Quillon Dynamics";
/** The fictional date the simulation runs on. */
export const DATE = { y: 2026, m: 12, d: 17 };

export type Severity = "critical" | "high" | "medium" | "low";
export const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
export const SEVERITY_LABEL: Record<Severity, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
/** Share of background alerts at each severity. */
export const SEVERITY_SHARE = [0.012, 0.088, 0.36, 0.54];

export interface Source {
  id: string;
  name: string;
  /** Events a second at the midday peak. */
  base: number;
  prefix: string;
}

/** Log sources, largest first so the stacked area keeps the big ones at the bottom. */
export const SOURCES: Source[] = [
  { id: "endpoint", name: "Endpoint", base: 64_000, prefix: "EDR" },
  { id: "network", name: "Network", base: 47_000, prefix: "NDR" },
  { id: "cloud", name: "Cloud", base: 22_500, prefix: "CLD" },
  { id: "identity", name: "Identity", base: 11_000, prefix: "IDP" },
  { id: "email", name: "Email", base: 6_500, prefix: "MAIL" },
];
export const SRC = { endpoint: 0, network: 1, cloud: 2, identity: 3, email: 4 } as const;

export type Tier = 1 | 2 | 3;
export const TIER_LABEL: Record<Tier, string> = { 1: "Tier 1, business critical", 2: "Tier 2, important", 3: "Tier 3, standard" };

export interface AssetGroup {
  id: string;
  name: string;
  /** Label for small treemap cells. */
  short: string;
  tier: Tier;
  /** Relative share of background alerts. */
  weight: number;
  assets: number;
}

export const GROUPS: AssetGroup[] = [
  { id: "office", short: "Office laptops", name: "Office laptops", tier: 3, weight: 4.4, assets: 14_200 },
  { id: "mail", short: "Mailboxes", name: "Mailboxes", tier: 3, weight: 3.1, assets: 16_800 },
  { id: "eng", short: "Engineering", name: "Engineering workstations", tier: 2, weight: 2.4, assets: 3_900 },
  { id: "cloud", short: "Cloud", name: "Cloud workloads", tier: 2, weight: 2.0, assets: 2_300 },
  { id: "web", short: "Web servers", name: "Web servers", tier: 2, weight: 1.6, assets: 140 },
  { id: "fin", short: "Finance laptops", name: "Finance laptops", tier: 2, weight: 1.2, assets: 610 },
  { id: "files", short: "File servers", name: "File servers", tier: 2, weight: 0.9, assets: 48 },
  { id: "build", short: "Build servers", name: "Build servers", tier: 3, weight: 0.9, assets: 64 },
  { id: "erp", short: "ERP", name: "ERP servers", tier: 1, weight: 0.8, assets: 22 },
  { id: "plant", short: "Plant network", name: "Plant control network", tier: 1, weight: 0.7, assets: 1_150 },
  { id: "exec", short: "Executives", name: "Executive devices", tier: 1, weight: 0.5, assets: 90 },
  { id: "dc", short: "Domain ctrl", name: "Domain controllers", tier: 1, weight: 0.5, assets: 12 },
  { id: "pay", short: "Payment DBs", name: "Payment databases", tier: 1, weight: 0.4, assets: 6 },
];
export const GROUP = Object.fromEntries(GROUPS.map((g, i) => [g.id, i])) as Record<string, number>;

export interface Country {
  id: string;
  name: string;
  /** Position on the FusionMaps world map, in its 715 by 405 base space. */
  x: number;
  y: number;
  /** Blocked connections an hour at midday. */
  blocked: number;
  /** Suspicious connections an hour that got past the edge and were flagged. */
  suspicious: number;
}

export const COUNTRIES: Country[] = [
  { id: "US", name: "United States", x: 130, y: 168, blocked: 2_400, suspicious: 18 },
  { id: "NL", name: "Netherlands", x: 355, y: 131, blocked: 1_350, suspicious: 14 },
  { id: "DE", name: "Germany", x: 365, y: 134, blocked: 980, suspicious: 9 },
  { id: "SG", name: "Singapore", x: 556, y: 253, blocked: 820, suspicious: 8 },
  { id: "IN", name: "India", x: 509, y: 205, blocked: 760, suspicious: 7 },
  { id: "BR", name: "Brazil", x: 230, y: 283, blocked: 610, suspicious: 6 },
  { id: "GB", name: "United Kingdom", x: 340, y: 126, blocked: 540, suspicious: 4 },
  { id: "FR", name: "France", x: 349, y: 147, blocked: 470, suspicious: 4 },
  { id: "JP", name: "Japan", x: 632, y: 168, blocked: 310, suspicious: 2 },
  { id: "CA", name: "Canada", x: 145, y: 112, blocked: 290, suspicious: 2 },
  { id: "AU", name: "Australia", x: 620, y: 316, blocked: 180, suspicious: 1 },
  { id: "ZA", name: "South Africa", x: 392, y: 327, blocked: 140, suspicious: 1 },
];
export const NL = COUNTRIES.findIndex((c) => c.id === "NL");
export const HQ = { name: "Head office, Chicago", x: 166, y: 154 };

export interface Analyst {
  name: string;
  shift: 0 | 1 | 2;
}

const SHIFTS = [
  { name: "Day", from: 7, to: 15 },
  { name: "Evening", from: 15, to: 23 },
  { name: "Night", from: 23, to: 7 },
];

const NAMES = [
  ["Priya N.", "Marcus O.", "Lena V.", "Tomás R.", "Aiko S.", "Grace M.", "Idris K.", "Sofia L.", "Ben H.", "Nadia F."],
  ["Omar J.", "Hannah W.", "Diego C.", "Mei L.", "Felix B.", "Ruth A.", "Kwame D.", "Ines P.", "Jonah T.", "Zara Q."],
  ["Arjun P.", "Clara E.", "Mateo G.", "Yara H.", "Leo S.", "Noor A.", "Ewan M.", "Lucia R.", "Sami K.", "Vera D."],
];

export const ANALYSTS: Analyst[] = NAMES.flatMap((names, shift) => names.map((name) => ({ name, shift: shift as 0 | 1 | 2 })));

export function onShift(a: Analyst, hourOfDay: number): boolean {
  const { from, to } = SHIFTS[a.shift];
  return from < to ? hourOfDay >= from && hourOfDay < to : hourOfDay >= from || hourOfDay < to;
}

/** Response targets in minutes, by severity. */
export const SLA = {
  detect: { critical: 15, high: 30, medium: 60 },
  respond: { critical: 60, high: 240, medium: 720 },
} as const;
export type SlaSeverity = keyof typeof SLA.detect;

/** Coverage of the techniques the threat model ranks as priority. */
export const COVERAGE_TARGET = 80;

export interface TechniqueProfile {
  covered: boolean;
  priority: boolean;
  sources: number[];
  detections: string[];
  /** Relative share of background alerts, zero when not covered. */
  weight: number;
}

const TACTIC_SOURCES: number[][] = [
  [SRC.network],
  [SRC.network],
  [SRC.email, SRC.network, SRC.identity],
  [SRC.endpoint],
  [SRC.endpoint, SRC.identity],
  [SRC.endpoint],
  [SRC.endpoint],
  [SRC.endpoint, SRC.identity],
  [SRC.endpoint, SRC.network],
  [SRC.endpoint, SRC.network, SRC.identity],
  [SRC.endpoint, SRC.cloud],
  [SRC.network],
  [SRC.network, SRC.cloud],
  [SRC.endpoint],
];

/** Chance that a technique first listed under each tactic has a working detection. */
const TACTIC_COVERAGE = [0.08, 0, 0.8, 0.72, 0.6, 0.6, 0.45, 0.72, 0.36, 0.62, 0.4, 0.58, 0.55, 0.62];

const SOURCE_OVERRIDES: Record<string, number[]> = {
  T1651: [SRC.cloud],
  T1648: [SRC.cloud],
  T1578: [SRC.cloud],
  T1535: [SRC.cloud],
  T1580: [SRC.cloud],
  T1538: [SRC.cloud],
  T1526: [SRC.cloud],
  T1619: [SRC.cloud],
  T1530: [SRC.cloud],
  T1537: [SRC.cloud],
  T1528: [SRC.cloud, SRC.identity],
  T1566: [SRC.email, SRC.network],
  T1598: [SRC.email],
  T1534: [SRC.email],
  T1114: [SRC.email, SRC.cloud],
  T1078: [SRC.identity, SRC.network],
  T1110: [SRC.identity],
  T1621: [SRC.identity],
  T1556: [SRC.identity, SRC.endpoint],
  T1111: [SRC.identity],
  T1098: [SRC.identity],
  T1136: [SRC.identity],
  T1133: [SRC.network, SRC.identity],
  T1021: [SRC.endpoint, SRC.network],
  T1046: [SRC.network],
  T1567: [SRC.network, SRC.cloud],
};

/** Named rules for the techniques the demo leans on. Other covered techniques get a generic rule name. */
const RULES: Record<string, [source: number, id: number, title: string][]> = {
  T1566: [
    [SRC.email, 21, "Link to newly registered domain"],
    [SRC.email, 34, "Credential lure detonation"],
    [SRC.email, 7, "Lookalike sender domain"],
  ],
  T1078: [
    [SRC.identity, 118, "Impossible travel sign-in"],
    [SRC.identity, 140, "Sign-in from hosting provider"],
  ],
  T1133: [[SRC.network, 77, "VPN session from new country"]],
  T1110: [
    [SRC.identity, 102, "Failed sign-in burst"],
    [SRC.identity, 109, "Password spray across accounts"],
  ],
  T1621: [[SRC.identity, 131, "Repeated MFA push denials"]],
  T1003: [
    [SRC.endpoint, 214, "LSASS memory access"],
    [SRC.endpoint, 219, "Credential dump tool signature"],
  ],
  T1021: [
    [SRC.endpoint, 301, "Remote service created over admin share"],
    [SRC.network, 312, "RDP from VPN pool to workstation"],
  ],
  T1046: [[SRC.network, 205, "Internal port scan"]],
  T1087: [[SRC.endpoint, 188, "Bulk directory queries"]],
  T1560: [[SRC.endpoint, 410, "Large archive on file server"]],
  T1567: [[SRC.network, 402, "Upload to unsanctioned cloud storage"]],
  T1114: [[SRC.email, 66, "New inbox forwarding rule"]],
  T1059: [
    [SRC.endpoint, 120, "Encoded PowerShell"],
    [SRC.endpoint, 122, "Script launched by Office app"],
  ],
  T1204: [[SRC.endpoint, 131, "Executable from downloads folder"]],
  T1486: [[SRC.endpoint, 501, "Mass file rename"]],
  T1496: [[SRC.endpoint, 520, "Cryptominer process"]],
  T1190: [[SRC.network, 30, "Exploit signature on web tier"]],
  T1528: [[SRC.cloud, 44, "Risky OAuth app consent"]],
  T1105: [[SRC.network, 150, "Tool download from new domain"]],
};

/** Techniques the demo needs covered, and the gaps it needs open. */
const FORCE_COVERED = new Set(["T1566", "T1078", "T1133", "T1110", "T1621", "T1003", "T1021", "T1046", "T1087", "T1560", "T1567", "T1114", "T1059", "T1204", "T1486", "T1496", "T1190", "T1528", "T1105", "T1071", "T1053", "T1547", "T1055", "T1036", "T1027", "T1218", "T1562", "T1070"]);
const FORCE_GAP = new Set(["T1570", "T1018", "T1074", "T1557", "T1539", "T1550", "T1048"]);
const PRE_PRIORITY = new Set(["T1595", "T1598", "T1586"]);
const FORCE_PRIORITY = new Set([...FORCE_COVERED, ...FORCE_GAP, "T1098", "T1136", "T1068", "T1003", "T1558", "T1555", "T1552", "T1490", "T1489", "T1485"]);

/** Background alert weight for the noisy techniques. Everything else is quiet. */
const NOISY: Record<string, number> = {
  T1566: 9,
  T1059: 7,
  T1204: 5,
  T1190: 4.5,
  T1105: 3.5,
  T1071: 3.2,
  T1036: 3,
  T1027: 2.6,
  T1218: 2.4,
  T1053: 2,
  T1547: 1.6,
  T1562: 1.4,
  T1189: 2.2,
  T1203: 1.8,
};

/** Techniques the scenario lights up stay quiet on a normal day. */
const QUIET = new Set(["T1078", "T1133", "T1110", "T1621", "T1003", "T1021", "T1046", "T1560", "T1567", "T1114", "T1087"]);

export const PROFILE: Record<string, TechniqueProfile> = (() => {
  const r = rng(1607);
  const firstTactic = new Map<string, number>();
  TACTICS.forEach((t, ti) => t.techniques.forEach(([id]) => !firstTactic.has(id) && firstTactic.set(id, ti)));
  const out: Record<string, TechniqueProfile> = {};
  for (const { id, name } of TECHNIQUES) {
    const ti = firstTactic.get(id) ?? 0;
    const pre = ti < 2;
    const roll = r();
    const priority = pre ? PRE_PRIORITY.has(id) : FORCE_PRIORITY.has(id) || roll < 0.5;
    const p = TACTIC_COVERAGE[ti] + (priority ? 0.18 : -0.22);
    const coverRoll = r();
    // Most pre-compromise activity happens outside the network, so only a scan detection exists there.
    const covered = pre ? id === "T1595" : FORCE_GAP.has(id) ? false : FORCE_COVERED.has(id) || coverRoll < p;
    const sources = SOURCE_OVERRIDES[id] ?? TACTIC_SOURCES[ti];
    let detections: string[] = [];
    if (covered) {
      const named = RULES[id];
      if (named) detections = named.map(([src, n, title]) => `${SOURCES[src].prefix}-${String(n).padStart(3, "0")} ${title}`);
      else {
        const count = 1 + Math.floor(r() * 2.4);
        detections = Array.from({ length: count }, (_, k) => {
          const src = sources[k % sources.length];
          return `${SOURCES[src].prefix}-${String(100 + Math.floor(r() * 800)).padStart(3, "0")} ${name}`;
        });
      }
    }
    const weight = !covered ? 0 : QUIET.has(id) ? 0.12 : (NOISY[id] ?? 0.25 + r() * 1.3);
    out[id] = { covered, priority, sources, detections, weight };
  }
  return out;
})();

export interface VulnBand {
  label: string;
  /** Open findings by severity: critical, high, medium, low. */
  counts: [number, number, number, number];
}

/** Open vulnerabilities by age. Critical findings must be fixed within 7 days, high within 30. */
export const VULNS: VulnBand[] = [
  { label: "0 to 7 days", counts: [11, 146, 612, 404] },
  { label: "8 to 30 days", counts: [7, 203, 884, 690] },
  { label: "31 to 90 days", counts: [4, 171, 1_096, 931] },
  { label: "Over 90 days", counts: [2, 88, 1_402, 2_086] },
];
export const VULN_SLA_DAYS = { critical: 7, high: 30 };
