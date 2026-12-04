export type AppRoute =
  | '/'
  | '/pricing'
  | '/blog'
  | `/blog/${string}`
  | '/reviews'
  | '/book'
  | '/account'
  | '/warranty'
  | '/terms'
  | '/privacy'
  | '/admin';

const VALID_STATIC_ROUTES: readonly AppRoute[] = [
  '/',
  '/pricing',
  '/blog',
  '/reviews',
  '/book',
  '/account',
  '/warranty',
  '/terms',
  '/privacy',
  '/admin',
];

const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseBlogSlugFromPath(pathname: string): string | null {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (!cleaned.startsWith('/blog/')) {
    return null;
  }
  const slug = cleaned.slice('/blog/'.length).toLowerCase();
  if (slug.length < 2 || slug.length > 80 || !BLOG_SLUG_PATTERN.test(slug)) {
    return null;
  }
  return slug;
}

export function isBlogRoute(route: AppRoute): boolean {
  return route === '/blog' || route.startsWith('/blog/');
}

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if ((VALID_STATIC_ROUTES as readonly string[]).includes(cleaned)) {
    return cleaned as AppRoute;
  }
  const blogSlug = parseBlogSlugFromPath(cleaned);
  if (blogSlug) {
    return `/blog/${blogSlug}`;
  }
  return '/';
}
