import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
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
  DEFAULT_ROBOTS_TXT,
  HEAD_VERIFICATION_PRESETS,
  MAX_HEAD_VERIFICATION_LENGTH,
  MAX_ROBOTS_TXT_LENGTH,
  ROBOTS_TXT_PRESETS,
  sanitizeRobotsTxt,
  validateHeadVerificationInput,
  validateRobotsTxt,
  type SeoVerificationSettings,
} from '../utils/seoVerification';

interface AdminSeoVerificationCardProps {
  seoSettings: SeoVerificationSettings;
  onSaveSeoSettings: (next: SeoVerificationSettings) => Promise<void>;
}

export function AdminSeoVerificationCard({
  seoSettings,
  onSaveSeoSettings,
}: AdminSeoVerificationCardProps) {
  const [headTags, setHeadTags] = useState(seoSettings.headVerificationTags);
  const [robotsTxt, setRobotsTxt] = useState(seoSettings.robotsTxt || DEFAULT_ROBOTS_TXT);
  const [saving, setSaving] = useState(false);
  const [headError, setHeadError] = useState('');
  const [robotsError, setRobotsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setHeadTags(seoSettings.headVerificationTags);
    setRobotsTxt(seoSettings.robotsTxt || DEFAULT_ROBOTS_TXT);
  }, [seoSettings.headVerificationTags, seoSettings.robotsTxt]);

  const robotsValidation = validateRobotsTxt(robotsTxt);

  const appendHeadPreset = (snippet: string) => {
    setHeadError('');
    setHeadTags((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      if (trimmed.includes(snippet)) return prev;
      return `${trimmed}\n${snippet}`;
    });
  };

  const handleDownloadRobots = () => {
    const content = sanitizeRobotsTxt(robotsTxt) || DEFAULT_ROBOTS_TXT;
    const blob = new Blob([`${content}\n`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'robots.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSavedNotice('');

    const headCheck = validateHeadVerificationInput(headTags);
    const robotsCheck = validateRobotsTxt(robotsTxt);
    setHeadError(headCheck.error ?? '');
    setRobotsError(robotsCheck.error ?? '');

    if (!headCheck.valid || !robotsCheck.valid) {
      return;
    }

    setSaving(true);
    try {
      await onSaveSeoSettings({
        headVerificationTags: headTags.trim(),
        robotsTxt: sanitizeRobotsTxt(robotsTxt) || DEFAULT_ROBOTS_TXT,
      });
      setSavedNotice('Saved <head> verification tags and robots.txt live.');
      window.setTimeout(() => setSavedNotice(''), 4500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save verification tags and robots.txt.',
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
            SITE VERIFICATION (&lt;HEAD&gt;) &amp; ROBOTS.TXT
          </div>
          <h3 className="text-lg font-semibold text-[#F4F4F0]">
            Search &amp; AdSense Verification Tags + Crawler Rules
          </h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Tags saved here are injected directly into the server-rendered{' '}
            <code className="text-[#F4F4F0]">&lt;head&gt;</code> on public pages so Google AdSense,
            Search Console, and crawler verifiers detect them immediately (paused inside{' '}
            <code className="text-[#F4F4F0]">/admin</code>). Your{' '}
            <code className="text-[#F4F4F0]">/robots.txt</code> updates live automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View /robots.txt
          </a>
          <button
            type="button"
            onClick={handleDownloadRobots}
            className="min-h-[36px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download robots.txt
          </button>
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
            <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
              {robotsTxt.length.toLocaleString()} / {MAX_ROBOTS_TXT_LENGTH.toLocaleString()}
            </span>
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
            proxying <code className="text-[#E4E4E7]">/robots.txt</code> to Node, use Download
            above to drop the updated file into your web root.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-5 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Verification & robots.txt'}
        </button>
      </div>
    </form>
  );
}
