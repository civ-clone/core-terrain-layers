import { LayeredTile } from './Layers';
import { TopologyId } from '@civ-clone/core-world/topologies';
/**
 * A map as layers (`LayeredTile`), compact enough to keep in source. Each layer is one line per row and one character
 *  per tile, rows north to south and tiles west to east in the grid's storage order, so a layer reads as a picture of
 *  the map. Every layer but `base` may be left out, when no tile has anything on it.
 *
 * - `base`: `O`cean, `C`oast, `G`rassland, `P`lains, `D`esert, `T`undra, `S`now.
 * - `relief`: `.` flat, `h`ills, `m`ountains.
 * - `cover`: `.` none, `f`orest, `j`ungle, `w` marsh.
 * - `river`: `.` none, `~` a river on the tile.
 * - `riverEdges`: `.` none, or one character of `riverEdgeDigits` for a mask of the edges a river runs along: bit `n`
 *    is the grid's `n`th edge direction (`ITopology#edgeDirections`).
 * - `extra`: `.` none, `i`ce, `o`asis, `p` flood plains.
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
  extra?: string;
}
export declare const baseLetters = 'OCGPDTS';
export declare const reliefLetters = '.hm';
export declare const coverLetters = '.fjw';
export declare const extraLetters = '.iop';
/** A river edge mask's digit: up to six edges (the hexagonal grid's), so 64 digits, `0` never used. */
export declare const riverEdgeDigits =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
/** The edge directions a river edge mask counts, in bit order: the grid's own. */
export declare const riverEdgeDirections: (
  map: LayeredMap
) => readonly string[];
/** Every tile of `map`, row by row: throws a `TypeError` for a layer of the wrong size or with a letter it doesn't use. */
export declare const decodeLayeredMap: (map: LayeredMap) => LayeredTile[];
/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Throws a `TypeError` for the wrong
 *  number of tiles, or a river along an edge the grid doesn't have.
 */
export declare const encodeLayeredMap: (
  dimensions: Pick<LayeredMap, 'width' | 'height' | 'topologyId'>,
  tiles: LayeredTile[]
) => LayeredMap;
export default LayeredMap;
