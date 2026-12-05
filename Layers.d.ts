/**
 * What a tile is, described in layers that belong to no rule set: the land or water beneath, how high it rises, what
 *  grows on it, where rivers run and anything else on it. A rule set's `TerrainConverter` turns these into its own
 *  terrain and features: one rule set makes Hills a terrain, another puts hills on top of the land beneath.
 */
/** The land or water beneath everything else. */
export declare const bases: readonly [
  'ocean',
  'coast',
  'grassland',
  'plains',
  'desert',
  'tundra',
  'snow'
];
export type Base = (typeof bases)[number];
/** How high the tile rises. */
export declare const reliefs: readonly ['flat', 'hills', 'mountains'];
export type Relief = (typeof reliefs)[number];
/** What grows on the tile. */
export declare const covers: readonly ['none', 'forest', 'jungle', 'marsh'];
export type Cover = (typeof covers)[number];
/** Anything else on the tile, any number of them: sea ice, an oasis, the plains a river floods. */
export declare const extras: readonly ['ice', 'oasis', 'floodPlains'];
export type Extra = (typeof extras)[number];
export interface LayeredTile {
  base: Base;
  relief: Relief;
  cover: Cover;
  /** A river on the tile itself, as a map whose rivers fill whole tiles has it. */
  river: boolean;
  /**
   * The edges a river runs along, named as the grid names the direction across each (`edgeDirections`), in that
   *  order. A river along an edge is on both tiles either side of it: each names the edge from its own side
   *  (`oppositeEdge`), and a map where only one does is refused.
   */
  riverEdges: string[];
  /** In `extras`' order. */
  extras: Extra[];
}
/** Whether the tile is water: open ocean or the coast. */
export declare const isWater: (tile: LayeredTile) => boolean;
/**
 * A tile of `base` with nothing else on it (flat, bare, no river), or with whatever `layers` gives. There's no lake: a
 *  rule set that has lakes can tell an enclosed body of water from the sea by its size.
 */
export declare const tile: (
  base: Base,
  layers?: Partial<Omit<LayeredTile, 'base'>>
) => LayeredTile;
