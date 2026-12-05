// Which marked elements are walls for the labels' layer: no label, line or spot stands under a wall, and a pointer
// over a wall rests on no spot. The layer keeps two lists, and no role is a wall or a hole by default:
// - WALLS: the glass roles, read from the one place that names them (src/core/pointer-light.ts, the list the pointer's
//   light reads), and the chrome, a chip, a card and a notice;
// - NOT_WALLS: the stage, which is where the labels stand.
// Every role the product marks is in exactly one of the two (surfaces.test.ts reads the layout's own list of roles), so
// a role added later fails that test until someone decides. In the page, a role in neither list is no wall.
import {GLASS_ROLES} from '../../core/pointer-light';

export const WALLS: readonly string[] = [...GLASS_ROLES, 'chrome', 'chip', 'card', 'notice'];
export const NOT_WALLS: readonly string[] = ['stage'];

export const inTheWay = (role: string | null | undefined): boolean => typeof role === 'string' && WALLS.includes(role);
