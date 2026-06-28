import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { product_id } = await req.json();
    if (!product_id) {
      return new Response(JSON.stringify({ error: "product_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: product, error } = await supabase
      .from("products")
      .select("company_name, contact_person, email, phone, product_name, category, created_at, status")
      .eq("id", product_id)
      .single();

    if (error || !product) {
      return new Response(JSON.stringify({ error: error?.message ?? "Not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminEmail = Deno.env.get("ADMIN_EMAIL");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const reviewUrl = `${req.headers.get("origin") ?? ""}/admin/products`;

    const html = `
      <h2>New product submission</h2>
      <p>A new product is awaiting your review.</p>
      <table cellpadding="6" style="border-collapse:collapse">
        <tr><td><b>Company Name</b></td><td>${escape(product.company_name)}</td></tr>
        <tr><td><b>Contact Person</b></td><td>${escape(product.contact_person ?? "—")}</td></tr>
        <tr><td><b>Email</b></td><td>${escape(product.email ?? "—")}</td></tr>
        <tr><td><b>Phone</b></td><td>${escape(product.phone ?? "—")}</td></tr>
        <tr><td><b>Product Name</b></td><td>${escape(product.product_name)}</td></tr>
        <tr><td><b>Category</b></td><td>${escape(product.category ?? "—")}</td></tr>
        <tr><td><b>Submission Time</b></td><td>${escape(new Date(product.created_at).toLocaleString())}</td></tr>
        <tr><td><b>Status</b></td><td>${escape(product.status)}</td></tr>
      </table>
      <p style="margin-top:16px">
        <a href="${reviewUrl}" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Review Product</a>
      </p>
    `;

    if (!adminEmail || !resendKey) {
      console.log("Email skipped (ADMIN_EMAIL or RESEND_API_KEY missing). Would send:", {
        to: adminEmail,
        subject: `New product submission: ${product.product_name}`,
      });
      return new Response(JSON.stringify({ ok: true, sent: false, reason: "email_not_configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Vendor Submissions <onboarding@resend.dev>",
        to: [adminEmail],
        subject: `New product submission: ${product.product_name}`,
        html,
      }),
    });
    const out = await res.json();
    return new Response(JSON.stringify({ ok: res.ok, result: out }), {
      status: res.ok ? 200 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
