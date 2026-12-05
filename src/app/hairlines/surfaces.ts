// Which marked elements are surfaces in the labels' way: no label, line or spot stands under one, and a pointer over one
// rests on no spot. The list is the glass roles, read from the one place that names them (src/core/pointer-light.ts,
// the list the pointer's light reads). A role that is not on the list is no surface: the stage is where the labels
// stand, and a role added later is neither a wall nor a hole until the list says which.
import {GLASS_ROLES} from '../../core/pointer-light';

export const inTheWay = (role: string | null | undefined): boolean => typeof role === 'string' && GLASS_ROLES.includes(role);
