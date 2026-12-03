import type { CodeSnippetRecord } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import { CodeSnippetMount } from './CodeSnippetMount';

interface SiteBannerSlotsProps {
  placement: 'top_banner' | 'bottom_banner';
  snippets: CodeSnippetRecord[];
  currentRoute: AppRoute;
}

/**
 * Renders top or bottom banner snippets (e.g. Google AdSense horizontal units)
 * on public routes while staying completely collapsed when none are enabled
 * and automatically hidden inside /admin.
 */
export function SiteBannerSlots({ placement, snippets, currentRoute }: SiteBannerSlotsProps) {
  if (currentRoute === '/admin') {
    return null;
  }

  const activeSnippets = getEnabledSnippetsForPlacement(snippets, placement);
  if (activeSnippets.length === 0) {
    return null;
  }

  const isTop = placement === 'top_banner';

  return (
    <aside
      aria-label={isTop ? 'Top sponsor banner' : 'Bottom sponsor banner'}
      data-testid={`site-banner-${placement}`}
      className={
        isTop
          ? 'w-full bg-canvas border-b border-[#E2EEFF]/10'
          : 'w-full bg-canvas border-t border-[#E2EEFF]/10'
      }
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-3 space-y-2">
        {activeSnippets.map((snippet) => (
          <CodeSnippetMount
            key={snippet.id}
            snippet={snippet}
            surface="dark"
            variant="banner"
          />
        ))}
      </div>
    </aside>
  );
}
