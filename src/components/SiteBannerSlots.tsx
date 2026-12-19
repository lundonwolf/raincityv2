import type { CodeSnippetRecord } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import { isLightThemePaletteId, type ThemePaletteId } from '../utils/themePalettes';
import { CodeSnippetMount } from './CodeSnippetMount';

interface SiteBannerSlotsProps {
  placement: 'top_banner' | 'bottom_banner';
  snippets: CodeSnippetRecord[];
  currentRoute: AppRoute;
  colorPalette?: ThemePaletteId;
}

/**
 * Renders top or bottom banner snippets (e.g. Google AdSense horizontal units)
 * on public routes while staying completely collapsed when none are enabled
 * and automatically hidden inside /admin.
 */
export function SiteBannerSlots({
  placement,
  snippets,
  currentRoute,
  colorPalette,
}: SiteBannerSlotsProps) {
  if (currentRoute === '/admin') {
    return null;
  }

  const activeSnippets = getEnabledSnippetsForPlacement(snippets, placement);
  if (activeSnippets.length === 0) {
    return null;
  }

  const isTop = placement === 'top_banner';
  const snippetSurface = isLightThemePaletteId(colorPalette) ? 'light' : 'dark';

  return (
    <aside
      aria-label={isTop ? 'Top sponsor banner' : 'Bottom sponsor banner'}
      data-testid={`site-banner-${placement}`}
      className={
        isTop
          ? 'w-full bg-canvas border-b border-line'
          : 'w-full bg-canvas border-t border-line'
      }
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-3 space-y-2">
        {activeSnippets.map((snippet) => (
          <CodeSnippetMount
            key={snippet.id}
            snippet={snippet}
            surface={snippetSurface}
            variant="banner"
          />
        ))}
      </div>
    </aside>
  );
}
