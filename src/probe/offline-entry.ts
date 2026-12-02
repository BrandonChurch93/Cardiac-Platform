import {mountProbe} from './entry';
import {createProbeDriver} from '../core/visitor';

declare const __PROBE_STILL__: string;
declare const __PROBE_PIN__: string;
declare const __THREE_NOTICE__: string;

const mount = document.querySelector<HTMLElement>('#probe-root')!;
const samples = {low: 1, balanced: 1, high: 2, ultra: 4} as const;
// This adapter only asserts the production workload. It must not change its
// samples, tier, scene, camera, shaders, frame clock or render target sizes.
mountProbe(mount, (canvas, level) => {
  const driver = createProbeDriver(canvas, level);
  if (driver.info().samples !== samples[level]) {
    driver.dispose();
    throw Error('Production sample policy does not match this probe edition.');
  }
  return driver;
}, {fallbackStill: __PROBE_STILL__});

const local = document.createElement('p');
local.className = 'cp-probe-offline-explainer';
local.textContent = 'This file works offline. Nothing runs until you start the check. Frame rates and timings come from this device; no hardware name is collected. To share the result, copy the code and send it back yourself.';
mount.querySelector('.cp-probe-intro .cp-probe-actions')!.before(local);
const policy = document.createElement('p');
policy.className = 'cp-probe-offline-explainer';
policy.textContent = 'Samples per frame: Low 1, Balanced 1, High 2, Ultra 4. Low and Balanced use different pixel-density caps. Actual render sizes are listed during the check. The model and material are shared.';
mount.querySelector('.cp-probe-results')!.append(policy);
const notice = document.createElement('pre');
notice.className = 'cp-probe-offline-license';
notice.textContent = __THREE_NOTICE__;
const build = document.createElement('p');
build.textContent = 'Offline study build ' + __PROBE_PIN__ + '. Timings reflect this file, its displayed view, your display refresh and other work on the device. They do not predict every view in the application.';
mount.querySelector('details:last-of-type')!.append(build, notice);
document.documentElement.dataset.probeBuild = __PROBE_PIN__;
