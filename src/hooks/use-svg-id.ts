import { useId } from 'react';

/**
 * A document-unique id for an SVG gradient or clip path. React's ids contain characters such as
 * `:` that break `url(#…)` references, so only letters, digits, `_` and `-` are kept.
 */
export function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
