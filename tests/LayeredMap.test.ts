import {
  decodeLayeredMap,
  edgeDirections,
  encodeLayeredMap,
  oppositeEdge,
  riverEdgeDirections,
  tileCoordinates,
} from '../LayeredMap';
import { isWater, tile } from '../Layers';
import HexOddRTopology from '@civ-clone/core-world/HexOddRTopology';
import { createTopology } from '@civ-clone/core-world/topologies';
import { expect } from 'chai';

describe('LayeredMap', (): void => {
  it('decodes a map with only its base as bare, flat tiles', (): void => {
    const tiles = decodeLayeredMap({
      width: 3,
      height: 2,
      topologyId: 'square',
      base: `
        OCG
        PDT
      `,
    });

    expect(tiles.map((tile) => tile.base)).eql([
      'ocean',
      'coast',
      'grassland',
      'plains',
      'desert',
      'tundra',
    ]);
    expect(tiles.every((tile) => tile.relief === 'flat')).true;
    expect(tiles.every((tile) => tile.cover === 'none')).true;
    expect(tiles.every((tile) => !tile.river && tile.extras.length === 0)).true;
    expect(tiles.filter(isWater)).length(2);
  });

  it('decodes every layer', (): void => {
    // A river between (0, 0) and (1, 0): (0, 0)'s east edge, (1, 0)'s west (bits 1 and 4 of the hexagonal grid's).
    const [hills, forest, edges, river, ice, snow] = decodeLayeredMap({
      width: 3,
      height: 2,
      topologyId: 'hex-odd-r',
      base: 'PGG\nGOS',
      relief: 'h..\n...',
      cover: '.f.\n...',
      river: '...\n~..',
      riverEdges: '2g.\n...',
      extras: '...\n.5.',
    });

    expect(hills).include({ base: 'plains', relief: 'hills' });
    expect(forest).include({ base: 'grassland', cover: 'forest' });
    expect(hills.riverEdges).eql(['e']);
    expect(forest.riverEdges).eql(['w']);
    expect(edges.riverEdges).eql([]);
    expect(river.river).true;
    expect(ice).include({ base: 'ocean' });
    expect(ice.extras).eql(['ice', 'floodPlains']);
    expect(snow.base).equal('snow');
  });

  it("counts river edges in each grid's own edge order, as core-world names them", (): void => {
    (['square', 'staggered-iso', 'hex-odd-r'] as const).forEach(
      (topologyId) => {
        expect(edgeDirections[topologyId]).eql(
          createTopology(topologyId, 4, 4).edgeDirections()
        );
        expect(riverEdgeDirections({ topologyId })).equal(
          edgeDirections[topologyId]
        );
      }
    );

    expect(() =>
      riverEdgeDirections({ topologyId: 'triangles' as 'square' })
    ).throw(TypeError, "unknown topology 'triangles'");
  });

  it('names each edge from the other side', (): void => {
    expect(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map(oppositeEdge)).eql([
      's',
      'sw',
      'w',
      'nw',
      'n',
      'ne',
      'e',
      'se',
    ]);
    expect(() => oppositeEdge('up')).throw(TypeError, "'up' isn't a direction");
  });

  it('says where a tile is', (): void => {
    expect(tileCoordinates(0, 3)).eql([0, 0]);
    expect(tileCoordinates(4, 3)).eql([1, 1]);
  });

  it('round-trips, leaving out the layers with nothing on them', (): void => {
    const tiles = [
        tile('grassland', { river: true }),
        tile('plains', { relief: 'hills', cover: 'forest' }),
        tile('ocean', { riverEdges: ['e'] }),
        tile('desert', { riverEdges: ['w'], extras: ['floodPlains'] }),
      ],
      map = encodeLayeredMap(
        { width: 2, height: 2, topologyId: 'hex-odd-r' },
        tiles
      );

    expect(map.base).equal('GP\nOD');
    expect(map.relief).equal('.h\n..');
    expect(map.river).equal('~.\n..');
    expect(map.riverEdges).equal('..\n2g');
    expect(map.extras).equal('..\n.4');
    expect(decodeLayeredMap(map)).eql(tiles);

    const bare = encodeLayeredMap(
      { width: 1, height: 2, topologyId: 'square' },
      [tile('ocean'), tile('grassland')]
    );

    expect(Object.keys(bare)).eql(['width', 'height', 'topologyId', 'base']);
  });

  it("uses only the dimensions and grid of what it's given", (): void => {
    const map = encodeLayeredMap(
      {
        width: 1,
        height: 2,
        topologyId: 'square',
        relief: 'h\nh',
      } as Parameters<typeof encodeLayeredMap>[0],
      [tile('ocean'), tile('ocean')]
    );

    expect(map).not.have.property('relief');
  });

  it('refuses a river along one side of an edge only', (): void => {
    const map = {
      width: 2,
      height: 2,
      topologyId: 'hex-odd-r' as const,
      base: 'GG\nGG',
    };

    expect(() => decodeLayeredMap({ ...map, riverEdges: '2.\n..' })).throw(
      TypeError,
      "the river along (0, 0)'s 'e' edge isn't on (1, 0)'s 'w' edge too"
    );
    expect(() =>
      encodeLayeredMap(map, [
        tile('grassland', { riverEdges: ['e'] }),
        tile('grassland'),
        tile('grassland'),
        tile('grassland'),
      ])
    ).throw(TypeError, "isn't on (1, 0)'s 'w' edge too");
  });

  it('checks river edges on the grid it is given, which may not wrap north to south', (): void => {
    // Odd heights can't wrap north to south on the hexagonal grid, so this map decodes only on a grid that doesn't,
    //  where the top row's north-east edge has nothing beyond it.
    const map = {
      width: 2,
      height: 3,
      topologyId: 'hex-odd-r' as const,
      base: 'GG\nGG\nGG',
      riverEdges: '1.\n..\n..',
    };

    expect(() => decodeLayeredMap(map)).throw(Error);
    expect(
      decodeLayeredMap(map, new HexOddRTopology(2, 3, false))[0].riverEdges
    ).eql(['ne']);
  });

  it("refuses a grid that isn't the map's, or a missing base", (): void => {
    const map = {
      width: 2,
      height: 2,
      topologyId: 'square' as const,
      base: 'GG\nGG',
      riverEdges: '2.\n..',
    };

    expect(() => decodeLayeredMap(map, new HexOddRTopology(2, 2))).throw(
      TypeError,
      'is on a square grid, but the topology given is a hex-odd-r grid'
    );
    expect(() =>
      encodeLayeredMap(
        map,
        decodeLayeredMap({ ...map, riverEdges: undefined }),
        new HexOddRTopology(2, 2)
      )
    ).throw(TypeError, 'but the topology given is a hex-odd-r grid');
    // Four wide, on a grid eight wide: (1, 0)'s east edge leads to (2, 0), which isn't on the map.
    expect(() =>
      decodeLayeredMap(
        {
          width: 2,
          height: 2,
          topologyId: 'hex-odd-r',
          base: 'GG\nGG',
          riverEdges: '.2\n..',
        },
        new HexOddRTopology(8, 2)
      )
    ).throw(TypeError, "isn't this map's size");
    expect(() =>
      decodeLayeredMap({ width: 1, height: 1, topologyId: 'square' } as never)
    ).throw(TypeError, "the 'base' layer is missing");
  });

  it('refuses a layer of the wrong size or with letters it does not use', (): void => {
    const map = { width: 2, height: 2, topologyId: 'square' as const };

    expect(() => decodeLayeredMap({ ...map, base: 'GG' })).throw(
      TypeError,
      "'base' has 1 rows, expected 2"
    );
    expect(() => decodeLayeredMap({ ...map, base: 'GG\nG' })).throw(
      TypeError,
      "'base' row 1 has 1 tiles, expected 2"
    );
    expect(() => decodeLayeredMap({ ...map, base: 'GX\nGG' })).throw(
      TypeError,
      "'base' at (1, 0) is 'X'"
    );
    expect(() =>
      decodeLayeredMap({ ...map, base: 'GG\nGG', riverEdges: '0.\n..' })
    ).throw(TypeError, "'riverEdges' at (0, 0) is '0'");
    // The square grid has four edges, so a mask of 16 or more names a fifth.
    expect(() =>
      decodeLayeredMap({ ...map, base: 'GG\nGG', riverEdges: 'g.\n..' })
    ).throw(TypeError, "names an edge a square grid doesn't have");
    expect(() =>
      decodeLayeredMap({ ...map, base: 'GG\nGG', extras: '8.\n..' })
    ).throw(TypeError, "names an extra there isn't");
  });

  it("refuses tiles that don't fit the map, or a value or edge the format doesn't have", (): void => {
    const map = { width: 1, height: 2, topologyId: 'square' as const };

    expect(() => encodeLayeredMap(map, [tile('ocean')])).throw(
      TypeError,
      '1 tiles for a 1 × 2 map'
    );
    expect(() =>
      encodeLayeredMap(map, [
        tile('grassland', { riverEdges: ['ne'] }),
        tile('ocean'),
      ])
    ).throw(TypeError, "a 'ne' edge, which a square grid doesn't have");
    expect(() =>
      encodeLayeredMap(map, [tile('lake' as 'ocean'), tile('ocean')])
    ).throw(TypeError, "tile 0's base 'lake' isn't one of");
    expect(() =>
      encodeLayeredMap(map, [
        tile('ocean'),
        tile('ocean', { relief: 'hill' as 'hills' }),
      ])
    ).throw(TypeError, "tile 1's relief 'hill' isn't one of");
    expect(() =>
      encodeLayeredMap(map, [
        tile('ocean', { extras: ['fallout' as 'ice'] }),
        tile('ocean'),
      ])
    ).throw(TypeError, "tile 0's extra 'fallout' isn't one of");
  });
});
