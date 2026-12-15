import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  BookOpen,
  Check,
  Columns2,
  Cpu,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Save,
  Search,
  Sliders,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteBlogPost,
  saveBlogPost,
  seedStarterBlogPostsToFirestore,
} from '../services/firestoreService';
import type { AppRoute } from '../types/routes';
import { uploadAdminImageFile } from '../utils/adminImageUpload';
import { BLOG_COVER_PRESET_SRC, resolveBlogCoverImage } from '../utils/blogCoverAssets';
import { insertBlockSnippet, wrapSelectionWithMarkers } from '../utils/blogEditorHelpers';
import {
  ALL_BLOG_CATEGORIES,
  BLOG_CATEGORY_META,
  BLOG_COVER_PRESETS,
  BLOG_FIELD_LIMITS,
  BLOG_TEMPLATES,
  estimateBlogReadTime,
  filterBlogPosts,
  formatBlogDate,
  getTodayDateKey,
  parseCommaList,
  slugifyBlogTitle,
  validateBlogPostDraft,
  type BlogCategory,
  type BlogPostRecord,
  type BlogPostStatus,
} from '../utils/blogUtils';
import type { ErrorCodeRecord } from '../utils/errorCodeDb';
import {
  STARTER_P_SETTINGS,
  mergePSettingsCatalog,
  type PSettingRecord,
} from '../utils/pSettingsDb';
import {
  buildPageViewKey,
  formatViewCountLabel,
  formatVisitorCountLabel,
  indexPageViewsByKey,
  summarizeContentTraffic,
  type PageViewRecord,
} from '../utils/pageViews';
import { formatPdfFilenameAsTitle } from '../utils/serverPdfCatalog';
import { AdminErrorCodesPanel } from './AdminErrorCodesPanel';
import { AdminPSettingsPanel } from './AdminPSettingsPanel';
import { BlogArticleBody } from './BlogArticleBody';
import { BlogEditorToolbar } from './BlogEditorToolbar';
import { ServerAssetPicker } from './ServerAssetPicker';
import { ServerPdfPicker } from './ServerPdfPicker';

interface AdminBlogPanelProps {
  posts: BlogPostRecord[];
  errorCodes: ErrorCodeRecord[];
  pSettings?: PSettingRecord[];
  pageViews?: PageViewRecord[];
  businessName: string;
  onFeedback: (message: string) => void;
  onError: (message: string) => void;
  onNavigate: (route: AppRoute) => void;
}

interface EditorState {
  isNew: boolean;
  id: string;
  slug: string;
  slugTouched: boolean;
  title: string;
  category: BlogCategory;
  summary: string;
  content: string;
  scooterModelsRaw: string;
  errorCodesRaw: string;
  tagsRaw: string;
  coverImageUrl: string;
  coverImageAlt: string;
  manualUrl: string;
  manualLabel: string;
  status: BlogPostStatus;
  featured: boolean;
  authorName: string;
  publishedAt: string;
}

function createBlankEditor(businessName: string, category: BlogCategory = 'repair-job'): EditorState {
  return {
    isNew: true,
    id: '',
    slug: '',
    slugTouched: false,
    title: '',
    category,
    summary: '',
    content: '',
    scooterModelsRaw: '',
    errorCodesRaw: '',
    tagsRaw: '',
    coverImageUrl: 'preset:electrical',
    coverImageAlt: '',
    manualUrl: '',
    manualLabel: '',
    status: 'published',
    featured: false,
    authorName: businessName || 'Rain City Scooter',
    publishedAt: getTodayDateKey(),
  };
}

function createEditorFromPost(post: BlogPostRecord): EditorState {
  return {
    isNew: false,
    id: post.id,
    slug: post.slug,
    slugTouched: true,
    title: post.title,
    category: post.category,
    summary: post.summary,
    content: post.content,
    scooterModelsRaw: post.scooterModels.join(', '),
    errorCodesRaw: post.errorCodes.join(', '),
    tagsRaw: post.tags.join(', '),
    coverImageUrl: post.coverImageUrl || 'preset:electrical',
    coverImageAlt: post.coverImageAlt || '',
    manualUrl: post.manualUrl || '',
    manualLabel: post.manualLabel || '',
    status: post.status,
    featured: post.featured,
    authorName: post.authorName || 'Rain City Scooter',
    publishedAt: post.publishedAt || getTodayDateKey(),
  };
}

export function AdminBlogPanel({
  posts,
  errorCodes,
  pSettings = [],
  pageViews = [],
  businessName,
  onFeedback,
  onError,
  onNavigate,
}: AdminBlogPanelProps) {
  const pageViewsByKey = useMemo(() => indexPageViewsByKey(pageViews), [pageViews]);
  const trafficSummary = useMemo(
    () => summarizeContentTraffic(pageViews, posts),
    [pageViews, posts],
  );
  const totalPSettingPlatforms = useMemo(
    () => mergePSettingsCatalog(pSettings, STARTER_P_SETTINGS, { publishedOnly: false }).length,
    [pSettings],
  );
  const [subTab, setSubTab] = useState<'posts' | 'error-codes' | 'p-settings'>('posts');
  const [statusFilter, setStatusFilter] = useState<BlogPostStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<BlogCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorMode, setEditorMode] = useState<'write' | 'split' | 'preview'>('write');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showCoverServerAssets, setShowCoverServerAssets] = useState(true);
  const [showManualServerPdfs, setShowManualServerPdfs] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const publishedCount = useMemo(
    () => posts.filter((p) => p.status === 'published').length,
    [posts],
  );
  const draftCount = posts.length - publishedCount;

  const filteredPosts = useMemo(
    () =>
      filterBlogPosts(posts, {
        status: statusFilter,
        category: categoryFilter,
        query: searchQuery,
      }),
    [posts, statusFilter, categoryFilter, searchQuery],
  );

  const openNewPost = (category: BlogCategory = 'repair-job') => {
    setFieldErrors({});
    setUploadError('');
    setEditorMode('write');
    setEditor(createBlankEditor(businessName, category));
  };

  const openEditPost = (post: BlogPostRecord) => {
    setFieldErrors({});
    setUploadError('');
    setEditorMode('write');
    setEditor(createEditorFromPost(post));
  };

  const applyTemplate = (templateKey: Exclude<BlogCategory, 'guide'>) => {
    const tpl = BLOG_TEMPLATES[templateKey];
    setEditor((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        category: templateKey,
        summary: prev.summary.trim() ? prev.summary : tpl.summary,
        content: prev.content.trim() ? `${prev.content.trim()}\n\n${tpl.content}` : tpl.content,
      };
    });
  };

  const handleWrapInline = (prefix: string, suffix: string, placeholder: string) => {
    setEditor((prev) => {
      if (!prev) return prev;
      const textarea = contentTextareaRef.current;
      const start = textarea?.selectionStart ?? prev.content.length;
      const end = textarea?.selectionEnd ?? prev.content.length;
      const result = wrapSelectionWithMarkers(
        prev.content,
        start,
        end,
        prefix,
        suffix,
        placeholder,
      );
      if (textarea) {
        window.requestAnimationFrame(() => {
          textarea.focus();
          textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
        });
      }
      return { ...prev, content: result.nextValue };
    });
  };

  const handleInsertBlock = (snippet: string) => {
    setEditor((prev) => {
      if (!prev) return prev;
      const textarea = contentTextareaRef.current;
      const start = textarea?.selectionStart ?? prev.content.length;
      const end = textarea?.selectionEnd ?? prev.content.length;
      const result = insertBlockSnippet(prev.content, start, end, snippet);
      if (textarea) {
        window.requestAnimationFrame(() => {
          textarea.focus();
          textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
        });
      }
      return { ...prev, content: result.nextValue };
    });
  };

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      handleWrapInline('**', '**', 'bold text');
    } else if (key === 'i') {
      event.preventDefault();
      handleWrapInline('*', '*', 'italic text');
    } else if (key === 'u') {
      event.preventDefault();
      handleWrapInline('++', '++', 'underlined text');
    } else if (key === 'e') {
      event.preventDefault();
      handleWrapInline('`', '`', 'E14');
    }
  };

  const uploadBlogImageFile = async (file: File): Promise<string | null> => {
    setUploadError('');
    try {
      const uploaded = await uploadAdminImageFile(file);
      return uploaded.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      setUploadError(message);
      onError(message);
      return null;
    }
  };

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    try {
      const uploadedUrl = await uploadBlogImageFile(file);
      if (uploadedUrl) {
        setEditor((prev) => (prev ? { ...prev, coverImageUrl: uploadedUrl } : prev));
      }
    } finally {
      inputEl.value = '';
      setUploadingCover(false);
    }
  };

  const handleSaveEditor = async (e: FormEvent, overrideStatus?: BlogPostStatus) => {
    e.preventDefault();
    if (!editor) return;

    onError('');
    const nextStatus = overrideStatus ?? editor.status;

    const draftInput = {
      id: editor.isNew ? undefined : editor.id,
      slug: editor.slug,
      title: editor.title,
      category: editor.category,
      summary: editor.summary,
      content: editor.content,
      scooterModels: parseCommaList(
        editor.scooterModelsRaw,
        BLOG_FIELD_LIMITS.maxModels,
        BLOG_FIELD_LIMITS.maxModelLen,
      ),
      errorCodes: parseCommaList(
        editor.errorCodesRaw,
        BLOG_FIELD_LIMITS.maxErrorCodes,
        BLOG_FIELD_LIMITS.maxErrorCodeLen,
      ),
      tags: parseCommaList(
        editor.tagsRaw,
        BLOG_FIELD_LIMITS.maxTags,
        BLOG_FIELD_LIMITS.maxTagLen,
      ),
      coverImageUrl: editor.coverImageUrl,
      coverImageAlt: editor.coverImageAlt,
      manualUrl: editor.manualUrl,
      manualLabel: editor.manualLabel,
      status: nextStatus,
      featured: editor.featured,
      authorName: editor.authorName,
      publishedAt: editor.publishedAt,
    };

    const validation = validateBlogPostDraft(draftInput);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setEditorMode('write');
      return;
    }

    // Prevent duplicate slugs across different posts
    const normalizedSlug = validation.normalized!.slug;
    const slugConflict = posts.find(
      (p) => p.slug === normalizedSlug && p.id !== (editor.isNew ? '' : editor.id),
    );
    if (slugConflict) {
      setFieldErrors({
        slug: `Another post already uses /blog/${normalizedSlug}. Choose a unique slug.`,
      });
      setEditorMode('write');
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const saved = await saveBlogPost(draftInput);
      onFeedback(
        saved.status === 'published'
          ? `Published "${saved.title}" to /blog/${saved.slug}.`
          : `Saved draft "${saved.title}" (hidden from visitors).`,
      );
      setEditor(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not save blog post.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPostRecord) => {
    setTogglingId(post.id);
    onError('');
    try {
      const nextStatus: BlogPostStatus = post.status === 'published' ? 'draft' : 'published';
      await saveBlogPost({
        ...post,
        status: nextStatus,
      });
      onFeedback(
        nextStatus === 'published'
          ? `Published "${post.title}" live on /blog.`
          : `Moved "${post.title}" to Drafts.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not update post status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeletePost = async (post: BlogPostRecord) => {
    setDeletingId(post.id);
    onError('');
    try {
      await deleteBlogPost(post.id);
      setConfirmDeleteId(null);
      if (editor?.id === post.id) {
        setEditor(null);
      }
      onFeedback(`Deleted "${post.title}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not delete blog post.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    onError('');
    try {
      const created = await seedStarterBlogPostsToFirestore();
      onFeedback(
        created > 0
          ? `Imported ${created} starter workshop posts into Firestore. You can now edit or customize them.`
          : 'All starter posts are already present in Firestore.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not import starter posts.');
    } finally {
      setSeeding(false);
    }
  };

  const previewCover = editor
    ? resolveBlogCoverImage(editor.coverImageUrl, editor.coverImageAlt, editor.title || 'Preview')
    : null;

  return (
    <div className="space-y-6">
      {/* Sub-tab Switcher + Live Traffic Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Workshop blog and error code management"
          className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#131316] border border-white/10 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'posts'}
            onClick={() => setSubTab('posts')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap tabular-nums cursor-pointer transition-colors ${
              subTab === 'posts'
                ? 'bg-[#F4F4F0] text-[#121214]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Blog Posts ({posts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'error-codes'}
            onClick={() => setSubTab('error-codes')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap tabular-nums cursor-pointer transition-colors ${
              subTab === 'error-codes'
                ? 'bg-[#F4F4F0] text-[#121214]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
            Error Code Database ({errorCodes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'p-settings'}
            data-testid="admin-tab-psettings"
            onClick={() => setSubTab('p-settings')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap tabular-nums cursor-pointer transition-colors ${
              subTab === 'p-settings'
                ? 'bg-[#F4F4F0] text-[#121214]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
            P-Settings / P-Codes ({totalPSettingPlatforms})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-[#131316] border border-white/10 px-4 py-2.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#F4F4F0]">
            <Eye className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
            Blog: {formatViewCountLabel(trafficSummary.blogPostViews)}
          </span>
          <span>
            Error Codes: {formatViewCountLabel(trafficSummary.codePages[0]?.views ?? 0)}
          </span>
          <span>
            P-Settings: {formatViewCountLabel(trafficSummary.codePages[1]?.views ?? 0)}
          </span>
        </div>
      </div>

      {subTab === 'error-codes' ? (
        <AdminErrorCodesPanel
          codes={errorCodes}
          posts={posts}
          onFeedback={onFeedback}
          onError={onError}
          onNavigate={onNavigate}
        />
      ) : subTab === 'p-settings' ? (
        <AdminPSettingsPanel
          profiles={pSettings}
          onFeedback={onFeedback}
          onError={onError}
          onNavigate={onNavigate}
        />
      ) : (
        <>
      {/* Header Bar */}
      <div className="rounded-[18px] bg-[#131316] border border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-[#A1A1AA]">
            WORKSHOP BLOG · {publishedCount} PUBLISHED · {draftCount} DRAFTS
          </p>
          <h2 className="text-xl font-semibold text-[#F4F4F0]">
            Repair Jobs, Error Codes & Manuals
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-2xl">
            Publish real job logs, scooter fault code lookups, service manuals, and rider guides.
            Drafts stay strictly private in this console until you publish them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {posts.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Import 4 Starter Posts
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View Public Blog
          </button>
          <button
            type="button"
            onClick={() => openNewPost('repair-job')}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Post
          </button>
        </div>
      </div>

      {/* Post Composer / Editor */}
      {editor && (
        <form
          onSubmit={(e) => handleSaveEditor(e)}
          className="rounded-[20px] bg-[#131316] border border-white/15 p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="font-mono text-[11px] text-accent-soft">
                {editor.isNew ? 'NEW WORKSHOP POST' : `EDITING /blog/${editor.slug}`}
              </p>
              <h3 className="text-lg font-semibold text-[#F4F4F0]">
                {editor.title.trim() || 'Untitled Post'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {editor.isNew && (
                <div className="flex flex-wrap items-center gap-1.5 mr-2">
                  {(
                    [
                      ['repair-job', 'Job Template'],
                      ['error-codes', 'Code Template'],
                      ['manual', 'Manual Template'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => applyTemplate(key)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-white/12 hover:bg-white/10 text-[11px] font-medium text-[#CBD5E1] cursor-pointer whitespace-nowrap"
                    >
                      + {label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setEditor(null)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Cancel
              </button>
            </div>
          </div>

          {/* Core Fields Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="blog-editor-title" className="text-xs font-semibold text-[#E2E8F0]">
                    Post Title *
                  </label>
                  <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                    {editor.title.length}/{BLOG_FIELD_LIMITS.titleMax}
                  </span>
                </div>
                <input
                  id="blog-editor-title"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.titleMax}
                  value={editor.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setEditor((prev) =>
                      prev
                        ? {
                            ...prev,
                            title: nextTitle,
                            slug: prev.slugTouched ? prev.slug : slugifyBlogTitle(nextTitle),
                          }
                        : prev,
                    );
                  }}
                  placeholder="e.g. Segway Ninebot Error 14 Throttle Hall Sensor Diagnosis"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-sm text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
                {fieldErrors.title && (
                  <p className="text-xs text-[#FCA5A5]">{fieldErrors.title}</p>
                )}
              </div>

              {/* URL Slug */}
              <div className="space-y-1.5">
                <label htmlFor="blog-editor-slug" className="text-xs font-semibold text-[#E2E8F0]">
                  URL Slug *
                </label>
                <div className="flex items-center rounded-lg bg-[#0A0C10] border border-white/15 overflow-hidden focus-within:border-accent">
                  <span className="px-3 py-2 text-xs font-mono text-[#71717A] border-r border-white/10 select-none">
                    /blog/
                  </span>
                  <input
                    id="blog-editor-slug"
                    type="text"
                    maxLength={BLOG_FIELD_LIMITS.slugMax}
                    value={editor.slug}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev
                          ? {
                              ...prev,
                              slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                              slugTouched: true,
                            }
                          : prev,
                      )
                    }
                    placeholder="segway-ninebot-error-14-fix"
                    className="flex-1 min-h-[40px] px-3 py-2 bg-transparent font-mono text-xs text-[#F4F4F0] focus:outline-none"
                  />
                </div>
                {fieldErrors.slug && (
                  <p className="text-xs text-[#FCA5A5]">{fieldErrors.slug}</p>
                )}
              </div>

              {/* Summary / Excerpt */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="blog-editor-summary" className="text-xs font-semibold text-[#E2E8F0]">
                    Short Summary / Excerpt *
                  </label>
                  <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                    {editor.summary.length}/{BLOG_FIELD_LIMITS.summaryMax}
                  </span>
                </div>
                <textarea
                  id="blog-editor-summary"
                  rows={2}
                  maxLength={BLOG_FIELD_LIMITS.summaryMax}
                  value={editor.summary}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, summary: e.target.value } : prev))
                  }
                  placeholder="1–2 sentences summarizing what this repair job, error code, or manual covers."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A0C10] border border-white/15 text-sm text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
                {fieldErrors.summary && (
                  <p className="text-xs text-[#FCA5A5]">{fieldErrors.summary}</p>
                )}
              </div>
            </div>

            {/* Right Metadata Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="blog-editor-category" className="text-xs font-semibold text-[#E2E8F0]">
                  Category
                </label>
                <select
                  id="blog-editor-category"
                  value={editor.category}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, category: e.target.value as BlogCategory } : prev,
                    )
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-sm text-[#F4F4F0] focus:outline-none focus:border-accent"
                >
                  {ALL_BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {BLOG_CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="blog-editor-status" className="text-xs font-semibold text-[#E2E8F0]">
                    Visibility
                  </label>
                  <select
                    id="blog-editor-status"
                    value={editor.status}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev ? { ...prev, status: e.target.value as BlogPostStatus } : prev,
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-sm text-[#F4F4F0] focus:outline-none focus:border-accent"
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="blog-editor-date" className="text-xs font-semibold text-[#E2E8F0]">
                    Publish Date
                  </label>
                  <input
                    id="blog-editor-date"
                    type="date"
                    value={editor.publishedAt}
                    onChange={(e) =>
                      setEditor((prev) =>
                        prev ? { ...prev, publishedAt: e.target.value } : prev,
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-xs font-mono text-[#F4F4F0] focus:outline-none focus:border-accent"
                  />
                  {fieldErrors.publishedAt && (
                    <p className="text-xs text-[#FCA5A5]">{fieldErrors.publishedAt}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="blog-editor-author" className="text-xs font-semibold text-[#E2E8F0]">
                  Author Name
                </label>
                <input
                  id="blog-editor-author"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.authorNameMax}
                  value={editor.authorName}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, authorName: e.target.value } : prev))
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-sm text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editor.featured}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, featured: e.target.checked } : prev))
                  }
                  className="w-4 h-4 rounded accent-[var(--cockpit-accent)]"
                />
                <span className="text-xs font-medium text-[#E2E8F0]">
                  Pin as Featured Spotlight on /blog
                </span>
              </label>
            </div>
          </div>

          {/* Body Editor with Rich Formatting Toolbar & Write / Split / Preview Modes */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="blog-editor-content" className="text-xs font-semibold text-[#E2E8F0]">
                  Article Body *
                </label>
                <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                  ~{estimateBlogReadTime(editor.content)} min read · {editor.content.length.toLocaleString()}/
                  {BLOG_FIELD_LIMITS.contentMax.toLocaleString()}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Post editor view mode"
                className="flex items-center gap-1 p-1 rounded-lg bg-[#0A0C10] border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'write'}
                  onClick={() => setEditorMode('write')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    editorMode === 'write'
                      ? 'bg-[#F4F4F0] text-[#121214]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Write
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'split'}
                  onClick={() => setEditorMode('split')}
                  className={`hidden lg:inline-flex px-3 py-1 rounded-md text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    editorMode === 'split'
                      ? 'bg-[#F4F4F0] text-[#121214]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Split View
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'preview'}
                  onClick={() => setEditorMode('preview')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    editorMode === 'preview'
                      ? 'bg-[#F4F4F0] text-[#121214]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Live Preview
                </button>
              </div>
            </div>

            {editorMode !== 'preview' && (
              <BlogEditorToolbar
                onWrapInline={handleWrapInline}
                onInsertBlock={handleInsertBlock}
                onUploadImageFile={uploadBlogImageFile}
              />
            )}

            <div
              className={
                editorMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start' : ''
              }
            >
              {editorMode !== 'preview' && (
                <div className="space-y-1.5">
                  <textarea
                    ref={contentTextareaRef}
                    id="blog-editor-content"
                    rows={editorMode === 'split' ? 20 : 14}
                    maxLength={BLOG_FIELD_LIMITS.contentMax}
                    value={editor.content}
                    onKeyDown={handleEditorKeyDown}
                    onChange={(e) =>
                      setEditor((prev) => (prev ? { ...prev, content: e.target.value } : prev))
                    }
                    placeholder="Write rich workshop posts using the toolbar above or keyboard shortcuts (Ctrl/Cmd+B bold, I italic, U underline, E code). Supports tables, collapsible accordions, photo galleries, embedded PDFs, interactive checklists, 2-column comparisons, spec strips, callouts, videos, and buttons."
                    className="w-full px-4 py-3 rounded-xl bg-[#0A0C10] border border-white/15 font-mono text-xs sm:text-[13px] leading-relaxed text-[#F4F4F0] focus:outline-none focus:border-accent"
                  />
                  {fieldErrors.content && (
                    <p className="text-xs text-[#FCA5A5]">{fieldErrors.content}</p>
                  )}
                </div>
              )}

              {editorMode !== 'write' && (
                <div className="rounded-xl bg-[#070B12] border border-white/12 p-5 sm:p-6 space-y-5 max-h-[680px] overflow-y-auto">
                  <div className="space-y-2 border-b border-white/10 pb-4">
                    <div className="text-xs font-mono text-accent-soft">
                      {BLOG_CATEGORY_META[editor.category].label} · {formatBlogDate(editor.publishedAt)} ·{' '}
                      {estimateBlogReadTime(editor.content)} min read
                    </div>
                    <h4 className="text-2xl font-semibold text-white">
                      {editor.title.trim() || 'Untitled Post'}
                    </h4>
                    {editor.summary.trim() && (
                      <p className="text-sm text-[#94A3B8]">{editor.summary.trim()}</p>
                    )}
                  </div>
                  <BlogArticleBody content={editor.content} />
                </div>
              )}
            </div>
          </div>

          {/* Structured Scooter Metadata (Models, Error Codes, Tags, External Manual PDF) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10">
            <div className="space-y-1.5">
              <label htmlFor="blog-editor-models" className="text-xs font-semibold text-[#E2E8F0]">
                Scooter Models (comma-separated)
              </label>
              <input
                id="blog-editor-models"
                type="text"
                value={editor.scooterModelsRaw}
                onChange={(e) =>
                  setEditor((prev) =>
                    prev ? { ...prev, scooterModelsRaw: e.target.value } : prev,
                  )
                }
                placeholder="Ninebot Max G30P, Apollo City"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="blog-editor-codes" className="text-xs font-semibold text-[#E2E8F0]">
                Error / Fault Codes (comma-separated)
              </label>
              <input
                id="blog-editor-codes"
                type="text"
                value={editor.errorCodesRaw}
                onChange={(e) =>
                  setEditor((prev) => (prev ? { ...prev, errorCodesRaw: e.target.value } : prev))
                }
                placeholder="E10, E14, E15, E18"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 font-mono text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="blog-editor-tags" className="text-xs font-semibold text-[#E2E8F0]">
                Tags (comma-separated)
              </label>
              <input
                id="blog-editor-tags"
                type="text"
                value={editor.tagsRaw}
                onChange={(e) =>
                  setEditor((prev) => (prev ? { ...prev, tagsRaw: e.target.value } : prev))
                }
                placeholder="Electrical, Brakes, Seattle Rain"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Optional Attached Manual / PDF Link (Server PDF or External URL) */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="blog-editor-manual-url" className="text-xs font-semibold text-[#E2E8F0]">
                    Attached Manual / PDF Link (server /assets/...pdf or https:// URL)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowManualServerPdfs((prev) => !prev)}
                    aria-expanded={showManualServerPdfs}
                    className={`min-h-[26px] px-2 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      showManualServerPdfs
                        ? 'bg-accent border-accent text-white font-medium'
                        : 'border-white/15 hover:bg-white/10 text-[#CBD5E1]'
                    }`}
                  >
                    <FolderOpen className="w-3 h-3" aria-hidden="true" />
                    Server PDFs
                  </button>
                </div>
                <input
                  id="blog-editor-manual-url"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.manualUrlMax}
                  value={editor.manualUrl}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, manualUrl: e.target.value } : prev))
                  }
                  placeholder="/assets/ninebot-g30-manual.pdf or https://..."
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 font-mono text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
                {fieldErrors.manualUrl && (
                  <p className="text-xs text-[#FCA5A5]">{fieldErrors.manualUrl}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="blog-editor-manual-label" className="text-xs font-semibold text-[#E2E8F0]">
                  Manual Button Label (optional)
                </label>
                <input
                  id="blog-editor-manual-label"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.manualLabelMax}
                  value={editor.manualLabel}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, manualLabel: e.target.value } : prev))
                  }
                  placeholder="Download Official Ninebot G30 Service Manual (PDF)"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0A0C10] border border-white/15 text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {showManualServerPdfs && (
              <ServerPdfPicker
                compact
                selectedUrl={editor.manualUrl}
                actionHint="Click any server PDF to attach it to this blog post"
                onSelect={(selectedPdf) => {
                  setEditor((prev) =>
                    prev
                      ? {
                          ...prev,
                          manualUrl: selectedPdf.url,
                          manualLabel: prev.manualLabel.trim()
                            ? prev.manualLabel
                            : formatPdfFilenameAsTitle(selectedPdf.name),
                        }
                      : prev,
                  );
                }}
              />
            )}
          </div>

          {/* Cover Photo Picker (Shop Presets + Direct Upload + URL) */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#E2E8F0]">Cover Photo</div>
                <p className="text-[11px] text-[#94A3B8]">
                  Pick a photo directly from your server&apos;s assets folder, choose a built-in
                  workshop photo, upload from your device, or paste an image path/URL.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCoverServerAssets((prev) => !prev)}
                  aria-expanded={showCoverServerAssets}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    showCoverServerAssets
                      ? 'bg-accent border-accent text-white'
                      : 'border-white/15 hover:bg-white/10 text-[#F4F4F0]'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  {showCoverServerAssets ? 'Hide Server Assets' : 'Server Assets'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {uploadingCover ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Upload Job Photo
                </button>
              </div>
            </div>

            {uploadError && <p className="text-xs text-[#FCA5A5]">{uploadError}</p>}

            {showCoverServerAssets && (
              <ServerAssetPicker
                theme="dark"
                selectedUrl={editor.coverImageUrl}
                actionHint="Click any photo to set it as the post cover"
                onSelect={(asset) => {
                  const cleanLabel = asset.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                  setEditor((prev) =>
                    prev
                      ? {
                          ...prev,
                          coverImageUrl: asset.url,
                          coverImageAlt: prev.coverImageAlt || cleanLabel,
                        }
                      : prev,
                  );
                }}
              />
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {BLOG_COVER_PRESETS.map((preset) => {
                const selected = editor.coverImageUrl === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setEditor((prev) =>
                        prev
                          ? {
                              ...prev,
                              coverImageUrl: preset.id,
                              coverImageAlt: prev.coverImageAlt || preset.defaultAlt,
                            }
                          : prev,
                      )
                    }
                    className={`rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-accent ring-1 ring-accent'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <img
                      src={BLOG_COVER_PRESET_SRC[preset.id]}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-14 object-cover"
                    />
                    <div className="p-1.5 bg-[#0A0C10]">
                      <div className="text-[10px] font-semibold text-[#E2E8F0] truncate">
                        {preset.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 space-y-1.5">
                <label htmlFor="blog-editor-cover-url" className="text-xs font-semibold text-[#E2E8F0]">
                  Cover Image Path or URL
                </label>
                <input
                  id="blog-editor-cover-url"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.coverImageUrlMax}
                  value={editor.coverImageUrl}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, coverImageUrl: e.target.value } : prev,
                    )
                  }
                  placeholder="/assets/my-photo.jpg, preset:electrical, or https://..."
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0A0C10] border border-white/15 font-mono text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
                {fieldErrors.coverImageUrl && (
                  <p className="text-xs text-[#FCA5A5]">{fieldErrors.coverImageUrl}</p>
                )}
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label htmlFor="blog-editor-cover-alt" className="text-xs font-semibold text-[#E2E8F0]">
                  Cover Photo Description (Alt Text)
                </label>
                <input
                  id="blog-editor-cover-alt"
                  type="text"
                  maxLength={BLOG_FIELD_LIMITS.coverImageAltMax}
                  value={editor.coverImageAlt}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, coverImageAlt: e.target.value } : prev,
                    )
                  }
                  placeholder="Describe the repair photo for accessibility & SEO"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0A0C10] border border-white/15 text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
                />
              </div>

              {previewCover && (
                <div className="md:col-span-2">
                  <img
                    src={previewCover.src}
                    alt={previewCover.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-16 rounded-lg object-cover border border-white/15"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSaveEditor(e, 'draft')}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={saving}
              onClick={() =>
                setEditor((prev) => (prev ? { ...prev, status: 'published' } : prev))
              }
              className="min-h-[42px] px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              {editor.isNew ? 'Publish Post' : 'Save & Publish'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar for Post List */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter posts by status"
            className="flex items-center gap-1 p-1 rounded-xl bg-[#131316] border border-white/10"
          >
            {(
              [
                ['all', `All (${posts.length})`],
                ['published', `Published (${publishedCount})`],
                ['draft', `Drafts (${draftCount})`],
              ] as const
            ).map(([status, label]) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#F4F4F0] text-[#121214]'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter posts by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as BlogCategory | 'all')}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#131316] border border-white/10 text-xs font-medium text-[#E2E8F0] focus:outline-none focus:border-accent"
          >
            <option value="all">All Categories</option>
            {ALL_BLOG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {BLOG_CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts, codes, models..."
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-[#131316] border border-white/10 text-xs text-[#F4F4F0] placeholder:text-[#71717A] focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Posts List */}
      {posts.length === 0 ? (
        <div className="rounded-[18px] bg-[#131316] border border-white/10 p-8 text-center space-y-4">
          <BookOpen className="w-8 h-8 text-[#71717A] mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-[#F4F4F0]">
              No custom posts in Firestore yet
            </h3>
            <p className="text-xs text-[#94A3B8] max-w-lg mx-auto leading-relaxed">
              The public /blog page currently displays 4 built-in starter posts so visitors always
              have useful Seattle scooter guides. Create your first post or import the 4 starter
              posts into Firestore so you can edit or replace them.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openNewPost('repair-job')}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create First Post
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Import 4 Starter Posts
            </button>
          </div>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-[18px] bg-[#131316] border border-white/10 p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#F4F4F0]">No posts match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setCategoryFilter('all');
              setSearchQuery('');
            }}
            className="text-xs font-semibold text-accent-soft underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => {
            const cover = resolveBlogCoverImage(post.coverImageUrl, post.coverImageAlt, post.title);
            const isDeleting = deletingId === post.id;
            const isToggling = togglingId === post.id;

            return (
              <div
                key={post.id}
                className="rounded-[16px] bg-[#131316] border border-white/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={cover.src}
                    alt={cover.alt}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 sm:w-24 sm:h-18 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#A1A1AA]">
                      <span
                        className={
                          post.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {post.status === 'published' ? 'PUBLISHED' : 'DRAFT'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-accent-soft">
                        {BLOG_CATEGORY_META[post.category].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBlogDate(post.publishedAt)}</span>
                      {(() => {
                        const stats = pageViewsByKey[buildPageViewKey('blog_post', post.slug)];
                        return (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#D4D4D8] tabular-nums">
                              <Eye className="w-3 h-3 text-[#E8452C]" aria-hidden="true" />
                              {formatViewCountLabel(stats?.views ?? 0)}
                              {(stats?.uniqueVisitors ?? 0) > 0 && (
                                <span className="text-[#71717A]">
                                  ({formatVisitorCountLabel(stats?.uniqueVisitors ?? 0)})
                                </span>
                              )}
                            </span>
                          </>
                        );
                      })()}
                      {post.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#F4F4F0]">
                            <Star className="w-3 h-3" aria-hidden="true" />
                            Featured
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-semibold text-[#F4F4F0] leading-snug">
                      {post.title}
                    </h3>

                    <p className="text-xs text-[#94A3B8] line-clamp-2">{post.summary}</p>

                    {(post.errorCodes.length > 0 || post.scooterModels.length > 0) && (
                      <div className="font-mono text-[11px] text-[#71717A] truncate">
                        {post.errorCodes.length > 0 && `Codes: ${post.errorCodes.join(', ')}`}
                        {post.errorCodes.length > 0 && post.scooterModels.length > 0 && ' · '}
                        {post.scooterModels.length > 0 && `Models: ${post.scooterModels.join(', ')}`}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditPost(post)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggleStatus(post)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isToggling ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {post.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>

                  {post.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/blog/${post.slug}`)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      View
                    </button>
                  )}

                  {confirmDeleteId === post.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDeletePost(post)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete post "${post.title}"`}
                      onClick={() => setConfirmDeleteId(post.id)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-white/12 hover:border-[#E8452C]/50 hover:text-[#FCA5A5] text-xs text-[#A1A1AA] inline-flex items-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
