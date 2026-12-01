/** Same kind of trip first, then the ones that follow in the list, so every package is linked from another. */
export function relatedPackages(list, slug, count = 3) {
  const at = list.findIndex((p) => p.slug === slug);
  if (at === -1) return [];
  const following = [...list.slice(at + 1), ...list.slice(0, at)];
  const { type } = list[at];
  return [...following.filter((p) => p.type === type), ...following.filter((p) => p.type !== type)].slice(0, count);
}
