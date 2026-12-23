/** Joins truthy class names. Tiny local helper instead of a classnames dependency. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
