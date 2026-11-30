'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, ImagePlus, X, Move } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useStore, uploadServiceImage } from '@/lib/mockStore';

const FRAME_H = 176; // matches h-44

async function renderFramedImage(
  src: string,
  frameW: number,
  frameH: number,
  pos: { x: number; y: number },
  type: string
): Promise<File | null> {
  try {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('load'));
      img.src = src;
    });
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh || !frameW || !frameH) return null;
    // object-fit: cover geometry
    const scale = Math.max(frameW / nw, frameH / nh);
    const dispW = nw * scale;
    const dispH = nh * scale;
    const offX = (dispW - frameW) * (pos.x / 100);
    const offY = (dispH - frameH) * (pos.y / 100);
    const sx = offX / scale;
    const sy = offY / scale;
    const sw = frameW / scale;
    const sh = frameH / scale;
    const outW = Math.min(1600, Math.round(sw));
    const outH = Math.round(outW * (frameH / frameW));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    const outType = type === 'image/png' || type === 'image/webp' ? type : 'image/jpeg';
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, outType, 0.92));
    if (!blob) return null;
    const ext = outType === 'image/png' ? 'png' : outType === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `service-photo.${ext}`, { type: outType });
  } catch {
    return null;
  }
}

export interface ServiceFormValues {
  title: string;
  category: string;
  price: number;
  durationMin: number;
  description: string;
  imageUrl?: string;
}

interface ServiceFormModalProps {
  open: boolean;
  initial: { title: string; category: string; price: number; durationMin: number; description: string; image?: string } | null;
  onClose: () => void;
  onSave: (v: ServiceFormValues) => void | Promise<void>;
}

export default function ServiceFormModal({ open, initial, onClose, onSave }: ServiceFormModalProps) {
  const { categories: dbCategories } = useStore();
  const categories = ['All', ...dbCategories];
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [moved, setMoved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    defaultValues: { title: '', category: categories[1] ?? '', price: 60, durationMin: 60, description: '' },
  });

  useEffect(() => {
    if (open) {
      reset(
        initial
          ? {
              title: initial.title,
              category: initial.category,
              price: initial.price,
              durationMin: initial.durationMin,
              description: initial.description,
            }
          : { title: '', category: categories[1] ?? '', price: 60, durationMin: 60, description: '' }
      );
      setFile(null);
      setImageError(null);
      setPos({ x: 50, y: 50 });
      setMoved(false);
      setNatural(null);
      const existing = initial?.image && !initial.image.includes('no_image') ? initial.image : null;
      setPreview(existing);
    }
  }, [open, initial, reset]);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(f.type)) {
      setImageError('Use a JPG, PNG, WEBP or GIF image');
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setImageError('Image must be smaller than 5 MB');
      return;
    }
    setImageError(null);
    setFile(f);
    setPos({ x: 50, y: 50 });
    setMoved(false);
    setNatural(null);
    setPreview(URL.createObjectURL(f));
  };

  const clearFile = () => {
    setFile(null);
    setImageError(null);
    setPos({ x: 50, y: 50 });
    setMoved(false);
    setNatural(null);
    const existing = initial?.image && !initial.image.includes('no_image') ? initial.image : null;
    setPreview(existing);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const frame = frameRef.current;
    if (!d || !frame || !natural) return;
    const fw = frame.clientWidth;
    const fh = frame.clientHeight;
    const scale = Math.max(fw / natural.w, fh / natural.h);
    const overflowX = natural.w * scale - fw;
    const overflowY = natural.h * scale - fh;
    let dx = e.clientX - d.px;
    let dy = e.clientY - d.py;
    // dragging the image right reveals the left side => position % decreases
    const nx = overflowX > 0 ? Math.min(100, Math.max(0, d.x - (dx / overflowX) * 100)) : 50;
    const ny = overflowY > 0 ? Math.min(100, Math.max(0, d.y - (dy / overflowY) * 100)) : 50;
    setPos({ x: nx, y: ny });
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) setMoved(true);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    dragRef.current = null;
    setDragging(false);
  };

  const onKeyMove = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 5;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = step;
    else if (e.key === 'ArrowRight') dx = -step;
    else if (e.key === 'ArrowUp') dy = step;
    else if (e.key === 'ArrowDown') dy = -step;
    else return;
    e.preventDefault();
    setPos((p) => ({
      x: Math.min(100, Math.max(0, p.x + dx)),
      y: Math.min(100, Math.max(0, p.y + dy)),
    }));
    setMoved(true);
  };

  const submit = async (values: ServiceFormValues) => {
    setBusy(true);
    try {
      let imageUrl: string | undefined;
      let toUpload: File | null = file;
      if (moved && preview && frameRef.current) {
        const framed = await renderFramedImage(
          preview,
          frameRef.current.clientWidth,
          frameRef.current.clientHeight || FRAME_H,
          pos,
          file?.type ?? 'image/jpeg'
        );
        if (framed) toUpload = framed;
        else if (!file) {
          setImageError('Could not apply the new position to this photo. Try re-uploading it.');
          return;
        }
      }
      if (toUpload) {
        const up = await uploadServiceImage(toUpload);
        if (!up.ok) {
          setImageError(up.reason);
          return;
        }
        imageUrl = up.url;
      }
      await onSave({ ...values, ...(imageUrl ? { imageUrl } : {}) });
    } finally {
      setBusy(false);
    }
  };

  const input =
    'w-full rounded-lg border bg-card px-3.5 py-2.5 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit service' : 'Create a new service'}
      description="Customers see this on your public profile and in search results."
      widthClass="max-w-xl"
      footer={
        <>
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit(submit)}
            disabled={busy}
            className="flex min-w-[150px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Saving…
              </>
            ) : initial ? (
              'Save changes'
            ) : (
              'Publish service'
            )}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-card-foreground">Service photo</span>
          <input
            ref={fileRef}
            id="svc-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={pickFile}
          />
          {preview ? (
            <div>
              <div
                ref={frameRef}
                role="group"
                tabIndex={0}
                aria-label="Service photo frame. Drag or use arrow keys to reposition the photo."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onKeyDown={onKeyMove}
                className={`relative h-44 w-full touch-none select-none overflow-hidden rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-ring ${
                  dragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Selected service preview"
                  draggable={false}
                  onLoad={(e) =>
                    setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
                  }
                  style={{ objectPosition: `${pos.x}% ${pos.y}%` }}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <div className="absolute right-2 top-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={busy}
                    className="rounded-lg bg-card px-3 py-1.5 text-xs font-semibold text-card-foreground shadow transition-all hover:bg-muted active:scale-95 disabled:opacity-50"
                  >
                    Change photo
                  </button>
                  {(file || moved) && (
                    <button
                      type="button"
                      onClick={clearFile}
                      disabled={busy}
                      aria-label="Discard photo changes"
                      className="rounded-lg bg-card p-1.5 text-card-foreground shadow transition-all hover:bg-muted active:scale-95 disabled:opacity-50"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                {!moved && !dragging && (
                  <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <Move size={12} /> Drag to reposition
                  </div>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-background text-muted-foreground transition-colors hover:border-primary/50 hover:text-card-foreground disabled:opacity-50"
            >
              <ImagePlus size={26} />
              <span className="text-sm font-semibold">Upload a photo</span>
              <span className="text-xs">JPG, PNG, WEBP or GIF · up to 5 MB</span>
            </button>
          )}
          {imageError && <p className="mt-1 text-xs font-medium text-destructive">{imageError}</p>}
        </div>

        <div>
          <label htmlFor="svc-title" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            Service title
          </label>
          <input
            id="svc-title"
            type="text"
            placeholder="e.g. Deep Tissue Massage — 60 min"
            className={`${input} ${errors.title ? 'border-destructive' : 'border-input'}`}
            {...register('title', {
              required: 'Service title is required',
              minLength: { value: 8, message: 'Use at least 8 characters' },
            })}
          />
          {errors.title && <p className="mt-1 text-xs font-medium text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="svc-cat" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Category
            </label>
            <select id="svc-cat" className={`${input} border-input`} {...register('category')}>
              {categories
                .filter((c) => c !== 'All')
                .map((c) => (
                  <option key={`opt-${c}`} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="svc-price" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Price (USD)
            </label>
            <input
              id="svc-price"
              type="number"
              className={`${input} ${errors.price ? 'border-destructive' : 'border-input'}`}
              {...register('price', {
                required: 'Price is required',
                min: { value: 5, message: 'Minimum $5' },
                max: { value: 1000, message: 'Maximum $1,000' },
              })}
            />
            {errors.price && <p className="mt-1 text-xs font-medium text-destructive">{errors.price.message}</p>}
          </div>
          <div>
            <label htmlFor="svc-dur" className="mb-1.5 block text-sm font-semibold text-card-foreground">
              Duration (min)
            </label>
            <input
              id="svc-dur"
              type="number"
              step={5}
              className={`${input} ${errors.durationMin ? 'border-destructive' : 'border-input'}`}
              {...register('durationMin', {
                required: 'Duration is required',
                min: { value: 15, message: 'Minimum 15 min' },
                max: { value: 480, message: 'Maximum 8 hours' },
              })}
            />
            {errors.durationMin && (
              <p className="mt-1 text-xs font-medium text-destructive">{errors.durationMin.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="svc-desc" className="mb-1.5 block text-sm font-semibold text-card-foreground">
            What is included
          </label>
          <p className="mb-1.5 text-xs text-muted-foreground">
            Describe the experience, what to bring, and who it suits best.
          </p>
          <textarea
            id="svc-desc"
            rows={4}
            maxLength={600}
            className={`${input} resize-none ${errors.description ? 'border-destructive' : 'border-input'}`}
            {...register('description', {
              required: 'Add a short description so customers know what to expect',
              minLength: { value: 30, message: 'Description must be at least 30 characters' },
            })}
          />
          {errors.description && (
            <p className="mt-1 text-xs font-medium text-destructive">{errors.description.message}</p>
          )}
        </div>
      </form>
    </Modal>
  );
}