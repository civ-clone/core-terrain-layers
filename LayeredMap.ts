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

export const baseLetters = 'OCGPDTS';
export const reliefLetters = '.hm';
export const coverLetters = '.fjw';

/** A mask's digit: six bits at most (the hexagonal grid's edges), so 64 digits. `0` is never used: `.` is none. */
export const maskDigits =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';

/**
 * Each grid's edge directions, in the order a river edge mask counts them. Part of the format, so committed maps keep
 *  their meaning: this matches core-world's `ITopology#edgeDirections`, and must never be reordered.
 */
export const edgeDirections: Readonly<{
  [id in TopologyId]: readonly string[];
}> = Object.freeze({
  square: Object.freeze(['n', 'e', 's', 'w']),
  'staggered-iso': Object.freeze(['ne', 'se', 'sw', 'nw']),
  'hex-odd-r': Object.freeze(['ne', 'e', 'se', 'sw', 'w', 'nw']),
});

const opposites: { [direction: string]: string } = {
  n: 's',
  ne: 'sw',
  e: 'w',
  se: 'nw',
  s: 'n',
  sw: 'ne',
  w: 'e',
  nw: 'se',
};

/** The direction an edge is named from the tile on its other side: `e` for `w`, `ne` for `sw`. */
export const oppositeEdge = (direction: string): string => {
  if (!(direction in opposites)) {
    throw new TypeError(`oppositeEdge: '${direction}' isn't a direction.`);
  }

  return opposites[direction];
};

/** Where the tile at `index` (row by row, as every tile list here is) is: `[x, y]`. */
export const tileCoordinates = (
  index: number,
  width: number
): [number, number] => [index % width, Math.floor(index / width)];

/** The edge directions a map's river edge masks count, in bit order. */
export const riverEdgeDirections = (
  map: Pick<LayeredMap, 'topologyId'>
): readonly string[] => {
  const directions = edgeDirections[map.topologyId];

  if (directions === undefined) {
    throw new TypeError(
      `LayeredMap: unknown topology '${
        map.topologyId
      }': expected one of ${Object.keys(edgeDirections)
        .map((id) => `'${id}'`)
        .join(', ')}.`
    );
  }

  return directions;
};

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
      if (!letters.includes(letter)) {
        throw new TypeError(
          `LayeredMap: '${layer}' at (${x}, ${y}) is '${letter}', which isn't one of '${letters}'.`
        );
      }
    });
  });

  return lines;
};

const maskLetters = '.' + maskDigits.slice(1);

const unmask = <T>(
  digit: string,
  values: readonly T[],
  layer: LayerName,
  x: number,
  y: number,
  map: LayeredMap
): T[] => {
  const mask = digit === '.' ? 0 : maskDigits.indexOf(digit);

  if (mask >= 1 << values.length) {
    throw new TypeError(
      layer === 'riverEdges'
        ? `LayeredMap: 'riverEdges' at (${x}, ${y}) names an edge a ${map.topologyId} grid doesn't have.`
        : `LayeredMap: 'extras' at (${x}, ${y}) names an extra there isn't.`
    );
  }

  return values.filter((_, bit) => mask & (1 << bit));
};

/**
 * `topology`, or `createTopology`'s for the map when none is given. Throws a `TypeError` when `topology` is another
 *  grid's.
 */
const topologyFor = (
  map: Pick<LayeredMap, 'width' | 'height' | 'topologyId'>,
  topology?: ITopology
): ITopology => {
  if (topology === undefined) {
    return createTopology(map.topologyId, map.width, map.height);
  }

  if (topology.id() !== map.topologyId) {
    throw new TypeError(
      `LayeredMap: the map is on a ${
        map.topologyId
      } grid, but the topology given is a ${topology.id()} grid.`
    );
  }

  return topology;
};

/**
 * Throws a `TypeError` for a river along an edge that only one of the tiles either side names, or when `topology`
 *  leads off a map of this size. An edge off the map (where `topology` doesn't wrap) has no other side.
 */
const checkRiverEdges = (
  tiles: LayeredTile[],
  width: number,
  topology: ITopology
): void =>
  tiles.forEach((tile, index) => {
    const [x, y] = tileCoordinates(index, width);

    tile.riverEdges.forEach((direction) => {
      const neighbour = topology.neighbour(x, y, direction);

      if (neighbour === null) {
        return;
      }

      const [nx, ny] = neighbour,
        other =
          nx >= 0 && nx < width && ny >= 0 ? tiles[ny * width + nx] : undefined;

      if (other === undefined) {
        throw new TypeError(
          `LayeredMap: the topology given leads from (${x}, ${y}) to (${nx}, ${ny}), off a map of ${width} x ${
            tiles.length / width
          }: it isn't this map's size.`
        );
      }

      if (!other.riverEdges.includes(oppositeEdge(direction))) {
        throw new TypeError(
          `LayeredMap: the river along (${x}, ${y})'s '${direction}' edge isn't on (${nx}, ${ny})'s '${oppositeEdge(
            direction
          )}' edge too.`
        );
      }
    });
  });

/**
 * Every tile of `map`, row by row (`tileCoordinates`). `topology` is the grid's, for checking that both tiles either
 *  side of a river's edge name it: by default `createTopology`'s, which wraps north to south on the staggered and
 *  hexagonal grids. Throws a `TypeError` for a missing `base`, a layer of the wrong size, a letter it doesn't use, a
 *  river on one side of an edge only or a `topology` for another grid or size, and `createTopology`'s `Error` for a grid it can't build when no `topology` is given.
 */
export const decodeLayeredMap = (
  map: LayeredMap,
  topology?: ITopology
): LayeredTile[] => {
  if (map.base === undefined) {
    throw new TypeError("LayeredMap: the 'base' layer is missing.");
  }

  const directions = riverEdgeDirections(map),
    base = rows(map, 'base', baseLetters)!,
    relief = rows(map, 'relief', reliefLetters),
    cover = rows(map, 'cover', coverLetters),
    river = rows(map, 'river', '.~'),
    riverEdges = rows(map, 'riverEdges', maskLetters),
    extrasLayer = rows(map, 'extras', maskLetters),
    tiles: LayeredTile[] = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      tiles.push({
        base: bases[baseLetters.indexOf(base[y][x])] as Base,
        relief: reliefs[reliefLetters.indexOf(relief?.[y][x] ?? '.')] as Relief,
        cover: covers[coverLetters.indexOf(cover?.[y][x] ?? '.')] as Cover,
        river: (river?.[y][x] ?? '.') === '~',
        riverEdges: unmask(
          riverEdges?.[y][x] ?? '.',
          directions,
          'riverEdges',
          x,
          y,
          map
        ),
        extras: unmask<Extra>(
          extrasLayer?.[y][x] ?? '.',
          extras,
          'extras',
          x,
          y,
          map
        ),
      });
    }
  }

  if (riverEdges !== null || topology !== undefined) {
    checkRiverEdges(tiles, map.width, topologyFor(map, topology));
  }

  return tiles;
};

/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Only `dimensions`' width, height
 *  and grid are used. Throws a `TypeError` for the wrong number of tiles, a value the format doesn't have, an edge the
 *  grid doesn't have, a river on one side of an edge only or a `topology` for another grid or size (checked as
 *  `decodeLayeredMap` does).
 */
export const encodeLayeredMap = (
  dimensions: Pick<LayeredMap, 'width' | 'height' | 'topologyId'>,
  tiles: LayeredTile[],
  topology?: ITopology
): LayeredMap => {
  const { width, height, topologyId } = dimensions,
    map: LayeredMap = { width, height, topologyId, base: '' },
    directions = riverEdgeDirections(map);

  if (tiles.length !== width * height) {
    throw new TypeError(
      `encodeLayeredMap: ${tiles.length} tiles for a ${width} × ${height} map.`
    );
  }

  const letterOf = (
    letters: string,
    values: readonly string[],
    value: string,
    layer: string,
    index: number
  ): string => {
    const position = values.indexOf(value);

    if (position === -1) {
      throw new TypeError(
        `encodeLayeredMap: tile ${index}'s ${layer} '${value}' isn't one of ${values
          .map((value) => `'${value}'`)
          .join(', ')}.`
      );
    }

    return letters[position];
  };

  const maskOf = (
    named: readonly string[],
    values: readonly string[],
    layer: string,
    index: number
  ): string => {
    const mask = named.reduce((mask, value) => {
      const bit = values.indexOf(value);

      if (bit === -1) {
        throw new TypeError(
          layer === 'riverEdges'
            ? `encodeLayeredMap: tile ${index} has a river along a '${value}' edge, which a ${topologyId} grid doesn't have.`
            : `encodeLayeredMap: tile ${index}'s extra '${value}' isn't one of ${values
                .map((value) => `'${value}'`)
                .join(', ')}.`
        );
      }

      return mask | (1 << bit);
    }, 0);

    return mask === 0 ? '.' : maskDigits[mask];
  };

  const layer = (
    letter: (tile: LayeredTile, index: number) => string
  ): string =>
    Array.from({ length: height }, (_, y) =>
      tiles
        .slice(y * width, (y + 1) * width)
        .map((tile, x) => letter(tile, y * width + x))
        .join('')
    ).join('\n');

  map.base = layer((tile, index) =>
    letterOf(baseLetters, bases, tile.base, 'base', index)
  );

  const optional: [LayerName, (tile: LayeredTile, index: number) => string][] =
    [
      [
        'relief',
        (tile, index) =>
          letterOf(reliefLetters, reliefs, tile.relief, 'relief', index),
      ],
      [
        'cover',
        (tile, index) =>
          letterOf(coverLetters, covers, tile.cover, 'cover', index),
      ],
      ['river', (tile) => (tile.river ? '~' : '.')],
      [
        'riverEdges',
        (tile, index) =>
          maskOf(tile.riverEdges, directions, 'riverEdges', index),
      ],
      ['extras', (tile, index) => maskOf(tile.extras, extras, 'extras', index)],
    ];

  optional.forEach(([name, letter]) => {
    const value = layer(letter);

    if (/[^.\n]/.test(value)) {
      map[name] = value;
    }
  });

  if (map.riverEdges !== undefined || topology !== undefined) {
    checkRiverEdges(tiles, width, topologyFor(dimensions, topology));
  }

  return map;
};

export default LayeredMap;
