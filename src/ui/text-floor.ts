// Limit "text": no capital letter is smaller than layout.text.minCapShare of the
// screen's height. The share comes from config; nothing here names a pixel size.
// A face paints capitals at about capRatio of its font size, so the smallest font
// size is share * height / capRatio. The product uses the visitor's system face, so
// capRatio is set below every face we looked up: Noto Sans 0.714 (read from the font
// file on the build machine); published cap heights for Segoe UI 0.700, SF Pro 0.705,
// Roboto 0.711, Arial 0.716, Ubuntu 0.693 (assumed, not measured here).
export const capRatio=0.66;
export const textFloor=(minCapShare:number)=>'calc(100vh*'+minCapShare+'/'+capRatio+')';
// The same floor in CSS pixels, for a screen of the given height.
export const textFloorPx=(minCapShare:number,screenHeight:number)=>screenHeight*minCapShare/capRatio;
