export function bindNumericInput(input: HTMLInputElement): void {
  // Number inputs otherwise accept exponent notation and signs.
  input.addEventListener('keydown', (event) => {
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      ['e', 'E', '+', '-'].includes(event.key)
    )
      event.preventDefault();
  });
  input.addEventListener('beforeinput', (event) => {
    if (event.data && !/^[0-9.,]+$/.test(event.data)) event.preventDefault();
  });
  input.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text').trim() ?? '';
    if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) event.preventDefault();
  });
}
