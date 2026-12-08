import { requireElement } from './dom';
import { METER_APERTURE_MIN, METER_APERTURE_MAX } from '../domain/exposure';
import { bindNumericInput } from './numeric-input';

type MeterKey = 'iso' | 'aperture' | 'shutter';
const fields: {
  key: MeterKey;
  label: string;
  values: number[];
  initial: number;
}[] = [
  {
    key: 'iso',
    label: 'ISO',
    values: [25, 50, 100, 200, 400, 800, 1600, 3200],
    initial: 100,
  },
  { key: 'aperture', label: 'Aperture f', values: [], initial: 16 },
  {
    key: 'shutter',
    label: 'Shutter speed',
    values: [
      1,
      1 / 2,
      1 / 4,
      1 / 8,
      1 / 15,
      1 / 30,
      1 / 60,
      1 / 125,
      1 / 250,
      1 / 500,
      1 / 1000,
      1 / 2000,
      1 / 4000,
    ],
    initial: 1 / 60,
  },
];

function renderFields(containerId: string, prefix = '', shared = false): void {
  const container = requireElement<HTMLDivElement>(`#${containerId}`);
  for (const field of fields) {
    const id = prefix + field.key;
    const label = (value: number) =>
      field.key === 'aperture'
        ? `f/${value}`
        : field.key === 'shutter'
          ? `${value < 1 ? `1/${Math.round(1 / value)}` : value}`
          : String(value);
    const placeholder =
      field.key === 'shutter'
        ? `<option value="" ${shared ? 'selected' : ''} disabled hidden>—</option>`
        : '';
    const control =
      shared && field.key !== 'shutter'
        ? `<div class="aperture-input"><button type="button" class="input shared-meter-setting" id="${id}" aria-haspopup="dialog" aria-controls="shared-meter-dialog" aria-labelledby="highlight-label ${id}-label ${id}-value"><span id="${id}-value"></span></button></div>`
        : field.key === 'aperture'
          ? `<div class="aperture-input"><input class="input" id="${id}" name="${id}" type="number" inputmode="decimal" min="${METER_APERTURE_MIN}" max="${METER_APERTURE_MAX}" step="any" placeholder="${field.initial}" required /></div>`
          : `<div class="select is-fullwidth is-medium"><select id="${id}" name="${id}">${placeholder}${field.values.map((value) => `<option value="${value}" ${!shared && value === field.initial ? 'selected' : ''}>${label(value)}</option>`).join('')}</select></div>`;
    container.insertAdjacentHTML(
      'beforeend',
      `<div class="field"><label class="label" id="${id}-label" for="${id}">${field.key === 'shutter' ? '<span class="shutter-label-full" data-i18n="shutter">Shutter speed</span><span class="shutter-label-short" data-i18n="shutterShort">s. speed</span>' : `<span data-i18n="${field.key}">${field.label}</span>`}</label>${control}</div>`,
    );
  }
}

export function renderMeterFields() {
  renderFields('meter-fields');
  const aperture = requireElement<HTMLInputElement>('#aperture');
  bindNumericInput(aperture);
  return {
    aperture,
    iso: requireElement<HTMLSelectElement>('#iso'),
    shutter: requireElement<HTMLSelectElement>('#shutter'),
  };
}

export function renderHighlightFields() {
  renderFields('highlight-fields', 'highlights-', true);
  return {
    iso: requireElement('#highlights-iso-value'),
    aperture: requireElement('#highlights-aperture-value'),
    shutter: requireElement<HTMLSelectElement>('#highlights-shutter'),
  };
}
