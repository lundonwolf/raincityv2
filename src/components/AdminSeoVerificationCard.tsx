import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BadgeDollarSign,
  Check,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ADS_TXT_PRESETS,
  DEFAULT_ROBOTS_TXT,
  HEAD_VERIFICATION_PRESETS,
  MAX_ADS_TXT_LENGTH,
  MAX_HEAD_VERIFICATION_LENGTH,
  MAX_ROBOTS_TXT_LENGTH,
  ROBOTS_TXT_PRESETS,
  sanitizeAdsTxt,
  sanitizeRobotsTxt,
  validateAdsTxt,
  validateHeadVerificationInput,
  validateRobotsTxt,
  type SeoVerificationSettings,
} from '../utils/seoVerification';

interface AdminSeoVerificationCardProps {
  seoSettings: SeoVerificationSettings;
  onSaveSeoSettings: (next: SeoVerificationSettings) => Promise<void>;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content ? `${content}\n` : ''], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AdminSeoVerificationCard({
  seoSettings,
  onSaveSeoSettings,
}: AdminSeoVerificationCardProps) {
  const [headTags, setHeadTags] = useState(seoSettings.headVerificationTags);
  const [robotsTxt, setRobotsTxt] = useState(seoSettings.robotsTxt || DEFAULT_ROBOTS_TXT);
  const [adsTxt, setAdsTxt] = useState(seoSettings.adsTxt || '');
  const [saving, setSaving] = useState(false);
  const [headError, setHeadError] = useState('');
  const [robotsError, setRobotsError] = useState('');
  const [adsError, setAdsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setHeadTags(seoSettings.headVerificationTags);
    setRobotsTxt(seoSettings.robotsTxt || DEFAULT_ROBOTS_TXT);
    setAdsTxt(seoSettings.adsTxt || '');
  }, [seoSettings.headVerificationTags, seoSettings.robotsTxt, seoSettings.adsTxt]);

  const robotsValidation = validateRobotsTxt(robotsTxt);
  const adsValidation = validateAdsTxt(adsTxt);

  const appendHeadPreset = (snippet: string) => {
    setHeadError('');
    setHeadTags((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      if (trimmed.includes(snippet)) return prev;
      return `${trimmed}\n${snippet}`;
    });
  };

  const appendAdsPreset = (line: string) => {
    setAdsError('');
    setAdsTxt((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return line;
      if (trimmed.includes(line)) return prev;
      return `${trimmed}\n${line}`;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSavedNotice('');

    const headCheck = validateHeadVerificationInput(headTags);
    const robotsCheck = validateRobotsTxt(robotsTxt);
    const adsCheck = validateAdsTxt(adsTxt);
    setHeadError(headCheck.error ?? '');
    setRobotsError(robotsCheck.error ?? '');
    setAdsError(adsCheck.error ?? '');

    if (!headCheck.valid || !robotsCheck.valid || !adsCheck.valid) {
      return;
    }

    setSaving(true);
    try {
      await onSaveSeoSettings({
        headVerificationTags: headTags.trim(),
        robotsTxt: sanitizeRobotsTxt(robotsTxt) || DEFAULT_ROBOTS_TXT,
        adsTxt: sanitizeAdsTxt(adsTxt),
      });
      setSavedNotice('Saved <head> verification tags, robots.txt, and ads.txt live.');
      window.setTimeout(() => setSavedNotice(''), 4500);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Failed to save verification tags, robots.txt, and ads.txt.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[22px] bg-[#131316] border border-white/10 p-6 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="font-mono text-xs text-[#E8452C] flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            SITE VERIFICATION (&lt;HEAD&gt;), ROBOTS.TXT &amp; ADS.TXT
          </div>
          <h3 className="text-lg font-semibold text-[#F4F4F0]">
            Search &amp; AdSense Verification Tags, Crawler Rules &amp; Authorized Sellers
          </h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Tags saved here are injected directly into the server-rendered{' '}
            <code className="text-[#F4F4F0]">&lt;head&gt;</code> on public pages so Google AdSense,
            Search Console, and crawler verifiers detect them immediately (paused inside{' '}
            <code className="text-[#F4F4F0]">/admin</code>). Both{' '}
            <code className="text-[#F4F4F0]">/robots.txt</code> and{' '}
            <code className="text-[#F4F4F0]">/ads.txt</code> update live automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            /robots.txt
          </a>
          <a
            href="/ads.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[34px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            /ads.txt
          </a>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="rounded-[12px] bg-[#F4F4F0] text-[#121214] px-4 py-3 text-xs font-semibold flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#E8452C]" aria-hidden="true" />
          {savedNotice}
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-[12px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] px-4 py-3 text-xs"
        >
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: <head> Verification Tags */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="seo-head-verification-tags"
              className="text-xs font-semibold text-[#F4F4F0] flex items-center gap-1.5"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
              &lt;head&gt; Verification Meta &amp; Script Tags
            </label>
            <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
              {headTags.length.toLocaleString()} / {MAX_HEAD_VERIFICATION_LENGTH.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#A1A1AA] inline-flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3 text-[#E8452C]" aria-hidden="true" />
              INSERT:
            </span>
            {HEAD_VERIFICATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => appendHeadPreset(preset.snippet)}
                className="min-h-[28px] px-2.5 py-1 rounded-[7px] bg-[#1C1C21] border border-white/12 hover:border-[#E8452C] text-[11px] font-medium text-[#E4E4E7] cursor-pointer"
              >
                + {preset.label}
              </button>
            ))}
          </div>

          <textarea
            id="seo-head-verification-tags"
            rows={7}
            maxLength={MAX_HEAD_VERIFICATION_LENGTH}
            value={headTags}
            onChange={(e) => {
              setHeadTags(e.target.value);
              if (headError) setHeadError('');
            }}
            spellCheck={false}
            placeholder={'<meta name="google-adsense-account" content="ca-pub-XXXXXXXXXXXXXXXX" />\n<meta name="google-site-verification" content="YOUR_CODE" />'}
            className="w-full p-3 rounded-[12px] bg-[#09090B] text-[#F4F4F0] border border-white/15 focus:border-[#E8452C] focus:outline-none text-xs font-mono leading-relaxed placeholder:text-[#52525B]"
          />

          {headError ? (
            <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
              {headError}
            </p>
          ) : (
            <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
              Paste one or more <code className="text-[#E4E4E7]">&lt;meta&gt;</code>,{' '}
              <code className="text-[#E4E4E7]">&lt;link&gt;</code>, or{' '}
              <code className="text-[#E4E4E7]">&lt;script&gt;</code> tags provided by Google
              AdSense, Google Search Console, Bing, or Meta.
            </p>
          )}
        </div>

        {/* Right: robots.txt Editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="seo-robots-txt"
              className="text-xs font-semibold text-[#F4F4F0] flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
              robots.txt File Content
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile('robots.txt', sanitizeRobotsTxt(robotsTxt) || DEFAULT_ROBOTS_TXT)
                }
                className="text-[11px] font-medium text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                Download
              </button>
              <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                {robotsTxt.length.toLocaleString()} / {MAX_ROBOTS_TXT_LENGTH.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] text-[#A1A1AA] mr-1">PRESETS:</span>
            {ROBOTS_TXT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setRobotsTxt(preset.content);
                  setRobotsError('');
                }}
                className="min-h-[28px] px-2.5 py-1 rounded-[7px] bg-[#1C1C21] border border-white/12 hover:border-[#E8452C] text-[11px] font-medium text-[#E4E4E7] cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setRobotsTxt(DEFAULT_ROBOTS_TXT);
                setRobotsError('');
              }}
              className="min-h-[28px] px-2 py-1 rounded-[7px] text-[11px] text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>

          <textarea
            id="seo-robots-txt"
            rows={7}
            maxLength={MAX_ROBOTS_TXT_LENGTH}
            value={robotsTxt}
            onChange={(e) => {
              setRobotsTxt(e.target.value);
              if (robotsError) setRobotsError('');
            }}
            spellCheck={false}
            className="w-full p-3 rounded-[12px] bg-[#09090B] text-[#F4F4F0] border border-white/15 focus:border-[#E8452C] focus:outline-none text-xs font-mono leading-relaxed"
          />

          {robotsError && (
            <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
              {robotsError}
            </p>
          )}

          {robotsValidation.warnings.length > 0 && (
            <div className="rounded-[10px] bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200 space-y-1">
              {robotsValidation.warnings.map((warning) => (
                <p key={warning} className="flex items-start gap-1.5 leading-relaxed">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                  <span>{warning}</span>
                </p>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
            Served live at <code className="text-[#E4E4E7]">/robots.txt</code>. If Nginx serves
            static files from <code className="text-[#E4E4E7]">dist/</code> directly without
            proxying to Node, click Download above and place the file in your web root.
          </p>
        </div>
      </div>

      {/* Bottom: ads.txt Editor */}
      <div className="border-t border-white/10 pt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="seo-ads-txt"
            className="text-xs font-semibold text-[#F4F4F0] flex items-center gap-1.5"
          >
            <BadgeDollarSign className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
            ads.txt File Content (Authorized Digital Sellers)
          </label>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!adsTxt.trim()}
              onClick={() => downloadTextFile('ads.txt', sanitizeAdsTxt(adsTxt))}
              className="text-[11px] font-medium text-[#A1A1AA] hover:text-[#F4F4F0] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              Download ads.txt
            </button>
            <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
              {adsTxt.length.toLocaleString()} / {MAX_ADS_TXT_LENGTH.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] text-[#A1A1AA] inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3 h-3 text-[#E8452C]" aria-hidden="true" />
            INSERT:
          </span>
          {ADS_TXT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => appendAdsPreset(preset.content)}
              className="min-h-[28px] px-2.5 py-1 rounded-[7px] bg-[#1C1C21] border border-white/12 hover:border-[#E8452C] text-[11px] font-medium text-[#E4E4E7] cursor-pointer"
            >
              + {preset.label}
            </button>
          ))}
        </div>

        <textarea
          id="seo-ads-txt"
          rows={4}
          maxLength={MAX_ADS_TXT_LENGTH}
          value={adsTxt}
          onChange={(e) => {
            setAdsTxt(e.target.value);
            if (adsError) setAdsError('');
          }}
          spellCheck={false}
          placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
          className="w-full p-3 rounded-[12px] bg-[#09090B] text-[#F4F4F0] border border-white/15 focus:border-[#E8452C] focus:outline-none text-xs font-mono leading-relaxed placeholder:text-[#52525B]"
        />

        {adsError && (
          <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
            {adsError}
          </p>
        )}

        {adsValidation.warnings.length > 0 && (
          <div className="rounded-[10px] bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200 space-y-1">
            {adsValidation.warnings.map((warning) => (
              <p key={warning} className="flex items-start gap-1.5 leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                <span>{warning}</span>
              </p>
            ))}
          </div>
        )}

        <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
          Served live at <code className="text-[#E4E4E7]">/ads.txt</code> once saved (returns 404
          while empty). Copy the exact line from Google AdSense (using{' '}
          <code className="text-[#E4E4E7]">pub-...</code>, not{' '}
          <code className="text-[#E4E4E7]">ca-pub-...</code>), or click Download to place it in
          your Nginx <code className="text-[#E4E4E7]">dist/</code> root.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-5 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Verification, robots.txt & ads.txt'}
        </button>
      </div>
    </form>
  );
}
