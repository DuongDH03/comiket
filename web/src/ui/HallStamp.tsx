// "東1" printed on its zone ink (East blue, West teal, South violet): the
// orientation cue shared by list headers, the item sheet and Quick Add.
import './brand.css'
import { hallName } from './format'

export function HallStamp({ hall, size = 'md' }: { hall: string; size?: 'md' | 'lg' }) {
  const zone = { E: 'east', W: 'west', S: 'south' }[hall[0] ?? ''] ?? 'none'
  return <span className={`hall-stamp zone-${zone} hall-stamp-${size}`}>{hallName(hall)}</span>
}
