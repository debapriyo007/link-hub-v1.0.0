import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import {
  PiTrashDuotone,
  PiEyeDuotone,
  PiEyeSlashDuotone,
  PiShieldCheckDuotone,
} from 'react-icons/pi';
import { Category } from '../../types.ts';
import { formatCategoryName, generateUniqueCategorySlug } from '../../utils/vaultLogic.ts';
import {
  CATEGORY_ICONS,
  FEATURED_CATEGORY_ICONS,
  CATEGORY_ICON_GROUPS,
  CategoryIconGroup,
  filterCategoryIcons,
  resolveCategoryIconEntry,
} from '../../utils/categoryIcons.ts';
import { playRetroClick, playRetroBeep } from '../../utils/sound.ts';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { CategoryIcon } from '../CategoryIcon.tsx';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (categoryData: Partial<Category>) => Promise<boolean | void> | boolean | void;
  onDelete?: (category: Category) => void;
  category?: Category | null;
  existingCategories?: Category[];
}

const PRESET_COLORS = [
  '#ff9000', // LINKHUB Signature Orange
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#ef4444', // Red
  '#f59e0b', // Amber
];

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  category,
  existingCategories = [],
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#ff9000');
  const [icon, setIcon] = useState('compass');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [privatePin, setPrivatePin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [pinError, setPinError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hugeicons Picker State
  const [iconSearch, setIconSearch] = useState('');
  const [allIconsOpen, setAllIconsOpen] = useState(false);
  const [activeIconGroup, setActiveIconGroup] = useState<CategoryIconGroup>('all');

  useEffect(() => {
    if (category) {
      setName(formatCategoryName(category.name || ''));
      setColor(category.color || '#ff9000');
      setIcon(category.icon || 'compass');
      setDescription(category.description || '');
      setIsPrivate(Boolean(category.isPrivate));
      setPrivatePin('');
    } else {
      setName('');
      setColor('#ff9000');
      setIcon('compass');
      setDescription('');
      setIsPrivate(false);
      setPrivatePin('');
    }
    setShowPin(false);
    setError('');
    setPinError('');
    setIsSubmitting(false);
    setIconSearch('');
    setAllIconsOpen(false);
    setActiveIconGroup('all');
  }, [category, isOpen]);

  const selectedIconEntry = useMemo(() => resolveCategoryIconEntry(icon), [icon]);
  const trimmedSearch = iconSearch.trim();
  const isSearching = trimmedSearch.length > 0;
  const showFullCatalog = allIconsOpen || isSearching;

  const filteredAllIcons = useMemo(
    () => filterCategoryIcons(trimmedSearch, isSearching ? 'all' : activeIconGroup),
    [trimmedSearch, isSearching, activeIconGroup]
  );

  if (!isOpen) return null;

  const handleSelectIcon = (iconId: string) => {
    playRetroClick();
    setIcon(iconId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const rawTrimmed = name.trim();
    if (!rawTrimmed) {
      setError('Please provide a category name.');
      playRetroBeep();
      return;
    }
    const cleanName = formatCategoryName(rawTrimmed);

    const cleanPin = privatePin.replace(/\D/g, '');
    const hasExistingPin = Boolean(
      category?.isPrivate && (category?.privateVaultMeta || category?.privatePinHash)
    );

    if (isPrivate) {
      if (!hasExistingPin && cleanPin.length !== 6) {
        setPinError('Enter a 6-digit numeric security code for this private category.');
        playRetroBeep();
        return;
      }
      if (cleanPin.length > 0 && cleanPin.length !== 6) {
        setPinError('Security code must be exactly 6 digits.');
        playRetroBeep();
        return;
      }
    }

    const slug = category
      ? category.slug
      : generateUniqueCategorySlug(
          cleanName,
          existingCategories.map((c) => c.slug)
        );

    playRetroClick();
    setIsSubmitting(true);
    setError('');
    try {
      const saved = await onSave({
        name: cleanName,
        slug,
        color,
        icon,
        description: description.trim().slice(0, 240),
        isPrivate,
        privatePin: isPrivate && cleanPin.length === 6 ? cleanPin : undefined,
        privateVaultMeta: isPrivate ? category?.privateVaultMeta : '',
        privatePinHash: isPrivate ? category?.privatePinHash : '',
      });
      if (saved !== false) {
        onClose();
      } else {
        setError('Could not save category. Please check your connection and try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save category.');
      playRetroBeep();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" className="sm:!max-w-[760px]">
      <ModalHeader onClose={onClose} className="border-b border-black/[0.08] dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-lg flex items-center justify-center border border-black/[0.1] dark:border-white/[0.12] shrink-0 transition-colors"
            style={{
              backgroundColor: `${color}22`,
              borderColor: `${color}55`,
              color,
            }}
          >
            <CategoryIcon name={selectedIconEntry.id} size={17} />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-title font-bold text-zinc-900 dark:text-white tracking-tight text-[15px] leading-tight truncate">
              {category ? 'Edit Category' : 'New Category'}
            </span>
            <span className="font-sans text-[11px] font-normal text-zinc-600 dark:text-zinc-400 truncate">
              Customize name, icon, color, and privacy lock
            </span>
          </div>
        </div>
      </ModalHeader>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <ModalBody className="space-y-4 sm:px-6 sm:py-5">
          {/* Top Row: Category Name + Accent Color Side-by-Side on Wider Screens */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-start">
            <Input
              label="Category Name"
              placeholder="e.g. Gaming, Productivity, Secret Docs"
              value={name}
              maxLength={60}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              errorMessage={error}
              autoFocus
              required
            />

            <div className="flex flex-col gap-2 text-left md:pt-0.5">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Accent Color
              </label>
              <div className="h-10 px-3 rounded-xl bg-zinc-50 border border-black/[0.09] dark:bg-white/[0.03] dark:border-white/[0.09] flex items-center gap-2.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setColor(c);
                    }}
                    style={{ backgroundColor: c }}
                    className={`w-5.5 h-5.5 rounded-full transition-transform cursor-pointer shrink-0 ${
                      color === c
                        ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#141418] ring-[#ff9000] scale-110'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    aria-label={`Color ${c}`}
                    title={c}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Wide Hugeicons Category Icon Picker (32 Featured + Search + All Icons Dropdown) */}
          <div className="rounded-xl bg-zinc-50 border border-black/[0.09] dark:bg-[#15151a]/80 dark:border-white/[0.09] p-3.5 space-y-3 text-left">
            {/* Picker Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <label
                  htmlFor="category-icon-search"
                  className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap"
                >
                  Category Icon
                </label>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#ff9000]/12 border border-[#ff9000]/35 text-[#c26a00] dark:text-[#ff9000] font-mono text-[11px] font-medium">
                  <CategoryIcon name={selectedIconEntry.id} size={13} />
                  <span>{selectedIconEntry.label}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setAllIconsOpen((prev) => !prev);
                }}
                aria-expanded={showFullCatalog}
                aria-controls="hugeicons-all-panel"
                className={`font-mono inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showFullCatalog
                    ? 'bg-[#ff9000]/15 border-[#ff9000]/60 text-[#c26a00] dark:text-[#ff9000]'
                    : 'bg-white hover:bg-zinc-100 border-black/[0.1] text-zinc-800 dark:bg-[#1c1c23] dark:hover:bg-[#23232c] dark:border-white/[0.12] hover:border-[#ff9000]/50 dark:text-zinc-200 hover:text-[#ff9000]'
                }`}
              >
                <span>
                  {showFullCatalog
                    ? `All Icons (${CATEGORY_ICONS.length})`
                    : `Browse All (${CATEGORY_ICONS.length})`}
                </span>
                {showFullCatalog ? (
                  <ChevronUp size={13.5} strokeWidth={2.2} />
                ) : (
                  <ChevronDown size={13.5} strokeWidth={2.2} />
                )}
              </button>
            </div>

            {/* Live Icon Search Input */}
            <div className="relative flex items-center">
              <span className="absolute left-3 text-zinc-500 dark:text-zinc-400 pointer-events-none flex items-center">
                <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} />
              </span>
              <input
                id="category-icon-search"
                type="text"
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                placeholder={`Search ${CATEGORY_ICONS.length} icons (e.g. code, movie, crypto, fitness, travel)...`}
                aria-label="Search category icons"
                className="w-full h-9.5 pl-9 pr-14 rounded-lg bg-white border border-black/[0.1] dark:bg-[#0f0f13] dark:border-white/[0.1] focus:border-[#ff9000] text-[12.5px] text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
              />
              {isSearching && (
                <div className="absolute right-2.5 flex items-center gap-1.5">
                  <span className="font-mono text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    {filteredAllIcons.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setIconSearch('');
                    }}
                    aria-label="Clear icon search"
                    className="w-5 h-5 rounded-md bg-black/[0.06] hover:bg-black/[0.12] text-zinc-600 hover:text-zinc-900 dark:bg-white/[0.07] dark:hover:bg-white/[0.14] dark:text-zinc-300 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X size={11.5} />
                  </button>
                </div>
              )}
            </div>

            {/* Mode A: Initial 32 Featured Hugeicons Grid (Minimum 30 Shown First) */}
            {!showFullCatalog ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                  {FEATURED_CATEGORY_ICONS.map((entry) => {
                    const isSelected = selectedIconEntry.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectIcon(entry.id)}
                        title={entry.label}
                        aria-label={entry.label}
                        aria-pressed={isSelected}
                        className={`h-10 rounded-lg flex items-center justify-center transition-all border cursor-pointer ${
                          isSelected
                            ? 'border-[#ff9000] bg-[#ff9000]/18 text-[#c26a00] dark:text-[#ff9000] shadow-[0_0_14px_rgba(255,144,0,0.22)]'
                            : 'border-black/[0.08] bg-white text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 hover:border-black/[0.16] dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.08] dark:hover:border-white/[0.18]'
                        }`}
                      >
                        <HugeiconsIcon
                          icon={entry.icon}
                          size={18}
                          strokeWidth={1.9}
                          color="currentColor"
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setAllIconsOpen(true);
                  }}
                  className="w-full h-8.5 rounded-lg bg-white hover:bg-zinc-100 border border-dashed border-black/[0.15] text-zinc-700 dark:bg-[#101014] dark:hover:bg-[#191920] dark:border-white/[0.14] hover:border-[#ff9000]/55 dark:text-zinc-300 hover:text-[#ff9000] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>
                    Show all {CATEGORY_ICONS.length} icons
                  </span>
                  <ChevronDown size={14} strokeWidth={2.2} />
                </button>
              </div>
            ) : (
              /* Mode B: Pop-up All-Icons Dropdown Panel with Topic Tabs + Full Searchable Grid */
              <div
                id="hugeicons-all-panel"
                className="rounded-xl bg-white border border-black/[0.1] dark:bg-[#0e0e12] dark:border-white/[0.1] p-2.5 space-y-2.5 animate-in fade-in duration-150"
              >
                {/* Topic Filter Pills (hidden while typing an exact search so all groups search globally) */}
                {!isSearching && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {CATEGORY_ICON_GROUPS.map((grp) => {
                      const isGroupActive = activeIconGroup === grp.id;
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => {
                            playRetroClick();
                            setActiveIconGroup(grp.id);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer border shrink-0 ${
                            isGroupActive
                              ? 'bg-[#ff9000] border-[#ff9000] text-black font-semibold'
                              : 'bg-zinc-100 border-black/[0.08] text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-white/[0.04] dark:border-white/[0.08] dark:text-zinc-300 dark:hover:bg-white/[0.09] dark:hover:text-white'
                          }`}
                        >
                          {grp.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {filteredAllIcons.length > 0 ? (
                  <div className="max-h-[248px] overflow-y-auto overscroll-contain pr-1">
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
                      {filteredAllIcons.map((entry) => {
                        const isSelected = selectedIconEntry.id === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => handleSelectIcon(entry.id)}
                            title={entry.label}
                            aria-label={entry.label}
                            aria-pressed={isSelected}
                            className={`h-14 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-all border cursor-pointer ${
                              isSelected
                                ? 'border-[#ff9000] bg-[#ff9000]/18 text-[#c26a00] dark:text-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.2)]'
                                : 'border-black/[0.08] bg-zinc-50 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 hover:border-black/[0.15] dark:border-white/[0.07] dark:bg-white/[0.025] dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.08] dark:hover:border-white/[0.16]'
                            }`}
                          >
                            <HugeiconsIcon
                              icon={entry.icon}
                              size={18}
                              strokeWidth={1.9}
                              color="currentColor"
                            />
                            <span className="text-[9.5px] leading-none truncate max-w-full text-zinc-500 dark:text-zinc-400">
                              {entry.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="py-7 text-center space-y-2">
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      No icons matched <span className="font-mono text-zinc-900 dark:text-zinc-200">"{trimmedSearch}"</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setIconSearch('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-black/[0.1] text-zinc-800 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:border-white/[0.1] text-[11px] font-medium dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      Clear search
                    </button>
                  </div>
                )}

                {!isSearching && (
                  <div className="pt-1.5 border-t border-black/[0.08] dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-zinc-500">
                      Showing {filteredAllIcons.length} of {CATEGORY_ICONS.length} icons
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setAllIconsOpen(false);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#ff9000] transition-colors cursor-pointer"
                    >
                      <span>Collapse to top {FEATURED_CATEGORY_ICONS.length}</span>
                      <ChevronUp size={13} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Row: Equal-Height Aligned Private Encrypted Card + Description Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
            {/* Private Encrypted Category Toggle & 6-Digit Security Code */}
            <div className="h-full rounded-xl bg-zinc-50 border border-black/[0.08] dark:bg-white/[0.03] dark:border-white/[0.08] p-3.5 flex flex-col justify-start gap-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <span>Private Encrypted Category</span>
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-snug">
                    Encrypted in database • Hidden from All Links
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivate}
                  aria-label="Private Encrypted Category"
                  onClick={() => {
                    playRetroClick();
                    setIsPrivate(!isPrivate);
                    setPinError('');
                  }}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    isPrivate
                      ? 'bg-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.35)]'
                      : 'bg-zinc-300 dark:bg-zinc-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full transition-transform ${
                      isPrivate ? 'translate-x-5 bg-black' : 'translate-x-0 bg-white dark:bg-zinc-300'
                    }`}
                  />
                </button>
              </div>

              {isPrivate && (
                <div className="pt-2.5 border-t border-black/[0.08] dark:border-white/[0.07] space-y-1.5 animate-in fade-in duration-150">
                  <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    {category?.isPrivate && (category?.privateVaultMeta || category?.privatePinHash)
                      ? 'Update 6-Digit Security Code (optional)'
                      : 'Set 6-Digit Private Security Code'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      value={privatePin}
                      onChange={(e) => {
                        setPrivatePin(e.target.value.replace(/\D/g, '').slice(0, 6));
                        setPinError('');
                      }}
                      placeholder="Enter 6-digit code (e.g. 258012)"
                      aria-label="Private Category Security Code"
                      className="w-full h-9.5 pl-3 pr-9 rounded-lg bg-white border border-black/[0.1] dark:bg-[#16161d] dark:border-white/[0.1] focus:border-[#ff9000] text-xs text-zinc-900 dark:text-white font-mono tracking-widest placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      aria-label={showPin ? 'Hide security code' : 'Show security code'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                    >
                      {showPin ? <PiEyeSlashDuotone size={15} /> : <PiEyeDuotone size={15} />}
                    </button>
                  </div>
                  {pinError ? (
                    <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">{pinError}</p>
                  ) : (
                    <p className="text-[10.5px] text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                      <PiShieldCheckDuotone size={12} className="text-[#ff9000] shrink-0" />
                      <span>Requires this code whenever you open the category.</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Matching Equal-Height Optional Description Card */}
            <div className="h-full rounded-xl bg-zinc-50 border border-black/[0.08] dark:bg-white/[0.03] dark:border-white/[0.08] focus-within:border-[#ff9000] p-3.5 flex flex-col gap-1.5 text-left transition-colors">
              <label
                htmlFor="category-description-input"
                className="text-xs font-bold text-zinc-900 dark:text-white leading-tight"
              >
                Description <span className="font-normal text-zinc-500">(Optional)</span>
              </label>
              <textarea
                id="category-description-input"
                rows={isPrivate ? 4 : 2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short note about what links belong in this category..."
                className="w-full flex-1 bg-transparent text-xs text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none resize-none leading-relaxed"
              />
            </div>
          </div>
        </ModalBody>

        <ModalFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between w-full">
          {category && onDelete ? (
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onDelete(category);
                onClose();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 active:scale-[0.97] border border-red-500/25 hover:border-red-500/40 text-red-600 dark:text-red-400 text-[13px] font-semibold transition-all cursor-pointer"
            >
              <PiTrashDuotone size={15} />
              <span>Delete</span>
            </button>
          ) : (
            <div className="hidden sm:block" />
          )}

          <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Button
              type="button"
              variant="bordered"
              color="default"
              size="md"
              radius="xl"
              disabled={isSubmitting}
              onClick={onClose}
              className="flex-1 sm:flex-initial min-w-[96px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              color="primary"
              variant="solid"
              size="md"
              radius="xl"
              isLoading={isSubmitting}
              className="flex-1 sm:flex-initial min-w-[148px] whitespace-nowrap"
            >
              {category
                ? isSubmitting
                  ? 'Saving...'
                  : 'Save Changes'
                : isSubmitting
                  ? 'Creating...'
                  : 'Create Category'}
            </Button>
          </div>
        </ModalFooter>
      </form>
    </Modal>
  );
};
