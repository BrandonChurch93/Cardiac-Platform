// The order, in the document, of the blocks in a working panel's pane that holds the local
// wall study (PL-1, PL-3, PL-4): the state line, the plan version select, the recorded
// rows, the note under them, the study section. The result (the last completed calculation,
// or the line that says none is saved) is the last part of the study section, except where
// this rule names it as a block of its own.
//
// The lead's order of 12:13 AM MT, 5 December 2026: in PL-4's pane the answer stands first.
// There the result is the first block and everything else follows in the order it had. The
// order is the document's, so sight, reading and Tab order agree; PL-4 alone.
export type PaneBlock='result'|'state'|'versions'|'facts'|'note'|'study';
const rest:readonly PaneBlock[]=['state','versions','facts','note','study'];
export const paneBlocks=(code:string):readonly PaneBlock[]=>code==='PL-4'?['result',...rest]:rest;
export const resultFirst=(code:string)=>paneBlocks(code)[0]==='result';
// What the first block holds where the result stands first (the lead's addition of 12:36 AM
// MT): the line "Before · ... loops", when the sitting holds a no-treatment baseline and a
// plan is selected, directly above the result. The screen is named "Before and after"; the
// two halves of that comparison stay together. Elsewhere there is no such block.
export type ResultPart='before'|'result';
export const firstBlock=(code:string):readonly ResultPart[]=>resultFirst(code)?['before','result']:[];
