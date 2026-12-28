import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Download, Share2 } from 'lucide-react';
import { Category, LinkItem } from '../../types.ts';
import { extractDomain } from '../../utils/vaultLogic.ts';
import {
  createServerCategoryShare,
  encodeCategorySharePayload,
} from '../../utils/categoryShare.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { GlassSelect } from '../ui/GlassSelect.tsx';

interface ShareQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  links: LinkItem[];
  initialCategorySlug?: string;
  singleLink?: LinkItem | null;
  onShowToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const ShareQrModal: React.FC<ShareQrModalProps> = ({
  isOpen,
  onClose,
  categories,
  links,
  initialCategorySlug,
  singleLink = null,
  onShowToast,
}) => {
  const isSingleLinkMode = Boolean(singleLink);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wasOpenRef = useRef(false);
  const copyCodeTimerRef = useRef<number | null>(null);
  const copyUrlTimerRef = useRef<number | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [serverShare, setServerShare] = useState<{
    shortCode: string;
    shareUrl: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    return () => {
      if (copyCodeTimerRef.current) window.clearTimeout(copyCodeTimerRef.current);
      if (copyUrlTimerRef.current) window.clearTimeout(copyUrlTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) return;
    if (!justOpened) return;

    if (
      initialCategorySlug &&
      initialCategorySlug !== 'starred' &&
      (initialCategorySlug === 'all' || categories.some((c) => c.slug === initialCategorySlug))
    ) {
      setSelectedSlug(initialCategorySlug);
    } else if (categories.length > 0) {
      setSelectedSlug(categories[0].slug);
    } else {
      setSelectedSlug('all');
    }
    setServerShare(null);
    setCopiedCode(false);
    setCopiedUrl(false);
  }, [isOpen, initialCategorySlug, categories]);

  const activeCategoryMeta = useMemo(() => {
    if (singleLink) {
      const found = categories.find((c) => c.slug === singleLink.categorySlug);
      return {
        name: singleLink.title || 'Shared Bookmark',
        slug: found?.slug || singleLink.categorySlug || 'shared-link',
        icon: found?.icon || 'link',
        color: found?.color || '#ff9000',
      };
    }
    if (selectedSlug === 'all') {
      return {
        name: 'All Vault Bookmarks',
        slug: 'all',
        icon: 'folder',
        color: '#ff9000',
      };
    }
    const found = categories.find((c) => c.slug === selectedSlug);
    return (
      found || {
        name: 'Shared Collection',
        slug: selectedSlug,
        icon: 'folder',
        color: '#ff9000',
      }
    );
  }, [singleLink, selectedSlug, categories]);

  const categoryLinks = useMemo(() => {
    if (singleLink) return [singleLink];
    if (selectedSlug === 'all') return links;
    return links.filter((l) => l.categorySlug === selectedSlug);
  }, [singleLink, selectedSlug, links]);

  const shareContentKey = useMemo(() => {
    const linksSig = categoryLinks.map((l) => `${l.id}:${l.url}:${l.title}`).join('|');
    return `${isSingleLinkMode ? 'single' : 'cat'}::${activeCategoryMeta.slug}::${activeCategoryMeta.name}::${activeCategoryMeta.icon || ''}::${activeCategoryMeta.color || ''}::${linksSig}`;
  }, [isSingleLinkMode, activeCategoryMeta, categoryLinks]);

  const portableShare = useMemo(() => {
    return encodeCategorySharePayload(activeCategoryMeta, categoryLinks);
    // Recompute only when the actual shared category or its bookmark items change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareContentKey]);

  // Register a short-code cloud share in the background so the short code & QR work across devices
  useEffect(() => {
    if (!isOpen || categoryLinks.length === 0) {
      setServerShare(null);
      return;
    }

    let cancelled = false;
    setServerShare(null);

    void createServerCategoryShare({
      category: activeCategoryMeta,
      links: categoryLinks,
      shortCode: portableShare.shareCode,
      ttlHours: 24 * 7,
    })
      .then((created) => {
        if (!cancelled) {
          setServerShare({
            shortCode: created.shortCode,
            shareUrl: created.shareUrl,
          });
        }
      })
      .catch(() => {
        // Offline / E2E sessions gracefully use the local short-code registry & portable QR URL
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, shareContentKey, portableShare.shareCode]);

  const activeShareCode = serverShare?.shortCode || portableShare.shareCode;
  const activeShareUrl = serverShare?.shareUrl || portableShare.shareUrl;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!isOpen || !canvas) return;

    QRCode.toCanvas(
      canvas,
      activeShareUrl,
      {
        width: 148,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#09090b',
          light: '#ffffff',
        },
      },
      (error) => {
        // Keep CSS dimensions fixed at 148x148 regardless of QR version density
        canvas.style.width = '148px';
        canvas.style.height = '148px';
        if (error) console.error('QR render error:', error);
      }
    );
  }, [isOpen, activeShareUrl]);

  if (!isOpen) return null;

  const selectOptions = [
    ...categories.map((cat) => {
      const count = links.filter((l) => l.categorySlug === cat.slug).length;
      return {
        value: cat.slug,
        label: `${cat.name} (${count} link${count === 1 ? '' : 's'})`,
      };
    }),
    {
      value: 'all',
      label: `All Bookmarks (${links.length} link${links.length === 1 ? '' : 's'})`,
    },
  ];

  const writeClipboard = (text: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  const handleCopyShortCode = () => {
    playRetroClick();
    writeClipboard(activeShareCode);
    setCopiedCode(true);
    onShowToast('Share code copied!');
    if (copyCodeTimerRef.current) window.clearTimeout(copyCodeTimerRef.current);
    copyCodeTimerRef.current = window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyShareUrl = () => {
    playRetroClick();
    writeClipboard(activeShareUrl);
    setCopiedUrl(true);
    onShowToast('Share URL copied!');
    if (copyUrlTimerRef.current) window.clearTimeout(copyUrlTimerRef.current);
    copyUrlTimerRef.current = window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownloadQr = () => {
    playRetroClick();
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      const fileSlug = isSingleLinkMode
        ? (singleLink?.title || 'bookmark')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'bookmark'
        : activeCategoryMeta.slug;
      a.href = dataUrl;
      a.download = `linkhub-${fileSlug}-${activeShareCode}.png`;
      a.click();
      onShowToast('QR code downloaded!');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalHeader onClose={onClose}>
        <span className="font-title font-bold text-white tracking-tight text-sm sm:text-base">
          {isSingleLinkMode ? 'Share Bookmark via QR' : 'Share Category via QR'}
        </span>
      </ModalHeader>

      <ModalBody className="space-y-4 py-4">
        {/* Category Selector or Single Bookmark Preview */}
        {isSingleLinkMode && singleLink ? (
          <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09]">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
              Selected Bookmark
            </div>
            <div className="text-sm font-title font-bold text-white truncate mt-0.5">
              {singleLink.title}
            </div>
            <div className="text-xs font-mono text-[#ff9000] truncate mt-0.5">
              {extractDomain(singleLink.url)}
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Select Category
            </label>
            <GlassSelect
              value={selectedSlug}
              onChange={(val) => setSelectedSlug(val)}
              options={selectOptions}
              ariaLabel="Select category to share"
            />
          </div>
        )}

        {/* Center QR & Short Share Code Card */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 rounded-2xl bg-white/[0.025] border border-white/[0.08]">
          {/* Left: High-Contrast Fixed-Size QR Code */}
          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="w-[168px] h-[168px] p-2.5 bg-white rounded-xl shadow-[0_12px_30px_rgba(0,0,0,0.6)] border border-white/20 flex items-center justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                width={148}
                height={148}
                className="!w-[148px] !h-[148px] max-w-full rounded-md block"
              />
            </div>
            <span className="text-[11px] text-zinc-400 mt-2 text-center font-medium">
              Scan to import ({categoryLinks.length} link{categoryLinks.length === 1 ? '' : 's'})
            </span>
          </div>

          {/* Right: Clean Short Share Code & Included Bookmarks */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between space-y-3 text-left">
            <div>
              <div className="text-[11px] uppercase tracking-wider font-title font-bold text-[#ff9000] flex items-center gap-1.5">
                <Share2 size={12} />
                <span>Share Code</span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                {isSingleLinkMode
                  ? 'Scan this QR image or enter the code in Scan QR to import this bookmark.'
                  : 'Enter this code in Scan QR or scan the QR image to import bookmarks.'}
              </p>
            </div>

            {/* Short Share Code Box */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.1]">
              <span className="font-mono font-bold text-sm tracking-wider text-white select-all truncate">
                {activeShareCode}
              </span>
              <button
                type="button"
                onClick={handleCopyShortCode}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#ff9000] hover:bg-[#ffa31a] active:bg-[#e07f00] text-zinc-950 font-bold text-[11px] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset] transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="w-full h-9 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.12] hover:border-white/[0.2] text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              {copiedUrl ? <Check size={13} className="text-[#ff9000]" /> : <Copy size={13} />}
              <span>{copiedUrl ? 'Share URL Copied' : 'Copy Share URL'}</span>
            </button>

            {/* Included Links Mini List */}
            <div className="pt-1 border-t border-white/[0.06]">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                <span>Included Bookmarks</span>
                <span className="font-mono text-zinc-300">{categoryLinks.length}</span>
              </div>
              <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                {categoryLinks.length === 0 ? (
                  <p className="text-[11px] text-zinc-500 italic">No links in this category yet.</p>
                ) : (
                  categoryLinks.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs text-zinc-300 py-0.5"
                    >
                      <span className="truncate font-medium">{item.title}</span>
                      <span className="text-zinc-500 font-mono text-[10px] shrink-0">
                        {extractDomain(item.url)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </ModalBody>

      <ModalFooter className="justify-end w-full">
        <Button
          size="md"
          radius="xl"
          color="primary"
          variant="solid"
          onClick={handleDownloadQr}
          disabled={categoryLinks.length === 0}
          className="w-full sm:w-auto px-5 whitespace-nowrap"
          startContent={<Download size={15} />}
        >
          Download QR PNG
        </Button>
      </ModalFooter>
    </Modal>
  );
};
