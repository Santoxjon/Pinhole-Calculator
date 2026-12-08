import { renderHighlightFields, renderMeterFields } from './meter-fields';
import { bindNumericInput } from './numeric-input';
import { requireElement } from './dom';
import { bindDialogBackdrop, closeDialog } from './dialog';
import {
  evaluateExposure,
  formatExposure,
  roundExposureSeconds,
  PAPER_ISO,
  PINHOLE_MIN,
  type ExposureEvaluation,
} from '../domain/exposure';
import { translations, type Language } from '../i18n';
import { readStorage, writeStorage } from '../platform/storage';

export function createCalculator(
  getLanguage: () => Language,
  onExposureChange: (advanced?: ExposureEvaluation) => void,
) {
  const meter = renderMeterFields();
  const highlights = renderHighlightFields();

  const form = requireElement<HTMLFormElement>('#calculator');
  const pinhole = requireElement<HTMLInputElement>('#pinhole');
  pinhole.min = String(PINHOLE_MIN);
  const cameraError = requireElement<HTMLParagraphElement>(
    '#camera-input-error',
  );
  const meterError = requireElement<HTMLParagraphElement>('#meter-input-error');
  const advanced = requireElement<HTMLInputElement>('#advanced');
  const balance = requireElement<HTMLInputElement>('#exposure-balance');
  const balanceReveal = requireElement<HTMLDivElement>('#balance-reveal');
  const output = requireElement<HTMLOutputElement>('#exposure');
  const formulaHelp = requireElement<HTMLButtonElement>('#formula-help');
  const detail = requireElement<HTMLParagraphElement>('#result-detail');
  const warning = requireElement<HTMLParagraphElement>('#result-warning');
  const shadowCaption = requireElement<HTMLDivElement>('#shadow-caption');
  const meterFields = requireElement('#meter-fields');
  const advancedFields = requireElement<HTMLDivElement>('#advanced-fields');

  const settingsStorageKey = 'pinhole-settings';
  const baseInputs = [pinhole, ...Object.values(meter)];
  const savedInputs = [...baseInputs, highlights.shutter];
  const defaultShutter = meter.shutter.value;
  let selectedShutter = '';

  function saveInputs(): void {
    const values = Object.fromEntries(
      savedInputs.map((input) => [input.id, input.value]),
    );
    writeStorage(
      settingsStorageKey,
      JSON.stringify({
        ...values,
        shutter: selectedShutter,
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
        } else {
          input.value = value;
        }
      }
      if (
        typeof values.shutter === 'string' &&
        meter.shutter.value === values.shutter
      ) {
        selectedShutter = meter.shutter.value;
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

  function showFieldError(
    field: HTMLInputElement | HTMLSelectElement,
    message: HTMLParagraphElement,
    invalid: boolean,
  ): void {
    field.setAttribute('aria-invalid', String(invalid));
    if (invalid) field.setAttribute('aria-describedby', message.id);
    else field.removeAttribute('aria-describedby');
  }

  function update(): void {
    const isAdvanced = advanced.checked;
    const language = getLanguage();
    const t = translations[language];
    const priority = balance.valueAsNumber / 100;
    meter.shutter.value = selectedShutter || (isAdvanced ? '' : defaultShutter);
    const shadowSpeed = meter.shutter.value;
    const highlightSpeed = highlights.shutter.value;
    const shadowShutter = shadowSpeed ? Number(shadowSpeed) : undefined;
    const highlightShutter = highlightSpeed
      ? Number(highlightSpeed)
      : undefined;
    const hasSpeeds =
      shadowShutter !== undefined && highlightShutter !== undefined;
    shadowCaption.inert = !isAdvanced;
    advancedFields.inert = !isAdvanced;
    balanceReveal.inert = !isAdvanced || !hasSpeeds;
    balance.disabled =
      !isAdvanced || !hasSpeeds || highlightShutter >= shadowShutter;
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
      shadowShutter,
      isAdvanced
        ? {
            shutter: highlightShutter,
            priority,
          }
        : undefined,
    );
    const invalidCamera = evaluation.status === 'pinholeRange';
    const invalidAperture = evaluation.status === 'apertureRange';
    const invalidOrder = evaluation.status === 'readingOrder';
    cameraError.hidden = !invalidCamera;
    cameraError.textContent = invalidCamera ? t.pinholeRange : '';
    meterError.hidden = !invalidAperture && !invalidOrder;
    meterError.textContent = invalidAperture
      ? t.apertureRange
      : invalidOrder
        ? t.readingOrder
        : '';
    showFieldError(pinhole, cameraError, invalidCamera);
    showFieldError(meter.aperture, meterError, invalidAperture);
    showFieldError(meter.shutter, meterError, invalidOrder);
    showFieldError(highlights.shutter, meterError, invalidOrder);

    detail.textContent = '';
    const warningText =
      evaluation.status === 'ready' && evaluation.seconds < 3
        ? t.shortExposureWarning
        : '';
    if (warning.textContent !== warningText) warning.textContent = warningText;
    formulaHelp.hidden =
      evaluation.status !== 'ready' && evaluation.status !== 'fillInputs';
    onExposureChange(isAdvanced ? evaluation : undefined);
    output.classList.toggle('is-empty', evaluation.status !== 'ready');
    if (evaluation.status !== 'ready') {
      output.textContent = t[evaluation.status];
      return;
    }

    const { seconds } = evaluation;
    output.textContent = formatExposure(seconds, {
      second: t.secondUnit,
      minute: t.minuteUnit,
      hour: t.hourUnit,
      locale: language,
    });
    const cameraSettings = `ISO ${PAPER_ISO} · f/${pinhole.valueAsNumber}`;
    if (seconds < 1) {
      detail.textContent = cameraSettings;
    } else {
      const rounded = roundExposureSeconds(seconds, language);
      const prefix = rounded.approximate ? '~' : '';
      detail.textContent = `${prefix}${rounded.value} ${t.seconds} · ${cameraSettings}`;
    }
  }

  function handleInput(event: Event): void {
    if (event.target === meter.shutter) selectedShutter = meter.shutter.value;
    if (event.target === advanced && advanced.checked)
      highlights.shutter.value = '';
    if (
      advanced.checked &&
      (event.target === meter.shutter || event.target === highlights.shutter)
    )
      balance.value = balance.defaultValue;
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
  balance.addEventListener('change', saveInputs);
  form.addEventListener('submit', (event) => event.preventDefault());
  restoreInputs();
  return { update };
}
