/** The parts of d3-voronoi-treemap the Voronoi Treemap demo uses; the package ships no types. */
declare module "d3-voronoi-treemap" {
  import type { HierarchyNode } from "d3-hierarchy";

  export interface VoronoiTreemap {
    /** Lays out the hierarchy: every node gets a `polygon`, a list of [x, y] points. */
    <Datum>(root: HierarchyNode<Datum>): void;
    clip(polygon: [number, number][]): VoronoiTreemap;
    prng(random: () => number): VoronoiTreemap;
    maxIterationCount(count: number): VoronoiTreemap;
    convergenceRatio(ratio: number): VoronoiTreemap;
  }

  export function voronoiTreemap(): VoronoiTreemap;
}
