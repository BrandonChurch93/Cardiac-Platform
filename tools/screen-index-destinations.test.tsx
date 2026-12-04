import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {Product} from '../src/app/entry';
import {Workspace} from '../src/app/Workspace';
import {config, resolveRoute, screenPath, screens} from '../src/app/routes';

function* elements(node: React.ReactNode): Generator<React.ReactElement<Record<string, any>>> {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement<Record<string, any>>(child)) continue;
    yield child;
    yield* elements(child.props.children);
  }
}
function plain(html: string) {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

// Exercise the real top-line button and shell state in React's server renderer.
// This is a navigation/content regression, not a browser, focus, or motion test.
function directoryFrom(originCode: string) {
  vi.stubGlobal('location', new URL(screenPath(originCode), 'http://localhost'));
  vi.stubGlobal('window', {matchMedia: () => ({matches: false})});
  function Probe() {
    const invoked = React.useRef(false);
    const shell = Product({hooks: {}});
    const workspace = [...elements(shell)].find(el => el.type === Workspace);
    if (!workspace) throw Error('The origin is not a workspace');
    const view = Workspace(workspace.props as React.ComponentProps<typeof Workspace>);
    const button = [...elements(view)].find(el => el.type === 'button' &&
      el.props['aria-haspopup'] === 'dialog' &&
      plain(renderToStaticMarkup(<>{el.props.children}</>)) === 'Screen index');
    if (!button) throw Error('Missing Screen index control in the actual top line');
    if (!invoked.current) {
      invoked.current = true;
      button.props.onClick({currentTarget: {isConnected: true}, detail: 1});
    }
    return shell;
  }
  const html = renderToStaticMarkup(<Probe/>);
  const dialogs = [...html.matchAll(/<dialog\b([^>]*)>([\s\S]*?)<\/dialog>/g)];
  expect(dialogs).toHaveLength(1);
  const [, attributes, contents] = dialogs[0];
  // Accept an explicit label or the dialog heading as its accessible name.
  if (!/\baria-label="Screen index"/.test(attributes)) {
    const id = attributes.match(/\baria-labelledby="([^"]+)"/)?.[1];
    const headings = [...contents.matchAll(/<h[1-6]\b([^>]*)>([\s\S]*?)<\/h[1-6]>/g)];
    expect(id).toBeTruthy();
    expect(headings.some(([,a,v]) => a.includes('id="' + id + '"') && plain(v) === 'Screen index')).toBe(true);
  }
  return [...contents.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([,a,v]) => ({
    href: a.match(/\bhref="([^"]+)"/)?.[1], name: plain(v)
  }));
}

afterEach(() => vi.unstubAllGlobals());
it.each(['FI-4', 'FI-8'])('keeps the complete directory and its featured cases when opened from %s', originCode => {
  const links = directoryFrom(originCode);
  expect(links).toHaveLength(screens.length);
  expect(new Set(links.map(x => x.href)).size).toBe(screens.length);
  for (const screen of screens) {
    // Use the independent kit address, not the route helper which made the link.
    const href = config.routes.app + screen.address;
    const link = links.find(x => x.href === href);
    const expectedName = plain(renderToStaticMarkup(<>{screen.code} {screen.name}</>));
    expect(link, 'Directory entry for '+screen.code).toEqual({href, name: expectedName});
    const route = resolveRoute(href);
    if (route.kind !== 'screen') throw Error('Not an application route: '+href);
    expect([route.screen.code, route.patient?.slug]).toEqual([screen.code, screen.case]);
  }
});
