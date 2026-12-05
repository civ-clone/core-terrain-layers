import {
  EntityRegistry,
  IEntityRegistry,
} from '@civ-clone/core-registry/EntityRegistry';
import LayeredMap, { decodeLayeredMap } from './LayeredMap';
import TerrainConverter, { ConvertedTile } from './TerrainConverter';
import { ITopology } from '@civ-clone/core-world/Topology';
import { createTopology } from '@civ-clone/core-world/topologies';

export interface ITerrainConverterRegistry
  extends IEntityRegistry<TerrainConverter> {
  active(): TerrainConverter | null;
  convert(map: LayeredMap, topology?: ITopology): ConvertedTile[];
}

/**
 * The rule sets' terrain converters. The one registered last is the one in use (`active`), so a rule set loaded later
 *  replaces an earlier one's, and registering one again makes it the one in use again.
 */
export class TerrainConverterRegistry
  extends EntityRegistry<TerrainConverter>
  implements ITerrainConverterRegistry
{
  constructor() {
    super(TerrainConverter);
  }

  /** The converter in use: the one registered last, or `null` when none is. */
  active(): TerrainConverter | null {
    const entries = this.entries();

    return entries[entries.length - 1] ?? null;
  }

  /** Each of `converters`, in turn, becomes the last registered: one already registered moves to the end. */
  register(...converters: TerrainConverter[]): void {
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
  convert(map: LayeredMap, topology?: ITopology): ConvertedTile[] {
    const converter = this.active();

    if (converter === null) {
      throw new Error(
        'TerrainConverterRegistry: no terrain converter is registered.'
      );
    }

    topology ??= createTopology(map.topologyId, map.width, map.height);

    const tiles = decodeLayeredMap(map, topology),
      converted = converter.convert(map, tiles, topology);

    if (converted.length !== tiles.length) {
      throw new TypeError(
        `TerrainConverterRegistry: the converter returned ${converted.length} tiles for ${tiles.length}.`
      );
    }

    return converted;
  }
}

export const instance = new TerrainConverterRegistry();

export default TerrainConverterRegistry;
