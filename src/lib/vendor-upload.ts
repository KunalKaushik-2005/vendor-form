import { supabase } from "@/integrations/supabase/client";
import {
  calcFinalPrice,
  type VendorFormData,
} from "./vendor-form";

const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10; // ~10 years

export type UploadStage =
  | "idle"
  | "images"
  | "datasheet"
  | "catalogue"
  | "saving"
  | "done"
  | "error";

export interface ProgressState {
  stage: UploadStage;
  imageDone: number;
  imageTotal: number;
  message: string;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function uid() {
  return (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
}

function extOf(name: string, fallback = "bin") {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : fallback;
}

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const MAX = 1600;
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((res) =>
      canvas.toBlob(res, "image/jpeg", 0.85),
    );
    if (!blob || blob.size > file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

async function uploadAndSign(
  bucket: string,
  path: string,
  file: File | Blob,
  contentType?: string
) {
  const { error: upErr } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      contentType: contentType ?? (file as File).type,
      upsert: false,
    });

  if (upErr) {
    throw new Error(`Upload failed (${bucket}): ${upErr.message}`);
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);

  return data.publicUrl;
}

export interface SubmitResult {
  id: string;
  company_name: string;
  product_name: string;
  created_at: string;
}

export async function submitProduct(
  data: VendorFormData,
  onProgress: (p: ProgressState) => void,
): Promise<SubmitResult> {
  // Validate images
  for (const img of data.images) {
    if (!ALLOWED_IMAGE_TYPES.includes(img.file.type)) {
      throw new Error(`Unsupported image format: ${img.file.name}`);
    }
    if (img.file.size > MAX_IMAGE_BYTES) {
      throw new Error(`${img.file.name} is larger than 10 MB`);
    }
  }

  // 1. Images
  onProgress({ stage: "images", imageDone: 0, imageTotal: data.images.length, message: "Uploading images" });
  const imageUrls: string[] = [];
  for (let i = 0; i < data.images.length; i++) {
    const img = data.images[i];
    const compressed = await compressImage(img.file);
    const path = `${Date.now()}-${uid()}.${extOf(compressed.name, "jpg")}`;
    const url = await uploadAndSign("product-images", path, compressed);
    imageUrls.push(url);
    onProgress({
      stage: "images",
      imageDone: i + 1,
      imageTotal: data.images.length,
      message: `Uploading images (${i + 1}/${data.images.length})`,
    });
  }

  // 2. Datasheet
  let datasheetUrl: string | null = null;
  if (data.datasheet) {
    onProgress({ stage: "datasheet", imageDone: data.images.length, imageTotal: data.images.length, message: "Uploading datasheet" });
    const path = `${Date.now()}-${uid()}.${extOf(data.datasheet.name)}`;
    datasheetUrl = await uploadAndSign("datasheets", path, data.datasheet);
  }

  // 3. Catalogue
  let catalogueUrl: string | null = null;
  if (data.catalogue) {
    onProgress({ stage: "catalogue", imageDone: data.images.length, imageTotal: data.images.length, message: "Uploading catalogue" });
    const path = `${Date.now()}-${uid()}.${extOf(data.catalogue.name, "pdf")}`;
    catalogueUrl = await uploadAndSign("catalogues", path, data.catalogue);
  }

  // 4. Insert
  onProgress({ stage: "saving", imageDone: data.images.length, imageTotal: data.images.length, message: "Saving product" });

  const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

  const row = {
    company_name: data.companyName.trim(),
    contact_person: data.contactPerson.trim() || null,
    email: data.email.trim() || null,
    phone: data.phone.trim() || null,
    product_name: data.productName.trim(),
    brand_name: data.brandName.trim() || null,
    category: data.category || null,
    subcategory: data.subcategory || null,
    description: data.description.trim() || null,
    technical_specifications: data.specifications.trim() || null,
    product_length: numOrNull(data.productLength),
    product_width: numOrNull(data.productWidth),
    product_height: numOrNull(data.productHeight),
    product_unit: data.productSizeUnit,
    packing_length: numOrNull(data.packLength),
    packing_width: numOrNull(data.packWidth),
    packing_height: numOrNull(data.packHeight),
    packing_weight: numOrNull(data.packWeight),
    packing_unit: `${data.packSizeUnit}/${data.packWeightUnit}`,
    mrp: Number(data.mrp),
    gst: numOrNull(data.gst),
    discount: numOrNull(data.discount),
    final_price: calcFinalPrice(data.mrp, data.discount),
    image_urls: imageUrls,
    datasheet_url: datasheetUrl,
    catalogue_url: catalogueUrl,
    status: "Pending" as const,
  };

  const { data: inserted, error } = await supabase
    .from("products")
    .insert(row)
    .select("id, company_name, product_name, created_at")
    .single();

  if (error) throw new Error(`Database error: ${error.message}`);

  // Fire-and-forget email notification (non-blocking)
  void supabase.functions
    .invoke("notify-admin", { body: { product_id: inserted.id } })
    .catch(() => undefined);

  onProgress({ stage: "done", imageDone: data.images.length, imageTotal: data.images.length, message: "Completed" });
  return inserted as SubmitResult;
}
