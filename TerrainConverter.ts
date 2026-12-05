import { ITopology } from '@civ-clone/core-world/Topology';
import LayeredMap from './LayeredMap';
import { LayeredTile } from './Layers';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';

/** A tile as a rule set has it: its terrain, and the features on that terrain. */
export interface ConvertedTile {
  terrain: Terrain;
  features: TerrainFeature[];
}

export interface ITerrainConverter {
  convert(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): ConvertedTile[];
}

/**
 * How a rule set turns layered tiles into its own terrain and features. This is where a rule set's choices go: which
 *  layer wins where it has room for only one terrain, and any change for play, such as fewer hills where hills grow
 *  little. `convert` is given every tile of `map`, row by row (`decodeLayeredMap`, `tileCoordinates`), and the grid it's
 *  on, so a tile's neighbours can count, and returns one `ConvertedTile` per tile, in the same order. Constructing a
 *  `Terrain` processes its `Created` rules, as it does for any other generator's. A rule set extends it and overrides `convert`;
 *  this one throws.
 */
export class TerrainConverter implements ITerrainConverter {
  convert(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): ConvertedTile[] {
    throw new Error(`${this.constructor.name}: convert() isn't implemented.`);
  }
}

export default TerrainConverter;
