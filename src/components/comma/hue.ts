import { hueOf } from '@/lib/comma/groups'

/** The class that gives a row's marks their colour (src/styles/comma.css); three kinds of page stay in muted ink. */
export const hueClass = (g: number): string => {
  const hue = hueOf(g)
  return hue === null ? 'cm-kn' : `cm-k${hue}`
}
