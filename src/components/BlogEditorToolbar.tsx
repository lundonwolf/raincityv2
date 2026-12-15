import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Bold,
  CheckSquare,
  ChevronDown,
  Code2,
  Columns2,
  FileCode2,
  FileText,
  FolderOpen,
  HelpCircle,
  Highlighter,
  Image as ImageIcon,
  Images,
  Info,
  Italic,
  Keyboard,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Loader2,
  Minus,
  MousePointerClick,
  Plus,
  Quote,
  ShieldAlert,
  SlidersHorizontal,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Trash2,
  Underline,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { BLOG_COVER_PRESET_SRC } from '../utils/blogCoverAssets';
import {
  buildGalleryMarkdown,
  buildMarkdownTable,
  buildPdfEmbedMarkdown,
  type GalleryDraftItem,
} from '../utils/blogEditorHelpers';
import { BLOG_COVER_PRESETS, type BlogCalloutVariant } from '../utils/blogUtils';
import {
  DEFAULT_PDF_EMBED_HEIGHT,
  formatPdfFilenameAsTitle,
  parseSafePdfEmbed,
} from '../utils/serverPdfCatalog';
import { ServerAssetPicker } from './ServerAssetPicker';
import { ServerPdfPicker } from './ServerPdfPicker';

type ActiveBuilder =
  | null
  | 'link'
  | 'table'
  | 'details'
  | 'gallery'
  | 'image'
  | 'callout'
  | 'video'
  | 'pdf'
  | 'button'
  | 'cheatsheet';

interface BlogEditorToolbarProps {
  onWrapInline: (prefix: string, suffix: string, placeholder: string) => void;
  onInsertBlock: (snippet: string) => void;
  onUploadImageFile: (file: File) => Promise<string | null>;
}

const TOOLBAR_BTN =
  'min-h-[32px] px-2 py-1 rounded-md border border-white/10 hover:border-white/25 hover:bg-white/10 text-[11px] font-medium text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0';

const TOOLBAR_BTN_ACTIVE =
  'min-h-[32px] px-2 py-1 rounded-md border border-accent bg-accent/20 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0';

export function BlogEditorToolbar({
  onWrapInline,
  onInsertBlock,
  onUploadImageFile,
}: BlogEditorToolbarProps) {
  const [activeBuilder, setActiveBuilder] = useState<ActiveBuilder>(null);

  // Link builder state
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  // Table builder state
  const [tableCols, setTableCols] = useState(4);
  const [tableRows, setTableRows] = useState(3);

  // Collapsible builder state
  const [detailsTitle, setDetailsTitle] = useState('');
  const [detailsOpenByDefault, setDetailsOpenByDefault] = useState(false);

  // Gallery builder state
  const [galleryCols, setGalleryCols] = useState<2 | 3>(3);
  const [galleryItems, setGalleryItems] = useState<GalleryDraftItem[]>([
    { url: 'preset:electrical', alt: 'Bench electrical inspection', caption: 'Initial diagnostic bench check' },
    { url: 'preset:brake', alt: 'Wheel and rotor check', caption: 'Post-repair alignment & torque check' },
  ]);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [showGalleryServerAssets, setShowGalleryServerAssets] = useState(true);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaUploadError, setMediaUploadError] = useState('');

  // Single image builder state
  const [singleImgUrl, setSingleImgUrl] = useState('preset:electrical');
  const [singleImgAlt, setSingleImgAlt] = useState('');
  const [singleImgCaption, setSingleImgCaption] = useState('');
  const [showSingleServerAssets, setShowSingleServerAssets] = useState(true);

  // Callout builder state
  const [calloutVariant, setCalloutVariant] = useState<BlogCalloutVariant>('tip');
  const [calloutTitle, setCalloutTitle] = useState('');

  // Video builder state
  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');

  // PDF builder state
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfHeight, setPdfHeight] = useState<number>(DEFAULT_PDF_EMBED_HEIGHT);
  const [pdfError, setPdfError] = useState('');
  const [showPdfServerPicker, setShowPdfServerPicker] = useState(true);

  // Button builder state
  const [buttonLabel, setButtonLabel] = useState('Book Mobile Repair');
  const [buttonHref, setButtonHref] = useState('/book');

  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const singleImgFileRef = useRef<HTMLInputElement | null>(null);

  const toggleBuilder = (next: Exclude<ActiveBuilder, null>) => {
    setActiveBuilder((prev) => (prev === next ? null : next));
  };

  const handleGalleryFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.currentTarget;
    const files = Array.from(inputEl.files ?? []);
    if (files.length === 0) return;

    setUploadingMedia(true);
    setMediaUploadError('');
    try {
      let failedCount = 0;
      for (const file of files.slice(0, 6)) {
        const uploadedUrl = await onUploadImageFile(file);
        if (uploadedUrl) {
          const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
          setGalleryItems((prev) => [
            ...prev,
            { url: uploadedUrl, alt: cleanName || 'Workshop photo', caption: '' },
          ]);
        } else {
          failedCount += 1;
        }
      }
      if (failedCount > 0) {
        setMediaUploadError('Photo upload failed — see the red error message above or below for details.');
      }
    } finally {
      inputEl.value = '';
      setUploadingMedia(false);
    }
  };

  const handleSingleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setMediaUploadError('');
    try {
      const uploadedUrl = await onUploadImageFile(file);
      if (uploadedUrl) {
        setSingleImgUrl(uploadedUrl);
        if (!singleImgAlt.trim()) {
          setSingleImgAlt(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
        }
      } else {
        setMediaUploadError('Photo upload failed — see the red error message above or below for details.');
      }
    } finally {
      inputEl.value = '';
      setUploadingMedia(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#0A0C10] border border-white/12 p-2.5 space-y-2">
      {/* Row 1: Text Style & Headings */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          title="Bold (Ctrl/Cmd+B)"
          aria-label="Bold"
          onClick={() => onWrapInline('**', '**', 'bold text')}
          className={TOOLBAR_BTN}
        >
          <Bold className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Bold</span>
        </button>
        <button
          type="button"
          title="Italic (Ctrl/Cmd+I)"
          aria-label="Italic"
          onClick={() => onWrapInline('*', '*', 'italic text')}
          className={TOOLBAR_BTN}
        >
          <Italic className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Italic</span>
        </button>
        <button
          type="button"
          title="Underline (Ctrl/Cmd+U)"
          aria-label="Underline"
          onClick={() => onWrapInline('++', '++', 'underlined text')}
          className={TOOLBAR_BTN}
        >
          <Underline className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Underline</span>
        </button>
        <button
          type="button"
          title="Strikethrough"
          aria-label="Strikethrough"
          onClick={() => onWrapInline('~~', '~~', 'crossed out')}
          className={TOOLBAR_BTN}
        >
          <Strikethrough className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          title="Highlight text"
          aria-label="Highlight"
          onClick={() => onWrapInline('==', '==', 'key detail')}
          className={TOOLBAR_BTN}
        >
          <Highlighter className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Highlight</span>
        </button>

        <span className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          title="Inline fault code or value"
          aria-label="Inline code"
          onClick={() => onWrapInline('`', '`', 'E14')}
          className={TOOLBAR_BTN}
        >
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Code</span>
        </button>
        <button
          type="button"
          title="Hardware button / key combo (e.g. Throttle + Power)"
          aria-label="Button combo keycap"
          onClick={() => onWrapInline('[[', ']]', 'Power + Brake')}
          className={TOOLBAR_BTN}
        >
          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Key</span>
        </button>
        <button
          type="button"
          title="Superscript (e.g. mm^2^)"
          aria-label="Superscript"
          onClick={() => onWrapInline('^', '^', '2')}
          className={TOOLBAR_BTN}
        >
          <Superscript className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          title="Subscript (e.g. H~2~O)"
          aria-label="Subscript"
          onClick={() => onWrapInline('~', '~', '2')}
          className={TOOLBAR_BTN}
        >
          <Subscript className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'link'}
          onClick={() => toggleBuilder('link')}
          className={activeBuilder === 'link' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Link</span>
        </button>

        <span className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onInsertBlock('## Section Heading')}
          className={`${TOOLBAR_BTN} font-mono`}
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => onInsertBlock('### Subheading')}
          className={`${TOOLBAR_BTN} font-mono`}
        >
          H3
        </button>
        <button
          type="button"
          onClick={() => onInsertBlock('#### Minor Heading')}
          className={`${TOOLBAR_BTN} font-mono`}
        >
          H4
        </button>
      </div>

      {/* Row 2: Rich Blocks (Lists, Tables, Collapsible, Galleries, Callouts, Specs, Media) */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-white/8">
        <button
          type="button"
          onClick={() => onInsertBlock('- First point\n- Second point')}
          className={TOOLBAR_BTN}
        >
          <List className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Bullets</span>
        </button>
        <button
          type="button"
          onClick={() => onInsertBlock('1. First step\n2. Second step\n3. Third step')}
          className={TOOLBAR_BTN}
        >
          <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Steps</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onInsertBlock(
              '- [x] Disconnect main battery lead\n- [ ] Inspect connectors for moisture\n- [ ] Verify torque & road-test',
            )
          }
          className={TOOLBAR_BTN}
        >
          <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Checklist</span>
        </button>

        <span className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          aria-expanded={activeBuilder === 'table'}
          onClick={() => toggleBuilder('table')}
          className={activeBuilder === 'table' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Table</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'details'}
          onClick={() => toggleBuilder('details')}
          className={activeBuilder === 'details' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Collapsible</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'gallery'}
          onClick={() => toggleBuilder('gallery')}
          className={activeBuilder === 'gallery' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <Images className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Gallery</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'image'}
          onClick={() => toggleBuilder('image')}
          className={activeBuilder === 'image' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Photo</span>
        </button>

        <span className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          aria-expanded={activeBuilder === 'callout'}
          onClick={() => toggleBuilder('callout')}
          className={activeBuilder === 'callout' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <Quote className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Callout</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onInsertBlock(
              ':::columns\n### Before Repair\n- Old worn component\n- Failing under load\n|||\n### After Repair\n- Installed upgraded part\n- Tested at full load\n:::',
            )
          }
          className={TOOLBAR_BTN}
        >
          <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>2-Col</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onInsertBlock(
              ':::specs\nScooter :: Ninebot Max G30P\nTire PSI :: 48 PSI\nAxle Torque :: 30 Nm\nService Time :: 45 min\n:::',
            )
          }
          className={TOOLBAR_BTN}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Specs</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onInsertBlock(
              '```wiring\nRed / Black (XT60)   -> Main Battery Pack\n5-Pin White JST      -> Motor Hall (+5V, GND, Ha, Hb, Hc)\n```',
            )
          }
          className={TOOLBAR_BTN}
        >
          <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Pinout</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'video'}
          onClick={() => toggleBuilder('video')}
          className={activeBuilder === 'video' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <Video className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Video</span>
        </button>
        <button
          type="button"
          data-testid="toolbar-pdf-btn"
          aria-expanded={activeBuilder === 'pdf'}
          onClick={() => {
            setPdfError('');
            toggleBuilder('pdf');
          }}
          className={activeBuilder === 'pdf' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>PDF</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'button'}
          onClick={() => toggleBuilder('button')}
          className={activeBuilder === 'button' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Button</span>
        </button>
        <button
          type="button"
          onClick={() => onInsertBlock('[toc]')}
          className={TOOLBAR_BTN}
        >
          <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
          <span>TOC</span>
        </button>
        <button
          type="button"
          onClick={() => onInsertBlock('---')}
          className={TOOLBAR_BTN}
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Divider</span>
        </button>
        <button
          type="button"
          aria-expanded={activeBuilder === 'cheatsheet'}
          onClick={() => toggleBuilder('cheatsheet')}
          className={activeBuilder === 'cheatsheet' ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
        >
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Guide</span>
        </button>
      </div>

      {/* Inline Builders Drawer */}
      {activeBuilder === 'link' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">Insert Link</span>
            <button
              type="button"
              aria-label="Close link builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="Link text (e.g. Official G30 Manual)"
              className="sm:col-span-5 min-h-[36px] px-3 py-1.5 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://... or /book or /pricing"
              className="sm:col-span-5 min-h-[36px] px-3 py-1.5 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => {
                const label = linkLabel.trim() || 'View Reference';
                const href = linkUrl.trim() || '/book';
                onWrapInline(`[`, `](${href})`, label);
                setLinkLabel('');
                setLinkUrl('');
                setActiveBuilder(null);
              }}
              className="sm:col-span-2 min-h-[36px] px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'table' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">Insert Table</span>
            <button
              type="button"
              aria-label="Close table builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-[#94A3B8]">Quick Presets:</span>
            {(
              [
                ['error-codes', 'Error Codes Table'],
                ['torque-specs', 'Torque Specs Table'],
                ['parts-cost', 'Parts & Pricing Table'],
              ] as const
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => {
                  onInsertBlock(buildMarkdownTable(4, 3, presetKey));
                  setActiveBuilder(null);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10 text-xs text-[#E2E8F0] cursor-pointer"
              >
                + {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <span>Columns</span>
              <select
                value={tableCols}
                onChange={(e) => setTableCols(Number(e.target.value))}
                className="min-h-[34px] px-2 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white"
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <span>Rows</span>
              <select
                value={tableRows}
                onChange={(e) => setTableRows(Number(e.target.value))}
                className="min-h-[34px] px-2 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white"
              >
                {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                onInsertBlock(buildMarkdownTable(tableCols, tableRows, 'blank'));
                setActiveBuilder(null);
              }}
              className="min-h-[34px] px-3.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert {tableCols}×{tableRows} Table
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'details' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Insert Collapsible List / Accordion
            </span>
            <button
              type="button"
              aria-label="Close collapsible builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={detailsTitle}
              onChange={(e) => setDetailsTitle(e.target.value)}
              placeholder="Dropdown title (e.g. Step-by-step E14 wiring check)"
              className="flex-1 min-w-[220px] min-h-[36px] px-3 py-1.5 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={detailsOpenByDefault}
                onChange={(e) => setDetailsOpenByDefault(e.target.checked)}
                className="w-4 h-4 accent-[var(--cockpit-accent)]"
              />
              <span>Open by default</span>
            </label>
            <button
              type="button"
              onClick={() => {
                const heading = detailsTitle.trim() || 'Click to expand troubleshooting steps';
                const tag = detailsOpenByDefault ? ':::details[open]' : ':::details';
                onInsertBlock(
                  `${tag} ${heading}\n- First hidden detail or step\n- Second detail (tables, checklists, and images work inside too!)\n:::`,
                );
                setDetailsTitle('');
                setDetailsOpenByDefault(false);
                setActiveBuilder(null);
              }}
              className="min-h-[36px] px-3.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert Collapsible
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'gallery' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Photo Gallery Builder ({galleryItems.length}{' '}
              {galleryItems.length === 1 ? 'photo' : 'photos'})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Gallery columns"
                value={galleryCols}
                onChange={(e) => setGalleryCols(Number(e.target.value) === 2 ? 2 : 3)}
                className="min-h-[32px] px-2 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white"
              >
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
              </select>
              <button
                type="button"
                onClick={() => setShowGalleryServerAssets((prev) => !prev)}
                aria-expanded={showGalleryServerAssets}
                className={`min-h-[32px] px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showGalleryServerAssets
                    ? 'bg-accent border-accent text-white'
                    : 'border-white/15 hover:bg-white/10 text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Server Assets
              </button>
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={() => galleryFileRef.current?.click()}
                className="min-h-[32px] px-2.5 rounded-md border border-white/15 hover:bg-white/10 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {uploadingMedia ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Upload Photos
              </button>
              <button
                type="button"
                aria-label="Close gallery builder"
                onClick={() => setActiveBuilder(null)}
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {mediaUploadError && (
            <p role="alert" className="text-xs text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
              {mediaUploadError}
            </p>
          )}

          {showGalleryServerAssets && (
            <ServerAssetPicker
              theme="dark"
              compact
              actionHint="Click any photo to append it to this gallery"
              onSelect={(asset) => {
                const cleanName = asset.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                setGalleryItems((prev) => [
                  ...prev,
                  { url: asset.url, alt: cleanName || 'Workshop photo', caption: '' },
                ]);
              }}
            />
          )}

          {/* Quick-add built-in workshop photos */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-[#94A3B8]">
              Click any built-in workshop photo to add it:
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {BLOG_COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setGalleryItems((prev) => [
                      ...prev,
                      { url: preset.id, alt: preset.defaultAlt, caption: preset.label },
                    ])
                  }
                  className="rounded-md overflow-hidden border border-white/10 hover:border-accent text-left cursor-pointer"
                >
                  <img
                    src={BLOG_COVER_PRESET_SRC[preset.id]}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-10 object-cover"
                  />
                  <div className="px-1 py-0.5 bg-[#0A0C10] text-[9px] text-[#CBD5E1] truncate">
                    + {preset.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Or paste an image URL */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Or paste photo path/URL (/assets/..., /uploads/..., or https://...)"
              className="flex-1 min-h-[34px] px-3 py-1 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => {
                const clean = galleryUrlInput.trim();
                if (!clean) return;
                setGalleryItems((prev) => [
                  ...prev,
                  { url: clean, alt: 'Workshop photo', caption: '' },
                ]);
                setGalleryUrlInput('');
              }}
              className="min-h-[34px] px-3 rounded-md border border-white/15 hover:bg-white/10 text-xs text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add URL
            </button>
          </div>

          {/* Current gallery queue */}
          {galleryItems.length > 0 && (
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {galleryItems.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 rounded-md bg-[#0A0C10] border border-white/10"
                >
                  <span className="font-mono text-[11px] text-[#94A3B8] w-5 shrink-0">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.caption}
                    onChange={(e) =>
                      setGalleryItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, caption: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Photo caption (shown below thumbnail & in lightbox)"
                    className="flex-1 min-w-[160px] min-h-[30px] px-2.5 rounded bg-[#13161E] border border-white/10 text-xs text-white focus:outline-none focus:border-accent"
                  />
                  <span className="font-mono text-[10px] text-[#64748B] truncate max-w-[140px]">
                    {item.url}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={() =>
                      setGalleryItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="min-w-[28px] min-h-[28px] rounded hover:bg-rose-500/20 text-[#94A3B8] hover:text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={galleryItems.length === 0}
              onClick={() => {
                const md = buildGalleryMarkdown(galleryItems, galleryCols);
                if (md) onInsertBlock(md);
                setActiveBuilder(null);
              }}
              className="min-h-[36px] px-4 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Insert {galleryItems.length}-Photo Gallery
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'image' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F8FAFC]">Insert Single Photo</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSingleServerAssets((prev) => !prev)}
                aria-expanded={showSingleServerAssets}
                className={`min-h-[30px] px-2.5 rounded-md border text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showSingleServerAssets
                    ? 'bg-accent border-accent text-white font-medium'
                    : 'border-white/15 hover:bg-white/10 text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Server Assets
              </button>
              <input
                ref={singleImgFileRef}
                type="file"
                accept="image/*"
                onChange={handleSingleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingMedia}
                onClick={() => singleImgFileRef.current?.click()}
                className="min-h-[30px] px-2.5 rounded-md border border-white/15 hover:bg-white/10 text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {uploadingMedia ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Upload Photo
              </button>
              <button
                type="button"
                aria-label="Close photo builder"
                onClick={() => setActiveBuilder(null)}
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          {mediaUploadError && (
            <p role="alert" className="text-xs text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
              {mediaUploadError}
            </p>
          )}
          {showSingleServerAssets && (
            <ServerAssetPicker
              theme="dark"
              compact
              selectedUrl={singleImgUrl}
              actionHint="Click any photo to fill the image path below"
              onSelect={(asset) => {
                const cleanName = asset.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                setSingleImgUrl(asset.url);
                setSingleImgAlt((prev) => (prev.trim() ? prev : cleanName || 'Workshop photo'));
              }}
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={singleImgUrl}
              onChange={(e) => setSingleImgUrl(e.target.value)}
              placeholder="/assets/my-photo.jpg, preset:electrical, or https://..."
              className="sm:col-span-4 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={singleImgAlt}
              onChange={(e) => setSingleImgAlt(e.target.value)}
              placeholder="Alt description"
              className="sm:col-span-3 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={singleImgCaption}
              onChange={(e) => setSingleImgCaption(e.target.value)}
              placeholder="Optional caption"
              className="sm:col-span-3 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => {
                const url = singleImgUrl.trim();
                if (!url) return;
                const alt = (singleImgAlt.trim() || 'Workshop photo').replace(/[\[\]]/g, '');
                const cap = singleImgCaption.trim().replace(/"/g, "'");
                onInsertBlock(cap ? `![${alt}](${url} "${cap}")` : `![${alt}](${url})`);
                setSingleImgCaption('');
                setActiveBuilder(null);
              }}
              className="sm:col-span-2 min-h-[36px] px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'callout' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">Insert Callout / Alert Box</span>
            <button
              type="button"
              aria-label="Close callout builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['note', 'Info Note', Info],
                ['tip', 'Shop Tip', Lightbulb],
                ['warning', 'Caution', AlertTriangle],
                ['danger', 'Safety Alert', ShieldAlert],
                ['quote', 'Quote', Quote],
              ] as const
            ).map(([variant, label, Icon]) => (
              <button
                key={variant}
                type="button"
                onClick={() => setCalloutVariant(variant)}
                className={calloutVariant === variant ? TOOLBAR_BTN_ACTIVE : TOOLBAR_BTN}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {calloutVariant !== 'quote' && (
              <input
                type="text"
                value={calloutTitle}
                onChange={(e) => setCalloutTitle(e.target.value)}
                placeholder="Optional heading (e.g. Battery Safety Check)"
                className="flex-1 min-w-[200px] min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
              />
            )}
            <button
              type="button"
              onClick={() => {
                if (calloutVariant === 'quote') {
                  onInsertBlock('> Shop Note: Write your highlighted quote or note here.');
                } else {
                  const titlePart = calloutTitle.trim() ? ` ${calloutTitle.trim()}` : '';
                  onInsertBlock(
                    `:::${calloutVariant}${titlePart}\nWrite your callout details here.\n:::`,
                  );
                }
                setCalloutTitle('');
                setActiveBuilder(null);
              }}
              className="min-h-[36px] px-4 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert Callout
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'video' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Embed YouTube or Vimeo Video
            </span>
            <button
              type="button"
              aria-label="Close video builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="sm:col-span-6 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={videoCaption}
              onChange={(e) => setVideoCaption(e.target.value)}
              placeholder="Optional video caption"
              className="sm:col-span-4 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => {
                const url = videoUrl.trim();
                if (!url) return;
                const cap = videoCaption.trim();
                onInsertBlock(cap ? `:::video ${url} | ${cap} :::` : `:::video ${url} :::`);
                setVideoUrl('');
                setVideoCaption('');
                setActiveBuilder(null);
              }}
              className="sm:col-span-2 min-h-[36px] px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'pdf' && (
        <div
          data-testid="blog-pdf-builder"
          className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Embed PDF Document (Server PDF, Direct URL, or Google Drive)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPdfServerPicker((prev) => !prev)}
                aria-expanded={showPdfServerPicker}
                className={`min-h-[30px] px-2.5 rounded-md border text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showPdfServerPicker
                    ? 'bg-accent border-accent text-white font-medium'
                    : 'border-white/15 hover:bg-white/10 text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Server PDFs
              </button>
              <button
                type="button"
                aria-label="Close PDF builder"
                onClick={() => setActiveBuilder(null)}
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {showPdfServerPicker && (
            <ServerPdfPicker
              compact
              selectedUrl={pdfUrl}
              actionHint="Click any server PDF below to fill the embed path"
              onSelect={(selectedPdf) => {
                setPdfUrl(selectedPdf.url);
                setPdfTitle((prev) =>
                  prev.trim() ? prev : formatPdfFilenameAsTitle(selectedPdf.name),
                );
                setPdfError('');
              }}
            />
          )}

          {pdfError && (
            <p
              role="alert"
              className="text-xs text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5"
            >
              {pdfError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={pdfUrl}
              onChange={(e) => {
                setPdfUrl(e.target.value);
                if (pdfError) setPdfError('');
              }}
              placeholder="/assets/manual.pdf, https://...pdf, or Google Drive share link"
              className="sm:col-span-5 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              placeholder="Document title (e.g. Ninebot G30 Service Manual)"
              className="sm:col-span-3 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <select
              aria-label="PDF viewer height"
              value={pdfHeight}
              onChange={(e) => setPdfHeight(Number(e.target.value))}
              className="sm:col-span-2 min-h-[36px] px-2.5 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            >
              <option value={460}>Compact (460px)</option>
              <option value={640}>Standard (640px)</option>
              <option value={860}>Tall (860px)</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const candidate = pdfUrl.trim();
                if (!candidate) {
                  setPdfError('Select a server PDF above or paste a PDF / Google Drive URL first.');
                  return;
                }
                const validated = parseSafePdfEmbed(candidate, pdfTitle, pdfHeight);
                if (!validated) {
                  setPdfError(
                    'Enter a valid /assets/..., /pdfs/..., /docs/..., /uploads/... PDF path or an https:// URL.',
                  );
                  return;
                }
                const snippet = buildPdfEmbedMarkdown(
                  validated.url,
                  pdfTitle.trim() || validated.title,
                  pdfHeight,
                );
                if (snippet) {
                  onInsertBlock(snippet);
                  setPdfUrl('');
                  setPdfTitle('');
                  setPdfHeight(DEFAULT_PDF_EMBED_HEIGHT);
                  setPdfError('');
                  setActiveBuilder(null);
                }
              }}
              className="sm:col-span-2 min-h-[36px] px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Insert PDF
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'button' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Insert Action / Manual Download Button
            </span>
            <button
              type="button"
              aria-label="Close button builder"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={buttonLabel}
              onChange={(e) => setButtonLabel(e.target.value)}
              placeholder="Button label"
              className="sm:col-span-5 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 text-xs text-white focus:outline-none focus:border-accent"
            />
            <input
              type="text"
              value={buttonHref}
              onChange={(e) => setButtonHref(e.target.value)}
              placeholder="/book or https://manual.pdf"
              className="sm:col-span-5 min-h-[36px] px-3 rounded-md bg-[#0A0C10] border border-white/15 font-mono text-xs text-white focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => {
                const label = buttonLabel.trim() || 'Book Mobile Repair';
                const href = buttonHref.trim() || '/book';
                onInsertBlock(`:::button [${label}](${href}) :::`);
                setActiveBuilder(null);
              }}
              className="sm:col-span-2 min-h-[36px] px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Insert
            </button>
          </div>
        </div>
      )}

      {activeBuilder === 'cheatsheet' && (
        <div className="rounded-lg bg-[#13161E] border border-white/12 p-3.5 space-y-2 text-[11px] text-[#CBD5E1]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F8FAFC]">
              Formatting Syntax Quick Reference
            </span>
            <button
              type="button"
              aria-label="Close syntax reference"
              onClick={() => setActiveBuilder(null)}
              className="text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 font-mono">
            <div><span className="text-accent-soft">**bold**</span> · *italic* · ++underline++</div>
            <div><span className="text-accent-soft">~~strike~~</span> · ==highlight== · `E14`</div>
            <div><span className="text-accent-soft">[[Power]]</span> keycap · ^sup^ · ~sub~</div>
            <div><span className="text-accent-soft">[Label](url)</span> inline link</div>
            <div><span className="text-accent-soft">- [ ] Task</span> interactive checklist</div>
            <div><span className="text-accent-soft">| Col | Col |</span> pipe table</div>
            <div><span className="text-accent-soft">:::details Title ... :::</span> collapsible</div>
            <div><span className="text-accent-soft">:::gallery[3] ... :::</span> photo grid</div>
            <div><span className="text-accent-soft">:::columns ... ||| ... :::</span> 2-col</div>
            <div><span className="text-accent-soft">:::specs Key :: Val :::</span> spec bar</div>
            <div><span className="text-accent-soft">:::tip / warning / danger</span> callouts</div>
            <div><span className="text-accent-soft">:::pdf /assets/doc.pdf | Title :::</span> embed PDF</div>
            <div><span className="text-accent-soft">[toc]</span> jump links · <span className="text-accent-soft">---</span> divider</div>
          </div>
        </div>
      )}
    </div>
  );
}
