"use strict";
/**
 * What a tile is, described in layers that belong to no rule set: the land or water beneath, how high it rises, what
 *  grows on it, where rivers run and anything else on it. A rule set's `TerrainConverter` turns these into its own
 *  terrain and features: one rule set makes Hills a terrain, another puts hills on top of the land beneath.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.tile = exports.isWater = exports.extras = exports.covers = exports.reliefs = exports.bases = void 0;
/** The land or water beneath everything else. */
exports.bases = [
    'ocean',
    'coast',
    'grassland',
    'plains',
    'desert',
    'tundra',
    'snow',
];
/** How high the tile rises. */
exports.reliefs = ['flat', 'hills', 'mountains'];
/** What grows on the tile. */
exports.covers = ['none', 'forest', 'jungle', 'marsh'];
/** Anything else on the tile, any number of them: sea ice, an oasis, the plains a river floods. */
exports.extras = ['ice', 'oasis', 'floodPlains'];
/** Whether the tile is water: open ocean or the coast. */
const isWater = (tile) => tile.base === 'ocean' || tile.base === 'coast';
exports.isWater = isWater;
/**
 * A tile of `base` with nothing else on it (flat, bare, no river), or with whatever `layers` gives. There's no lake: a
 *  rule set that has lakes can tell an enclosed body of water from the sea by its size.
 */
const tile = (base, layers = {}) => ({
    base,
    relief: 'flat',
    cover: 'none',
    river: false,
    riverEdges: [],
    extras: [],
    ...layers,
});
exports.tile = tile;
//# sourceMappingURL=Layers.js.map