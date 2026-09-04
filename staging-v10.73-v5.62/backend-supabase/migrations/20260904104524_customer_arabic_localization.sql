-- Staging Customer Web bilingual-content hardening.
-- These fields belong only to the independent customer_web channel. Shared
-- Call Center branch names and routing keys are deliberately unchanged.

begin;

alter table public.cc_customer_home_cards
  add column if not exists image_url_ar text,
  add column if not exists image_path_ar text,
  add column if not exists image_url_en text,
  add column if not exists image_path_en text;

update public.cc_customer_home_cards
set image_url_ar = coalesce(nullif(btrim(image_url_ar), ''), image_url),
    image_path_ar = coalesce(image_path_ar, image_path),
    image_url_en = coalesce(nullif(btrim(image_url_en), ''), image_url),
    image_path_en = coalesce(image_path_en, image_path)
where channel_code = 'customer_web';

alter table public.cc_customer_home_cards
  drop constraint if exists cc_customer_home_cards_ar_image_nonblank,
  drop constraint if exists cc_customer_home_cards_en_image_nonblank;

alter table public.cc_customer_home_cards
  add constraint cc_customer_home_cards_ar_image_nonblank
    check (image_url_ar is null or btrim(image_url_ar) <> ''),
  add constraint cc_customer_home_cards_en_image_nonblank
    check (image_url_en is null or btrim(image_url_en) <> '');

alter table public.cc_channel_branches
  add column if not exists name_en text,
  add column if not exists name_ar text;

alter table public.cc_channel_delivery_areas
  add column if not exists name_en text,
  add column if not exists name_ar text;

update public.cc_channel_branches channel_branch
set name_en = coalesce(nullif(btrim(channel_branch.name_en), ''), core.name_en, core.legacy_name),
    name_ar = coalesce(
      nullif(btrim(channel_branch.name_ar), ''),
      case coalesce(core.name_en, core.legacy_name)
        when 'Babylon Mall' then 'مول بابل'
        when 'Baghdad Mall' then 'بغداد مول'
        when 'Harithiya' then 'الحارثية'
        when 'Jadriya Mall' then 'مول الجادرية'
        when 'Mansour Mall' then 'مول المنصور'
        when 'Naseem' then 'النسيم'
        else core.name_ar
      end
    )
from public.cc_branches_core core
where channel_branch.channel_code = 'customer_web'
  and core.id = channel_branch.branch_id;

update public.cc_channel_delivery_areas
set name_en = coalesce(nullif(btrim(name_en), ''), area),
    name_ar = coalesce(
      nullif(btrim(name_ar), ''),
      case area
        when 'Karrada' then 'الكرادة'
        when 'Mansour' then 'المنصور'
        else area
      end
    )
where channel_code = 'customer_web';

-- Existing Arabic values were originally copied into name_en. Preserve those
-- as the Arabic translation before filling the remaining English-only rows.
update public.cc_channel_menu_categories
set name_ar = name_en
where channel_code = 'customer_web'
  and (name_ar is null or btrim(name_ar) = '')
  and name_en ~ '[ء-ي]';

update public.cc_channel_menu_items
set name_ar = name_en
where channel_code = 'customer_web'
  and (name_ar is null or btrim(name_ar) = '')
  and name_en ~ '[ء-ي]';

update public.cc_channel_modifier_groups
set name_ar = name_en
where channel_code = 'customer_web'
  and (name_ar is null or btrim(name_ar) = '')
  and name_en ~ '[ء-ي]';

update public.cc_channel_modifier_options
set name_ar = name_en
where channel_code = 'customer_web'
  and (name_ar is null or btrim(name_ar) = '')
  and name_en ~ '[ء-ي]';

update public.cc_channel_menu_categories category
set name_ar = translations.name_ar
from (values
  ('Appetizers','مقبلات'), ('Burgers','البرغر'), ('Desserts','الحلويات'),
  ('Drinks','المشروبات'), ('Fried Chicken','الدجاج المقلي'),
  ('Fries & Sides','البطاطا والمقبلات'), ('Kids','وجبات الأطفال'),
  ('Meals','الوجبات'), ('Pasta','الباستا'), ('Pizza','البيتزا'),
  ('Rice','الأرز'), ('Salads','السلطات'), ('Sandwiches','الساندويشات'),
  ('Sauces','الصلصات'), ('Shawarma','الشاورما')
) as translations(name_en, name_ar)
where category.channel_code = 'customer_web'
  and category.name_en = translations.name_en
  and (category.name_ar is null or btrim(category.name_ar) = '');

update public.cc_channel_menu_items item
set name_ar = translations.name_ar
from (values
  ('12 Pc Chicken Bucket','دلو دجاج 12 قطعة'),
  ('2 Pc Chicken Meal','وجبة دجاج قطعتين'),
  ('3 Pc Chicken Meal','وجبة دجاج 3 قطع'),
  ('4 Pc Chicken Meal','وجبة دجاج 4 قطع'),
  ('6 Pc Chicken Bucket','دلو دجاج 6 قطع'),
  ('7UP','سفن أب'),
  ('9 Pc Chicken Bucket','دلو دجاج 9 قطع'),
  ('Arabic Shawarma','شاورما عربي'),
  ('Ayran','عيران'),
  ('BBQ Chicken Pizza','بيتزا دجاج باربيكيو'),
  ('BBQ Sauce','صلصة باربيكيو'),
  ('Beef Burger','برغر لحم'),
  ('Beef Lasagna','لازانيا باللحم'),
  ('Beef Shawarma','شاورما لحم'),
  ('Brownie','براوني'),
  ('Burger Meal','وجبة برغر'),
  ('Caesar Salad','سلطة سيزر'),
  ('Cheese Balls','كرات الجبن'),
  ('Cheese Burger','برغر بالجبن'),
  ('Cheese Fries','بطاطا بالجبن'),
  ('Cheese Sauce','صلصة الجبن'),
  ('Cheesecake','تشيز كيك'),
  ('Chicken Burger','برغر دجاج'),
  ('Chicken Caesar','سيزر دجاج'),
  ('Chicken Fillet','فيليه دجاج'),
  ('Chicken Lasagna','لازانيا بالدجاج'),
  ('Chicken Pasta','باستا بالدجاج'),
  ('Chicken Pizza','بيتزا دجاج'),
  ('Chicken Rice','أرز بالدجاج'),
  ('Chicken Rizo','ريزو دجاج'),
  ('Chicken Shawarma','شاورما دجاج'),
  ('Chicken Strips','ستربس دجاج'),
  ('Chicken Wings','أجنحة دجاج'),
  ('Chocolate Cake','كيك شوكولاتة'),
  ('City Center Meal','وجبة سيتي سنتر'),
  ('Club Sandwich','كلوب ساندويش'),
  ('Coleslaw','كولسلو'),
  ('Combo Meal','وجبة كومبو'),
  ('Cookie','كوكي'),
  ('Corn Salad','سلطة الذرة'),
  ('Crispy Chicken','دجاج كرسبي'),
  ('Curly Fries','بطاطا كيرلي'),
  ('Dessert Box','بوكس حلويات'),
  ('Diet Pepsi','بيبسي دايت'),
  ('Donut','دونات'),
  ('Double Beef Burger','دبل برغر لحم'),
  ('Double Chicken Burger','دبل برغر دجاج'),
  ('Double Shawarma','دبل شاورما'),
  ('Escalope','اسكالوب'),
  ('Extra Rice','أرز إضافي'),
  ('Family Meal 1','وجبة عائلية 1'),
  ('Family Meal 2','وجبة عائلية 2'),
  ('Four Cheese Pizza','بيتزا أربعة أجبان'),
  ('Garden Salad','سلطة خضراء'),
  ('Garlic Bread','خبز بالثوم'),
  ('Garlic Sauce','صلصة الثوم'),
  ('Greek Salad','سلطة يونانية'),
  ('Honey Mustard','صلصة خردل بالعسل'),
  ('Ice Cream','آيس كريم'),
  ('Italian Saj','صاج إيطالي'),
  ('Jalapeno Bites','لقيمات هالبينو'),
  ('Kids Burger Meal','وجبة برغر أطفال'),
  ('Kids Chicken Meal','وجبة دجاج أطفال'),
  ('Kids Mini Meal','وجبة أطفال صغيرة'),
  ('Kids Nuggets Meal','وجبة ناغتس أطفال'),
  ('Kids Pizza Meal','وجبة بيتزا أطفال'),
  ('Kids Shawarma Meal','وجبة شاورما أطفال'),
  ('Kids Strips Meal','وجبة ستربس أطفال'),
  ('Large Fries','بطاطا كبيرة'),
  ('Loaded Fries','بطاطا محملة'),
  ('Margherita Pizza','بيتزا مارغريتا'),
  ('Medium Fries','بطاطا وسط'),
  ('Mirinda','ميرندا'),
  ('Mozzarella Sticks','أصابع موزاريلا'),
  ('Mushroom Burger','برغر بالمشروم'),
  ('Onion Rings','حلقات البصل'),
  ('Orange Juice','عصير برتقال'),
  ('Pasta Family Tray','صينية باستا عائلية'),
  ('Penne Alfredo','بيني ألفريدو'),
  ('Penne Arrabbiata','بيني أرابياتا'),
  ('Pepperoni Pizza','بيتزا بيبروني'),
  ('Pepsi','بيبسي'),
  ('Potato Wedges','بطاطا ودجز'),
  ('Ranch','صلصة رانش'),
  ('Rice Bowl','وجبة أرز'),
  ('Rice Family Box','بوكس أرز عائلي'),
  ('Rizo Rice','أرز ريزو'),
  ('Shawarma Box','بوكس شاورما'),
  ('Shawarma Meal','وجبة شاورما'),
  ('Shawarma Meal Plus','وجبة شاورما بلس'),
  ('Shawarma Saj','صاج شاورما'),
  ('Signature Sauce','صلصة سيتي سنتر الخاصة'),
  ('Small Fries','بطاطا صغيرة'),
  ('Small Side Salad','سلطة جانبية صغيرة'),
  ('Spaghetti Bolognese','سباغيتي بولونيز'),
  ('Spicy Chicken Burger','برغر دجاج حار'),
  ('Spicy Chicken Meal','وجبة دجاج حارة'),
  ('Spicy Rice','أرز حار'),
  ('Spicy Sauce','صلصة حارة'),
  ('Steak Sandwich','ساندويش ستيك'),
  ('Supreme Pizza','بيتزا سوبريم'),
  ('Vegetable Pizza','بيتزا خضار'),
  ('Water','ماء'),
  ('Zinger','زنجر'),
  ('Zinger Meal','وجبة زنجر')
) as translations(name_en, name_ar)
where item.channel_code = 'customer_web'
  and item.name_en = translations.name_en
  and (item.name_ar is null or btrim(item.name_ar) = '');

update public.cc_channel_modifier_groups modifier_group
set name_ar = translations.name_ar
from (values
  ('Extras','إضافات'), ('Flavor','النكهة'),
  ('Preparation','طريقة التحضير'), ('Size','الحجم')
) as translations(name_en, name_ar)
where modifier_group.channel_code = 'customer_web'
  and modifier_group.name_en = translations.name_en
  and (modifier_group.name_ar is null or btrim(modifier_group.name_ar) = '');

update public.cc_channel_modifier_options modifier_option
set name_ar = translations.name_ar
from (values
  ('Cheese Sauce','صلصة الجبن'), ('Extra Cheese','جبن إضافي'),
  ('Extra Chicken','دجاج إضافي'), ('Extra Coleslaw','كولسلو إضافي'),
  ('Extra Garlic Sauce','صلصة ثوم إضافية'), ('Extra Sauce','صلصة إضافية'),
  ('Large','كبير'), ('Medium','وسط'), ('No Olives','بدون زيتون'),
  ('No Onion','بدون بصل'), ('No Pickles','بدون مخلل'),
  ('No Salt','بدون ملح'), ('No Sauce','بدون صلصة'),
  ('Original','عادي'), ('Spicy','حار'), ('Spicy Seasoning','بهارات حارة')
) as translations(name_en, name_ar)
where modifier_option.channel_code = 'customer_web'
  and modifier_option.name_en = translations.name_en
  and (modifier_option.name_ar is null or btrim(modifier_option.name_ar) = '');

update public.cc_customer_home_cards card
set alt_text_ar = coalesce(
  nullif(btrim(card.alt_text_ar), ''),
  case
    when card.target_type = 'item' then (
      select item.name_ar from public.cc_channel_menu_items item
      where item.channel_code = card.channel_code and item.id::text = card.target_value
    )
    when card.target_type = 'category' then (
      select category.name_ar from public.cc_channel_menu_categories category
      where category.channel_code = card.channel_code and category.id::text = card.target_value
    )
    else null
  end,
  'صورة ترويجية من سيتي سنتر'
)
where card.channel_code = 'customer_web';

commit;
