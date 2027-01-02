import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  Search,
  Share2,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import type { SiteSettings } from '../data/scooterData';
import { auth, BOOTSTRAPPED_ADMIN_EMAILS } from '../lib/firebase';
import {
  fetchPageViews,
  isCurrentUserExcludedFromPageViews,
  recordPageView,
} from '../services/firestoreService';
import type { AppRoute } from '../types/routes';
import { resolveBlogCoverImage } from '../utils/blogCoverAssets';
import {
  ALL_BLOG_CATEGORIES,
  BLOG_CATEGORY_META,
  filterBlogPosts,
  formatBlogDate,
  type BlogCategory,
  type BlogPostRecord,
} from '../utils/blogUtils';
import type { ErrorCodeRecord } from '../utils/errorCodeDb';
import {
  CODE_PAGE_TARGETS,
  applyOptimisticPageView,
  buildPageViewKey,
  claimSessionPageView,
  claimUniqueVisitorPageView,
  formatViewCountLabel,
  formatVisitorCountLabel,
  isExcludedAdminVisitor,
  mergePageViewMaps,
  type PageViewRecord,
} from '../utils/pageViews';
import { STARTER_P_SETTINGS, type PSettingRecord } from '../utils/pSettingsDb';
import { DISASSEMBLY_GUIDES_CATALOG } from '../utils/disassemblyGuides';
import { isPdfOrDriveManualUrl, parseSafePdfEmbed } from '../utils/serverPdfCatalog';
import { BlogArticleBody } from './BlogArticleBody';
import { BlogPdfEmbed } from './BlogPdfEmbed';
import { DisassemblyGuideDatabase } from './DisassemblyGuideDatabase';
import { ErrorCodeDatabase } from './ErrorCodeDatabase';
import { PSettingsDatabase } from './PSettingsDatabase';

interface BlogSectionProps {
  posts: BlogPostRecord[];
  errorCodes: ErrorCodeRecord[];
  pSettings?: PSettingRecord[];
  activeSlug: string | null;
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

function CoverPhoto({
  post,
  className,
}: {
  post: BlogPostRecord;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { src, alt } = resolveBlogCoverImage(post.coverImageUrl, post.coverImageAlt, post.title);

  if (imgFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 surface-well p-6 text-center ${className ?? ''}`}
      >
        <Wrench className="w-6 h-6 text-accent-soft" aria-hidden="true" />
        <span className="font-mono text-xs text-ink-muted">
          {BLOG_CATEGORY_META[post.category].label}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`object-cover ${className ?? ''}`}
    />
  );
}

export function BlogSection({
  posts,
  errorCodes,
  pSettings,
  activeSlug,
  settings,
  onNavigate,
}: BlogSectionProps) {
  const isErrorCodeRoute = activeSlug === 'error-codes';
  const isPSettingsRoute = activeSlug === 'p-settings';
  const isDisassemblyRoute = activeSlug === 'disassembly-guides';
  const isDatabaseRoute = isErrorCodeRoute || isPSettingsRoute || isDisassemblyRoute;
  const [activeMode, setActiveMode] = useState<'articles' | 'codes' | 'p-settings' | 'disassembly'>(() =>
    isErrorCodeRoute
      ? 'codes'
      : isPSettingsRoute
        ? 'p-settings'
        : isDisassemblyRoute
          ? 'disassembly'
          : 'articles',
  );
  const [initialCodeLookup, setInitialCodeLookup] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedSlug, setCopiedSlug] = useState('');
  const [pageViewsByKey, setPageViewsByKey] = useState<Record<string, PageViewRecord>>({});
  const [showAttachedManualPdf, setShowAttachedManualPdf] = useState(false);

  const [viewerTrackingState, setViewerTrackingState] = useState<'loading' | 'visitor' | 'admin'>(
    'loading',
  );

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        if (active) setViewerTrackingState('visitor');
        return;
      }
      if (isExcludedAdminVisitor(firebaseUser, BOOTSTRAPPED_ADMIN_EMAILS)) {
        if (active) setViewerTrackingState('admin');
        return;
      }
      setViewerTrackingState('loading');
      void isCurrentUserExcludedFromPageViews().then((excluded) => {
        if (active) {
          setViewerTrackingState(excluded ? 'admin' : 'visitor');
        }
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchPageViews().then((records) => {
      if (!cancelled) {
        setPageViewsByKey((prev) => mergePageViewMaps(prev, records));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (activeSlug === 'error-codes') {
      setActiveMode('codes');
    } else if (activeSlug === 'p-settings') {
      setActiveMode('p-settings');
    } else if (activeSlug === 'disassembly-guides') {
      setActiveMode('disassembly');
    } else if (!activeSlug) {
      setActiveMode('articles');
    }
  }, [activeSlug]);

  const publishedPosts = useMemo(
    () => filterBlogPosts(posts, { status: 'published' }),
    [posts],
  );

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );

  const publishedPSettings = useMemo(() => {
    const source = pSettings && pSettings.length > 0 ? pSettings : STARTER_P_SETTINGS;
    return source.filter((p) => p.status === 'published');
  }, [pSettings]);

  const activePost = useMemo(() => {
    if (!activeSlug || isDatabaseRoute) return null;
    return publishedPosts.find((p) => p.slug === activeSlug || p.id === activeSlug) ?? null;
  }, [publishedPosts, activeSlug, isDatabaseRoute]);

  useEffect(() => {
    setShowAttachedManualPdf(Boolean(activePost && activePost.category === 'manual'));
  }, [activePost?.slug, activePost?.category]);

  useEffect(() => {
    if (viewerTrackingState !== 'visitor') return;

    let target:
      | { kind: 'blog_post' | 'code_page' | 'blog_index'; targetKey: string; label: string }
      | null = null;

    if (activePost) {
      target = {
        kind: 'blog_post',
        targetKey: activePost.slug,
        label: activePost.title,
      };
    } else if (!activeSlug || isDatabaseRoute) {
      if (activeMode === 'codes') {
        target = {
          kind: CODE_PAGE_TARGETS.errorCodes.kind,
          targetKey: CODE_PAGE_TARGETS.errorCodes.targetKey,
          label: CODE_PAGE_TARGETS.errorCodes.label,
        };
      } else if (activeMode === 'p-settings') {
        target = {
          kind: CODE_PAGE_TARGETS.pSettings.kind,
          targetKey: CODE_PAGE_TARGETS.pSettings.targetKey,
          label: CODE_PAGE_TARGETS.pSettings.label,
        };
      } else if (activeMode === 'disassembly') {
        target = {
          kind: CODE_PAGE_TARGETS.disassemblyGuides.kind,
          targetKey: CODE_PAGE_TARGETS.disassemblyGuides.targetKey,
          label: CODE_PAGE_TARGETS.disassemblyGuides.label,
        };
      } else {
        target = {
          kind: CODE_PAGE_TARGETS.blogIndex.kind,
          targetKey: CODE_PAGE_TARGETS.blogIndex.targetKey,
          label: CODE_PAGE_TARGETS.blogIndex.label,
        };
      }
    }

    if (!target) return;
    const pageKey = buildPageViewKey(target.kind, target.targetKey);
    if (!claimSessionPageView(pageKey)) return;

    const isUniqueVisitor = claimUniqueVisitorPageView(pageKey);
    setPageViewsByKey((prev) =>
      applyOptimisticPageView(prev, {
        pageKey,
        kind: target.kind,
        targetKey: target.targetKey,
        label: target.label,
        incrementUnique: isUniqueVisitor,
      }),
    );

    void recordPageView({
      kind: target.kind,
      targetKey: target.targetKey,
      label: target.label,
      isUniqueVisitor,
    });
  }, [viewerTrackingState, activePost, activeSlug, isDatabaseRoute, activeMode]);

  const categoryCounts = useMemo(() => {
    const counts: Record<BlogCategory | 'all', number> = {
      all: publishedPosts.length,
      'repair-job': 0,
      'error-codes': 0,
      manual: 0,
      guide: 0,
    };
    for (const post of publishedPosts) {
      counts[post.category] += 1;
    }
    return counts;
  }, [publishedPosts]);

  const filteredPosts = useMemo(
    () =>
      filterBlogPosts(publishedPosts, {
        category: selectedCategory,
        query: searchQuery,
        status: 'published',
      }),
    [publishedPosts, selectedCategory, searchQuery],
  );

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return publishedPosts
      .filter((p) => p.id !== activePost.id)
      .sort((a, b) => {
        const aSameCat = a.category === activePost.category ? 0 : 1;
        const bSameCat = b.category === activePost.category ? 0 : 1;
        if (aSameCat !== bSameCat) return aSameCat - bSameCat;
        return b.publishedAt.localeCompare(a.publishedAt);
      })
      .slice(0, 3);
  }, [publishedPosts, activePost]);

  const handleLinkNav = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const handleCopyPostUrl = async (slug: string) => {
    const url = `${window.location.origin}/blog/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug(''), 2500);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  // Single post reader view (/blog/:slug, excluding /blog/error-codes and /blog/p-settings)
  if (activeSlug && !isDatabaseRoute) {
    if (!activePost) {
      return (
        <section aria-labelledby="blog-missing-heading" className="py-16 sm:py-24">
          <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-6">
            <a
              href="/blog"
              onClick={(e) => handleLinkNav(e, '/blog')}
              className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Blog & Manuals
            </a>
            <div className="os-glass rounded-2xl p-8 space-y-4">
              <p className="font-mono text-xs text-accent-soft">POST NOT FOUND</p>
              <h1
                id="blog-missing-heading"
                className="text-2xl sm:text-3xl font-semibold text-ink text-balance"
              >
                This workshop post is no longer published or has moved.
              </h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Browse all active repair logs, error code references, and scooter service manuals on
                the main blog page.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="/blog"
                  onClick={(e) => handleLinkNav(e, '/blog')}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  Browse All Posts
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      );
    }

    const categoryMeta = BLOG_CATEGORY_META[activePost.category];
    const hasSpecsBar =
      activePost.scooterModels.length > 0 ||
      activePost.errorCodes.length > 0 ||
      activePost.manualUrl.length > 0;

    return (
      <article aria-labelledby="blog-article-heading" className="py-12 sm:py-16">
        <div className="max-w-[920px] mx-auto px-5 sm:px-8 space-y-8">
          {/* Top Bar: Back Link & Copy Link */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <a
              href="/blog"
              onClick={(e) => handleLinkNav(e, '/blog')}
              className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              All Workshop Posts
            </a>

            <button
              type="button"
              onClick={() => handleCopyPostUrl(activePost.slug)}
              className="os-glass-control min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium text-ink inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedSlug === activePost.slug ? (
                <>
                  <Check className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Link
                </>
              )}
            </button>
          </div>

          {/* Article Header (Zero-pill clean typographic metadata) */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-ink-muted">
              <span className="text-accent-soft">{categoryMeta.label}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={activePost.publishedAt}>{formatBlogDate(activePost.publishedAt)}</time>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activePost.readTimeMinutes} min read</span>
              <span aria-hidden="true">·</span>
              <span>{activePost.authorName}</span>
              {(() => {
                const postViews = pageViewsByKey[buildPageViewKey('blog_post', activePost.slug)];
                if (!postViews || postViews.views <= 0) return null;
                return (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="blog-post-view-count"
                      className="inline-flex items-center gap-1.5 text-ink-secondary tabular-nums"
                    >
                      <Eye className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      {formatViewCountLabel(postViews.views)}
                      {postViews.uniqueVisitors > 0 && (
                        <span className="text-ink-muted">
                          ({formatVisitorCountLabel(postViews.uniqueVisitors)})
                        </span>
                      )}
                    </span>
                  </>
                );
              })()}
            </div>

            <h1
              id="blog-article-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink leading-[1.15] text-balance"
            >
              {activePost.title}
            </h1>

            <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-[68ch]">
              {activePost.summary}
            </p>
          </header>

          {/* Cover Photo */}
          <div className="rounded-2xl overflow-hidden border border-line bg-surface-well aspect-[16/9]">
            <CoverPhoto post={activePost} className="w-full h-full" />
          </div>

          {/* Structured Shadowed-Inset Reference Bar (Models, Error Codes, External Manual Link) */}
          {hasSpecsBar && (
            <div className="rounded-2xl surface-inset p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {activePost.scooterModels.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-mono text-[11px] text-ink-muted">
                      Applicable Scooter Models
                    </div>
                    <p className="text-sm text-ink leading-relaxed">
                      {activePost.scooterModels.join(' · ')}
                    </p>
                  </div>
                )}

                {activePost.errorCodes.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-mono text-[11px] text-ink-muted">
                      Indexed Error / Fault Codes (Click to inspect in database)
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-sm text-accent-soft tabular-nums leading-relaxed">
                      {activePost.errorCodes.map((code, idx) => (
                        <span key={code} className="inline-flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInitialCodeLookup(code);
                              setActiveMode('codes');
                              onNavigate('/blog/error-codes');
                            }}
                            className="hover:text-ink underline decoration-accent-soft/45 underline-offset-4 cursor-pointer transition-colors"
                          >
                            {code}
                          </button>
                          {idx < activePost.errorCodes.length - 1 && (
                            <span aria-hidden="true" className="text-ink-muted">
                              /
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {activePost.manualUrl && (() => {
                const attachedPdf = isPdfOrDriveManualUrl(activePost.manualUrl)
                  ? parseSafePdfEmbed(
                      activePost.manualUrl,
                      activePost.manualLabel || `${activePost.title} Manual`,
                    )
                  : null;
                return (
                  <div className="pt-3 border-t border-line space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="font-mono text-[11px] text-ink-muted">
                          Attached Manual / Spec Sheet
                        </div>
                        <div className="text-sm text-ink">
                          {activePost.manualLabel || 'View Service Manual'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {attachedPdf && (
                          <button
                            type="button"
                            onClick={() => setShowAttachedManualPdf((prev) => !prev)}
                            className="os-glass-control min-h-[40px] px-3.5 py-2 rounded-lg text-ink text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                            {showAttachedManualPdf ? 'Hide Embedded PDF' : 'View Embedded PDF'}
                          </button>
                        )}
                        <a
                          href={activePost.manualUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                        >
                          Open Document
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    {attachedPdf && showAttachedManualPdf && (
                      <BlogPdfEmbed
                        url={attachedPdf.url}
                        embedUrl={attachedPdf.embedUrl}
                        downloadUrl={attachedPdf.downloadUrl}
                        title={attachedPdf.title}
                        height={attachedPdf.height}
                        provider={attachedPdf.provider}
                        sourceLabel={attachedPdf.sourceLabel}
                      />
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Main Structured Body */}
          <div className="pt-2">
            <BlogArticleBody content={activePost.content} onNavigate={onNavigate} />
          </div>

          {/* Tags line (unboxed metadata) */}
          {activePost.tags.length > 0 && (
            <div className="pt-6 border-t border-line flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-ink-muted">
              <span>Topics:</span>
              {activePost.tags.map((tag, idx) => (
                <span key={tag} className="inline-flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery(tag);
                      onNavigate('/blog');
                    }}
                    className="hover:text-ink underline-offset-4 hover:underline cursor-pointer"
                  >
                    {tag}
                  </button>
                  {idx < activePost.tags.length - 1 && <span aria-hidden="true">·</span>}
                </span>
              ))}
            </div>
          )}

          {/* On-Site Repair CTA */}
          <div className="os-glass rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="font-mono text-xs text-accent-soft">
                {settings.maintenanceMode ? 'Temporary Closure' : 'Mobile Diagnostics & Repair'}
              </p>
              <h2 className="text-xl font-semibold text-ink">
                {settings.maintenanceMode
                  ? 'Online booking is temporarily paused'
                  : 'Dealing with this issue on your scooter?'}
              </h2>
              <p className="text-sm text-ink-secondary max-w-xl">
                {settings.maintenanceMode
                  ? `Read our closure notice for current updates from ${settings.businessName}.`
                  : `${settings.businessName} comes to your doorstep across Seattle with a ${settings.warrantyDays}-day workmanship warranty.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              {settings.maintenanceMode ? (
                <a
                  href="/"
                  onClick={(e) => handleLinkNav(e, '/')}
                  className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-lg text-ink text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Closure Notice
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <a
                  href="/book"
                  onClick={(e) => handleLinkNav(e, '/book')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Book Mobile Repair
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Related Posts */}
          {relatedPosts.length > 0 && (
            <section aria-labelledby="related-posts-heading" className="pt-4 space-y-5">
              <h2
                id="related-posts-heading"
                className="text-lg font-semibold text-ink"
              >
                More from the Workshop Log
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedPosts.map((rel) => (
                  <a
                    key={rel.id}
                    href={`/blog/${rel.slug}`}
                    onClick={(e) => handleLinkNav(e, `/blog/${rel.slug}`)}
                    className="group rounded-xl bg-surface-card border border-line hover:border-line-strong p-5 flex flex-col justify-between gap-3 transition-colors shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-mono text-ink-muted">
                        <span className="text-accent-soft">
                          {BLOG_CATEGORY_META[rel.category].shortLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatBlogDate(rel.publishedAt)}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                        {rel.title}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-accent-soft inline-flex items-center gap-1">
                      Read Post
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    );
  }

  // Index View (/blog or /blog/error-codes)
  const isUnfiltered = selectedCategory === 'all' && searchQuery.trim() === '';
  const featuredPost = isUnfiltered && filteredPosts.length > 0 ? filteredPosts[0] : null;
  const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts;

  return (
    <section aria-labelledby="blog-index-heading" className="py-12 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
        {/* Page Header + Primary Section Mode Switch (Articles vs Error Code Database) */}
        <div className="space-y-6 border-b border-line pb-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-xs text-accent-soft">
                Workshop Log · Jobs, Error Codes, P-Settings &amp; Teardowns
              </p>
              <h1
                id="blog-index-heading"
                className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.1] text-balance"
              >
                {activeMode === 'codes'
                  ? 'Electric Scooter Error Code Database.'
                  : activeMode === 'p-settings'
                    ? 'Model-Specific P-Settings & Activation Guide.'
                    : activeMode === 'disassembly'
                      ? 'Electric Scooter Disassembly Guides.'
                      : 'Field Notes, Error Codes & Service Manuals.'}
              </h1>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                {activeMode === 'codes'
                  ? 'Look up official and community-reported dashboard fault codes by number, brand, scooter model, or subsystem with step-by-step bench checks.'
                  : activeMode === 'p-settings'
                    ? 'Select your scooter or display platform to see exact P-Mode activation steps first, followed by every P-code, default value, and safe tuning range.'
                    : activeMode === 'disassembly'
                      ? 'Researched step-by-step teardown procedures covering deck access, controllers, battery isolation, split-rim and solid tires, hydraulic brakes, tool checklists, and reassembly tips.'
                      : 'Real Seattle mobile repair write-ups, dashboard fault code lookups, model P-settings, disassembly guides, and wet-weather care straight from our workbench.'}
              </p>
            </div>

            {/* Primary Mode Switcher (Shadowed Inset Track) */}
            <div
              role="tablist"
              aria-label="Blog section views"
              className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-1.5 p-1.5 rounded-xl surface-inset w-full sm:w-auto self-start lg:self-end shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'articles'}
                onClick={() => {
                  setActiveMode('articles');
                  if (isDatabaseRoute) onNavigate('/blog');
                }}
                className={`justify-center min-h-[42px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  activeMode === 'articles'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Articles ({publishedPosts.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'codes'}
                onClick={() => {
                  setActiveMode('codes');
                  if (!isErrorCodeRoute) onNavigate('/blog/error-codes');
                }}
                className={`justify-center min-h-[42px] px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  activeMode === 'codes'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Error Codes ({publishedErrorCodes.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'p-settings'}
                onClick={() => {
                  setActiveMode('p-settings');
                  if (!isPSettingsRoute) onNavigate('/blog/p-settings');
                }}
                className={`justify-center min-h-[42px] px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  activeMode === 'p-settings'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>P-Settings ({publishedPSettings.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'disassembly'}
                onClick={() => {
                  setActiveMode('disassembly');
                  if (!isDisassemblyRoute) onNavigate('/blog/disassembly-guides');
                }}
                className={`justify-center min-h-[42px] px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  activeMode === 'disassembly'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Disassembly ({DISASSEMBLY_GUIDES_CATALOG.length})</span>
              </button>
            </div>
          </div>

          {activeMode === 'articles' && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Interactive Category Filter Tabs (Shadowed Inset Track) */}
              <div
                role="group"
                aria-label="Filter posts by category"
                className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 p-1 rounded-xl surface-inset overflow-x-auto sm:overflow-visible"
              >
                <button
                  type="button"
                  aria-pressed={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    selectedCategory === 'all'
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  All Posts ({categoryCounts.all})
                </button>
                {ALL_BLOG_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selectedCategory === cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                      selectedCategory === cat
                        ? 'bg-accent text-white shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {BLOG_CATEGORY_META[cat].label} ({categoryCounts[cat]})
                  </button>
                ))}
              </div>

              {/* Search Input */}
              <div className="flex items-center gap-3 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-[320px]">
                  <label htmlFor="blog-search-input" className="sr-only">
                    Search posts by error code, scooter model, or topic
                  </label>
                  <Search
                    className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="blog-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search posts, model, or manual..."
                    className="w-full min-h-[42px] pl-10 pr-10 py-2 rounded-xl input-inset text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear blog search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="text-xs font-mono text-ink-muted tabular-nums whitespace-nowrap hidden sm:block">
                  {filteredPosts.length} / {publishedPosts.length}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mode 1: Interactive Error Code Database */}
        {activeMode === 'codes' ? (
          <ErrorCodeDatabase
            codes={publishedErrorCodes}
            posts={publishedPosts}
            settings={settings}
            initialQuery={initialCodeLookup}
            pageViewStats={pageViewsByKey[CODE_PAGE_TARGETS.errorCodes.pageKey] ?? null}
            onNavigate={onNavigate}
          />
        ) : null}

        {/* Mode 2: Model-Specific P-Settings Database */}
        {activeMode === 'p-settings' ? (
          <PSettingsDatabase
            profiles={publishedPSettings}
            settings={settings}
            pageViewStats={pageViewsByKey[CODE_PAGE_TARGETS.pSettings.pageKey] ?? null}
            onNavigate={onNavigate}
          />
        ) : null}

        {/* Mode 3: Researched Disassembly Guides */}
        {activeMode === 'disassembly' ? (
          <DisassemblyGuideDatabase
            guides={DISASSEMBLY_GUIDES_CATALOG}
            settings={settings}
            pageViewStats={pageViewsByKey[CODE_PAGE_TARGETS.disassemblyGuides.pageKey] ?? null}
            onNavigate={onNavigate}
          />
        ) : null}

        {/* Mode 3: Workshop Articles */}
        {activeMode === 'articles' && (
          <>
            {/* Empty Search / Category State */}
            {filteredPosts.length === 0 ? (
              <div className="rounded-2xl surface-inset p-10 text-center space-y-4">
                <BookOpen className="w-8 h-8 text-ink-muted mx-auto" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-ink">
                    No matching posts found
                  </h2>
                  <p className="text-sm text-ink-secondary max-w-md mx-auto">
                    No repair jobs, error codes, or manuals matched{' '}
                    {searchQuery.trim() ? `"${searchQuery.trim()}"` : 'that category'}. Try a different
                    code or clear your filters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {/* Featured Spotlight Split Card */}
                {featuredPost && (
                  <a
                    href={`/blog/${featuredPost.slug}`}
                    onClick={(e) => handleLinkNav(e, `/blog/${featuredPost.slug}`)}
                    className="group grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl overflow-hidden os-glass hover:border-line-strong transition-colors"
                  >
                    <div className="lg:col-span-6 relative bg-surface-well min-h-[240px] lg:min-h-[340px]">
                      <CoverPhoto
                        post={featuredPost}
                        className="w-full h-full lg:h-full absolute inset-0"
                      />
                    </div>
                    <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-ink-muted">
                          <span className="text-accent-soft">
                            {featuredPost.featured ? 'Featured' : 'Latest'} ·{' '}
                            {BLOG_CATEGORY_META[featuredPost.category].label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={featuredPost.publishedAt}>
                            {formatBlogDate(featuredPost.publishedAt)}
                          </time>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{featuredPost.readTimeMinutes} min read</span>
                          {(() => {
                            const stats = pageViewsByKey[buildPageViewKey('blog_post', featuredPost.slug)];
                            if (!stats || stats.views <= 0) return null;
                            return (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 tabular-nums text-ink-secondary">
                                  <Eye className="w-3 h-3 text-accent-soft" aria-hidden="true" />
                                  {formatViewCountLabel(stats.views)}
                                </span>
                              </>
                            );
                          })()}
                        </div>

                        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink group-hover:text-accent-soft leading-tight text-balance transition-colors">
                          {featuredPost.title}
                        </h2>

                        <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                          {featuredPost.summary}
                        </p>

                        {(featuredPost.errorCodes.length > 0 || featuredPost.scooterModels.length > 0) && (
                          <div className="pt-2 space-y-1.5 text-xs font-mono">
                            {featuredPost.errorCodes.length > 0 && (
                              <div className="text-accent-soft tabular-nums">
                                Codes: {featuredPost.errorCodes.join(' · ')}
                              </div>
                            )}
                            {featuredPost.scooterModels.length > 0 && (
                              <div className="text-ink-muted">
                                Models: {featuredPost.scooterModels.slice(0, 3).join(' · ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-accent-soft">
                        Read Full Guide
                        <ArrowRight
                          className="w-4 h-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </a>
                )}

                {/* Main Post Grid */}
                {gridPosts.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {gridPosts.map((post) => (
                      <a
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        onClick={(e) => handleLinkNav(e, `/blog/${post.slug}`)}
                        className="group rounded-2xl overflow-hidden bg-surface-card border border-line hover:border-line-strong flex flex-col transition-colors shadow-sm"
                      >
                        <div className="aspect-[16/10] bg-surface-well overflow-hidden">
                          <CoverPhoto
                            post={post}
                            className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-ink-muted">
                              <span className="text-accent-soft">
                                {BLOG_CATEGORY_META[post.category].label}
                              </span>
                              <span aria-hidden="true">·</span>
                              <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{post.readTimeMinutes} min</span>
                              {(() => {
                                const stats = pageViewsByKey[buildPageViewKey('blog_post', post.slug)];
                                if (!stats || stats.views <= 0) return null;
                                return (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 tabular-nums text-ink-secondary">
                                      <Eye className="w-3 h-3 text-accent-soft" aria-hidden="true" />
                                      {formatViewCountLabel(stats.views)}
                                    </span>
                                  </>
                                );
                              })()}
                            </div>

                            <h2 className="text-lg font-semibold text-ink group-hover:text-accent-soft leading-snug text-balance transition-colors">
                              {post.title}
                            </h2>

                            <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
                              {post.summary}
                            </p>
                          </div>

                          <div className="space-y-3 pt-2 border-t border-line">
                            {post.errorCodes.length > 0 && (
                              <div className="font-mono text-[11px] text-accent-soft tabular-nums truncate">
                                Codes: {post.errorCodes.join(' · ')}
                              </div>
                            )}
                            {post.errorCodes.length === 0 && post.scooterModels.length > 0 && (
                              <div className="font-mono text-[11px] text-ink-muted truncate">
                                {post.scooterModels.slice(0, 3).join(' · ')}
                              </div>
                            )}
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink group-hover:text-accent-soft transition-colors">
                              {post.manualUrl ? 'View Manual & Notes' : 'Read Entry'}
                              <ArrowRight
                                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Bottom Diagnostic / Booking Strip */}
        <div className="os-glass rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-accent-soft">
              {settings.maintenanceMode ? 'Temporary Closure' : 'On-Site Seattle Support'}
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-ink">
              {settings.maintenanceMode
                ? 'Online booking is temporarily paused'
                : 'Stuck on a stubborn error code or mechanical failure?'}
            </h2>
            <p className="text-sm text-ink-secondary max-w-2xl">
              {settings.maintenanceMode
                ? 'Our blog, error code database, P-settings, disassembly guides, and policies remain open while we are paused.'
                : `Skip shipping your scooter away. Book a mobile diagnostic or repair visit at your home or office. ${settings.dispatchPolicyNote}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {settings.maintenanceMode ? (
              <>
                <a
                  href="/"
                  onClick={(e) => handleLinkNav(e, '/')}
                  className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-lg text-ink text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Closure Notice
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/warranty"
                  onClick={(e) => handleLinkNav(e, '/warranty')}
                  className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-lg text-ink text-sm font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  View Policies
                </a>
              </>
            ) : (
              <>
                <a
                  href="/book"
                  onClick={(e) => handleLinkNav(e, '/book')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Schedule Mobile Repair
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => handleLinkNav(e, '/pricing')}
                  className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-lg text-ink text-sm font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  View Pricing Menu
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
