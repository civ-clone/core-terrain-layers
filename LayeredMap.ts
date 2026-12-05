import {
  Base,
  Cover,
  Extra,
  LayeredTile,
  Relief,
  bases,
  covers,
  extras,
  reliefs,
} from './Layers';
import { TopologyId, createTopology } from '@civ-clone/core-world/topologies';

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

export const baseLetters = 'OCGPDTS';
export const reliefLetters = '.hm';
export const coverLetters = '.fjw';
export const extraLetters = '.iop';

/** A river edge mask's digit: up to six edges (the hexagonal grid's), so 64 digits, `0` never used. */
export const riverEdgeDigits =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';

type LayerName = Exclude<keyof LayeredMap, 'width' | 'height' | 'topologyId'>;

const rows = (
  map: LayeredMap,
  layer: LayerName,
  letters: string
): string[] | null => {
  const value = map[layer];

  if (value === undefined) {
    return null;
  }

  const lines = value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

  if (lines.length !== map.height) {
    throw new TypeError(
      `LayeredMap: '${layer}' has ${lines.length} rows, expected ${map.height}.`
    );
  }

  lines.forEach((line, y) => {
    if (line.length !== map.width) {
      throw new TypeError(
        `LayeredMap: '${layer}' row ${y} has ${line.length} tiles, expected ${map.width}.`
      );
    }

    Array.from(line).forEach((letter, x) => {
      if (
        !letters.includes(letter) ||
        (layer === 'riverEdges' && letter === '0')
      ) {
        throw new TypeError(
          `LayeredMap: '${layer}' at (${x}, ${y}) is '${letter}', which isn't one of '${letters}'.`
        );
      }
    });
  });

  return lines;
};

/** The edge directions a river edge mask counts, in bit order: the grid's own. */
export const riverEdgeDirections = (map: LayeredMap): readonly string[] =>
  createTopology(map.topologyId, map.width, map.height).edgeDirections();

/** Every tile of `map`, row by row: throws a `TypeError` for a layer of the wrong size or with a letter it doesn't use. */
export const decodeLayeredMap = (map: LayeredMap): LayeredTile[] => {
  const base = rows(map, 'base', baseLetters)!,
    relief = rows(map, 'relief', reliefLetters),
    cover = rows(map, 'cover', coverLetters),
    river = rows(map, 'river', '.~'),
    riverEdges = rows(map, 'riverEdges', '.' + riverEdgeDigits),
    extra = rows(map, 'extra', extraLetters),
    directions = riverEdgeDirections(map);

  if (directions.length > 6) {
    throw new TypeError(
      `LayeredMap: a ${map.topologyId} grid has ${directions.length} edges; river edges take at most 6.`
    );
  }

  const tiles: LayeredTile[] = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const edgeDigit = riverEdges?.[y][x] ?? '.',
        mask = edgeDigit === '.' ? 0 : riverEdgeDigits.indexOf(edgeDigit),
        extraLetter = extra?.[y][x] ?? '.';

      if (mask >= 1 << directions.length) {
        throw new TypeError(
          `LayeredMap: 'riverEdges' at (${x}, ${y}) names an edge a ${map.topologyId} grid doesn't have.`
        );
      }

      tiles.push({
        base: bases[baseLetters.indexOf(base[y][x])] as Base,
        relief: reliefs[reliefLetters.indexOf(relief?.[y][x] ?? '.')] as Relief,
        cover: covers[coverLetters.indexOf(cover?.[y][x] ?? '.')] as Cover,
        river: (river?.[y][x] ?? '.') === '~',
        riverEdges: directions.filter((_, bit) => mask & (1 << bit)),
        extra:
          extraLetter === '.'
            ? null
            : (extras[extraLetters.indexOf(extraLetter) - 1] as Extra),
      });
    }
  }

  return tiles;
};

/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Throws a `TypeError` for the wrong
 *  number of tiles, or a river along an edge the grid doesn't have.
 */
export const encodeLayeredMap = (
  dimensions: Pick<LayeredMap, 'width' | 'height' | 'topologyId'>,
  tiles: LayeredTile[]
): LayeredMap => {
  const { width, height } = dimensions,
    map: LayeredMap = { ...dimensions, base: '' },
    directions = riverEdgeDirections(map);

  if (tiles.length !== width * height) {
    throw new TypeError(
      `encodeLayeredMap: ${tiles.length} tiles for a ${width} × ${height} map.`
    );
  }

  const layer = (letter: (tile: LayeredTile) => string): string =>
    Array.from({ length: height }, (_, y) =>
      tiles
        .slice(y * width, (y + 1) * width)
        .map(letter)
        .join('')
    ).join('\n');

  map.base = layer((tile) => baseLetters[bases.indexOf(tile.base)]);

  const optional: [LayerName, (tile: LayeredTile) => string][] = [
    ['relief', (tile) => reliefLetters[reliefs.indexOf(tile.relief)]],
    ['cover', (tile) => coverLetters[covers.indexOf(tile.cover)]],
    ['river', (tile) => (tile.river ? '~' : '.')],
    [
      'riverEdges',
      (tile) => {
        const mask = tile.riverEdges.reduce((mask, direction) => {
          const bit = directions.indexOf(direction);

          if (bit === -1) {
            throw new TypeError(
              `encodeLayeredMap: a ${map.topologyId} grid has no '${direction}' edge.`
            );
          }

          return mask | (1 << bit);
        }, 0);

        return mask === 0 ? '.' : riverEdgeDigits[mask];
      },
    ],
    [
      'extra',
      (tile) =>
        tile.extra === null
          ? '.'
          : extraLetters[extras.indexOf(tile.extra) + 1],
    ],
  ];

  optional.forEach(([name, letter]) => {
    const value = layer(letter);

    if (/[^.\n]/.test(value)) {
      map[name] = value;
    }
  });

  return map;
};

export default LayeredMap;
