import { LayeredTile, isWater } from '../Layers';
import TerrainConverter, { ConvertedTile } from '../TerrainConverter';
import TerrainConverterRegistry, {
  instance,
} from '../TerrainConverterRegistry';
import { ITopology } from '@civ-clone/core-world/Topology';
import { createTopology } from '@civ-clone/core-world/topologies';
import LayeredMap from '../LayeredMap';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import { expect } from 'chai';

class Land extends Terrain {}
class Water extends Terrain {}
class Hills extends TerrainFeature {}

class Simple extends TerrainConverter {
  convert(map: LayeredMap, tiles: LayeredTile[]): ConvertedTile[] {
    return tiles.map((tile) => {
      const terrain = isWater(tile) ? new Water() : new Land();

      return {
        terrain,
        features: tile.relief === 'hills' ? [new Hills(terrain)] : [],
      };
    });
  }
}

class AllWater extends TerrainConverter {
  convert(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): ConvertedTile[] {
    expect(topology.id()).equal(map.topologyId);

    return tiles.map(() => ({ terrain: new Water(), features: [] }));
  }
}

class Short extends TerrainConverter {
  convert(): ConvertedTile[] {
    return [];
  }
}

const map: LayeredMap = {
  width: 2,
  height: 2,
  topologyId: 'hex-odd-r',
  base: 'GO\nPP',
  relief: '..\nh.',
};

describe('TerrainConverterRegistry', (): void => {
  it('is empty, and refuses to convert, until a converter is registered', (): void => {
    const registry = new TerrainConverterRegistry();

    expect(registry.active()).null;
    expect(() => registry.convert(map)).throw(
      Error,
      'no terrain converter is registered'
    );
  });

  it("converts with the converter registered last, as that rule set's terrain and features", (): void => {
    const registry = new TerrainConverterRegistry(),
      simple = new Simple();

    registry.register(new AllWater(), simple);

    expect(registry.active()).equal(simple);

    const tiles = registry.convert(map);

    expect(tiles.map(({ terrain }) => terrain.constructor)).eql([
      Land,
      Water,
      Land,
      Land,
    ]);
    expect(tiles[2].features).length(1);
    expect(tiles[2].features[0]).instanceOf(Hills);
    expect(tiles[2].features[0].terrain()).equal(tiles[2].terrain);

    registry.register(new AllWater());

    expect(
      registry.convert(map).every(({ terrain }) => terrain instanceof Water)
    ).true;
  });

  it('makes a converter registered again the one in use again', (): void => {
    const registry = new TerrainConverterRegistry(),
      first = new Simple(),
      second = new AllWater();

    registry.register(first, second);
    registry.register(first);

    expect(registry.active()).equal(first);
    expect(registry.entries()).eql([second, first]);
  });

  it("converts on the grid it's given", (): void => {
    const registry = new TerrainConverterRegistry(),
      topology = createTopology('hex-odd-r', 2, 2);
    let given: ITopology | null = null;

    class Watching extends TerrainConverter {
      convert(map: LayeredMap, tiles: LayeredTile[], topology: ITopology) {
        given = topology;

        return tiles.map(() => ({ terrain: new Water(), features: [] }));
      }
    }

    registry.register(new Watching());
    registry.convert(map, topology);

    expect(given).equal(topology);
  });

  it('refuses a converter that returns the wrong number of tiles', (): void => {
    const registry = new TerrainConverterRegistry();

    registry.register(new Short());

    expect(() => registry.convert(map)).throw(
      TypeError,
      'returned 0 tiles for 4'
    );
  });

  it("refuses the base class, which doesn't convert", (): void => {
    const registry = new TerrainConverterRegistry();

    registry.register(new TerrainConverter());

    expect(() => registry.convert(map)).throw(
      Error,
      "convert() isn't implemented"
    );
  });

  it('has a shared instance', (): void => {
    expect(instance).instanceOf(TerrainConverterRegistry);
  });
});
