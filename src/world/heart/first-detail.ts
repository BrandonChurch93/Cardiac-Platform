/// <reference path="./first-assets.d.ts"/>
import type * as Three from 'three';
import body from 'virtual:first-heart/full';
import {readProjection} from './read-projection';
import {readFields} from './read-fields';
export function detail(T:typeof Three){return [readFields(T,body[1],body[2]),readProjection(T,body[0])] as const;}
