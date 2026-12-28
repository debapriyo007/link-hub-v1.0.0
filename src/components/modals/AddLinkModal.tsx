import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Eye, RefreshCw, Trash2, AlertCircle } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { FavouriteIcon } from '@hugeicons/core-free-icons';
import {
  PiLinkSimpleDuotone,
  PiBookmarkSimpleDuotone,
  PiSparkleDuotone,
  PiImageDuotone,
} from 'react-icons/pi';
import { LinkItem, Category, ImageFocalPosition } from '../../types.ts';
import { getSecurityHeaders, sanitizeHttpUrl } from '../../firebase.ts';
import {
  normalizeUrl,
  extractDomain,
  formatCategoryName,
  getFaviconUrl,
} from '../../utils/vaultLogic.ts';
import {
  IMAGE_POSITION_OPTIONS,
  normalizeImagePosition,
  resolveImageObjectPositionClass,
  validateBookmarkImageUrl,
} from '../../utils/thumbnailUtils.ts';
import { playRetroClick, playRetroBeep, playRetroUnlockChime } from '../../utils/sound.ts';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { Chip } from '../ui/Chip.tsx';
import { CategoryIcon } from '../CategoryIcon.tsx';

interface AddLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (linkData: Partial<LinkItem>) => void;
  initialLink?: LinkItem | null;
  categories: Category[];
  activeCategorySlug: string;
}

type PreviewStatus = 'idle' | 'loading' | 'loaded' | 'error';

export const AddLinkModal: React.FC<AddLinkModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialLink,
  categories,
  activeCategorySlug,
}) => {
  const [url, setUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePosition, setImagePosition] = useState<ImageFocalPosition>('center');
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>('idle');
  const [previewDimensions, setPreviewDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [imageError, setImageError] = useState('');

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('study');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [currentTag, setCurrentTag] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  const previewImgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (initialLink) {
      setUrl(initialLink.url || '');
      const existingImg = (initialLink.imageUrl || '').trim();
      setImageUrl(existingImg);
      setImagePosition(normalizeImagePosition(initialLink.imagePosition));
      if (existingImg) {
        const validation = validateBookmarkImageUrl(existingImg);
        if (validation.valid && validation.normalized) {
          setPreviewImageUrl(validation.normalized);
          setPreviewStatus('loading');
        } else {
          setPreviewImageUrl('');
          setPreviewStatus('idle');
        }
      } else {
        setPreviewImageUrl('');
        setPreviewStatus('idle');
      }
      setTitle(initialLink.title || '');
      setCategorySlug(initialLink.categorySlug || 'study');
      setDescription(initialLink.description || '');
      setTags(initialLink.tags || []);
      setIsFavorite(initialLink.isFavorite || false);
    } else {
      setUrl('');
      setImageUrl('');
      setImagePosition('center');
      setPreviewImageUrl('');
      setPreviewStatus('idle');
      setTitle('');
      setCategorySlug(
        activeCategorySlug !== 'all' && activeCategorySlug !== 'starred'
          ? activeCategorySlug
          : categories[0]?.slug || 'study'
      );
      setDescription('');
      setTags([]);
      setIsFavorite(false);
    }
    setCurrentTag('');
    setError('');
    setImageError('');
    setPreviewDimensions(null);
    setIsAiGenerating(false);
  }, [initialLink, isOpen, activeCategorySlug, categories]);

  useEffect(() => {
    const img = previewImgRef.current;
    if (!img || !previewImageUrl || previewStatus !== 'loading') return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        setPreviewStatus('loaded');
        setPreviewDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        setImageError('');
      } else {
        setPreviewStatus('error');
        setPreviewDimensions(null);
        setImageError('Could not load an image from this URL. Check that it points directly to an image.');
      }
    }
  }, [previewImageUrl, previewStatus]);

  if (!isOpen) return null;

  const handleUrlBlur = () => {
    if (!url.trim()) return;
    const normalized = normalizeUrl(url);
    if (!title.trim()) {
      const domain = extractDomain(normalized);
      const parts = domain.split('.');
      const cleanName = parts[0] ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1) : domain;
      setTitle(`${cleanName} - Reference Link`);
    }
  };

  const handlePreviewImage = () => {
    const trimmed = imageUrl.trim();
    if (!trimmed) {
      setPreviewImageUrl('');
      setPreviewStatus('idle');
      setPreviewDimensions(null);
      setImageError('Paste an image URL first to preview.');
      playRetroBeep();
      return;
    }

    const validation = validateBookmarkImageUrl(trimmed);
    if (!validation.valid) {
      setPreviewImageUrl('');
      setPreviewStatus('error');
      setPreviewDimensions(null);
      setImageError(validation.error);
      playRetroBeep();
      return;
    }

    playRetroClick();
    setImageUrl(validation.normalized);
    setImageError('');
    setPreviewDimensions(null);
    if (previewImageUrl === validation.normalized && previewStatus === 'loaded') {
      // Force reload check if user clicks Preview again on same URL
      setPreviewStatus('loading');
    } else {
      setPreviewImageUrl(validation.normalized);
      setPreviewStatus('loading');
    }
  };

  const handleReplaceImage = () => {
    playRetroClick();
    const el = document.getElementById('bookmark-image-url-input') as HTMLInputElement | null;
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleRemoveImage = () => {
    playRetroClick();
    setImageUrl('');
    setImagePosition('center');
    setPreviewImageUrl('');
    setPreviewStatus('idle');
    setPreviewDimensions(null);
    setImageError('');
  };

  const handleAiGenerate = async () => {
    const cleanUrl = normalizeUrl(url);
    if (!cleanUrl) {
      setError('Paste a valid URL first to generate with AI.');
      playRetroBeep();
      return;
    }

    setError('');
    playRetroClick();
    setIsAiGenerating(true);

    try {
      const secHeaders = await getSecurityHeaders();
      const response = await fetch('/api/ai/link-metadata', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...secHeaders,
        },
        body: JSON.stringify({
          url: cleanUrl,
          categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.title) setTitle(String(data.title));
        if (data.description) setDescription(String(data.description));
        if (Array.isArray(data.tags) && data.tags.length > 0) {
          setTags((prev) =>
            Array.from(
              new Set([
                ...prev,
                ...data.tags.map((t: string) => String(t).toLowerCase().replace(/^#/, '').trim()),
              ])
            ).filter(Boolean)
          );
        }
        if (
          data.suggestedCategorySlug &&
          categories.some((c) => c.slug === data.suggestedCategorySlug)
        ) {
          setCategorySlug(data.suggestedCategorySlug);
        }
        playRetroUnlockChime();
        return;
      }

      if (response.status === 400 || response.status === 403 || response.status === 429) {
        const errPayload = await response.json().catch(() => ({}));
        setError(errPayload.error || 'Could not analyze that URL right now.');
        playRetroBeep();
        return;
      }
    } catch {
      // Fallback below if offline or route unreachable
    } finally {
      setIsAiGenerating(false);
    }

    // Client-side fallback synthesis
    const domain = extractDomain(cleanUrl);
    const brand = domain.split('.')[0] || 'Resource';
    const brandTitle = brand.charAt(0).toUpperCase() + brand.slice(1);
    setTitle(`${brandTitle} — Official Resource & Reference`);
    setDescription(
      `Curated bookmark and reference resource from ${domain} saved to your personal LINKHUB cloud vault.`
    );
    setTags((prev) => Array.from(new Set([...prev, brand.toLowerCase(), 'resource'])));
    playRetroUnlockChime();
  };

  const handleAddTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = currentTag.trim().toLowerCase().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setCurrentTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = normalizeUrl(url);
    if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
      setError('Please provide a valid HTTP or HTTPS URL.');
      playRetroBeep();
      return;
    }

    const imgValidation = validateBookmarkImageUrl(imageUrl);
    if (!imgValidation.valid) {
      setImageError(imgValidation.error);
      playRetroBeep();
      return;
    }

    const cleanTitle = title.trim() || extractDomain(cleanUrl) || cleanUrl;
    const pendingTag = currentTag.trim().toLowerCase().replace(/^#/, '');
    const finalTags =
      pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

    const sanitizedTargetUrl = sanitizeHttpUrl(cleanUrl);
    const shouldRefreshFavicon =
      !initialLink ||
      normalizeUrl(initialLink.url || '') !== cleanUrl ||
      !initialLink.faviconUrl;
    const resolvedFaviconUrl = shouldRefreshFavicon
      ? getFaviconUrl(sanitizedTargetUrl)
      : initialLink.faviconUrl;

    playRetroClick();
    onSave({
      url: sanitizedTargetUrl,
      title: cleanTitle,
      categorySlug: categorySlug || categories[0]?.slug || 'study',
      description: description.trim(),
      tags: finalTags,
      isFavorite,
      imageUrl: imgValidation.normalized,
      imagePosition: imgValidation.normalized ? imagePosition : 'center',
      faviconUrl: resolvedFaviconUrl,
    });
    onClose();
  };

  const hasPreviewPanel = Boolean(previewImageUrl) || previewStatus === 'error';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <ModalHeader onClose={onClose}>
        <span className="font-title font-bold text-zinc-900 dark:text-white tracking-tight text-sm">
          {initialLink ? 'Edit Bookmark' : 'Add Bookmark'}
        </span>
      </ModalHeader>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <ModalBody className="space-y-4">
          {/* 1. Destination URL (with AI Auto-Fill Button inside input) */}
          <Input
            label="Destination URL"
            type="text"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
            onBlur={handleUrlBlur}
            required
            autoFocus
            errorMessage={error}
            startContent={<PiLinkSimpleDuotone size={15} className="text-[#ff9000]" />}
            isClearable
            onClear={() => setUrl('')}
            endContent={
              <button
                type="button"
                onClick={handleAiGenerate}
                disabled={isAiGenerating}
                title="Generate Title, Description & Tags with AI"
                aria-label="Generate Title and Description with AI"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  url.trim()
                    ? 'bg-[#ff9000] hover:bg-[#ffa31a] text-black shadow-xs shadow-[#ff9000]/25'
                    : 'bg-[#ff9000]/15 hover:bg-[#ff9000]/25 text-[#ff9000] border border-[#ff9000]/35'
                }`}
              >
                {isAiGenerating ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <PiSparkleDuotone size={12} />
                )}
                <span>{isAiGenerating ? 'AI...' : 'AI'}</span>
              </button>
            }
          />

          {/* 2. Image URL (Optional) — Placed Directly Below Destination URL */}
          <div className="flex flex-col gap-2">
            <Input
              id="bookmark-image-url-input"
              label="Image URL (Optional)"
              type="text"
              placeholder="Paste image URL here..."
              value={imageUrl}
              onChange={(e) => {
                const next = e.target.value;
                setImageUrl(next);
                setImageError('');
                if (!next.trim()) {
                  setPreviewImageUrl('');
                  setPreviewStatus('idle');
                  setPreviewDimensions(null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handlePreviewImage();
                }
              }}
              errorMessage={imageError}
              startContent={
                <PiImageDuotone
                  size={16}
                  className={imageUrl.trim() ? 'text-[#ff9000]' : 'text-zinc-400'}
                />
              }
              isClearable
              onClear={handleRemoveImage}
              endContent={
                <button
                  type="button"
                  onClick={handlePreviewImage}
                  aria-label="Preview image URL"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                    imageUrl.trim()
                      ? 'bg-[#ff9000]/20 hover:bg-[#ff9000] text-[#b45309] dark:text-[#ff9000] hover:text-black border border-[#ff9000]/40'
                      : 'bg-black/[0.05] hover:bg-black/[0.1] text-zinc-700 border border-black/[0.1] dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:text-zinc-300 dark:border-white/[0.1]'
                  }`}
                >
                  {previewStatus === 'loading' ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Eye size={12} />
                  )}
                  <span>Preview</span>
                </button>
              }
            />

            {/* Live Image Preview Container (Uses the Exact User-Supplied Image URL) */}
            {hasPreviewPanel && (
              <div
                data-testid="image-url-preview-panel"
                className="rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-zinc-50 dark:bg-[#0c0d11] overflow-hidden"
              >
                {previewImageUrl && previewStatus !== 'error' && (
                  <div className="relative w-full h-36 sm:h-40 bg-zinc-200 dark:bg-[#141418] overflow-hidden">
                    {previewStatus === 'loading' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-100 dark:bg-[#141418] z-10">
                        <Loader2 size={20} className="animate-spin text-[#ff9000]" />
                        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                          Loading preview...
                        </span>
                      </div>
                    )}

                    <img
                      ref={previewImgRef}
                      src={previewImageUrl}
                      alt="Bookmark preview"
                      referrerPolicy="no-referrer"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth > 0) {
                          setPreviewStatus('loaded');
                          setPreviewDimensions({
                            width: img.naturalWidth,
                            height: img.naturalHeight,
                          });
                          setImageError('');
                        } else {
                          setPreviewStatus('error');
                          setPreviewDimensions(null);
                          setImageError(
                            'Could not load an image from this URL. Check that it points directly to an image.'
                          );
                        }
                      }}
                      onError={() => {
                        setPreviewStatus('error');
                        setPreviewDimensions(null);
                        setImageError(
                          'Could not load an image from this URL. Check that it points directly to an image.'
                        );
                      }}
                      className={`w-full h-full object-cover ${resolveImageObjectPositionClass(
                        imagePosition
                      )} transition-opacity duration-200 ${
                        previewStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 dark:from-[#0c0d11]/90 to-transparent"
                    />
                  </div>
                )}

                {previewStatus === 'error' && (
                  <div className="px-3.5 py-3 flex items-center gap-2.5 text-xs text-red-600 dark:text-red-400 bg-red-500/[0.08] dark:bg-red-500/[0.06] border-b border-black/[0.06] dark:border-white/[0.06]">
                    <AlertCircle size={15} className="shrink-0" />
                    <span className="flex-1 leading-snug">
                      {imageError || 'Image preview could not be loaded.'}
                    </span>
                  </div>
                )}

                {/* Focal Position + Replace / Remove Bar */}
                <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-zinc-100/90 dark:bg-[#0f1015] border-t border-black/[0.08] dark:border-white/[0.06]">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    {previewStatus === 'loaded' && (
                      <>
                        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mr-0.5">
                          Crop:
                        </span>
                        {IMAGE_POSITION_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              playRetroClick();
                              setImagePosition(opt.value);
                            }}
                            aria-pressed={imagePosition === opt.value}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              imagePosition === opt.value
                                ? 'bg-[#ff9000] text-black'
                                : 'bg-black/[0.06] text-zinc-700 hover:bg-black/[0.12] dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-white/[0.1]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                        {previewDimensions && (
                          <span className="font-mono text-[10.5px] text-zinc-500 ml-1 tabular-nums">
                            {previewDimensions.width}×{previewDimensions.height}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={handleReplaceImage}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-zinc-200/70 border border-black/[0.1] text-zinc-800 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:border-white/[0.09] text-[11px] font-semibold dark:text-zinc-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RefreshCw size={11} />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-[11px] font-semibold text-red-600 dark:text-red-400 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 size={11} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. Title / Name */}
          <Input
            label="Title / Name"
            type="text"
            placeholder="Enter bookmark title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            startContent={<PiBookmarkSimpleDuotone size={15} className="text-zinc-400" />}
          />

          {/* 4. Category selection grid */}
          <div className="flex flex-col gap-1.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Category</label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {categories.map((cat) => {
                const isSelected = categorySlug === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategorySlug(cat.slug)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#ff9000] bg-[#ff9000]/15 text-[#c26a00] dark:text-[#ff9000]'
                        : 'border-black/[0.08] bg-zinc-50 text-zinc-700 hover:bg-zinc-100 hover:border-black/[0.15] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:border-white/[0.15]'
                    }`}
                  >
                    <CategoryIcon
                      name={cat.icon || cat.slug}
                      size={13}
                      className={`shrink-0 ${isSelected ? 'text-[#ff9000]' : 'text-zinc-500 dark:text-zinc-400'}`}
                    />
                    <span className="truncate">{formatCategoryName(cat.name)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Description & Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a short note or click AI in the URL box..."
                className="w-full rounded-xl p-2.5 bg-zinc-50 dark:bg-white/[0.03] border border-black/[0.1] dark:border-white/[0.09] focus:border-[#ff9000] focus:ring-2 focus:ring-[#ff9000]/20 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all resize-none h-[78px]"
              />
            </div>

            <div className="flex flex-col gap-1.5 text-left justify-between">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Tags</label>
              <div className="flex flex-wrap gap-1.5 min-h-[26px] items-center">
                {tags.map((tag) => (
                  <Chip
                    key={tag}
                    size="sm"
                    variant="flat"
                    onClose={() => handleRemoveTag(tag)}
                    className="bg-zinc-100 text-zinc-700 border border-black/[0.09] dark:bg-white/[0.05] dark:text-zinc-300 dark:border-white/[0.09]"
                  >
                    #{tag}
                  </Chip>
                ))}
                {tags.length === 0 && (
                  <span className="text-[11px] text-zinc-500 italic">No tags added yet</span>
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  size="sm"
                  placeholder="Add tag..."
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  radius="xl"
                  variant="bordered"
                  color="primary"
                  onClick={() => handleAddTag()}
                  disabled={!currentTag.trim()}
                  className="!h-9 px-4 text-[13px] shrink-0"
                >
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* 6. Options: Favorite */}
          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.07] flex items-center justify-between gap-2.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="w-4 h-4 rounded text-[#ff9000] focus:ring-[#ff9000] accent-[#ff9000]"
              />
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <HugeiconsIcon
                  icon={FavouriteIcon}
                  size={14}
                  strokeWidth={2}
                  className="text-[#ff9000] [&_path]:fill-current"
                />
                Mark as Favorite
              </span>
            </label>
          </div>
        </ModalBody>

        <ModalFooter className="flex-nowrap">
          <Button
            type="button"
            size="md"
            radius="xl"
            variant="bordered"
            color="default"
            onClick={onClose}
            className="flex-1 sm:flex-initial min-w-[96px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="md"
            radius="xl"
            color="primary"
            variant="solid"
            className="flex-1 sm:flex-initial min-w-[140px] whitespace-nowrap"
          >
            {initialLink ? 'Update Bookmark' : 'Save to Vault'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
};

