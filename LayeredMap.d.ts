import { LayeredTile } from './Layers';
import { TopologyId } from '@civ-clone/core-world/topologies';
import { ITopology } from '@civ-clone/core-world/Topology';
/**
 * A map as layers (`LayeredTile`), compact enough to keep in source. Each layer is one line per row and one character
 *  per tile, rows north to south and tiles west to east in the grid's storage order, so a layer reads as a picture of
 *  the map. Every layer but `base` may be left out, when no tile has anything on it.
 *
 * - `base`: `O`cean, `C`oast, `G`rassland, `P`lains, `D`esert, `T`undra, `S`now.
 * - `relief`: `.` flat, `h`ills, `m`ountains.
 * - `cover`: `.` none, `f`orest, `j`ungle, `w` marsh.
 * - `river`: `.` none, `~` a river on the tile.
 * - `riverEdges`: `.` none, or one character of `maskDigits` for a mask of the edges a river runs along: bit `n` is
 *    the grid's `n`th edge direction (`edgeDirections`). Both tiles either side of a river's edge name it.
 * - `extras`: `.` none, or one character of `maskDigits` for a mask of `extras` (bit 0 sea ice, 1 an oasis, 2 flood
 *    plains).
 *
 * Surrounding whitespace and blank lines are ignored, so a layer can be written as an indented template literal.
 */
export interface LayeredMap {
  width: number;
  height: number;
  topologyId: TopologyId;
  base: string;
  relief?: string;
  cover?: string;
  river?: string;
  riverEdges?: string;
  extras?: string;
}
export declare const baseLetters = 'OCGPDTS';
export declare const reliefLetters = '.hm';
export declare const coverLetters = '.fjw';
/** A mask's digit: six bits at most (the hexagonal grid's edges), so 64 digits. `0` is never used: `.` is none. */
export declare const maskDigits =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
/**
 * Each grid's edge directions, in the order a river edge mask counts them. Part of the format, so committed maps keep
 *  their meaning: this matches core-world's `ITopology#edgeDirections`, and must never be reordered.
 */
export declare const edgeDirections: Readonly<{
  [id in TopologyId]: readonly string[];
}>;
/** The direction an edge is named from the tile on its other side: `e` for `w`, `ne` for `sw`. */
export declare const oppositeEdge: (direction: string) => string;
/** Where the tile at `index` (row by row, as every tile list here is) is: `[x, y]`. */
export declare const tileCoordinates: (
  index: number,
  width: number
) => [number, number];
/** The edge directions a map's river edge masks count, in bit order. */
export declare const riverEdgeDirections: (
  map: Pick<LayeredMap, 'topologyId'>
) => readonly string[];
/**
 * Every tile of `map`, row by row (`tileCoordinates`). `topology` is the grid's, for checking that both tiles either
 *  side of a river's edge name it: by default `createTopology`'s, which wraps north to south on the staggered and
 *  hexagonal grids. Throws a `TypeError` for a missing `base`, a layer of the wrong size, a letter it doesn't use, a
 *  river on one side of an edge only or a `topology` for another grid or size, and `createTopology`'s `Error` for a grid it can't build when no `topology` is given.
 */
export declare const decodeLayeredMap: (
  map: LayeredMap,
  topology?: ITopology
) => LayeredTile[];
/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Only `dimensions`' width, height
 *  and grid are used. Throws a `TypeError` for the wrong number of tiles, a value the format doesn't have, an edge the
 *  grid doesn't have, a river on one side of an edge only or a `topology` for another grid or size (checked as
 *  `decodeLayeredMap` does).
 */
export declare const encodeLayeredMap: (
  dimensions: Pick<LayeredMap, 'width' | 'height' | 'topologyId'>,
  tiles: LayeredTile[],
  topology?: ITopology
) => LayeredMap;
export default LayeredMap;
