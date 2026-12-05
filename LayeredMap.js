"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeLayeredMap = exports.decodeLayeredMap = exports.riverEdgeDirections = exports.riverEdgeDigits = exports.extraLetters = exports.coverLetters = exports.reliefLetters = exports.baseLetters = void 0;
const Layers_1 = require("./Layers");
const topologies_1 = require("@civ-clone/core-world/topologies");
exports.baseLetters = 'OCGPDTS';
exports.reliefLetters = '.hm';
exports.coverLetters = '.fjw';
exports.extraLetters = '.iop';
/** A river edge mask's digit: up to six edges (the hexagonal grid's), so 64 digits, `0` never used. */
exports.riverEdgeDigits = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-';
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
            if (!letters.includes(letter) ||
                (layer === 'riverEdges' && letter === '0')) {
                throw new TypeError(`LayeredMap: '${layer}' at (${x}, ${y}) is '${letter}', which isn't one of '${letters}'.`);
            }
        });
    });
    return lines;
};
/** The edge directions a river edge mask counts, in bit order: the grid's own. */
const riverEdgeDirections = (map) => (0, topologies_1.createTopology)(map.topologyId, map.width, map.height).edgeDirections();
exports.riverEdgeDirections = riverEdgeDirections;
/** Every tile of `map`, row by row: throws a `TypeError` for a layer of the wrong size or with a letter it doesn't use. */
const decodeLayeredMap = (map) => {
    var _a, _b, _c, _d, _e;
    const base = rows(map, 'base', exports.baseLetters), relief = rows(map, 'relief', exports.reliefLetters), cover = rows(map, 'cover', exports.coverLetters), river = rows(map, 'river', '.~'), riverEdges = rows(map, 'riverEdges', '.' + exports.riverEdgeDigits), extra = rows(map, 'extra', exports.extraLetters), directions = (0, exports.riverEdgeDirections)(map);
    if (directions.length > 6) {
        throw new TypeError(`LayeredMap: a ${map.topologyId} grid has ${directions.length} edges; river edges take at most 6.`);
    }
    const tiles = [];
    for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
            const edgeDigit = (_a = riverEdges === null || riverEdges === void 0 ? void 0 : riverEdges[y][x]) !== null && _a !== void 0 ? _a : '.', mask = edgeDigit === '.' ? 0 : exports.riverEdgeDigits.indexOf(edgeDigit), extraLetter = (_b = extra === null || extra === void 0 ? void 0 : extra[y][x]) !== null && _b !== void 0 ? _b : '.';
            if (mask >= 1 << directions.length) {
                throw new TypeError(`LayeredMap: 'riverEdges' at (${x}, ${y}) names an edge a ${map.topologyId} grid doesn't have.`);
            }
            tiles.push({
                base: Layers_1.bases[exports.baseLetters.indexOf(base[y][x])],
                relief: Layers_1.reliefs[exports.reliefLetters.indexOf((_c = relief === null || relief === void 0 ? void 0 : relief[y][x]) !== null && _c !== void 0 ? _c : '.')],
                cover: Layers_1.covers[exports.coverLetters.indexOf((_d = cover === null || cover === void 0 ? void 0 : cover[y][x]) !== null && _d !== void 0 ? _d : '.')],
                river: ((_e = river === null || river === void 0 ? void 0 : river[y][x]) !== null && _e !== void 0 ? _e : '.') === '~',
                riverEdges: directions.filter((_, bit) => mask & (1 << bit)),
                extra: extraLetter === '.'
                    ? null
                    : Layers_1.extras[exports.extraLetters.indexOf(extraLetter) - 1],
            });
        }
    }
    return tiles;
};
exports.decodeLayeredMap = decodeLayeredMap;
/**
 * `tiles` (row by row) as a `LayeredMap`, leaving out any layer with nothing on it. Throws a `TypeError` for the wrong
 *  number of tiles, or a river along an edge the grid doesn't have.
 */
const encodeLayeredMap = (dimensions, tiles) => {
    const { width, height } = dimensions, map = { ...dimensions, base: '' }, directions = (0, exports.riverEdgeDirections)(map);
    if (tiles.length !== width * height) {
        throw new TypeError(`encodeLayeredMap: ${tiles.length} tiles for a ${width} × ${height} map.`);
    }
    const layer = (letter) => Array.from({ length: height }, (_, y) => tiles
        .slice(y * width, (y + 1) * width)
        .map(letter)
        .join('')).join('\n');
    map.base = layer((tile) => exports.baseLetters[Layers_1.bases.indexOf(tile.base)]);
    const optional = [
        ['relief', (tile) => exports.reliefLetters[Layers_1.reliefs.indexOf(tile.relief)]],
        ['cover', (tile) => exports.coverLetters[Layers_1.covers.indexOf(tile.cover)]],
        ['river', (tile) => (tile.river ? '~' : '.')],
        [
            'riverEdges',
            (tile) => {
                const mask = tile.riverEdges.reduce((mask, direction) => {
                    const bit = directions.indexOf(direction);
                    if (bit === -1) {
                        throw new TypeError(`encodeLayeredMap: a ${map.topologyId} grid has no '${direction}' edge.`);
                    }
                    return mask | (1 << bit);
                }, 0);
                return mask === 0 ? '.' : exports.riverEdgeDigits[mask];
            },
        ],
        [
            'extra',
            (tile) => tile.extra === null
                ? '.'
                : exports.extraLetters[Layers_1.extras.indexOf(tile.extra) + 1],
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
exports.encodeLayeredMap = encodeLayeredMap;
//# sourceMappingURL=LayeredMap.js.map