export type SizeUnit = "mm" | "cm" | "inch";
export type WeightUnit = "g" | "kg";

export interface ImageFile {
  id: string;
  file: File;
  url: string;
}

export interface VendorFormData {
  // Company
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  // Product
  productName: string;
  brandName: string;
  category: string;
  subcategory: string;
  description: string;
  specifications: string;
  // Product size
  productLength: string;
  productWidth: string;
  productHeight: string;
  productSizeUnit: SizeUnit;
  // Packing size
  packLength: string;
  packWidth: string;
  packHeight: string;
  packWeight: string;
  packSizeUnit: SizeUnit;
  packWeightUnit: WeightUnit;
  // Pricing
  mrp: string;
  gst: string;
  discount: string;
  // Files
  images: ImageFile[];
  datasheet: File | null;
  catalogue: File | null;
}

export const initialFormData: VendorFormData = {
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  productName: "",
  brandName: "",
  category: "",
  subcategory: "",
  description: "",
  specifications: "",
  productLength: "",
  productWidth: "",
  productHeight: "",
  productSizeUnit: "cm",
  packLength: "",
  packWidth: "",
  packHeight: "",
  packWeight: "",
  packSizeUnit: "cm",
  packWeightUnit: "kg",
  mrp: "",
  gst: "",
  discount: "",
  images: [],
  datasheet: null,
  catalogue: null,
};

export const CATEGORIES: Record<string, string[]> = {
  Electronics: ["Mobiles", "Laptops", "Accessories", "Audio"],
  "Home & Kitchen": ["Cookware", "Appliances", "Furniture", "Decor"],
  Fashion: ["Men", "Women", "Kids", "Footwear"],
  "Health & Beauty": ["Skincare", "Haircare", "Wellness", "Fitness"],
  Industrial: ["Tools", "Safety", "Machinery", "Hardware"],
  Other: ["General"],
};

export function calcFinalPrice(mrp: string, discount: string): number {
  const m = parseFloat(mrp);
  const d = parseFloat(discount);
  if (isNaN(m) || m < 0) return 0;
  const disc = isNaN(d) ? 0 : Math.min(Math.max(d, 0), 100);
  return +(m - (m * disc) / 100).toFixed(2);
}

export type Errors = Partial<Record<keyof VendorFormData, string>>;

export function validateStep1(d: VendorFormData): Errors {
  const e: Errors = {};
  if (!d.companyName.trim()) e.companyName = "Company name is required";
  if (!d.productName.trim()) e.productName = "Product name is required";
  if (!d.mrp.trim()) e.mrp = "MRP is required";
  else if (isNaN(+d.mrp) || +d.mrp < 0) e.mrp = "MRP must be a positive number";
  if (d.gst && (isNaN(+d.gst) || +d.gst < 0)) e.gst = "GST must be a positive number";
  if (d.discount) {
    const v = +d.discount;
    if (isNaN(v) || v < 0) e.discount = "Discount must be a positive number";
    else if (v > 100) e.discount = "Discount cannot exceed 100%";
  }
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
    e.email = "Enter a valid email";
  if (d.phone && !/^\d+$/.test(d.phone)) e.phone = "Phone must contain only numbers";
  if (d.images.length === 0) e.images = "At least one product image is required";
  return e;
}
