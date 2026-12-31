/**
 * How to greet whoever is signed in: a person by first name, a shared account (Clento Admin) by
 * its whole name, because its first word is the company.
 */
export function greetingName(name: string): string {
  return name.endsWith(' Admin') ? name : name.split(' ')[0];
}
