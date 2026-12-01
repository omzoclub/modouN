import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type Props = {
  previewUrl: string | null;
  onUploaded: (path: string | null) => void;
};

export function MedicineImageUpload({ previewUrl, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = localPreview ?? previewUrl;

  async function handleFile(file: File) {
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      toast.error("Choisissez une image JPG, PNG ou WebP");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image trop lourde", { description: "Taille maximale : 5 Mo" });
      return;
    }
    setBusy(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Session expirée");
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("medicine-images")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      setLocalPreview(URL.createObjectURL(file));
      onUploaded(path);
      toast.success("Image du médicament ajoutée");
    } catch (error) {
      toast.error("Envoi impossible", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>Photo du médicament</Label>
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-border p-4">
        {shown ? (
          <img
            src={shown}
            alt="Aperçu du médicament"
            className="size-24 rounded-lg border border-border object-cover"
          />
        ) : (
          <div className="grid size-24 place-items-center rounded-lg bg-muted text-muted-foreground">
            <ImagePlus className="size-6" />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus className="size-4" />
            {busy ? "Envoi…" : shown ? "Remplacer l'image" : "Ajouter une image"}
          </Button>
          {shown ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setLocalPreview(null);
                onUploaded(null);
              }}
            >
              <Trash2 className="size-4" /> Retirer
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void handleFile(file);
          }}
        />
        <p className="w-full text-xs text-muted-foreground">
          JPG, PNG ou WebP · 5 Mo maximum · depuis votre appareil ou votre appareil photo.
        </p>
      </div>
    </div>
  );
}
