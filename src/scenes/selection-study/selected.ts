// Dormant PL-2 contract. The running product does not import this module.
import type {Book, PlanSelection} from '../../app/caseSession';
import type {Route} from '../../app/routes';
import {caseId, fixturePaths, space} from '../../engine/index.mjs';
import {checkedPaths} from '../../engine/geometry.mjs';
import wall from '../../engine/wall.json';
import {registerExterior, registrationPin, type Anchor, type Failure, type UV} from '../../engine/registration/surface.mjs';

// Exact pin.json bytes followed by surface.mjs bytes, not just the atlas hash.
// The replay checks this construction digest independently of the runtime constant.
export const construction = Object.freeze({...registrationPin,
  registrationHash:'e356c16ef85c066872f83087882cda68478be49754a448b1305dcb2fafb675fc'});
type Construction = Readonly<Record<keyof typeof construction,string>>;
type Geometry = Parameters<typeof registerExterior>[0];
type Surface = Awaited<ReturnType<typeof registerExterior>>;
type Miss<R extends string> = Readonly<{ok:false;reason:R}>;
const miss = <R extends string>(reason:R):Miss<R> => Object.freeze({ok:false,reason});
type RegistrationMiss = Miss<'registration-absent'|'registration-mismatch'|'geometry-refused'>;
type Registration = Readonly<{ok:true;construction:Construction}> | RegistrationMiss;
const verified = new WeakMap<object,Surface>();

// Only this exact implementation over its authenticated ordered arrays can issue
// anchors. Merely presenting a matching hash string or a lookalike toSurface
// function is not a verified map. No indexing takes place during observation.
export async function prepareExterior(id:Construction|null, geometry:Geometry|null):Promise<Registration> {
  if (!id || !geometry) return miss('registration-absent');
  if ((Object.keys(construction) as (keyof Construction)[]).some(k=>id[k]!==construction[k]) ||
      id.space!==space) return miss('registration-mismatch');
  try {
    const surface=await registerExterior(geometry);
    const handle=Object.freeze({ok:true as const,construction});
    verified.set(handle,surface);
    return handle;
  } catch { return miss('geometry-refused'); }
}

type Version = Exclude<PlanSelection,'none'>;
// This immutable object's REFERENCE identifies one observation. Its fields alone
// are deliberately insufficient: history restore can return the very same Book.
type Identity = Readonly<{screen:'PL-2';caseId:string;version:Version;space:string}>;
export type Vertex = Readonly<{selection:Identity;pathIndex:number;vertexIndex:number;uv:UV}>;
export type ChartToken = Readonly<{
  ok:true;kind:'explicit-chart-vertex-on-rest-exterior';vertex:Vertex;construction:Construction;anchor:Anchor;
}>;
type StateMiss = Miss<'not-pl2'|'wrong-case'|'missing-session'|'no-plan-selected'|'unsupported-version'|'invalid-chart-paths'|'empty-sketch'>;
export type Observation = Readonly<{ok:true;selection:Identity;vertices:readonly Vertex[]}> | StateMiss;
type Target = ChartToken | StateMiss | RegistrationMiss | Miss<'missing-observation'|'vertex-not-selected'|'stale-or-foreign-vertex'>
  | Readonly<{ok:false;reason:'unregistered-vertex';detail:Failure['reason']}>;
type Source = Readonly<{route:Route;book:Book;session:NonNullable<Book['current']>;members:ReadonlySet<Vertex>}>;
const inventory = new WeakMap<object,Source>();

/** Reduce committed route/book observations in order. Only the immediately
 * preceding view is eligible for reuse. Discard it on owner reset/disposal.
 * A pure consumer cannot see a transition its owner withholds. */
export function observePL2(route:Route,book:Book,previous:Observation|null=null):Observation {
  if (route.kind!=='screen' || route.screen.code!=='PL-2') return miss('not-pl2');
  if (route.patient?.slug!==caseId) return miss('wrong-case');
  const session=book.current;
  if (!session) return miss('missing-session');
  if (session.caseId!==caseId) return miss('wrong-case');
  const version=session.selected;
  if (version==='none') return miss('no-plan-selected');
  if (version!=='v1' && version!=='v2' && version!=='sketch') return miss('unsupported-version');
  const paths=version==='sketch'?session.sketch:fixturePaths(version);
  if (!paths) return miss('invalid-chart-paths');
  try { checkedPaths(paths,wall.size); } catch { return miss('invalid-chart-paths'); }
  if (!paths.length) return miss('empty-sketch');

  const selection:Identity=Object.freeze({screen:'PL-2',caseId,version,space});
  const vertices:Vertex[]=[];
  for (const [pathIndex,path] of paths.entries()) {
    for (const [vertexIndex,p] of path.entries()) {
      // checkedPaths uses Array#some; explicitly reject sparse coordinate pairs.
      if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return miss('invalid-chart-paths');
      const uv:UV=Object.freeze([p[0],p[1]]);
      vertices.push(Object.freeze({selection,pathIndex,vertexIndex,uv}));
    }
  }
  if (previous?.ok) {
    const source=inventory.get(previous);
    if (source?.route===route && source.book===book && source.session===session && previous.selection.version===version &&
        vertices.length===previous.vertices.length && vertices.every((v,i)=>{
          const p=previous.vertices[i];
          return p.pathIndex===v.pathIndex && p.vertexIndex===v.vertexIndex && p.uv[0]===v.uv[0] && p.uv[1]===v.uv[1];
        })) return previous;
  }
  const view=Object.freeze({ok:true as const,selection,vertices:Object.freeze(vertices)});
  inventory.set(view,{route,book,session,members:new Set(vertices)});
  return view;
}

/** No default endpoint. At today's PL-2 boundary explicit MUST be null: the
 * product has no vertex choice. The explicit path serves a future chooser and
 * CPU controls; the caller must supply a separately acquired current view. */
export function resolvePL2(current:Observation|null,explicit:Vertex|null=null,registration:Registration|null=null):Target {
  if (!current) return miss('missing-observation');
  if (!current.ok) return current;
  if (!explicit) return miss('vertex-not-selected');
  // Not by matching indices, UV, epoch numbers, or serialized content.
  if (!inventory.get(current)?.members.has(explicit)) return miss('stale-or-foreign-vertex');
  if (!registration) return miss('registration-absent');
  if (!registration.ok) return registration;
  const surface=verified.get(registration);
  if (!surface) return miss('registration-mismatch');
  const anchor=surface.toSurface(explicit.uv);
  if (!anchor.ok) return Object.freeze({ok:false,reason:'unregistered-vertex',detail:anchor.reason});
  return Object.freeze({ok:true,kind:'explicit-chart-vertex-on-rest-exterior',vertex:explicit,construction,anchor});
}
