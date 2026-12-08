export const PAPER_ISO = 6;
export const PINHOLE_MIN = 0.01;

export const METER_APERTURE_MIN = 1;
export const METER_APERTURE_MAX = 32;

export function isMeterApertureValid(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= METER_APERTURE_MIN &&
    value <= METER_APERTURE_MAX
  );
}

export interface ExposureSettings {
  pinhole: number;
  iso: number;
  aperture: number;
  shutter: number;
}

export interface AdvancedExposure {
  shadows: number;
  highlights: number;
  balance: number;
  seconds: number;
}

export function calculateAdvancedExposure(
  shadows: number,
  highlights: number,
  balance: number,
): AdvancedExposure {
  if (
    !Number.isFinite(shadows) ||
    shadows <= 0 ||
    !Number.isFinite(highlights) ||
    highlights <= 0 ||
    !Number.isFinite(balance) ||
    balance < 0 ||
    balance > 1
  ) {
    throw new RangeError(
      'Exposure times must be positive and priority must be between 0 and 1.',
    );
  }
  // Blend in stops so the midpoint is equally far from both readings in EV.
  const seconds =
    balance === 0 || shadows === highlights
      ? shadows
      : balance === 1
        ? highlights
        : 2 **
          (Math.log2(shadows) * (1 - balance) +
            Math.log2(highlights) * balance);
  return {
    shadows,
    highlights,
    balance,
    seconds: Math.max(
      Math.min(shadows, highlights),
      Math.min(seconds, Math.max(shadows, highlights)),
    ),
  };
}

export type ExposureEvaluation =
  | { status: 'ready'; seconds: number; advanced?: AdvancedExposure }
  | {
      status:
        | 'fillInputs'
        | 'pinholeRange'
        | 'apertureRange'
        | 'equalReadings'
        | 'readingOrder'
        | 'range';
    };

export function evaluateExposure(
  pinhole: number | undefined,
  aperture: number | undefined,
  iso: number,
  shutter: number | undefined,
  highlights?: { shutter: number | undefined; priority: number },
): ExposureEvaluation {
  if (
    pinhole !== undefined &&
    (!Number.isFinite(pinhole) || pinhole < PINHOLE_MIN)
  )
    return { status: 'pinholeRange' };
  if (aperture !== undefined && !isMeterApertureValid(aperture))
    return { status: 'apertureRange' };
  const highlightShutter = highlights?.shutter;
  if (shutter === undefined || (highlights && highlightShutter === undefined))
    return { status: 'fillInputs' };
  if (highlightShutter === shutter) return { status: 'equalReadings' };
  if (pinhole === undefined || aperture === undefined)
    return { status: 'fillInputs' };
  if (highlightShutter !== undefined && highlightShutter > shutter)
    return { status: 'readingOrder' };

  try {
    const settings = { pinhole, aperture, iso, shutter };
    const seconds = calculateExposure(settings);
    if (!highlights || highlightShutter === undefined)
      return { status: 'ready', seconds };
    const highlightSeconds = calculateExposure({
      ...settings,
      shutter: highlightShutter,
    });
    const advanced = calculateAdvancedExposure(
      seconds,
      highlightSeconds,
      highlights.priority,
    );
    return { status: 'ready', seconds: advanced.seconds, advanced };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { status: 'range' };
  }
}

export function calculateExposure(settings: ExposureSettings): number {
  if (
    Object.values(settings).some(
      (value) => !Number.isFinite(value) || value <= 0,
    )
  ) {
    throw new RangeError('Enter a positive number for every setting.');
  }
  const seconds =
    settings.shutter *
    (settings.pinhole / settings.aperture) ** 2 *
    (settings.iso / PAPER_ISO);
  if (!Number.isFinite(seconds) || seconds <= 0)
    throw new RangeError('These settings exceed the calculation range.');
  return seconds;
}

export function roundExposureSeconds(seconds: number, locale: string) {
  const subsecond = seconds < 1;
  const value = new Intl.NumberFormat(locale, {
    notation: subsecond ? 'scientific' : 'standard',
    maximumFractionDigits: 0,
    useGrouping: false,
  }).format(seconds);
  const rounded = subsecond
    ? Number(seconds.toExponential(0))
    : Math.round(seconds);
  return { value, rounded, approximate: rounded !== seconds };
}

export function formatExposure(
  seconds: number,
  units = { second: 'sec', minute: 'min', hour: 'hr', locale: 'en' },
): string {
  if (seconds < 1) return `1/${Math.round(1 / seconds)} ${units.second}`;
  const { value, rounded } = roundExposureSeconds(seconds, units.locale);
  if (rounded < 60) return `${value} ${units.second}`;
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  return [
    hours && `${hours} ${units.hour}`,
    minutes && `${minutes} ${units.minute}`,
    rounded % 60 && `${rounded % 60} ${units.second}`,
  ]
    .filter(Boolean)
    .join(' ');
}
