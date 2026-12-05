"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeLayeredMap = exports.decodeLayeredMap = exports.riverEdgeDirections = exports.tileCoordinates = exports.oppositeEdge = exports.edgeDirections = exports.maskDigits = exports.coverLetters = exports.reliefLetters = exports.baseLetters = void 0;
const Layers_1 = require("./Layers");
const topologies_1 = require("@civ-clone/core-world/topologies");
exports.baseLetters = 'OCGPDTS';
exports.reliefLetters = '.hm';
exports.coverLetters = '.fjw';
/** A mask's digit: six bits at most (the hexagonal grid's edges), so 64 digits. `0` is never used: `.` is none. */
exports.maskDigits = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
/**
 * Each grid's edge directions, in the order a river edge mask counts them. Part of the format, so committed maps keep
 *  their meaning: this matches core-world's `ITopology#edgeDirections`, and must never be reordered.
 */
exports.edgeDirections = Object.freeze({
    square: Object.freeze(['n', 'e', 's', 'w']),
    'staggered-iso': Object.freeze(['ne', 'se', 'sw', 'nw']),
    'hex-odd-r': Object.freeze(['ne', 'e', 'se', 'sw', 'w', 'nw']),
});
const opposites = {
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
const oppositeEdge = (direction) => {
    if (!(direction in opposites)) {
        throw new TypeError(`oppositeEdge: '${direction}' isn't a direction.`);
    }
    return opposites[direction];
};
exports.oppositeEdge = oppositeEdge;
/** Where the tile at `index` (row by row, as every tile list here is) is: `[x, y]`. */
const tileCoordinates = (index, width) => [index % width, Math.floor(index / width)];
exports.tileCoordinates = tileCoordinates;
/** The edge directions a map's river edge masks count, in bit order. */
const riverEdgeDirections = (map) => {
    const directions = exports.edgeDirections[map.topologyId];
    if (directions === undefined) {
        throw new TypeError(`LayeredMap: unknown topology '${map.topologyId}': expected one of ${Object.keys(exports.edgeDirections)
            .map((id) => `'${id}'`)
            .join(', ')}.`);
    }
    return directions;
};
exports.riverEdgeDirections = riverEdgeDirections;
const rows = (map, layer, letters) => {
    const value = map[layer];
    if (value === undefined) {
        return null;
    }
    const lines = value
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '');
    if (lines.length !== map.height) {
        throw new TypeError(`LayeredMap: '${layer}' has ${lines.length} rows, expected ${map.height}.`);
    }
    lines.forEach((line, y) => {
        if (line.length !== map.width) {
            throw new TypeError(`LayeredMap: '${layer}' row ${y} has ${line.length} tiles, expected ${map.width}.`);
        }
        Array.from(line).forEach((letter, x) => {
            if (!letters.includes(letter)) {
                throw new TypeError(`LayeredMap: '${layer}' at (${x}, ${y}) is '${letter}', which isn't one of '${letters}'.`);
            }
        });
    });
    return lines;
};
const maskLetters = '.' + exports.maskDigits.slice(1);
const unmask = (digit, values, layer, x, y, map) => {
    const mask = digit === '.' ? 0 : exports.maskDigits.indexOf(digit);
    if (mask >= 1 << values.length) {
        throw new TypeError(layer === 'riverEdges'
            ? `LayeredMap: 'riverEdges' at (${x}, ${y}) names an edge a ${map.topologyId} grid doesn't have.`
            : `LayeredMap: 'extras' at (${x}, ${y}) names an extra there isn't.`);
    }
    return values.filter((_, bit) => mask & (1 << bit));
};
/**
 * `topology`, or `createTopology`'s for the map when none is given. Throws a `TypeError` when `topology` is another
 *  grid's.
 */
const topologyFor = (map, topology) => {
    if (topology === undefined) {
        return (0, topologies_1.createTopology)(map.topologyId, map.width, map.height);
    }
    if (topology.id() !== map.topologyId) {
        throw new TypeError(`LayeredMap: the map is on a ${map.topologyId} grid, but the topology given is a ${topology.id()} grid.`);
    }
    return topology;
};
/**
 * Throws a `TypeError` for a river along an edge that only one of the tiles either side names, or when `topology`
 *  leads off a map of this size. An edge off the map (where `topology` doesn't wrap) has no other side.
 */
const checkRiverEdges = (tiles, width, topology) => tiles.forEach((tile, index) => {
    const [x, y] = (0, exports.tileCoordinates)(index, width);
    tile.riverEdges.forEach((direction) => {
        const neighbour = topology.neighbour(x, y, direction);
        if (neighbour === null) {
            return;
        }
        const [nx, ny] = neighbour, other = nx >= 0 && nx < width && ny >= 0 ? tiles[ny * width + nx] : undefined;
        if (other === undefined) {
            throw new TypeError(`LayeredMap: the topology given leads from (${x}, ${y}) to (${nx}, ${ny}), off a map of ${width} x ${tiles.length / width}: it isn't this map's size.`);
        }
        if (!other.riverEdges.includes((0, exports.oppositeEdge)(direction))) {
            throw new TypeError(`LayeredMap: the river along (${x}, ${y})'s '${direction}' edge isn't on (${nx}, ${ny})'s '${(0, exports.oppositeEdge)(direction)}' edge too.`);
        }
    });
});
/**
 * Every tile of `map`, row by row (`tileCoordinates`). `topology` is the grid's, for checking that both tiles either
 *  side of a river's edge name it: by default `createTopology`'s, which wraps north to south on the staggered and
 *  hexagonal grids. Throws a `TypeError` for a missing `base`, a layer of the wrong size, a letter it doesn't use, a
 *  river on one side of an edge only or a `topology` for another grid or size, and `createTopology`'s `Error` for a grid it can't build when no `topology` is given.
 */
const decodeLayeredMap = (map, topology) => {
    var _a, _b, _c, _d, _e;
    if (map.base === undefined) {
        throw new TypeError("LayeredMap: the 'base' layer is missing.");
    }
    const directions = (0, exports.riverEdgeDirections)(map), base = rows(map, 'base', exports.baseLetters), relief = rows(map, 'relief', exports.reliefLetters), cover = rows(map, 'cover', exports.coverLetters), river = rows(map, 'river', '.~'), riverEdges = rows(map, 'riverEdges', maskLetters), extrasLayer = rows(map, 'extras', maskLetters), tiles = [];
    for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
            tiles.push({
                base: Layers_1.bases[exports.baseLetters.indexOf(base[y][x])],
                relief: Layers_1.reliefs[exports.reliefLetters.indexOf((_a = relief === null || relief === void 0 ? void 0 : relief[y][x]) !== null && _a !== void 0 ? _a : '.')],
                cover: Layers_1.covers[exports.coverLetters.indexOf((_b = cover === null || cover === void 0 ? void 0 : cover[y][x]) !== null && _b !== void 0 ? _b : '.')],
                river: ((_c = river === null || river === void 0 ? void 0 : river[y][x]) !== null && _c !== void 0 ? _c : '.') === '~',
                riverEdges: unmask((_d = riverEdges === null || riverEdges === void 0 ? void 0 : riverEdges[y][x]) !== null && _d !== void 0 ? _d : '.', directions, 'riverEdges', x, y, map),
                extras: unmask((_e = extrasLayer === null || extrasLayer === void 0 ? void 0 : extrasLayer[y][x]) !== null && _e !== void 0 ? _e : '.', Layers_1.extras, 'extras', x, y, map),
            });
        }
    }
    if (riverEdges !== null || topology !== undefined) {
        checkRiverEdges(tiles, map.width, topologyFor(map, topology));
    }
    return tiles;
};
exports.decodeLayeredMap = decodeLayeredMap;
/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Only `dimensions`' width, height
 *  and grid are used. Throws a `TypeError` for the wrong number of tiles, a value the format doesn't have, an edge the
 *  grid doesn't have, a river on one side of an edge only or a `topology` for another grid or size (checked as
 *  `decodeLayeredMap` does).
 */
const encodeLayeredMap = (dimensions, tiles, topology) => {
    const { width, height, topologyId } = dimensions, map = { width, height, topologyId, base: '' }, directions = (0, exports.riverEdgeDirections)(map);
    if (tiles.length !== width * height) {
        throw new TypeError(`encodeLayeredMap: ${tiles.length} tiles for a ${width} × ${height} map.`);
    }
    const letterOf = (letters, values, value, layer, index) => {
        const position = values.indexOf(value);
        if (position === -1) {
            throw new TypeError(`encodeLayeredMap: tile ${index}'s ${layer} '${value}' isn't one of ${values
                .map((value) => `'${value}'`)
                .join(', ')}.`);
        }
        return letters[position];
    };
    const maskOf = (named, values, layer, index) => {
        const mask = named.reduce((mask, value) => {
            const bit = values.indexOf(value);
            if (bit === -1) {
                throw new TypeError(layer === 'riverEdges'
                    ? `encodeLayeredMap: tile ${index} has a river along a '${value}' edge, which a ${topologyId} grid doesn't have.`
                    : `encodeLayeredMap: tile ${index}'s extra '${value}' isn't one of ${values
                        .map((value) => `'${value}'`)
                        .join(', ')}.`);
            }
            return mask | (1 << bit);
        }, 0);
        return mask === 0 ? '.' : exports.maskDigits[mask];
    };
    const layer = (letter) => Array.from({ length: height }, (_, y) => tiles
        .slice(y * width, (y + 1) * width)
        .map((tile, x) => letter(tile, y * width + x))
        .join('')).join('\n');
    map.base = layer((tile, index) => letterOf(exports.baseLetters, Layers_1.bases, tile.base, 'base', index));
    const optional = [
        [
            'relief',
            (tile, index) => letterOf(exports.reliefLetters, Layers_1.reliefs, tile.relief, 'relief', index),
        ],
        [
            'cover',
            (tile, index) => letterOf(exports.coverLetters, Layers_1.covers, tile.cover, 'cover', index),
        ],
        ['river', (tile) => (tile.river ? '~' : '.')],
        [
            'riverEdges',
            (tile, index) => maskOf(tile.riverEdges, directions, 'riverEdges', index),
        ],
        ['extras', (tile, index) => maskOf(tile.extras, Layers_1.extras, 'extras', index)],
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
exports.encodeLayeredMap = encodeLayeredMap;
//# sourceMappingURL=LayeredMap.js.map