export function scramble(parts: readonly string[], random = Math.random) {
  const tiles = [...parts];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  if (tiles.join("") === parts.join("")) {
    const other = tiles.findIndex(t => t !== tiles[0]);
    if (other > 0) [tiles[0], tiles[other]] = [tiles[other], tiles[0]];
  }
  return tiles;
}

export function readingSentence(glyph: string, reading: string) {
  return [`「${glyph}」`, "は", `「${reading}」`, "と", "読みます。"];
}

export function wordTiles(word: string, reading: string) {
  return new Set(word).size > 1 ? Array.from(word) : readingSentence(word, reading);
}
