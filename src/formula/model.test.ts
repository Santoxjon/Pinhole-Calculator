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
