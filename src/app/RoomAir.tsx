import React from 'react';
import './room-air.css';

export function RoomAir(){
  return <div data-room-air="" aria-hidden="true">
    <i data-air-wall=""/><svg viewBox="0 0 1920 1080" preserveAspectRatio="none" focusable="false">
      <defs><linearGradient id="slab-filament" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#f4b075" stopOpacity="0"/><stop offset=".23" stopColor="#ffd4a2"/><stop offset=".6" stopColor="#f58b43"/><stop offset="1" stopColor="#ef8042" stopOpacity=".09"/></linearGradient>
        <filter id="slab-bloom" x="-1500%" y="-30%" width="3100%" height="160%"><feGaussianBlur stdDeviation="9"/></filter><filter id="slab-close" x="-800%" y="-30%" width="1700%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
      <g fill="none" stroke="url(#slab-filament)"><path d="M470 168L485 802 M1450 168L1435 802" filter="url(#slab-bloom)" strokeWidth="9" opacity=".48"/>
        <path d="M470 168L485 802 M1450 168L1435 802" filter="url(#slab-close)" strokeWidth="2.8" opacity=".68"/><path d="M470 168L485 802 M1450 168L1435 802" strokeWidth="1.1" opacity=".72"/></g>
    </svg><i data-air-floor=""/><b data-slab-echo="left"/><b data-slab-echo="right"/>
  </div>;
}
