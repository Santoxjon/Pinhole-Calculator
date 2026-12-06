import { renderHighlightFields, renderMeterFields } from './meter-fields';
import { bindNumericInput } from './numeric-input';
import { requireElement } from './dom';
import { bindDialogBackdrop, closeDialog } from './dialog';
import {
  evaluateExposure,
  isMeterApertureValid,
  formatExposure,
  PAPER_ISO,
  type ExposureSettings,
} from '../domain/exposure';
import { translations, type Language } from '../i18n';
import { readStorage, writeStorage } from '../platform/storage';

export function createCalculator(
  getLanguage: () => Language,
  onSettingsChange: (settings: ExposureSettings) => void,
) {
  const meter = renderMeterFields();
  const highlights = renderHighlightFields();

  const form = requireElement<HTMLFormElement>('#calculator');
  const pinhole = requireElement<HTMLInputElement>('#pinhole');
  const advanced = requireElement<HTMLInputElement>('#advanced');
  const balance = requireElement<HTMLInputElement>('#exposure-balance');
  const output = requireElement<HTMLOutputElement>('#exposure');
  const detail = requireElement<HTMLParagraphElement>('#result-detail');
  const shadowCaption = requireElement<HTMLDivElement>('#shadow-caption');
  const meterFields = requireElement('#meter-fields');
  const advancedFields = requireElement<HTMLDivElement>('#advanced-fields');

  const settingsStorageKey = 'pinhole-settings';
  const baseInputs = [pinhole, ...Object.values(meter)];
  const savedInputs = [...baseInputs, highlights.shutter];

  function saveInputs(): void {
    const values = Object.fromEntries(
      savedInputs.map((input) => [input.id, input.value]),
    );
    writeStorage(
      settingsStorageKey,
      JSON.stringify({
        ...values,
        advanced: advanced.checked,
        balance: balance.valueAsNumber,
      }),
    );
  }

  function restoreInputs(): void {
    try {
      const parsed: unknown = JSON.parse(
        readStorage(settingsStorageKey) ?? 'null',
      );
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        return;
      const values = parsed as Record<string, unknown>;
      advanced.checked = values.advanced === true;
      if (
        typeof values.balance === 'number' &&
        values.balance >= 0 &&
        values.balance <= 100
      )
        balance.valueAsNumber = values.balance;

      for (const input of savedInputs) {
        const value = values[input.id];
        if (typeof value !== 'string') continue;
        if (input instanceof HTMLSelectElement) {
          if (
            Array.from(input.options).some((option) => option.value === value)
          )
            input.value = value;
        } else if (
          value === '' ||
          (Number.isFinite(Number(value)) &&
            Number(value) > 0 &&
            (input === pinhole || isMeterApertureValid(Number(value))))
        ) {
          input.value = value;
        }
      }
    } catch {
      /* Ignore malformed or unavailable saved settings. */
    }
  }

  function readNumber(input: HTMLInputElement): number | undefined {
    return input.value === '' && !input.validity.badInput
      ? undefined
      : input.valueAsNumber;
  }

  function update(): void {
    const isAdvanced = advanced.checked;
    const language = getLanguage();
    const t = translations[language];
    const priority = balance.valueAsNumber / 100;
    shadowCaption.inert = !isAdvanced;
    advancedFields.inert = !isAdvanced;
    highlights.iso.textContent = meter.iso.value;
    highlights.aperture.textContent = meter.aperture.value || '—';
    meterFields.setAttribute(
      'aria-labelledby',
      isAdvanced ? 'shadow-label' : 'meter-title',
    );
    output.htmlFor.value = (isAdvanced ? [...savedInputs, balance] : baseInputs)
      .map((input) => input.id)
      .join(' ');
    const percent = new Intl.NumberFormat(language, { style: 'percent' });
    balance.setAttribute(
      'aria-valuetext',
      `${t.shadows} ${percent.format(1 - priority)} · ${t.highlights} ${percent.format(priority)}`,
    );

    const evaluation = evaluateExposure(
      readNumber(pinhole),
      readNumber(meter.aperture),
      Number(meter.iso.value),
      Number(meter.shutter.value),
      isAdvanced
        ? { shutter: Number(highlights.shutter.value), priority }
        : undefined,
    );
    meter.aperture.setAttribute(
      'aria-invalid',
      String(evaluation.status === 'apertureRange'),
    );

    detail.textContent = '';
    onSettingsChange({
      pinhole: Number(pinhole.value),
      aperture: Number(meter.aperture.value),
      iso: Number(meter.iso.value),
      shutter: Number(meter.shutter.value),
    });
    output.classList.toggle('is-empty', evaluation.status !== 'ready');
    if (evaluation.status !== 'ready') {
      output.textContent = t.fillInputs;
      if (evaluation.status !== 'fillInputs')
        detail.textContent = t[evaluation.status];
      return;
    }

    const { seconds } = evaluation;
    output.textContent = formatExposure(seconds, {
      second: t.secondUnit,
      minute: t.minuteUnit,
      hour: t.hourUnit,
      locale: language,
    });
    detail.textContent = `${new Intl.NumberFormat(language, { maximumSignificantDigits: 6 }).format(seconds)} ${t.seconds} · ISO ${PAPER_ISO} · f/${pinhole.valueAsNumber}`;
  }

  function handleInput(event: Event): void {
    update();
    if (event.target !== balance) saveInputs();
  }

  bindNumericInput(pinhole);

  const sharedDialog = requireElement<HTMLDialogElement>(
    '#shared-meter-dialog',
  );
  const closeShared = requireElement<HTMLButtonElement>('#close-shared-meter');
  const sharedTriggers = [
    requireElement<HTMLButtonElement>('#highlights-iso'),
    requireElement<HTMLButtonElement>('#highlights-aperture'),
  ];
  let sharedTrigger = sharedTriggers[0];
  for (const trigger of sharedTriggers) {
    trigger.addEventListener('click', () => {
      sharedTrigger = trigger;
      sharedDialog.showModal();
    });
  }
  function dismissSharedDialog(): void {
    void closeDialog(sharedDialog, sharedTrigger);
  }
  closeShared.addEventListener('click', dismissSharedDialog);
  bindDialogBackdrop(sharedDialog, dismissSharedDialog);
  sharedDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    dismissSharedDialog();
  });

  form.addEventListener('input', handleInput);
  form.addEventListener('change', (event) => {
    if (event.target === balance) saveInputs();
    else handleInput(event);
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  restoreInputs();
  return { update };
}
