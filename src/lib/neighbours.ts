/** A neighbouring page in the same list, for the Prev and Next buttons. */
export interface Neighbour {
  href: string;
  title: string;
}

/** The neighbours of an item in a list, without wrapping around at either end. */
export function neighboursIn<T>(list: T[], at: number, toLink: (item: T) => Neighbour): { prev?: Neighbour; next?: Neighbour } {
  return {
    prev: at > 0 ? toLink(list[at - 1]) : undefined,
    next: at >= 0 && at < list.length - 1 ? toLink(list[at + 1]) : undefined,
  };
}
