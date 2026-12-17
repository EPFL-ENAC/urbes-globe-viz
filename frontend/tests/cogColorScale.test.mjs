import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findColorScaleRegion,
  resolveColorScaleRange,
  makeColorScaleLegend,
  validColorScaleRange,
} from '../src/utils/cogColorScale.ts';

const low = { id: 'low', label: 'Low-rise', bounds: [10, 20, 11, 21], range: [0, 3] };
const high = { id: 'high', label: 'High-rise', bounds: [30, 40, 31, 41], range: [0, 20] };
const config = { regions: [low, high], localMinZoom: 8 };
const view = (center, zoom = 10) => ({ center, zoom });
const global = [0, 30];

test('Local mode selects the region containing the settled camera, only at sufficient zoom', () => {
  assert.equal(findColorScaleRegion(config, view([10.5, 20.5])), low);
  assert.equal(findColorScaleRegion(config, view([30.5, 40.5])), high);
  assert.equal(findColorScaleRegion(config, view([10.5, 20.5], 7)), undefined);
  assert.equal(findColorScaleRegion(config, view([0, 0])), undefined);
  assert.equal(findColorScaleRegion(undefined, view([10.5, 20.5])), undefined);
  assert.equal(findColorScaleRegion(config, null), undefined);
});

test('Local mode handles antimeridian and wrapped longitudes', () => {
  const dateLine = { id: 'dateline', label: 'Date line', bounds: [179, -10, -179, -9], range: [0, 3] };
  const cfg = { regions: [dateLine] };
  assert.equal(findColorScaleRegion(cfg, view([179.5, -9.5])), dateLine);
  assert.equal(findColorScaleRegion(cfg, view([-179.5, -9.5])), dateLine);
  assert.equal(findColorScaleRegion(cfg, view([180.5, -9.5])), dateLine);
  assert.equal(findColorScaleRegion(cfg, view([0, -9.5])), undefined);
  assert.equal(findColorScaleRegion(config, view([370.5, 20.5])), low);
});

test('Global, Local fallback and Custom all resolve a valid shared range', () => {
  assert.deepEqual(resolveColorScaleRange(global, 'global', low, [0, 1]), global);
  assert.deepEqual(resolveColorScaleRange(global, 'local', low, null), low.range);
  assert.deepEqual(resolveColorScaleRange(global, 'local', undefined, null), global);
  assert.deepEqual(resolveColorScaleRange(global, 'custom', high, [0.25, 5]), [0.25, 5]);
  assert.deepEqual(resolveColorScaleRange(global, 'custom', low, [5, 1]), global);
  assert.equal(validColorScaleRange([0, Infinity]), false);
  assert.equal(validColorScaleRange([1, 1]), false);
  assert.equal(validColorScaleRange([-5, 0]), true);
});

test('Legend uses the exact reversed ramp, shared endpoints, and existing title/unit', () => {
  const colors = ['#000000', '#333333', '#888888', '#ffffff'];
  const base = { title: 'Height', gradient: { stops: [], unit: 'm' } };
  const legend = makeColorScaleLegend(base, colors, [0.25, 5], 'm');
  assert.equal(legend.title, 'Height');
  assert.equal(legend.gradient.unit, 'm');
  assert.deepEqual(legend.gradient.colors, [...colors].reverse());
  assert.equal(legend.gradient.stops[0].value, '≥5');
  assert.equal(legend.gradient.stops.at(-1).value, '≤0.25');
  assert.equal(legend.gradient.stops.length, 5);
  assert.deepEqual(colors, ['#000000', '#333333', '#888888', '#ffffff']);
  assert.deepEqual(base.gradient.stops, []);
});
