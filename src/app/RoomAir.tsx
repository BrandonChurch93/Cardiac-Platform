import React from 'react';
import './room-air.css';

export function RoomAir(){
  return <div data-room-air="" aria-hidden="true">
    <i data-air-wall=""/><i data-air-floor=""/>
    <b data-slab-ray="left"/><b data-slab-ray="right"/>
    <b data-slab-echo="left"/><b data-slab-echo="right"/>
  </div>;
}
