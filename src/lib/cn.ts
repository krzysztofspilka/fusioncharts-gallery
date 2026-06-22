/**
 * Join class names, dropping falsy values — keeps conditional `className`
 * expressions readable: cn("base", active && "is-active", muted && "opacity-40").
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
