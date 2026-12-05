import {
  EntityRegistry,
  IEntityRegistry,
} from '@civ-clone/core-registry/EntityRegistry';
import LayeredMap, { decodeLayeredMap } from './LayeredMap';
import TerrainConverter, { ConvertedTile } from './TerrainConverter';
import { createTopology } from '@civ-clone/core-world/topologies';

export interface ITerrainConverterRegistry
  extends IEntityRegistry<TerrainConverter> {
  active(): TerrainConverter | null;
  convert(map: LayeredMap): ConvertedTile[];
}

/**
 * The rule sets' terrain converters. The one registered last is the one in use (`active`), so a rule set loaded later
 *  replaces an earlier one's.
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

  /**
   * `map` as the active converter's terrain and features, one per tile, row by row. Throws an `Error` when no converter
   *  is registered, a `TypeError` for a map that doesn't decode, or one when the converter returns the wrong number of
   *  tiles.
   */
  convert(map: LayeredMap): ConvertedTile[] {
    const converter = this.active();

    if (converter === null) {
      throw new Error(
        'TerrainConverterRegistry: no terrain converter is registered.'
      );
    }

    const tiles = decodeLayeredMap(map),
      converted = converter.convert(
        map,
        tiles,
        createTopology(map.topologyId, map.width, map.height)
      );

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
