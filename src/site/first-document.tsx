import React from 'react';
import {renderToString} from 'react-dom/server';
import {Product} from '../app/entry';
// No alternate landing page. Paint the same paragraphs, links and native
// scroll targets while the interactive shell loads; do not mock actions.
export function firstDocument(){
  return renderToString(<Product hooks={{}} firstSite/>);
}
