import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateAdvancedExposure } from '../domain/exposure.ts';
import { buildAdvancedExample } from './model.ts';

test('advanced example shows the weighted formula, evaluated powers and result', () => {
  const example = buildAdvancedExample(
    'es',
    calculateAdvancedExposure(64, 4, 0.75),
  );
  assert.equal(
    example.label,
    't ≈ (64)^(0,25) × (4)^(0,75)\nt ≈ 2,82843 × 2,82843\nt ≈ 8 s',
  );
  assert.equal((example.mathml.match(/<mtr>/g) ?? []).length, 3);
  assert.match(example.mathml, /<mn>0,25<\/mn>.*<mn>0,75<\/mn>/);
  assert.match(example.mathml, /<mn>2,82843<\/mn><mo>×<\/mo><mn>2,82843<\/mn>/);
  assert.match(example.tex, /\^\{0\{,\}25\}.*\^\{0\{,\}75\}/);
  assert.match(example.tex, /2\{,\}82843 \\times 2\{,\}82843/);
  assert.match(example.tex, /\\boldsymbol\{t \\approx 8/);
});

test('compact example marks rounded reference times and keeps formula decimals', () => {
  const exposure = calculateAdvancedExposure(6.25, 2.25, 0.5);
  const example = buildAdvancedExample('es', exposure, true);
  const full = buildAdvancedExample('es', exposure);
  assert.equal(example.shadows, '~6');
  assert.equal(example.highlights, '~2');
  assert.equal(
    example.label,
    't ≈ (6,25)^(0,5) × (2,25)^(0,5)\nt ≈ 2,5 × 1,5\nt ≈ 4 s',
  );
  assert.equal(example.tex, full.tex);
  assert.equal(example.mathml, full.mathml);
  assert.match(example.tex, /\\boldsymbol\{t \\approx 4\\,\\mathrm\{s\}\}/);
  assert.match(example.mathml, /<mn mathvariant="bold">4<\/mn>/);
});

test('compact example shows subsecond readings without rounding to zero', () => {
  const example = buildAdvancedExample(
    'en',
    calculateAdvancedExposure(0.16, 0.04, 0.5),
    true,
  );
  assert.equal(example.shadows, '~2E-1');
  assert.equal(example.highlights, '4E-2');
  assert.match(example.label, /t ≈ 0\.4 × 0\.2\nt ≈ 8E-2 s$/);
});
