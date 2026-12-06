import {readFileSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {readStaticBody} from '../../world/heart/static-body.mjs';
import {createPlates} from './opening-plates';

vi.mock('../../world/heart/static-body.mjs',()=>({readStaticBody:vi.fn()}));
afterEach(()=>vi.unstubAllGlobals());
it('decodes the verified JPEG body into a local flipped bitmap, never a remote Image texture',async()=>{
  const bytes=readFileSync(new URL('../opening-plates.jpg',import.meta.url));
  vi.mocked(readStaticBody).mockResolvedValue(Uint8Array.from(bytes));
  const bitmap={close:vi.fn()},decode=vi.fn(async()=>bitmap);
  vi.stubGlobal('createImageBitmap',decode);
  const scene=new T.Scene(),plates=createPlates(T,scene);
  expect(readStaticBody).toHaveBeenCalledWith(expect.stringContaining('opening-plates'),bytes.length);
  await vi.waitFor(()=>expect(decode).toHaveBeenCalledOnce());
  const [blob,settings]=decode.mock.calls[0] as unknown as [Blob,ImageBitmapOptions];
  expect(Buffer.from(await blob.arrayBuffer())).toEqual(bytes);expect(blob.type).toBe('image/jpeg');
  expect(settings).toMatchObject({imageOrientation:'flipY',premultiplyAlpha:'none'});
  plates.sample(1,new T.PerspectiveCamera());expect(scene.children[0].visible).toBe(true);
  plates.dispose();expect(bitmap.close).toHaveBeenCalledOnce();
});
