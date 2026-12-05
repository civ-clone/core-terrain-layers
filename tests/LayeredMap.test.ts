import {
  decodeLayeredMap,
  encodeLayeredMap,
  riverEdgeDirections,
} from '../LayeredMap';
import { isWater, tile } from '../Layers';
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
    expect(tiles.every((tile) => !tile.river && tile.extra === null)).true;
    expect(tiles.filter(isWater)).length(2);
  });

  it('decodes every layer', (): void => {
    const [hills, forest, river, edges, ice, snow] = decodeLayeredMap({
      width: 3,
      height: 2,
      topologyId: 'hex-odd-r',
      base: 'PGG\nGOS',
      relief: 'h..\n...',
      cover: '.f.\n...',
      river: '..~\n...',
      riverEdges: '..5\n...',
      extra: '...\n.i.',
    });

    expect(hills).include({ base: 'plains', relief: 'hills' });
    expect(forest).include({ base: 'grassland', cover: 'forest' });
    expect(river.river).true;
    expect(river.riverEdges).eql(['ne', 'se']);
    expect(edges.riverEdges).eql([]);
    expect(ice).include({ base: 'ocean', extra: 'ice' });
    expect(snow.base).equal('snow');
  });

  it("names river edges in the grid's own edge order", (): void => {
    expect(
      riverEdgeDirections({
        width: 2,
        height: 2,
        topologyId: 'hex-odd-r',
        base: '',
      })
    ).eql(['ne', 'e', 'se', 'sw', 'w', 'nw']);
    expect(
      riverEdgeDirections({
        width: 2,
        height: 2,
        topologyId: 'square',
        base: '',
      })
    ).eql(['n', 'e', 's', 'w']);
  });

  it('round-trips, leaving out the layers with nothing on them', (): void => {
    const tiles = [
        tile('grassland', { river: true }),
        tile('plains', { relief: 'hills', cover: 'forest' }),
        tile('ocean'),
        tile('desert', { riverEdges: ['w', 'nw'], extra: 'floodPlains' }),
      ],
      map = encodeLayeredMap(
        { width: 2, height: 2, topologyId: 'hex-odd-r' },
        tiles
      );

    expect(map.base).equal('GP\nOD');
    expect(map.relief).equal('.h\n..');
    expect(map.river).equal('~.\n..');
    expect(map.extra).equal('..\n.p');
    expect(decodeLayeredMap(map)).eql(tiles);

    const bare = encodeLayeredMap(
      { width: 1, height: 2, topologyId: 'square' },
      [tile('ocean'), tile('grassland')]
    );

    expect(Object.keys(bare)).eql(['width', 'height', 'topologyId', 'base']);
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
  });

  it('refuses tiles that do not fit the map, or an edge the grid does not have', (): void => {
    expect(() =>
      encodeLayeredMap({ width: 2, height: 2, topologyId: 'square' }, [
        tile('ocean'),
      ])
    ).throw(TypeError, '1 tiles for a 2 × 2 map');
    expect(() =>
      encodeLayeredMap({ width: 1, height: 2, topologyId: 'square' }, [
        tile('grassland', { riverEdges: ['ne'] }),
        tile('ocean'),
      ])
    ).throw(TypeError, "a square grid has no 'ne' edge");
  });
});
