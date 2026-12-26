begin;

-- The Shop filter and Gallery use the same product record.
update public.products
set name = trim(regexp_replace(
      regexp_replace(name, '\mtest\M', '', 'gi'), '\s+', ' ', 'g'
    )),
    brand = 'Layer Forge Canada'
where slug = 'tesla-model-3-model-y-washer-fluid-vented-funnel';

-- Apply the front-print floor to the T-shirt and its size and colour options.
-- Automatic bulk discounts are disabled for this listing only.
with corrected_tshirt as (
  update public.products
  set price = greatest(price, 20),
      sale_price = case when sale_price < 20 then null else sale_price end,
      bulk_discount_eligible = false,
      allow_bulk_discount_on_sale = false
  where slug = 'gildan-64000-softstyle-t-shirt'
  returning id
)
update public.product_variants
set price = 20
where product_id in (select id from corrected_tshirt)
  and price < 20;

commit;
