# core-terrain-layers

Maps described in layers that belong to no rule set, and the converters that turn them into a rule set's own terrain and
features (civ-clone/web-renderer#1555).

A tile (`LayeredTile`, in `Layers.ts`) has:

- **base**: the land or water beneath (ocean, coast, grassland, plains, desert, tundra, snow).
- **relief**: flat, hills or mountains.
- **cover**: none, forest, jungle or marsh.
- **rivers**: on the tile itself, as maps whose rivers fill whole tiles have them, or along its edges.
- **extra**: sea ice, an oasis, or the plains a river floods.

Rule sets differ in how they draw these. One makes Hills a terrain, so a tile can't be both hilly and wooded. Another
puts hills and forest on top of the land beneath. Keeping the layers apart lets one map serve both.

- `LayeredMap` keeps a map compact enough to commit: one line per row and one letter per tile, for each layer. Every
  layer but the base may be left out. `decodeLayeredMap` and `encodeLayeredMap` convert to and from tiles. A river edge
  mask counts the grid's own edge directions (`ITopology#edgeDirections`), so a map can be on any grid.
- A rule set extends `TerrainConverter` and registers it with the `TerrainConverterRegistry` instance. The converter
  registered last is the one in use (`active()`), and `convert(map)` gives the map as that rule set's terrain and
  features. The converter is also where changes for play belong, such as fewer hills where hills grow little, so the
  map data stays the same for every rule set.
