/** One setting in `/docs/api/settings.json`: its name, what it does in a line, how many chart types have it, and the one to open. */
export type SettingEntry = [name: string, text: string, count: number, type: string];

/** One result in `/docs/search.json`: its title, its address, where it sits, and more words that find it. */
export type DocEntry = [title: string, path: string, place: string, words: string];
