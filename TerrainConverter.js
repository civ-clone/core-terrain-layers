"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TerrainConverter = void 0;
/**
 * How a rule set turns layered tiles into its own terrain and features. This is where a rule set's choices go: which
 *  layer wins where it has room for only one terrain, and any change for play, such as fewer hills where hills grow
 *  little. `convert` is given every tile of `map`, row by row (`decodeLayeredMap`, `tileCoordinates`), and the grid it's
 *  on, so a tile's neighbours can count, and returns one `ConvertedTile` per tile, in the same order. Constructing a
 *  `Terrain` processes its `Created` rules, as it does for any other generator's. A rule set extends it and overrides `convert`;
 *  this one throws.
 */
class TerrainConverter {
    convert(map, tiles, topology) {
        throw new Error(`${this.constructor.name}: convert() isn't implemented.`);
    }
}
exports.TerrainConverter = TerrainConverter;
exports.default = TerrainConverter;
//# sourceMappingURL=TerrainConverter.js.map