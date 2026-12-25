import { describe, expect, it } from "vitest";
import { REAL_SOURCES as AIRLINE_OCC } from "@/components/dashboards/AirlineOcc.real";
import { PORT_SOURCES as CONTAINER_TERMINAL } from "@/components/dashboards/ContainerTerminal.data";
import { SOURCES as CRYPTO_TRADING } from "@/components/dashboards/CryptoTrading.real";
import { SOURCES as EARTHQUAKE_WATCH } from "@/components/dashboards/EarthquakeWatch.real";
import { SOURCES as ELECTION_NIGHT } from "@/components/dashboards/ElectionNight.real";
import { SOURCES as GRID_CONTROL } from "@/components/dashboards/GridControl.real";
import { SOURCES as HEDGE_FUND } from "@/components/dashboards/HedgeFund.real";
import { SOURCES as HOSPITAL_CAPACITY } from "@/components/dashboards/HospitalCapacity.real";
import { SOURCES as MARS_MISSION } from "@/components/dashboards/MarsMission.real";
import { SOURCES as MATCH_DAY } from "@/components/dashboards/MatchDay.real";
import { REAL_SOURCES as METRO_CONTROL } from "@/components/dashboards/MetroControl.data";
import { SOURCES as NUCLEAR_PLANT } from "@/components/dashboards/NuclearPlant.real";
import { SOURCES as OFFSHORE_WIND } from "@/components/dashboards/OffshoreWind.real";
import { SOURCES as PHARMA_PIPELINE } from "@/components/dashboards/PharmaPipeline.real";
import { SOURCES as RANK_RACE } from "@/components/dashboards/RankRace.real";
import { SOURCES as RETIREMENT_ODDS } from "@/components/dashboards/RetirementOdds.real";
import { SOURCES as SECURITY_OPS } from "@/components/dashboards/SecurityOps.real";
import { SOURCES as SKI_RESORT } from "@/components/dashboards/SkiResort.real";
import { SOURCES as TAXI_FLEET } from "@/components/dashboards/TaxiFleet.real";
import { SOURCES as TRADING_DESK } from "@/components/dashboards/TradingDesk.real";
import { DASHBOARDS } from "@/lib/dashboards";
import { siteOf, type Source } from "@/lib/real-data";

/**
 * The sources each real-data dashboard names under its charts, from the module its source line reads. A dashboard
 * has real data when its catalog entry says where the data comes from (`data`).
 */
const SOURCES: Record<string, readonly Source[]> = {
  "airline-occ": AIRLINE_OCC,
  "container-terminal": Object.values(CONTAINER_TERMINAL),
  "crypto-trading": CRYPTO_TRADING,
  "earthquake-watch": Object.values(EARTHQUAKE_WATCH),
  "election-night": ELECTION_NIGHT,
  "grid-control": GRID_CONTROL,
  "hedge-fund": HEDGE_FUND,
  "hospital-capacity": HOSPITAL_CAPACITY,
  "mars-mission": MARS_MISSION,
  "match-day": MATCH_DAY,
  "metro-control": METRO_CONTROL,
  "nuclear-plant": NUCLEAR_PLANT,
  "offshore-wind": OFFSHORE_WIND,
  "pharma-pipeline": PHARMA_PIPELINE,
  "rank-race": RANK_RACE,
  "retirement-odds": RETIREMENT_ODDS,
  "security-ops": SECURITY_OPS,
  "ski-resort": SKI_RESORT,
  "taxi-fleet": TAXI_FLEET,
  "trading-desk": TRADING_DESK,
};

/**
 * Dashboards whose sources all sit on one site, each with the reason it is still sound. Keep this list short: a
 * second, independent site is always the better fix.
 */
const ONE_SITE: Record<string, string> = {};

describe("real-data dashboards", () => {
  it("each export their sources, and every dashboard with real data is listed", () => {
    const real = DASHBOARDS.filter((d) => d.data).map((d) => d.slug);
    expect(real.length).toBeGreaterThan(0);
    expect(Object.keys(SOURCES).sort()).toEqual([...real].sort());
  });

  it("name at least two pages, each linked once, with a short name and a well-formed URL", () => {
    for (const [slug, sources] of Object.entries(SOURCES)) {
      expect(sources.length, slug).toBeGreaterThanOrEqual(2);
      expect(new Set(sources.map((s) => s.url)).size, slug).toBe(sources.length);
      for (const s of sources) {
        expect(s.url, slug).toMatch(/^https:\/\/[^\s]+$/);
        expect(s.name.trim(), slug).not.toBe("");
        expect(s.name.length, slug).toBeLessThanOrEqual(40);
        expect(s.name, slug).not.toMatch(/·| and |, /);
      }
    }
  });

  it("cite at least two different sites, apart from the listed exceptions", () => {
    const oneSite = Object.entries(SOURCES)
      .filter(([, sources]) => new Set(sources.map((s) => siteOf(s.url))).size < 2)
      .map(([slug]) => slug);
    expect(oneSite.filter((slug) => !(slug in ONE_SITE)), "dashboards whose sources all sit on one site").toEqual([]);
    expect(Object.keys(ONE_SITE).filter((slug) => !oneSite.includes(slug)), "exceptions that are no longer needed").toEqual([]);
    for (const [slug, why] of Object.entries(ONE_SITE)) expect(why.length, slug).toBeGreaterThan(40);
  });
});

describe("siteOf", () => {
  it("folds a publisher's subdomains into one site and keeps country suffixes apart", () => {
    expect(siteOf("https://science.nasa.gov/x")).toBe("nasa.gov");
    expect(siteOf("https://nssdc.gsfc.nasa.gov/planetary/factsheet/")).toBe("nasa.gov");
    expect(siteOf("https://www.metoffice.gov.uk/a")).toBe("metoffice.gov.uk");
    expect(siteOf("https://www.ons.gov.uk/b")).toBe("ons.gov.uk");
    expect(siteOf("https://www.abs.gov.au/c")).toBe("abs.gov.au");
    expect(siteOf("https://bmrs.elexon.co.uk.")).toBe("elexon.co.uk");
    expect(siteOf("https://iau-a3.gitlab.io/NSFA/")).toBe("iau-a3.gitlab.io");
  });
});
