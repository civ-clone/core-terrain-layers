"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instance = exports.TerrainConverterRegistry = void 0;
const EntityRegistry_1 = require("@civ-clone/core-registry/EntityRegistry");
const LayeredMap_1 = require("./LayeredMap");
const TerrainConverter_1 = require("./TerrainConverter");
const topologies_1 = require("@civ-clone/core-world/topologies");
/**
 * The rule sets' terrain converters. The one registered last is the one in use (`active`), so a rule set loaded later
 *  replaces an earlier one's, and registering one again makes it the one in use again.
 */
class TerrainConverterRegistry extends EntityRegistry_1.EntityRegistry {
    constructor() {
        super(TerrainConverter_1.default);
    }
    /** The converter in use: the one registered last, or `null` when none is. */
    active() {
        var _a;
        const entries = this.entries();
        return (_a = entries[entries.length - 1]) !== null && _a !== void 0 ? _a : null;
    }
    /** Each of `converters`, in turn, becomes the last registered: one already registered moves to the end. */
    register(...converters) {
        converters.forEach((converter) => {
            if (this.includes(converter)) {
                this.unregister(converter);
            }
            super.register(converter);
        });
    }
    /**
     * `map` as the active converter's terrain and features, one per tile, row by row. Throws an `Error` when no converter
     *  is registered, a `TypeError` for a map that doesn't decode (`decodeLayeredMap`) or when the converter returns the
     *  wrong number of tiles, and `createTopology`'s `Error` for a grid it can't build when no `topology` is given.
     *  `topology` is the world's grid: by default `createTopology`'s, which wraps north to south on the staggered and
     *  hexagonal grids.
     */
    convert(map, topology) {
        const converter = this.active();
        if (converter === null) {
            throw new Error('TerrainConverterRegistry: no terrain converter is registered.');
        }
        topology !== null && topology !== void 0 ? topology : (topology = (0, topologies_1.createTopology)(map.topologyId, map.width, map.height));
        const tiles = (0, LayeredMap_1.decodeLayeredMap)(map, topology), converted = converter.convert(map, tiles, topology);
        if (converted.length !== tiles.length) {
            throw new TypeError(`TerrainConverterRegistry: the converter returned ${converted.length} tiles for ${tiles.length}.`);
        }
        return converted;
    }
}
exports.TerrainConverterRegistry = TerrainConverterRegistry;
exports.instance = new TerrainConverterRegistry();
exports.default = TerrainConverterRegistry;
//# sourceMappingURL=TerrainConverterRegistry.js.map