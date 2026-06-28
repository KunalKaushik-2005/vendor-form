
-- Status enum
DO $$ BEGIN
  CREATE TYPE public.product_status AS ENUM ('Pending','Approved','Rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  product_name text NOT NULL,
  brand_name text,
  category text,
  subcategory text,
  description text,
  technical_specifications text,
  product_length numeric,
  product_width numeric,
  product_height numeric,
  product_unit text,
  packing_length numeric,
  packing_width numeric,
  packing_height numeric,
  packing_weight numeric,
  packing_unit text,
  mrp numeric NOT NULL,
  gst numeric,
  discount numeric,
  final_price numeric,
  image_urls text[] NOT NULL DEFAULT '{}',
  datasheet_url text,
  catalogue_url text,
  status public.product_status NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit products" ON public.products
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Anyone can read products" ON public.products
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can update status" ON public.products
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- Storage policies for the three buckets: anyone can upload, read, and manage
CREATE POLICY "Public upload to vendor buckets" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id IN ('product-images','datasheets','catalogues'));

CREATE POLICY "Public read from vendor buckets" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('product-images','datasheets','catalogues'));

CREATE POLICY "Public update on vendor buckets" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id IN ('product-images','datasheets','catalogues'));
