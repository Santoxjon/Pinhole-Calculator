import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAdvancedExposure,
  calculateExposure,
  evaluateExposure,
  formatExposure,
  isMeterApertureValid,
  roundExposureSeconds,
} from './exposure.ts';

test('advanced exposure moves from the shadow time to the highlight time in stops', () => {
  const at = (balance: number) =>
    calculateAdvancedExposure(64, 4, balance).seconds;
  assert.deepEqual([0, 0.25, 0.5, 0.75, 1].map(at), [64, 32, 16, 8, 4]);
  assert.equal(calculateAdvancedExposure(1 / 3, 1 / 3, 0.5).seconds, 1 / 3);
});

test('rejects invalid endpoints and priorities in advanced mode', () => {
  for (const balance of [-0.01, 1.01, NaN, Infinity])
    assert.throws(() => calculateAdvancedExposure(64, 4, balance), RangeError);
  for (const time of [0, -1, NaN, Infinity]) {
    assert.throws(() => calculateAdvancedExposure(time, 4, 0), RangeError);
    assert.throws(() => calculateAdvancedExposure(64, time, 1), RangeError);
  }
});

test('distinguishes missing inputs, invalid ranges and reversed readings', () => {
  assert.equal(
    evaluateExposure(undefined, 16, 100, 1 / 60).status,
    'fillInputs',
  );
  assert.equal(evaluateExposure(0.001, 16, 100, 1 / 60).status, 'pinholeRange');
  assert.equal(evaluateExposure(180, 40, 100, 1 / 60).status, 'apertureRange');
  assert.equal(
    evaluateExposure(180, 16, 100, 1 / 125, { shutter: 1 / 60, priority: 0.5 })
      .status,
    'readingOrder',
  );
  assert.equal(evaluateExposure(180, 16, 100, 1 / 60).status, 'ready');
});

test('requires distinct shutter speeds for an advanced exposure', () => {
  const shutter = 1 / 60;
  const highlights = { shutter, priority: 0.5 };
  assert.equal(
    evaluateExposure(180, 16, 100, shutter, highlights).status,
    'equalReadings',
  );
  assert.equal(
    evaluateExposure(undefined, undefined, 100, shutter, highlights).status,
    'equalReadings',
  );
  assert.equal(
    evaluateExposure(180, 16, 100, shutter, { ...highlights, shutter: 1 / 125 })
      .status,
    'ready',
  );
  assert.equal(evaluateExposure(180, 16, 100, shutter).status, 'ready');
});

test('waits for both shutter speeds before evaluating an advanced exposure', () => {
  assert.equal(
    evaluateExposure(180, 16, 100, undefined, {
      shutter: 1 / 125,
      priority: 0.5,
    }).status,
    'fillInputs',
  );
  assert.equal(
    evaluateExposure(180, 16, 100, 1 / 60, {
      shutter: undefined,
      priority: 0.5,
    }).status,
    'fillInputs',
  );
});

test('converts the agreed meter reading to ISO 6 at f/180', () => {
  assert.equal(
    calculateExposure({
      pinhole: 180,
      iso: 100,
      aperture: 16,
      shutter: 1 / 125,
    }),
    16.875,
  );
});
test('equal ISO and aperture preserve shutter time', () => {
  assert.equal(
    calculateExposure({ pinhole: 180, iso: 6, aperture: 180, shutter: 2 }),
    2,
  );
});
test('rejects missing, negative and nonfinite readings', () => {
  for (const iso of [0, -1, NaN, Infinity])
    assert.throws(
      () => calculateExposure({ pinhole: 180, iso, aperture: 16, shutter: 1 }),
      RangeError,
    );
});
test('formats rounded exposure times and reports when rounding was needed', () => {
  assert.equal(formatExposure(0.125), '1/8 sec');
  assert.equal(formatExposure(0.03), '1/33 sec');
  assert.equal(formatExposure(1), '1 sec');
  assert.equal(formatExposure(59.9), '1 min');
  assert.equal(formatExposure(3600), '1 hr');
  assert.equal(formatExposure(3661), '1 hr 1 min 1 sec');
  assert.deepEqual(roundExposureSeconds(425.843, 'es'), {
    value: '426',
    rounded: 426,
    approximate: true,
  });
  assert.deepEqual(roundExposureSeconds(0.08, 'eu'), {
    value: '8E−2',
    rounded: 0.08,
    approximate: false,
  });
});

test('formats rounded exposures with translated duration units', () => {
  const units = { second: 's', minute: 'min', hour: 'h', locale: 'es' };
  assert.equal(formatExposure(0.125, units), '1/8 s');
  assert.equal(formatExposure(3661, units), '1 h 1 min 1 s');
  assert.equal(formatExposure(0.125, { ...units, locale: 'eu' }), '1/8 s');
});

test('meter aperture limits are shared independently of the exposure equation', () => {
  for (const aperture of [1, 16, 32])
    assert.equal(isMeterApertureValid(aperture), true);
  for (const aperture of [0, 0.99, 32.01, Infinity, NaN])
    assert.equal(isMeterApertureValid(aperture), false);
});

test('rejects overflowing and underflowing exposure results', () => {
  for (const pinhole of [Number.MAX_VALUE, Number.MIN_VALUE]) {
    assert.throws(
      () => calculateExposure({ pinhole, aperture: 16, iso: 100, shutter: 1 }),
      RangeError,
    );
  }
});
