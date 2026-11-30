'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Briefcase, Upload } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Toggle from '@/components/ui/Toggle';
import StarRating from '@/components/ui/StarRating';
import EmptyState from '@/components/ui/EmptyState';
import { useStore, saveServiceInStore, setServiceActiveInStore, deleteServiceInStore, bulkImportServicesInStore } from '@/lib/mockStore';
import { useToast } from '@/components/ui/Toast';
import ServiceFormModal, { ServiceFormValues } from '@/app/provider-dashboard/components/ServiceFormModal';
import ServiceImportModal, { ImportRow } from '@/app/provider-dashboard/components/ServiceImportModal';
import Modal from '@/components/ui/Modal';
import Skeleton from '@/components/ui/Skeleton';

interface OwnedService {
  id: string;
  title: string;
  category: string;
  price: number;
  durationMin: number;
  rating: number;
  reviewCount: number;
  image: string;
  alt: string;
  active: boolean;
  bookings30d: number;
  description: string;
}

export default function ServicesManager() {
  const toast = useToast();
  const { services, bookings, myProvider, ready } = useStore();
  const [editing, setEditing] = useState<OwnedService | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [deleting, setDeleting] = useState<OwnedService | null>(null);

  const items: OwnedService[] = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
    return services
      .filter((s) => s.providerUuid === myProvider?.uuid)
      .map((s) => ({
        id: s.id,
        title: s.title,
        category: s.category,
        price: s.price,
        durationMin: s.durationMin,
        rating: s.rating,
        reviewCount: s.reviewCount,
        image: s.image,
        alt: s.alt,
        active: s.active !== false,
        description: s.description ?? '',
        bookings30d: bookings.filter(
          (b) => b.serviceId === s.id && b.dateKey && new Date(`${b.dateKey}T00:00:00`).getTime() >= cutoff && b.status !== 'Cancelled' && b.status !== 'Rejected'
        ).length,
      }));
  }, [services, bookings, myProvider?.uuid]);

  const save = async (values: ServiceFormValues) => {
    const res = await saveServiceInStore(
      {
        title: values.title,
        category: values.category,
        price: Number(values.price),
        durationMin: Number(values.durationMin),
        description: values.description,
        ...(values.imageUrl ? { imageUrl: values.imageUrl } : {}),
      },
      editing?.id
    );
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not save this service');
      return;
    }
    if (editing) {
      toast.push('success', `“${values.title}” updated`);
      setEditing(null);
    } else {
      toast.push('success', `“${values.title}” is now live on your public profile`);
      setCreating(false);
    }
  };

  const toggleActive = async (id: string, v: boolean) => {
    const res = await setServiceActiveInStore(id, v);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not update visibility');
      return;
    }
    toast.push('info', v ? 'Service is visible to customers again' : 'Service hidden — existing bookings are unaffected');
  };

  const importServices = async (rows: ImportRow[]) => {
    const res = await bulkImportServicesInStore(rows);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not import services');
      return;
    }
    const parts: string[] = [];
    if (res.inserted > 0) parts.push(`${res.inserted} added`);
    if (res.updated > 0) parts.push(`${res.updated} updated`);
    toast.push('success', `Services imported: ${parts.join(', ') || 'no changes'}`);
    setImporting(false);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    const res = await deleteServiceInStore(target.id);
    if (!res.ok) {
      toast.push('error', res.reason ?? 'Could not delete this service');
      return;
    }
    toast.push('success', `“${target.title}” deleted`);
    setDeleting(null);
  };

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-card-foreground">My services</h2>
          <p className="text-xs text-muted-foreground">What customers can book from your profile</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setImporting(true)}
            className="flex items-center gap-2 rounded-lg border border-input bg-card px-3.5 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95">
            <Upload size={16} /> Import CSV / Excel
          </button>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-95">
            <Plus size={16} /> Add service
          </button>
        </div>
      </div>

      <div className="p-4">
        {!ready ?
        <Skeleton className="h-24" /> :
        items.length === 0 ?
        <EmptyState
          icon={<Briefcase size={26} />}
          title="No services yet"
          description="Add the treatments, lessons or sessions you offer — each gets its own page, price and booking calendar."
          actionLabel="Create your first service"
          onAction={() => setCreating(true)} /> :


        <ul className="space-y-3">
            {items.map((s) =>
          <li
            key={s.id}
            className={`flex flex-col gap-4 rounded-xl border border-border bg-background p-3 transition-opacity sm:flex-row sm:items-center ${
            s.active ? '' : 'opacity-60'}`
            }>
            
                <AppImage
              src={s.image}
              alt={s.alt}
              width={96}
              height={72}
              className="h-[72px] w-full rounded-lg object-cover sm:w-24" />
            
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-foreground">{s.title}</p>
                    {!s.active &&
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                        Hidden
                      </span>
                }
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{s.category}</span>
                    <span className="tabular">{s.durationMin} min</span>
                    <span className="font-bold text-foreground tabular">${s.price}</span>
                    <span className="tabular">{s.bookings30d} bookings / 30d</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    {s.reviewCount > 0 ?
                <>
                        <StarRating value={s.rating} />
                        <span className="text-xs font-bold text-foreground tabular">{s.rating}</span>
                        <span className="text-xs text-muted-foreground tabular">({s.reviewCount})</span>
                      </> :

                <span className="text-xs text-muted-foreground">No reviews yet</span>
                }
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Toggle checked={s.active} onChange={(v) => toggleActive(s.id, v)} label={`Toggle ${s.title} visibility`} />
                  <button
                onClick={() => setEditing(s)}
                aria-label={`Edit ${s.title}`}
                title="Edit service"
                className="rounded-lg border border-input p-2 text-foreground transition-all duration-150 hover:bg-muted active:scale-95">
                
                    <Pencil size={15} />
                  </button>
                  <button
                onClick={() => setDeleting(s)}
                aria-label={`Delete ${s.title}`}
                title="Delete — this cannot be undone"
                className="rounded-lg border border-input p-2 text-destructive transition-all duration-150 hover:bg-destructive/10 active:scale-95">
                
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
          )}
          </ul>
        }
      </div>

      <ServiceFormModal
        open={creating || editing !== null}
        initial={editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSave={save} />

      <ServiceImportModal
        open={importing}
        onClose={() => setImporting(false)}
        onImport={importServices} />
      

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this service?"
        description={deleting?.title}
        footer={
        <>
            <button
            onClick={() => setDeleting(null)}
            className="rounded-lg border border-input px-4 py-2 text-sm font-semibold text-card-foreground transition-all duration-150 hover:bg-muted active:scale-95">
            
              Keep service
            </button>
            <button
            onClick={confirmDelete}
            className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground transition-all duration-150 hover:opacity-90 active:scale-95">
            
              Delete service
            </button>
          </>
        }>
        
        <p className="text-sm text-card-foreground">
          This removes the service and its {deleting?.reviewCount ?? 0} reviews from your public profile.
          Bookings for this service are removed with it. Use the visibility toggle to pause a service instead.
        </p>
      </Modal>
    </section>);

}