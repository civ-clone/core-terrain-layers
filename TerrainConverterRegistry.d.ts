import {
  EntityRegistry,
  IEntityRegistry,
} from '@civ-clone/core-registry/EntityRegistry';
import LayeredMap from './LayeredMap';
import TerrainConverter, { ConvertedTile } from './TerrainConverter';
export interface ITerrainConverterRegistry
  extends IEntityRegistry<TerrainConverter> {
  active(): TerrainConverter | null;
  convert(map: LayeredMap): ConvertedTile[];
}
/**
 * The rule sets' terrain converters. The one registered last is the one in use (`active`), so a rule set loaded later
 *  replaces an earlier one's.
 */
export declare class TerrainConverterRegistry
  extends EntityRegistry<TerrainConverter>
  implements ITerrainConverterRegistry
{
  constructor();
  /** The converter in use: the one registered last, or `null` when none is. */
  active(): TerrainConverter | null;
  /**
   * `map` as the active converter's terrain and features, one per tile, row by row. Throws an `Error` when no converter
   *  is registered, a `TypeError` for a map that doesn't decode, or one when the converter returns the wrong number of
   *  tiles.
   */
  convert(map: LayeredMap): ConvertedTile[];
}
export declare const instance: TerrainConverterRegistry;
export default TerrainConverterRegistry;
