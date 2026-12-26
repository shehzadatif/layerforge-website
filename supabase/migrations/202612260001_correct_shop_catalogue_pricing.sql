begin;

-- The Shop filter and Gallery use the same product record.
update public.products
set name = trim(regexp_replace(
      regexp_replace(name, '\mtest\M', '', 'gi'), '\s+', ' ', 'g'
    )),
    brand = 'Layer Forge Canada'
where slug = 'tesla-model-3-model-y-washer-fluid-vented-funnel';

-- Set the small-logo base price and the second-side charge for this T-shirt.
-- Automatic bulk discounts are disabled for this listing only.
with corrected_tshirt as (
  update public.products
  set price = 18,
      sale_price = null,
      apparel_back_print_price = 2,
      bulk_discount_eligible = false,
      allow_bulk_discount_on_sale = false
  where slug = 'gildan-64000-softstyle-t-shirt'
  returning id
)
update public.product_variants
set price = 18
where product_id in (select id from corrected_tshirt)
  and price is distinct from 18;

commit;
