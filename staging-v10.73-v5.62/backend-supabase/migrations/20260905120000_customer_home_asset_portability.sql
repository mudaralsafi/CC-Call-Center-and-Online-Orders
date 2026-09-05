-- Keep Customer Web homepage artwork portable between Staging and Live.
-- Default cards use same-origin paths, and the two approved uploaded
-- Favourites banners are versioned with the customer web application.

begin;

create index if not exists cc_customer_promo_redemptions_order_idx
  on public.cc_customer_promo_redemptions(order_id);

update public.cc_customer_home_cards
set image_url = case
      when image_url like 'https://city-center-customer-web-staging.netlify.app/%'
        then substr(image_url, length('https://city-center-customer-web-staging.netlify.app') + 1)
      else image_url
    end,
    image_url_ar = case
      when image_url_ar like 'https://city-center-customer-web-staging.netlify.app/%'
        then substr(image_url_ar, length('https://city-center-customer-web-staging.netlify.app') + 1)
      else image_url_ar
    end,
    image_url_en = case
      when image_url_en like 'https://city-center-customer-web-staging.netlify.app/%'
        then substr(image_url_en, length('https://city-center-customer-web-staging.netlify.app') + 1)
      else image_url_en
    end,
    updated_at = now()
where channel_code = 'customer_web';

update public.cc_customer_home_cards
set image_url = '/assets/promoted/banner-favourites-ar.jpg',
    image_url_ar = '/assets/promoted/banner-favourites-ar.jpg',
    image_url_en = '/assets/promoted/banner-favourites-en.jpg',
    image_path = null,
    image_path_ar = null,
    image_path_en = null,
    updated_at = now()
where channel_code = 'customer_web'
  and slot_key = 'banner-favourites';

commit;
