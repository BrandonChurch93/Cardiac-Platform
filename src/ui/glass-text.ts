// Limit "text": text on glass is medium weight and sentence case.
// The weight is config layout.text.weightOnGlass, handed to the style sheet as
// --weight-glass on the product root. One rule in room.module.css applies it, and
// switches off any letter-case transform, on every element that carries a layout
// role other than chrome, and on everything inside it. Those roles are printed by
// the state that places the panels (src/app/panelLayout.ts), so a surface cannot be
// placed as a panel, card, chip, sheet or popover without its text following suit.
export const glassWeightVar='--weight-glass';
// Sentence case for a word or phrase that config holds in lower case ("rhythm").
// Written into the text itself, so it does not depend on a style being applied.
export const sentence=(text:string)=>text?text[0].toUpperCase()+text.slice(1):text;
