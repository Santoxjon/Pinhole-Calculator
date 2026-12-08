import { translations, type Language } from '../i18n';
import type { ExposureEvaluation } from '../domain/exposure';
import { requireElement } from '../ui/dom';
import { bindDialogBackdrop, closeDialog } from '../ui/dialog';
import {
  buildAdvancedExample,
  GENERAL_MATHML,
  GENERAL_TEX,
  type FormulaContent,
} from './model';
import { nativeFormula } from './native';
import { loadMathJax } from './mathjax';

export function createFormulaDialog() {
  const dialog = requireElement<HTMLDialogElement>('#formula-dialog');
  const trigger = requireElement<HTMLButtonElement>('#formula-help');
  const title = requireElement<HTMLHeadingElement>('#formula-title');
  const basic = requireElement<HTMLDivElement>('#formula-basic');
  const equation = requireElement<HTMLElement>('#formula-equation');
  const example = requireElement<HTMLElement>('#formula-example');
  const incomplete = requireElement<HTMLElement>('#formula-incomplete');
  const referenceTimes = requireElement<HTMLElement>(
    '#formula-reference-times',
  );
  const shadowTime = requireElement('#formula-shadow-time');
  const highlightTime = requireElement('#formula-highlight-time');
  const advancedExplanation = requireElement<HTMLElement>('#formula-advanced');
  let lastReading:
    { language: Language; evaluation?: ExposureEvaluation } | undefined;
  let lastKey = '';
  let revision = 0;
  let pendingEnhancement: (() => void) | undefined;
  let enhanceCurrent: (() => Promise<void>) | undefined;

  const narrowFormula = window.matchMedia('(width < 420px)');
  const formulaSize = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const math = target.querySelector('math');
      if (!math || !narrowFormula.matches || contentRect.width <= 0) continue;

      math.style.removeProperty('--formula-zoom');
      const availableWidth = contentRect.width - 2;
      let zoom = 1;
      let width = Number.parseFloat(getComputedStyle(math).width);
      // Recheck because MathML can round glyph widths after scaling.
      for (
        let attempt = 0;
        availableWidth > 0 && width > availableWidth && attempt < 4;
        attempt++
      ) {
        zoom *= availableWidth / width;
        math.style.setProperty('--formula-zoom', String(zoom));
        width = Number.parseFloat(getComputedStyle(math).width) * zoom;
      }
    }
  });

  trigger.addEventListener('click', () => {
    dialog.showModal();
    title.focus();
    void enhanceCurrent?.();
  });
  requireElement('#close-formula').addEventListener('click', () => {
    void closeDialog(dialog, trigger);
  });
  bindDialogBackdrop(dialog, () => {
    void closeDialog(dialog, trigger);
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    void closeDialog(dialog, trigger);
  });
  // One listener and one pending update, even when settings change during loading.
  dialog.addEventListener('close', () => {
    pendingEnhancement?.();
    pendingEnhancement = undefined;
  });
  narrowFormula.addEventListener('change', () => {
    if (lastReading) render(lastReading.language, lastReading.evaluation);
  });

  function render(language: Language, evaluation?: ExposureEvaluation): void {
    lastReading = { language, evaluation };
    const isAdvanced = evaluation !== undefined;
    const compact = isAdvanced && narrowFormula.matches;
    const key = JSON.stringify([language, evaluation, compact]);
    if (key === lastKey) return;
    lastKey = key;
    const current = ++revision;
    pendingEnhancement = undefined;
    enhanceCurrent = undefined;
    const t = translations[language];
    title.textContent = isAdvanced ? t.formulaAdvancedTitle : t.formulaTitle;
    trigger.setAttribute('aria-label', title.textContent);
    basic.hidden = isAdvanced;
    advancedExplanation.hidden = !isAdvanced;
    const problem =
      evaluation && evaluation.status !== 'ready'
        ? evaluation.status
        : undefined;
    incomplete.hidden = problem === undefined;
    incomplete.textContent = problem ? t[problem] : '';
    const advanced =
      evaluation?.status === 'ready' ? evaluation.advanced : undefined;
    const combined = advanced
      ? buildAdvancedExample(language, advanced, compact)
      : undefined;
    referenceTimes.hidden = !combined;
    example.hidden = !combined;
    if (combined) {
      const unit = compact ? 's' : t.secondUnit;
      shadowTime.textContent = `${t.shadows} ${combined.shadows} ${unit}`;
      highlightTime.textContent = `${t.highlights} ${combined.highlights} ${unit}`;
    }
    const target = isAdvanced ? example : equation;
    const content: FormulaContent | undefined = isAdvanced
      ? combined
      : { mathml: GENERAL_MATHML, tex: GENERAL_TEX, label: t.formulaEquation };
    if (!content) return;
    target.replaceChildren(nativeFormula(content.mathml, content.label));
    formulaSize.unobserve(target);
    formulaSize.observe(target);

    let enhancing = false;
    enhanceCurrent = async () => {
      if (enhancing) return;
      enhancing = true;
      try {
        const math = await loadMathJax();
        if (current !== revision) return;
        const svg = await math.tex2svgPromise(content.tex, {
          display: true,
        });
        if (current !== revision) return;
        const enhance = () => {
          if (current !== revision) return;
          formulaSize.unobserve(target);
          replaceWithAccessibleSvg(target, svg, content.label);
        };
        // Keep typography stable while the dialog is being read.
        if (dialog.open) pendingEnhancement = enhance;
        else enhance();
      } catch {
        enhancing = false;
        /* Native MathML remains usable if the CDN is unavailable. */
      }
    };
    if (dialog.open) void enhanceCurrent();
  }

  return { render };
}

function replaceWithAccessibleSvg(
  target: HTMLElement,
  node: HTMLElement,
  label: string,
): void {
  node.setAttribute('aria-hidden', 'true');
  const description = document.createElement('span');
  description.className = 'formula-description';
  description.textContent = label;
  target.replaceChildren(description, node);
}
