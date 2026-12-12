import React, { useRef, useState } from 'react';
import { Camera, PenTool, Trash2, Image as ImageIcon } from 'lucide-react';
import { PhotoAttachment } from '../types/construction';
import { createId, resizeImageFileToDataUrl } from '../utils/storage';
import { PhotoMarkupModal } from './PhotoMarkupModal';

interface PhotoGallerySectionProps {
  photos: PhotoAttachment[];
  onChange: (nextPhotos: PhotoAttachment[]) => void;
  title?: string;
  compact?: boolean;
}

export const PhotoGallerySection: React.FC<PhotoGallerySectionProps> = ({
  photos,
  onChange,
  title = 'Field Photos & Defect Markups',
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [editingPhoto, setEditingPhoto] = useState<PhotoAttachment | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const added: PhotoAttachment[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const dataUrl = await resizeImageFileToDataUrl(file, 1280);
        added.push({
          id: createId('photo'),
          name: file.name,
          originalDataUrl: dataUrl,
          uploadedAt: new Date().toISOString().slice(0, 10),
        });
      }
      onChange([...photos, ...added]);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleSaveMarkup = (photoId: string, annotatedDataUrl: string, caption?: string) => {
    onChange(
      photos.map((p) =>
        p.id === photoId
          ? {
              ...p,
              annotatedDataUrl,
              caption: caption ?? p.caption,
            }
          : p
      )
    );
  };

  const handleDelete = (photoId: string) => {
    onChange(photos.filter((p) => p.id !== photoId));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-semibold text-slate-900">{title}</span>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            ({photos.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 print:hidden whitespace-nowrap"
        >
          <Camera className="h-4 w-4 text-amber-600" />
          {uploading ? 'Processing...' : 'Attach Photo'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleUpload}
          className="hidden"
        />
      </div>

      {photos.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
          No field photos attached yet. Upload an image to highlight defects directly with arrows, boxes, and callouts.
        </div>
      ) : (
        <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
          {photos.map((photo) => {
            const displaySrc = photo.annotatedDataUrl || photo.originalDataUrl;
            const isMarkedUp = Boolean(photo.annotatedDataUrl);
            return (
              <div
                key={photo.id}
                className="overflow-hidden rounded-md border border-slate-200 bg-white"
              >
                <div className="relative aspect-[4/3] bg-slate-100">
                  <img
                    src={displaySrc}
                    alt={photo.caption || photo.name}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-800" title={photo.name}>
                      {photo.caption || photo.name}
                    </span>
                    <span className={`shrink-0 font-medium ${isMarkedUp ? 'text-amber-700' : 'text-slate-400'}`}>
                      {isMarkedUp ? 'Annotated' : 'Raw'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => setEditingPhoto(photo)}
                      className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-amber-50 hover:border-amber-300"
                    >
                      <PenTool className="h-3.5 w-3.5 text-amber-600" />
                      Mark Up
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(photo.id)}
                      className="inline-flex min-h-[36px] items-center justify-center rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remove ${photo.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PhotoMarkupModal
        photo={editingPhoto}
        onClose={() => setEditingPhoto(null)}
        onSave={handleSaveMarkup}
      />
    </div>
  );
};
