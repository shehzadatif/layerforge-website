begin;

-- The list price includes any supported print size on the first side.
with repriced_tshirt as (
  update public.products
  set price = 20,
      sale_price = null,
      apparel_back_print_price = 5,
      bulk_discount_eligible = false,
      allow_bulk_discount_on_sale = false
  where slug = 'gildan-64000-softstyle-t-shirt'
  returning id
)
update public.product_variants
set price = 20
where product_id in (select id from repriced_tshirt)
  and price is distinct from 20;

commit;
