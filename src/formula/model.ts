import {
  PAPER_ISO,
  roundExposureSeconds,
  type AdvancedExposure,
} from '../domain/exposure.ts';
import type { Language } from '../i18n/types.ts';

export interface FormulaContent {
  label: string;
  tex: string;
  mathml: string;
}

export const GENERAL_MATHML = `<mi>t</mi><mo>=</mo><msub><mi>t</mi><mi>m</mi></msub><mo>×</mo><msup><mrow><mo>(</mo><mfrac><msub><mi>f</mi><mi>e</mi></msub><msub><mi>f</mi><mi>m</mi></msub></mfrac><mo>)</mo></mrow><mn>2</mn></msup><mo>×</mo><mfrac><msub><mi mathvariant="normal">ISO</mi><mi>m</mi></msub><mn>${PAPER_ISO}</mn></mfrac>`;
export const GENERAL_TEX = String.raw`t = t_m \times \left(\frac{f_e}{f_m}\right)^2 \times \frac{\mathrm{ISO}_m}{${PAPER_ISO}}`;

function formatNumber(language: Language): (value: number) => string {
  return new Intl.NumberFormat(language, {
    maximumSignificantDigits: 6,
    useGrouping: false,
  }).format;
}

export function buildAdvancedExample(
  language: Language,
  exposure: AdvancedExposure,
  compact = false,
) {
  const number = formatNumber(language);
  const referenceTime = (value: number) => {
    if (!compact) return number(value);
    const rounded = roundExposureSeconds(value, language);
    return rounded.approximate ? `~${rounded.value}` : rounded.value;
  };
  const shadows = number(exposure.shadows);
  const highlights = number(exposure.highlights);
  const shadowPriority = 1 - exposure.balance;
  const shadowWeight = number(shadowPriority);
  const highlightWeight = number(exposure.balance);
  const shadowPower = number(exposure.shadows ** shadowPriority);
  const highlightPower = number(exposure.highlights ** exposure.balance);
  const seconds = roundExposureSeconds(exposure.seconds, language).value;
  const texNumber = (value: string) =>
    value.replace(',', '{,}').replace('E', '\\mathrm{E}');
  const label = [
    `t ≈ (${shadows})^(${shadowWeight}) × (${highlights})^(${highlightWeight})`,
    `t ≈ ${shadowPower} × ${highlightPower}`,
    `t ≈ ${seconds} s`,
  ].join('\n');
  const tex = String.raw`\begin{gathered}
    t \approx (${texNumber(shadows)})^{${texNumber(shadowWeight)}} \times (${texNumber(highlights)})^{${texNumber(highlightWeight)}} \\[.6em]
    t \approx ${texNumber(shadowPower)} \times ${texNumber(highlightPower)} \\[.6em]
    \boldsymbol{t \approx ${texNumber(seconds)}\,\mathrm{s}}
  \end{gathered}`;
  const power = (base: string, exponent: string) =>
    `<msup><mrow><mo>(</mo><mn>${base}</mn><mo>)</mo></mrow><mn>${exponent}</mn></msup>`;
  const mathml = `<mtable columnalign="center" rowspacing="0.6em">
    <mtr><mtd><mi>t</mi><mo>≈</mo>${power(shadows, shadowWeight)}<mo>×</mo>${power(highlights, highlightWeight)}</mtd></mtr>
    <mtr><mtd><mi>t</mi><mo>≈</mo><mn>${shadowPower}</mn><mo>×</mo><mn>${highlightPower}</mn></mtd></mtr>
    <mtr><mtd><mi mathvariant="bold-italic">t</mi><mo mathvariant="bold">≈</mo><mn mathvariant="bold">${seconds}</mn><mspace width="0.17em"/><mi mathvariant="bold">s</mi></mtd></mtr>
  </mtable>`;
  return {
    shadows: referenceTime(exposure.shadows),
    highlights: referenceTime(exposure.highlights),
    label,
    tex,
    mathml,
  };
}
