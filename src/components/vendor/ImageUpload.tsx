import { useRef } from "react";
import { X, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import type { ImageFile } from "@/lib/vendor-form";
import { Button } from "@/components/ui/button";

const MAX_IMAGES = 10;
const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface Props {
  images: ImageFile[];
  onChange: (next: ImageFile[]) => void;
}

export function ImageUpload({ images, onChange }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    const next = [...images];
    for (const file of arr) {
      if (next.length >= MAX_IMAGES) {
        toast.error(`Maximum ${MAX_IMAGES} images allowed`);
        break;
      }
      const type = file.type.toLowerCase();
      const okType = ACCEPTED.includes(type) || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!okType) {
        toast.error(`${file.name}: unsupported format`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        toast.error(`${file.name}: exceeds 10 MB`);
        continue;
      }
      next.push({
        id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        url: URL.createObjectURL(file),
      });
    }
    onChange(next);
    if (ref.current) ref.current.value = "";
  };

  const remove = (id: string) => {
    const target = images.find((i) => i.id === id);
    if (target) URL.revokeObjectURL(target.url);
    onChange(images.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {images.map((img) => (
          <div
            key={img.id}
            className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
          >
            <img src={img.url} alt={img.file.name} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => remove(img.id)}
              aria-label={`Remove ${img.file.name}`}
              className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-destructive text-destructive-foreground shadow-md transition hover:scale-105"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        {images.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/40 text-muted-foreground transition hover:border-primary hover:bg-muted hover:text-primary"
          >
            <ImagePlus className="h-7 w-7" />
            <span className="text-xs font-medium">Add image</span>
          </button>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        multiple
        capture="environment"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>JPG, JPEG, PNG, WEBP · max 10 MB each</span>
        <span>
          {images.length} / {MAX_IMAGES} selected
        </span>
      </div>
      {images.length < MAX_IMAGES && (
        <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={() => ref.current?.click()}>
          Choose or take photos
        </Button>
      )}
    </div>
  );
}
