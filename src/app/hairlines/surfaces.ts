// Which marked elements are walls for the labels' layer: no label, line or spot is laid out under a wall, and a pointer
// over a wall rests on no spot; a modal dialog (MODAL, below) is a wall for the pointer alone. The layer keeps two lists, and no role is a wall or a hole by default:
// - WALLS: the glass roles, read from the one place that names them (src/core/pointer-light.ts, the list the pointer's
//   light reads), and the chrome, a chip, a card and a notice;
// - NOT_WALLS: the stage, which is where the labels stand.
// Every role the product marks is in exactly one of the two (surfaces.test.ts reads the layout's own list of roles), so
// a role added later fails that test until someone decides. In the page, a role in neither list is no wall.
import {GLASS_ROLES} from '../../core/pointer-light';

export const WALLS: readonly string[] = [...GLASS_ROLES, 'chrome', 'chip', 'card', 'notice'];
export const NOT_WALLS: readonly string[] = ['stage'];

export const inTheWay = (role: string | null | undefined): boolean => typeof role === 'string' && WALLS.includes(role);

// The walls that are modal dialogs, read by the layer only. The browser paints a modal over the whole page and the page
// behind it takes no press, so it is in no label's way: the labels are laid out and the spots offered as if it were not
// there, and the page behind it does not change while it is open. For the pointer it is a wall still (ruling of the
// lead, 8:12:25 AM MT, 6 December 2026). One element carries the mark, the dialog of src/ui/chrome.tsx, and it is
// opened by showModal and no other way (layer-dialog.test.ts holds that).
export const MODAL: readonly string[] = ['popover'];
export const inTheLayoutsWay = (role: string | null | undefined): boolean => inTheWay(role) && !MODAL.includes(role as string);
