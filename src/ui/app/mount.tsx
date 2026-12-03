import { render } from 'preact';
import type { SectOverlayProps } from './types.ts';

export interface PreactUiController {
  update: (props: SectOverlayProps) => void;
  destroy: () => void;
}

export function mountSectApp(
  container: HTMLElement,
  Component: (props: SectOverlayProps) => preact.VNode | null,
): PreactUiController {
  return {
    update(props: SectOverlayProps) {
      render(<Component {...props} />, container);
    },
    destroy() {
      render(null, container);
    },
  };
}
